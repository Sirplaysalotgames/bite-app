import { ImageSourcePropType } from 'react-native';
import { BiteCardId, Role, RoleDistribution } from './types';

export const CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/card_back.png');
export const REVENANT_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/revenant_card_back.jpg');
export const GHOST_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/ghost_card_back.jpg');
export const ZOMBIE_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/zombie_card_back.png');
export const KRAMPUS_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/krampus_card_back.png');
export const WEREWOLF_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/werewolf_card_back.jpg');
export const NON_CARD_BACK_IMAGE: ImageSourcePropType = require('../assets/images/non_card_back.jpg');
export const NON_NICE_IMAGE: ImageSourcePropType = require('../assets/cards/non_nice.png');
export const NON_NAUGHTY_IMAGE: ImageSourcePropType = require('../assets/cards/non_naughty.png');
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

// Revenant Expansion artwork
const CARD_IMG_BLOOD_LUST: ImageSourcePropType = require('../assets/cards/blood_lust.jpg');
const CARD_IMG_CLAWS: ImageSourcePropType = require('../assets/cards/claws.jpg');
const CARD_IMG_ECLIPSE: ImageSourcePropType = require('../assets/cards/eclipse.jpg');
const CARD_IMG_HALLUCINATION: ImageSourcePropType = require('../assets/cards/hallucination.jpg');
const CARD_IMG_HAUNTED: ImageSourcePropType = require('../assets/cards/haunted.jpg');
const CARD_IMG_HORROR: ImageSourcePropType = require('../assets/cards/horror.jpg');
const CARD_IMG_POISON: ImageSourcePropType = require('../assets/cards/poison.jpg');
const CARD_IMG_POSSESSION: ImageSourcePropType = require('../assets/cards/possession.jpg');
const CARD_IMG_RAGE: ImageSourcePropType = require('../assets/cards/rage.jpg');
const CARD_IMG_REBURIAL: ImageSourcePropType = require('../assets/cards/reburial.jpg');
const CARD_IMG_REVELATION: ImageSourcePropType = require('../assets/cards/revelation.jpg');
const CARD_IMG_VENGEANCE: ImageSourcePropType = require('../assets/cards/vengeance.jpg');
const CARD_IMG_REMAINS: ImageSourcePropType = require('../assets/cards/remains.jpg');

// Green-framed Revenant Deck variants of shared base cards
const CARD_IMG_REV_CURE: ImageSourcePropType = require('../assets/cards/rev_cure.jpg');
const CARD_IMG_REV_HEAL: ImageSourcePropType = require('../assets/cards/rev_heal.jpg');
const CARD_IMG_REV_STAKE: ImageSourcePropType = require('../assets/cards/rev_stake.jpg');
const CARD_IMG_REV_WOUND: ImageSourcePropType = require('../assets/cards/rev_wound.jpg');

// Ghost Expansion artwork (6 new cards + 11 white-framed Ghost Deck variants)
const CARD_IMG_BLOOD_RITUAL: ImageSourcePropType = require('../assets/cards/blood_ritual.png');
const CARD_IMG_FRIGHT: ImageSourcePropType = require('../assets/cards/fright.png');
const CARD_IMG_KNOCKED_OUT: ImageSourcePropType = require('../assets/cards/knocked_out.png');
const CARD_IMG_MADNESS: ImageSourcePropType = require('../assets/cards/madness.png');
const CARD_IMG_SEEING_THINGS: ImageSourcePropType = require('../assets/cards/seeing_things.png');
const CARD_IMG_TRUTH: ImageSourcePropType = require('../assets/cards/truth.png');

const CARD_IMG_GHOST_CURE: ImageSourcePropType = require('../assets/cards/ghost_cure.png');
const CARD_IMG_GHOST_CURSE: ImageSourcePropType = require('../assets/cards/ghost_curse.png');
const CARD_IMG_GHOST_DODGE: ImageSourcePropType = require('../assets/cards/ghost_dodge.png');
const CARD_IMG_GHOST_HALLUCINATION: ImageSourcePropType = require('../assets/cards/ghost_hallucination.png');
const CARD_IMG_GHOST_HAUNTED: ImageSourcePropType = require('../assets/cards/ghost_haunted.png');
const CARD_IMG_GHOST_HEAL: ImageSourcePropType = require('../assets/cards/ghost_heal.png');
const CARD_IMG_GHOST_PEACE: ImageSourcePropType = require('../assets/cards/ghost_peace.png');
const CARD_IMG_GHOST_POSSESSION: ImageSourcePropType = require('../assets/cards/ghost_possession.png');
const CARD_IMG_GHOST_RAGE: ImageSourcePropType = require('../assets/cards/ghost_rage.png');
const CARD_IMG_GHOST_REVELATION: ImageSourcePropType = require('../assets/cards/ghost_revelation.png');
const CARD_IMG_GHOST_TERROR: ImageSourcePropType = require('../assets/cards/ghost_terror.png');

// Necromancer Expansion artwork (red-border main-deck Sigil + black-deck Zombie cards)
const CARD_IMG_SIGIL: ImageSourcePropType = require('../assets/cards/sigil.jpg');
const CARD_IMG_DISINTEGRATION: ImageSourcePropType = require('../assets/cards/disintegration.jpg');
const CARD_IMG_HUNGER: ImageSourcePropType = require('../assets/cards/hunger.jpg');
const CARD_IMG_INFECT: ImageSourcePropType = require('../assets/cards/infect.jpg');
const CARD_IMG_PROTECT: ImageSourcePropType = require('../assets/cards/protect.jpg');
const CARD_IMG_REGENERATE: ImageSourcePropType = require('../assets/cards/regenerate.jpg');

// White-bordered Zombie Deck variants of shared cards
const CARD_IMG_ZMB_DODGE: ImageSourcePropType = require('../assets/cards/zmb_dodge.jpg');
const CARD_IMG_ZMB_SIGIL: ImageSourcePropType = require('../assets/cards/zmb_sigil.jpg');
const CARD_IMG_ZMB_TERROR: ImageSourcePropType = require('../assets/cards/zmb_terror.jpg');
const CARD_IMG_ZMB_WOUND: ImageSourcePropType = require('../assets/cards/zmb_wound.jpg');

