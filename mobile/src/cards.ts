import { ImageSourcePropType } from 'react-native';
import { BiteCardId, Role, RoleDistribution } from './types';

export const CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/card_back.png');
export const ROLE_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/role_card_back.jpg');
export const PARLOR_BG_IMAGE: ImageSourcePropType = require('../assets/images/parlor_bg.jpg');
export const BITE_LOGO_IMAGE: ImageSourcePropType = require('../assets/images/bite_logo.png');

// Official Bite card & role images (all 27 action cards + 3 secret roles)
const CARD_IMG_BAIT: ImageSourcePropType = require('../assets/cards/bait.jpg');
const CARD_IMG_BIBLE: ImageSourcePropType = require('../assets/cards/bible.jpg');
const CARD_IMG_BITE: ImageSourcePropType = require('../assets/cards/bite.jpg');
const CARD_IMG_CROSS: ImageSourcePropType = require('../assets/cards/cross.jpg');
const CARD_IMG_CROSSBOW: ImageSourcePropType = require('../assets/cards/crossbow.jpg');
const CARD_IMG_CURE: ImageSourcePropType = require('../assets/cards/cure.jpg');
const CARD_IMG_CURSE: ImageSourcePropType = require('../assets/cards/curse.jpg');
const CARD_IMG_DAYLIGHT: ImageSourcePropType = require('../assets/cards/daylight.jpg');
const CARD_IMG_DODGE: ImageSourcePropType = require('../assets/cards/dodge.jpg');
const CARD_IMG_FEED: ImageSourcePropType = require('../assets/cards/feed.jpg');
const CARD_IMG_GARLIC: ImageSourcePropType = require('../assets/cards/garlic.jpg');
const CARD_IMG_HALLOWED_GROUND: ImageSourcePropType = require('../assets/cards/hallowed_ground.jpg');
const CARD_IMG_HEAL: ImageSourcePropType = require('../assets/cards/heal.jpg');
const CARD_IMG_HOLY_WATER: ImageSourcePropType = require('../assets/cards/holy_water.jpg');
const CARD_IMG_MIND_CONTROL: ImageSourcePropType = require('../assets/cards/mind_control.jpg');
const CARD_IMG_MIST_FORM: ImageSourcePropType = require('../assets/cards/mist_form.jpg');
const CARD_IMG_MOB: ImageSourcePropType = require('../assets/cards/mob.jpg');
const CARD_IMG_PADDING: ImageSourcePropType = require('../assets/cards/padding.jpg');
const CARD_IMG_PEACE: ImageSourcePropType = require('../assets/cards/peace.jpg');
const CARD_IMG_REVOLVER: ImageSourcePropType = require('../assets/cards/revolver.jpg');
const CARD_IMG_STAKE: ImageSourcePropType = require('../assets/cards/stake.jpg');
const CARD_IMG_SUSPICION: ImageSourcePropType = require('../assets/cards/suspicion.jpg');
const CARD_IMG_TERROR: ImageSourcePropType = require('../assets/cards/terror.jpg');
const CARD_IMG_TORCH: ImageSourcePropType = require('../assets/cards/torch.jpg');
const CARD_IMG_TURNED: ImageSourcePropType = require('../assets/cards/turned.jpg');
const CARD_IMG_VERVAIN: ImageSourcePropType = require('../assets/cards/vervain.jpg');
const CARD_IMG_WOUND: ImageSourcePropType = require('../assets/cards/wound.jpg');

const ROLE_IMG_HUMAN: ImageSourcePropType = require('../assets/cards/role_human.jpg');
const ROLE_IMG_HUNTER: ImageSourcePropType = require('../assets/cards/role_hunter.jpg');
const ROLE_IMG_VAMPIRE: ImageSourcePropType = require('../assets/cards/role_vampire.jpg');

