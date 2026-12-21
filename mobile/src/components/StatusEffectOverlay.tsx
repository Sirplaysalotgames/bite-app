import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { CARD_DEFS, ROLE_DEFS } from '../cards';
import { COLORS, FONTS } from '../theme';
import { Role } from '../types';
import { BiteTokenIcon, WoundTokenIcon } from './VictorianIcons';
import { playBellToll } from '../utils/sfx';

export type StatusEffectType =
  | 'wound'
  | 'bite'
  | 'turned'
  | 'heal'
  | 'cure'
  | 'slain'
  | 'role_revealed';

export interface StatusEffectEvent {
  id: string;
  type: StatusEffectType;
  amount: number;
  isTurnedHunter?: boolean;
  isCuredOriginal?: boolean;
  curedName?: string;
  curedCrest?: string;
  curedIsSelf?: boolean;
  curedNullifiedTurned?: boolean;
  slainName?: string;
  slainCrest?: string;
  slainRole?: Role;
  slainWasTurned?: boolean;
  slainIsSelf?: boolean;
  revealedName?: string;
  revealedCrest?: string;
  revealedRole?: Role;
  revealedTurnedOnly?: boolean;
  revealedCuredOriginal?: boolean;
  holyWaterReveal?: boolean;
}

interface StatusEffectOverlayProps {
  event: StatusEffectEvent | null;
  onFinished: () => void;
}

function triggerHaptic(type: StatusEffectType) {
  if (Platform.OS === 'web') return;
  if (type === 'wound') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  } else if (type === 'bite') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }, 150);
  } else if (type === 'heal') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } else if (type === 'cure') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 200);
  } else if (type === 'slain') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }, 280);
  } else if (type === 'role_revealed') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }, 160);
  } else {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }, 260);
  }
}