// Krampus Expansion artwork (40-card green+red snowflake deck)
const CARD_IMG_KRM_STAKE: ImageSourcePropType = require('../assets/cards/krm_stake.jpg');
const CARD_IMG_KRM_TORCH: ImageSourcePropType = require('../assets/cards/krm_torch.jpg');
const CARD_IMG_CHRISTMAS_SPIRIT: ImageSourcePropType = require('../assets/cards/christmas_spirit.jpg');
const CARD_IMG_COAL: ImageSourcePropType = require('../assets/cards/coal.png');
const CARD_IMG_HOT_COAL: ImageSourcePropType = require('../assets/cards/hot_coal.png');
const CARD_IMG_COCO: ImageSourcePropType = require('../assets/cards/coco.png');
const CARD_IMG_CRACKER: ImageSourcePropType = require('../assets/cards/cracker.png');
const CARD_IMG_FRUIT_CAKE: ImageSourcePropType = require('../assets/cards/fruit_cake.jpg');
const CARD_IMG_GIFT: ImageSourcePropType = require('../assets/cards/gift.png');
const CARD_IMG_MISTLETOE: ImageSourcePropType = require('../assets/cards/mistletoe.jpg');
const CARD_IMG_NOG: ImageSourcePropType = require('../assets/cards/nog.jpg');
const CARD_IMG_NUT_CRACKER: ImageSourcePropType = require('../assets/cards/nut_cracker.jpg');
const CARD_IMG_POSSESSED_GIFT: ImageSourcePropType = require('../assets/cards/possessed_gift.jpg');
const CARD_IMG_PUD: ImageSourcePropType = require('../assets/cards/pud.jpg');
const CARD_IMG_RUTEN: ImageSourcePropType = require('../assets/cards/ruten.png');
const CARD_IMG_SILVER_BELLS: ImageSourcePropType = require('../assets/cards/silver_bells.jpg');
const CARD_IMG_SNOWBALL: ImageSourcePropType = require('../assets/cards/snowball.jpg');
const CARD_IMG_SPOILED_NOG: ImageSourcePropType = require('../assets/cards/spoiled_nog.png');

// Werewolf Expansion artwork (4 main-deck additions + 49-card royal-blue Werewolf deck)
const CARD_IMG_FULL_MOON: ImageSourcePropType = require('../assets/cards/full_moon.jpg');
const CARD_IMG_SILVER_BULLET: ImageSourcePropType = require('../assets/cards/silver_bullet.jpg');
const CARD_IMG_WOLF_BITE: ImageSourcePropType = require('../assets/cards/wolf_bite.jpg');
const CARD_IMG_WOLFSBANE: ImageSourcePropType = require('../assets/cards/wolfsbane.jpg');

const CARD_IMG_EYE_FOR_AN_EYE: ImageSourcePropType = require('../assets/cards/eye_for_an_eye.png');
const CARD_IMG_HEIGHTENED_SENSES: ImageSourcePropType = require('../assets/cards/heightened_senses.png');
const CARD_IMG_LOYALTY: ImageSourcePropType = require('../assets/cards/loyalty.png');
const CARD_IMG_MAUL: ImageSourcePropType = require('../assets/cards/maul.png');
const CARD_IMG_TOUGH_SKIN: ImageSourcePropType = require('../assets/cards/tough_skin.png');
const CARD_IMG_VAMPIRIC_SCENT: ImageSourcePropType = require('../assets/cards/vampiric_scent.png');
const CARD_IMG_WOLF_VENOM: ImageSourcePropType = require('../assets/cards/wolf_venom.png');

// Royal-blue Werewolf Deck variants of shared cards
const CARD_IMG_WOLF_CLAWS: ImageSourcePropType = require('../assets/cards/wolf_claws.png');
const CARD_IMG_WOLF_CURE: ImageSourcePropType = require('../assets/cards/wolf_cure.png');
const CARD_IMG_WOLF_DODGE: ImageSourcePropType = require('../assets/cards/wolf_dodge.png');
const CARD_IMG_WOLF_FULL_MOON: ImageSourcePropType = require('../assets/cards/wolf_full_moon.png');
const CARD_IMG_WOLF_HEAL: ImageSourcePropType = require('../assets/cards/wolf_heal.png');
const CARD_IMG_WOLF_KNOCKED_OUT: ImageSourcePropType = require('../assets/cards/wolf_knocked_out.png');
const CARD_IMG_WOLF_STAKE: ImageSourcePropType = require('../assets/cards/wolf_stake.png');
const CARD_IMG_WOLF_TORCH: ImageSourcePropType = require('../assets/cards/wolf_torch.png');
const CARD_IMG_WOLF_WOLF_BITE: ImageSourcePropType = require('../assets/cards/wolf_wolf_bite.png');
const CARD_IMG_WOLF_WOUND: ImageSourcePropType = require('../assets/cards/wolf_wound.png');

export const WEREWOLF_VARIANT_IMAGES: Partial<Record<BiteCardId, ImageSourcePropType>> = {
  claws: CARD_IMG_WOLF_CLAWS,
  cure: CARD_IMG_WOLF_CURE,
  dodge: CARD_IMG_WOLF_DODGE,
  full_moon: CARD_IMG_WOLF_FULL_MOON,
  heal: CARD_IMG_WOLF_HEAL,
  knocked_out: CARD_IMG_WOLF_KNOCKED_OUT,
  stake: CARD_IMG_WOLF_STAKE,
  torch: CARD_IMG_WOLF_TORCH,
  wolf_bite: CARD_IMG_WOLF_WOLF_BITE,
  wound: CARD_IMG_WOLF_WOUND,
};