export interface CardDef {
  id: BiteCardId;
  name: string;
  count: number;
  timing: 'Instant' | 'Keep Down' | 'Keep Up';
  orderLabel: string;
  category: 'Attack' | 'Defense' | 'Healing' | 'Status' | 'Misc';
  accent: string;
  badge: string;
  glyph: string;
  summary: string;
  detail: string;
  allowSelf: boolean;
  fullCardImage?: ImageSourcePropType;
  image?: ImageSourcePropType;
  tintOverlay?: string;
}

export const CARD_DEFS: Record<BiteCardId, CardDef> = {
  bait: {
    id: 'bait',
    name: 'Bait',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'After Select',
    category: 'Misc',
    accent: '#C78A52',
    badge: 'KEEP DOWN',
    glyph: '🎣',
    summary: 'Force all Vampires to Bite you this round.',
    detail: 'Discard from face-down after selection. Forces all Vampires (original or turned) to play any Bites they chose this round on you.',
    allowSelf: false,
    fullCardImage: CARD_IMG_BAIT,
  },
  bible: {
    id: 'bible',
    name: 'Bible',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Defense',
    accent: '#C4A05A',
    badge: 'BLOCK W/B',
    glyph: '📖',
    summary: 'Discard to prevent 1 Wound or Bite on you.',
    detail: 'Keep face-down. Discard to prevent a Wound or Bite played on you. Cannot protect another player.',
    allowSelf: true,
    fullCardImage: CARD_IMG_BIBLE,
  },
  bite: {
    id: 'bite',
    name: 'Bite',
    count: 7,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#D11F3E',
    badge: '+1 BITE',
    glyph: '🦷',
    summary: 'Target takes 1 Bite token.',
    detail: 'Resolves with Wounds. Humans & Hunters with Bite tokens can be turned into Vampires by a Turned card.',
    allowSelf: false,
    fullCardImage: CARD_IMG_BITE,
  },
  cross: {
    id: 'cross',
    name: 'Cross',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Defense',
    accent: '#B9C7DB',
    badge: 'BLOCK BITE',
    glyph: '✝️',
    summary: 'Discard to prevent 1 Bite on you.',
    detail: 'Keep face-down. Discard to prevent a Bite played on you. Cannot protect another player.',
    allowSelf: true,
    fullCardImage: CARD_IMG_CROSS,
  },
  crossbow: {
    id: 'crossbow',
    name: 'Crossbow',
    count: 3,
    timing: 'Instant',
    orderLabel: '3rd (After Wnd)',
    category: 'Attack',
    accent: '#B5844A',
    badge: 'STAKE ANY',
    glyph: '🏹',
    summary: 'Receiver MUST pick a player to Stake.',
    detail: 'If played on you, you MUST choose a living player to Stake (you may choose yourself). Resolves after regular Wounds.',
    allowSelf: true,
    fullCardImage: CARD_IMG_CROSSBOW,
  },
  cure: {
    id: 'cure',
    name: 'Cure',
    count: 2,
    timing: 'Instant',
    orderLabel: '2nd',
    category: 'Status',
    accent: '#E8D389',
    badge: '2ND • CURE',
    glyph: '✨',
    summary: 'Reverts Turned; makes Original Vamp mortal.',
    detail: 'Turned Vampires discard Turned cards & revert. Original Vampires keep face-up, flip role face-up, and die at 3 wounds (or +1 more if already 3+).',
    allowSelf: true,
    fullCardImage: CARD_IMG_CURE,
  },
  curse: {
    id: 'curse',
    name: 'Curse',
    count: 2,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#59A67F',
    badge: 'NO HEALING',
    glyph: '☠️',
    summary: 'Healing cards have no effect until Vervain.',
    detail: 'Keep face-up. Heal & Peace have no effect on you (Feed still works). Discard a Vervain to remove it.',
    allowSelf: true,
    fullCardImage: CARD_IMG_CURSE,
  },
  daylight: {
    id: 'daylight',
    name: 'Daylight',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'Before Draw',
    category: 'Misc',
    accent: '#F0CF6B',
    badge: 'SUNLIGHT',
    glyph: '☀️',
    summary: 'Blocks all Bite, Turned & Mist Form this round.',
    detail: 'Discard before cards are drawn. Any Bite, Turned, or Mist Form played this round has no effect and is discarded.',
    allowSelf: true,
    fullCardImage: CARD_IMG_DAYLIGHT,
  },
  dodge: {
    id: 'dodge',
    name: 'Dodge',
    count: 5,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Defense',
    accent: '#7FA3D1',
    badge: 'BLOCK WND',
    glyph: '💨',
    summary: 'Prevents 1 Wound on receiver this round.',
    detail: 'Resolves with Wounds/Stakes. Cannot prevent a Wound played on someone else.',
    allowSelf: true,
    fullCardImage: CARD_IMG_DODGE,
  },
  feed: {
    id: 'feed',
    name: 'Feed',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'Anytime',
    category: 'Misc',
    accent: '#A82644',
    badge: 'GIVE WND',
    glyph: '🩸',
    summary: 'Discard anytime to give 1 wound (no kill).',
    detail: 'Give 1 of your wound tokens to another player. Cannot kill, so target may exceed 3 wounds.',
    allowSelf: true,
    fullCardImage: CARD_IMG_FEED,
  },
  garlic: {
    id: 'garlic',
    name: 'Garlic',
    count: 5,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Defense',
    accent: '#D9CBB0',
    badge: 'BLOCK BITE',
    glyph: '🧄',
    summary: 'Prevents 1 Bite on receiver this round.',
    detail: 'Resolves with Bites. Cannot prevent a Bite played on someone else.',
    allowSelf: true,
    fullCardImage: CARD_IMG_GARLIC,
  },
  hallowed_ground: {
    id: 'hallowed_ground',
    name: 'Hallowed Ground',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#8295B0',
    badge: 'ALL DROP 1',
    glyph: '⚰️',
    summary: 'Everyone discards 1 face-down (not Turned).',
    detail: 'Immediately alerts all players. Everyone with a non-Turned face-down card must discard one before anything else.',
    allowSelf: true,
    fullCardImage: CARD_IMG_HALLOWED_GROUND,
  },
  heal: {
    id: 'heal',
    name: 'Heal',
    count: 5,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Healing',
    accent: '#58A87A',
    badge: 'HEAL W/B',
    glyph: '✚',
    summary: 'Remove/prevent 1 Wound or Bite token.',
    detail: 'Resolves with Wounds. Removes or prevents 1 wound or bite token on yourself (blocked if Cursed).',
    allowSelf: true,
    fullCardImage: CARD_IMG_HEAL,
  },
  holy_water: {
    id: 'holy_water',
    name: 'Holy Water',
    count: 1,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#98D4E0',
    badge: 'REVEAL VAMP',
    glyph: '💧',
    summary: 'If Vampire, reveal role (or Turned card).',
    detail: 'Resolves immediately. Original Vampires flip their Role card; Turned Vampires reveal their Turned card.',
    allowSelf: true,
    fullCardImage: CARD_IMG_HOLY_WATER,
  },
  mind_control: {
    id: 'mind_control',
    name: 'Mind Control',
    count: 3,
    timing: 'Keep Up',
    orderLabel: 'Status',
    category: 'Status',
    accent: '#C4684B',
    badge: 'FORCE ATK',
    glyph: '👁️',
    summary: 'Must play Wound or Bite each round if able.',
    detail: 'Keep face-up. While active, you MUST play a Wound or Bite if you hold one. Vervain discards ALL Mind Controls.',
    allowSelf: true,
    fullCardImage: CARD_IMG_MIND_CONTROL,
  },
  mist_form: {
    id: 'mist_form',
    name: 'Mist Form',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Defense',
    accent: '#B54E63',
    badge: 'BLOCK STAKE',
    glyph: '🌫️',
    summary: 'Discard to prevent 1 Stake (not Wound).',
    detail: 'Keep face-down. Prevents a Stake played on you (does not work against Wound). Blocked by Daylight.',
    allowSelf: true,
    fullCardImage: CARD_IMG_MIST_FORM,
  },
  mob: {
    id: 'mob',
    name: 'Mob',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'After Select',
    category: 'Misc',
    accent: '#E08F43',
    badge: 'KEEP 1 HAND',
    glyph: '🔥',
    summary: 'All players discard down to 1 card in hand.',
    detail: 'Discard after selection and before resolution. All players discard all but 1 card from their hand.',
    allowSelf: true,
    fullCardImage: CARD_IMG_MOB,
  },
  padding: {
    id: 'padding',
    name: 'Padding',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Defense',
    accent: '#D1BF8E',
    badge: 'BLOCK WND',
    glyph: '🛡️',
    summary: 'Discard to prevent 1 Wound on you.',
    detail: 'Keep face-down. Discard to prevent a Wound played on you this round. Cannot protect another player.',
    allowSelf: true,
    fullCardImage: CARD_IMG_PADDING,
  },
  peace: {
    id: 'peace',
    name: 'Peace',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Healing',
    accent: '#82C77E',
    badge: 'ALL HEAL 1',
    glyph: '🕊️',
    summary: 'ALL non-Cursed players heal 1 Wound/Bite.',
    detail: 'Resolves with Wounds. Every living non-Cursed player removes or prevents 1 wound or bite token.',
    allowSelf: true,
    fullCardImage: CARD_IMG_PEACE,
  },
  revolver: {
    id: 'revolver',
    name: 'Revolver',
    count: 5,
    timing: 'Instant',
    orderLabel: '3rd (Before Stake)',
    category: 'Attack',
    accent: '#C49A6C',
    badge: 'WOUND ANY',
    glyph: '💥',
    summary: 'Receiver MUST pick a player to Wound.',
    detail: 'If played on you, choose any living player to wound (may pick yourself). Resolves with regular Wounds.',
    allowSelf: true,
    fullCardImage: CARD_IMG_REVOLVER,
  },
  stake: {
    id: 'stake',
    name: 'Stake',
    count: 5,
    timing: 'Instant',
    orderLabel: '3rd (After Wnd)',
    category: 'Attack',
    accent: '#9E7147',
    badge: 'KILL VAMP 3+',
    glyph: '🪵',
    summary: '+1 Wound; kills Vampire with 3+ wounds.',
    detail: 'Resolves after regular Wounds. Take 1 wound — OR if you are a Vampire with 3+ wounds before resolving, you die!',
    allowSelf: false,
    fullCardImage: CARD_IMG_STAKE,
  },
  suspicion: {
    id: 'suspicion',
    name: 'Suspicion',
    count: 15,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#CC7A3D',
    badge: '3 = REVEAL',
    glyph: '👀',
    summary: 'At 3, discard all & flip 1 face-down/role.',
    detail: 'Resolves first. Keep face-up. At 3+ Suspicion, discard them all and reveal 1 face-down card or your Role card.',
    allowSelf: false,
    fullCardImage: CARD_IMG_SUSPICION,
  },
  terror: {
    id: 'terror',
    name: 'Terror',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Status',
    accent: '#E0673B',
    badge: 'NO DEFENSE',
    glyph: '😱',
    summary: 'Target cannot use defenses this round.',
    detail: 'Resolves first. Prevents using any defense cards from in front of you or received in the current round.',
    allowSelf: false,
    fullCardImage: CARD_IMG_TERROR,
  },
  torch: {
    id: 'torch',
    name: 'Torch',
    count: 3,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#F09D42',
    badge: 'BURN 1 DOWN',
    glyph: '🔦',
    summary: 'Target discards 1 face-down (not Turned).',
    detail: 'Resolves immediately. Target must discard a face-down card without revealing it (cannot be a Turned card).',
    allowSelf: false,
    fullCardImage: CARD_IMG_TORCH,
  },
  turned: {
    id: 'turned',
    name: 'Turned',
    count: 8,
    timing: 'Keep Down',
    orderLabel: '1st',
    category: 'Status',
    accent: '#B81D38',
    badge: 'TURN VAMP',
    glyph: '🦇',
    summary: 'If bitten at round start, turns Vampire!',
    detail: 'Resolves before Wounds, Stakes & Healing. Secretly converts target to Vampire team if they started the round with a Bite token.',
    allowSelf: false,
    fullCardImage: CARD_IMG_TURNED,
  },
  vervain: {
    id: 'vervain',
    name: 'Vervain',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'Anytime',
    category: 'Misc',
    accent: '#8D6BB8',
    badge: 'PURGE BITE',
    glyph: '🌿',
    summary: 'Remove own Curse OR block all Bites & Mind.',
    detail: 'Discard to remove a Curse from yourself, OR prevent all Bites this round AND discard ALL Mind Control cards in play.',
    allowSelf: true,
    fullCardImage: CARD_IMG_VERVAIN,
  },
  wound: {
    id: 'wound',
    name: 'Wound',
    count: 7,
    timing: 'Instant',
    orderLabel: '3rd (Before Stake)',
    category: 'Attack',
    accent: '#C91E3A',
    badge: '+1 WOUND',
    glyph: '💢',
    summary: 'Target takes 1 Wound token.',
    detail: 'Resolves at the same time as healing & defenses, before Stakes. Mortals die at 3 wounds.',
    allowSelf: false,
    fullCardImage: CARD_IMG_WOUND,
  },
};

