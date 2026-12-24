import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CARD_BACK_IMAGE, GHOST_CARD_BACK_IMAGE, KRAMPUS_CARD_BACK_IMAGE, REVENANT_CARD_BACK_IMAGE, WEREWOLF_CARD_BACK_IMAGE, ZOMBIE_CARD_BACK_IMAGE } from '../cards';
import { COLORS, FONTS } from '../theme';
import { playCardFlick } from '../utils/sfx';

export type CardPhaseAnimType = 'deal' | 'pass' | 'discard';

export interface CardPhaseAnimEvent {
  id: string;
  type: CardPhaseAnimType;
  round: number;
  cardCount?: number;
  targetName?: string | null;
  fromName?: string | null;
}

interface CardPhaseAnimationProps {
  event: CardPhaseAnimEvent | null;
  isRevenantDeck?: boolean;
  isGhostDeck?: boolean;
  isZombieDeck?: boolean;
  isKrampusDeck?: boolean;
  isWerewolfDeck?: boolean;
  onFinished: () => void;
}

export function CardPhaseAnimation({
  event,
  isRevenantDeck = false,
  isGhostDeck = false,
  isZombieDeck = false,
  isKrampusDeck = false,
  isWerewolfDeck = false,
  onFinished,
}: CardPhaseAnimationProps) {
  // Ghost ALWAYS takes priority over Krampus/Zombie/Werewolf/Revenant (a dead player who became a Ghost uses the white Ghost Deck!)
  const cardBack = isGhostDeck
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
  const cardBackStyle = isGhostDeck
    ? styles.cardWrapGhost
    : isKrampusDeck
      ? styles.cardWrapKrampus
      : isZombieDeck
        ? styles.cardWrapZombie
        : isWerewolfDeck
          ? styles.cardWrapWerewolf
          : isRevenantDeck
            ? styles.cardWrapRevenant
            : styles.cardWrap;
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const c0 = useRef(new Animated.Value(0)).current;
  const c1 = useRef(new Animated.Value(0)).current;
  const c2 = useRef(new Animated.Value(0)).current;
  const labelOpacity = useRef(new Animated.Value(0)).current;
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!event) return;
    finishedRef.current = false;
    bgOpacity.setValue(0);
    c0.setValue(0);
    c1.setValue(0);
    c2.setValue(0);
    labelOpacity.setValue(0);

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (event.type === 'deal') {
      const count = event.cardCount || (isGhostDeck ? 2 : 3);
      timers.push(setTimeout(() => playCardFlick(), 90));
      timers.push(setTimeout(() => playCardFlick(), 230));
      if (count >= 3) timers.push(setTimeout(() => playCardFlick(), 370));
    } else if (event.type === 'pass') {
      timers.push(setTimeout(() => playCardFlick(), 120));
      timers.push(setTimeout(() => playCardFlick(), 260));
    } else {
      timers.push(setTimeout(() => playCardFlick(), 150));
    }

    const dealCount = event.cardCount || (isGhostDeck ? 2 : 3);
    const anims =
      event.type === 'deal'
        ? Animated.sequence([
            Animated.parallel([
              Animated.timing(bgOpacity, { toValue: 1, duration: 160, useNativeDriver: true }),
              Animated.timing(labelOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
              Animated.stagger(
                130,
                dealCount === 2
                  ? [
                      Animated.spring(c0, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }),
                      Animated.spring(c1, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }),
                    ]
                  : [
                      Animated.spring(c0, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }),
                      Animated.spring(c1, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }),
                      Animated.spring(c2, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }),
                    ]
              ),
            ]),
            Animated.delay(580),
            Animated.timing(bgOpacity, { toValue: 0, duration: 260, useNativeDriver: true }),
          ])
        : event.type === 'pass'
          ? Animated.sequence([
              Animated.parallel([
                Animated.timing(bgOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
                Animated.timing(labelOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
              ]),
              Animated.delay(140),
              Animated.stagger(110, [
                Animated.timing(c0, {
                  toValue: 1,
                  duration: 460,
                  easing: Easing.in(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(c1, {
                  toValue: 1,
                  duration: 460,
                  easing: Easing.in(Easing.cubic),
                  useNativeDriver: true,
                }),
              ]),
              Animated.delay(520),
              Animated.timing(bgOpacity, { toValue: 0, duration: 240, useNativeDriver: true }),
            ])
          : Animated.sequence([
              Animated.parallel([
                Animated.timing(bgOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
                Animated.timing(labelOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
              ]),
              Animated.delay(160),
              Animated.timing(c0, {
                toValue: 1,
                duration: 540,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.delay(260),
              Animated.timing(bgOpacity, { toValue: 0, duration: 240, useNativeDriver: true }),
            ]);

    anims.start(({ finished }) => {
      if (finished && !finishedRef.current) {
        finishedRef.current = true;
        onFinished();
      }
    });

    return () => {
      timers.forEach(clearTimeout);
      anims.stop();
    };
  }, [event, bgOpacity, c0, c1, c2, labelOpacity, onFinished]);

  if (!event) return null;

  const dismissNow = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinished();
  };

  return (
    <Animated.View style={[styles.overlay, { opacity: bgOpacity }]} pointerEvents="auto">
      <Pressable style={styles.pressArea} onPress={dismissNow}>
        <Animated.View style={[styles.headerBlock, { opacity: labelOpacity }]}>
          <Text style={styles.kicker}>
            {event.type === 'deal'
              ? `ROUND ${event.round}`
              : event.type === 'pass'
                ? 'PASSED LEFT ←'
                : 'DISCARDED'}
          </Text>
          <Text style={styles.subtitle}>
            {event.type === 'deal'
              ? (event.cardCount || (isGhostDeck ? 2 : 3)) === 2
                ? 'Dealing 2 Ghost cards to your hand...'
                : 'Dealing 3 cards to your hand...'
              : event.type === 'pass'
                ? event.fromName
                  ? event.targetName
                    ? `Passed 2 left to ${event.targetName}\n2 new cards from ${event.fromName}`
                    : `2 new cards came from ${event.fromName}`
                  : event.targetName
                    ? `Passing 2 cards left to ${event.targetName}`
                    : 'Passing 2 cards to the left'
                : 'Final unselected card discarded face-down'}
          </Text>
        </Animated.View>

        {event.type === 'deal' && (
          <View style={styles.dealRow}>
            {((event.cardCount || (isGhostDeck ? 2 : 3)) === 2
              ? [
                  { anim: c0, rot: '-9deg', xOffset: -50, yOffset: 4 },
                  { anim: c1, rot: '9deg', xOffset: 50, yOffset: 4 },
                ]
              : [
                  { anim: c0, rot: '-12deg', xOffset: -78, yOffset: 10 },
                  { anim: c1, rot: '0deg', xOffset: 0, yOffset: -8 },
                  { anim: c2, rot: '12deg', xOffset: 78, yOffset: 10 },
                ]
            ).map((cfg, i) => (
              <Animated.View
                key={`deal_${i}`}
                style={[
                  cardBackStyle,
                  {
                    opacity: cfg.anim,
                    transform: [
                      {
                        translateX: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, cfg.xOffset],
                        }),
                      },
                      {
                        translateY: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-220, cfg.yOffset],
                        }),
                      },
                      {
                        scale: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.55, 1],
                        }),
                      },
                      { rotate: cfg.rot },
                    ],
                  },
                ]}
              >
                <Image source={cardBack} style={styles.cardImg} resizeMode="contain" />
              </Animated.View>
            ))}
          </View>
        )}

        {event.type === 'pass' && (
          <View style={styles.dealRow}>
            {[
              { anim: c0, xStart: -22, rotEnd: '-22deg', yStart: 0 },
              { anim: c1, xStart: 22, rotEnd: '-16deg', yStart: 10 },
            ].map((cfg, i) => (
              <Animated.View
                key={`pass_${i}`}
                style={[
                  cardBackStyle,
                  {
                    opacity: cfg.anim.interpolate({
                      inputRange: [0, 0.78, 1],
                      outputRange: [1, 0.9, 0],
                    }),
                    transform: [
                      {
                        translateX: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [cfg.xStart, -320],
                        }),
                      },
                      {
                        translateY: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [cfg.yStart, -18],
                        }),
                      },
                      {
                        rotate: cfg.anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [i === 0 ? '-6deg' : '6deg', cfg.rotEnd],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Image source={cardBack} style={styles.cardImg} resizeMode="contain" />
              </Animated.View>
            ))}
          </View>
        )}

        {event.type === 'discard' && (
          <View style={styles.dealRow}>
            <Animated.View
              style={[
                cardBackStyle,
                {
                  opacity: c0.interpolate({
                    inputRange: [0, 0.65, 1],
                    outputRange: [1, 0.75, 0],
                  }),
                  transform: [
                    {
                      translateY: c0.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-10, 210],
                      }),
                    },
                    {
                      scale: c0.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1.05, 0.52],
                      }),
                    },
                    {
                      rotate: c0.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '28deg'],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Image source={cardBack} style={styles.cardImg} resizeMode="contain" />
            </Animated.View>
          </View>
        )}

        <Text style={styles.tapHint}>Tap to skip</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 92,
    elevation: 92,
    backgroundColor: 'rgba(10, 3, 7, 0.86)',
  },
  pressArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 24,
    gap: 6,
  },
  kicker: {
    fontFamily: FONTS.display,
    fontSize: 32,
    letterSpacing: 3.5,
    color: COLORS.goldBright,
    textAlign: 'center',
    textShadowColor: 'rgba(184, 29, 56, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  subtitle: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 18,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
  },
  dealRow: {
    width: 280,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrap: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: COLORS.gold,
    backgroundColor: '#3A0308',
    overflow: 'hidden',
  },
  cardWrapRevenant: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#3FA865',
    backgroundColor: '#023401',
    overflow: 'hidden',
  },
  cardWrapGhost: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#E5E9F0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  cardWrapZombie: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#D98E2B',
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  cardWrapKrampus: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#CC2936',
    backgroundColor: '#063318',
    overflow: 'hidden',
  },
  cardWrapWerewolf: {
    position: 'absolute',
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#4C8CE6',
    backgroundColor: '#071A40',
    overflow: 'hidden',
  },
  cardImg: {
    width: '100%',
    height: '100%',
  },
  tapHint: {
    fontFamily: FONTS.displayRegular,
    fontSize: 10,
    letterSpacing: 1.8,
    color: COLORS.parchmentDim,
    marginTop: 22,
  },
});