export const KRAMPUS_VARIANT_IMAGES: Partial<Record<BiteCardId, ImageSourcePropType>> = {
  stake: CARD_IMG_KRM_STAKE,
  torch: CARD_IMG_KRM_TORCH,
};

export const ZOMBIE_VARIANT_IMAGES: Partial<Record<BiteCardId, ImageSourcePropType>> = {
  dodge: CARD_IMG_ZMB_DODGE,
  sigil: CARD_IMG_ZMB_SIGIL,
  terror: CARD_IMG_ZMB_TERROR,
  wound: CARD_IMG_ZMB_WOUND,
};

export const REVENANT_VARIANT_IMAGES: Partial<Record<BiteCardId, ImageSourcePropType>> = {
  cure: CARD_IMG_REV_CURE,
  heal: CARD_IMG_REV_HEAL,
  stake: CARD_IMG_REV_STAKE,
  wound: CARD_IMG_REV_WOUND,
};

export const GHOST_VARIANT_IMAGES: Partial<Record<BiteCardId, ImageSourcePropType>> = {
  cure: CARD_IMG_GHOST_CURE,
  curse: CARD_IMG_GHOST_CURSE,
  dodge: CARD_IMG_GHOST_DODGE,
  hallucination: CARD_IMG_GHOST_HALLUCINATION,
  haunted: CARD_IMG_GHOST_HAUNTED,
  heal: CARD_IMG_GHOST_HEAL,
  peace: CARD_IMG_GHOST_PEACE,
  possession: CARD_IMG_GHOST_POSSESSION,
  rage: CARD_IMG_GHOST_RAGE,
  revelation: CARD_IMG_GHOST_REVELATION,
  terror: CARD_IMG_GHOST_TERROR,
};

export function getCardImage(
  cardId: BiteCardId,
  options?: {
    isRevenantDeck?: boolean;
    isGhostDeck?: boolean;
    isZombieDeck?: boolean;
    isKrampusDeck?: boolean;
    isWerewolfDeck?: boolean;
    cardUid?: string;
  }
): ImageSourcePropType | undefined {
  const useKrampus =
    Boolean(options?.isKrampusDeck) ||
    Boolean(options?.cardUid && options.cardUid.startsWith('krm_'));
  if (useKrampus && KRAMPUS_VARIANT_IMAGES[cardId]) {
    return KRAMPUS_VARIANT_IMAGES[cardId];
  }
  const useZombie =
    Boolean(options?.isZombieDeck) ||
    Boolean(options?.cardUid && options.cardUid.startsWith('zmb_'));
  if (useZombie && ZOMBIE_VARIANT_IMAGES[cardId]) {
    return ZOMBIE_VARIANT_IMAGES[cardId];
  }
  const useGhost =
    Boolean(options?.isGhostDeck) ||
    Boolean(options?.cardUid && options.cardUid.startsWith('ghost_'));
  if (useGhost && GHOST_VARIANT_IMAGES[cardId]) {
    return GHOST_VARIANT_IMAGES[cardId];
  }
  const useWolf =
    Boolean(options?.isWerewolfDeck) ||
    Boolean(options?.cardUid && options.cardUid.startsWith('wolf_'));
  if (useWolf && WEREWOLF_VARIANT_IMAGES[cardId]) {
    return WEREWOLF_VARIANT_IMAGES[cardId];
  }
  const useRev =
    Boolean(options?.isRevenantDeck) ||
    Boolean(options?.cardUid && options.cardUid.startsWith('rev_'));
  if (useRev && REVENANT_VARIANT_IMAGES[cardId]) {
    return REVENANT_VARIANT_IMAGES[cardId];
  }
  return CARD_DEFS[cardId]?.fullCardImage;
}

