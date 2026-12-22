import crypto from 'node:crypto';
import {
  CARD_DEFS,
  HAND_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  assignSecretRoles,
  createExactDeck,
  getRoleDistribution,
  getTeamNow,
  isTurnedHunter,
  isVampireNow,
  shuffle,
} from './cards.js';
import {
  BOT_CRESTS,
  BOT_NAMES,
  chooseBotDraftPick,
  chooseBotPlayAssignments,
  chooseBotPromptAnswer,
} from './bots.js';
import {
  applyFeedTransfer,
  applyStakeDamage,
  applyWoundDamage,
  checkWinCondition,
  describeCardShort,
  getDiscardableKeepDown,
  getEligibleDefenseCards,
  mustPlayAttackFromHand,
  removeKeepDownByType,
  removeKeepDownByUid,
  runVampireCheckSummary,
  stakeCountsAsLethalStake,
  wouldBeSlain,
} from './resolution.js';

const SEAL_CODES = [
  'BITE', 'FANG', 'MOON', 'DUSK', 'VEIL', 'NOCT',
  'ROSE', 'MIST', 'BANE', 'WINE', 'SILK', 'OMEN',
  'HUNT', 'VAMP', 'CLAW', 'GOTH',
];

const PLAYER_CRESTS = ['🦇', '🍷', '🌹', '🕯️', '🗝️', '🗡️', '🌙', '⚰️', '👑', '🩸'];

export class GameManager {
  constructor(onRoomChanged) {
    this.rooms = new Map();
    this.onRoomChanged = onRoomChanged;
  }

  generateRoomCode() {
    for (let i = 0; i < 40; i++) {
      const candidate = SEAL_CODES[Math.floor(Math.random() * SEAL_CODES.length)];
      if (!this.rooms.has(candidate)) return candidate;
    }
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';
    do {
      code = Array.from({ length: 4 }, () =>
        alphabet[Math.floor(Math.random() * alphabet.length)]
      ).join('');
    } while (this.rooms.has(code));
    return code;
  }

  makePlayer({ id, token, name, crest, isBot }) {
    return {
      id,
      token,
      name,
      crest,
      isBot,
      connected: true,
      role: null, // 'human' | 'hunter' | 'vampire'
      roleRevealed: false,
      turnedCount: 0,
      turnedRevealed: false,
      curedOriginal: false,
      curedNeedsExtraWound: false,
      knowsTeammates: false,
      knownAllyIds: [],
      wounds: 0,
      biteTokens: 0,
      underTerror: false,
      alive: true,
      hand: [],
      chosenCards: [], // 2 cards selected in Selection Phase (1 if Mob fired)
      pendingDraftUid: null,
      pendingPlayAssignments: null, // [{ cardUid, cardId, targetId }]
      keepDown: [],
      keepUp: [],
      roundInstantsReceived: [],
      roundCardsReceived: [],
      lastSentSummary: null,
      readyForNextRound: false,
    };
  }

  createRoom({ hostName, crest }) {
    const cleanName = (hostName || '').trim().slice(0, 18) || 'Host';
    const code = this.generateRoomCode();
    const hostId = crypto.randomUUID();
    const hostToken = crypto.randomUUID();

    const room = {
      code,
      hostId,
      // lobby | daylight_window | select_pick1 | select_pick2 | pre_resolve | play_phase | resolving_choices | round_end | game_over
      phase: 'lobby',
      round: 1,
      turnTimerSeconds: 0,
      turnDeadline: null,
      deck: [],
      discard: [],
      daylightActive: false,
      daylightDecidedIds: [],
      preResolveDoneIds: [],
      baitTargetId: null,
      vervainBlockedBites: false,
      mobTriggered: false,
      roundPasses: [],
      roundEvents: [],
      roundPeaceCount: 0,
      roundHolyWaterReveals: [],
      roundCuredNotices: [],
      pendingAttacks: null,
      pendingPrompts: [],
      pendingWeaponPrompts: [],
      resolutionStage: null,
      players: [
        this.makePlayer({
          id: hostId,
          token: hostToken,
          name: cleanName,
          crest: crest || PLAYER_CRESTS[0],
          isBot: false,
        }),
      ],
      lastRoundReport: null,
      finalResults: null,
      timers: new Set(),
      turnTimeoutHandle: null,
      updatedAt: Date.now(),
    };

    this.rooms.set(code, room);
    return { room, playerId: hostId, token: hostToken };
  }

  drawOne(room) {
    if (room.deck.length === 0) {
      if (room.discard.length > 0) {
        room.deck = shuffle(room.discard);
        room.discard = [];
      } else {
        room.deck = createExactDeck();
      }
    }
    return room.deck.pop();
  }

  discardCard(room, card) {
    if (card) room.discard.push({ uid: card.uid, cardId: card.cardId });
  }

  joinRoom({ code, name, crest, token }) {
    const normalized = String(code || '').trim().toUpperCase();
    const room = this.rooms.get(normalized);
    if (!room) return { error: `No room found with code "${normalized}".` };

    if (token) {
      const existing = room.players.find((p) => p.token === token && !p.isBot);
      if (existing) {
        existing.connected = true;
        if (name && room.phase === 'lobby') {
          existing.name = name.trim().slice(0, 18) || existing.name;
        }
        room.updatedAt = Date.now();
        this.emit(room);
        return { room, playerId: existing.id, token: existing.token, rejoined: true };
      }
    }

    if (room.phase !== 'lobby') return { error: 'This game of Bite has already begun.' };
    if (room.players.length >= MAX_PLAYERS) {
      return { error: `Room is full (maximum ${MAX_PLAYERS} players).` };
    }

    const playerId = crypto.randomUUID();
    const playerToken = crypto.randomUUID();
    const cleanName = (name || '').trim().slice(0, 18) || `Player ${room.players.length + 1}`;
    const usedCrests = new Set(room.players.map((p) => p.crest));
    const defaultCrest =
      PLAYER_CRESTS.find((c) => !usedCrests.has(c)) ||
      PLAYER_CRESTS[room.players.length % PLAYER_CRESTS.length];

    room.players.push(
      this.makePlayer({
        id: playerId,
        token: playerToken,
        name: cleanName,
        crest: crest || defaultCrest,
        isBot: false,
      })
    );
    room.updatedAt = Date.now();
    this.emit(room);
    return { room, playerId, token: playerToken, rejoined: false };
  }

