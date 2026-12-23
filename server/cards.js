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
export const REVENANT_FINAL_WOUNDS = 3;
export const NECROMANCER_LETHAL_WOUNDS = 5;
export const ZOMBIE_LETHAL_WOUNDS = 4;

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
  11: { vampires: 2, hunters: 2, humans: 7 }, // 1 expansion replaces 1 Human -> 2V, 2H, 6Hum, 1 Exp
  12: { vampires: 2, hunters: 2, humans: 8 }, // both expansions replace 2 Humans -> 2V, 2H, 6Hum, 1 Rev, 1 Nec
};

export function getMaxPlayers(revenantEnabled = false, necromancerEnabled = false) {
  return MAX_PLAYERS + (revenantEnabled ? 1 : 0) + (necromancerEnabled ? 1 : 0);
}

// Revenant Expansion cards (separate 47-card Revenant Deck + Remains in main deck)
export const REVENANT_CARD_DEFS = {
  blood_lust: {
    id: 'blood_lust',
    name: 'Blood Lust',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'GIVE 1 WND',
    summary: 'You MUST give 1 of your own Wound tokens to another player.',
    detail: 'Resolves with Wounds & Bites. Receiver picks another living player to transfer 1 of their own wounds to.',
    storeMode: 'instant',
    allowSelf: false,
  },
  claws: {
    id: 'claws',
    name: 'Claws',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#3FA865',
    badge: '+2 WOUNDS',
    summary: 'Target takes 2 Wound tokens.',
    detail: 'Resolves with Wounds. Deals 2 Wound tokens to the target.',
    storeMode: 'instant',
    allowSelf: false,
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'BLOCK DAY',
    summary: 'Discard face-down to prevent a Daylight card.',
    detail: 'Keep face-down. Discard when Daylight is played to completely prevent its effect (and prevent wounding the Revenant).',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  hallucination: {
    id: 'hallucination',
    name: 'Hallucination',
    count: 3,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'SWAP HANDS',
    summary: 'After Selection, swap 2 living players’ chosen hands.',
    detail: 'Keep face-down. Discard after Selection Phase to pick 2 living players — they trade their chosen cards this round.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  haunted: {
    id: 'haunted',
    name: 'Haunted',
    count: 2,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#3FA865',
    badge: 'NO DEFENSE',
    summary: 'Face-up: cannot use defense cards until Cross or Bible.',
    detail: 'Keep face-up. Blocks all defense cards until you discard a Cross or Bible from in front of you.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  horror: {
    id: 'horror',
    name: 'Horror',
    count: 2,
    timing: 'Keep Down',
    order: 0,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'DUMP HAND',
    summary: 'After Selection, force 1 player to discard their hand.',
    detail: 'Keep face-down. Discard after Selection Phase to choose any living player — they discard all chosen cards this round.',
    storeMode: 'keep_down',
    allowSelf: true,
  },
  poison: {
    id: 'poison',
    name: 'Poison',
    count: 2,
    timing: 'Instant',
    order: 1,
    category: 'Status',
    accent: '#3FA865',
    badge: 'NO HEALING',
    summary: 'Healing cards have no effect on you this round.',
    detail: 'Heal and Peace have no effect on the receiver for the current round.',
    storeMode: 'instant',
    allowSelf: false,
  },
  possession: {
    id: 'possession',
    name: 'Possession',
    count: 3,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#3FA865',
    badge: 'CONTROL NEXT',
    summary: 'Sender plays your cards for you next round.',
    detail: 'Keep face-up. Next round, the player who gave you Possession assigns your targets for you. Discarded after that round.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  rage: {
    id: 'rage',
    name: 'Rage',
    count: 3,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#3FA865',
    badge: 'WOUND 2',
    summary: 'Receiver MUST choose 2 players to Wound (1 each).',
    detail: 'Resolves at the same time as Revolvers. May choose yourself for one of them.',
    storeMode: 'instant',
    allowSelf: true,
  },
  reburial: {
    id: 'reburial',
    name: 'Reburial',
    count: 1,
    timing: 'Keep Up',
    order: 0,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'WHEN DRAWN',
    summary: 'Shuffles Remains back into the main deck; redraw 1.',
    detail: 'Triggers immediately when drawn by the Revenant. Returns the Remains card to the main deck, discards Reburial, and draws a replacement.',
    storeMode: 'instant',
    allowSelf: false,
  },
  revelation: {
    id: 'revelation',
    name: 'Revelation',
    count: 3,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#3FA865',
    badge: 'EXPOSED',
    summary: 'Announces what cards you played and on whom this round.',
    detail: 'Forces the receiver to publicly reveal every card they played and who they targeted this round.',
    storeMode: 'instant',
    allowSelf: false,
  },
  vengeance: {
    id: 'vengeance',
    name: 'Vengeance',
    count: 2,
    timing: 'Keep Up',
    order: 2,
    category: 'Status',
    accent: '#3FA865',
    badge: 'TARGET REMAINS',
    summary: 'Must try to wound the Remains holder each round.',
    detail: 'Keep face-up. While active, you must take at least one opportunity to wound the player holding the Remains card each round if possible. Remove with Cross or Bible.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  remains: {
    id: 'remains',
    name: 'Remains',
    count: 1,
    timing: 'Keep Up',
    order: 0,
    category: 'Status',
    accent: '#6DE29A',
    badge: 'REVENANT GOAL',
    summary: 'If you die, the Revenant WINS! Daylight wounds Revenant.',
    detail: 'Placed immediately face-up when drawn. Only this player can wound the risen Revenant (by successfully playing Daylight).',
    storeMode: 'keep_up',
    allowSelf: false,
  },
};

// ---- GHOST EXPANSION CARDS (optional 35-card Ghost Deck) ----
export const GHOST_CARD_DEFS = {
  blood_ritual: {
    id: 'blood_ritual',
    name: 'Blood Ritual',
    count: 3,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#D8DDE6',
    badge: '3 = REVIVE',
    glyph: '🕯️',
    summary: 'At 3, discard all 3, take 2 non-lethal wounds, revive a random Ghost.',
    detail: 'Keep face-up. When you have 3 Blood Rituals (and a Ghost exists), discard all 3, take 2 wounds (cannot kill you), and revive a random Ghost back to life as their original role with no wounds, bites, or cards.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  fright: {
    id: 'fright',
    name: 'Fright',
    count: 2,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'DROP FACE-UP',
    glyph: '👻',
    summary: 'Discard 1 face-up card (not Cursed or Remains).',
    detail: 'Receiver MUST discard 1 face-up card from in front of them (cannot discard Cursed or any card that cannot be discarded such as Remains).',
    storeMode: 'instant',
    allowSelf: false,
  },
  knocked_out: {
    id: 'knocked_out',
    name: 'Knocked Out',
    count: 2,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#D8DDE6',
    badge: 'SKIP NEXT RD',
    glyph: '💤',
    summary: 'Skip next round completely. Nullifies same-round Possession.',
    detail: 'Keep face-up. You do not draw, pass, play, or react next round (cards can still be played on you). Nullifies Possession if received the same round. Discarded after that round.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  madness: {
    id: 'madness',
    name: 'Madness',
    count: 2,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#D8DDE6',
    badge: '2 = +1 WND',
    glyph: '🌀',
    summary: 'At 2, discard both and take 1 non-lethal wound.',
    detail: 'Keep face-up. If you ever have 2 Madness cards, discard both and take 1 wound (cannot kill you). Resolves before normal wounds, stakes, and bites.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  seeing_things: {
    id: 'seeing_things',
    name: 'Seeing Things',
    count: 2,
    timing: 'Instant',
    order: 0,
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'SWAP INCOMING',
    glyph: '👁️',
    summary: 'Swap all cards received this round with another living player.',
    detail: 'Resolves BEFORE anything else. Receiver picks another living player and swaps all other cards they each received this round.',
    storeMode: 'instant',
    allowSelf: false,
  },
  truth: {
    id: 'truth',
    name: 'Truth',
    count: 2,
    timing: 'Instant',
    order: 1,
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'FLIP ROLE',
    glyph: '⚖️',
    summary: 'Target MUST flip their Role card face-up.',
    detail: 'If you receive this card, you must immediately reveal your Role card and keep it face-up for the rest of the game.',
    storeMode: 'instant',
    allowSelf: false,
  },
};

export const ALL_CARD_DEFS = {
  ...CARD_DEFS,
  ...REVENANT_CARD_DEFS,
  ...GHOST_CARD_DEFS,
  sigil: {
    id: 'sigil',
    name: 'Sigil',
    count: 6,
    timing: 'Keep Up',
    order: 1,
    category: 'Status',
    accent: '#C42336',
    badge: 'RISE ZOMBIE',
    glyph: '🔯',
    summary: 'If you die holding this, become a Zombie on the Necromancer team.',
    detail:
      'Keep face-up. If you die while bearing this card (and the Necromancer is alive), you become a Zombie and play from the black Zombie deck. Can be removed with Holy Water.',
    storeMode: 'keep_up',
    allowSelf: false,
  },
  disintegration: {
    id: 'disintegration',
    name: 'Disintegration',
    count: 1,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#68B852',
    badge: 'FACE UP • 3 WND',
    glyph: '💥',
    summary: 'Played face up! Take 3 wounds (preventable); sender Zombie dies.',
    detail:
      'Must be played face up. Receiver takes 3 wound tokens (preventable individually like normal wounds). The Zombie who played this card dies.',
    storeMode: 'instant',
    allowSelf: false,
  },
  hunger: {
    id: 'hunger',
    name: 'Hunger',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#8D8D8D',
    badge: '3RD • +2 WND',
    glyph: '🧟',
    summary: 'Target takes 2 Wound tokens.',
    detail: 'Resolves at the same time as healing and defensive cards, before Stakes.',
    storeMode: 'instant',
    allowSelf: false,
  },
  infect: {
    id: 'infect',
    name: 'Infect',
    count: 12,
    timing: 'Instant',
    order: 3,
    category: 'Attack',
    accent: '#8CB84A',
    badge: '1 WND • 3=ZMB',
    glyph: '🦠',
    summary: '1 preventable Wound; if not prevented, keep face-up. At 3, become a Zombie!',
    detail:
      'Resolves like a regular Wound. If not prevented, keep it face-up. If you ever have 3 or more in front of you, discard them, die, and become a Zombie on the Necromancer team.',
    storeMode: 'instant',
    allowSelf: false,
  },
  protect: {
    id: 'protect',
    name: 'Protect',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Defense',
    accent: '#9C8CC4',
    badge: '3RD • GUARD',
    glyph: '🛡️',
    summary: 'Choose another player and take 1 of their incoming wounds this round.',
    detail: 'If you receive this card, you MUST choose another player and take one of their incoming wounds for the current round.',
    storeMode: 'instant',
    allowSelf: true,
  },
  regenerate: {
    id: 'regenerate',
    name: 'Regenerate',
    count: 2,
    timing: 'Instant',
    order: 3,
    category: 'Healing',
    accent: '#59B07C',
    badge: '3RD • HEAL 2',
    glyph: '💚',
    summary: 'Remove/prevent any combination of 2 Wound or Bite tokens.',
    detail: 'Resolves with normal Heal cards. Blocked if Cursed or Poisoned.',
    storeMode: 'instant',
    allowSelf: true,
  },
};

// Exact 28-card Zombie Deck counts (Necromancer Expansion)
export const ZOMBIE_DECK_COUNTS = {
  disintegration: 1,
  dodge: 2,
  hunger: 2,
  infect: 12,
  protect: 2,
  regenerate: 2,
  sigil: 2,
  terror: 2,
  wound: 3,
};

export const EXPECTED_ZOMBIE_DECK_TOTAL = Object.values(ZOMBIE_DECK_COUNTS).reduce(
  (sum, c) => sum + c,
  0
); // 28

// Exact 35-card Ghost Expansion deck (official counts)
export const GHOST_DECK_COUNTS = {
  blood_ritual: 4,
  cure: 1,
  curse: 2,
  dodge: 2,
  fright: 2,
  possession: 2,
  hallucination: 2,
  haunted: 2,
  heal: 2,
  knocked_out: 2,
  madness: 4,
  peace: 1,
  rage: 2,
  revelation: 2,
  seeing_things: 2,
  terror: 2,
  truth: 1,
};

// Exact 47-card Revenant deck counts
export const REVENANT_DECK_COUNTS = {
  blood_lust: 2,
  claws: 2,
  cure: 1,
  eclipse: 2,
  hallucination: 3,
  haunted: 2,
  heal: 4,
  horror: 2,
  poison: 2,
  possession: 3,
  rage: 3,
  reburial: 1,
  revelation: 3,
  stake: 5,
  vengeance: 2,
  wound: 10,
};

export const EXPECTED_DECK_TOTAL = Object.values(CARD_DEFS).reduce(
  (sum, def) => sum + def.count,
  0
); // 105

export const EXPECTED_REVENANT_DECK_TOTAL = Object.values(REVENANT_DECK_COUNTS).reduce(
  (sum, c) => sum + c,
  0
); // 47

export function getRoleDistribution(
  playerCount,
  revenantEnabled = false,
  necromancerEnabled = false
) {
  const base = ROLE_DISTRIBUTION[playerCount];
  if (!base) return null;
  const rev = revenantEnabled ? 1 : 0;
  // Rulebook: Revenant and Necromancer cannot be used together in a 3-player game!
  const nec = necromancerEnabled && !(revenantEnabled && playerCount < 4) ? 1 : 0;
  return {
    vampires: base.vampires,
    hunters: base.hunters,
    humans: Math.max(0, base.humans - rev - nec),
    revenants: rev,
    necromancers: nec,
  };
}

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function assignSecretRoles(
  playerCount,
  revenantEnabled = false,
  necromancerEnabled = false
) {
  const maxAllowed = getMaxPlayers(revenantEnabled, necromancerEnabled);
  if (playerCount < MIN_PLAYERS || playerCount > maxAllowed) {
    throw new Error(`Unsupported player count: ${playerCount}. Bite supports ${MIN_PLAYERS}–${maxAllowed} players with these expansions.`);
  }
  const dist = getRoleDistribution(playerCount, revenantEnabled, necromancerEnabled);
  if (!dist) {
    throw new Error(`Unsupported player count: ${playerCount}.`);
  }
  const pool = [
    ...Array(dist.vampires).fill('vampire'),
    ...Array(dist.hunters).fill('hunter'),
    ...Array(dist.humans).fill('human'),
    ...Array(dist.revenants || 0).fill('revenant'),
    ...Array(dist.necromancers || 0).fill('necromancer'),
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

export function createMainDeck(revenantEnabled = false, necromancerEnabled = false) {
  const deck = [];
  for (const def of Object.values(CARD_DEFS)) {
    const extra = revenantEnabled && def.id === 'daylight' ? 4 : 0;
    for (let i = 0; i < def.count + extra; i++) {
      deck.push({
        uid: `${def.id}_${uidCounter++}`,
        cardId: def.id,
      });
    }
  }
  if (necromancerEnabled) {
    for (let i = 0; i < 6; i++) {
      deck.push({
        uid: `sigil_${uidCounter++}`,
        cardId: 'sigil',
      });
    }
  }
  return shuffle(deck);
}

export function createZombieDeck() {
  const deck = [];
  for (const [cardId, count] of Object.entries(ZOMBIE_DECK_COUNTS)) {
    for (let i = 0; i < count; i++) {
      deck.push({
        uid: `zmb_${cardId}_${uidCounter++}`,
        cardId,
      });
    }
  }
  return shuffle(deck);
}

export function createRevenantDeck() {
  const deck = [];
  for (const [cardId, count] of Object.entries(REVENANT_DECK_COUNTS)) {
    for (let i = 0; i < count; i++) {
      deck.push({
        uid: `rev_${cardId}_${uidCounter++}`,
        cardId,
      });
    }
  }
  return shuffle(deck);
}

export function createGhostDeck() {
  const deck = [];
  for (const [cardId, count] of Object.entries(GHOST_DECK_COUNTS)) {
    for (let i = 0; i < count; i++) {
      deck.push({
        uid: `ghost_${cardId}_${uidCounter++}`,
        cardId,
      });
    }
  }
  return shuffle(deck);
}

export function makeRemainsCard() {
  return {
    uid: `remains_${uidCounter++}`,
    cardId: 'remains',
  };
}

export function isRisenRevenant(player) {
  return (
    player.role === 'revenant' &&
    Boolean(player.revenantRisen) &&
    !player.revenantFinalDead
  );
}

export function isZombie(player) {
  return Boolean(player?.isZombie);
}

export function isTurnedHunter(player) {
  if (player.isZombie || player.role === 'necromancer') return false;
  return player.role === 'hunter' && (player.turnedCount || 0) > 0;
}

export function isVampireNow(player) {
  if (player.isZombie || player.role === 'necromancer' || player.role === 'revenant') return false;
  if (player.role === 'vampire') return true;
  return (player.turnedCount || 0) > 0;
}

/**
 * Returns the team this player currently belongs to:
 * - 'necromancer': Necromancer and all Zombies (and Zombie Ghosts!)
 * - 'revenant': Revenant (solo team — wins by dying once, then killing the Remains holder)
 * - 'turned_hunter': solo team (must kill ALL Humans and ALL Vampires!)
 * - 'vampires': Original Vampires (including Cured Original Vampires) and Turned Humans
 * - 'town': Humans and non-Turned Hunters
 */
export function getTeamNow(player) {
  if (player.role === 'necromancer' || player.isZombie) return 'necromancer';
  if (player.role === 'revenant') return 'revenant';
  if (isTurnedHunter(player)) return 'turned_hunter';
  if (player.role === 'vampire' || (player.turnedCount || 0) > 0) return 'vampires';
  return 'town';
}

export function isMortalNow(player) {
  if (player.isZombie || player.role === 'necromancer') return true;
  if (player.role === 'revenant') return !player.revenantRisen;
  if (isTurnedHunter(player)) return false;
  if (player.role === 'human' || player.role === 'hunter') {
    return (player.turnedCount || 0) === 0;
  }
  // Original Vampire is mortal only if Cured!
  return Boolean(player.curedOriginal);
}

export function getMortalLethalThreshold(player) {
  if (player.role === 'necromancer') return NECROMANCER_LETHAL_WOUNDS;
  if (player.isZombie) return ZOMBIE_LETHAL_WOUNDS;
  return player.role === 'hunter' ? HUNTER_LETHAL_WOUNDS : HUMAN_LETHAL_WOUNDS;
}

export function getStakeLethalThreshold(player) {
  return isTurnedHunter(player) ? TURNED_HUNTER_STAKE_WOUNDS : VAMPIRE_STAKE_WOUNDS;
}
