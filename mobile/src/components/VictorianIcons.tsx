import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  G,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { CARD_DEFS } from '../cards';
import { COLORS } from '../theme';
import { BiteCardId } from '../types';

export const BITE_TOKEN_IMAGE = require('../../assets/images/token_bite.png');
export const WOUND_TOKEN_IMAGE = require('../../assets/images/token_wound.png');

export function BiteTokenIcon({ size = 18 }: { size?: number }) {
  return (
    <Image
      source={BITE_TOKEN_IMAGE}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

export function WoundTokenIcon({ size = 18 }: { size?: number }) {
  return (
    <Image
      source={WOUND_TOKEN_IMAGE}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

export function WaxSeal({ size = 54 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="sealGrad" cx="40%" cy="35%" r="65%">
          <Stop offset="0%" stopColor="#D62943" />
          <Stop offset="62%" stopColor="#8E1123" />
          <Stop offset="100%" stopColor="#4D0711" />
        </RadialGradient>
      </Defs>
      <Path
        d="M50 5 C61 3, 73 9, 80 16 C89 22, 95 34, 94 46 C97 58, 92 71, 83 80 C75 90, 62 96, 49 94 C36 96, 23 90, 15 80 C6 71, 3 57, 7 45 C5 33, 12 20, 21 15 C30 8, 40 6, 50 5 Z"
        fill="url(#sealGrad)"
        stroke="#46050F"
        strokeWidth="2.5"
      />
      <Circle cx="50" cy="50" r="34" fill="none" stroke="#D4AF37" strokeWidth="2" strokeOpacity="0.55" />
      <Circle cx="50" cy="50" r="28" fill="none" stroke="#520813" strokeWidth="2.5" />
      <Polygon points="38,34 45,62 49,34" fill="#F2E6D0" />
      <Polygon points="51,34 55,62 62,34" fill="#F2E6D0" />
      <Circle cx="45" cy="68" r="3" fill="#E0344E" />
      <Circle cx="55" cy="68" r="3" fill="#E0344E" />
    </Svg>
  );
}

export function FiligreeCorner({
  size = 22,
  color = COLORS.gold,
  position = 'tl',
}: {
  size?: number;
  color?: string;
  position?: 'tl' | 'tr' | 'bl' | 'br';
}) {
  const rotate =
    position === 'tl' ? '0' : position === 'tr' ? '90' : position === 'br' ? '180' : '270';
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <G transform={`rotate(${rotate} 18 18)`}>
        <Path
          d="M3 28 L3 6 Q3 3 6 3 L28 3"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeOpacity="0.85"
        />
        <Path
          d="M8 20 Q8 8 20 8"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <Circle cx="7" cy="7" r="2.2" fill={color} />
      </G>
    </Svg>
  );
}

export function BiteCardArtwork({
  cardId,
  width,
  height,
}: {
  cardId: BiteCardId;
  width: number;
  height: number;
}) {
  const def = CARD_DEFS[cardId];
  const glyphSize = Math.max(18, Math.min(width, height) * 0.46);
  return (
    <LinearGradient
      colors={[def.accent + '44', '#160910', '#0A0408']}
      style={[styles.artBox, { width, height }]}
    >
      <View
        style={[
          styles.medallion,
          {
            width: glyphSize * 1.55,
            height: glyphSize * 1.55,
            borderRadius: glyphSize * 0.8,
            borderColor: def.accent,
          },
        ]}
      >
        <Text style={{ fontSize: glyphSize }}>{def.glyph}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  artBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallion: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 4, 8, 0.72)',
    borderWidth: 1.4,
  },
});
