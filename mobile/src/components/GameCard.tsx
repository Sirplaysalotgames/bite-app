import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CARD_BACK_IMAGE,
  CARD_DEFS,
  getCardImage,
  GHOST_CARD_BACK_IMAGE,
  KRAMPUS_CARD_BACK_IMAGE,
  REVENANT_CARD_BACK_IMAGE,
  WEREWOLF_CARD_BACK_IMAGE,
  ZOMBIE_CARD_BACK_IMAGE,
} from '../cards';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { BiteCardId } from '../types';
import { BiteCardArtwork, FiligreeCorner, WaxSeal } from './VictorianIcons';
import { playCardFlick } from '../utils/sfx';

interface GameCardProps {
  cardId: BiteCardId;
  cardUid?: string;
  isRevenantDeck?: boolean;
  isGhostDeck?: boolean;
  isZombieDeck?: boolean;
  isKrampusDeck?: boolean;
  isWerewolfDeck?: boolean;
  size?: 'hand' | 'mini';
  faceDown?: boolean;
  selected?: boolean;
  sealed?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
}

// Exact 825x1125 (1:1.3636) aspect ratio matching all 30 Bite card & role images
const SIZE_MAP = {
  hand: { w: 112, h: 153, artH: 80, titleSize: 12, badgeSize: 8.5, summarySize: 10 },
  mini: { w: 50, h: 68, artH: 38, titleSize: 7.5, badgeSize: 6.5, summarySize: 0 },
};