const ROLE_IMG_HUMAN: ImageSourcePropType = require('../assets/cards/role_human.jpg');
const ROLE_IMG_HUNTER: ImageSourcePropType = require('../assets/cards/role_hunter.jpg');
const ROLE_IMG_VAMPIRE: ImageSourcePropType = require('../assets/cards/role_vampire.jpg');
const ROLE_IMG_REVENANT: ImageSourcePropType = require('../assets/cards/role_revenant.jpg');
const ROLE_IMG_NECROMANCER: ImageSourcePropType = require('../assets/cards/role_necromancer.jpg');
const ROLE_IMG_KRAMPUS: ImageSourcePropType = require('../assets/cards/role_krampus.png');
const ROLE_IMG_WEREWOLF: ImageSourcePropType = require('../assets/cards/role_werewolf.jpg');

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
  // ---- REVENANT EXPANSION CARDS ----
  blood_lust: {
    id: 'blood_lust',
    name: 'Blood Lust',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'GIVE 1 WND',
    glyph: '🩸',
    summary: 'Give 1 of your own Wound tokens to another player.',
    detail: 'If you receive this card, you MUST choose another living player to give 1 of your Wound tokens to.',
    allowSelf: false,
    fullCardImage: CARD_IMG_BLOOD_LUST,
  },
  claws: {
    id: 'claws',
    name: 'Claws',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#3FA865',
    badge: '+2 WOUNDS',
    glyph: '🐾',
    summary: 'Target takes 2 Wound tokens.',
    detail: 'If you receive this card, take 2 Wound tokens.',
    allowSelf: false,
    fullCardImage: CARD_IMG_CLAWS,
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'BLOCK DAY',
    glyph: '🌑',
    summary: 'Discard to prevent Daylight from taking effect.',
    detail: 'Keep face-down. Discard when Daylight is played to prevent all Daylight effects (and prevent wounding the Revenant).',
    allowSelf: true,
    fullCardImage: CARD_IMG_ECLIPSE,
  },
  hallucination: {
    id: 'hallucination',
    name: 'Hallucination',
    count: 3,
    timing: 'Keep Down',
    orderLabel: 'After Select',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'SWAP HANDS',
    glyph: '🌀',
    summary: 'Swap any 2 living players’ chosen hands.',
    detail: 'Discard from in front of you after Selection Phase and choose 2 living players to trade hands this round.',
    allowSelf: true,
    fullCardImage: CARD_IMG_HALLUCINATION,
  },
  haunted: {
    id: 'haunted',
    name: 'Haunted',
    count: 2,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#3FA865',
    badge: 'NO DEFENSE',
    glyph: '👻',
    summary: 'Cannot use defense cards until Cross or Bible.',
    detail: 'Keep face-up. Blocks all defense cards. Remove by discarding a Cross or Bible from in front of you.',
    allowSelf: false,
    fullCardImage: CARD_IMG_HAUNTED,
  },
  horror: {
    id: 'horror',
    name: 'Horror',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'After Select',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'DUMP HAND',
    glyph: '😱',
    summary: 'Force any player to discard their entire hand.',
    detail: 'Discard from in front of you after Selection Phase to make any living player discard all chosen cards this round.',
    allowSelf: true,
    fullCardImage: CARD_IMG_HORROR,
  },
  poison: {
    id: 'poison',
    name: 'Poison',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Status',
    accent: '#3FA865',
    badge: 'NO HEALING',
    glyph: '🧪',
    summary: 'Healing has no effect on you this round.',
    detail: 'Heal and Peace have no effect on the receiver in the current round.',
    allowSelf: false,
    fullCardImage: CARD_IMG_POISON,
  },
  possession: {
    id: 'possession',
    name: 'Possession',
    count: 3,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#3FA865',
    badge: 'CONTROL NEXT',
    glyph: '🕳️',
    summary: 'Sender plays your cards for you next round.',
    detail: 'Keep face-up. The player who gave it to you assigns your targets next round, then it is discarded.',
    allowSelf: false,
    fullCardImage: CARD_IMG_POSSESSION,
  },
  rage: {
    id: 'rage',
    name: 'Rage',
    count: 3,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#3FA865',
    badge: 'WOUND 2',
    glyph: '😡',
    summary: 'Choose 2 players to Wound (1 each).',
    detail: 'Resolves with Revolvers. Receiver must pick 2 living players to Wound (may include yourself once).',
    allowSelf: true,
    fullCardImage: CARD_IMG_RAGE,
  },
  reburial: {
    id: 'reburial',
    name: 'Reburial',
    count: 1,
    timing: 'Keep Up',
    orderLabel: 'When Drawn',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'WHEN DRAWN',
    glyph: '⚰️',
    summary: 'Shuffles Remains back into main deck; redraw 1.',
    detail: 'When drawn by the Revenant, immediately shuffles the Remains back into the main deck, discards Reburial, and draws a replacement.',
    allowSelf: false,
    fullCardImage: CARD_IMG_REBURIAL,
  },
  revelation: {
    id: 'revelation',
    name: 'Revelation',
    count: 3,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#3FA865',
    badge: 'EXPOSED',
    glyph: '👁️',
    summary: 'Reveals every card you played and its target.',
    detail: 'Forces the receiver to publicly announce all cards they played and who they targeted this round.',
    allowSelf: false,
    fullCardImage: CARD_IMG_REVELATION,
  },
  vengeance: {
    id: 'vengeance',
    name: 'Vengeance',
    count: 2,
    timing: 'Keep Up',
    orderLabel: '2nd',
    category: 'Status',
    accent: '#3FA865',
    badge: 'TARGET REMAINS',
    glyph: '🔪',
    summary: 'Must wound the Remains holder if possible.',
    detail: 'Keep face-up. You must try to wound the player holding the Remains card each round if possible. Remove with Cross or Bible.',
    allowSelf: false,
    fullCardImage: CARD_IMG_VENGEANCE,
  },
  remains: {
    id: 'remains',
    name: 'Remains',
    count: 1,
    timing: 'Keep Up',
    orderLabel: 'When Drawn',
    category: 'Status',
    accent: '#6DE29A',
    badge: 'REVENANT GOAL',
    glyph: '⚱️',
    summary: 'If you die, Revenant wins. Daylight wounds Revenant.',
    detail: 'Immediately placed face-up when drawn from the main deck. Only this player can wound the risen Revenant (by successfully playing Daylight).',
    allowSelf: false,
    fullCardImage: CARD_IMG_REMAINS,
  },
  // ---- GHOST EXPANSION CARDS ----
  blood_ritual: {
    id: 'blood_ritual',
    name: 'Blood Ritual',
    count: 3,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#D8DDE6',
    badge: '3 = REVIVE',
    glyph: '🕯️',
    summary: 'At 3, discard all 3, take 2 non-lethal wounds & revive a Ghost.',
    detail: 'Keep face-up. When you have 3 Blood Rituals (and a Ghost exists), discard all 3, take 2 wounds (cannot kill you), and revive a random Ghost as their original role with no wounds, bites, or cards.',
    allowSelf: false,
    fullCardImage: CARD_IMG_BLOOD_RITUAL,
  },
  fright: {
    id: 'fright',
    name: 'Fright',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'DROP FACE-UP',
    glyph: '👻',
    summary: 'Discard 1 face-up card (not Cursed or Remains).',
    detail: 'Receiver MUST discard 1 face-up card from in front of them (cannot discard Cursed or any card that cannot be discarded such as Remains).',
    allowSelf: false,
    fullCardImage: CARD_IMG_FRIGHT,
  },
  knocked_out: {
    id: 'knocked_out',
    name: 'Knocked Out',
    count: 2,
    timing: 'Keep Up',
    orderLabel: 'Status',
    category: 'Status',
    accent: '#D8DDE6',
    badge: 'SKIP NEXT RD',
    glyph: '💤',
    summary: 'Skip next round completely. Nullifies same-round Possession.',
    detail: 'Keep face-up. You do not draw, pass, play, or react next round (cards can still be played on you). Nullifies Possession if received the same round. Discarded after that round.',
    allowSelf: false,
    fullCardImage: CARD_IMG_KNOCKED_OUT,
  },
  madness: {
    id: 'madness',
    name: 'Madness',
    count: 2,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#D8DDE6',
    badge: '2 = +1 WND',
    glyph: '🌀',
    summary: 'At 2, discard both and take 1 non-lethal wound.',
    detail: 'Keep face-up. If you ever have 2 Madness cards, discard both and take 1 wound (cannot kill you). Resolves before normal wounds, stakes, and bites.',
    allowSelf: false,
    fullCardImage: CARD_IMG_MADNESS,
  },
  seeing_things: {
    id: 'seeing_things',
    name: 'Seeing Things',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st (First)',
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'SWAP INCOMING',
    glyph: '👁️',
    summary: 'Swap all cards received this round with another living player.',
    detail: 'Resolves BEFORE anything else. Receiver picks another living player and swaps all other cards they each received this round.',
    allowSelf: false,
    fullCardImage: CARD_IMG_SEEING_THINGS,
  },
  truth: {
    id: 'truth',
    name: 'Truth',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#D8DDE6',
    badge: 'FLIP ROLE',
    glyph: '⚖️',
    summary: 'Target MUST flip their Role card face-up.',
    detail: 'If you receive this card, you must immediately reveal your Role card and keep it face-up for the rest of the game.',
    allowSelf: false,
    fullCardImage: CARD_IMG_TRUTH,
  },
  // Necromancer Expansion cards
  sigil: {
    id: 'sigil',
    name: 'Sigil',
    count: 6,
    timing: 'Keep Up',
    orderLabel: 'Status',
    category: 'Status',
    accent: '#C42336',
    badge: 'RISE ZOMBIE',
    glyph: '🔯',
    summary: 'If you die holding this, become a Zombie.',
    detail: 'Keep face-up. If you die while bearing this card (and the Necromancer is alive), you become a Zombie and play from the black Zombie deck. Can be removed with Holy Water.',
    allowSelf: false,
    fullCardImage: CARD_IMG_SIGIL,
  },
  disintegration: {
    id: 'disintegration',
    name: 'Disintegration',
    count: 1,
    timing: 'Instant',
    orderLabel: '3rd (Face Up)',
    category: 'Attack',
    accent: '#68B852',
    badge: 'FACE UP • 3 WND',
    glyph: '💥',
    summary: 'Played face-up! Take 3 preventable wounds; sender Zombie dies.',
    detail: 'Must be played face up. Receiver takes 3 wound tokens (preventable individually like normal wounds). The Zombie who played this card dies.',
    allowSelf: false,
    fullCardImage: CARD_IMG_DISINTEGRATION,
  },
  hunger: {
    id: 'hunger',
    name: 'Hunger',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#8D8D8D',
    badge: '3RD • +2 WND',
    glyph: '🧟',
    summary: 'Target takes 2 Wound tokens.',
    detail: 'Resolves at the same time as healing and defensive cards, before Stakes.',
    allowSelf: false,
    fullCardImage: CARD_IMG_HUNGER,
  },
  infect: {
    id: 'infect',
    name: 'Infect',
    count: 12,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#8CB84A',
    badge: '1 WND • 3=ZMB',
    glyph: '🦠',
    summary: '1 preventable Wound; if not prevented, keep face-up. At 3, become Zombie.',
    detail: 'Resolves like a regular Wound. If not prevented, keep it face-up. If you ever have 3 or more in front of you, discard them, die, and become a Zombie on the Necromancer team.',
    allowSelf: false,
    fullCardImage: CARD_IMG_INFECT,
  },
  protect: {
    id: 'protect',
    name: 'Protect',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Defense',
    accent: '#9C8CC4',
    badge: '3RD • GUARD',
    glyph: '🛡️',
    summary: 'Take 1 incoming wound for another player.',
    detail: 'If you receive this card, you MUST choose another player and take one of their incoming wounds for the current round.',
    allowSelf: true,
    fullCardImage: CARD_IMG_PROTECT,
  },
  regenerate: {
    id: 'regenerate',
    name: 'Regenerate',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Healing',
    accent: '#59B07C',
    badge: '3RD • HEAL 2',
    glyph: '💚',
    summary: 'Remove/prevent 2 Wound or Bite tokens.',
    detail: 'Resolves with normal Heal cards. Blocked if Cursed or Poisoned.',
    allowSelf: true,
    fullCardImage: CARD_IMG_REGENERATE,
  },
  // Krampus Expansion cards
  christmas_spirit: {
    id: 'christmas_spirit',
    name: 'Christmas Spirit',
    count: 1,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#8CD1E8',
    badge: '2W OR REVEAL',
    glyph: '👻',
    summary: 'Take 2 wounds OR reveal your NoN card permanently.',
    detail: 'Take 2 wounds OR permanently reveal your Naughty or Nice (NoN) card (cannot be moved once revealed).',
    allowSelf: false,
    fullCardImage: CARD_IMG_CHRISTMAS_SPIRIT,
  },
  coal: {
    id: 'coal',
    name: 'Coal',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#A8B0BA',
    badge: 'NON • 1 WND',
    glyph: '🪨',
    summary: 'Reveal NoN: Naughty +1 wound; Nice wounds Krampus & shuffles NoN.',
    detail: 'Reveal your NoN card permanently. If Naughty, take 1 wound. If Nice, Krampus takes 1 wound and all face-down NoN cards randomly trade.',
    allowSelf: false,
    fullCardImage: CARD_IMG_COAL,
  },
  hot_coal: {
    id: 'hot_coal',
    name: 'Hot Coal',
    count: 1,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#FF6B42',
    badge: 'NON • 2 WND',
    glyph: '🔥',
    summary: 'Reveal NoN: Naughty +2 wounds; Nice wounds Krampus ×2 & shuffles NoN.',
    detail: 'Reveal your NoN card permanently. If Naughty, take 2 wounds. If Nice, Krampus takes 2 wounds and all face-down NoN cards randomly trade.',
    allowSelf: false,
    fullCardImage: CARD_IMG_HOT_COAL,
  },
  coco: {
    id: 'coco',
    name: 'Coco',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Healing',
    accent: '#D1A06B',
    badge: 'ALL HEAL 1',
    glyph: '☕',
    summary: 'All players remove 1 Spoiled Nog, Wound, or Bite.',
    detail: 'Every living player removes 1 Spoiled Nog (bypasses its heal block), Wound, or Bite.',
    allowSelf: true,
    fullCardImage: CARD_IMG_COCO,
  },
  cracker: {
    id: 'cracker',
    name: 'Cracker',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#E04D4D',
    badge: '1W + DRAW/PLAY',
    glyph: '🧨',
    summary: '1 wound + target draws & plays 1 main-deck card immediately.',
    detail: 'Target takes 1 preventable wound AND immediately draws 1 main-deck card and plays it on a living player.',
    allowSelf: false,
    fullCardImage: CARD_IMG_CRACKER,
  },
  fruit_cake: {
    id: 'fruit_cake',
    name: 'Fruit Cake',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'Anytime',
    category: 'Healing',
    accent: '#C96D51',
    badge: 'KEEP DOWN • HEAL',
    glyph: '🍰',
    summary: 'Discard anytime to remove 1 Wound or Bite.',
    detail: 'Keep face-down. Discard from your vault to remove 1 Wound or Bite token (blocked if Cursed, Poisoned, or Spoiled Nog).',
    allowSelf: true,
    fullCardImage: CARD_IMG_FRUIT_CAKE,
  },
  gift: {
    id: 'gift',
    name: 'Gift',
    count: 3,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Misc',
    accent: '#D4AF37',
    badge: 'NON • GIFT',
    glyph: '🎁',
    summary: 'Reveal NoN: Nice heals/wounds; Naughty wounds Krampus & shuffles NoN.',
    detail: 'Reveal your NoN card permanently. If Nice, heal 1 wound OR wound another player. If Naughty, Krampus takes 1 wound and face-down NoN cards shuffle.',
    allowSelf: true,
    fullCardImage: CARD_IMG_GIFT,
  },
  mistletoe: {
    id: 'mistletoe',
    name: 'Mistletoe',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#54A86B',
    badge: 'ADJACENT • 1W',
    glyph: '🌿',
    summary: 'Pick an adjacent player — both take 1 wound.',
    detail: 'Choose either your left or right living neighbor; you each take 1 wound.',
    allowSelf: false,
    fullCardImage: CARD_IMG_MISTLETOE,
  },
  nog: {
    id: 'nog',
    name: 'Nog',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Healing',
    accent: '#E8D5B0',
    badge: 'HEAL / CLEANSE',
    glyph: '🥛',
    summary: 'Remove 1 Spoiled Nog, Wound, or Bite.',
    detail: 'Removes 1 Spoiled Nog (bypasses its heal block), Wound, or Bite.',
    allowSelf: true,
    fullCardImage: CARD_IMG_NOG,
  },
  nut_cracker: {
    id: 'nut_cracker',
    name: 'Nut Cracker',
    count: 1,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#C43838',
    badge: '3RD • +2 WND',
    glyph: '💂',
    summary: 'Target takes 2 Wound tokens.',
    detail: 'Resolves with regular Wounds before Stakes.',
    allowSelf: false,
    fullCardImage: CARD_IMG_NUT_CRACKER,
  },
  possessed_gift: {
    id: 'possessed_gift',
    name: 'Possessed Gift',
    count: 4,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#9E3245',
    badge: '2 = 1W + PEEK',
    glyph: '💀',
    summary: 'At 2, discard both, +1 wound, show Krampus your NoN.',
    detail: 'Keep face-up. At 2 Possessed Gifts, discard both, take 1 wound, and reveal your NoN card privately to Krampus.',
    allowSelf: false,
    fullCardImage: CARD_IMG_POSSESSED_GIFT,
  },
  pud: {
    id: 'pud',
    name: 'Pud',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Misc',
    accent: '#C47B5A',
    badge: 'GIVE WND / REVEAL',
    glyph: '🍮',
    summary: 'Give 1 wound to another player OR reveal your Role card.',
    detail: 'Give 1 of your own wounds to another living player (non-lethal) OR reveal your Role card face-up.',
    allowSelf: false,
    fullCardImage: CARD_IMG_PUD,
  },
  ruten: {
    id: 'ruten',
    name: 'Ruten',
    count: 3,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#9E7B52',
    badge: '1W + TRADE NON',
    glyph: '🪵',
    summary: '1 wound + trade face-down NoN card with another player.',
    detail: 'Take 1 preventable wound. Even if prevented, trade NoN cards with another player (revealed NoN cards cannot be moved).',
    allowSelf: false,
    fullCardImage: CARD_IMG_RUTEN,
  },
  silver_bells: {
    id: 'silver_bells',
    name: 'Silver Bells',
    count: 3,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#C9D6E3',
    badge: '3RD • +1 WND',
    glyph: '🔔',
    summary: 'Target takes 1 Wound.',
    detail: 'Deals 1 wound token. (Werewolf transformation/lethal clause applies only if Werewolf expansion is active.)',
    allowSelf: false,
    fullCardImage: CARD_IMG_SILVER_BELLS,
  },
  snowball: {
    id: 'snowball',
    name: 'Snowball',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#A8D8EA',
    badge: '1ST • PEEK NON',
    glyph: '❄️',
    summary: 'Choose 1 player to reveal their NoN card to Krampus.',
    detail: 'Receiver chooses 1 living player to reveal their Naughty or Nice card privately to Krampus.',
    allowSelf: true,
    fullCardImage: CARD_IMG_SNOWBALL,
  },
  spoiled_nog: {
    id: 'spoiled_nog',
    name: 'Spoiled Nog',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#68B04F',
    badge: '1W • NO HEAL',
    glyph: '🤢',
    summary: '1 preventable wound; if unprevented, blocks healing until Coco/Nog.',
    detail: 'Deals 1 preventable wound. If not prevented, keep face-up: cannot be healed until Coco or Nog removes it.',
    allowSelf: false,
    fullCardImage: CARD_IMG_SPOILED_NOG,
  },
  // ---- WEREWOLF EXPANSION CARDS ----
  full_moon: {
    id: 'full_moon',
    name: 'Full Moon',
    count: 4,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Status',
    accent: '#4C8CE6',
    badge: '1ST • TRANSFORM',
    glyph: '🌕',
    summary: 'Transforms Alpha Werewolf or Wolf Bite holder.',
    detail: 'Reveal your Werewolf role or Wolf Bite card. You are transformed and play from the royal-blue Wolf deck. Same-round Turned + Full Moon creates a Hybrid!',
    allowSelf: true,
    fullCardImage: CARD_IMG_FULL_MOON,
  },
  silver_bullet: {
    id: 'silver_bullet',
    name: 'Silver Bullet',
    count: 6,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Attack',
    accent: '#C4D4EB',
    badge: 'KILL WOLF 3+',
    glyph: '🔫',
    summary: 'Discard when firing a Revolver to kill a Werewolf at 3+ wounds.',
    detail: 'Keep face-down. When resolving a Revolver, discard this to slay a Werewolf at 3+ wounds (4+ Hunter) or a Hybrid at 5+ wounds (6+ Hunter).',
    allowSelf: true,
    fullCardImage: CARD_IMG_SILVER_BULLET,
  },
  wolf_bite: {
    id: 'wolf_bite',
    name: 'Wolf Bite',
    count: 5,
    timing: 'Keep Down',
    orderLabel: 'Status',
    category: 'Status',
    accent: '#4C8CE6',
    badge: 'KEEP DOWN • BITE',
    glyph: '🐺',
    summary: 'If Full Moon hits you, transform into a Werewolf.',
    detail: 'Keep face-down. If a Full Moon is played on you, reveal this card and join the Werewolf pack. Can be removed with a Cure card or blocked by Wolfsbane.',
    allowSelf: false,
    fullCardImage: CARD_IMG_WOLF_BITE,
  },
  wolfsbane: {
    id: 'wolfsbane',
    name: 'Wolfsbane',
    count: 5,
    timing: 'Keep Down',
    orderLabel: 'Anytime',
    category: 'Defense',
    accent: '#A98CD9',
    badge: 'BLOCK BITE/VENOM',
    glyph: '🪻',
    summary: 'Block Wolf Bite OR remove Wolf Venom from yourself.',
    detail: 'Keep face-down. Discard to prevent an incoming Wolf Bite (even the same round), or discard anytime to remove a Wolf Venom card.',
    allowSelf: true,
    fullCardImage: CARD_IMG_WOLFSBANE,
  },
  eye_for_an_eye: {
    id: 'eye_for_an_eye',
    name: 'Eye for an Eye',
    count: 2,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#4C8CE6',
    badge: '3RD • RETALIATE',
    glyph: '⚖️',
    summary: 'If you take any wound this round, choose another player to wound.',
    detail: 'If a wound is played on you by any means this round, choose another living player to take 1 wound.',
    allowSelf: true,
    fullCardImage: CARD_IMG_EYE_FOR_AN_EYE,
  },
  heightened_senses: {
    id: 'heightened_senses',
    name: 'Heightened Senses',
    count: 3,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#4C8CE6',
    badge: '1ST • REVEAL 1',
    glyph: '👂',
    summary: 'Flip 1 of your face-down cards (or your Role card) face-up.',
    detail: 'Target must flip 1 of their face-down cards face-up (may choose their Role card).',
    allowSelf: false,
    fullCardImage: CARD_IMG_HEIGHTENED_SENSES,
  },
  loyalty: {
    id: 'loyalty',
    name: 'Loyalty',
    count: 3,
    timing: 'Keep Down',
    orderLabel: '3rd',
    category: 'Defense',
    accent: '#4C8CE6',
    badge: 'TAKE WOUND',
    glyph: '🤝',
    summary: 'Discard to take 1 wound that would have hit another player.',
    detail: 'Keep face-down. Discard from in front of you to take an incoming wound played on another living player.',
    allowSelf: true,
    fullCardImage: CARD_IMG_LOYALTY,
  },
  maul: {
    id: 'maul',
    name: 'Maul',
    count: 1,
    timing: 'Instant',
    orderLabel: '3rd',
    category: 'Attack',
    accent: '#4C8CE6',
    badge: '3RD • +3 WND',
    glyph: '🩸',
    summary: 'Target takes 3 Wound tokens.',
    detail: 'A savage Werewolf attack dealing 3 preventable Wound tokens.',
    allowSelf: false,
    fullCardImage: CARD_IMG_MAUL,
  },
  tough_skin: {
    id: 'tough_skin',
    name: 'Tough Skin',
    count: 2,
    timing: 'Keep Down',
    orderLabel: 'Reaction',
    category: 'Defense',
    accent: '#4C8CE6',
    badge: 'BLOCK 1 WND',
    glyph: '🛡️',
    summary: 'Discard to prevent 1 Wound on you.',
    detail: 'Keep face-down. Discard to prevent a Wound played on you (even the same round).',
    allowSelf: true,
    fullCardImage: CARD_IMG_TOUGH_SKIN,
  },
  vampiric_scent: {
    id: 'vampiric_scent',
    name: 'Vampiric Scent',
    count: 2,
    timing: 'Instant',
    orderLabel: '1st',
    category: 'Misc',
    accent: '#4C8CE6',
    badge: '1ST • SHOW WOLVES',
    glyph: '👃',
    summary: 'Show your Role card privately to every Werewolf.',
    detail: 'Target reveals their Role card privately to each Werewolf (Alphas & transformed wolves).',
    allowSelf: false,
    fullCardImage: CARD_IMG_VAMPIRIC_SCENT,
  },
  wolf_venom: {
    id: 'wolf_venom',
    name: 'Wolf Venom',
    count: 2,
    timing: 'Keep Up',
    orderLabel: '1st',
    category: 'Status',
    accent: '#4C8CE6',
    badge: 'NO HEAL/DEF',
    glyph: '🧪',
    summary: 'You may not heal or play defensive cards until Wolfsbane removes it.',
    detail: 'Keep in front of you. You may not heal or play defensive cards. Can be removed with Wolfsbane.',
    allowSelf: false,
    fullCardImage: CARD_IMG_WOLF_VENOM,
  },
};