export function StatusEffectOverlay({ event, onFinished }: StatusEffectOverlayProps) {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.3)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.6)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!event) return;

    // Reset all animated values
    backdropOpacity.setValue(0);
    flashOpacity.setValue(0);
    iconScale.setValue(event.type === 'bite' ? 2.0 : 0.45);
    iconRotate.setValue(0);
    shakeX.setValue(0);
    textOpacity.setValue(0);
    ringScale.setValue(0.65);
    ringOpacity.setValue(0.85);

    triggerHaptic(event.type);
    if (event.type === 'slain') {
      playBellToll();
    }

    const holdMs =
      event.type === 'turned' ||
      event.type === 'cure' ||
      event.type === 'slain' ||
      event.type === 'role_revealed'
        ? 1500
        : 900;

    // Flash + backdrop fade in
    const intro = Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(flashOpacity, {
          toValue: event.type === 'wound' ? 0.52 : event.type === 'bite' ? 0.4 : 0.6,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(flashOpacity, {
          toValue: 0,
          duration: event.type === 'turned' ? 600 : 340,
          useNativeDriver: true,
        }),
      ]),
      // Expanding gothic ring pulse
      Animated.timing(ringScale, {
        toValue: event.type === 'turned' ? 2.4 : 1.9,
        duration: event.type === 'turned' ? 1100 : 750,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0,
        duration: event.type === 'turned' ? 1100 : 750,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      // Icon dramatic entrance
      Animated.spring(iconScale, {
        toValue: 1,
        speed: event.type === 'bite' ? 26 : 16,
        bounciness: event.type === 'wound' ? 9 : 6,
        useNativeDriver: true,
      }),
      // Subtle tilt settle for Wound / Turned
      event.type === 'wound'
        ? Animated.sequence([
            Animated.timing(iconRotate, { toValue: -0.08, duration: 70, useNativeDriver: true }),
            Animated.timing(iconRotate, { toValue: 0.06, duration: 70, useNativeDriver: true }),
            Animated.timing(iconRotate, { toValue: 0, duration: 120, useNativeDriver: true }),
          ])
        : Animated.timing(iconRotate, { toValue: 0, duration: 100, useNativeDriver: true }),
      // Impact horizontal shake for Wound & Bite
      event.type === 'wound' || event.type === 'bite' || event.type === 'slain'
        ? Animated.sequence([
            Animated.timing(shakeX, { toValue: -11, duration: 48, useNativeDriver: true }),
            Animated.timing(shakeX, { toValue: 10, duration: 48, useNativeDriver: true }),
            Animated.timing(shakeX, { toValue: -7, duration: 48, useNativeDriver: true }),
            Animated.timing(shakeX, { toValue: 5, duration: 48, useNativeDriver: true }),
            Animated.timing(shakeX, { toValue: 0, duration: 50, useNativeDriver: true }),
          ])
        : Animated.timing(shakeX, { toValue: 0, duration: 50, useNativeDriver: true }),
      // Text fade in
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 240,
        delay: 120,
        useNativeDriver: true,
      }),
    ]);

    const outro = Animated.timing(backdropOpacity, {
      toValue: 0,
      duration: 320,
      useNativeDriver: true,
    });

    const seq = Animated.sequence([
      intro,
      Animated.delay(holdMs),
      outro,
    ]);

    let cancelled = false;
    seq.start(({ finished }) => {
      if (finished && !cancelled) onFinished();
    });

    return () => {
      cancelled = true;
      seq.stop();
    };
  }, [
    event,
    backdropOpacity,
    flashOpacity,
    iconScale,
    iconRotate,
    shakeX,
    textOpacity,
    ringScale,
    ringOpacity,
    onFinished,
  ]);

  if (!event) return null;

  const spin = iconRotate.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-1rad', '1rad'],
  });

  const isWound = event.type === 'wound';
  const isBite = event.type === 'bite';
  const isTurned = event.type === 'turned';
  const isHeal = event.type === 'heal';
  const isCure = event.type === 'cure';
  const isSlain = event.type === 'slain';
  const isRevealed = event.type === 'role_revealed';

  const slainRoleDef = event.slainRole ? ROLE_DEFS[event.slainRole] : null;
  const slainCardImg = isSlain
    ? event.slainWasTurned
      ? CARD_DEFS.turned.fullCardImage
      : slainRoleDef?.image
    : undefined;

  const revealedRoleDef = event.revealedRole ? ROLE_DEFS[event.revealedRole] : null;
  const revealedCardImg = isRevealed
    ? event.revealedTurnedOnly
      ? CARD_DEFS.turned.fullCardImage
      : revealedRoleDef?.image
    : undefined;

  const isHolyWater = isRevealed && Boolean(event.holyWaterReveal);

  const bgColor = isHolyWater
    ? 'rgba(6, 16, 28, 0.92)'
    : isRevealed
      ? 'rgba(18, 12, 4, 0.91)'
      : isSlain
        ? 'rgba(12, 2, 5, 0.92)'
        : isTurned
          ? 'rgba(18, 2, 8, 0.9)'
          : isCure
            ? 'rgba(20, 16, 6, 0.88)'
            : isHeal
              ? 'rgba(6, 20, 14, 0.82)'
              : isBite
                ? 'rgba(20, 4, 12, 0.78)'
                : 'rgba(28, 3, 7, 0.78)';

  const flashColor = isHolyWater
    ? '#6FB6E8'
    : isRevealed
      ? '#D4AF37'
      : isSlain
        ? '#A30E24'
        : isTurned
          ? '#7E0A1D'
          : isCure
            ? '#E8C55A'
            : isHeal
              ? '#58A87A'
              : isBite
                ? '#9E0E2A'
                : '#CC1429';
  const ringColor = isHolyWater
    ? '#9ED5FF'
    : isRevealed
      ? '#F5D97D'
      : isSlain
        ? '#FF6B80'
        : isTurned
          ? '#F0CF6B'
          : isCure
            ? '#FFF0B0'
            : isHeal
              ? '#8CE0AE'
              : isBite
                ? '#E0344E'
                : '#F2E6D0';

  const title = isHolyWater
    ? 'HOLY WATER REVEAL!'
    : isRevealed
      ? event.revealedTurnedOnly
        ? 'TURNED REVEALED'
        : 'ROLE REVEALED'
      : isSlain
        ? event.slainIsSelf
          ? 'YOU WERE SLAIN'
          : 'PLAYER SLAIN'
        : isTurned
          ? event.isTurnedHunter
            ? 'TURNED HUNTER'
            : 'YOU ARE TURNED'
          : isCure
            ? event.curedIsSelf === false
              ? 'PLAYER CURED!'
              : 'CURED!'
            : isHeal
              ? event.amount > 1
                ? `HEALED ×${event.amount}!`
                : 'HEALED!'
              : isBite
                ? event.amount > 1
                  ? `BITTEN ×${event.amount}!`
                  : 'BITTEN!'
                : event.amount > 1
                  ? `WOUNDED ×${event.amount}!`
                  : 'WOUNDED!';

  const slainRoleLabel = event.isTurnedHunter
    ? 'Turned Hunter (Solo Team)'
    : event.slainWasTurned
      ? 'Turned Vampire'
      : slainRoleDef?.name || 'Unknown';

  const subtitle = isHolyWater
    ? event.revealedTurnedOnly
      ? `${event.revealedCrest || ''} ${event.revealedName || 'A player'} was struck by Holy Water — revealed as a Turned Vampire!`
      : `${event.revealedCrest || ''} ${event.revealedName || 'A player'} was struck by Holy Water — revealed as an Original Vampire!`
    : isRevealed
      ? event.revealedTurnedOnly
        ? `${event.revealedCrest || ''} ${event.revealedName || 'A player'} revealed a Turned card!`
        : event.revealedCuredOriginal
          ? `${event.revealedCrest || ''} ${event.revealedName || 'A player'} is a Cured Original Vampire (now mortal)!`
          : `${event.revealedCrest || ''} ${event.revealedName || 'A player'} is revealed as ${revealedRoleDef?.name || 'Unknown'}!`
      : isSlain
        ? `${event.slainCrest || ''} ${event.slainName || 'A noble'} fell — revealed as ${slainRoleLabel}!`
        : isTurned
          ? event.isTurnedHunter
            ? 'Solo team! Kill all Humans & Vampires. 4 wounds + Stake to kill.'
            : 'Keep it secret! You now play for the Vampire team.'
          : isCure
            ? event.curedIsSelf === false
              ? event.isCuredOriginal
                ? `Original Vampire ${event.curedCrest || ''} ${event.curedName || 'a player'} was Cured — role revealed as "Human" (now mortal)!`
                : event.curedNullifiedTurned
                  ? `A Turned card played on ${event.curedCrest || ''} ${event.curedName || 'a player'} was nullified by Cure!`
                  : `${event.curedCrest || ''} ${event.curedName || 'A player'} was Cured of being a Vampire!`
              : event.isCuredOriginal
                ? 'Your role flips face-up as "Human" — still Vampire team, now mortal!'
                : event.curedNullifiedTurned
                  ? 'Cure nullified a Turned card played on you!'
                  : 'Your Turned card is discarded — you are back on your original team!'
            : isHeal
              ? event.amount > 1
                ? `Removed or prevented ${event.amount} Wound/Bite tokens!`
                : 'Removed or prevented 1 Wound or Bite token!'
              : isBite
                ? 'A Bite token marks you — vulnerable to Turned!'
                : event.amount > 1
                  ? `You suffered +${event.amount} Wound tokens!`
                  : 'You suffered +1 Wound token!';

  return (
    <Animated.View
      style={[
        styles.overlay,
        { backgroundColor: bgColor, opacity: backdropOpacity },
      ]}
      pointerEvents="auto"
    >
      <Pressable style={styles.pressArea} onPress={onFinished}>
        {/* Crimson screen flash */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flash,
            { backgroundColor: flashColor, opacity: flashOpacity },
          ]}
        />

        <Animated.View
          style={[
            styles.centerWrap,
            { transform: [{ translateX: shakeX }] },
          ]}
        >
          {/* Expanding pulse ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              {
                borderColor: ringColor,
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />

          {/* Visual centerpiece */}
          <Animated.View
            style={{
              transform: [{ scale: iconScale }, { rotate: spin }],
            }}
          >
            {isWound && <WoundTokenIcon size={156} />}
            {isBite && <BiteTokenIcon size={156} />}
            {(isTurned || isHeal || isCure || isSlain || isRevealed) && (
              <View style={styles.cardVisualRow}>
                {isHolyWater && CARD_DEFS.holy_water.fullCardImage && (
                  <View style={styles.hwBadgeCard}>
                    <Image
                      source={CARD_DEFS.holy_water.fullCardImage}
                      style={styles.turnedCardImg}
                      resizeMode="contain"
                    />
                  </View>
                )}
                <View
                  style={[
                    styles.turnedCardWrap,
                    isHeal && { borderColor: '#8CE0AE' },
                    isCure && { borderColor: '#FFF0B0' },
                    isSlain && { borderColor: '#FF6B80' },
                    isRevealed && { borderColor: COLORS.goldBright },
                    isHolyWater && { borderColor: '#9ED5FF', width: 158, height: 215 },
                  ]}
                >
                  <Image
                    source={
                      isRevealed && revealedCardImg
                        ? revealedCardImg
                        : isSlain && slainCardImg
                          ? slainCardImg
                          : isHeal
                            ? CARD_DEFS.heal.fullCardImage
                            : isCure
                              ? CARD_DEFS.cure.fullCardImage
                              : CARD_DEFS.turned.fullCardImage
                    }
                    style={styles.turnedCardImg}
                    resizeMode="contain"
                  />
                </View>
              </View>
            )}
          </Animated.View>

          {/* Label */}
          <Animated.View style={[styles.textBlock, { opacity: textOpacity }]}>
            <Text
              style={[
                styles.title,
                isTurned && styles.titleTurned,
                isHeal && styles.titleHeal,
                isCure && styles.titleCure,
                isSlain && styles.titleSlain,
                isRevealed && styles.titleTurned,
                isHolyWater && styles.titleHolyWater,
              ]}
            >
              {title}
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <Text style={styles.tapHint}>Tap to dismiss</Text>
          </Animated.View>
        </Animated.View>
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
    zIndex: 100,
    elevation: 100,
  },
  pressArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  flash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  centerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 3,
  },
  cardVisualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  hwBadgeCard: {
    width: 112,
    height: 153,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#9ED5FF',
    overflow: 'hidden',
    backgroundColor: '#050203',
  },
  turnedCardWrap: {
    width: 196,
    height: 267,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.goldBright,
    overflow: 'hidden',
    backgroundColor: '#050203',
  },
  turnedCardImg: {
    width: '100%',
    height: '100%',
  },
  textBlock: {
    marginTop: 22,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 30,
    letterSpacing: 3,
    color: COLORS.parchment,
    textAlign: 'center',
    textShadowColor: 'rgba(184, 29, 56, 0.9)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
  titleTurned: {
    color: COLORS.goldBright,
    fontSize: 28,
  },
  titleHeal: {
    color: '#A8F0C4',
    textShadowColor: 'rgba(88, 168, 122, 0.9)',
  },
  titleCure: {
    color: '#FFF2B8',
    textShadowColor: 'rgba(232, 197, 90, 0.9)',
  },
  titleSlain: {
    color: '#FF9EAA',
    textShadowColor: 'rgba(184, 29, 56, 0.95)',
  },
  titleHolyWater: {
    color: '#B5E2FF',
    fontSize: 25,
    textShadowColor: 'rgba(84, 160, 224, 0.95)',
  },
  subtitle: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 18,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 300,
  },
  tapHint: {
    fontFamily: FONTS.displayRegular,
    fontSize: 10,
    letterSpacing: 1.8,
    color: COLORS.parchmentDim,
    marginTop: 6,
  },
});