export const ALL_CARD_IDS: BiteCardId[] = Object.keys(CARD_DEFS) as BiteCardId[];

export interface RoleDef {
  id: Role;
  name: string;
  emoji: string;
  accent: string;
  bg: string;
  tagline: string;
  goal: string;
  image?: ImageSourcePropType;
}

export const ROLE_DEFS: Record<Role, RoleDef> = {
  vampire: {
    id: 'vampire',
    name: 'Vampire',
    emoji: '🦇',
    accent: '#D49A2A',
    bg: 'rgba(139, 18, 40, 0.34)',
    tagline: 'Creature of the Night',
    goal: 'Kill the Hunter and kill or turn all Humans.',
    image: ROLE_IMG_VAMPIRE,
  },
  hunter: {
    id: 'hunter',
    name: 'Hunter',
    emoji: '🗡️',
    accent: '#E8C55A',
    bg: 'rgba(166, 128, 38, 0.25)',
    tagline: 'Sworn Vampire Slayer',
    goal: 'Kill the Original Vampires and kill or cure all turned Vampires.',
    image: ROLE_IMG_HUNTER,
  },
  human: {
    id: 'human',
    name: 'Human',
    emoji: '🕯️',
    accent: '#D49A2A',
    bg: 'rgba(130, 88, 22, 0.28)',
    tagline: 'Parlor Bystander',
    goal: 'Help Hunters kill Original Vampires and kill or cure Turned Vampires.',
    image: ROLE_IMG_HUMAN,
  },
};

export const ROLE_TABLE: { players: number; dist: RoleDistribution }[] = [
  { players: 3, dist: { vampires: 1, hunters: 1, humans: 1 } },
  { players: 4, dist: { vampires: 1, hunters: 1, humans: 2 } },
  { players: 5, dist: { vampires: 2, hunters: 1, humans: 2 } },
  { players: 6, dist: { vampires: 2, hunters: 1, humans: 3 } },
  { players: 7, dist: { vampires: 2, hunters: 1, humans: 4 } },
  { players: 8, dist: { vampires: 2, hunters: 1, humans: 5 } },
  { players: 9, dist: { vampires: 2, hunters: 1, humans: 6 } },
  { players: 10, dist: { vampires: 2, hunters: 2, humans: 6 } },
];
