import crypto from 'node:crypto';
import {
  ALL_CARD_DEFS,
  HAND_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  assignSecretRoles,
  createExactDeck,
  createGhostDeck,
  createMainDeck,
  createRevenantDeck,
  CANDY_CANE_STAKE_WOUNDS,
  KRAMPUS_KILL_WOUNDS,
  createKrampusDeck,
  createWerewolfDeck,
  createZombieDeck,
  getHybridKillWoundThreshold,
  getMortalLethalThreshold,
  getMaxPlayers,
  getNiceCount,
  getRoleDistribution,
  getTeamNow,
  getWolfKillWoundThreshold,
  isHybrid,
  isKrampus,
  isMortalNow,
  isRisenRevenant,
  isTransformedWolf,
  isTurnedHunter,
  isVampireNow,
  isWolfNow,
  isZombie,
  makeRemainsCard,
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
  applyRevenantDaylightWound,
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
      role: null, // 'human' | 'hunter' | 'vampire' | 'revenant' | 'necromancer'
      roleRevealed: false,
      revenantRisen: false,
      revenantFinalDead: false,
      isZombie: false,
      isGhost: false,
      wolfTransformed: false,
      isHybrid: false,
      hybridDeckChoice: 'both',
      knownWolfAllyIds: [],
      roleKnownToWolves: false,
      nonStatus: null, // 'naughty' | 'nice' | null (Krampus Expansion)
      nonRevealed: false,
      nonKnownToKrampus: false,
      knockedOut: false,
      knockedOutPending: false,
      poisonedThisRound: false,
      possessedBy: null,
      possessionPendingFrom: null,
      possessionCardUid: null,
      turnedCount: 0,
      turnedRevealed: false,
      curedOriginal: false,
      curedNeedsExtraWound: false,
      knowsTeammates: false,
      knownAllyIds: [],
      knownNecromancerId: null,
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
      revenantEnabled: false,
      revenantDeck: [],
      revenantDiscard: [],
      ghostEnabled: false,
      ghostDeck: [],
      ghostDiscard: [],
      necromancerEnabled: false,
      zombieDeck: [],
      zombieDiscard: [],
      krampusEnabled: false,
      krampusDeck: [],
      krampusDiscard: [],
      werewolfEnabled: false,
      werewolfDeck: [],
      werewolfDiscard: [],
      pendingDaylightPlayerId: null,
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
      roundRevenantRisenNotices: [],
      roundRevenantDamagedNotices: [],
      roundRemainsFoundNotices: [],
      roundTruthReveals: [],
      roundGhostRevivedNotices: [],
      roundZombieNotices: [],
      roundDisintegrationNotices: [],
      roundKrampusNotices: [],
      roundNonRevealNotices: [],
      roundWolfTransformNotices: [],
      roundHybridNotices: [],
      pendingDisintegrationSenders: [],
      revenantWon: false,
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
      // Defensive isolation: never allow rev_, ghost_, zmb_, krm_, or wolf_ cards into the main deck!
      const cleanMain = room.discard.filter((c) => {
        const u = String(c?.uid || '');
        return (
          !u.startsWith('rev_') &&
          !u.startsWith('ghost_') &&
          !u.startsWith('zmb_') &&
          !u.startsWith('krm_') &&
          !u.startsWith('wolf_')
        );
      });
      if (cleanMain.length > 0) {
        room.deck = shuffle(cleanMain);
        room.discard = [];
      } else {
        room.discard = [];
        room.deck = createMainDeck(
          room.revenantEnabled,
          room.necromancerEnabled,
          room.werewolfEnabled
        );
      }
    }
    return room.deck.pop();
  }

  drawOneWerewolf(room) {
    if (room.werewolfDeck.length === 0) {
      if (room.werewolfDiscard.length > 0) {
        room.werewolfDeck = shuffle(room.werewolfDiscard);
        room.werewolfDiscard = [];
      } else {
        room.werewolfDeck = createWerewolfDeck();
      }
    }
    return room.werewolfDeck.pop();
  }

  drawOneKrampus(room) {
    if (room.krampusDeck.length === 0) {
      if (room.krampusDiscard.length > 0) {
        room.krampusDeck = shuffle(room.krampusDiscard);
        room.krampusDiscard = [];
      } else {
        room.krampusDeck = createKrampusDeck();
      }
    }
    return room.krampusDeck.pop();
  }

  drawOneZombie(room) {
    if (room.zombieDeck.length === 0) {
      if (room.zombieDiscard.length > 0) {
        room.zombieDeck = shuffle(room.zombieDiscard);
        room.zombieDiscard = [];
      } else {
        room.zombieDeck = createZombieDeck();
      }
    }
    return room.zombieDeck.pop();
  }

  drawOneRevenant(room) {
    if (room.revenantDeck.length === 0) {
      if (room.revenantDiscard.length > 0) {
        room.revenantDeck = shuffle(room.revenantDiscard);
        room.revenantDiscard = [];
      } else {
        room.revenantDeck = createRevenantDeck();
      }
    }
    return room.revenantDeck.pop();
  }

  drawOneGhost(room) {
    if (room.ghostDeck.length === 0) {
      if (room.ghostDiscard.length > 0) {
        room.ghostDeck = shuffle(room.ghostDiscard);
        room.ghostDiscard = [];
      } else {
        room.ghostDeck = createGhostDeck();
      }
    }
    return room.ghostDeck.pop();
  }

  canDraftPick1(room, p) {
    if (p.alive && !p.knockedOut) return true;
    return Boolean(room.ghostEnabled && p.isGhost);
  }

  canDraftPick2(room, p) {
    return Boolean(p.alive && !p.knockedOut);
  }

  getPromptActorId(room, targetPlayer) {
    if (!targetPlayer) return null;
    if (!targetPlayer.possessedBy) return targetPlayer.id;
    const controller = room.players.find(
      (pl) =>
        pl.id === targetPlayer.possessedBy &&
        (pl.alive || (room.ghostEnabled && pl.isGhost))
    );
    return controller ? controller.id : targetPlayer.id;
  }

  enrichPrompt(room, pr) {
    const target = room.players.find((pl) => pl.id === pr.playerId);
    const actingPlayerId = this.getPromptActorId(room, target);
    if (target && actingPlayerId && actingPlayerId !== target.id) {
      return {
        ...pr,
        actingPlayerId,
        possessedTargetName: target.name,
        possessionCardUid: target.possessionCardUid || null,
      };
    }
    return {
      ...pr,
      actingPlayerId: pr.playerId,
      possessedTargetName: null,
      possessionCardUid: null,
    };
  }

  canPlayThisRound(room, p) {
    if (p.alive && !p.knockedOut) return true;
    return Boolean(room.ghostEnabled && p.isGhost);
  }

  applyNonLethalWounds(player, amount = 1) {
    if (isRisenRevenant(player)) return 0;
    let added = 0;
    for (let i = 0; i < amount; i++) {
      if (isMortalNow(player)) {
        const cap = getMortalLethalThreshold(player) - 1;
        if (player.wounds >= cap) break;
      }
      player.wounds += 1;
      added += 1;
    }
    return added;
  }

  tryTriggerBloodRitual(room, player) {
    const ritualCards = player.keepUp.filter((c) => c.cardId === 'blood_ritual');
    if (ritualCards.length < 3) return false;
    const ghosts = room.players.filter((pl) => pl.isGhost && !pl.alive && pl.role !== 'revenant');
    if (ghosts.length === 0) {
      room.roundEvents.push(
        `🕯️ ${player.name} holds 3 Blood Rituals (waiting for a Ghost to revive).`
      );
      return false;
    }
    // Discard 3 Blood Ritual cards
    let removed = 0;
    const kept = [];
    for (const c of player.keepUp) {
      if (c.cardId === 'blood_ritual' && removed < 3) {
        this.discardCardForPlayer(room, player, c);
        removed += 1;
      } else {
        kept.push(c);
      }
    }
    player.keepUp = kept;

    const dealt = this.applyNonLethalWounds(player, 2);
    const chosen = ghosts[Math.floor(Math.random() * ghosts.length)];
    chosen.isGhost = false;
    chosen.isZombie = false; // Zombie-Ghosts revert to their original role on revival!
    chosen.alive = true;
    chosen.wounds = 0;
    chosen.biteTokens = 0;
    chosen.turnedCount = 0;
    chosen.turnedRevealed = false;
    chosen.curedOriginal = false;
    chosen.curedNeedsExtraWound = false;
    chosen.underTerror = false;
    chosen.poisonedThisRound = false;
    chosen.knockedOut = false;
    chosen.knockedOutPending = false;
    chosen.possessedBy = null;
    chosen.possessionPendingFrom = null;
    chosen.keepUp = [];
    chosen.keepDown = [];
    chosen.hand = [];
    chosen.chosenCards = [];
    chosen.pendingDraftUid = null;
    chosen.pendingPlayAssignments = null;

    room.roundGhostRevivedNotices.push({
      playerId: chosen.id,
      playerName: chosen.name,
      crest: chosen.crest,
      reviverName: player.name,
    });
    room.roundEvents.push(
      `🕯️ Blood Ritual! ${player.name} discarded 3 Blood Rituals (+${dealt} non-lethal wound${dealt === 1 ? '' : 's'}) and revived ${chosen.name} as ${chosen.role.toUpperCase()}!`
    );
    return true;
  }

  returnRemainsToMainDeck(room) {
    let found = null;
    for (const pl of room.players) {
      const idx = pl.keepUp.findIndex((c) => c.cardId === 'remains');
      if (idx >= 0) {
        const [removed] = pl.keepUp.splice(idx, 1);
        found = removed;
      }
    }
    const alreadyInDeck = room.deck.some((c) => c.cardId === 'remains');
    const alreadyInDiscard = room.discard.findIndex((c) => c.cardId === 'remains');
    if (alreadyInDiscard >= 0) {
      const [removed] = room.discard.splice(alreadyInDiscard, 1);
      found = removed;
    }
    if (!alreadyInDeck) {
      room.deck = shuffle([...room.deck, found || makeRemainsCard()]);
    }
  }

  drawForPlayer(room, player) {
    // Zombies draw from the black Zombie Deck! (Even if originally Krampus!)
    if (isZombie(player)) {
      return this.drawOneZombie(room);
    }

    // Krampus draws from the Krampus Deck!
    if (isKrampus(player)) {
      return this.drawOneKrampus(room);
    }

    // Hybrids follow their chosen deck mix ('wolf' | 'main' | default 'both' -> main here, mixed in beginSelectionPick1)
    if (isHybrid(player)) {
      return player.hybridDeckChoice === 'wolf'
        ? this.drawOneWerewolf(room)
        : this.drawOne(room);
    }

    // Transformed Werewolves draw from the blue Werewolf Deck!
    if (isTransformedWolf(player)) {
      return this.drawOneWerewolf(room);
    }

    // Risen Revenant draws from the Revenant Deck (handles immediate Reburial!)
    if (isRisenRevenant(player)) {
      for (let guard = 0; guard < 12; guard++) {
        const card = this.drawOneRevenant(room);
        if (card.cardId === 'reburial') {
          room.revenantDiscard.push(card);
          this.returnRemainsToMainDeck(room);
          room.roundEvents.push(
            `⚰️ Reburial! ${player.name} shuffled the Remains back into the main deck!`
          );
          continue;
        }
        return card;
      }
      return this.drawOneRevenant(room);
    }

    // Normal living players draw from the main deck (handles immediate face-up Remains!)
    for (let guard = 0; guard < 12; guard++) {
      const card = this.drawOne(room);
      if (card.cardId === 'remains') {
        player.keepUp.push(card);
        room.roundRemainsFoundNotices.push({
          playerId: player.id,
          playerName: player.name,
          crest: player.crest,
        });
        room.roundEvents.push(
          `⚱️ ${player.name} drew the REMAINS card and placed it face-up! If ${player.name} dies, the Revenant WINS!`
        );
        continue;
      }
      return card;
    }
    return this.drawOne(room);
  }

  discardCardForPlayer(room, player, card) {
    if (!card) return;
    const isRevCard =
      player?.role === 'revenant' &&
      player?.revenantRisen &&
      ['blood_lust', 'claws', 'eclipse', 'hallucination', 'haunted', 'horror', 'poison', 'possession', 'rage', 'reburial', 'revelation', 'vengeance'].includes(card.cardId);
    if (isRevCard || String(card.uid || '').startsWith('rev_')) {
      room.revenantDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (String(card.uid || '').startsWith('ghost_')) {
      room.ghostDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (String(card.uid || '').startsWith('zmb_')) {
      room.zombieDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (String(card.uid || '').startsWith('krm_')) {
      room.krampusDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (String(card.uid || '').startsWith('wolf_')) {
      room.werewolfDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else {
      this.discardCard(room, card);
    }
  }

  discardCard(room, card) {
    if (!card) return;
    const uid = String(card.uid || '');
    if (uid.startsWith('rev_')) {
      room.revenantDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (uid.startsWith('ghost_')) {
      room.ghostDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (uid.startsWith('zmb_')) {
      room.zombieDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (uid.startsWith('krm_')) {
      room.krampusDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else if (uid.startsWith('wolf_')) {
      room.werewolfDiscard.push({ uid: card.uid, cardId: card.cardId });
    } else {
      room.discard.push({ uid: card.uid, cardId: card.cardId });
    }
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
    const maxPlayers = getMaxPlayers(
      room.revenantEnabled,
      room.necromancerEnabled,
      room.krampusEnabled,
      room.werewolfEnabled
    );
    if (room.players.length >= maxPlayers) {
      return { error: `Room is full (maximum ${maxPlayers} players).` };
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
    const maxPlayers = getMaxPlayers(
      room.revenantEnabled,
      room.necromancerEnabled,
      room.krampusEnabled,
      room.werewolfEnabled
    );
    if (room.players.length >= maxPlayers) {
      return { error: `Room is full (${maxPlayers} players max).` };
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

  setExpansion(
    code,
    requesterId,
    { revenantEnabled, ghostEnabled, necromancerEnabled, krampusEnabled, werewolfEnabled }
  ) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== requesterId) return { error: 'Only the host can change expansions.' };
    if (room.phase !== 'lobby') return { error: 'Change expansions before starting the game.' };
    const nextRev = typeof revenantEnabled === 'boolean' ? revenantEnabled : room.revenantEnabled;
    const nextNec = typeof necromancerEnabled === 'boolean' ? necromancerEnabled : room.necromancerEnabled;
    const nextKrm = typeof krampusEnabled === 'boolean' ? krampusEnabled : room.krampusEnabled;
    const nextWolf = typeof werewolfEnabled === 'boolean' ? werewolfEnabled : room.werewolfEnabled;
    if (nextRev && nextNec && room.players.length < 4) {
      return { error: 'Revenant and Necromancer require at least 4 players together.' };
    }
    const nextMax = getMaxPlayers(nextRev, nextNec, nextKrm, nextWolf);
    if (room.players.length > nextMax) {
      return { error: `Cannot disable expansion with ${room.players.length} players in room (max ${nextMax}). Remove extra players first.` };
    }
    if (typeof revenantEnabled === 'boolean') room.revenantEnabled = revenantEnabled;
    if (typeof ghostEnabled === 'boolean') room.ghostEnabled = ghostEnabled;
    if (typeof necromancerEnabled === 'boolean') room.necromancerEnabled = necromancerEnabled;
    if (typeof krampusEnabled === 'boolean') room.krampusEnabled = krampusEnabled;
    if (typeof werewolfEnabled === 'boolean') room.werewolfEnabled = werewolfEnabled;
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
    const maxPlayers = getMaxPlayers(
      room.revenantEnabled,
      room.necromancerEnabled,
      room.krampusEnabled,
      room.werewolfEnabled
    );
    if (room.players.length > maxPlayers) {
      return { error: `Bite supports at most ${maxPlayers} players with these expansions.` };
    }
    if (room.revenantEnabled && room.necromancerEnabled && room.players.length < 4) {
      return { error: 'Revenant and Necromancer cannot be used together in a 3-player game (need 4+).' };
    }

    this.clearRoomTimers(room);
    const roles = assignSecretRoles(
      room.players.length,
      room.revenantEnabled,
      room.necromancerEnabled,
      room.krampusEnabled,
      room.werewolfEnabled
    );

    room.deck = createMainDeck(room.revenantEnabled, room.necromancerEnabled, room.werewolfEnabled);
    room.discard = [];
    room.revenantDeck = room.revenantEnabled ? createRevenantDeck() : [];
    room.revenantDiscard = [];
    room.ghostDeck = room.ghostEnabled ? createGhostDeck() : [];
    room.ghostDiscard = [];
    room.zombieDeck = room.necromancerEnabled ? createZombieDeck() : [];
    room.zombieDiscard = [];
    room.krampusDeck = room.krampusEnabled ? createKrampusDeck() : [];
    room.krampusDiscard = [];
    room.werewolfDeck = room.werewolfEnabled ? createWerewolfDeck() : [];
    room.werewolfDiscard = [];
    room.pendingDaylightPlayerId = null;
    room.revenantWon = false;
    room.round = 1;
    room.lastRoundReport = null;
    room.finalResults = null;

    room.players.forEach((p, idx) => {
      p.role = roles[idx];
      // Krampus is revealed and known to all players at the start of the game!
      p.roleRevealed = p.role === 'krampus';
      p.revenantRisen = false;
      p.revenantFinalDead = false;
      p.isZombie = false;
      p.isGhost = false;
      p.wolfTransformed = false;
      p.isHybrid = false;
      p.hybridDeckChoice = 'both';
      p.knownWolfAllyIds = [];
      p.roleKnownToWolves = false;
      p.nonStatus = null;
      p.nonRevealed = false;
      p.nonKnownToKrampus = false;
      p.knockedOut = false;
      p.knockedOutPending = false;
      p.poisonedThisRound = false;
      p.possessedBy = null;
      p.possessionPendingFrom = null;
      p.possessionCardUid = null;
      p.turnedCount = 0;
      p.turnedRevealed = false;
      p.curedOriginal = false;
      p.curedNeedsExtraWound = false;
      // Rulebook setup: ONLY Original Vampires identify each other at game start!
      p.knowsTeammates = p.role === 'vampire';
      p.knownAllyIds = [];
      p.knownNecromancerId = null;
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
      p.roundInstantItems = [];
      p.roundCardsReceived = [];
      p.roundCardItemsReceived = [];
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

    // Werewolf Expansion: Alpha Werewolves identify each other at setup!
    const alphaWolves = room.players.filter((pl) => pl.role === 'werewolf');
    for (const w of alphaWolves) {
      w.knownWolfAllyIds = alphaWolves
        .filter((other) => other.id !== w.id)
        .map((other) => other.id);
    }

    // Krampus Expansion: secretly distribute Naughty or Nice cards to all players EXCEPT Krampus!
    if (room.krampusEnabled) {
      const nonKrampus = room.players.filter((pl) => pl.role !== 'krampus');
      const niceCount = Math.min(getNiceCount(room.players.length), nonKrampus.length);
      const nonPool = shuffle([
        ...Array(niceCount).fill('nice'),
        ...Array(Math.max(0, nonKrampus.length - niceCount)).fill('naughty'),
      ]);
      nonKrampus.forEach((pl, i) => {
        pl.nonStatus = nonPool[i];
        pl.nonRevealed = false;
        pl.nonKnownToKrampus = false;
      });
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
    room.roundRevenantRisenNotices = [];
    room.roundRevenantDamagedNotices = [];
    room.roundRemainsFoundNotices = [];
    room.roundTruthReveals = [];
    room.roundGhostRevivedNotices = [];
    room.roundZombieNotices = [];
    room.roundDisintegrationNotices = [];
    room.roundKrampusNotices = [];
    room.roundNonRevealNotices = [];
    room.roundWolfTransformNotices = [];
    room.roundHybridNotices = [];
    room.pendingDisintegrationSenders = [];
    room.pendingDaylightPlayerId = null;
    room.pendingPrompts = [];
    room.pendingWeaponPrompts = [];
    room.pendingAttacks = null;
    room.resolutionStage = null;

    for (const p of room.players) {
      p.underTerror = false;
      p.poisonedThisRound = false;
      // Clear last round's Knocked Out status & discard expired card
      if (p.knockedOut) {
        p.knockedOut = false;
        p.keepUp = p.keepUp.filter((c) => {
          if (c.cardId === 'knocked_out') {
            this.discardCardForPlayer(room, null, c);
            return false;
          }
          return true;
        });
      }
      if (p.knockedOutPending) {
        if (p.alive) {
          p.knockedOut = true;
          p.possessionPendingFrom = null;
          p.possessionCardUid = null;
          p.keepUp = p.keepUp.filter((c) => {
            if (c.cardId === 'possession') {
              this.discardCardForPlayer(room, null, c);
              return false;
            }
            return true;
          });
        } else {
          p.keepUp = p.keepUp.filter((c) => {
            if (c.cardId === 'knocked_out') {
              this.discardCardForPlayer(room, null, c);
              return false;
            }
            return true;
          });
        }
        p.knockedOutPending = false;
      }
      // Clear previous round's active Possession, then promote any pending Possession from last round!
      if (p.possessedBy) {
        p.possessedBy = null;
        p.possessionCardUid = null;
        p.keepUp = p.keepUp.filter((c) => {
          if (c.cardId === 'possession') {
            this.discardCardForPlayer(room, null, c);
            return false;
          }
          return true;
        });
      }
      if (p.possessionPendingFrom) {
        const controller = room.players.find(
          (x) =>
            x.id === p.possessionPendingFrom &&
            (x.alive || (room.ghostEnabled && x.isGhost))
        );
        if (controller && p.alive && !p.knockedOut) {
          p.possessedBy = controller.id;
        } else {
          p.possessionCardUid = null;
          p.keepUp = p.keepUp.filter((c) => {
            if (c.cardId === 'possession') {
              this.discardCardForPlayer(room, null, c);
              return false;
            }
            return true;
          });
        }
        p.possessionPendingFrom = null;
      }
      p.hand = [];
      p.chosenCards = [];
      p.pendingDraftUid = null;
      p.pendingPlayAssignments = null;
      p.roundInstantsReceived = [];
      p.roundInstantItems = [];
      p.roundCardsReceived = [];
      p.roundCardItemsReceived = [];
      p.readyForNextRound = p.isBot || (!p.alive && !(room.ghostEnabled && p.isGhost));
    }

    // Daylight check BEFORE cards are drawn / Selection Phase!
    const daylightHolders = room.players.filter(
      (p) => p.alive && !p.knockedOut && p.keepDown.some((c) => c.cardId === 'daylight')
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
    if (room.pendingDaylightPlayerId) return { error: 'Waiting on Eclipse response for a Daylight card.' };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
    if (!p) return { error: 'Cannot play Daylight right now.' };
    const removed = removeKeepDownByType(p, 'daylight');
    if (!removed) return { error: 'You do not hold a Daylight card.' };
    this.discardCard(room, removed);
    room.pendingDaylightPlayerId = playerId;

    // Check if any living non-knocked-out player holds an Eclipse card face-down to block Daylight!
    const eclipseHolders = room.players.filter(
      (pl) => pl.alive && !pl.knockedOut && pl.keepDown.some((c) => c.cardId === 'eclipse')
    );
    if (eclipseHolders.length > 0) {
      room.pendingPrompts = eclipseHolders.map((eh) => ({
        id: crypto.randomUUID(),
        type: 'choose_eclipse',
        playerId: eh.id,
        title: 'Eclipse — Block Daylight?',
        subtitle: `${p.name} played Daylight! Discard Eclipse to completely prevent it?`,
        options: eh.keepDown
          .filter((c) => c.cardId === 'eclipse')
          .map((c) => ({ uid: c.uid, cardId: 'eclipse' })),
      }));
      room.updatedAt = Date.now();
      this.emit(room);
      this.scheduleBotPromptAnswers(room);
      return { ok: true };
    }

    this.resolveSuccessfulDaylight(room, playerId);
    return { ok: true };
  }

  resolveSuccessfulDaylight(room, daylightPlayerId) {
    const p = room.players.find((pl) => pl.id === daylightPlayerId);
    room.daylightActive = true;
    room.pendingDaylightPlayerId = null;
    room.roundEvents.push(
      `☀️ ${p?.name || 'A player'} played Daylight — Bite, Turned & Mist Form are blocked this round!`
    );

    // If the Daylight player holds the Remains face-up, deal 1 Wound to the risen Revenant!
    const holdsRemains = Boolean(p && p.keepUp.some((c) => c.cardId === 'remains'));
    if (holdsRemains) {
      const rev = room.players.find((pl) => isRisenRevenant(pl) && pl.alive);
      if (rev) {
        const finalDeath = applyRevenantDaylightWound(rev);
        room.roundRevenantDamagedNotices.push({
          playerId: rev.id,
          playerName: rev.name,
          crest: rev.crest,
          attackerName: p.name,
          wounds: rev.wounds,
          maxWounds: 3,
          finalDeath,
        });
        if (finalDeath) {
          rev.alive = false;
          rev.revenantFinalDead = true;
          room.roundEvents.push(
            `☀️ ${p.name}'s Daylight struck ${rev.name} (3 wounds) — THE REVENANT IS LAID TO REST FOR GOOD!`
          );
          const outcome = checkWinCondition(room.players, { revenantWon: Boolean(room.revenantWon) });
          if (outcome) {
            room.finalResults = {
              ...outcome,
              roundsPlayed: room.round,
              players: room.players.map((pl) => ({
                id: pl.id,
                name: pl.name,
                crest: pl.crest,
                role: pl.role,
                turnedCount: pl.turnedCount,
                isTurnedHunter: isTurnedHunter(pl),
                curedOriginal: pl.curedOriginal,
                wounds: pl.wounds,
                biteTokens: pl.biteTokens,
                alive: pl.alive,
                isBot: pl.isBot,
              })),
            };
            room.phase = 'game_over';
            room.updatedAt = Date.now();
            this.emit(room);
            return;
          }
        } else {
          room.roundEvents.push(
            `☀️ ${p.name}'s Daylight burned the Revenant (${rev.name}: ${rev.wounds}/3 wounds)!`
          );
        }
      }
    }

    this.beginSelectionPick1(room);
  }

  skipDaylight(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'daylight_window') return { ok: false };
    if (room.pendingDaylightPlayerId) return { ok: false };
    const actor = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
    if (!actor) return { ok: false };
    if (!room.daylightDecidedIds.includes(playerId)) {
      room.daylightDecidedIds.push(playerId);
    }
    const holders = room.players.filter(
      (p) => p.alive && !p.knockedOut && p.keepDown.some((c) => c.cardId === 'daylight')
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
      if (p.alive && !p.knockedOut) {
        if (isHybrid(p)) {
          if (p.hybridDeckChoice === 'wolf') {
            p.hand = [this.drawOneWerewolf(room), this.drawOneWerewolf(room), this.drawOneWerewolf(room)];
          } else if (p.hybridDeckChoice === 'main') {
            p.hand = [this.drawOne(room), this.drawOne(room), this.drawOne(room)];
          } else {
            // Default 'both': 2 from main + 1 from werewolf deck!
            p.hand = [this.drawOne(room), this.drawOne(room), this.drawOneWerewolf(room)];
          }
        } else {
          p.hand = [
            this.drawForPlayer(room, p),
            this.drawForPlayer(room, p),
            this.drawForPlayer(room, p),
          ];
        }
      } else if (room.ghostEnabled && p.isGhost && !p.alive && p.role !== 'revenant') {
        // Ghost Expansion: draw 2 from Ghost Deck, keep 1 to play, discard 2nd (no passing!)
        p.hand = [this.drawOneGhost(room), this.drawOneGhost(room)];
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

  submitDraftPick(code, playerId, cardUid, targetPlayerId = null) {
    const room = this.rooms.get(code);
    if (!room || (room.phase !== 'select_pick1' && room.phase !== 'select_pick2')) {
      return { error: 'Not in Selection Phase.' };
    }
    const actingId = targetPlayerId || playerId;
    const p = room.players.find((pl) => pl.id === actingId);
    const eligible =
      room.phase === 'select_pick1'
        ? p && this.canDraftPick1(room, p)
        : p && this.canDraftPick2(room, p);
    if (!eligible) return { error: 'You are not drafting this step.' };
    if (targetPlayerId && targetPlayerId !== playerId && p.possessedBy !== playerId) {
      return { error: 'You are not controlling this player.' };
    }
    if (p.possessedBy && p.possessedBy !== playerId) {
      return { error: 'You are Possessed — another player is choosing your cards this round.' };
    }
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

    const activeDrafters = room.players.filter((pl) =>
      room.phase === 'select_pick1' ? this.canDraftPick1(room, pl) : this.canDraftPick2(room, pl)
    );
    if (activeDrafters.every((pl) => Boolean(pl.pendingDraftUid))) {
      if (room.phase === 'select_pick1') {
        this.resolveDraftPick1AndPassLeft(room);
      } else {
        this.resolveDraftPick2(room);
      }
    }
    return { ok: true };
  }

  unselectDraftPick(code, playerId, targetPlayerId = null) {
    const room = this.rooms.get(code);
    if (!room || (room.phase !== 'select_pick1' && room.phase !== 'select_pick2')) {
      return { ok: false };
    }
    const actingId = targetPlayerId || playerId;
    const p = room.players.find((pl) => pl.id === actingId);
    const eligible =
      room.phase === 'select_pick1'
        ? p && this.canDraftPick1(room, p)
        : p && this.canDraftPick2(room, p);
    if (!eligible) return { ok: false };
    if (targetPlayerId && targetPlayerId !== playerId && p.possessedBy !== playerId) {
      return { ok: false };
    }
    if (p.possessedBy && p.possessedBy !== playerId) {
      return { ok: false };
    }
    p.pendingDraftUid = null;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  resolveDraftPick1AndPassLeft(room) {
    this.clearTurnTimeout(room);
    const livingActive = room.players.filter((p) => p.alive && !p.knockedOut);
    const mainLiving = livingActive.filter(
      (p) => !isRisenRevenant(p) && !isZombie(p) && !isKrampus(p) && !isTransformedWolf(p) && !isHybrid(p)
    );
    const remainingHands = [];

    for (const p of mainLiving) {
      const idx = p.hand.findIndex((c) => c.uid === p.pendingDraftUid);
      const safeIdx = idx >= 0 ? idx : 0;
      const [kept] = p.hand.splice(safeIdx, 1);
      if (kept) p.chosenCards.push(kept);
      p.pendingDraftUid = null;
      remainingHands.push(p.hand);
    }

    // Pass the other 2 main-deck cards to the next active living main-deck player LEFT
    const n = mainLiving.length;
    for (let i = 0; i < n; i++) {
      const targetIdx = (i + 1) % n;
      mainLiving[targetIdx].hand = remainingHands[i];
    }

    // Transformed Werewolves pass 2 left ONLY among themselves (solo wolf keeps without passing!)
    const wolfRing = livingActive.filter((p) => isTransformedWolf(p) && !isHybrid(p) && !isZombie(p));
    if (wolfRing.length >= 2) {
      const wolfRem = [];
      for (const w of wolfRing) {
        const idx = w.hand.findIndex((c) => c.uid === w.pendingDraftUid);
        const safeIdx = idx >= 0 ? idx : 0;
        const [kept] = w.hand.splice(safeIdx, 1);
        if (kept) w.chosenCards.push(kept);
        w.pendingDraftUid = null;
        wolfRem.push(w.hand);
      }
      for (let i = 0; i < wolfRing.length; i++) {
        wolfRing[(i + 1) % wolfRing.length].hand = wolfRem[i];
      }
    } else if (wolfRing.length === 1) {
      const w = wolfRing[0];
      const idx = w.hand.findIndex((c) => c.uid === w.pendingDraftUid);
      const safeIdx = idx >= 0 ? idx : 0;
      const [kept] = w.hand.splice(safeIdx, 1);
      if (kept) w.chosenCards.push(kept);
      w.pendingDraftUid = null;
    }

    // Risen Revenant, Zombies, Krampus, & Hybrids keep 1 from their own hand without passing!
    for (const solo of livingActive.filter(
      (p) => isRisenRevenant(p) || isZombie(p) || isKrampus(p) || isHybrid(p)
    )) {
      const idx = solo.hand.findIndex((c) => c.uid === solo.pendingDraftUid);
      const safeIdx = idx >= 0 ? idx : 0;
      const [kept] = solo.hand.splice(safeIdx, 1);
      if (kept) solo.chosenCards.push(kept);
      solo.pendingDraftUid = null;
    }

    // Ghosts keep 1 of their 2 Ghost Deck cards and discard the 2nd (never pass!)
    if (room.ghostEnabled) {
      for (const g of room.players.filter((p) => p.isGhost && !p.alive && p.role !== 'revenant')) {
        if (g.hand.length > 0) {
          const idx = g.hand.findIndex((c) => c.uid === g.pendingDraftUid);
          const safeIdx = idx >= 0 ? idx : 0;
          const [kept] = g.hand.splice(safeIdx, 1);
          if (kept) g.chosenCards.push(kept);
          while (g.hand.length > 0) {
            this.discardCardForPlayer(room, g, g.hand.pop());
          }
        }
        g.pendingDraftUid = null;
      }
    }

    // If no active living players remain to pick a 2nd card (e.g., all knocked out), advance straight out of draft!
    if (livingActive.length === 0) {
      this.resolveDraftPick2(room);
      return;
    }

    room.phase = 'select_pick2';
    room.updatedAt = Date.now();
    this.armTurnTimer(room);
    this.scheduleBotDraftPicks(room);
    this.emit(room);
  }

  resolveDraftPick2(room) {
    this.clearTurnTimeout(room);
    const living = room.players.filter((p) => p.alive && !p.knockedOut);

    for (const p of living) {
      if (p.hand.length > 0) {
        const idx = p.hand.findIndex((c) => c.uid === p.pendingDraftUid);
        const safeIdx = idx >= 0 ? idx : 0;
        const [kept] = p.hand.splice(safeIdx, 1);
        if (kept) p.chosenCards.push(kept);
        // Discard the last remaining card face-down!
        while (p.hand.length > 0) {
          this.discardCardForPlayer(room, p, p.hand.pop());
        }
      }
      p.pendingDraftUid = null;
    }

    // Pre-resolve window: Bait, Mob, Vervain, Hallucination, Horror
    const preHolders = living.filter((p) => this.hasPreResolveCard(p));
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
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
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
    } else if (action === 'hallucination') {
      const card = removeKeepDownByType(p, 'hallucination');
      if (!card) return { error: 'You do not hold Hallucination.' };
      this.discardCardForPlayer(room, p, card);
      room.pendingPrompts.push({
        id: crypto.randomUUID(),
        type: 'choose_hallucination_targets',
        playerId: p.id,
        sourceCardUid: card.uid,
        title: 'Hallucination!',
        subtitle: 'Choose 2 living players to swap their chosen hands this round.',
      });
      room.roundEvents.push(`🌀 ${p.name} triggered Hallucination!`);
      room.updatedAt = Date.now();
      this.emit(room);
      this.scheduleBotPromptAnswers(room);
      return { ok: true };
    } else if (action === 'horror') {
      const card = removeKeepDownByType(p, 'horror');
      if (!card) return { error: 'You do not hold Horror.' };
      this.discardCardForPlayer(room, p, card);
      room.pendingPrompts.push({
        id: crypto.randomUUID(),
        type: 'choose_horror_target',
        playerId: p.id,
        sourceCardUid: card.uid,
        title: 'Horror!',
        subtitle: 'Choose any living player to discard their entire chosen hand this round.',
      });
      room.roundEvents.push(`😱 ${p.name} triggered Horror!`);
      room.updatedAt = Date.now();
      this.emit(room);
      this.scheduleBotPromptAnswers(room);
      return { ok: true };
    } else if (action === 'vervain_curse') {
      return this.useVervainRemoveCurse(code, playerId);
    } else {
      return { error: 'Unknown Keep-Down action.' };
    }

    if (!this.hasPreResolveCard(p) && !room.preResolveDoneIds.includes(playerId)) {
      room.preResolveDoneIds.push(playerId);
    }

    this.advancePreResolveIfReady(room);
    return { ok: true };
  }

  hasPreResolveCard(player) {
    if (player.knockedOut) return false;
    return player.keepDown.some(
      (c) =>
        c.cardId === 'bait' ||
        c.cardId === 'mob' ||
        c.cardId === 'vervain' ||
        c.cardId === 'hallucination' ||
        c.cardId === 'horror'
    );
  }

  advancePreResolveIfReady(room) {
    if (room.phase !== 'pre_resolve') return;
    if (room.pendingPrompts.length > 0) {
      room.updatedAt = Date.now();
      this.emit(room);
      return;
    }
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
      p.pendingPlayAssignments = p.chosenCards.length === 0 ? [] : null;
    }
    room.phase = 'play_phase';
    room.updatedAt = Date.now();
    if (
      room.players
        .filter((pl) => this.canPlayThisRound(room, pl))
        .every((pl) => Boolean(pl.pendingPlayAssignments))
    ) {
      this.finishPlayPhase(room);
      return;
    }
    this.armTurnTimer(room);
    this.scheduleBotPlayAssignments(room);
    this.emit(room);
  }

  submitPlayCards(code, playerId, assignments, targetPlayerId = null) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'play_phase') return { error: 'Not in Play Phase.' };
    const actingId = targetPlayerId || playerId;
    const p = room.players.find((pl) => pl.id === actingId && this.canPlayThisRound(room, pl));
    if (!p) return { error: 'You cannot play cards this round.' };
    if (targetPlayerId && targetPlayerId !== playerId && p.possessedBy !== playerId) {
      return { error: 'You are not controlling this player.' };
    }
    if (p.possessedBy && p.possessedBy !== playerId) {
      return { error: 'You are Possessed — another player is playing your cards this round.' };
    }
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
      if (!target) return { error: 'Pick living players as targets (Ghosts cannot be targeted).' };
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

    if (
      room.players
        .filter((pl) => this.canPlayThisRound(room, pl))
        .every((pl) => Boolean(pl.pendingPlayAssignments))
    ) {
      this.finishPlayPhase(room);
    }
    return { ok: true };
  }

  unselectPlayCards(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'play_phase') return { ok: false };
    const p = room.players.find((pl) => pl.id === playerId && this.canPlayThisRound(room, pl));
    if (!p) return { ok: false };
    p.pendingPlayAssignments = null;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  finishPlayPhase(room) {
    this.clearTurnTimeout(room);
    const actors = room.players.filter((p) => this.canPlayThisRound(room, p));
    const byId = new Map(room.players.map((p) => [p.id, p]));
    room.roundPasses = [];

    for (const p of actors) {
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
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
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
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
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

  useRemoveRevenantStatus(code, playerId, statusCardId) {
    const room = this.rooms.get(code);
    if (!room || room.phase === 'lobby' || room.phase === 'game_over') {
      return { error: 'Cannot do that right now.' };
    }
    if (statusCardId !== 'haunted' && statusCardId !== 'vengeance') {
      return { error: 'Only Haunted or Vengeance can be removed with Cross/Bible.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
    if (!p) return { error: 'Player not found.' };
    const statusIdx = p.keepUp.findIndex((c) => c.cardId === statusCardId);
    if (statusIdx < 0) return { error: `You do not have ${statusCardId}.` };
    const holy = removeKeepDownByType(p, 'cross') || removeKeepDownByType(p, 'bible');
    if (!holy) return { error: 'You need a face-down Cross or Bible.' };
    const [removedStatus] = p.keepUp.splice(statusIdx, 1);
    this.discardCard(room, holy);
    this.discardCardForPlayer(room, null, removedStatus);
    room.roundEvents.push(
      `✝️ ${p.name} discarded ${describeCardShort(holy.cardId)} to remove ${describeCardShort(statusCardId)}!`
    );
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  shuffleFaceDownNoN(room) {
    // Only shuffle unrevealed (face-down) NoN cards among living non-Krampus players!
    const eligible = room.players.filter(
      (pl) => pl.alive && pl.role !== 'krampus' && pl.nonStatus && !pl.nonRevealed
    );
    if (eligible.length < 2) return false;
    const pool = shuffle(eligible.map((pl) => pl.nonStatus));
    eligible.forEach((pl, i) => {
      pl.nonStatus = pool[i];
      pl.nonKnownToKrampus = false; // Cards moved, so Krampus must re-discover!
    });
    room.roundEvents.push(
      `🔀 All ${eligible.length} players with face-down Naughty or Nice cards randomly traded them!`
    );
    return true;
  }

  woundKrampus(room, amount, reason) {
    const krampus = room.players.find((pl) => pl.alive && isKrampus(pl));
    if (!krampus || amount <= 0) return false;
    krampus.wounds += amount;
    room.roundEvents.push(
      `🎅 ${krampus.name} (Krampus) took +${amount} wound(s) from ${reason} (${krampus.wounds}/${KRAMPUS_KILL_WOUNDS} — killed by Holy Water at 5+)!`
    );
    return true;
  }

  useWolfsbaneRemoveVenom(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase === 'lobby' || room.phase === 'game_over') {
      return { error: 'Cannot use Wolfsbane right now.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
    if (!p) return { error: 'Player not found.' };
    const venomIdx = p.keepUp.findIndex((c) => c.cardId === 'wolf_venom');
    if (venomIdx < 0) return { error: 'You do not have Wolf Venom.' };
    const wb = removeKeepDownByType(p, 'wolfsbane');
    if (!wb) return { error: 'You do not hold a Wolfsbane card.' };
    const [removedVenom] = p.keepUp.splice(venomIdx, 1);
    this.discardCard(room, wb);
    this.discardCardForPlayer(room, null, removedVenom);
    room.roundEvents.push(`🌸 ${p.name} used Wolfsbane to remove Wolf Venom!`);
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  setHybridDeckChoice(code, playerId, choice) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    const p = room.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p || !isHybrid(p)) return { error: 'Only Hybrids can choose their deck mix.' };
    if (!['main', 'wolf', 'both'].includes(choice)) return { error: 'Invalid deck choice.' };
    p.hybridDeckChoice = choice;
    room.updatedAt = Date.now();
    this.emit(room);
    return { ok: true };
  }

  transformIntoWolf(room, p) {
    p.wolfTransformed = true;
    p.roleRevealed = true;
    p.keepDown = p.keepDown.filter((c) => {
      if (c.cardId === 'wolf_bite') {
        this.discardCardForPlayer(room, null, c);
        return false;
      }
      return true;
    });
    room.roundWolfTransformNotices.push({
      playerId: p.id,
      playerName: p.name,
      crest: p.crest,
      role: p.role,
    });
    room.roundEvents.push(
      `🐺🌕 ${p.name} transformed into a WEREWOLF and now plays from the blue Werewolf Deck!`
    );
    const wolfPack = room.players.filter((pl) => isWolfNow(pl));
    for (const pl of room.players) {
      if (isWolfNow(pl)) {
        pl.knownWolfAllyIds = wolfPack
          .filter((other) => other.id !== pl.id)
          .map((other) => other.id);
      } else {
        pl.knownWolfAllyIds = [];
      }
    }
  }

  becomeHybrid(room, p) {
    p.isHybrid = true;
    p.wolfTransformed = true;
    p.roleRevealed = true;
    p.turnedCount = 0;
    p.turnedRevealed = false;
    p.hybridDeckChoice = 'both';
    p.keepDown = p.keepDown.filter((c) => {
      if (c.cardId === 'wolf_bite' || c.cardId === 'turned') {
        this.discardCardForPlayer(room, null, c);
        return false;
      }
      return true;
    });
    room.roundHybridNotices.push({
      playerId: p.id,
      playerName: p.name,
      crest: p.crest,
      role: p.role,
    });
    room.roundEvents.push(
      `🦇🐺 ${p.name} transformed into a HYBRID (Solo Team — kill ALL players! 5+ wnd [6+ Hunter] + Stake OR Revolver+Silver Bullet)!`
    );
  }

  useFruitCake(code, playerId) {
    const room = this.rooms.get(code);
    if (!room || room.phase === 'lobby' || room.phase === 'game_over') {
      return { error: 'Cannot use Fruit Cake right now.' };
    }
    const p = room.players.find((pl) => pl.id === playerId && pl.alive && !pl.knockedOut);
    if (!p) return { error: 'Player not found.' };
    const blocked =
      isRisenRevenant(p) ||
      Boolean(p.poisonedThisRound) ||
      p.keepUp.some((c) => c.cardId === 'curse' || c.cardId === 'spoiled_nog' || c.cardId === 'wolf_venom');
    if (blocked) return { error: 'You cannot heal right now (Cursed, Poisoned, or Spoiled Nog).' };
    if (p.wounds <= 0 && p.biteTokens <= 0) {
      return { error: 'You have no wounds or bites to remove.' };
    }
    const card = removeKeepDownByType(p, 'fruit_cake');
    if (!card) return { error: 'You do not hold Fruit Cake.' };
    this.discardCard(room, card);
    if (p.wounds > 0) p.wounds -= 1;
    else if (p.biteTokens > 0) p.biteTokens -= 1;
    room.roundEvents.push(`🍰 ${p.name} ate Fruit Cake to remove 1 wound/bite!`);
    room.updatedAt = Date.now();
    this.emit(room);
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
        regenerateInstants: 0,
        peaceCount: 0,
        healsRemaining: 0,
        healChoices: [],
        blockedWounds: 0,
        blockedBites: 0,
        blockedStakes: 0,
        infectCardsReceived: [],
        spoiledNogCardsReceived: [],
        nogCleanseCount: 0,
        holyWaterHits: 0,
        candyCaneStakes: 0,
        revolverHits: [],
        eyeForAnEyeCount: 0,
        wolfBiteCardsReceived: [],
        fullMoonTriggered: false,
        silverBellsLethal: false,
        protectCount: 0,
        turnedCardReceived: null,
        curedThisRound: false,
        woundsBefore: p.wounds,
        bitesBefore: p.biteTokens,
      });
    }

    room.pendingPrompts = [];
    room.pendingWeaponPrompts = [];

    // Ghost Expansion: "Seeing things" resolves BEFORE anything else!
    // (Ghost cards played on a risen Revenant have no effect.)
    const seeingPasses = room.roundPasses.filter((rp) => {
      if (rp.cardId !== 'seeing_things') return false;
      const s = byId.get(rp.senderId);
      const t = byId.get(rp.targetId);
      if (!t || !t.alive) return false;
      if (s?.isGhost && isRisenRevenant(t)) return false;
      return true;
    });
    if (seeingPasses.length > 0 && living.length > 1) {
      room.roundPasses = room.roundPasses.filter((rp) => {
        if (rp.cardId !== 'seeing_things') return true;
        this.discardCardForPlayer(room, byId.get(rp.senderId), { uid: rp.cardUid, cardId: rp.cardId });
        return false;
      });
      for (const sp of seeingPasses) {
        const target = byId.get(sp.targetId);
        room.pendingPrompts.push({
          id: crypto.randomUUID(),
          type: 'choose_seeing_things_target',
          playerId: target.id,
          title: 'Seeing Things!',
          subtitle: 'Swap all cards you received this round with another living player.',
        });
      }
      room.resolutionStage = 'seeing_things';
      this.advanceResolutionPrompts(room);
      return;
    }

    this.executeResolutionPasses(room);
  }

  executeResolutionPasses(room) {
    const byId = new Map(room.players.map((p) => [p.id, p]));
    const living = room.players.filter((p) => p.alive);
    let hallowedTriggered = false;

    for (const pass of room.roundPasses) {
      const sender = byId.get(pass.senderId);
      const target = byId.get(pass.targetId);
      if (!target || !target.alive) continue;
      const bucket = room.pendingAttacks.get(target.id);
      const cardObj = { uid: pass.cardUid, cardId: pass.cardId };
      const cardDef = ALL_CARD_DEFS[pass.cardId];

      // Ghost cards & Zombie cards have NO effect on the risen Revenant!
      if ((sender?.isGhost || String(cardObj.uid || '').startsWith('zmb_')) && isRisenRevenant(target)) {
        this.discardCardForPlayer(room, sender, cardObj);
        room.roundEvents.push(
          `🪦 ${sender?.name ? `${sender.name}'s ` : ''}${describeCardShort(pass.cardId)} had no effect on risen Revenant ${target.name}.`
        );
        continue;
      }

      // Record cards privately received by each player this round (redirect Vampire Bites if Bait fired)
      if (pass.cardId === 'bite' && room.baitTargetId && sender && isVampireNow(sender) && !room.daylightActive && !room.vervainBlockedBites) {
        const baitDest = byId.get(room.baitTargetId);
        if (baitDest && baitDest.alive) {
          baitDest.roundCardsReceived.push('bite');
          if (!baitDest.roundCardItemsReceived) baitDest.roundCardItemsReceived = [];
          baitDest.roundCardItemsReceived.push({ uid: cardObj.uid, cardId: 'bite' });
        }
      } else {
        target.roundCardsReceived.push(pass.cardId);
        if (!target.roundCardItemsReceived) target.roundCardItemsReceived = [];
        target.roundCardItemsReceived.push({ uid: cardObj.uid, cardId: cardObj.cardId });
      }

      // Record Instant cards received this round for public Table Inspection
      // (Never records Keep Down cards or secret Turned conversions!)
      if (cardDef && cardDef.storeMode === 'instant' && pass.cardId !== 'turned') {
        target.roundInstantsReceived.push(pass.cardId);
        if (!target.roundInstantItems) target.roundInstantItems = [];
        target.roundInstantItems.push({ uid: cardObj.uid, cardId: cardObj.cardId });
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
        case 'fruit_cake':
        case 'mob':
        case 'padding':
        case 'silver_bullet':
        case 'tough_skin':
        case 'loyalty':
        case 'wolfsbane':
        case 'vervain':
          target.keepDown.push(cardObj);
          break;
        case 'wolf_bite':
          bucket.wolfBiteCardsReceived.push(cardObj);
          break;
        case 'wolf_venom':
          target.keepUp.push(cardObj);
          room.roundEvents.push(`🧪 ${target.name} is afflicted with Wolf Venom — no healing or defenses until Wolfsbane!`);
          break;
        case 'maul':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 3;
          break;
        case 'eye_for_an_eye':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.eyeForAnEyeCount += 1;
          break;
        case 'full_moon':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.fullMoonTriggered = true;
          room.roundEvents.push(`🌕 Full Moon shone on ${target.name}!`);
          break;
        case 'heightened_senses': {
          this.discardCardForPlayer(room, sender, cardObj);
          const opts = getDiscardableKeepDown(target).filter((c) => !c.revealed);
          if (opts.length > 0 || !target.roleRevealed) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'suspicion_flip',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Heightened Senses!',
              subtitle: 'Flip 1 face-down card OR your Role card face-up.',
              options: opts.map((c) => ({ uid: c.uid, cardId: c.cardId })),
              canFlipRole: !target.roleRevealed,
            });
          }
          break;
        }
        case 'vampiric_scent':
          this.discardCardForPlayer(room, sender, cardObj);
          target.roleKnownToWolves = true;
          room.roundEvents.push(`👃 Vampiric Scent! ${target.name}'s role was revealed privately to every Werewolf!`);
          break;
        // ---- REVENANT EXPANSION KEEP DOWN ----
        case 'eclipse':
        case 'hallucination':
        case 'horror':
          target.keepDown.push(cardObj);
          break;
        // ---- REVENANT EXPANSION INSTANTS / STATUS ----
        case 'claws':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 2;
          break;
        case 'poison':
          this.discardCardForPlayer(room, sender, cardObj);
          target.poisonedThisRound = true;
          room.roundEvents.push(`🧪 ${target.name} was Poisoned — Healing has no effect this round!`);
          break;
        case 'haunted':
          target.keepUp.push(cardObj);
          room.roundEvents.push(`👻 ${target.name} is Haunted — cannot use defense cards until Cross or Bible!`);
          break;
        case 'vengeance':
          target.keepUp.push(cardObj);
          room.roundEvents.push(`🔪 ${target.name} is marked by Vengeance — must target the Remains holder if possible!`);
          break;
        case 'possession':
          target.keepUp.push(cardObj);
          if (
            sender &&
            (sender.alive || (room.ghostEnabled && sender.isGhost)) &&
            sender.id !== target.id
          ) {
            target.possessionPendingFrom = sender.id;
            target.possessionCardUid = cardObj.uid;
            room.roundEvents.push(`🕳️ ${target.name} is Possessed — ${sender.name} plays their cards next round!`);
          }
          break;
        case 'revelation': {
          this.discardCardForPlayer(room, sender, cardObj);
          const sent = room.roundPasses
            .filter((rp) => rp.senderId === target.id)
            .map((rp) => {
              const tName = byId.get(rp.targetId)?.name || 'Unknown';
              return `${describeCardShort(rp.cardId)} → ${tName}`;
            });
          room.roundEvents.push(
            `👁️ Revelation on ${target.name}! Played: ${sent.length ? sent.join(', ') : 'nothing'}.`
          );
          break;
        }
        case 'blood_lust':
          this.discardCardForPlayer(room, sender, cardObj);
          if (target.wounds > 0 && living.length > 1) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_blood_lust_target',
              playerId: target.id,
              title: 'Blood Lust!',
              subtitle: 'You MUST choose another living player to give 1 of your Wound tokens to.',
            });
          }
          break;
        case 'rage':
          this.discardCardForPlayer(room, sender, cardObj);
          if (living.length > 0) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_rage_targets',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Rage!',
              subtitle: 'Choose 2 living players to Wound (1 each; may include yourself once).',
              allowSelf: true,
            });
          }
          break;
        // ---- GHOST EXPANSION CARDS ----
        case 'truth':
          this.discardCardForPlayer(room, sender, cardObj);
          if (!target.roleRevealed) {
            target.roleRevealed = true;
            room.roundTruthReveals.push({
              playerId: target.id,
              playerName: target.name,
              crest: target.crest,
              role: target.role,
            });
            room.roundEvents.push(
              `⚖️ Truth forced ${target.name} to reveal their role: ${target.role.toUpperCase()}!`
            );
          } else {
            room.roundEvents.push(`⚖️ Truth hit ${target.name} (role was already revealed).`);
          }
          break;
        case 'fright': {
          this.discardCardForPlayer(room, sender, cardObj);
          const removable = target.keepUp.filter(
            (c) => c.cardId !== 'curse' && c.cardId !== 'remains'
          );
          if (removable.length > 0) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_fright_discard',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Fright!',
              subtitle: 'Discard 1 face-up card (cannot discard Cursed or Remains).',
              options: removable.map((c) => ({ uid: c.uid, cardId: c.cardId })),
            });
            room.roundEvents.push(`👻 Fright struck ${target.name} — must discard 1 face-up card!`);
          } else {
            room.roundEvents.push(`👻 Fright struck ${target.name} (no discardable face-up cards).`);
          }
          break;
        }
        case 'knocked_out':
          target.keepUp.push(cardObj);
          target.knockedOutPending = true;
          // Nullifies Possession if received in the same round!
          if (target.possessionPendingFrom) {
            target.possessionPendingFrom = null;
            target.possessionCardUid = null;
            target.keepUp = target.keepUp.filter((c) => {
              if (c.cardId === 'possession') {
                this.discardCardForPlayer(room, null, c);
                return false;
              }
              return true;
            });
            room.roundEvents.push(`💤 Knocked Out nullified Possession on ${target.name}!`);
          }
          room.roundEvents.push(`💤 ${target.name} was Knocked Out — skips next round!`);
          break;
        case 'madness': {
          target.keepUp.push(cardObj);
          const madCount = target.keepUp.filter((c) => c.cardId === 'madness').length;
          if (madCount >= 2) {
            let removed = 0;
            const kept = [];
            for (const c of target.keepUp) {
              if (c.cardId === 'madness' && removed < 2) {
                this.discardCardForPlayer(room, target, c);
                removed += 1;
              } else {
                kept.push(c);
              }
            }
            target.keepUp = kept;
            const dealt = this.applyNonLethalWounds(target, 1);
            room.roundEvents.push(
              `🌀 Madness overwhelmed ${target.name}! Discarded 2 Madness (+${dealt} non-lethal wound).`
            );
          } else {
            room.roundEvents.push(`🌀 ${target.name} gained a Madness card (${madCount}/2).`);
          }
          break;
        }
        case 'blood_ritual': {
          target.keepUp.push(cardObj);
          const count = target.keepUp.filter((c) => c.cardId === 'blood_ritual').length;
          if (!this.tryTriggerBloodRitual(room, target)) {
            room.roundEvents.push(`🕯️ ${target.name} gained a Blood Ritual (${count}/3).`);
          }
          break;
        }
        case 'mist_form':
          if (room.daylightActive) {
            this.discardCard(room, cardObj);
            room.roundEvents.push(`☀️ Daylight discarded a Mist Form played on ${target.name}.`);
          } else {
            target.keepDown.push(cardObj);
          }
          break;

        // ---- NECROMANCER EXPANSION CARDS ----
        case 'sigil':
          target.keepUp.push(cardObj);
          room.roundEvents.push(`🔯 ${target.name} was marked with a Sigil!`);
          break;
        case 'disintegration':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 3;
          if (sender && sender.isZombie && sender.alive) {
            room.pendingDisintegrationSenders.push(sender.id);
          }
          room.roundDisintegrationNotices.push({
            senderId: sender?.id || null,
            senderName: sender?.name || 'A Zombie',
            targetId: target.id,
            targetName: target.name,
            cardUid: cardObj.uid,
          });
          room.roundEvents.push(
            `💥 Disintegration! ${sender?.name || 'A Zombie'} played it face-up on ${target.name} (+3 preventable wounds; ${sender?.name || 'the Zombie'} dies)!`
          );
          break;
        case 'hunger':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 2;
          break;
        case 'infect':
          bucket.wounds += 1;
          bucket.infectCardsReceived.push(cardObj);
          break;
        case 'protect':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.protectCount += 1;
          break;
        case 'regenerate':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.regenerateInstants += 1;
          break;

        // ---- KRAMPUS EXPANSION CARDS ----
        case 'coco':
          this.discardCardForPlayer(room, sender, cardObj);
          for (const pl of living) {
            const ob = room.pendingAttacks.get(pl.id);
            if (ob) ob.nogCleanseCount += 1;
          }
          room.roundEvents.push(`☕ Coco! Every living player removes 1 Spoiled Nog, Wound, or Bite!`);
          break;
        case 'nog':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.nogCleanseCount += 1;
          break;
        case 'spoiled_nog':
          bucket.wounds += 1;
          bucket.spoiledNogCardsReceived.push(cardObj);
          break;
        case 'nut_cracker':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 2;
          break;
        case 'silver_bells':
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 1;
          if (room.werewolfEnabled) {
            if (isWolfNow(target) && target.wounds + 1 >= 4) {
              bucket.silverBellsLethal = true;
            } else if (
              !target.wolfTransformed &&
              !target.isHybrid &&
              (target.role === 'werewolf' || target.keepDown.some((c) => c.cardId === 'wolf_bite'))
            ) {
              bucket.fullMoonTriggered = true;
            }
          }
          break;
        case 'possessed_gift': {
          target.keepUp.push(cardObj);
          const pgCount = target.keepUp.filter((c) => c.cardId === 'possessed_gift').length;
          if (pgCount >= 2) {
            let removed = 0;
            const kept = [];
            for (const c of target.keepUp) {
              if (c.cardId === 'possessed_gift' && removed < 2) {
                this.discardCardForPlayer(room, target, c);
                removed += 1;
              } else kept.push(c);
            }
            target.keepUp = kept;
            bucket.wounds += 1;
            if (target.role !== 'krampus' && target.nonStatus) {
              target.nonKnownToKrampus = true;
              room.roundNonRevealNotices.push({
                playerId: target.id,
                playerName: target.name,
                crest: target.crest,
                nonStatus: target.nonStatus,
                toKrampusOnly: true,
              });
            }
            room.roundEvents.push(
              `💀 2 Possessed Gifts exploded on ${target.name}! (+1 wound & NoN card revealed to Krampus!)`
            );
          } else {
            room.roundEvents.push(`💀 ${target.name} received a Possessed Gift (${pgCount}/2).`);
          }
          break;
        }
        case 'christmas_spirit':
          this.discardCardForPlayer(room, sender, cardObj);
          if (target.role !== 'krampus' && target.nonStatus && !target.nonRevealed) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_christmas_spirit',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Christmas Spirit!',
              subtitle: 'Take 2 wounds OR permanently reveal your Naughty or Nice card.',
            });
          } else {
            bucket.wounds += 2;
            room.roundEvents.push(`👻 Christmas Spirit dealt 2 wounds to ${target.name}!`);
          }
          break;
        case 'coal':
        case 'hot_coal': {
          this.discardCardForPlayer(room, sender, cardObj);
          const dmg = pass.cardId === 'hot_coal' ? 2 : 1;
          const label = pass.cardId === 'hot_coal' ? 'Hot Coal' : 'Coal';
          if (target.role === 'krampus' || !target.nonStatus) {
            bucket.wounds += dmg;
          } else {
            if (!target.nonRevealed) {
              target.nonRevealed = true;
              room.roundNonRevealNotices.push({
                playerId: target.id,
                playerName: target.name,
                crest: target.crest,
                nonStatus: target.nonStatus,
                toKrampusOnly: false,
              });
            }
            if (target.nonStatus === 'naughty') {
              bucket.wounds += dmg;
              room.roundEvents.push(
                `🪨 ${label} hit Naughty ${target.name}! (+${dmg} wound${dmg > 1 ? 's' : ''}; permanently Naughty!)`
              );
            } else {
              room.roundEvents.push(`🪨 ${label} hit Nice ${target.name}! Backfired on Krampus!`);
              this.woundKrampus(room, dmg, `${label} on Nice player ${target.name}`);
              this.shuffleFaceDownNoN(room);
            }
          }
          break;
        }
        case 'gift': {
          this.discardCardForPlayer(room, sender, cardObj);
          if (target.role === 'krampus' || !target.nonStatus) {
            bucket.healInstants += 1;
          } else {
            if (!target.nonRevealed) {
              target.nonRevealed = true;
              room.roundNonRevealNotices.push({
                playerId: target.id,
                playerName: target.name,
                crest: target.crest,
                nonStatus: target.nonStatus,
                toKrampusOnly: false,
              });
            }
            if (target.nonStatus === 'nice') {
              room.pendingWeaponPrompts.push({
                id: crypto.randomUUID(),
                type: 'choose_gift_action',
                playerId: target.id,
                sourceCardUid: cardObj.uid,
                title: 'Gift (Nice)!',
                subtitle: 'Choose: remove 1 wound from yourself OR deal 1 wound to another living player.',
              });
              room.roundEvents.push(`🎁 Gift revealed Nice ${target.name}!`);
            } else {
              room.roundEvents.push(`🎁 Gift revealed Naughty ${target.name}! Backfired on Krampus!`);
              this.woundKrampus(room, 1, `Gift on Naughty player ${target.name}`);
              this.shuffleFaceDownNoN(room);
            }
          }
          break;
        }
        case 'mistletoe': {
          this.discardCardForPlayer(room, sender, cardObj);
          const idxM = living.findIndex((pl) => pl.id === target.id);
          const neighbors = [];
          if (idxM >= 0 && living.length > 1) {
            const left = living[(idxM + 1) % living.length];
            const right = living[(idxM - 1 + living.length) % living.length];
            if (left && left.id !== target.id) neighbors.push(left);
            if (right && right.id !== target.id && right.id !== left?.id) neighbors.push(right);
          }
          if (neighbors.length > 0) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_mistletoe_target',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Mistletoe!',
              subtitle: 'Choose an adjacent living player — you each take 1 wound.',
              options: neighbors.map((n) => ({ uid: n.id, cardId: 'mistletoe', name: n.name })),
            });
          } else {
            bucket.wounds += 1;
          }
          break;
        }
        case 'pud':
          this.discardCardForPlayer(room, sender, cardObj);
          room.pendingWeaponPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_pud_action',
            playerId: target.id,
            sourceCardUid: cardObj.uid,
            title: 'Pud!',
            subtitle: 'Give 1 of your wounds to another living player OR reveal your Role card.',
          });
          break;
        case 'cracker': {
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 1;
          const drawn = this.drawOne(room);
          if (drawn && living.length > 0) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_cracker_target',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              drawnCard: drawn,
              title: `Cracker — Play ${describeCardShort(drawn.cardId)}!`,
              subtitle: 'Even if the wound is prevented, choose a living player to play this drawn card on immediately.',
              options: living.map((pl) => ({ uid: pl.id, cardId: drawn.cardId, name: pl.name })),
            });
          }
          break;
        }
        case 'ruten': {
          this.discardCardForPlayer(room, sender, cardObj);
          bucket.wounds += 1;
          const tradable = living.filter(
            (pl) => pl.id !== target.id && pl.role !== 'krampus' && pl.nonStatus && !pl.nonRevealed
          );
          if (target.role !== 'krampus' && target.nonStatus && !target.nonRevealed && tradable.length > 0) {
            room.pendingWeaponPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_ruten_target',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Ruten — Trade NoN!',
              subtitle: 'Trade your face-down Naughty or Nice card with another player (even if the wound is prevented).',
              options: tradable.map((pl) => ({ uid: pl.id, cardId: 'ruten', name: pl.name })),
            });
          }
          break;
        }
        case 'snowball': {
          this.discardCardForPlayer(room, sender, cardObj);
          const snowTargets = living.filter(
            (pl) => pl.role !== 'krampus' && pl.nonStatus && !pl.nonRevealed
          );
          if (snowTargets.length > 0) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_snowball_target',
              playerId: target.id,
              sourceCardUid: cardObj.uid,
              title: 'Snowball!',
              subtitle: 'Choose 1 living player to reveal their Naughty or Nice card to Krampus.',
              options: snowTargets.map((pl) => ({ uid: pl.id, cardId: 'snowball', name: pl.name })),
            });
          }
          break;
        }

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
        case 'holy_water': {
          this.discardCard(room, cardObj);
          if (isKrampus(target)) {
            bucket.holyWaterHits += 1;
            room.roundEvents.push(`💧 Holy Water struck Krampus (${target.name})!`);
            break;
          }
          const removedSigils = [];
          target.keepUp = target.keepUp.filter((c) => {
            if (c.cardId === 'sigil') {
              removedSigils.push(c);
              this.discardCard(room, c);
              return false;
            }
            return true;
          });
          if (removedSigils.length > 0) {
            room.roundEvents.push(
              `💧 Holy Water cleansed ${removedSigils.length} Sigil card(s) from ${target.name}!`
            );
          }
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
          } else if (removedSigils.length === 0) {
            room.roundEvents.push(`💧 Holy Water splashed on ${target.name} (no hidden Vampire role).`);
          }
          break;
        }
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
          // Cure removes Wolf Bite before transformation (never cures a transformed Werewolf!)
          if (!target.wolfTransformed && target.keepDown.some((c) => c.cardId === 'wolf_bite')) {
            target.keepDown = target.keepDown.filter((c) => {
              if (c.cardId === 'wolf_bite') {
                this.discardCardForPlayer(room, null, c);
                return false;
              }
              return true;
            });
            room.roundEvents.push(`✨ Cure cleansed a Wolf Bite from ${target.name}!`);
          }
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
              cardUid: cardObj.uid,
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
              cardUid: cardObj.uid,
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
          this.discardCardForPlayer(room, sender, cardObj);
          if (String(cardObj.uid || '').startsWith('krm_')) {
            bucket.candyCaneStakes += 1;
          } else {
            bucket.stakes += 1;
          }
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
    if (
      !room ||
      (room.phase !== 'resolving_choices' &&
        room.phase !== 'mob_discard' &&
        room.phase !== 'daylight_window' &&
        room.phase !== 'pre_resolve')
    ) {
      return { error: 'No pending choice.' };
    }
    const idx = room.pendingPrompts.findIndex((pr) => {
      if (pr.id !== promptId) return false;
      const target = room.players.find((p) => p.id === pr.playerId);
      return this.getPromptActorId(room, target) === playerId;
    });
    if (idx < 0) return { error: 'Choice prompt not found.' };
    const [prompt] = room.pendingPrompts.splice(idx, 1);
    const player = room.players.find((p) => p.id === prompt.playerId);
    if (!player) return { ok: false };

    if (prompt.type === 'choose_eclipse') {
      const pendingDayId = room.pendingDaylightPlayerId;
      if (!choice?.skip && choice?.cardUid) {
        const removed = removeKeepDownByUid(player, choice.cardUid);
        if (removed) {
          this.discardCardForPlayer(room, player, removed);
          room.pendingPrompts = [];
          room.pendingDaylightPlayerId = null;
          room.roundEvents.push(`🌑 ${player.name} discarded Eclipse — Daylight was completely prevented!`);
          this.beginSelectionPick1(room);
          return { ok: true };
        }
      }
      if (room.pendingPrompts.length === 0) {
        this.resolveSuccessfulDaylight(room, pendingDayId);
      } else {
        room.updatedAt = Date.now();
        this.emit(room);
      }
      return { ok: true };
    }

    if (prompt.type === 'choose_hallucination_targets') {
      const ids = Array.isArray(choice?.targetIds) ? choice.targetIds : [];
      if (ids.length === 2 && ids[0] !== ids[1]) {
        const p1 = room.players.find((x) => x.id === ids[0] && x.alive);
        const p2 = room.players.find((x) => x.id === ids[1] && x.alive);
        if (p1 && p2) {
          const tmp = p1.chosenCards;
          p1.chosenCards = p2.chosenCards;
          p2.chosenCards = tmp;
          room.roundEvents.push(`🌀 Hallucination swapped ${p1.name}'s and ${p2.name}'s chosen hands!`);
        }
      }
      if (!this.hasPreResolveCard(player) && !room.preResolveDoneIds.includes(player.id)) {
        room.preResolveDoneIds.push(player.id);
      }
      this.advancePreResolveIfReady(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_seeing_things_target') {
      const other = room.players.find(
        (x) => x.id === choice?.targetId && x.alive && x.id !== player.id
      );
      if (other) {
        for (const rp of room.roundPasses) {
          if (rp.targetId === player.id) rp.targetId = other.id;
          else if (rp.targetId === other.id) rp.targetId = player.id;
        }
        room.roundEvents.push(
          `👁️ Seeing Things! ${player.name} swapped all received cards with ${other.name}!`
        );
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_fright_discard') {
      const idxUp = player.keepUp.findIndex(
        (c) => c.uid === choice?.cardUid && c.cardId !== 'curse' && c.cardId !== 'remains'
      );
      if (idxUp >= 0) {
        const [removed] = player.keepUp.splice(idxUp, 1);
        this.discardCardForPlayer(room, player, removed);
        room.roundEvents.push(
          `👻 Fright forced ${player.name} to discard ${describeCardShort(removed.cardId)}!`
        );
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_protect_target') {
      const other = room.players.find(
        (x) => x.id === choice?.targetId && x.alive && x.id !== player.id
      );
      if (other) {
        const ob = room.pendingAttacks.get(other.id);
        const mb = room.pendingAttacks.get(player.id);
        if (ob && mb && ob.wounds > 0) {
          ob.wounds -= 1;
          mb.wounds += 1;
          if (ob.infectCardsReceived && ob.infectCardsReceived.length > ob.wounds) {
            const inf = ob.infectCardsReceived.pop();
            if (inf) this.discardCard(room, inf);
          }
          room.roundEvents.push(
            `🛡️ ${player.name} used Protect to take 1 incoming Wound for ${other.name}!`
          );
        }
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_eye_for_an_eye_target') {
      const other = room.players.find(
        (x) => x.id === choice?.targetId && x.alive && x.id !== player.id
      );
      if (other) {
        const ob = room.pendingAttacks.get(other.id);
        if (ob) ob.wounds += 1;
        room.roundEvents.push(
          `👁️ ${player.name} triggered Eye for an Eye — ${other.name} takes 1 wound!`
        );
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_wolfsbane_block') {
      const b = room.pendingAttacks.get(player.id);
      if (!choice?.skip && choice?.cardUid && b && b.wolfBiteCardsReceived.length > 0) {
        const removed = removeKeepDownByUid(player, choice.cardUid);
        if (removed) {
          this.discardCard(room, removed);
          const blockedBite = b.wolfBiteCardsReceived.pop();
          if (blockedBite) this.discardCardForPlayer(room, null, blockedBite);
          room.roundEvents.push(`🌸 ${player.name} burned Wolfsbane to prevent a Wolf Bite!`);
        }
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_loyalty_target') {
      if (!choice?.skip && choice?.targetId) {
        const other = room.players.find(
          (x) => x.id === choice.targetId && x.alive && x.id !== player.id
        );
        const ob = other ? room.pendingAttacks.get(other.id) : null;
        const mb = room.pendingAttacks.get(player.id);
        if (other && ob && mb && ob.wounds > 0) {
          const loy = removeKeepDownByType(player, 'loyalty');
          if (loy) {
            this.discardCardForPlayer(room, null, loy);
            ob.wounds -= 1;
            mb.wounds += 1;
            room.roundEvents.push(
              `🤝 ${player.name} used Loyalty to take 1 incoming Wound for ${other.name}!`
            );
          }
        }
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_christmas_spirit') {
      const b = room.pendingAttacks.get(player.id);
      if (choice?.choiceMode === 'reveal_non' && player.nonStatus && !player.nonRevealed) {
        player.nonRevealed = true;
        room.roundNonRevealNotices.push({
          playerId: player.id,
          playerName: player.name,
          crest: player.crest,
          nonStatus: player.nonStatus,
          toKrampusOnly: false,
        });
        room.roundEvents.push(
          `👻 Christmas Spirit! ${player.name} permanently revealed their NoN card: ${player.nonStatus.toUpperCase()}!`
        );
      } else if (b) {
        b.wounds += 2;
        room.roundEvents.push(`👻 Christmas Spirit dealt 2 wounds to ${player.name}!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_gift_action') {
      const b = room.pendingAttacks.get(player.id);
      if (choice?.choiceMode === 'wound' && choice?.targetId) {
        const other = room.players.find(
          (x) => x.id === choice.targetId && x.alive && x.id !== player.id
        );
        if (other) {
          const ob = room.pendingAttacks.get(other.id);
          if (ob) ob.wounds += 1;
          room.roundEvents.push(`🎁 ${player.name} used Gift to deal 1 wound to ${other.name}!`);
        }
      } else if (b) {
        b.healInstants += 1;
        room.roundEvents.push(`🎁 ${player.name} used Gift to remove/prevent 1 wound!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_pud_action') {
      if (choice?.choiceMode === 'give_wound' && choice?.targetId && player.wounds > 0) {
        const other = room.players.find(
          (x) => x.id === choice.targetId && x.alive && x.id !== player.id
        );
        if (other) {
          applyFeedTransfer(player, other);
          room.roundEvents.push(`🍮 Pud! ${player.name} gave 1 wound to ${other.name} (non-lethal).`);
        }
      } else {
        player.roleRevealed = true;
        room.roundEvents.push(`🍮 Pud! ${player.name} revealed their role: ${player.role.toUpperCase()}!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_mistletoe_target') {
      const other = room.players.find(
        (x) => x.id === choice?.targetId && x.alive && x.id !== player.id
      );
      const mb = room.pendingAttacks.get(player.id);
      if (mb) mb.wounds += 1;
      if (other) {
        const ob = room.pendingAttacks.get(other.id);
        if (ob) ob.wounds += 1;
        room.roundEvents.push(`🌿 Mistletoe! ${player.name} and ${other.name} each take 1 wound!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_ruten_target') {
      const other = room.players.find(
        (x) =>
          x.id === choice?.targetId &&
          x.alive &&
          x.id !== player.id &&
          x.role !== 'krampus' &&
          x.nonStatus &&
          !x.nonRevealed
      );
      if (other && player.role !== 'krampus' && player.nonStatus && !player.nonRevealed) {
        const tmp = player.nonStatus;
        player.nonStatus = other.nonStatus;
        other.nonStatus = tmp;
        player.nonKnownToKrampus = false;
        other.nonKnownToKrampus = false;
        room.roundEvents.push(`🪵 Ruten! ${player.name} traded Naughty/Nice cards with ${other.name}!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_snowball_target') {
      const target = room.players.find(
        (x) => x.id === choice?.targetId && x.alive && x.role !== 'krampus' && x.nonStatus
      );
      if (target) {
        target.nonKnownToKrampus = true;
        room.roundNonRevealNotices.push({
          playerId: target.id,
          playerName: target.name,
          crest: target.crest,
          nonStatus: target.nonStatus,
          toKrampusOnly: true,
        });
        room.roundEvents.push(`❄️ Snowball revealed ${target.name}'s Naughty/Nice card to Krampus!`);
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_cracker_target') {
      const target = room.players.find((x) => x.id === choice?.targetId && x.alive);
      const drawn = prompt.drawnCard;
      if (target && drawn) {
        const ob = room.pendingAttacks.get(target.id);
        if (ob) {
          if (drawn.cardId === 'wound') ob.wounds += 1;
          else if (drawn.cardId === 'bite' && !room.daylightActive && !room.vervainBlockedBites) ob.bites += 1;
          else if (drawn.cardId === 'stake') ob.stakes += 1;
          else if (drawn.cardId === 'heal') ob.healInstants += 1;
          else if (drawn.cardId === 'dodge') ob.dodgeInstants += 1;
          else if (drawn.cardId === 'garlic') ob.garlicInstants += 1;
          else if (drawn.cardId === 'holy_water') {
            if (isKrampus(target)) ob.holyWaterHits += 1;
            else if (target.role === 'vampire' && !target.roleRevealed) target.roleRevealed = true;
            else if (target.turnedCount > 0 && !target.turnedRevealed) target.turnedRevealed = true;
          } else if (drawn.cardId === 'curse' || drawn.cardId === 'mind_control' || drawn.cardId === 'suspicion' || drawn.cardId === 'sigil') {
            target.keepUp.push(drawn);
          } else if (ALL_CARD_DEFS[drawn.cardId]?.storeMode === 'keep_down') {
            target.keepDown.push(drawn);
          }
        }
        if (ALL_CARD_DEFS[drawn.cardId]?.storeMode === 'instant') {
          this.discardCard(room, drawn);
        }
        room.roundEvents.push(
          `🧨 Cracker! ${player.name} drew and immediately played ${describeCardShort(drawn.cardId)} on ${target.name}!`
        );
      }
      this.advanceResolutionPrompts(room);
      return { ok: true };
    }

    if (prompt.type === 'choose_horror_target') {
      const target = room.players.find((x) => x.id === choice?.targetId && x.alive);
      if (target) {
        while (target.chosenCards.length > 0) {
          this.discardCardForPlayer(room, target, target.chosenCards.pop());
        }
        room.roundEvents.push(`😱 Horror forced ${target.name} to discard their entire chosen hand!`);
      }
      if (!this.hasPreResolveCard(player) && !room.preResolveDoneIds.includes(player.id)) {
        room.preResolveDoneIds.push(player.id);
      }
      this.advancePreResolveIfReady(room);
      return { ok: true };
    }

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
        let usedSilverBullet = false;
        if (choice?.useSilverBullet) {
          const sb = removeKeepDownByType(player, 'silver_bullet');
          if (sb) {
            this.discardCard(room, sb);
            usedSilverBullet = true;
          }
        }
        if (b) {
          b.wounds += 1;
          b.revolverHits.push({ shooterId: player.id, usedSilverBullet });
        }
        room.roundEvents.push(
          `💥 ${player.name} fired Revolver${usedSilverBullet ? ' + Silver Bullet' : ''} at ${target.name} (+1 Wound).`
        );
      }
    } else if (prompt.type === 'choose_crossbow_target') {
      const target = room.players.find((p) => p.id === choice?.targetId && p.alive);
      if (target) {
        const b = room.pendingAttacks.get(target.id);
        if (b) b.stakes += 1;
        room.roundEvents.push(`🏹 ${player.name} fired Crossbow at ${target.name} (Stake).`);
      }
    } else if (prompt.type === 'choose_blood_lust_target') {
      const target = room.players.find(
        (p) => p.id === choice?.targetId && p.alive && p.id !== player.id
      );
      if (target && player.wounds > 0) {
        applyFeedTransfer(player, target);
        room.roundEvents.push(`🩸 Blood Lust forced ${player.name} to give 1 wound to ${target.name}!`);
      }
    } else if (prompt.type === 'choose_rage_targets') {
      const ids = Array.isArray(choice?.targetIds) ? choice.targetIds : [];
      const unique = Array.from(new Set(ids)).slice(0, 2);
      const hitNames = [];
      for (const tid of unique) {
        const target = room.players.find((p) => p.id === tid && p.alive);
        if (target) {
          const b = room.pendingAttacks.get(target.id);
          if (b) b.wounds += 1;
          hitNames.push(target.name);
        }
      }
      if (hitNames.length > 0) {
        room.roundEvents.push(`😡 Rage! ${player.name} wounded ${hitNames.join(' & ')}.`);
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
          const netWoundsBefore = Math.max(0, b.wounds - b.dodgeInstants);
          const netBitesBefore = Math.max(0, b.bites - b.garlicInstants);
          const projectedWounds = player.wounds + netWoundsBefore;
          const stakeIsLethal = stakeCountsAsLethalStake(player, projectedWounds);

          if (removed.cardId === 'mist_form' && b.stakes > 0 && !room.daylightActive) {
            b.stakes -= 1;
            b.blockedStakes += 1;
            room.roundEvents.push(`🌫️ ${player.name} used Mist Form to evade a Stake!`);
          } else if (removed.cardId === 'padding' || removed.cardId === 'tough_skin') {
            const defName = removed.cardId === 'tough_skin' ? 'Tough Skin' : 'Padding';
            if (netWoundsBefore > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`🛡️ ${player.name} used ${defName} to block 1 Wound!`);
            } else if (b.stakes > 0 && !stakeIsLethal) {
              b.stakes -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`🛡️ ${player.name} used ${defName} to block a non-lethal Stake!`);
            } else if (b.wounds > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`🛡️ ${player.name} used ${defName} to block 1 Wound!`);
            }
          } else if (removed.cardId === 'cross' && b.bites > 0) {
            b.bites -= 1;
            b.blockedBites += 1;
            room.roundEvents.push(`✝️ ${player.name} used Cross to block 1 Bite!`);
          } else if (removed.cardId === 'bible') {
            if (netWoundsBefore > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Wound!`);
            } else if (b.stakes > 0 && !stakeIsLethal) {
              b.stakes -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block a non-lethal Stake!`);
            } else if (netBitesBefore > 0) {
              b.bites -= 1;
              b.blockedBites += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Bite!`);
            } else if (b.wounds > 0) {
              b.wounds -= 1;
              b.blockedWounds += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Wound!`);
            } else if (b.bites > 0) {
              b.bites -= 1;
              b.blockedBites += 1;
              room.roundEvents.push(`📖 ${player.name} used Bible to block 1 Bite!`);
            }
          }

          // Re-prompt if player still faces unblocked attacks AND holds another eligible defense card!
          const nextNetWounds = Math.max(0, b.wounds - b.dodgeInstants);
          const nextNetBites = Math.max(0, b.bites - b.garlicInstants);
          const nextProjectedWounds = player.wounds + nextNetWounds;
          const nextIsLethal = stakeCountsAsLethalStake(player, nextProjectedWounds);
          const nextStakesAsWound = nextIsLethal ? 0 : b.stakes;
          const nextLethalStakes = nextIsLethal ? b.stakes : 0;
          const nextDefs = getEligibleDefenseCards(
            player,
            {
              wounds: nextNetWounds,
              bites: nextNetBites,
              stakesAsWound: nextStakesAsWound,
              lethalStakes: nextLethalStakes,
            },
            { daylightActive: room.daylightActive, underTerror: player.underTerror }
          );
          if (nextDefs.length > 0) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_defense',
              playerId: player.id,
              title: nextLethalStakes > 0 ? 'Lethal STAKE Incoming!' : 'Another Attack Incoming!',
              subtitle:
                nextLethalStakes > 0
                  ? 'This counts as a STAKE — only Mist Form can prevent it!'
                  : `Still facing ${nextNetWounds} Wound(s), ${nextNetBites} Bite(s), ${nextStakesAsWound} Stake(s as Wound).`,
              options: nextDefs.map((c) => ({ uid: c.uid, cardId: c.cardId })),
              incoming: {
                wounds: nextNetWounds,
                bites: nextNetBites,
                stakesAsWound: nextStakesAsWound,
                lethalStakes: nextLethalStakes,
              },
            });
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

    if (room.resolutionStage === 'seeing_things') {
      this.executeResolutionPasses(room);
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
      room.resolutionStage = 'protects';
      const allLiving = room.players.filter((x) => x.alive);
      for (const p of allLiving) {
        const b = room.pendingAttacks.get(p.id);
        if (!b) continue;
        const candidates = allLiving.filter((other) => {
          if (other.id === p.id) return false;
          const ob = room.pendingAttacks.get(other.id);
          return ob && ob.wounds > 0;
        });
        if (b.protectCount > 0) {
          for (let k = 0; k < b.protectCount; k++) {
            if (candidates.length === 0) break;
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_protect_target',
              playerId: p.id,
              title: 'Protect!',
              subtitle: 'Choose another player to take 1 of their incoming wounds this round.',
              options: candidates.map((c) => ({ uid: c.id, cardId: 'protect', name: c.name })),
            });
          }
          b.protectCount = 0;
        }
        // Loyalty (Werewolf deck Keep-Down): optionally take 1 wound for another player!
        if (
          p.keepDown.some((c) => c.cardId === 'loyalty') &&
          !p.underTerror &&
          !p.keepUp.some((c) => c.cardId === 'haunted' || c.cardId === 'wolf_venom') &&
          candidates.length > 0
        ) {
          room.pendingPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_loyalty_target',
            playerId: p.id,
            title: 'Loyalty — Take Wound?',
            subtitle: 'Discard Loyalty to take 1 incoming wound meant for another player?',
            options: candidates.map((c) => ({ uid: c.id, cardId: 'loyalty', name: c.name })),
          });
        }
        // Eye for an Eye: if taking any wound this round, pick another living player to wound!
        if (b.eyeForAnEyeCount > 0 && b.wounds > 0 && allLiving.some((pl) => pl.id !== p.id)) {
          for (let e = 0; e < b.eyeForAnEyeCount; e++) {
            room.pendingPrompts.push({
              id: crypto.randomUUID(),
              type: 'choose_eye_for_an_eye_target',
              playerId: p.id,
              title: 'Eye for an Eye!',
              subtitle: 'You took a wound this round — choose another player to take 1 wound!',
            });
          }
          b.eyeForAnEyeCount = 0;
        }
      }
      // Also trigger Wolfsbane prompt for players receiving Wolf Bite!
      for (const p of room.players.filter((x) => x.alive)) {
        const b = room.pendingAttacks.get(p.id);
        const wbs = p.keepDown.filter((c) => c.cardId === 'wolfsbane');
        if (b && Array.isArray(b.wolfBiteCardsReceived) && b.wolfBiteCardsReceived.length > 0 && wbs.length > 0 && !p.underTerror) {
          room.pendingPrompts.push({
            id: crypto.randomUUID(),
            type: 'choose_wolfsbane_block',
            playerId: p.id,
            title: 'Wolf Bite Incoming!',
            subtitle: 'Discard Wolfsbane to prevent this Wolf Bite?',
            options: wbs.map((c) => ({ uid: c.uid, cardId: 'wolfsbane' })),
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

    if (room.resolutionStage === 'protects') {
      room.resolutionStage = 'defenses';
      for (const p of room.players.filter((x) => x.alive)) {
        const b = room.pendingAttacks.get(p.id);
        if (!b || p.underTerror || isRisenRevenant(p)) continue;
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
        const isCursed =
          isRisenRevenant(p) ||
          Boolean(p.poisonedThisRound) ||
          p.keepUp.some((c) => c.cardId === 'curse' || c.cardId === 'spoiled_nog' || c.cardId === 'wolf_venom');
        const totalHeals = isCursed
          ? 0
          : b.healInstants + b.peaceCount + (b.regenerateInstants || 0) * 2;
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
            !p.knockedOut &&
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
    // Risen Revenant is immune to Healing, Bites, Turned, and all normal attacks (only Remains holder's Daylight wounds it!)
    if (isRisenRevenant(p)) {
      if (b.turnedCardReceived) this.discardCard(room, b.turnedCardReceived);
      b.settledNetWounds = 0;
      b.settledNetStakes = 0;
      b.settledNetBites = 0;
      b.settledDodgeBlocks = 0;
      b.settledGarlicBlocks = 0;
      b.settledHealsUsed = 0;
      b.preDamageSettled = true;
      return;
    }

    const hasSpoiledNog = p.keepUp.some((c) => c.cardId === 'spoiled_nog');
    const hardCursed =
      p.keepUp.some((c) => c.cardId === 'curse' || c.cardId === 'wolf_venom') ||
      Boolean(p.poisonedThisRound);
    const isCursed = hardCursed || hasSpoiledNog;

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

    const totalHeals = isCursed
      ? 0
      : b.healInstants + b.peaceCount + (b.regenerateInstants || 0) * 2;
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

    // Krampus Expansion: Coco & Nog can remove Spoiled Nog (bypassing its heal block!) OR heal 1 wound/bite
    if (!hardCursed && (b.nogCleanseCount || 0) > 0) {
      for (let n = 0; n < b.nogCleanseCount; n++) {
        const snIdx = p.keepUp.findIndex((c) => c.cardId === 'spoiled_nog');
        if (snIdx >= 0) {
          const [removed] = p.keepUp.splice(snIdx, 1);
          this.discardCardForPlayer(room, null, removed);
          healsUsed += 1;
          room.roundEvents.push(`☕ ${p.name} cleansed Spoiled Nog!`);
        } else if (!p.keepUp.some((c) => c.cardId === 'spoiled_nog')) {
          if (healOneWound() || healOneBite()) healsUsed += 1;
        }
      }
    }

    // Apply Bites BEFORE Turned check
    p.biteTokens += netBites;

    // Store any unblocked Wolf Bite cards received this round!
    if (b.wolfBiteCardsReceived && b.wolfBiteCardsReceived.length > 0) {
      for (const wb of b.wolfBiteCardsReceived) {
        if (!p.keepDown.some((c) => c.cardId === 'wolf_bite')) {
          p.keepDown.push(wb);
        } else {
          this.discardCardForPlayer(room, null, wb);
        }
      }
      b.wolfBiteCardsReceived = [];
    }

    // Evaluate Turned card + Full Moon transformation together (same-round BOTH => HYBRID!!):
    // - Cure + Turned same round => Cure wins (notify ONLY if Turned would actually have turned them!)
    // - Player MUST have begun the round with >= 1 Bite token (b.bitesBefore > 0)
    //   AND still have >= 1 Bite token (not healed away this round) to be Turned!
    // - Necromancer, Zombies, Revenant, Krampus, & Werewolves cannot be turned into Vampires!
    // - Vampires cannot be transformed into Werewolves!
    const canWolfTransformNow =
      Boolean(b.fullMoonTriggered) &&
      !p.wolfTransformed &&
      !p.isHybrid &&
      !p.isZombie &&
      p.role !== 'necromancer' &&
      p.role !== 'krampus' &&
      p.role !== 'revenant' &&
      p.role !== 'vampire' &&
      p.turnedCount === 0 &&
      (p.role === 'werewolf' || p.keepDown.some((c) => c.cardId === 'wolf_bite'));

    const wouldActuallyTurn =
      Boolean(b.turnedCardReceived) &&
      b.bitesBefore > 0 &&
      p.biteTokens > 0 &&
      p.role !== 'vampire' &&
      p.role !== 'necromancer' &&
      p.role !== 'revenant' &&
      p.role !== 'krampus' &&
      !isWolfNow(p) &&
      !p.isHybrid &&
      !p.isZombie &&
      p.turnedCount === 0 &&
      !p.keepDown.some((c) => c.cardId === 'turned');

    // Special rule: Vampire Turn + Werewolf Transform on the SAME round => HYBRID!
    const sameRoundHybrid =
      !b.curedThisRound &&
      Boolean(b.turnedCardReceived) &&
      b.bitesBefore > 0 &&
      p.biteTokens > 0 &&
      canWolfTransformNow &&
      p.role !== 'werewolf';

    if (sameRoundHybrid) {
      this.discardCard(room, b.turnedCardReceived);
      this.becomeHybrid(room, p);
    } else {
      if (canWolfTransformNow) {
        this.transformIntoWolf(room, p);
      }
      if (b.turnedCardReceived) {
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
    }

    b.settledNetWounds = netWounds;
    b.settledNetStakes = netStakes;
    b.settledNetBites = netBites;
    b.settledDodgeBlocks = dodgeBlocks;
    b.settledGarlicBlocks = garlicBlocks;
    b.settledHealsUsed = healsUsed;
    b.preDamageSettled = true;
  }

  becomeZombie(room, p, reason, causeInfo = {}) {
    // Check Remains before clearing all cards (player died to become a Zombie!)
    if (p.keepUp.some((c) => c.cardId === 'remains')) {
      const revAlive = room.players.some((pl) => isRisenRevenant(pl) && pl.alive);
      if (revAlive) room.revenantWon = true;
    }

    p.isZombie = true;
    p.alive = true;
    p.roleRevealed = true;
    p.wounds = 0;
    p.biteTokens = 0;
    p.turnedCount = 0;
    p.turnedRevealed = false;
    p.curedOriginal = false;
    p.curedNeedsExtraWound = false;
    p.underTerror = false;
    p.poisonedThisRound = false;
    p.knockedOut = false;
    p.knockedOutPending = false;
    p.possessedBy = null;
    p.possessionPendingFrom = null;
    p.possessionCardUid = null;

    // Rule: When a player becomes a Zombie, they lose ALL of their cards!
    for (const c of p.keepDown) this.discardCardForPlayer(room, p, c);
    p.keepDown = [];
    for (const c of p.keepUp) this.discardCardForPlayer(room, p, c);
    p.keepUp = [];
    for (const c of p.hand) this.discardCardForPlayer(room, p, c);
    p.hand = [];
    for (const c of p.chosenCards) this.discardCardForPlayer(room, p, c);
    p.chosenCards = [];
    p.pendingDraftUid = null;
    p.pendingPlayAssignments = null;

    // Guarantee: NO Zombie can ever exist without knowing who the Necromancer is!
    const necro = room.players.find((pl) => pl.role === 'necromancer');
    if (necro) {
      p.knownNecromancerId = necro.id;
    }

    const causeCardId = causeInfo.causeCardId || 'sigil';
    const causeCardUid = causeInfo.causeCardUid || null;
    room.roundZombieNotices.push({
      playerId: p.id,
      playerName: p.name,
      crest: p.crest,
      role: p.role,
      reason,
      causeCardId,
      causeCardUid,
    });
    room.roundEvents.push(
      `🧟 ${p.name} rose as a ZOMBIE on the Necromancer's team (${reason})! Needs 4 wounds to kill.`
    );
  }

  finalizeRoundSettlement(room) {
    const living = room.players.filter((p) => p.alive);
    const reportEntries = [];
    const newlyEliminated = [];
    const necroAliveBefore = room.players.some((pl) => pl.role === 'necromancer' && pl.alive);

    const eliminatePlayer = (p, stakedVamp = false) => {
      if (!p.alive) return;
      p.alive = false;
      p.roleRevealed = true;
      // Ghost Expansion: any dead non-Revenant player becomes a Ghost!
      if (room.ghostEnabled && p.role !== 'revenant') {
        p.isGhost = true;
      }
      if (p.keepUp.some((c) => c.cardId === 'remains')) {
        const revAlive = room.players.some((pl) => isRisenRevenant(pl) && pl.alive);
        if (revAlive) room.revenantWon = true;
      }
      // Nullify Possession if either possessed player or controller dies
      p.possessedBy = null;
      p.possessionPendingFrom = null;
      p.possessionCardUid = null;
      for (const other of room.players) {
        if (other.possessedBy === p.id) {
          other.possessedBy = null;
          other.possessionCardUid = null;
        }
        if (other.possessionPendingFrom === p.id) {
          other.possessionPendingFrom = null;
          other.possessionCardUid = null;
        }
      }
      newlyEliminated.push({
        playerId: p.id,
        playerName: p.name,
        crest: p.crest,
        role: p.role,
        isZombie: Boolean(p.isZombie),
        wasTurned: p.turnedCount > 0,
        isTurnedHunter: isTurnedHunter(p),
        stakedVamp,
      });
    };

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

      // Krampus Expansion: unprevented Spoiled Nog cards move to face-up Keep Up!
      if (b.spoiledNogCardsReceived && b.spoiledNogCardsReceived.length > 0) {
        const unprevSn = Math.min(b.spoiledNogCardsReceived.length, Math.max(0, netWounds));
        b.spoiledNogCardsReceived.forEach((cardObj, i) => {
          if (i < unprevSn) p.keepUp.push(cardObj);
          else this.discardCardForPlayer(room, null, cardObj);
        });
      }

      // Necromancer Expansion: unprevented Infect cards move to face-up Keep Up!
      if (b.infectCardsReceived && b.infectCardsReceived.length > 0) {
        const unpreventedCount = Math.min(b.infectCardsReceived.length, netWounds);
        b.infectCardsReceived.forEach((cardObj, i) => {
          if (i < unpreventedCount) {
            p.keepUp.push(cardObj);
          } else {
            this.discardCardForPlayer(room, null, cardObj);
          }
        });
      }

      // Check 3+ face-up Infect cards -> discard all, die, and become a Zombie (if eligible & Necromancer alive)!
      let infectedOut = false;
      let lastInfectUid = null;
      const infectCards = p.keepUp.filter((c) => c.cardId === 'infect');
      if (infectCards.length >= 3) {
        lastInfectUid = infectCards[infectCards.length - 1]?.uid || null;
        p.keepUp = p.keepUp.filter((c) => {
          if (c.cardId === 'infect') {
            this.discardCardForPlayer(room, null, c);
            return false;
          }
          return true;
        });
        if (
          necroAliveBefore &&
          p.role !== 'necromancer' &&
          p.role !== 'revenant' &&
          !p.isZombie
        ) {
          infectedOut = true;
        } else {
          room.roundEvents.push(`🦠 ${p.name} discarded 3 Infect cards (immune to turning Zombie).`);
        }
      }

      // Apply Stakes AFTER regular Wounds!
      // ("A stake received on the same turn as the third wound counts as a STAKE.")
      let stakedVamp = false;
      for (let s = 0; s < netStakes; s++) {
        if (isHybrid(p) && p.wounds >= getHybridKillWoundThreshold(p)) {
          p.wounds += 1;
          died = true;
          stakedVamp = true;
        } else {
          const res = applyStakeDamage(p);
          if (res.died) died = true;
          if (res.stakedVampire) stakedVamp = true;
        }
      }

      // Werewolf & Hybrid Silver Bullet Revolver kill checks!
      if (b.revolverHits && b.revolverHits.length > 0) {
        const hasSilverShot = b.revolverHits.some((h) => h.usedSilverBullet);
        if (hasSilverShot) {
          if (isHybrid(p) && p.wounds >= getHybridKillWoundThreshold(p)) {
            died = true;
            room.roundEvents.push(`🔫 Hybrid ${p.name} was felled by Revolver + Silver Bullet!`);
          } else if (isWolfNow(p) && p.wounds >= getWolfKillWoundThreshold(p)) {
            died = true;
            room.roundEvents.push(`🔫 Werewolf ${p.name} was felled by Revolver + Silver Bullet!`);
          }
        }
      }

      // Krampus Silver Bells lethal check against Werewolves at 4+ wounds!
      if (b.silverBellsLethal && isWolfNow(p)) {
        died = true;
        room.roundEvents.push(`🔔 Silver Bells slew Werewolf ${p.name} at 4+ wounds!`);
      }

      // Krampus Candy Cane Stake: 1 Wound OR kills Vampire at 4+ wounds!
      for (let cs = 0; cs < (b.candyCaneStakes || 0); cs++) {
        if (
          isVampireNow(p) &&
          !(p.role === 'vampire' && p.curedOriginal) &&
          p.wounds >= CANDY_CANE_STAKE_WOUNDS
        ) {
          p.wounds += 1;
          died = true;
          stakedVamp = true;
        } else if (applyWoundDamage(p, 1)) {
          died = true;
        }
      }

      // Krampus Death Check: Holy Water kills Krampus at 5+ wounds; else deals 1 wound!
      if (isKrampus(p) && (b.holyWaterHits || 0) > 0) {
        for (let hw = 0; hw < b.holyWaterHits; hw++) {
          if (p.wounds >= KRAMPUS_KILL_WOUNDS) {
            died = true;
            room.roundKrampusNotices.push({
              playerId: p.id,
              playerName: p.name,
              crest: p.crest,
              slain: true,
            });
            room.roundEvents.push(
              `💧🎅 Holy Water struck ${p.name} (5+ wounds) — KRAMPUS IS SLAIN! Normal objectives resume!`
            );
            break;
          } else {
            p.wounds += 1;
            room.roundEvents.push(
              `💧 Holy Water burned Krampus ${p.name} (${p.wounds}/${KRAMPUS_KILL_WOUNDS} wounds)!`
            );
          }
        }
      }

      // Disintegration sacrifice kills the sender Zombie!
      if (
        p.isZombie &&
        room.pendingDisintegrationSenders &&
        room.pendingDisintegrationSenders.includes(p.id)
      ) {
        died = true;
      }

      let turnedZombie = false;
      const sigilCard = p.keepUp.find((c) => c.cardId === 'sigil') || null;
      const hasSigil = Boolean(sigilCard);
      const canRiseAsZombie =
        necroAliveBefore &&
        p.role !== 'necromancer' &&
        p.role !== 'revenant' &&
        !p.isZombie;

      if (infectedOut || (died && hasSigil && canRiseAsZombie)) {
        // Priority: if both Sigil and 3 Infect apply at once, display Sigil!
        const useSigil = hasSigil;
        this.becomeZombie(
          room,
          p,
          useSigil ? 'Sigil on death' : '3 Infect cards',
          {
            causeCardId: useSigil ? 'sigil' : 'infect',
            causeCardUid: useSigil ? sigilCard.uid : lastInfectUid,
          }
        );
        turnedZombie = true;
        died = false;
      } else if (died) {
        // Revenant 1st death -> immediately rises, reveals role, draws from Revenant deck, shuffles Remains into main deck!
        if (p.role === 'revenant' && !p.revenantRisen) {
          p.revenantRisen = true;
          p.roleRevealed = true;
          p.alive = true;
          p.wounds = 0;
          p.biteTokens = 0;
          p.turnedCount = 0;
          p.turnedRevealed = false;
          // Force-discard any cards the risen Revenant cannot normally have in front of them
          // (all keepUp cards including Ghost/Zombie/Krampus/Werewolf/status cards, plus foreign-deck or Turned/Wolf Bite keepDown cards).
          const keepUpKept = [];
          for (const c of p.keepUp) {
            if (c.cardId === 'remains') {
              keepUpKept.push(c);
            } else {
              this.discardCardForPlayer(room, p, c);
            }
          }
          p.keepUp = keepUpKept;
          const keepDownKept = [];
          for (const c of p.keepDown) {
            const uid = c.uid || '';
            const isForeignDeck =
              uid.startsWith('ghost_') ||
              uid.startsWith('zmb_') ||
              uid.startsWith('krm_') ||
              uid.startsWith('wolf_');
            if (isForeignDeck || c.cardId === 'turned' || c.cardId === 'wolf_bite') {
              this.discardCardForPlayer(room, p, c);
            } else {
              keepDownKept.push(c);
            }
          }
          p.keepDown = keepDownKept;
          p.possessionPendingFrom = null;
          p.possessedBy = null;
          p.possessionCardUid = null;
          p.knockedOut = false;
          p.knockedOutPending = false;
          p.poisonedThisRound = false;
          p.underTerror = false;
          p.wolfTransformed = false;
          p.isHybrid = false;
          room.deck = shuffle([...room.deck, makeRemainsCard()]);
          room.roundRevenantRisenNotices.push({
            playerId: p.id,
            playerName: p.name,
            crest: p.crest,
          });
          room.roundEvents.push(
            `🪦 ${p.name} rose from the grave as THE REVENANT! The Remains have been shuffled into the main deck!`
          );
        } else {
          eliminatePlayer(p, stakedVamp);
        }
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
        turnedZombie,
        revealedRole: died ? p.role : null,
      });
    }

    // Rulebook: If the Necromancer dies, ALL living Zombies die immediately as well!
    const necroJustDied = newlyEliminated.some((e) => e.role === 'necromancer');
    if (necroJustDied) {
      for (const z of room.players.filter((pl) => pl.alive && pl.isZombie)) {
        room.roundEvents.push(`💀 With the Necromancer slain, Zombie ${z.name} crumbled to dust!`);
        eliminatePlayer(z, false);
      }
      for (const zn of room.roundZombieNotices) {
        const zp = room.players.find((pl) => pl.id === zn.playerId);
        if (zp && zp.alive && zp.isZombie) {
          room.roundEvents.push(`💀 ${zp.name} collapsed immediately with the Necromancer's death!`);
          eliminatePlayer(zp, false);
        }
      }
    }
    room.pendingDisintegrationSenders = [];

    // Rulebook: Automated Vampire Check whenever ANY player dies!
    // All Vampires (Original, Turned Human, AND Turned Hunter) "open their eyes" together:
    // - Update each Vampire's & Turned Hunter's frozen knownAllyIds snapshot ONLY here.
    // - Non-Turned Humans and non-Turned Hunters are cleared to [].
    // - Other Vampires do NOT learn that a Turned Hunter is a Hunter (they appear as a Vampire ally).
    let vampireCheckMessage = null;
    let zombieCheckMessage = null;
    if (
      newlyEliminated.length > 0 ||
      room.roundRevenantRisenNotices.length > 0 ||
      room.roundZombieNotices.length > 0 ||
      room.roundHybridNotices.length > 0
    ) {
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

      // Necromancer Expansion: Automated Zombie Check whenever a player dies!
      // Reveals the Necromancer's identity ONLY to Zombie players (kept for the rest of the game).
      if (room.necromancerEnabled) {
        const necro = room.players.find((pl) => pl.role === 'necromancer');
        if (necro) {
          for (const pl of room.players) {
            if (pl.isZombie) {
              pl.knownNecromancerId = necro.id;
            }
          }
          zombieCheckMessage =
            'Zombie Check complete — the Necromancer revealed themselves to the Zombies.';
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
      zombieCheckMessage,
    };

    const outcome = checkWinCondition(room.players, { revenantWon: Boolean(room.revenantWon) });
    if (outcome) {
      room.finalResults = {
        ...outcome,
        roundsPlayed: room.round,
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          crest: p.crest,
          role: p.role,
          isZombie: Boolean(p.isZombie),
          wolfTransformed: Boolean(p.wolfTransformed),
          isHybrid: Boolean(p.isHybrid),
          nonStatus: p.nonStatus || null,
          nonRevealed: Boolean(p.nonRevealed),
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
      .filter((pl) => !pl.isBot && pl.connected && (pl.alive || (room.ghostEnabled && pl.isGhost)))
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
        const eligible = room.players.filter((pl) =>
          room.phase === 'select_pick1' ? this.canDraftPick1(room, pl) : this.canDraftPick2(room, pl)
        );
        for (const p of eligible) {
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
        for (const p of room.players.filter((pl) => this.canPlayThisRound(room, pl))) {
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
      const eligible =
        room.phase === 'select_pick1'
          ? this.canDraftPick1(room, p)
          : this.canDraftPick2(room, p);
      if (!eligible || p.pendingDraftUid || p.hand.length === 0) continue;
      // Wait for a human Possession controller to draft from their own phone;
      // if controlled by a bot, let the bot draft on their behalf.
      const controller = p.possessedBy
        ? room.players.find((pl) => pl.id === p.possessedBy)
        : null;
      if (controller && !controller.isBot) continue;
      if (!p.isBot && !controller) continue;
      this.schedule(room, 500 + Math.floor(Math.random() * 900), () => {
        const stillEligible =
          room.phase === 'select_pick1'
            ? this.canDraftPick1(room, p)
            : room.phase === 'select_pick2'
              ? this.canDraftPick2(room, p)
              : false;
        if (!stillEligible || p.pendingDraftUid) {
          return;
        }
        const pickUid = chooseBotDraftPick(p);
        if (pickUid) {
          this.submitDraftPick(room.code, controller ? controller.id : p.id, pickUid, p.id);
        }
      });
    }
  }

  scheduleBotPlayAssignments(room) {
    for (const p of room.players) {
      if (!this.canPlayThisRound(room, p) || p.pendingPlayAssignments || p.chosenCards.length === 0) {
        continue;
      }
      // If a possessed player is controlled by a bot, let the bot submit on their behalf.
      // If controlled by a human, wait for the human controller to play from their own phone!
      const controller = p.possessedBy
        ? room.players.find((pl) => pl.id === p.possessedBy)
        : null;
      if (controller && !controller.isBot) {
        continue;
      }
      if (!p.isBot && !controller) {
        continue;
      }
      this.schedule(room, 550 + Math.floor(Math.random() * 950), () => {
        if (room.phase !== 'play_phase' || !this.canPlayThisRound(room, p) || p.pendingPlayAssignments) return;
        const assigns = chooseBotPlayAssignments(p, room);
        if (assigns.length) {
          this.submitPlayCards(room.code, controller ? controller.id : p.id, assigns, p.id);
        }
      });
    }
  }

  scheduleBotPromptAnswers(room) {
    for (const prompt of [...room.pendingPrompts]) {
      const target = room.players.find((pl) => pl.id === prompt.playerId);
      if (!target) continue;
      const actorId = this.getPromptActorId(room, target);
      const actor = room.players.find((pl) => pl.id === actorId);
      if (!actor || !actor.isBot) continue;
      this.schedule(room, 550 + Math.floor(Math.random() * 600), () => {
        if (
          room.phase !== 'resolving_choices' &&
          room.phase !== 'mob_discard' &&
          room.phase !== 'daylight_window' &&
          room.phase !== 'pre_resolve'
        ) {
          return;
        }
        if (!room.pendingPrompts.some((pr) => pr.id === prompt.id)) return;
        this.submitPromptChoice(
          room.code,
          actor.id,
          prompt.id,
          chooseBotPromptAnswer(prompt, target, room)
        );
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
    const living = room.players.filter((p) => p.alive && !p.knockedOut);
    const mainLiving = living.filter(
      (p) => !isRisenRevenant(p) && !isZombie(p) && !isKrampus(p) && !isTransformedWolf(p) && !isHybrid(p)
    );
    const wolfRing = living.filter(
      (p) => isTransformedWolf(p) && !isHybrid(p) && !isZombie(p)
    );
    const myMainIdx = mainLiving.findIndex((p) => p.id === viewerId);
    const myWolfIdx = wolfRing.findIndex((p) => p.id === viewerId);
    const passLeftTarget =
      myMainIdx >= 0 && mainLiving.length > 1
        ? mainLiving[(myMainIdx + 1) % mainLiving.length]
        : myWolfIdx >= 0 && wolfRing.length > 1
          ? wolfRing[(myWolfIdx + 1) % wolfRing.length]
          : null;
    const passFromRight =
      myMainIdx >= 0 && mainLiving.length > 1
        ? mainLiving[(myMainIdx - 1 + mainLiving.length) % mainLiving.length]
        : myWolfIdx >= 0 && wolfRing.length > 1
          ? wolfRing[(myWolfIdx - 1 + wolfRing.length) % wolfRing.length]
          : null;

    const isGameOver = room.phase === 'game_over';

    // Frozen snapshot: updated ONLY at setup and after a player is slain & Vampire Check completes!
    const knownAllyIds = viewer ? [...(viewer.knownAllyIds || [])] : [];
    const knownWolfAllyIds = viewer ? [...(viewer.knownWolfAllyIds || [])] : [];
    const knownNecromancerId = viewer?.knownNecromancerId || null;
    const viewerIsWolf = Boolean(viewer && isWolfNow(viewer));

    const players = room.players.map((p) => {
      const isSelf = p.id === viewerId;
      const isAlly = knownAllyIds.includes(p.id);
      const isWolfAlly = knownWolfAllyIds.includes(p.id);
      const isScentedForWolf = Boolean(viewerIsWolf && p.roleKnownToWolves);
      const isKnownNecromancer = Boolean(knownNecromancerId && p.id === knownNecromancerId);
      const viewerIsKrampus = Boolean(viewer && isKrampus(viewer));
      const canSeeNon =
        isSelf || isGameOver || p.nonRevealed || (viewerIsKrampus && p.nonKnownToKrampus);
      const canSeeRole =
        isSelf ||
        isGameOver ||
        !p.alive ||
        p.roleRevealed ||
        isAlly ||
        isWolfAlly ||
        isScentedForWolf ||
        isKnownNecromancer;
      // CRITICAL: Never leak that a living, unrevealed Turned Hunter is a Hunter to other Vampires!
      // They appear disguised as a 'vampire' ally in the Vampire Check snapshot.
      const disguisedAllyRole = isKnownNecromancer || isWolfAlly || isScentedForWolf
        ? p.role
        : isAlly && !isSelf && !isGameOver && p.alive && !p.roleRevealed
          ? 'vampire'
          : p.role;
      return {
        id: p.id,
        name: p.name,
        crest: p.crest,
        isBot: p.isBot,
        isHost: p.id === room.hostId,
        isSelf,
        isAlly,
        isWolfAlly,
        isWolf: isWolfNow(p),
        wolfTransformed: Boolean(p.wolfTransformed),
        isHybrid: isHybrid(p),
        isKnownNecromancer,
        connected: p.connected,
        alive: p.alive,
        isZombie: Boolean(p.isZombie),
        isGhost: Boolean(p.isGhost),
        knockedOut: Boolean(p.knockedOut),
        nonStatus: canSeeNon ? p.nonStatus : null,
        nonRevealed: Boolean(p.nonRevealed),
        nonKnownToKrampus: viewerIsKrampus ? Boolean(p.nonKnownToKrampus) : false,
        wounds: p.wounds,
        biteTokens: p.biteTokens,
        keepDownCount: p.keepDown.length,
        revealedKeepDown: p.keepDown.filter((c) => c.revealed).map((c) => c.cardId),
        revealedKeepDownItems: p.keepDown
          .filter((c) => c.revealed)
          .map((c) => ({ uid: c.uid, cardId: c.cardId })),
        keepUp: p.keepUp.map((c) => c.cardId),
        keepUpItems: p.keepUp.map((c) => ({ uid: c.uid, cardId: c.cardId })),
        roundInstantsReceived: [...(p.roundInstantsReceived || [])],
        roundInstantItems: [...(p.roundInstantItems || [])],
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
      revenantEnabled: Boolean(room.revenantEnabled),
      revenantDeckRemaining: room.revenantDeck ? room.revenantDeck.length : 0,
      ghostEnabled: Boolean(room.ghostEnabled),
      ghostDeckRemaining: room.ghostDeck ? room.ghostDeck.length : 0,
      necromancerEnabled: Boolean(room.necromancerEnabled),
      zombieDeckRemaining: room.zombieDeck ? room.zombieDeck.length : 0,
      krampusEnabled: Boolean(room.krampusEnabled),
      krampusDeckRemaining: room.krampusDeck ? room.krampusDeck.length : 0,
      werewolfEnabled: Boolean(room.werewolfEnabled),
      werewolfDeckRemaining: room.werewolfDeck ? room.werewolfDeck.length : 0,
      daylightActive: room.daylightActive,
      roundPeaceCount: room.roundPeaceCount || 0,
      roundHolyWaterReveals: room.roundHolyWaterReveals || [],
      roundCuredNotices: room.roundCuredNotices || [],
      roundRevenantRisenNotices: room.roundRevenantRisenNotices || [],
      roundRevenantDamagedNotices: room.roundRevenantDamagedNotices || [],
      roundRemainsFoundNotices: room.roundRemainsFoundNotices || [],
      roundTruthReveals: room.roundTruthReveals || [],
      roundGhostRevivedNotices: room.roundGhostRevivedNotices || [],
      roundZombieNotices: room.roundZombieNotices || [],
      roundDisintegrationNotices: room.roundDisintegrationNotices || [],
      roundKrampusNotices: room.roundKrampusNotices || [],
      roundNonRevealNotices: room.roundNonRevealNotices || [],
      roundWolfTransformNotices: room.roundWolfTransformNotices || [],
      roundHybridNotices: room.roundHybridNotices || [],
      passLeftTargetName: passLeftTarget?.name || null,
      passFromName: passFromRight?.name || null,
      minPlayers: MIN_PLAYERS,
      maxPlayers: getMaxPlayers(
        Boolean(room.revenantEnabled),
        Boolean(room.necromancerEnabled),
        Boolean(room.krampusEnabled),
        Boolean(room.werewolfEnabled)
      ),
      roleDistribution: getRoleDistribution(
        room.players.length,
        Boolean(room.revenantEnabled),
        Boolean(room.necromancerEnabled),
        Boolean(room.krampusEnabled),
        Boolean(room.werewolfEnabled)
      ),
      turnTimerSeconds: room.turnTimerSeconds,
      turnDeadline: room.turnDeadline,
      hostId: room.hostId,
      viewerId,
      isHost: viewerId === room.hostId,
      myRole: viewer?.role || null,
      myIsRisenRevenant: viewer ? isRisenRevenant(viewer) : false,
      myIsZombie: viewer ? isZombie(viewer) : false,
      myIsKrampus: viewer ? isKrampus(viewer) : false,
      myIsWolf: viewer ? isWolfNow(viewer) : false,
      myIsTransformedWolf: viewer ? isTransformedWolf(viewer) : false,
      myIsHybrid: viewer ? isHybrid(viewer) : false,
      myHybridDeckChoice: viewer ? viewer.hybridDeckChoice || 'both' : 'both',
      myKnownWolfAllyIds: knownWolfAllyIds,
      myNonStatus: viewer ? viewer.nonStatus : null,
      myNonRevealed: viewer ? Boolean(viewer.nonRevealed) : false,
      myKnownNecromancerId: knownNecromancerId,
      myIsGhost: viewer ? Boolean(viewer.isGhost) : false,
      myKnockedOut: viewer ? Boolean(viewer.knockedOut) : false,
      myPossessedBy: viewer ? viewer.possessedBy : null,
      possessedTargets: room.players
        .filter((pl) => {
          if (!pl.alive || pl.possessedBy !== viewerId) return false;
          if (room.phase === 'select_pick1' || room.phase === 'select_pick2') {
            return !pl.pendingDraftUid && pl.hand.length > 0;
          }
          if (room.phase === 'play_phase') {
            return !pl.pendingPlayAssignments && pl.chosenCards.length > 0;
          }
          return false;
        })
        .map((pl) => ({
          id: pl.id,
          name: pl.name,
          crest: pl.crest,
          hand: pl.hand,
          chosenCards: pl.chosenCards,
          pendingDraftUid: pl.pendingDraftUid,
          mustPlayAttack: mustPlayAttackFromHand(pl),
          possessionCardUid: pl.possessionCardUid || null,
        })),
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
      myRoundCardItemsReceived: viewer ? [...(viewer.roundCardItemsReceived || [])] : [],
      roundCardsResolved: Boolean(
        (room.resolutionStage !== null && room.resolutionStage !== 'seeing_things') ||
          room.phase === 'round_end' ||
          room.phase === 'game_over'
      ),
      myLastSentSummary: viewer ? viewer.lastSentSummary : null,
      myPrompts: room.pendingPrompts
        .map((pr) => this.enrichPrompt(room, pr))
        .filter((pr) => pr.actingPlayerId === viewerId),
      pendingPromptCount: room.pendingPrompts.length,
      pendingPromptNames: Array.from(
        new Set(
          room.pendingPrompts
            .map((pr) => {
              const t = room.players.find((pl) => pl.id === pr.playerId);
              const actorId = this.getPromptActorId(room, t);
              return room.players.find((pl) => pl.id === actorId)?.name;
            })
            .filter(Boolean)
        )
      ),
      myCanPlayDaylight: Boolean(
        room.phase === 'daylight_window' &&
          !room.pendingDaylightPlayerId &&
          viewer?.alive &&
          !viewer?.knockedOut &&
          viewer.keepDown.some((c) => c.cardId === 'daylight') &&
          !room.daylightDecidedIds.includes(viewerId)
      ),
      myCanPreResolve: Boolean(
        room.phase === 'pre_resolve' &&
          viewer?.alive &&
          this.hasPreResolveCard(viewer) &&
          !room.preResolveDoneIds.includes(viewerId) &&
          !room.pendingPrompts.some((pr) => {
            const t = room.players.find((pl) => pl.id === pr.playerId);
            return this.getPromptActorId(room, t) === viewerId;
          })
      ),
      knownAllyIds,
      players,
      lastRoundReport: room.lastRoundReport,
      finalResults: room.finalResults,
    };
  }
}