  markDisconnected(code, playerId) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    player.connected = false;
    room.updatedAt = Date.now();
    if (room.hostId === playerId) {
      const nextHuman = room.players.find((p) => !p.isBot && p.connected);
      if (nextHuman) room.hostId = nextHuman.id;
    }
    if (room.players.every((p) => p.isBot || !p.connected)) {
      this.schedule(room, 10 * 60 * 1000, () => {
        if (room.players.every((p) => p.isBot || !p.connected)) {
          this.clearRoomTimers(room);
          this.rooms.delete(room.code);
        }
      });
    }
    this.emit(room);
  }

  leaveRoom(code, playerId) {
    const room = this.rooms.get(code);
    if (!room) return;
    if (room.phase === 'lobby') {
      room.players = room.players.filter((p) => p.id !== playerId);
      if (room.players.filter((p) => !p.isBot).length === 0) {
        this.clearRoomTimers(room);
        this.rooms.delete(code);
        return;
      }
      if (room.hostId === playerId) {
        const nextHuman = room.players.find((p) => !p.isBot);
        if (nextHuman) room.hostId = nextHuman.id;
      }
      room.updatedAt = Date.now();
      this.emit(room);
    } else {
      this.markDisconnected(code, playerId);
    }
  }

  addBot(code, requesterId) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== requesterId) return { error: 'Only the host may summon AI guests.' };
    if (room.phase !== 'lobby') return { error: 'Cannot add guests mid-game.' };
    if (room.players.length >= MAX_PLAYERS) {
      return { error: `Room is full (${MAX_PLAYERS} players max).` };
    }
    const usedNames = new Set(room.players.map((p) => p.name));
    const botName =
      BOT_NAMES.find((n) => !usedNames.has(n)) || `Guest ${room.players.length + 1}`;
    const usedCrests = new Set(room.players.map((p) => p.crest));
    const botCrest = BOT_CRESTS.find((c) => !usedCrests.has(c)) || '🦇';
    room.players.push(
      this.makePlayer({
        id: `bot_${crypto.randomUUID().slice(0, 8)}`,
        token: null,
        name: botName,
        crest: botCrest,
        isBot: true,
      })
    );
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  removeBot(code, requesterId, botId) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== requesterId) return { error: 'Only the host may remove AI guests.' };
    if (room.phase !== 'lobby') return { error: 'Cannot remove guests mid-game.' };
    room.players = room.players.filter((p) => !(p.id === botId && p.isBot));
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  setTurnTimer(code, requesterId, seconds) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== requesterId) return { error: 'Only the host can adjust the clock.' };
    if (room.phase !== 'lobby') return { error: 'Change timer between games.' };
    room.turnTimerSeconds = [0, 30, 45, 60].includes(seconds) ? seconds : 0;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  /**
   * Automated Setup per Official Rulebook:
   * - Randomly assigns roles (exact 3–10P table)
   * - Shuffles 105-card deck
   * - Original Vampires automatically know each other
   */
  startGame(code, requesterId) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== requesterId) return { error: 'Only the host may begin Bite.' };
    if (room.players.length < MIN_PLAYERS) {
      return { error: `Bite requires at least ${MIN_PLAYERS} players.` };
    }
    if (room.players.length > MAX_PLAYERS) {
      return { error: `Bite supports at most ${MAX_PLAYERS} players.` };
    }

    this.clearRoomTimers(room);
    const roles = assignSecretRoles(room.players.length);

    room.deck = createExactDeck();
    room.discard = [];
    room.round = 1;
    room.lastRoundReport = null;
    room.finalResults = null;

    room.players.forEach((p, idx) => {
      p.role = roles[idx];
      p.roleRevealed = false;
      p.turnedCount = 0;
      p.turnedRevealed = false;
      p.curedOriginal = false;
      p.curedNeedsExtraWound = false;
      // Rulebook setup: ONLY Original Vampires identify each other at game start!
      p.knowsTeammates = p.role === 'vampire';
      p.knownAllyIds = [];
      p.wounds = 0;
      p.biteTokens = 0;
      p.underTerror = false;
      p.alive = true;
      p.hand = [];
      p.chosenCards = [];
      p.pendingDraftUid = null;
      p.pendingPlayAssignments = null;
      p.keepDown = [];
      p.keepUp = [];
      p.roundInstantsReceived = [];
      p.roundCardsReceived = [];
      p.lastSentSummary = null;
      p.readyForNextRound = false;
    });

    // Freeze initial known allies snapshot for Original Vampires at setup
    const origVamps = room.players.filter((pl) => pl.role === 'vampire');
    for (const v of origVamps) {
      v.knownAllyIds = origVamps
        .filter((other) => other.id !== v.id)
        .map((other) => other.id);
    }

    this.prepareRound(room);
    return { ok: true };
  }

  prepareRound(room) {
    this.clearTurnTimeout(room);
    room.daylightActive = false;
    room.daylightDecidedIds = [];
    room.preResolveDoneIds = [];
    room.baitTargetId = null;
    room.vervainBlockedBites = false;
    room.mobTriggered = false;
    room.roundPasses = [];
    room.roundEvents = [];
    room.roundPeaceCount = 0;
    room.roundHolyWaterReveals = [];
    room.roundCuredNotices = [];
    room.pendingPrompts = [];
    room.pendingWeaponPrompts = [];
    room.pendingAttacks = null;
    room.resolutionStage = null;

    for (const p of room.players) {
      p.underTerror = false;
      p.hand = [];
      p.chosenCards = [];
      p.pendingDraftUid = null;
      p.pendingPlayAssignments = null;
      p.roundInstantsReceived = [];
      p.roundCardsReceived = [];
      p.readyForNextRound = p.isBot || !p.alive;
    }

    // Daylight check BEFORE cards are drawn / Selection Phase!
    const daylightHolders = room.players.filter(
      (p) => p.alive && p.keepDown.some((c) => c.cardId === 'daylight')
    );

    if (daylightHolders.length > 0) {
      room.phase = 'daylight_window';
      room.updatedAt = Date.now();
      this.emit(room);
      for (const bot of daylightHolders.filter((p) => p.isBot)) {
        this.schedule(room, 600, () => {
          if (room.phase !== 'daylight_window') return;
          if (!isVampireNow(bot) && Math.random() < 0.35) {
            this.playDaylight(room.code, bot.id);
          } else {
            this.skipDaylight(room.code, bot.id);
          }
        });
      }
      return;
    }

    this.beginSelectionPick1(room);
  }

  playDaylight(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'daylight_window') return { error: 'Not in Daylight window.' };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { error: 'Player not found.' };
    const removed = removeKeepDownByType(p, 'daylight');
    if (!removed) return { error: 'You do not hold a Daylight card.' };
    this.discardCard(room, removed);
    room.daylightActive = true;
    room.roundEvents.push(
      `☀️ ${p.name} played Daylight — Bite, Turned & Mist Form are blocked this round!`
    );
    this.beginSelectionPick1(room);
    return { ok: true };
  }

  skipDaylight(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'daylight_window') return { ok: false };
    if (!room.daylightDecidedIds.includes(playerId)) {
      room.daylightDecidedIds.push(playerId);
    }
    const holders = room.players.filter(
      (p) => p.alive && p.keepDown.some((c) => c.cardId === 'daylight')
    );
    if (holders.every((p) => room.daylightDecidedIds.includes(p.id))) {
      this.beginSelectionPick1(room);
    } else {
      room.updatedAt = Date.now();
      this.emit(room);
    }
    return { ok: true };
  }

  /**
   * SELECTION PHASE — Step 1:
   * Every living player draws 3 cards, chooses 1 to keep face-down, passes 2 LEFT.
   */
  beginSelectionPick1(room) {
    for (const p of room.players) {
      p.pendingDraftUid = null;
      p.chosenCards = [];
      if (p.alive) {
        p.hand = [this.drawOne(room), this.drawOne(room), this.drawOne(room)];
      } else {
        p.hand = [];
      }
    }
    room.phase = 'select_pick1';
    room.updatedAt = Date.now();
    this.armTurnTimer(room);
    this.scheduleBotDraftPicks(room);
    this.emit(room);
  }

  submitDraftPick(code, playerId, cardUid) {
    const room = this.rooms.get(code);
    if (!room || (room.phase !== 'select_pick1' && room.phase !== 'select_pick2')) {
      return { error: 'Not in Selection Phase.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { error: 'Only living players can draft.' };
    const card = p.hand.find((c) => c.uid === cardUid);
    if (!card) return { error: 'Card not in your hand.' };

    // On Pick 2, enforce Mind Control if player doesn't already have Wound/Bite in chosenCards
    if (room.phase === 'select_pick2' && mustPlayAttackFromHand(p)) {
      const alreadyHasAttack = p.chosenCards.some(
        (c) => c.cardId === 'wound' || c.cardId === 'bite'
      );
      if (!alreadyHasAttack && card.cardId !== 'wound' && card.cardId !== 'bite') {
        return { error: 'Mind Control forces you to keep a Wound or Bite!' };
      }
    }

    p.pendingDraftUid = card.uid;
    room.updatedAt = Date.now();
    this.emit(room);

    if (room.players.filter((pl) => pl.alive).every((pl) => Boolean(pl.pendingDraftUid))) {
      if (room.phase === 'select_pick1') {
        this.resolveDraftPick1AndPassLeft(room);
      } else {
        this.resolveDraftPick2(room);
      }
    }
    return { ok: true };
  }

  unselectDraftPick(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || (room.phase !== 'select_pick1' && room.phase !== 'select_pick2')) {
      return { ok: false };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { ok: false };
    p.pendingDraftUid = null;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  resolveDraftPick1AndPassLeft(room) {
    this.clearTurnTimeout(room);
    const living = room.players.filter((p) => p.alive);
    const remainingHands = [];

    for (const p of living) {
      const idx = p.hand.findIndex((c) => c.uid === p.pendingDraftUid);
      const safeIdx = idx >= 0 ? idx : 0;
      const [kept] = p.hand.splice(safeIdx, 1);
      if (kept) p.chosenCards.push(kept);
      p.pendingDraftUid = null;
      remainingHands.push(p.hand);
    }

    // Pass the other 2 cards to the player on their LEFT (next living player)
    const n = living.length;
    for (let i = 0; i < n; i++) {
      const targetIdx = (i + 1) % n;
      living[targetIdx].hand = remainingHands[i];
    }

    room.phase = 'select_pick2';
    room.updatedAt = Date.now();
    this.armTurnTimer(room);
    this.scheduleBotDraftPicks(room);
    this.emit(room);
  }

  resolveDraftPick2(room) {
    this.clearTurnTimeout(room);
    const living = room.players.filter((p) => p.alive);

    for (const p of living) {
      const idx = p.hand.findIndex((c) => c.uid === p.pendingDraftUid);
      const safeIdx = idx >= 0 ? idx : 0;
      const [kept] = p.hand.splice(safeIdx, 1);
      if (kept) p.chosenCards.push(kept);
      // Discard the last remaining card face-down!
      while (p.hand.length > 0) {
        this.discardCard(room, p.hand.pop());
      }
      p.pendingDraftUid = null;
    }

    // Pre-resolve window (after Selection Phase, before Play Phase): Bait, Mob, Vervain
    const preHolders = living.filter((p) =>
      p.keepDown.some(
        (c) => c.cardId === 'bait' || c.cardId === 'mob' || c.cardId === 'vervain'
      )
    );
    if (preHolders.length > 0) {
      room.phase = 'pre_resolve';
      room.preResolveDoneIds = [];
      room.updatedAt = Date.now();
      this.emit(room);
      for (const bot of preHolders.filter((p) => p.isBot)) {
        this.schedule(room, 600, () => {
          if (room.phase !== 'pre_resolve') return;
          this.skipPreResolve(room.code, bot.id);
        });
      }
      return;
    }

    this.beginPlayPhase(room);
  }

  triggerKeepDown(code, playerId, action) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'pre_resolve') return { error: 'Not in Keep-Down window.' };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { error: 'Player not found.' };

    if (action === 'bait') {
      const card = removeKeepDownByType(p, 'bait');
      if (!card) return { error: 'You do not hold Bait.' };
      this.discardCard(room, card);
      room.baitTargetId = p.id;
      room.roundEvents.push(
        `🎣 ${p.name} played Bait — all Vampires' Bites this round are redirected to them!`
      );
    } else if (action === 'mob') {
      const card = removeKeepDownByType(p, 'mob');
      if (!card) return { error: 'You do not hold Mob.' };
      this.discardCard(room, card);
      room.mobTriggered = true;
      room.roundEvents.push(
        `🔥 ${p.name} rallied a Mob — each player must choose 1 card to discard!`
      );
    } else if (action === 'vervain_round') {
      const card = removeKeepDownByType(p, 'vervain');
      if (!card) return { error: 'You do not hold Vervain.' };
      this.discardCard(room, card);
      room.vervainBlockedBites = true;
      let cleared = 0;
      for (const pl of room.players) {
        const keep = [];
        for (const ku of pl.keepUp) {
          if (ku.cardId === 'mind_control') {
            this.discardCard(room, ku);
            cleared += 1;
          } else keep.push(ku);
        }
        pl.keepUp = keep;
      }
      room.roundEvents.push(
        `🌿 ${p.name} played Vervain — all Bites blocked & ${cleared} Mind Control(s) discarded!`
      );
    } else if (action === 'vervain_curse') {
      return this.useVervainRemoveCurse(code, playerId);
    } else {
      return { error: 'Unknown Keep-Down action.' };
    }

    if (
      !p.keepDown.some(
        (c) => c.cardId === 'bait' || c.cardId === 'mob' || c.cardId === 'vervain'
      ) &&
      !room.preResolveDoneIds.includes(playerId)
    ) {
      room.preResolveDoneIds.push(playerId);
    }

    this.advancePreResolveIfReady(room);
    return { ok: true };
  }

  hasPreResolveCard(player) {
    return player.keepDown.some(
      (c) => c.cardId === 'bait' || c.cardId === 'mob' || c.cardId === 'vervain'
    );
  }

  advancePreResolveIfReady(room) {
    if (room.phase !== 'pre_resolve') return;
    const holders = room.players.filter((p) => p.alive && this.hasPreResolveCard(p));
    if (holders.every((p) => room.preResolveDoneIds.includes(p.id))) {
      if (room.mobTriggered && room.players.some((p) => p.alive && p.chosenCards.length > 1)) {
        this.beginMobDiscard(room);
      } else {
        this.beginPlayPhase(room);
      }
    } else {
      room.updatedAt = Date.now();
      this.emit(room);
    }
  }

  beginMobDiscard(room) {
    room.phase = 'mob_discard';
    room.pendingPrompts = [];
    for (const pl of room.players.filter((p) => p.alive && p.chosenCards.length > 1)) {
      room.pendingPrompts.push({
        id: crypto.randomUUID(),
        type: 'choose_mob_discard',
        playerId: pl.id,
        title: 'Mob!',
        subtitle: 'Choose 1 of your drafted cards to discard (keep the other).',
        options: pl.chosenCards.map((c) => ({ uid: c.uid, cardId: c.cardId })),
      });
    }
    if (room.pendingPrompts.length === 0) {
      this.beginPlayPhase(room);
      return;
    }
    room.updatedAt = Date.now();
    this.armTurnTimer(room);
    this.scheduleBotPromptAnswers(room);
    this.emit(room);
  }

  skipPreResolve(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'pre_resolve') return { ok: false };
    if (!room.preResolveDoneIds.includes(playerId)) {
      room.preResolveDoneIds.push(playerId);
    }
    this.advancePreResolveIfReady(room);
    return { ok: true };
  }

  /**
   * PLAY PHASE:
   * Every living player simultaneously plays their 2 chosen cards (or 1 if Mob fired).
   * STRICT rulebook constraint: "You may only play 1 card on any player, including yourself."
   */
  beginPlayPhase(room) {
    for (const p of room.players) {
      p.pendingPlayAssignments = null;
    }
    room.phase = 'play_phase';
    room.updatedAt = Date.now();
    this.armTurnTimer(room);
    this.scheduleBotPlayAssignments(room);
    this.emit(room);
  }

  submitPlayCards(code, playerId, assignments) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'play_phase') return { error: 'Not in Play Phase.' };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { error: 'Only living players can play cards.' };
    if (!Array.isArray(assignments) || assignments.length !== p.chosenCards.length) {
      return { error: `Assign a target for all ${p.chosenCards.length} chosen card(s).` };
    }

    const usedCards = new Set();
    const usedTargets = new Set();
    const validated = [];

    for (const a of assignments) {
      const card = p.chosenCards.find((c) => c.uid === a.cardUid);
      if (!card || usedCards.has(card.uid)) {
        return { error: 'Invalid card assignment.' };
      }
      const target = room.players.find((pl) => pl.id === a.targetId && pl.alive);
      if (!target) return { error: 'Pick living players as targets.' };
      if (usedTargets.has(target.id)) {
        return {
          error: 'Rulebook: you may only play 1 card on any player (cannot target the same player twice).',
        };
      }
      usedCards.add(card.uid);
      usedTargets.add(target.id);
      validated.push({ cardUid: card.uid, cardId: card.cardId, targetId: target.id });
    }

    p.pendingPlayAssignments = validated;
    room.updatedAt = Date.now();
    this.emit(room);

    if (room.players.filter((pl) => pl.alive).every((pl) => Boolean(pl.pendingPlayAssignments))) {
      this.finishPlayPhase(room);
    }
    return { ok: true };
  }

  unselectPlayCards(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'play_phase') return { ok: false };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { ok: false };
    p.pendingPlayAssignments = null;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  finishPlayPhase(room) {
    this.clearTurnTimeout(room);
    const living = room.players.filter((p) => p.alive);
    const byId = new Map(room.players.map((p) => [p.id, p]));
    room.roundPasses = [];

    for (const p of living) {
      const list = p.pendingPlayAssignments || chooseBotPlayAssignments(p, room);
      const sentPieces = [];
      for (const a of list) {
        const cardObj = p.chosenCards.find((c) => c.uid === a.cardUid) || {
          uid: a.cardUid,
          cardId: a.cardId,
        };
        const target = byId.get(a.targetId);
        room.roundPasses.push({
          senderId: p.id,
          cardUid: cardObj.uid,
          cardId: cardObj.cardId,
          targetId: a.targetId,
        });
        sentPieces.push(`${describeCardShort(cardObj.cardId)} → ${target?.name || 'Unknown'}`);
      }
      p.lastSentSummary = {
        round: room.round,
        summaryText: sentPieces.join('  •  '),
      };
      p.chosenCards = [];
      p.pendingPlayAssignments = null;
    }

    this.beginResolutionPipeline(room);
  }

  useFeed(code, playerId, targetId) {
    const room = this.rooms.get(code);
    if (!room || room.phase === 'lobby' || room.phase === 'game_over') {
      return { error: 'Cannot use Feed right now.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    const target = room.players.find((pl) => pl.id === targetId && pl.alive && pl.id !== playerId);
    if (!p || !target) return { error: 'Pick another living player for Feed.' };
    if (p.wounds <= 0) return { error: 'You have no wounds to transfer.' };
    const card = removeKeepDownByType(p, 'feed');
    if (!card) return { error: 'You do not hold a Feed card.' };
    this.discardCard(room, card);
    applyFeedTransfer(p, target);
    room.roundEvents.push(
      `🩸 ${p.name} used Feed to transfer 1 wound to ${target.name} (non-lethal).`
    );
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  useVervainRemoveCurse(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase === 'lobby' || room.phase === 'game_over') {
      return { error: 'Cannot use Vervain right now.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p) return { error: 'Player not found.' };
    const curseIdx = p.keepUp.findIndex((c) => c.cardId === 'curse');
    if (curseIdx < 0) return { error: 'You are not Cursed.' };
    const vervain = removeKeepDownByType(p, 'vervain');
    if (!vervain) return { error: 'You do not hold a Vervain card.' };
    const [curse] = p.keepUp.splice(curseIdx, 1);
    this.discardCard(room, vervain);
    this.discardCard(room, curse);
    room.roundEvents.push(`🌿 ${p.name} burned Vervain to remove their Curse!`);
    if (room.phase === 'pre_resolve') {
      if (!this.hasPreResolveCard(p) && !room.preResolveDoneIds.includes(playerId)) {
        room.preResolveDoneIds.push(playerId);
      }
      this.advancePreResolveIfReady(room);
    } else {
      room.updatedAt = Date.now();
      this.emit(room);
    }
    return { ok: true };
  }

  beginResolutionPipeline(room) {
    const byId = new Map(room.players.map((p) => [p.id, p]));
    const living = room.players.filter((p) => p.alive);

    room.pendingAttacks = new Map();
    for (const p of living) {
      room.pendingAttacks.set(p.id, {
        wounds: 0,
        bites: 0,
        stakes: 0,
        dodgeInstants: 0,
        garlicInstants: 0,
        healInstants: 0,
        peaceCount: 0,
        healsRemaining: 0,
        healChoices: [],
        blockedWounds: 0,
        blockedBites: 0,
        blockedStakes: 0,
        turnedCardReceived: null,
        curedThisRound: false,
        woundsBefore: p.wounds,
        bitesBefore: p.biteTokens,
      });
    }

    room.pendingPrompts = [];
    room.pendingWeaponPrompts = [];
    let hallowedTriggered = false;

    for (const pass of room.roundPasses) {
      const sender = byId.get(pass.senderId);
      const target = byId.get(pass.targetId);
      if (!target || !target.alive) continue;
      const bucket = room.pendingAttacks.get(target.id);
      const cardObj = { uid: pass.cardUid, cardId: pass.cardId };
      const cardDef = CARD_DEFS[pass.cardId];

      // Record cards privately received by each player this round (redirect Vampire Bites if Bait fired)
      if (pass.cardId === 'bite' && room.baitTargetId && sender && isVampireNow(sender) && !room.daylightActive && !room.vervainBlockedBites) {
        const baitDest = byId.get(room.baitTargetId);
        if (baitDest && baitDest.alive) {
          baitDest.roundCardsReceived.push('bite');
        }
      } else {
        target.roundCardsReceived.push(pass.cardId);
      }

      // Record Instant cards received this round for public Table Inspection
      // (Never records Keep Down cards or secret Turned conversions!)
      if (cardDef && cardDef.storeMode === 'instant' && pass.cardId !== 'turned') {
        target.roundInstantsReceived.push(pass.cardId);
      }
      if (pass.cardId === 'peace') {
        room.roundPeaceCount += 1;
      }

      switch (pass.cardId) {
        // ---- KEEP DOWN STORAGE ----
        case 'bait':
        case 'bible':
        case 'cross':
        case 'daylight':
        case 'feed':
        case 'mob':
        case 'padding':
        case 'vervain':
          target.keepDown.push(cardObj);
          break;
        case 'mist_form':
          if (room.daylightActive) {
            this.discardCard(room, cardObj);
            room.roundEvents.push(`☀️ Daylight discarded a Mist Form played on ${target.name}.`);
          } else {
            target.keepDown.push(cardObj);
          }
          break;

        // ---- 1ST ORDER: IMMEDIATE & STATUS ----
        case 'turned':
          if (room.daylightActive) {
            this.discardCard(room, cardObj);
            room.roundEvents.push(`☀️ Daylight neutralized a Turned card.`);
          } else {
            // Defer final Turned evaluation until Bites & Cure settle this round!
            // Per rulebook:
            // - Bite + Turned same round => Turned!
            // - Cure + Turned same round => Cured wins, Turned nullified!
            // - Limit: a player may hold at most 1 Turned card face-down at any time.
            if (bucket.turnedCardReceived) {
              this.discardCard(room, cardObj);
            } else {
              bucket.turnedCardReceived = cardObj;
            }
          }
          break;
        case 'terror':
          target.underTerror = true;
          room.roundEvents.push(`😱 ${target.name} is afflicted by Terror — no defenses this round!`);
          this.discardCard(room, cardObj);
          break;
        case 'curse':
          target.keepUp.push(cardObj);
          room.roundEvents.push(`☠️ ${target.name} was Cursed — Healing has no effect!`);
          break;
        case 'mind_control':
          if (!room.vervainBlockedBites) {
            target.keepUp.push(cardObj);
            room.roundEvents.push(`👁 ${target.name} is under Mind Control — must play Wound/Bite!`);
          } else {
            this.discardCard(room, cardObj);
          }
          break;
        case 'holy_water':
          this.discardCard(room, cardObj);
          if (target.role === 'vampire' && !target.roleRevealed) {
            target.roleRevealed = true;
            room.roundHolyWaterReveals.push({
              playerId: target.id,
              playerName: target.name,
              crest: target.crest,
              role: 'vampire',
              wasTurned: false,
            });
            room.roundEvents.push(`💧 Holy Water hit ${target.name} — revealed as Original Vampire!`);
          } else if (target.turnedCount > 0 && !target.turnedRevealed) {
            target.turnedRevealed = true;
            room.roundHolyWaterReveals.push({
              playerId: target.id,
              playerName: target.name,
              crest: target.crest,
              role: null,
              wasTurned: true,
            });
            room.roundEvents.push(`💧 Holy Water hit ${target.name} — revealed as Turned Vampire!`);
          } else {
            room.roundEvents.push(`💧 Holy Water splashed on ${target.name} (no hidden Vampire role).`);
          }
          break;
        case 'hallowed_ground':
          this.discardCard(room, cardObj);
          hallowedTriggered = true;
          room.roundEvents.push(`⚰️ Hallowed Ground! Everyone discards 1 face-down card (not Turned).`);
          break;
        case 'torch': {
          this.discardCard(room, cardObj);
          const opts = getDiscardableKeepDown(target);
          if (opts.length > 0) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'discard_keep_down',
              playerId: target.id,
              title: 'Torch!',
              subtitle: 'Discard 1 face-down card without revealing it (cannot be Turned).',
              options: opts.map((c) => ({ uid: c.uid, cardId: c.cardId })),
            });
          }
          break;
        }
        case 'suspicion':
          target.keepUp.push(cardObj);
          if (target.keepUp.filter((c) => c.cardId === 'suspicion').length >= 3) {
            const kept = [];
            for (const c of target.keepUp) {
              if (c.cardId === 'suspicion') this.discardCard(room, c);
              else kept.push(c);
            }
            target.keepUp = kept;
            const opts = getDiscardableKeepDown(target).filter((c) => !c.revealed);
            if (opts.length > 0 || !target.roleRevealed) {
              room.pendingPrompts.push({
                id: crypto.randomUUID(),
                type: 'suspicion_flip',
                playerId: target.id,
                title: '3 Suspicion!',
                subtitle: 'Flip 1 face-down card OR your Role card face-up (stays revealed until discarded).',
                options: opts.map((c) => ({ uid: c.uid, cardId: c.cardId })),
                canFlipRole: !target.roleRevealed,
              });
              room.roundEvents.push(`👀 ${target.name} reached 3 Suspicion — must reveal a card!`);
            } else {
              room.roundEvents.push(`👀 ${target.name} reached 3 Suspicion (no hidden cards left to reveal).`);
            }
          }
          break;

        // ---- 2ND ORDER: CURE ----
        case 'cure':
          bucket.curedThisRound = true;
          if (target.turnedCount > 0) {
            const kept = [];
            for (const c of target.keepDown) {
              if (c.cardId === 'turned') this.discardCard(room, c);
              else kept.push(c);
            }
            target.keepDown = kept;
            target.turnedCount = 0;
            target.turnedRevealed = false;
            // Do NOT update knownAllyIds until a player is slain & Vampire Check completes!
            this.discardCard(room, cardObj);
            room.roundCuredNotices.push({
              playerId: target.id,
              playerName: target.name,
              crest: target.crest,
              wasOriginal: false,
              nullifiedTurned: false,
            });
            room.roundEvents.push(`✨ ${target.name} was Cured and reverted to ${target.role.toUpperCase()}!`);
          } else if (target.role === 'vampire' && !target.curedOriginal) {
            target.curedOriginal = true;
            target.roleRevealed = true;
            if (target.wounds >= 3) target.curedNeedsExtraWound = true;
            target.keepUp.push(cardObj);
            room.roundCuredNotices.push({
              playerId: target.id,
              playerName: target.name,
              crest: target.crest,
              wasOriginal: true,
              nullifiedTurned: false,
            });
            room.roundEvents.push(
              `✨ Original Vampire ${target.name} was Cured — role revealed as "Human" (still Vampire team, now mortal)!`
            );
          } else {
            this.discardCard(room, cardObj);
          }
          break;

        // ---- 3RD ORDER: INTERACTIVE ATTACKS (deferred until Torch & Hallowed Ground resolve!) ----
        case 'revolver':
          this.discardCard(room, cardObj);
          room.pendingWeaponPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_revolver_target',
            playerId: target.id,
            title: 'Revolver!',
            subtitle: 'You MUST choose a living player to Wound (may pick yourself).',
            allowSelf: true,
          });
          break;
        case 'crossbow':
          this.discardCard(room, cardObj);
          room.pendingWeaponPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_crossbow_target',
            playerId: target.id,
            title: 'Crossbow!',
            subtitle: 'You MUST choose a living player to Stake (may pick yourself).',
            allowSelf: true,
          });
          break;

        // ---- 3RD ORDER: INSTANTS ----
        case 'wound':
          this.discardCard(room, cardObj);
          bucket.wounds += 1;
          break;
        case 'stake':
          this.discardCard(room, cardObj);
          bucket.stakes += 1;
          break;
        case 'bite':
          this.discardCard(room, cardObj);
          if (room.daylightActive || room.vervainBlockedBites) {
            room.roundEvents.push(
              `${room.daylightActive ? '☀️ Daylight' : '🌿 Vervain'} prevented a Bite.`
            );
          } else {
            const finalTargetId =
              room.baitTargetId && sender && isVampireNow(sender)
                ? room.baitTargetId
                : target.id;
            const destBucket = room.pendingAttacks.get(finalTargetId);
            if (destBucket) destBucket.bites += 1;
          }
          break;
        case 'dodge':
          this.discardCard(room, cardObj);
          bucket.dodgeInstants += 1;
          break;
        case 'garlic':
          this.discardCard(room, cardObj);
          bucket.garlicInstants += 1;
          break;
        case 'heal':
          this.discardCard(room, cardObj);
          bucket.healInstants += 1;
          break;
        case 'peace':
          this.discardCard(room, cardObj);
          for (const pl of living) {
            const b = room.pendingAttacks.get(pl.id);
            if (b) b.peaceCount += 1;
          }
          room.roundEvents.push(`🕊 Peace — all non-Cursed players heal/prevent 1 Wound or Bite!`);
          break;
      }
    }

    if (hallowedTriggered) {
      for (const pl of living) {
        const opts = getDiscardableKeepDown(pl);
        if (opts.length > 0) {
          room.pendingPrompts.push({
            id: crypto.randomUUID(),
            type: 'discard_keep_down',
            playerId: pl.id,
            title: 'Hallowed Ground!',
            subtitle: 'Discard 1 face-down card (cannot be a Turned card).',
            options: opts.map((c) => ({ uid: c.uid, cardId: c.cardId })),
          });
        }
      }
    }

    room.resolutionStage = 'discards';
    this.advanceResolutionPrompts(room);
  }

  submitPromptChoice(code, playerId, promptId, choice) {
    const room = this.rooms.get(code);
    if (!room || (room.phase !== 'resolving_choices' && room.phase !== 'mob_discard')) {
      return { error: 'No pending choice.' };
    }
    const idx = room.pendingPrompts.findIndex(
      (pr) => pr.id === promptId && pr.playerId === playerId
    );
    if (idx < 0) return { error: 'Choice prompt not found.' };
    const [prompt] = room.pendingPrompts.splice(idx, 1);
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { ok: false };

    if (prompt.type === 'choose_mob_discard') {
      const cardIdx = player.chosenCards.findIndex((c) => c.uid === choice?.cardUid);
      const safeIdx = cardIdx >= 0 ? cardIdx : 0;
      const [removed] = player.chosenCards.splice(safeIdx, 1);
      if (removed) this.discardCard(room, removed);
      while (player.chosenCards.length > 1) {
        this.discardCard(room, player.chosenCards.pop());
      }
      if (room.pendingPrompts.length === 0) {
        this.clearTurnTimeout(room);
        this.beginPlayPhase(room);
      } else {
        room.updatedAt = Date.now();
        this.emit(room);
      }
      return { ok: true };
    }

    if (prompt.type === 'choose_revolver_target') {
      const target = room.players.find((p) => p.id === choice?.targetId && p.alive);
      if (target) {
        const b = room.pendingAttacks.get(target.id);
        if (b) b.wounds += 1;
        room.roundEvents.push(`💥 ${player.name} fired Revolver at ${target.name} (+1 Wound).`);
      }
    } else if (prompt.type === 'choose_crossbow_target') {
      const target = room.players.find((p) => p.id === choice?.targetId && p.alive);
      if (target) {
        const b = room.pendingAttacks.get(target.id);
        if (b) b.stakes += 1;
        room.roundEvents.push(`🏹 ${player.name} fired Crossbow at ${target.name} (Stake).`);
      }
    } else if (prompt.type === 'discard_keep_down') {
      if (choice?.cardUid) {
        const removed = removeKeepDownByUid(player, choice.cardUid);
        if (removed) {
          this.discardCard(room, removed);
          room.roundEvents.push(`${player.name} discarded a face-down card.`);
        }
      }
    } else if (prompt.type === 'suspicion_flip') {
      if (choice?.flipRole || !choice?.cardUid) {
        player.roleRevealed = true;
        room.roundEvents.push(`👀 ${player.name} flipped their Role card: ${player.role.toUpperCase()}!`);
      } else {
        const card = player.keepDown.find((c) => c.uid === choice.cardUid);
        if (card) {
          card.revealed = true;
          room.roundEvents.push(
            `👀 ${player.name} flipped their face-down ${describeCardShort(card.cardId)} card face-up (stays revealed until discarded)!`
          );
        }
      }
    } else if (prompt.type === 'choose_defense') {
      const b = room.pendingAttacks.get(player.id);
      if (!choice?.skip && choice?.cardUid && b && !player.underTerror) {
        const removed = removeKeepDownByUid(player, choice.cardUid);
        if (removed) {
          this.discardCard(room, removed);
          const projectedWounds = player.wounds + Math.max(0, b.wounds - b.dodgeInstants);
          const stakeIsLethal = stakeCountsAsLethalStake(player, projectedWounds);

          if (removed.cardId === 'mist_form' && b.stakes > 0 && !room.daylightActive) {
            b.stakes -= 1;
            b.blockedStakes += 1;
            room.roundEvents.push(`🌫️ ${player.name} used Mist Form to evade a Stake!`);
          } else if (removed.cardId === 'padding') {
            if (b.wounds > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`🛡️ ${player.name} used Padding to block 1 Wound!`);
            } else if (b.stakes > 0 && !stakeIsLethal) {
              b.stakes -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`🛡️ ${player.name} used Padding to block a non-lethal Stake!`);
            }
          } else if (removed.cardId === 'cross' && b.bites > 0) {
            b.bites -= 1;
            b.blockedBites += 1;
            room.roundEvents.push(`✝️ ${player.name} used Cross to block 1 Bite!`);
          } else if (removed.cardId === 'bible') {
            if (b.wounds > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Wound!`);
            } else if (b.stakes > 0 && !stakeIsLethal) {
              b.stakes -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block a non-lethal Stake!`);
            } else if (b.bites > 0) {
              b.bites -= 1;
              b.blockedBites += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Bite!`);
            }
          }
        }
      }
    } else if (prompt.type === 'choose_feed_save') {
      const b = room.pendingAttacks.get(player.id);
      if (!choice?.skip && choice?.targetId && b && player.wounds > 0) {
        const target = room.players.find(
          (pl) => pl.id === choice.targetId && pl.alive && pl.id !== player.id
        );
        if (target) {
          const card = removeKeepDownByType(player, 'feed');
          if (card) {
            this.discardCard(room, card);
            applyFeedTransfer(player, target);
            room.roundEvents.push(
              `🩸 ${player.name} used Feed to dodge death — transferred 1 wound to ${target.name} (non-lethal)!`
            );
            // If STILL about to be slain and holding another Feed card (with wounds left), ask again!
            const remainingFeeds = player.keepDown.filter((c) => c.cardId === 'feed');
            const otherLiving = room.players.some((pl) => pl.alive && pl.id !== player.id);
            if (
              remainingFeeds.length > 0 &&
              player.wounds > 0 &&
              otherLiving &&
              wouldBeSlain(player, b.settledNetWounds || 0, b.settledNetStakes || 0)
            ) {
              room.pendingPrompts.push({
                id: crypto.randomUUID(),
                type: 'choose_feed_save',
                playerId: player.id,
                title: 'Still About to Be Slain — Use Feed?',
                subtitle: `Discard another Feed to transfer 1 of your ${player.wounds} Wound(s) to another living player?`,
                options: remainingFeeds.map((c) => ({ uid: c.uid, cardId: 'feed' })),
              });
            }
          }
        }
      }
    } else if (prompt.type === 'choose_heal_type') {
      const b = room.pendingAttacks.get(player.id);
      const playerCursed = player.keepUp.some((c) => c.cardId === 'curse');
      if (b && b.healsRemaining > 0 && !playerCursed) {
        const picked = choice?.healTarget === 'bite' ? 'bite' : 'wound';
        b.healChoices.push(picked);
        b.healsRemaining -= 1;
        room.roundEvents.push(
          `✚ ${player.name} chose to use Heal on 1 ${picked === 'bite' ? 'Bite' : 'Wound'}.`
        );
        // If player has ANOTHER heal left and still has both wounds & bites to pick from, queue next prompt!
        if (b.healsRemaining > 0) {
          const avail = this.computeAvailableHealTargets(player, b);
          if (avail.availWounds > 0 && avail.availBites > 0) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_heal_type',
              playerId: player.id,
              title: `Choose Heal (${b.healsRemaining} left)`,
              subtitle: `You have ${avail.availWounds} Wound(s) and ${avail.availBites} Bite(s). Remove/prevent which?`,
              healMeta: avail,
            });
          }
        }
      }
    }

    this.advanceResolutionPrompts(room);
    return { ok: true };
  }

  computeAvailableHealTargets(p, b) {
    const dodgeBlocks = p.underTerror ? 0 : Math.min(b.dodgeInstants, b.wounds);
    const garlicBlocks = p.underTerror ? 0 : Math.min(b.garlicInstants, b.bites);
    const netWoundsAfterDodge = b.wounds - dodgeBlocks;
    const leftoverDodge = p.underTerror ? 0 : b.dodgeInstants - dodgeBlocks;
    const stakeIsLethal = stakeCountsAsLethalStake(p, p.wounds + netWoundsAfterDodge);
    const netStakesAfterDodge =
      leftoverDodge > 0 && b.stakes > 0 && !stakeIsLethal
        ? Math.max(0, b.stakes - Math.min(leftoverDodge, b.stakes))
        : b.stakes;
    const netBitesAfterGarlic = b.bites - garlicBlocks;

    const chosenWounds = b.healChoices.filter((x) => x === 'wound').length;
    const chosenBites = b.healChoices.filter((x) => x === 'bite').length;

    const nonLethalStakes = stakeIsLethal ? 0 : netStakesAfterDodge;
    const availWounds = Math.max(0, p.wounds + netWoundsAfterDodge + nonLethalStakes - chosenWounds);
    const availBites = Math.max(0, p.biteTokens + netBitesAfterGarlic - chosenBites);
    return { availWounds, availBites };
  }

  advanceResolutionPrompts(room) {
    if (room.pendingPrompts.length > 0) {
      room.phase = 'resolving_choices';
      room.updatedAt = Date.now();
      this.emit(room);
      this.scheduleBotPromptAnswers(room);
      return;
    }

    if (room.resolutionStage === 'discards') {
      room.resolutionStage = 'weapons';
      if (room.pendingWeaponPrompts && room.pendingWeaponPrompts.length > 0) {
        room.pendingPrompts.push(...room.pendingWeaponPrompts);
        room.pendingWeaponPrompts = [];
        room.phase = 'resolving_choices';
        room.updatedAt = Date.now();
        this.emit(room);
        this.scheduleBotPromptAnswers(room);
        return;
      }
    }

    if (room.resolutionStage === 'weapons') {
      room.resolutionStage = 'defenses';
      for (const p of room.players.filter((x) => x.alive)) {
        const b = room.pendingAttacks.get(p.id);
        if (!b || p.underTerror) continue;
        const netWounds = Math.max(0, b.wounds - b.dodgeInstants);
        const netBites = Math.max(0, b.bites - b.garlicInstants);
        const projectedWounds = p.wounds + netWounds;
        const isLethal = stakeCountsAsLethalStake(p, projectedWounds);
        const stakesAsWound = isLethal ? 0 : b.stakes;
        const lethalStakes = isLethal ? b.stakes : 0;

        const defs = getEligibleDefenseCards(
          p,
          { wounds: netWounds, bites: netBites, stakesAsWound, lethalStakes },
          { daylightActive: room.daylightActive, underTerror: p.underTerror }
        );
        if (defs.length > 0) {
          room.pendingPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_defense',
            playerId: p.id,
            title: lethalStakes > 0 ? 'Lethal STAKE Incoming!' : 'Incoming Attack!',
            subtitle:
              lethalStakes > 0
                ? 'This counts as a STAKE — only Mist Form can prevent it!'
                : `Facing ${netWounds} Wound(s), ${netBites} Bite(s), ${stakesAsWound} Stake(s as Wound).`,
            options: defs.map((c) => ({ uid: c.uid, cardId: c.cardId })),
            incoming: { wounds: netWounds, bites: netBites, stakesAsWound, lethalStakes },
          });
        }
      }
      if (room.pendingPrompts.length > 0) {
        room.phase = 'resolving_choices';
        room.updatedAt = Date.now();
        this.emit(room);
        this.scheduleBotPromptAnswers(room);
        return;
      }
    }

    if (room.resolutionStage === 'defenses') {
      room.resolutionStage = 'heals';
      for (const p of room.players.filter((x) => x.alive)) {
        const b = room.pendingAttacks.get(p.id);
        if (!b) continue;
        const isCursed = p.keepUp.some((c) => c.cardId === 'curse');
        const totalHeals = isCursed ? 0 : b.healInstants + b.peaceCount;
        b.healsRemaining = totalHeals;
        b.healChoices = [];
        if (totalHeals <= 0) continue;

        const avail = this.computeAvailableHealTargets(p, b);
        if (avail.availWounds > 0 && avail.availBites > 0) {
          room.pendingPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_heal_type',
            playerId: p.id,
            title: totalHeals > 1 ? `Choose Heal (${totalHeals} left)` : 'Choose What to Heal',
            subtitle: `You have ${avail.availWounds} Wound(s) and ${avail.availBites} Bite(s). Remove/prevent which?`,
            healMeta: avail,
          });
        }
      }
      if (room.pendingPrompts.length > 0) {
        room.phase = 'resolving_choices';
        room.updatedAt = Date.now();
        this.emit(room);
        this.scheduleBotPromptAnswers(room);
        return;
      }
    }

    if (room.resolutionStage === 'heals') {
      // Settle Dodge, Garlic, Heals, Bites, and Turned ONCE before checking last-chance Feed saves!
      for (const p of room.players.filter((x) => x.alive)) {
        const b = room.pendingAttacks.get(p.id);
        if (!b || b.preDamageSettled) continue;
        this.settlePreDamageBucket(room, p, b);
      }

      room.resolutionStage = 'last_chance_feed';
      const living = room.players.filter((x) => x.alive);
      if (living.length > 1) {
        for (const p of living) {
          const b = room.pendingAttacks.get(p.id);
          if (!b) continue;
          const feedCards = p.keepDown.filter((c) => c.cardId === 'feed');
          if (
            feedCards.length > 0 &&
            p.wounds > 0 &&
            wouldBeSlain(p, b.settledNetWounds, b.settledNetStakes)
          ) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_feed_save',
              playerId: p.id,
              title: 'Last Chance — Use Feed?',
              subtitle: `You are about to be slain! Discard Feed to transfer 1 of your ${p.wounds} Wound(s) to another living player?`,
              options: feedCards.map((c) => ({ uid: c.uid, cardId: 'feed' })),
            });
          }
        }
      }
      if (room.pendingPrompts.length > 0) {
        room.phase = 'resolving_choices';
        room.updatedAt = Date.now();
        this.emit(room);
        this.scheduleBotPromptAnswers(room);
        return;
      }
    }

    this.finalizeRoundSettlement(room);
  }

  settlePreDamageBucket(room, p, b) {
    const isCursed = p.keepUp.some((c) => c.cardId === 'curse');

    let netWounds = b.wounds;
    let netStakes = b.stakes;
    let dodgeBlocks = 0;
    if (!p.underTerror) {
      dodgeBlocks = Math.min(b.dodgeInstants, netWounds);
      netWounds -= dodgeBlocks;
      const leftoverDodge = b.dodgeInstants - dodgeBlocks;
      const stakeIsLethal = stakeCountsAsLethalStake(p, p.wounds + netWounds);
      if (leftoverDodge > 0 && netStakes > 0 && !stakeIsLethal) {
        const stakeBlocked = Math.min(leftoverDodge, netStakes);
        netStakes -= stakeBlocked;
        dodgeBlocks += stakeBlocked;
      }
    }

    const garlicBlocks = p.underTerror ? 0 : Math.min(b.garlicInstants, b.bites);
    let netBites = b.bites - garlicBlocks;
    let healsUsed = 0;

    const totalHeals = isCursed ? 0 : b.healInstants + b.peaceCount;
    const healOneWound = () => {
      const stakeIsLethal = stakeCountsAsLethalStake(p, p.wounds + netWounds);
      if (netWounds > 0) {
        netWounds -= 1;
        return true;
      }
      if (netStakes > 0 && !stakeIsLethal) {
        netStakes -= 1;
        return true;
      }
      if (p.wounds > 0) {
        p.wounds -= 1;
        return true;
      }
      return false;
    };
    const healOneBite = () => {
      if (netBites > 0) {
        netBites -= 1;
        return true;
      }
      if (p.biteTokens > 0) {
        p.biteTokens -= 1;
        return true;
      }
      return false;
    };

    const explicitChoices = isCursed ? [] : b.healChoices || [];
    let appliedSoFar = 0;
    for (const pick of explicitChoices) {
      if (appliedSoFar >= totalHeals) break;
      const didHeal = pick === 'bite' ? healOneBite() || healOneWound() : healOneWound() || healOneBite();
      if (didHeal) {
        healsUsed += 1;
        appliedSoFar += 1;
      }
    }
    for (let h = appliedSoFar; h < totalHeals; h++) {
      if (healOneWound() || healOneBite()) {
        healsUsed += 1;
      }
    }

    // Apply Bites BEFORE Turned check
    p.biteTokens += netBites;

    // Evaluate Turned card received this round:
    // - Cure + Turned same round => Cure wins (notify ONLY if Turned would actually have turned them!)
    // - Player MUST have begun the round with >= 1 Bite token (b.bitesBefore > 0)
    //   AND still have >= 1 Bite token (not healed away this round) to be Turned!
    // - Player may hold at most 1 Turned card face-down at a time.
    if (b.turnedCardReceived) {
      const wouldActuallyTurn =
        b.bitesBefore > 0 &&
        p.biteTokens > 0 &&
        p.role !== 'vampire' &&
        p.turnedCount === 0 &&
        !p.keepDown.some((c) => c.cardId === 'turned');

      if (b.curedThisRound && wouldActuallyTurn) {
        this.discardCard(room, b.turnedCardReceived);
        room.roundCuredNotices.push({
          playerId: p.id,
          playerName: p.name,
          crest: p.crest,
          wasOriginal: false,
          nullifiedTurned: true,
        });
        room.roundEvents.push(`✨ Cure nullified a Turned card played on ${p.name}!`);
      } else if (!b.curedThisRound && wouldActuallyTurn) {
        p.keepDown.push(b.turnedCardReceived);
        p.turnedCount = 1;
      } else {
        this.discardCard(room, b.turnedCardReceived);
      }
    }

    b.settledNetWounds = netWounds;
    b.settledNetStakes = netStakes;
    b.settledNetBites = netBites;
    b.settledDodgeBlocks = dodgeBlocks;
    b.settledGarlicBlocks = garlicBlocks;
    b.settledHealsUsed = healsUsed;
    b.preDamageSettled = true;
  }

  finalizeRoundSettlement(room) {
    const living = room.players.filter((p) => p.alive);
    const reportEntries = [];
    const newlyEliminated = [];

    for (const p of living) {
      const b = room.pendingAttacks.get(p.id);
      if (!b) continue;
      if (!b.preDamageSettled) {
        this.settlePreDamageBucket(room, p, b);
      }

      const netWounds = b.settledNetWounds;
      const netStakes = b.settledNetStakes;
      const netBites = b.settledNetBites;
      const dodgeBlocks = b.settledDodgeBlocks;
      const garlicBlocks = b.settledGarlicBlocks;
      const healsUsed = b.settledHealsUsed;

      // Apply regular Wounds BEFORE Stakes!
      let died = false;
      if (netWounds > 0) {
        if (applyWoundDamage(p, netWounds)) died = true;
      }

      // Apply Stakes AFTER regular Wounds!
      // ("A stake received on the same turn as the third wound counts as a STAKE.")
      let stakedVamp = false;
      for (let s = 0; s < netStakes; s++) {
        const res = applyStakeDamage(p);
        if (res.died) died = true;
        if (res.stakedVampire) stakedVamp = true;
      }

      if (died) {
        p.alive = false;
        p.roleRevealed = true;
        newlyEliminated.push({
          playerId: p.id,
          playerName: p.name,
          crest: p.crest,
          role: p.role,
          wasTurned: p.turnedCount > 0,
          isTurnedHunter: isTurnedHunter(p),
          stakedVamp,
        });
      }

      reportEntries.push({
        playerId: p.id,
        playerName: p.name,
        crest: p.crest,
        beforeWounds: b.woundsBefore,
        afterWounds: p.wounds,
        beforeBites: b.bitesBefore,
        afterBites: p.biteTokens,
        woundsTaken: netWounds,
        stakesTaken: netStakes,
        bitesTaken: netBites,
        blockedTotal: dodgeBlocks + garlicBlocks + b.blockedWounds + b.blockedBites + b.blockedStakes,
        healsUsed,
        eliminated: died,
        revealedRole: died ? p.role : null,
      });
    }

    // Rulebook: Automated Vampire Check whenever ANY player dies!
    // All Vampires (Original, Turned Human, AND Turned Hunter) "open their eyes" together:
    // - Update each Vampire's & Turned Hunter's frozen knownAllyIds snapshot ONLY here.
    // - Non-Turned Humans and non-Turned Hunters are cleared to [].
    // - Other Vampires do NOT learn that a Turned Hunter is a Hunter (they appear as a Vampire ally).
    let vampireCheckMessage = null;
    if (newlyEliminated.length > 0) {
      vampireCheckMessage = runVampireCheckSummary(room.players);
      const eyesOpenVampires = room.players.filter((pl) => isVampireNow(pl));
      for (const pl of room.players) {
        if (isVampireNow(pl)) {
          pl.knowsTeammates = true;
          pl.knownAllyIds = eyesOpenVampires
            .filter((other) => other.id !== pl.id)
            .map((other) => other.id);
        } else {
          pl.knowsTeammates = false;
          pl.knownAllyIds = [];
        }
      }
    }

    room.lastRoundReport = {
      round: room.round,
      events: room.roundEvents,
      entries: reportEntries,
      newlyEliminated,
      holyWaterReveals: room.roundHolyWaterReveals || [],
      curedNotices: room.roundCuredNotices || [],
      vampireCheckMessage,
    };

    const outcome = checkWinCondition(room.players);
    if (outcome) {
      room.finalResults = {
        ...outcome,
        roundsPlayed: room.round,
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          crest: p.crest,
          role: p.role,
          turnedCount: p.turnedCount,
          isTurnedHunter: isTurnedHunter(p),
          curedOriginal: p.curedOriginal,
          wounds: p.wounds,
          biteTokens: p.biteTokens,
          alive: p.alive,
          isBot: p.isBot,
        })),
      };
      room.phase = 'game_over';
    } else {
      room.phase = 'round_end';
      for (const p of room.players) {
        p.readyForNextRound = p.isBot || !p.alive;
      }
    }

    room.pendingAttacks = null;
    room.resolutionStage = null;
    room.updatedAt = Date.now();
    this.emit(room);
  }

  readyNextRound(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'round_end') return { ok: false };
    const p = room.players.find((pl) => pl.id === playerId);
    if (!p) return { ok: false };
    p.readyForNextRound = true;
    const allHumansReady = room.players
      .filter((pl) => !pl.isBot && pl.alive && pl.connected)
      .every((pl) => pl.readyForNextRound);
    if (allHumansReady || playerId === room.hostId) {
      room.round += 1;
      this.prepareRound(room);
    } else {
      room.updatedAt = Date.now();
      this.emit(room);
    }
    return { ok: true };
  }

  armTurnTimer(room) {
    this.clearTurnTimeout(room);
    if (!room.turnTimerSeconds || room.turnTimerSeconds <= 0) {
      room.turnDeadline = null;
      return;
    }
    room.turnDeadline = Date.now() + room.turnTimerSeconds * 1000;
    room.turnTimeoutHandle = setTimeout(() => {
      if (room.phase === 'select_pick1' || room.phase === 'select_pick2') {
        for (const p of room.players.filter((pl) => pl.alive)) {
          if (!p.pendingDraftUid && p.hand.length > 0) {
            p.pendingDraftUid = chooseBotDraftPick(p) || p.hand[0].uid;
          }
        }
        if (room.phase === 'select_pick1') this.resolveDraftPick1AndPassLeft(room);
        else this.resolveDraftPick2(room);
      } else if (room.phase === 'mob_discard') {
        for (const pr of [...room.pendingPrompts]) {
          const pl = room.players.find((x) => x.id === pr.playerId);
          if (pl) {
            this.submitPromptChoice(room.code, pl.id, pr.id, chooseBotPromptAnswer(pr, pl, room));
          }
        }
      } else if (room.phase === 'play_phase') {
        for (const p of room.players.filter((pl) => pl.alive)) {
          if (!p.pendingPlayAssignments) {
            p.pendingPlayAssignments = chooseBotPlayAssignments(p, room);
          }
        }
        this.finishPlayPhase(room);
      }
    }, room.turnTimerSeconds * 1000);
  }

  clearTurnTimeout(room) {
    if (room.turnTimeoutHandle) {
      clearTimeout(room.turnTimeoutHandle);
      room.turnTimeoutHandle = null;
    }
    room.turnDeadline = null;
  }

  scheduleBotDraftPicks(room) {
    for (const p of room.players) {
      if (!p.isBot || !p.alive || p.pendingDraftUid || p.hand.length === 0) continue;
      this.schedule(room, 500 + Math.floor(Math.random() * 900), () => {
        if ((room.phase !== 'select_pick1' && room.phase !== 'select_pick2') || !p.alive || p.pendingDraftUid) {
          return;
        }
        const pickUid = chooseBotDraftPick(p);
        if (pickUid) {
          this.submitDraftPick(room.code, p.id, pickUid);
        }
      });
    }
  }

  scheduleBotPlayAssignments(room) {
    for (const p of room.players) {
      if (!p.isBot || !p.alive || p.pendingPlayAssignments || p.chosenCards.length === 0) continue;
      this.schedule(room, 550 + Math.floor(Math.random() * 950), () => {
        if (room.phase !== 'play_phase' || !p.alive || p.pendingPlayAssignments) return;
        const assigns = chooseBotPlayAssignments(p, room);
        if (assigns.length) {
          this.submitPlayCards(room.code, p.id, assigns);
        }
      });
    }
  }

  scheduleBotPromptAnswers(room) {
    for (const prompt of [...room.pendingPrompts]) {
      const p = room.players.find((pl) => pl.id === prompt.playerId);
      if (!p || !p.isBot) continue;
      this.schedule(room, 550 + Math.floor(Math.random() * 600), () => {
        if (room.phase !== 'resolving_choices' && room.phase !== 'mob_discard') return;
        if (!room.pendingPrompts.some((pr) => pr.id === prompt.id)) return;
        this.submitPromptChoice(room.code, p.id, prompt.id, chooseBotPromptAnswer(prompt, p, room));
      });
    }
  }

  schedule(room, ms, fn) {
    const handle = setTimeout(() => {
      room.timers.delete(handle);
      fn();
    }, ms);
    room.timers.add(handle);
  }

  clearRoomTimers(room) {
    this.clearTurnTimeout(room);
    for (const t of room.timers) clearTimeout(t);
    room.timers.clear();
  }

  emit(room) {
    if (this.onRoomChanged) this.onRoomChanged(room);
  }

  getPlayerView(room, viewerId) {
    const viewer = room.players.find((p) => p.id === viewerId);
    const living = room.players.filter((p) => p.alive);
    const myLivingIdx = living.findIndex((p) => p.id === viewerId);
    const passLeftTarget =
      myLivingIdx >= 0 && living.length > 1
        ? living[(myLivingIdx + 1) % living.length]
        : null;
    const passFromRight =
      myLivingIdx >= 0 && living.length > 1
        ? living[(myLivingIdx - 1 + living.length) % living.length]
        : null;

    const isGameOver = room.phase === 'game_over';

    // Frozen snapshot: updated ONLY at setup and after a player is slain & Vampire Check completes!
    const knownAllyIds = viewer ? [...(viewer.knownAllyIds || [])] : [];

    const players = room.players.map((p) => {
      const isSelf = p.id === viewerId;
      const isAlly = knownAllyIds.includes(p.id);
      const canSeeRole = isSelf || isGameOver || !p.alive || p.roleRevealed || isAlly;
      // CRITICAL: Never leak that a living, unrevealed Turned Hunter is a Hunter to other Vampires!
      // They appear disguised as a 'vampire' ally in the Vampire Check snapshot.
      const disguisedAllyRole =
        isAlly && !isSelf && !isGameOver && p.alive && !p.roleRevealed ? 'vampire' : p.role;
      return {
        id: p.id,
        name: p.name,
        crest: p.crest,
        isBot: p.isBot,
        isHost: p.id === room.hostId,
        isSelf,
        isAlly,
        connected: p.connected,
        alive: p.alive,
        wounds: p.wounds,
        biteTokens: p.biteTokens,
        keepDownCount: p.keepDown.length,
        revealedKeepDown: p.keepDown.filter((c) => c.revealed).map((c) => c.cardId),
        keepUp: p.keepUp.map((c) => c.cardId),
        roundInstantsReceived: [...(p.roundInstantsReceived || [])],
        roleRevealed: p.roleRevealed,
        turnedRevealed: p.turnedRevealed,
        curedOriginal: p.curedOriginal,
        hasSealed:
          room.phase === 'select_pick1' || room.phase === 'select_pick2'
            ? Boolean(p.pendingDraftUid)
            : room.phase === 'play_phase'
              ? Boolean(p.pendingPlayAssignments)
              : false,
        revealedRole: canSeeRole ? disguisedAllyRole : null,
        isKnownVampire: isGameOver || isAlly || p.roleRevealed || p.turnedRevealed ? isVampireNow(p) : false,
        readyForNextRound: p.readyForNextRound,
      };
    });

    return {
      code: room.code,
      phase: room.phase,
      round: room.round,
      deckRemaining: room.deck.length,
      daylightActive: room.daylightActive,
      roundPeaceCount: room.roundPeaceCount || 0,
      roundHolyWaterReveals: room.roundHolyWaterReveals || [],
      roundCuredNotices: room.roundCuredNotices || [],
      passLeftTargetName: passLeftTarget?.name || null,
      passFromName: passFromRight?.name || null,
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      roleDistribution: getRoleDistribution(room.players.length),
      turnTimerSeconds: room.turnTimerSeconds,
      turnDeadline: room.turnDeadline,
      hostId: room.hostId,
      viewerId,
      isHost: viewerId === room.hostId,
      myRole: viewer?.role || null,
      myIsTurned: viewer ? viewer.turnedCount > 0 : false,
      myIsTurnedHunter: viewer ? isTurnedHunter(viewer) : false,
      myCuredOriginal: viewer ? viewer.curedOriginal : false,
      myKnowsTeammates: viewer ? viewer.knowsTeammates : false,
      myAlive: viewer ? viewer.alive : false,
      myWounds: viewer ? viewer.wounds : 0,
      myBiteTokens: viewer ? viewer.biteTokens : 0,
      myUnderTerror: viewer ? viewer.underTerror : false,
      myMustPlayAttack: viewer ? mustPlayAttackFromHand(viewer) : false,
      myHand: viewer ? viewer.hand : [],
      myChosenCards: viewer ? viewer.chosenCards : [],
      myPendingDraftUid: viewer ? viewer.pendingDraftUid : null,
      myPendingPlayAssignments: viewer ? viewer.pendingPlayAssignments : null,
      myKeepDown: viewer ? viewer.keepDown : [],
      myKeepUp: viewer ? viewer.keepUp : [],
      myRoundCardsReceived: viewer ? [...(viewer.roundCardsReceived || [])] : [],
      roundCardsResolved: Boolean(
        room.resolutionStage !== null ||
          room.phase === 'round_end' ||
          room.phase === 'game_over'
      ),
      myLastSentSummary: viewer ? viewer.lastSentSummary : null,
      myPrompts: room.pendingPrompts.filter((pr) => pr.playerId === viewerId),
      pendingPromptCount: room.pendingPrompts.length,
      pendingPromptNames: Array.from(
        new Set(
          room.pendingPrompts
            .map((pr) => room.players.find((pl) => pl.id === pr.playerId)?.name)
            .filter(Boolean)
        )
      ),
      myCanPlayDaylight: Boolean(
        room.phase === 'daylight_window' &&
          viewer?.alive &&
          viewer.keepDown.some((c) => c.cardId === 'daylight') &&
          !room.daylightDecidedIds.includes(viewerId)
      ),
      myCanPreResolve: Boolean(
        room.phase === 'pre_resolve' &&
          viewer?.alive &&
          viewer.keepDown.some(
            (c) => c.cardId === 'bait' || c.cardId === 'mob' || c.cardId === 'vervain'
          ) &&
          !room.preResolveDoneIds.includes(viewerId)
      ),
      knownAllyIds,
      players,
      lastRoundReport: room.lastRoundReport,
      finalResults: room.finalResults,
    };
  }
}
