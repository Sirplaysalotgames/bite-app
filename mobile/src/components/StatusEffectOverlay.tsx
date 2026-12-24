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
import { CARD_DEFS, getCardImage, NON_NAUGHTY_IMAGE, NON_NICE_IMAGE, ROLE_DEFS } from '../cards';
import { COLORS, FONTS } from '../theme';
import { BiteCardId, CardInstance, Role } from '../types';
import { BiteTokenIcon, WoundTokenIcon } from './VictorianIcons';
import { playBellToll, playCardFlick } from '../utils/sfx';

export type StatusEffectType =
  | 'cards_received'
  | 'wound'
  | 'bite'
  | 'turned'
  | 'heal'
  | 'cure'
  | 'slain'
  | 'role_revealed'
  | 'revenant_risen'
  | 'revenant_damaged'
  | 'remains_found'
  | 'ghost_revived'
  | 'zombie_risen'
  | 'disintegration'
  | 'non_reveal'
  | 'wolf_transform'
  | 'hybrid_risen'
  | 'game_result';

export interface StatusEffectEvent {
  id: string;
  type: StatusEffectType;
  amount: number;
  receivedCards?: BiteCardId[];
  receivedCardItems?: CardInstance[];
  roundNumber?: number;
  actorName?: string;
  actorCrest?: string;
  revenantWounds?: number;
  revenantMaxWounds?: number;
  revenantFinalDeath?: boolean;
  revenantAttackerName?: string;
  didWin?: boolean;
  isDraw?: boolean;
  resultTitle?: string;
  resultRole?: Role;
  resultWasTurned?: boolean;
  isTurnedHunter?: boolean;
  isCuredOriginal?: boolean;
  curedName?: string;
  curedCrest?: string;
  curedIsSelf?: boolean;
  curedNullifiedTurned?: boolean;
  curedCardUid?: string;
  slainName?: string;
  slainCrest?: string;
  slainRole?: Role;
  slainWasTurned?: boolean;
  slainIsSelf?: boolean;
  zombieRole?: Role;
  zombieCauseCardId?: 'sigil' | 'infect';
  zombieCauseCardUid?: string | null;
  nonStatus?: 'naughty' | 'nice';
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
  if (type === 'game_result') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } else if (type === 'cards_received') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } else if (type === 'wound') {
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
  const canDismissRef = useRef(false);

  useEffect(() => {
    if (!event) return;

    canDismissRef.current = false;
    const guardTimer = setTimeout(() => {
      canDismissRef.current = true;
    }, 260);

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
    if (event.type === 'slain' || (event.type === 'revenant_damaged' && event.revenantFinalDeath)) {
      playBellToll();
    } else if (event.type === 'cards_received') {
      playCardFlick();
    }

    // Dramatic entrance animation — holds on screen until the player taps to dismiss!
    const intro = Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(flashOpacity, {
          toValue:
            event.type === 'cards_received'
              ? 0.22
              : event.type === 'wound'
                ? 0.52
                : event.type === 'bite'
                  ? 0.4
                  : 0.6,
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
      // Icon / card dramatic entrance
      Animated.spring(iconScale, {
        toValue: 1,
        speed: event.type === 'bite' ? 26 : 16,
        bounciness: event.type === 'wound' ? 9 : 6,
        useNativeDriver: true,
      }),
      // Subtle tilt settle for Wound
      event.type === 'wound'
        ? Animated.sequence([
            Animated.timing(iconRotate, { toValue: -0.08, duration: 70, useNativeDriver: true }),
            Animated.timing(iconRotate, { toValue: 0.06, duration: 70, useNativeDriver: true }),
            Animated.timing(iconRotate, { toValue: 0, duration: 120, useNativeDriver: true }),
          ])
        : Animated.timing(iconRotate, { toValue: 0, duration: 100, useNativeDriver: true }),
      // Impact horizontal shake for Wound, Bite & Slain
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

    intro.start();

    return () => {
      clearTimeout(guardTimer);
      intro.stop();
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
  ]);

  if (!event) return null;

  const handleDismiss = () => {
    if (!canDismissRef.current) return;
    canDismissRef.current = false;
    onFinished();
  };

  const spin = iconRotate.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-1rad', '1rad'],
  });

  const isReceived = event.type === 'cards_received';
  const receivedCards = event.receivedCards || [];
  const isWound = event.type === 'wound';
  const isBite = event.type === 'bite';
  const isTurned = event.type === 'turned';
  const isHeal = event.type === 'heal';
  const isCure = event.type === 'cure';
  const isSlain = event.type === 'slain';
  const isRevealed = event.type === 'role_revealed';
  const isRevRisen = event.type === 'revenant_risen';
  const isRevDamaged = event.type === 'revenant_damaged';
  const isRemainsFound = event.type === 'remains_found';
  const isGhostRevived = event.type === 'ghost_revived';
  const isZombieRisen = event.type === 'zombie_risen';
  const isDisintegration = event.type === 'disintegration';
  const isNonReveal = event.type === 'non_reveal';
  const isWolfTransform = event.type === 'wolf_transform';
  const isHybridRisen = event.type === 'hybrid_risen';
  const isGameResult = event.type === 'game_result';
  const isHolyWater = isRevealed && Boolean(event.holyWaterReveal);

  const bgColor = isGameResult
    ? event.didWin
      ? 'rgba(20, 14, 4, 0.96)'
      : event.isDraw
        ? 'rgba(18, 10, 16, 0.96)'
        : 'rgba(16, 4, 8, 0.96)'
    : isZombieRisen
    ? 'rgba(18, 22, 10, 0.95)'
    : isNonReveal
    ? 'rgba(6, 36, 40, 0.94)'
    : isWolfTransform
    ? 'rgba(8, 24, 62, 0.95)'
    : isHybridRisen
    ? 'rgba(32, 10, 44, 0.95)'
    : isDisintegration
    ? 'rgba(10, 26, 10, 0.94)'
    : isGhostRevived
    ? 'rgba(18, 22, 28, 0.94)'
    : isRevDamaged
      ? event.revenantFinalDeath
        ? 'rgba(20, 4, 8, 0.95)'
        : 'rgba(24, 18, 6, 0.94)'
    : isRevRisen || isRemainsFound
    ? 'rgba(8, 22, 14, 0.94)'
    : isReceived
    ? 'rgba(12, 6, 11, 0.94)'
    : isHolyWater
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

  const flashColor = isGameResult
    ? event.didWin
      ? '#F0CF6B'
      : event.isDraw
        ? '#9B8FA3'
        : '#8B1228'
    : isNonReveal
    ? '#2EE5E5'
    : isWolfTransform
    ? '#4C8CE6'
    : isHybridRisen
    ? '#B96CE6'
    : isZombieRisen || isDisintegration
    ? '#8CB84A'
    : isGhostRevived
    ? '#E5E9F0'
    : isRevDamaged
      ? event.revenantFinalDeath
        ? '#CC1429'
        : '#F0CF6B'
    : isRevRisen || isRemainsFound
    ? '#3FA865'
    : isReceived
    ? '#D4AF37'
    : isHolyWater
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
  const ringColor = isGameResult
    ? event.didWin
      ? '#FFE28A'
      : event.isDraw
        ? '#D8DDE6'
        : '#D1455A'
    : isNonReveal
    ? '#7EF5F5'
    : isWolfTransform
    ? '#98C4FF'
    : isHybridRisen
    ? '#E2B3FF'
    : isZombieRisen || isDisintegration
    ? '#B9E86F'
    : isGhostRevived
    ? '#FFFFFF'
    : isRevDamaged
      ? event.revenantFinalDeath
        ? '#FF6B80'
        : '#F5D97D'
    : isRevRisen || isRemainsFound
    ? '#7CE2A0'
    : isReceived
    ? '#E8C55A'
    : isHolyWater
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

  const title = isGameResult
    ? event.isDraw
      ? 'BLOOD DRAW!'
      : event.didWin
        ? 'YOU WIN!'
        : 'YOU LOSE!'
    : isZombieRisen
    ? 'ZOMBIE RISEN!'
    : isNonReveal
    ? event.nonStatus === 'nice'
      ? 'REVEALED: NICE!'
      : 'REVEALED: NAUGHTY!'
    : isWolfTransform
    ? 'WEREWOLF TRANSFORMED!'
    : isHybridRisen
    ? 'HYBRID AWAKENED!'
    : isDisintegration
    ? 'DISINTEGRATION!'
    : isGhostRevived
    ? 'GHOST REVIVED!'
    : isRevDamaged
      ? event.revenantFinalDeath
        ? 'REVENANT LAID TO REST!'
        : 'REVENANT WOUNDED!'
    : isRevRisen
    ? 'REVENANT RISEN!'
    : isRemainsFound
    ? 'REMAINS DRAWN!'
    : isReceived
    ? receivedCards.length === 0
      ? 'NO CARDS RECEIVED'
      : receivedCards.length === 1
        ? 'CARD RECEIVED'
        : `${receivedCards.length} CARDS RECEIVED`
    : isHolyWater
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

  const subtitle = isGameResult
    ? event.resultTitle || (event.didWin ? 'Victory is yours!' : 'The night claimed your side.')
    : isZombieRisen
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} rose as a ZOMBIE on the Necromancer's team (${event.curedName || 'Sigil'})! Needs 4 wounds to kill.`
    : isNonReveal
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} revealed their Naughty or Nice card as ${event.nonStatus === 'nice' ? 'NICE' : 'NAUGHTY'}!`
    : isWolfTransform
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} transformed under the Full Moon and now hunts from the royal-blue Wolf Deck!`
    : isHybridRisen
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} became a HYBRID (Solo Team)! Choose Main, Wolf, or Both decks each round. Takes 5 wounds + Stake or Silver Bullet to kill.`
    : isDisintegration
    ? `${event.actorName || 'A Zombie'} played Disintegration face-up on ${event.curedName || 'a player'}! (+3 preventable wounds; ${event.actorName || 'Zombie'} dies!)`
    : isGhostRevived
    ? `${event.actorCrest || ''} ${event.actorName || 'A Ghost'} was revived by ${event.curedName || 'a Blood Ritual'} with no wounds, bites, or cards!`
    : isRevDamaged
      ? event.revenantFinalDeath
        ? `${event.revenantAttackerName || 'Daylight'} struck ${event.actorCrest || ''} ${event.actorName || 'the Revenant'} (${event.revenantWounds || 5}/${event.revenantMaxWounds || 5} wounds) — defeated for good!`
        : `${event.revenantAttackerName || 'Daylight'} burned ${event.actorCrest || ''} ${event.actorName || 'the Revenant'} (${event.revenantWounds || 1}/${event.revenantMaxWounds || 5} wounds)!`
    : isRevRisen
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} rose from the grave as THE REVENANT! The Remains are now shuffled into the main deck!`
    : isRemainsFound
    ? `${event.actorCrest || ''} ${event.actorName || 'A player'} drew the REMAINS! If they die, the Revenant WINS! Only their Daylight wounds the Revenant.`
    : isReceived
    ? receivedCards.length === 0
      ? `You were not given any cards in Round ${event.roundNumber || ''}.`
      : receivedCards.length === 1
        ? `You were given ${CARD_DEFS[receivedCards[0]]?.name || 'a card'} this round.`
        : `These cards were passed to you in Round ${event.roundNumber || ''}.`
    : isHolyWater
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
      <Pressable style={styles.pressArea} onPress={handleDismiss}>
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
            {isReceived && (
              receivedCards.length === 0 ? (
                <View style={styles.noCardsBox}>
                  <Text style={styles.noCardsTitle}>—</Text>
                  <Text style={styles.noCardsSub}>
                    No cards were given to you this round.
                  </Text>
                </View>
              ) : (
                <View style={styles.receivedCardsWrap}>
                  {(event.receivedCardItems && event.receivedCardItems.length > 0
                    ? event.receivedCardItems
                    : receivedCards.map((cid, i) => ({ uid: `rec_fb_${i}`, cardId: cid }))
                  ).map((item, idx) => {
                    const def = CARD_DEFS[item.cardId];
                    const itemImg = getCardImage(item.cardId, { cardUid: item.uid });
                    const total = event.receivedCardItems?.length || receivedCards.length;
                    const cw = total >= 3 ? 104 : total === 2 ? 128 : 168;
                    const ch = Math.round(cw * 1.3636);
                    return (
                      <View key={`rec_${item.uid}_${idx}`} style={styles.receivedCardItem}>
                        <View
                          style={[
                            styles.receivedCardFrame,
                            {
                              width: cw,
                              height: ch,
                              borderColor: item.uid.startsWith('zmb_')
                                ? '#D98E2B'
                                : item.uid.startsWith('wolf_')
                                  ? '#4C8CE6'
                                  : item.uid.startsWith('krm_')
                                    ? '#CC2936'
                                    : item.uid.startsWith('ghost_')
                                      ? '#E5E9F0'
                                      : item.uid.startsWith('rev_')
                                        ? '#3FA865'
                                        : def?.accent || COLORS.gold,
                            },
                          ]}
                        >
                          <Image
                            source={itemImg}
                            style={styles.turnedCardImg}
                            resizeMode="contain"
                          />
                        </View>
                        <Text style={styles.receivedCardLabel} numberOfLines={1}>
                          {def?.name}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )
            )}
            {isWound && <WoundTokenIcon size={156} />}
            {isBite && <BiteTokenIcon size={156} />}
            {(isTurned || isHeal || isCure || isSlain || isRevealed || isRevRisen || isRevDamaged || isRemainsFound || isGhostRevived || isZombieRisen || isDisintegration || isNonReveal || isWolfTransform || isHybridRisen || isGameResult) && (
              <View style={styles.cardVisualRow}>
                {isRevDamaged && CARD_DEFS.daylight.fullCardImage && (
                  <View style={[styles.hwBadgeCard, { borderColor: '#F0CF6B' }]}>
                    <Image
                      source={CARD_DEFS.daylight.fullCardImage}
                      style={styles.turnedCardImg}
                      resizeMode="contain"
                    />
                  </View>
                )}
                {isZombieRisen && event.zombieRole && ROLE_DEFS[event.zombieRole]?.image && (
                  <View style={[styles.hwBadgeCard, { borderColor: ROLE_DEFS[event.zombieRole].accent }]}>
                    <Image
                      source={ROLE_DEFS[event.zombieRole].image}
                      style={styles.turnedCardImg}
                      resizeMode="contain"
                    />
                  </View>
                )}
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
                    (isRevRisen || isRemainsFound) && { borderColor: '#7CE2A0' },
                    (isZombieRisen || isDisintegration) && { borderColor: '#8CB84A', backgroundColor: '#000000' },
                    isNonReveal && { borderColor: '#2EE5E5', backgroundColor: '#000000' },
                    isWolfTransform && { borderColor: '#4C8CE6', backgroundColor: '#071A40' },
                    isHybridRisen && { borderColor: '#B96CE6', backgroundColor: '#1E082B' },
                    isGhostRevived && { borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
                    isGameResult && { borderColor: event.didWin ? '#FFE28A' : '#D1455A', width: 170, height: 232 },
                    isHolyWater && { borderColor: '#9ED5FF', width: 158, height: 215 },
                  ]}
                >
                  <Image
                    source={
                      isGameResult
                        ? event.resultWasTurned && event.resultRole === 'human'
                          ? CARD_DEFS.turned.fullCardImage
                          : event.resultRole && ROLE_DEFS[event.resultRole]?.image
                            ? ROLE_DEFS[event.resultRole].image
                            : CARD_DEFS.turned.fullCardImage
                        : isZombieRisen
                        ? getCardImage(event.zombieCauseCardId || 'sigil', {
                            cardUid: event.zombieCauseCardUid || undefined,
                          }) || CARD_DEFS.sigil.fullCardImage
                        : isNonReveal
                        ? event.nonStatus === 'nice'
                          ? NON_NICE_IMAGE
                          : NON_NAUGHTY_IMAGE
                        : isWolfTransform || isHybridRisen
                        ? ROLE_DEFS.werewolf.image
                        : isDisintegration
                        ? CARD_DEFS.disintegration.fullCardImage
                        : isGhostRevived
                        ? CARD_DEFS.blood_ritual.fullCardImage
                        : isRevRisen || isRevDamaged
                        ? ROLE_DEFS.revenant.image
                        : isRemainsFound
                          ? CARD_DEFS.remains.fullCardImage
                          : isRevealed && revealedCardImg
                        ? revealedCardImg
                        : isSlain && slainCardImg
                          ? slainCardImg
                          : isHeal
                            ? CARD_DEFS.heal.fullCardImage
                            : isCure
                              ? getCardImage('cure', { cardUid: event.curedCardUid })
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
                isGameResult && {
                  fontSize: 40,
                  letterSpacing: 3,
                  color: event.didWin ? '#FFE28A' : event.isDraw ? '#E5E9F0' : '#FF6B80',
                },
                isHolyWater && styles.titleHolyWater,
              ]}
            >
              {title}
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <Text style={styles.tapHintBtn}>TAP SCREEN TO CONTINUE</Text>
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
  tapHintBtn: {
    fontFamily: FONTS.display,
    fontSize: 11,
    letterSpacing: 1.8,
    color: COLORS.goldBright,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  noCardsBox: {
    width: 240,
    paddingVertical: 28,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.goldHairline,
    backgroundColor: 'rgba(30, 14, 24, 0.9)',
    alignItems: 'center',
    gap: 8,
  },
  noCardsTitle: {
    fontFamily: FONTS.display,
    fontSize: 30,
    color: COLORS.goldDim,
  },
  noCardsSub: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 17,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
    lineHeight: 22,
  },
  receivedCardsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    maxWidth: 340,
  },
  receivedCardItem: {
    alignItems: 'center',
    gap: 5,
  },
  receivedCardFrame: {
    borderRadius: 11,
    borderWidth: 1.8,
    backgroundColor: '#050203',
    overflow: 'hidden',
  },
  receivedCardLabel: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    color: COLORS.goldBright,
    letterSpacing: 0.6,
  },
});
