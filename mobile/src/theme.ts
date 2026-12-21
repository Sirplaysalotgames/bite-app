export const COLORS = {
  // Rich Victorian gothic palette
  void: '#0A0408',
  bg: '#11070E',
  bgElevated: '#1C0D16',
  velvet: '#28101C',
  velvetLight: '#3A1526',
  crimson: '#8B1228',
  crimsonBright: '#B81D38',
  crimsonGlow: 'rgba(184, 29, 56, 0.45)',
  waxSeal: '#9E1426',
  gold: '#D4AF37',
  goldBright: '#F0CF6B',
  goldMuted: '#9B7D3B',
  goldDim: 'rgba(212, 175, 55, 0.28)',
  goldHairline: 'rgba(212, 175, 55, 0.42)',
  parchment: '#F3E7CE',
  parchmentSoft: '#D9C8A9',
  parchmentDim: '#A69478',
  silver: '#C8CEDB',
  plum: '#4C2E5C',
  emeraldFog: '#6F8B78',
  danger: '#D14B59',
  overlay: 'rgba(7, 3, 6, 0.86)',
};

export const FONTS = {
  display: 'Cinzel_700Bold',
  displaySemi: 'Cinzel_600SemiBold',
  displayRegular: 'Cinzel_400Regular',
  body: 'CormorantGaramond_500Medium',
  bodyBold: 'CormorantGaramond_700Bold',
  bodyItalic: 'CormorantGaramond_500Medium_Italic',
};

export const CREST_OPTIONS = ['🦇', '🍷', '🌹', '🕯️', '🗝️', '🗡️', '🌙', '⚰️', '👑', '🩸'];

export const SHADOWS = {
  goldGlow: {
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  crimsonGlow: {
    shadowColor: '#B81D38',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 10,
  },
  cardDrop: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.65,
    shadowRadius: 12,
    elevation: 10,
  },
};

export function toRoman(n: number): string {
  if (n === 1) return 'I';
  if (n === 2) return 'II';
  if (n === 3) return 'III';
  return String(n);
}
