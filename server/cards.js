// Official 27-card Bite deck (105 cards total) & 3–10 player secret role table
// Matches the official Bite rulebook (Evan Ward / Artwork by Daniel Humble)

export const HAND_SIZE = 3;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

// Exact death thresholds from the official rulebook
export const HUMAN_LETHAL_WOUNDS = 3;
export const HUNTER_LETHAL_WOUNDS = 4;
export const VAMPIRE_STAKE_WOUNDS = 3;
export const TURNED_HUNTER_STAKE_WOUNDS = 4;

export const CARD_DEFS = {
  bait: {
    id: 'bait',
    name: 'Bait',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#C78A52',
    badge: 'KEEP DOWN',
    summary: 'After selection, force all Vampires to play any Bites on you.',
    detail:
      'Keep face-down. Discard after the selection phase to force all Vampires (Original or Turned) to redirect any Bites they chose this round onto you.',
    storeMode: 'keep_down',
    allowSelf: false,
  },
  bible: {
    id: 'bible',
    name: 'Bible',
    count: 3,
    timing: 'Keep Down',
    order: 3,
    category: 'Defense',
    accent: '#C4A05A',
    badge: 'BLOCK W/B',
    summary: 'Keep face-down; discard to prevent a Wound or Bite on you.',
    detail:
      'Discard from in front of you to prevent 1 Wound or Bite played on you (cannot stop a lethal STAKE). Cannot protect another player.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  bite: {
    id: 'bite',
    name: 'Bite',
    count: 7,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#D11F3E',
    badge: '+1 BITE',
    summary: 'Target takes 1 Bite token (vulnerable to Turned).',
    detail:
      'Resolves at the same time as Wounds. Humans and Hunters with Bite tokens can be converted into Vampires by a Turned card.',
    storeMode: 'instant',
    allowSelf: false,
  },
  cross: {
    id: 'cross',
    name: 'Cross',
    count: 3,
    timing: 'Keep Down',
    order: 3,
    category: 'Defense',
    accent: '#B9C7DB',
    badge: 'BLOCK BITE',
    summary: 'Keep face-down; discard to prevent a Bite on you.',
    detail:
      'Discard from in front of you to prevent 1 Bite played on you. Cannot protect another player.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  crossbow: {
    id: 'crossbow',
    name: 'Crossbow',
    count: 3,
    timing: 'Instant',
    order: 3.5,
    category: 'Attack',
    accent: '#B5844A',
    badge: 'STAKE ANY',
    summary: 'Receiver MUST choose a player to Stake (may pick self).',
    detail:
      'If this card is played on you, you MUST pick one living player to receive a Stake. Resolves after regular Wounds.',
    storeMode: 'instant',
    allowSelf: true,
  },
  cure: {
    id: 'cure',
    name: 'Cure',
    count: 2,
    timing: 'Instant',
    order: 2,
    category: 'Status',
    accent: '#E8D389',
    badge: '2ND • CURE',
    summary: 'Reverts Turned (nullifies same-round Turned); makes Original Vamp mortal.',
    detail:
      'Turned Vampires discard all Turned cards and revert to their original role (nullifies Turned received same round). Original Vampires flip their role face-up, announce "Human", remain on Vampire team, and die at 3 wounds (or +1 more if already 3+).',
    storeMode: 'instant',
    allowSelf: true,
  },
  curse: {
    id: 'curse',
    name: 'Curse',
    count: 2,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#59A67F',
    badge: '1ST • CURSED',
    summary: 'Face-up: Healing cards have no effect until Vervain removes it.',
    detail:
      'Takes effect immediately. You cannot gain benefits of Heal or Peace (Feed still works). Discard a Vervain from in front of you to remove this Curse.',
    storeMode: 'keep_up',
    allowSelf: true,
  },
  daylight: {
    id: 'daylight',
    name: 'Daylight',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#F0CF6B',
    badge: 'NO BITE/MIST',
    summary: 'Before selection: cancels all Bite, Turned & Mist Form this round.',
    detail:
      'Discard from in front of you before the selection phase to prevent all Bite, Turned, and Mist Form cards played this round.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  dodge: {
    id: 'dodge',
    name: 'Dodge',
    count: 5,
    timing: 'Instant',
    order: 3,
    category: 'Defense',
    accent: '#7FA3D1',
    badge: '3RD • DODGE',
    summary: 'Prevents 1 Wound played on receiver this round.',
    detail:
      'Resolves with Wounds/Stakes. Cannot be used to prevent a lethal STAKE or a Wound played on someone else.',
    storeMode: 'instant',
    allowSelf: true,
  },
  feed: {
    id: 'feed',
    name: 'Feed',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#A82644',
    badge: 'GIVE WOUND',
    summary: 'Keep face-down; discard anytime to pass 1 wound (cannot kill).',
    detail:
      'Discard from in front of you anytime to transfer one of your wound tokens to another player. This cannot kill, so a player may exceed 3 wounds.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  garlic: {
    id: 'garlic',
    name: 'Garlic',
    count: 5,
    timing: 'Instant',
    order: 3,
    category: 'Defense',
    accent: '#D9CBB0',
    badge: '3RD • -1 BITE',
    summary: 'Prevents 1 Bite played on receiver this round.',
    detail:
      'Resolves with Bites. Cannot be used to prevent a Bite played on someone else.',
    storeMode: 'instant',
    allowSelf: true,
  },
  hallowed_ground: {
    id: 'hallowed_ground',
    name: 'Hallowed Ground',
    count: 2,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#8295B0',
    badge: '1ST • PURGE',
    summary: 'Everyone discards 1 face-down card (not Turned).',
    detail:
      'Immediately alerts all players. Every player with a non-Turned face-down card must discard one before doing anything else.',
    storeMode: 'instant',
    allowSelf: true,
  },
  heal: {
    id: 'heal',
    name: 'Heal',
    count: 5,
    timing: 'Instant',
    order: 3,
    category: 'Healing',
    accent: '#58A87A',
    badge: '3RD • HEAL',
    summary: 'Removes or prevents 1 Wound or Bite token on receiver.',
    detail:
      'Resolves with Wounds. Removes 1 wound or bite token from yourself (even if received this round). Blocked if Cursed.',
    storeMode: 'instant',
    allowSelf: true,
  },
  holy_water: {
    id: 'holy_water',
    name: 'Holy Water',
    count: 1,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#98D4E0',
    badge: '1ST • REVEAL',
    summary: 'If Vampire, immediately reveal role (or Turned card).',
    detail:
      'Resolves immediately. An Original Vampire must reveal their Role card; a Turned Vampire must reveal their Turned card.',
    storeMode: 'instant',
    allowSelf: true,
  },
  mind_control: {
    id: 'mind_control',
    name: 'Mind Control',
    count: 3,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#C4684B',
    badge: 'FORCE ATK',
    summary: 'Face-up: must play Wound or Bite each round if able.',
    detail:
      'Keep face-up. While you have this card you MUST choose and play a Wound or Bite every round if you can. Vervain clears ALL Mind Controls.',
    storeMode: 'keep_up',
    allowSelf: true,
  },
  mist_form: {
    id: 'mist_form',
    name: 'Mist Form',
    count: 3,
    timing: 'Keep Down',
    order: 3,
    category: 'Defense',
    accent: '#B54E63',
    badge: 'BLOCK STAKE',
    summary: 'Keep face-down; discard to prevent a Stake (not Wound) on you.',
    detail:
      'Discard from in front of you to prevent a Stake played on you (including a lethal STAKE). Only works against Stakes. Blocked by Daylight.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  mob: {
    id: 'mob',
    name: 'Mob',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#E08F43',
    badge: 'DISCARD TO 1',
    summary: 'After selection, all players discard down to 1 chosen card.',
    detail:
      'Discard from in front of you after selection and before play. All players discard all but 1 chosen card and only play the remaining card.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  padding: {
    id: 'padding',
    name: 'Padding',
    count: 3,
    timing: 'Keep Down',
    order: 3,
    category: 'Defense',
    accent: '#D1BF8E',
    badge: 'BLOCK WOUND',
    summary: 'Keep face-down; discard to prevent a Wound on you.',
    detail:
      'Discard from in front of you to prevent 1 Wound played on you in the current round (cannot stop a lethal STAKE). Cannot protect another player.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  peace: {
    id: 'peace',
    name: 'Peace',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Healing',
    accent: '#82C77E',
    badge: 'ALL HEAL 1',
    summary: 'ALL non-Cursed players remove/prevent 1 Wound or Bite.',
    detail:
      'Resolves with Wounds. Every living non-Cursed player removes 1 wound or bite token (or prevents one received this round).',
    storeMode: 'instant',
    allowSelf: true,
  },
  revolver: {
    id: 'revolver',
    name: 'Revolver',
    count: 5,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#C49A6C',
    badge: 'WOUND ANY',
    summary: 'Receiver MUST choose a player to Wound (may pick self).',
    detail:
      'If this card is played on you, you MUST pick one living player to wound. Resolves with regular Wounds (before Stakes).',
    storeMode: 'instant',
    allowSelf: true,
  },
  stake: {
    id: 'stake',
    name: 'Stake',
    count: 5,
    timing: 'Instant',
    order: 3.5,
    category: 'Attack',
    accent: '#9E7147',
    badge: 'KILL VAMP 3+',
    summary: '+1 Wound; or lethal STAKE on Vampire (3+) / Turned Hunter (4+).',
    detail:
      'Counts as a Wound unless played on a Vampire with 3+ wounds (or Turned Hunter with 4+ wounds), including same-turn wounds — then it is a lethal STAKE blockable only by Mist Form!',
    storeMode: 'instant',
    allowSelf: false,
  },
  suspicion: {
    id: 'suspicion',
    name: 'Suspicion',
    count: 15,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#CC7A3D',
    badge: '3 = REVEAL',
    summary: 'Face-up. At 3+, discard all & flip 1 face-down card (or role).',
    detail:
      'Resolves first. Keep face-up in front of you. If you ever have 3 or more Suspicion, discard them all and reveal 1 face-down card (or your role card).',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  terror: {
    id: 'terror',
    name: 'Terror',
    count: 2,
    timing: 'Instant',
    order: 1,
    category: 'Status',
    accent: '#E0673B',
    badge: '1ST • NO DEF',
    summary: 'Target cannot use any defensive cards this round.',
    detail:
      'Resolves first. Prevents using any defense cards from in front of you or received this round.',
    storeMode: 'instant',
    allowSelf: false,
  },
  torch: {
    id: 'torch',
    name: 'Torch',
    count: 3,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#F09D42',
    badge: '1ST • BURN 1',
    summary: 'Target immediately discards 1 face-down card (not Turned).',
    detail:
      'Resolves immediately. You must discard a face-down card from in front of you without revealing it (cannot be a Turned card).',
    storeMode: 'instant',
    allowSelf: false,
  },
  turned: {
    id: 'turned',
    name: 'Turned',
    count: 8,
    timing: 'Keep Down',
    order: 1,
    category: 'Status',
    accent: '#B81D38',
    badge: '1ST • TURN',
    summary: 'If you began the round bitten, secretly turns Vampire!',
    detail:
      'Keep face-down. If you began the round with a Bite token (and still have it, with no Cure canceling it), you are secretly Turned! Max 1 Turned card face-down at a time. Turned Hunters become a solo team needing 4 wounds + Stake to kill.',
    storeMode: 'instant',
    allowSelf: false,
  },
  vervain: {
    id: 'vervain',
    name: 'Vervain',
    count: 3,
    timing: 'Keep Down',
    order: 1,
    category: 'Misc',
    accent: '#8D6BB8',
    badge: 'NO BITE/CURSE',
    summary: 'Discard to remove your Curse OR cancel all Bites & Mind Controls.',
    detail:
      'Keep face-down. Discard to remove a Curse from yourself, OR prevent all Bites played this round AND discard ALL Mind Control cards in play.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  wound: {
    id: 'wound',
    name: 'Wound',
    count: 7,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#C91E3A',
    badge: '3RD • +1 WND',
    summary: 'Target takes 1 Wound token (resolves before Stakes).',
    detail:
      'Resolves at the same time as healing and defensive cards, before Stakes. Humans die at 3, Hunters at 4.',
    storeMode: 'instant',
    allowSelf: false,
  },
};

export const ROLE_DISTRIBUTION = {
  3: { vampires: 1, hunters: 1, humans: 1 },
  4: { vampires: 1, hunters: 1, humans: 2 },
  5: { vampires: 2, hunters: 1, humans: 2 },
  6: { vampires: 2, hunters: 1, humans: 3 },
  7: { vampires: 2, hunters: 1, humans: 4 },
  8: { vampires: 2, hunters: 1, humans: 5 },
  9: { vampires: 2, hunters: 1, humans: 6 },
  10: { vampires: 2, hunters: 2, humans: 6 },
};

export const EXPECTED_DECK_TOTAL = Object.values(CARD_DEFS).reduce(
  (sum, def) => sum + def.count,
  0
); // 105

export function getRoleDistribution(playerCount) {
  return ROLE_DISTRIBUTION[playerCount] || null;
}

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function assignSecretRoles(playerCount) {
  const dist = ROLE_DISTRIBUTION[playerCount];
  if (!dist) {
    throw new Error(`Unsupported player count: ${playerCount}. Bite requires 3–10 players.`);
  }
  const pool = [
    ...Array(dist.vampires).fill('vampire'),
    ...Array(dist.hunters).fill('hunter'),
    ...Array(dist.humans).fill('human'),
  ];
  return shuffle(pool);
}

let uidCounter = 1;

export function createExactDeck() {
  const deck = [];
  for (const def of Object.values(CARD_DEFS)) {
    for (let i = 0; i < def.count; i++) {
      deck.push({
        uid: `${def.id}_${uidCounter++}`,
        cardId: def.id,
      });
    }
  }
  return shuffle(deck);
}

export function isTurnedHunter(player) {
  return player.role === 'hunter' && (player.turnedCount || 0) > 0;
}

export function isVampireNow(player) {
  if (player.role === 'vampire') return true;
  return (player.turnedCount || 0) > 0;
}

/**
 * Returns the team this player currently belongs to:
 * - 'turned_hunter': solo team (must kill ALL Humans and ALL Vampires!)
 * - 'vampires': Original Vampires (including Cured Original Vampires) and Turned Humans
 * - 'town': Humans and non-Turned Hunters
 */
export function getTeamNow(player) {
  if (isTurnedHunter(player)) return 'turned_hunter';
  if (player.role === 'vampire' || (player.turnedCount || 0) > 0) return 'vampires';
  return 'town';
}

export function isMortalNow(player) {
  if (isTurnedHunter(player)) return false;
  if (player.role === 'human' || player.role === 'hunter') {
    return (player.turnedCount || 0) === 0;
  }
  // Original Vampire is mortal only if Cured!
  return Boolean(player.curedOriginal);
}

export function getMortalLethalThreshold(player) {
  return player.role === 'hunter' ? HUNTER_LETHAL_WOUNDS : HUMAN_LETHAL_WOUNDS;
}

export function getStakeLethalThreshold(player) {
  return isTurnedHunter(player) ? TURNED_HUNTER_STAKE_WOUNDS : VAMPIRE_STAKE_WOUNDS;
}