export function GameCard({
  cardId,
  cardUid,
  isRevenantDeck = false,
  isGhostDeck = false,
  isZombieDeck = false,
  isKrampusDeck = false,
  isWerewolfDeck = false,
  size = 'hand',
  faceDown = false,
  selected = false,
  sealed = false,
  dimmed = false,
  onPress,
}: GameCardProps) {
  const def = CARD_DEFS[cardId];
  const resolvedImage = getCardImage(cardId, {
    isRevenantDeck,
    isGhostDeck,
    isZombieDeck,
    isKrampusDeck,
    isWerewolfDeck,
    cardUid,
  });
  const backImg = isGhostDeck
    ? GHOST_CARD_BACK_IMAGE
    : isKrampusDeck
      ? KRAMPUS_CARD_BACK_IMAGE
      : isZombieDeck
        ? ZOMBIE_CARD_BACK_IMAGE
        : isWerewolfDeck
          ? WEREWOLF_CARD_BACK_IMAGE
          : isRevenantDeck
            ? REVENANT_CARD_BACK_IMAGE
            : CARD_BACK_IMAGE;
  const dims = SIZE_MAP[size];
  const isMini = size === 'mini';

  const liftAnim = useRef(new Animated.Value(selected ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(liftAnim, {
      toValue: selected ? 1 : 0,
      useNativeDriver: true,
      speed: 22,
      bounciness: 6,
    }).start();
  }, [selected, liftAnim]);

  const translateY = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, isMini ? -2 : -12],
  });

  const scale = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, isMini ? 1.02 : 1.05],
  });

  const cardInner = (
    <Animated.View
      style={[
        styles.outer,
        {
          width: dims.w,
          height: dims.h,
          borderRadius: isMini ? 6 : 12,
          borderColor: selected ? COLORS.goldBright : def.accent,
          borderWidth: selected ? 2.4 : isMini ? 1.2 : 1.8,
          opacity: dimmed ? 0.5 : 1,
          transform: [{ translateY }, { scale }],
        },
        selected ? SHADOWS.goldGlow : SHADOWS.cardDrop,
      ]}
    >
      {faceDown ? (
        <View
          style={[
            styles.backWrap,
            {
              borderRadius: isMini ? 5 : 10,
              backgroundColor: isGhostDeck
                ? '#FFFFFF'
                : isKrampusDeck
                  ? '#063318'
                  : isZombieDeck
                    ? '#000000'
                    : isWerewolfDeck
                      ? '#071A40'
                      : isRevenantDeck
                        ? '#023401'
                        : '#3A0308',
            },
          ]}
        >
          <Image
            source={backImg}
            style={styles.fullImage}
            resizeMode="contain"
          />
          {!isMini && <View style={styles.backBorderOverlay} pointerEvents="none" />}
        </View>
      ) : resolvedImage ? (
        <View style={[styles.fullCardWrap, { borderRadius: isMini ? 5 : 10 }]}>
          <Image
            source={resolvedImage}
            style={styles.fullImage}
            resizeMode="contain"
          />
        </View>
      ) : (
        <LinearGradient
          colors={['#25111B', '#14080E', '#0D050A']}
          style={[styles.face, { borderRadius: isMini ? 5 : 10 }]}
        >
          {!isMini && (
            <View style={styles.topStrip}>
              <Text style={[styles.categoryText, { color: def.accent }]} numberOfLines={1}>
                {def.timing.toUpperCase()}
              </Text>
              <Text style={styles.orderText}>{def.orderLabel}</Text>
            </View>
          )}

          <View
            style={[
              styles.artFrame,
              {
                height: dims.artH,
                marginHorizontal: isMini ? 3 : 6,
                marginTop: isMini ? 3 : 3,
                borderRadius: isMini ? 3 : 7,
                borderColor: COLORS.goldDim,
              },
            ]}
          >
            {def.image ? (
              <>
                <Image
                  source={def.image}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
                {def.tintOverlay && (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: def.tintOverlay },
                    ]}
                  />
                )}
              </>
            ) : (
              <BiteCardArtwork
                cardId={cardId}
                width={dims.w - (isMini ? 8 : 14)}
                height={dims.artH}
              />
            )}

            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: 'rgba(10, 4, 8, 0.88)',
                  borderColor: def.accent,
                  bottom: isMini ? 2 : 4,
                  paddingHorizontal: isMini ? 3 : 6,
                  paddingVertical: isMini ? 1 : 2,
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { fontSize: dims.badgeSize, color: COLORS.parchment },
                ]}
              >
                {def.badge}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.textArea,
              { paddingHorizontal: isMini ? 2 : 5, paddingTop: isMini ? 3 : 6 },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.cardTitle,
                { fontSize: dims.titleSize, color: COLORS.parchment },
              ]}
            >
              {def.name}
            </Text>
            {!isMini && (
              <Text
                numberOfLines={2}
                style={[styles.cardSummary, { fontSize: dims.summarySize }]}
              >
                {def.summary}
              </Text>
            )}
          </View>

          {!isMini && (
            <>
              <View style={styles.cornerTL} pointerEvents="none">
                <FiligreeCorner size={11} color={selected ? COLORS.goldBright : COLORS.goldMuted} position="tl" />
              </View>
              <View style={styles.cornerTR} pointerEvents="none">
                <FiligreeCorner size={11} color={selected ? COLORS.goldBright : COLORS.goldMuted} position="tr" />
              </View>
              <View style={styles.cornerBL} pointerEvents="none">
                <FiligreeCorner size={11} color={selected ? COLORS.goldBright : COLORS.goldMuted} position="bl" />
              </View>
              <View style={styles.cornerBR} pointerEvents="none">
                <FiligreeCorner size={11} color={selected ? COLORS.goldBright : COLORS.goldMuted} position="br" />
              </View>
            </>
          )}
        </LinearGradient>
      )}

      {sealed && (
        <View style={styles.sealOverlay} pointerEvents="none">
          <WaxSeal size={isMini ? 26 : 52} />
        </View>
      )}
    </Animated.View>
  );

  if (!onPress) return cardInner;
  return (
    <Pressable
      onPress={() => {
        playCardFlick();
        onPress();
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.94 : 1 })}
    >
      {cardInner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    backgroundColor: COLORS.bg,
  },
  backWrap: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#3A0308',
  },
  fullCardWrap: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#050203',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  backBorderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    borderRadius: 10,
    margin: 4,
  },
  face: {
    flex: 1,
    position: 'relative',
  },
  topStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingTop: 6,
  },
  orderText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 8,
    color: COLORS.parchmentDim,
  },
  categoryText: {
    fontFamily: FONTS.display,
    fontSize: 7.5,
    letterSpacing: 1.4,
  },
  artFrame: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.void,
  },
  badgePill: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: FONTS.display,
    letterSpacing: 0.6,
  },
  textArea: {
    flex: 1,
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: FONTS.display,
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  cardSummary: {
    fontFamily: FONTS.body,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
    lineHeight: 13,
    marginTop: 2,
  },
  cornerTL: { position: 'absolute', top: 3, left: 3 },
  cornerTR: { position: 'absolute', top: 3, right: 3 },
  cornerBL: { position: 'absolute', bottom: 3, left: 3 },
  cornerBR: { position: 'absolute', bottom: 3, right: 3 },
  sealOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 4, 8, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