export const ALL_CARD_IDS: BiteCardId[] = [
  'bait', 'bible', 'bite', 'cross', 'crossbow', 'cure', 'curse',
  'daylight', 'dodge', 'feed', 'garlic', 'hallowed_ground', 'heal',
  'holy_water', 'mind_control', 'mist_form', 'mob', 'padding', 'peace',
  'revolver', 'stake', 'suspicion', 'terror', 'torch', 'turned',
  'vervain', 'wound',
];

export const REVENANT_CARD_IDS: BiteCardId[] = [
  'blood_lust',
  'claws',
  'cure',
  'eclipse',
  'hallucination',
  'haunted',
  'heal',
  'horror',
  'poison',
  'possession',
  'rage',
  'reburial',
  'revelation',
  'stake',
  'vengeance',
  'wound',
  'remains',
];

export const GHOST_CARD_COUNTS: Partial<Record<BiteCardId, number>> = {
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

export const GHOST_CARD_IDS: BiteCardId[] = [
  'blood_ritual',
  'cure',
  'curse',
  'dodge',
  'fright',
  'hallucination',
  'haunted',
  'heal',
  'knocked_out',
  'madness',
  'peace',
  'possession',
  'rage',
  'revelation',
  'seeing_things',
  'terror',
  'truth',
];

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

export const ZOMBIE_CARD_COUNTS: Partial<Record<BiteCardId, number>> = {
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

export const ZOMBIE_CARD_IDS: BiteCardId[] = [
  'disintegration',
  'dodge',
  'hunger',
  'infect',
  'protect',
  'regenerate',
  'sigil',
  'terror',
  'wound',
];

export const KRAMPUS_CARD_COUNTS: Partial<Record<BiteCardId, number>> = {
  stake: 3,
  christmas_spirit: 1,
  coal: 2,
  coco: 2,
  cracker: 2,
  fruit_cake: 2,
  gift: 3,
  hot_coal: 1,
  mistletoe: 2,
  nog: 2,
  nut_cracker: 1,
  possessed_gift: 4,
  pud: 2,
  ruten: 3,
  silver_bells: 3,
  snowball: 2,
  spoiled_nog: 2,
  torch: 3,
};

export const KRAMPUS_CARD_IDS: BiteCardId[] = [
  'stake',
  'christmas_spirit',
  'coal',
  'coco',
  'cracker',
  'fruit_cake',
  'gift',
  'hot_coal',
  'mistletoe',
  'nog',
  'nut_cracker',
  'possessed_gift',
  'pud',
  'ruten',
  'silver_bells',
  'snowball',
  'spoiled_nog',
  'torch',
];

export const WEREWOLF_MAIN_IDS: BiteCardId[] = [
  'full_moon',
  'silver_bullet',
  'wolf_bite',
  'wolfsbane',
];

export const WEREWOLF_CARD_COUNTS: Partial<Record<BiteCardId, number>> = {
  claws: 3,
  cure: 1,
  dodge: 3,
  eye_for_an_eye: 2,
  full_moon: 2,
  torch: 3,
  heal: 4,
  heightened_senses: 3,
  knocked_out: 2,
  loyalty: 3,
  maul: 1,
  stake: 5,
  tough_skin: 2,
  vampiric_scent: 2,
  wolf_venom: 2,
  wolf_bite: 4,
  wound: 7,
};

export const WEREWOLF_CARD_IDS: BiteCardId[] = [
  'claws',
  'cure',
  'dodge',
  'eye_for_an_eye',
  'full_moon',
  'heal',
  'heightened_senses',
  'knocked_out',
  'loyalty',
  'maul',
  'stake',
  'torch',
  'tough_skin',
  'vampiric_scent',
  'wolf_bite',
  'wolf_venom',
  'wound',
];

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
  revenant: {
    id: 'revenant',
    name: 'Revenant',
    emoji: '🪦',
    accent: '#3FA865',
    bg: 'rgba(26, 68, 42, 0.42)',
    tagline: 'Restless Dead (Expansion)',
    goal: 'Die once (3 wounds) to rise with your own deck, then kill the player holding your Remains.',
    image: ROLE_IMG_REVENANT,
  },
  necromancer: {
    id: 'necromancer',
    name: 'Necromancer',
    emoji: '💀',
    accent: '#D98E2B',
    bg: 'rgba(58, 38, 12, 0.45)',
    tagline: 'Master of the Dead (Expansion)',
    goal: 'Kill or turn all other players into Zombies (5 wounds to kill; when you die, all Zombies die).',
    image: ROLE_IMG_NECROMANCER,
  },
  krampus: {
    id: 'krampus',
    name: 'Krampus',
    emoji: '🎅',
    accent: '#CC2936',
    bg: 'rgba(10, 56, 30, 0.55)',
    tagline: 'Punisher of the Naughty (Expansion)',
    goal: 'Kill all Naughty players! Nice players win with you. Killed only by Holy Water at 5+ wounds.',
    image: ROLE_IMG_KRAMPUS,
  },
  werewolf: {
    id: 'werewolf',
    name: 'Werewolf',
    emoji: '🐺',
    accent: '#4C8CE6',
    bg: 'rgba(14, 59, 143, 0.48)',
    tagline: 'Alpha of the Pack (Expansion)',
    goal: 'Transform under a Full Moon, bite allies into the pack, and slay all non-wolves. Killed by Revolver + Silver Bullet at 3+ wounds.',
    image: ROLE_IMG_WEREWOLF,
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
