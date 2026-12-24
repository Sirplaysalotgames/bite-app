import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARD_BACK_IMAGE, CARD_DEFS, getCardImage, NON_CARD_BACK_IMAGE, NON_NAUGHTY_IMAGE, NON_NICE_IMAGE, ROLE_CARD_BACK_IMAGE, ROLE_DEFS } from '../cards';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { ActionPrompt, BiteCardId, GameStateView, PlayerView } from '../types';
import { GameCard } from '../components/GameCard';
import { TableInspectorModal } from '../components/TableInspectorModal';
import { BiteTokenIcon, WoundTokenIcon } from '../components/VictorianIcons';
import { playCardFlick } from '../utils/sfx';

interface GameTableScreenProps {
  gameState: GameStateView;
  onSubmitDraftPick: (cardUid: string, targetPlayerId?: string) => void;
  onUnselectDraftPick: (targetPlayerId?: string) => void;
  onSubmitPlayCards: (
    assignments: { cardUid: string; targetId: string }[],
    targetPlayerId?: string
  ) => void;
  onUnselectPlayCards: () => void;
  onPlayDaylight: () => void;
  onSkipDaylight: () => void;
  onTriggerKeepDown: (
    action: 'bait' | 'mob' | 'vervain_round' | 'vervain_curse' | 'hallucination' | 'horror'
  ) => void;
  onSkipPreResolve: () => void;
  onSubmitChoice: (
    promptId: string,
    choice: {
      targetId?: string;
      targetIds?: string[];
      cardUid?: string;
      flipRole?: boolean;
      skip?: boolean;
      healTarget?: 'wound' | 'bite';
      choiceMode?: string;
      useSilverBullet?: boolean;
    }
  ) => void;
  onUseFeed: (targetId: string) => void;
  onUseVervainCurse: () => void;
  onUseFruitCake?: () => void;
  onUseWolfsbane?: () => void;
  onChooseHybridDeck?: (deckChoice: 'main' | 'wolf' | 'both') => void;
  onRemoveStatusWithHoly?: (statusCardId: 'haunted' | 'vengeance') => void;
  onOpenRules: () => void;
  onLeave: () => void;
  hasOverlayActive?: boolean;
}

function hapticLight() {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

function hapticSuccess() {
  if (Platform.OS !== 'web') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
}

function getPromptHeaderCardId(prompt: ActionPrompt): BiteCardId | null {
  if (prompt.type === 'choose_revolver_target') return 'revolver';
  if (prompt.type === 'choose_crossbow_target') return 'crossbow';
  if (prompt.type === 'choose_heal_type') return 'heal';
  if (prompt.type === 'choose_feed_save') return 'feed';
  if (prompt.type === 'choose_eclipse') return 'eclipse';
  if (prompt.type === 'choose_hallucination_targets') return 'hallucination';
  if (prompt.type === 'choose_horror_target') return 'horror';
  if (prompt.type === 'choose_blood_lust_target') return 'blood_lust';
  if (prompt.type === 'choose_fright_discard') return 'fright';
  if (prompt.type === 'choose_protect_target') return 'protect';
  if (prompt.type === 'choose_christmas_spirit') return 'christmas_spirit';
  if (prompt.type === 'choose_gift_action') return 'gift';
  if (prompt.type === 'choose_pud_action') return 'pud';
  if (prompt.type === 'choose_mistletoe_target') return 'mistletoe';
  if (prompt.type === 'choose_ruten_target') return 'ruten';
  if (prompt.type === 'choose_snowball_target') return 'snowball';
  if (prompt.type === 'choose_cracker_target') return prompt.drawnCard?.cardId || 'cracker';
  if (prompt.type === 'choose_eye_for_an_eye_target') return 'eye_for_an_eye';
  if (prompt.type === 'choose_wolfsbane_block') return 'wolfsbane';
  if (prompt.type === 'choose_loyalty_target') return 'loyalty';
  if (prompt.type === 'choose_rage_targets') return 'rage';
  if (prompt.type === 'suspicion_flip') return 'suspicion';
  if (prompt.type === 'choose_mob_discard') return 'mob';
  if (prompt.type === 'discard_keep_down') {
    const t = prompt.title.toLowerCase();
    if (t.includes('torch')) return 'torch';
    if (t.includes('hallowed')) return 'hallowed_ground';
  }
  return null;
}

function CardThumb({
  cardId,
  cardUid,
  width = 50,
}: {
  cardId: BiteCardId;
  cardUid?: string;
  width?: number;
}) {
  const def = CARD_DEFS[cardId];
  const img = getCardImage(cardId, { cardUid });
  const height = Math.round(width * 1.3636);
  if (!img) {
    return <GameCard cardId={cardId} cardUid={cardUid} size="mini" />;
  }
  return (
    <View
      style={[
        styles.promptCardThumbWrap,
        {
          width,
          height,
          borderColor: cardUid?.startsWith('krm_')
            ? '#CC2936'
            : cardUid?.startsWith('zmb_')
              ? '#D98E2B'
              : cardUid?.startsWith('wolf_')
                ? '#4C8CE6'
                : cardUid?.startsWith('ghost_')
                  ? '#E5E9F0'
                  : cardUid?.startsWith('rev_')
                    ? '#3FA865'
                    : def.accent || COLORS.gold,
        },
      ]}
    >
      <Image
        source={img}
        style={styles.roleCardThumbImg}
        resizeMode="contain"
      />
    </View>
  );
}

export function GameTableScreen({
  gameState,
  onSubmitDraftPick,
  onUnselectDraftPick,
  onSubmitPlayCards,
  onUnselectPlayCards,
  onPlayDaylight,
  onSkipDaylight,
  onTriggerKeepDown,
  onSkipPreResolve,
  onSubmitChoice,
  onUseFeed,
  onUseVervainCurse,
  onUseFruitCake,
  onUseWolfsbane,
  onChooseHybridDeck,
  onRemoveStatusWithHoly,
  onOpenRules,
  onLeave,
  hasOverlayActive = false,
}: GameTableScreenProps) {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, 20) + 12;
  const bottomPad = Math.max(insets.bottom, 16) + 18;
  const [roleVisible, setRoleVisible] = useState(false);
  const [nonVisible, setNonVisible] = useState(false);
  const [roleZoomOpen, setRoleZoomOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorPlayerId, setInspectorPlayerId] = useState<string | null>(null);
  const [feedPickerOpen, setFeedPickerOpen] = useState(false);
  const [multiTargets, setMultiTargets] = useState<string[]>([]);
  const [useSilverBullet, setUseSilverBullet] = useState(false);
  const [possessedTargetPick, setPossessedTargetPick] = useState<Record<string, string>>({});
  const [possessedDraftUid, setPossessedDraftUid] = useState<string | null>(null);

  const openInspector = (playerId: string | null = null) => {
    hapticLight();
    setInspectorPlayerId(playerId);
    setInspectorOpen(true);
  };

  // Selection Phase local state
  const [draftUid, setDraftUid] = useState<string | null>(null);

  // Play Phase local state: map cardUid -> targetId
  const [activePlayCardUid, setActivePlayCardUid] = useState<string | null>(null);
  const [playMap, setPlayMap] = useState<Record<string, string>>({});

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const isDraftPhase =
    gameState.phase === 'select_pick1' || gameState.phase === 'select_pick2';
  const isPlayPhase = gameState.phase === 'play_phase';
  const draftLocked = Boolean(gameState.myPendingDraftUid);
  const playLocked = Boolean(gameState.myPendingPlayAssignments);

  const myRoleDef = gameState.myRole ? ROLE_DEFS[gameState.myRole] : null;
  const activePrompt = gameState.myPrompts[0] || null;
  const promptHeaderCardId = activePrompt ? getPromptHeaderCardId(activePrompt) : null;

  useEffect(() => {
    setMultiTargets([]);
    setUseSilverBullet(false);
  }, [activePrompt?.id]);

  useEffect(() => {
    setDraftUid(null);
    setPlayMap({});
    setActivePlayCardUid(gameState.myChosenCards[0]?.uid || null);
  }, [gameState.round, gameState.phase, gameState.myChosenCards.length]);

  useEffect(() => {
    if (!gameState.turnDeadline || (!isDraftPhase && !isPlayPhase)) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((gameState.turnDeadline! - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [gameState.turnDeadline, isDraftPhase, isPlayPhase]);

  const livingCount = gameState.players.filter((p) => p.alive).length;
  const sealedCount = gameState.players.filter((p) => p.alive && p.hasSealed).length;
  const hasFeed = gameState.myKeepDown.some((c) => c.cardId === 'feed');
  const hasFruitCake = gameState.myKeepDown.some((c) => c.cardId === 'fruit_cake');
  const hasWolfsbane = gameState.myKeepDown.some((c) => c.cardId === 'wolfsbane');
  const hasSilverBullet = gameState.myKeepDown.some((c) => c.cardId === 'silver_bullet');
  const hasWolfVenom = gameState.myKeepUp.some((c) => c.cardId === 'wolf_venom');
  const hasVervain = gameState.myKeepDown.some((c) => c.cardId === 'vervain');
  const isCursed = gameState.myKeepUp.some((c) => c.cardId === 'curse');
  const hasSpoiledNog = gameState.myKeepUp.some((c) => c.cardId === 'spoiled_nog');
  const hasBait = gameState.myKeepDown.some((c) => c.cardId === 'bait');
  const hasMob = gameState.myKeepDown.some((c) => c.cardId === 'mob');
  const hasHallucination = gameState.myKeepDown.some((c) => c.cardId === 'hallucination');
  const hasHorror = gameState.myKeepDown.some((c) => c.cardId === 'horror');
  const hasCrossOrBible = gameState.myKeepDown.some(
    (c) => c.cardId === 'cross' || c.cardId === 'bible'
  );
  const isHaunted = gameState.myKeepUp.some((c) => c.cardId === 'haunted');
  const hasVengeance = gameState.myKeepUp.some((c) => c.cardId === 'vengeance');

  const isGhostPlayer = Boolean(gameState.ghostEnabled && gameState.myIsGhost);
  const isKnockedOut = Boolean(gameState.myKnockedOut);
  const isPossessed = Boolean(gameState.myPossessedBy);
  const possessedController = isPossessed
    ? gameState.players.find((p) => p.id === gameState.myPossessedBy)
    : null;
  const canActInDraft =
    ((gameState.myAlive && !isKnockedOut) ||
      (isGhostPlayer && gameState.phase === 'select_pick1')) &&
    !isPossessed;
  const canActInPlay =
    ((gameState.myAlive && !isKnockedOut) || isGhostPlayer) && !isPossessed;
  const controllerOwnDraftDone = !canActInDraft || draftLocked || gameState.myHand.length === 0;
  const controllerOwnPlayDone = !canActInPlay || playLocked || gameState.myChosenCards.length === 0;

  const draftCardAllowed = (cardId: string) => {
    if (gameState.phase !== 'select_pick2' || !gameState.myMustPlayAttack) return true;
    const alreadyHasAttack = gameState.myChosenCards.some(
      (c) => c.cardId === 'wound' || c.cardId === 'bite'
    );
    if (alreadyHasAttack) return true;
    return cardId === 'wound' || cardId === 'bite';
  };

  const handleDraftCardPress = (uid: string) => {
    if (!isDraftPhase || !canActInDraft || draftLocked) return;
    const c = gameState.myHand.find((x) => x.uid === uid);
    if (!c || !draftCardAllowed(c.cardId)) return;
    hapticLight();
    setDraftUid(uid);
  };

  const handleConfirmDraft = () => {
    if (!draftUid || draftLocked || !isDraftPhase || !canActInDraft) return;
    hapticSuccess();
    onSubmitDraftPick(draftUid);
    setDraftUid(null);
  };

  // Play phase helpers
  const activePlayCard = gameState.myChosenCards.find((c) => c.uid === activePlayCardUid);
  const usedByOtherCard = (targetId: string) =>
    Object.entries(playMap).some(
      ([uid, tId]) => uid !== activePlayCardUid && tId === targetId
    );

  const canTargetInPlay = (p: PlayerView) => {
    if (!isPlayPhase || !canActInPlay || playLocked || !p.alive) return false;
    if (!activePlayCard) return false;
    if (usedByOtherCard(p.id)) return false; // Rulebook: max 1 card per player!
    return true;
  };

  const handleTargetPress = (p: PlayerView) => {
    if (!canTargetInPlay(p) || !activePlayCard) return;
    hapticLight();
    const nextMap = { ...playMap, [activePlayCard.uid]: p.id };
    setPlayMap(nextMap);
    // Auto-advance focus to next unassigned chosen card
    const nextUnassigned = gameState.myChosenCards.find((c) => !nextMap[c.uid]);
    if (nextUnassigned) setActivePlayCardUid(nextUnassigned.uid);
  };

  const allPlayAssigned =
    gameState.myChosenCards.length > 0 &&
    gameState.myChosenCards.every((c) => Boolean(playMap[c.uid]));

  const handleConfirmPlay = () => {
    if (!allPlayAssigned || playLocked || !isPlayPhase) return;
    hapticSuccess();
    const assignments = gameState.myChosenCards.map((c) => ({
      cardUid: c.uid,
      targetId: playMap[c.uid],
    }));
    onSubmitPlayCards(assignments);
  };

  const allies = gameState.players.filter((p) => p.isAlly && !p.isSelf);
  const wolfAllies = gameState.players.filter((p) => p.isWolfAlly && !p.isSelf);

  return (
    <LinearGradient colors={['#210C17', '#13070E', '#090307']} style={styles.root}>
      {/* Top HUD */}
      <View style={[styles.hud, { paddingTop: topPad }]}>
        <Pressable onPress={onLeave} style={styles.hudBtn}>
          <Text style={styles.hudBtnText}>✕</Text>
        </Pressable>

        <View style={styles.hudCenter}>
          <Text style={styles.brandText}>BITE</Text>
          <Text style={styles.roundText}>
            RD {gameState.round} • {livingCount} ALIVE •{' '}
            {gameState.myIsZombie
              ? `${gameState.zombieDeckRemaining ?? 0} ZMB DECK`
              : gameState.myIsKrampus
                ? `${gameState.krampusDeckRemaining ?? 0} KRM DECK`
                : gameState.myIsTransformedWolf || (gameState.myIsHybrid && gameState.myHybridDeckChoice === 'wolf')
                  ? `${gameState.werewolfDeckRemaining ?? 0} WOLF DECK`
                  : gameState.myIsHybrid && gameState.myHybridDeckChoice === 'both'
                    ? `${gameState.deckRemaining}M / ${gameState.werewolfDeckRemaining ?? 0}W`
                    : gameState.myIsRisenRevenant
                      ? `${gameState.revenantDeckRemaining ?? 0} REV DECK`
                      : `${gameState.deckRemaining} IN DECK`}
          </Text>
        </View>

        <View style={styles.hudRight}>
          {secondsLeft !== null && (
            <View style={[styles.timerBadge, secondsLeft <= 10 && styles.timerUrgent]}>
              <Text style={styles.timerBadgeText}>{secondsLeft}s</Text>
            </View>
          )}
          <Pressable onPress={onOpenRules} style={styles.hudBtn}>
            <Text style={styles.hudBtnText}>?</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          !gameState.myAlive && !isGhostPlayer && { paddingBottom: bottomPad + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {gameState.daylightActive && (
          <View style={styles.daylightBanner}>
            <Text style={styles.daylightText}>
              ☀️ DAYLIGHT ACTIVE — Bite, Turned & Mist Form blocked
            </Text>
          </View>
        )}

        {/* Hybrid Identity & Deck Selector Banner */}
        {gameState.myIsHybrid && gameState.myAlive && (
          <View style={styles.hybridBanner}>
            <Text style={styles.hybridBannerTitle}>🦇🐺 YOU ARE A HYBRID (SOLO TEAM)</Text>
            <Text style={styles.hybridBannerSub}>
              5 wounds + Stake OR Revolver + Silver Bullet to kill • Choose your deck for next round:
            </Text>
            {onChooseHybridDeck && (
              <View style={styles.hybridDeckRow}>
                {([
                  { id: 'main', label: 'MAIN (3)' },
                  { id: 'wolf', label: 'WOLF (3)' },
                  { id: 'both', label: 'BOTH (2+1)' },
                ] as const).map((opt) => {
                  const active = (gameState.myHybridDeckChoice || 'both') === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => {
                        hapticLight();
                        onChooseHybridDeck(opt.id);
                      }}
                      style={[
                        styles.hybridDeckBtn,
                        active && styles.hybridDeckBtnActive,
                      ]}
                    >
                      <Text style={[styles.hybridDeckBtnText, active && { color: '#FFFFFF' }]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Prominent Zombie Identity Banner */}
        {gameState.myIsZombie && (() => {
          const master = gameState.myKnownNecromancerId
            ? gameState.players.find((p) => p.id === gameState.myKnownNecromancerId)
            : gameState.players.find((p) => p.revealedRole === 'necromancer');
          return (
            <View style={styles.zombieBanner}>
              <Text style={styles.zombieBannerTitle}>🧟 YOU ARE A ZOMBIE</Text>
              <Text style={styles.zombieBannerSub}>
                Necromancer Team • {gameState.myWounds}/4 Wounds to Die • Black Zombie Deck (Draw 3, Play 2)
              </Text>
              {master ? (
                <View style={styles.zombieMasterPill}>
                  <Text style={styles.zombieMasterText}>
                    💀 YOUR MASTER: {master.crest} {master.name.toUpperCase()}
                    {!master.alive ? ' (SLAIN)' : ''}
                  </Text>
                </View>
              ) : (
                <Text style={styles.zombieMasterHidden}>
                  Necromancer identity hidden until the next Zombie Check (when a player dies)
                </Text>
              )}
            </View>
          );
        })()}

        {/* Secret Role Peek Banner */}
        {myRoleDef && (
          <Pressable
            onPress={() => {
              hapticLight();
              setRoleVisible((v) => !v);
            }}
            style={[
              styles.roleBanner,
              roleVisible
                ? { backgroundColor: myRoleDef.bg, borderColor: myRoleDef.accent }
                : styles.roleBannerHidden,
            ]}
          >
            {roleVisible ? (
              <View style={styles.roleOpenRow}>
                {myRoleDef.image && !gameState.myIsTurned ? (
                  <Pressable
                    onPress={() => {
                      playCardFlick();
                      setRoleZoomOpen(true);
                    }}
                    style={styles.roleThumbWrap}
                  >
                    <Image
                      source={myRoleDef.image}
                      style={styles.roleCardThumbImg}
                      resizeMode="contain"
                    />
                  </Pressable>
                ) : (
                  <Text style={styles.roleEmoji}>
                    {gameState.myIsTurned ? '🦇' : myRoleDef.emoji}
                  </Text>
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.roleTitle,
                      { color: gameState.myIsTurned ? '#FF6B80' : myRoleDef.accent },
                    ]}
                  >
                    {gameState.myIsTurnedHunter
                      ? 'TURNED HUNTER — SOLO TEAM'
                      : gameState.myIsTurned
                        ? 'TURNED VAMPIRE (SECRET)'
                        : gameState.myCuredOriginal
                          ? 'VAMPIRE (CURED • MORTAL)'
                          : `${myRoleDef.name.toUpperCase()} — ${myRoleDef.tagline}`}
                  </Text>
                  <Text style={styles.roleGoal}>
                    {gameState.myIsTurnedHunter
                      ? 'Kill ALL Humans & ALL Vampires to win alone! Takes 4 wounds + Stake to kill.'
                      : gameState.myIsTurned
                        ? 'You are now on the Vampire team. Kill the Hunter and kill or turn all Humans!'
                        : myRoleDef.goal}
                  </Text>
                  {allies.length > 0 && (
                    <Text style={styles.allyNote}>
                      Vampire Teammate: {allies.map((a) => `${a.crest} ${a.name}`).join(', ')}
                    </Text>
                  )}
                  {wolfAllies.length > 0 && (
                    <Text style={[styles.allyNote, { color: '#7FB6FF' }]}>
                      Werewolf Pack: {wolfAllies.map((a) => `${a.crest} ${a.name}`).join(', ')}
                    </Text>
                  )}
                </View>
                <Text style={styles.peekHint}>Hide</Text>
              </View>
            ) : (
              <View style={styles.roleClosedRow}>
                <View style={styles.roleClosedBackWrap}>
                  <Image
                    source={ROLE_CARD_BACK_IMAGE}
                    style={styles.roleCardThumbImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.roleClosedText}>
                    {gameState.myIsZombie
                      ? `ZOMBIE (WAS ${myRoleDef.name.toUpperCase()}) — TAP TO PEEK`
                      : 'SECRET ROLE — TAP TO PEEK'}
                  </Text>
                  <View style={styles.inlineStatRow}>
                    <Text style={styles.peekSub}>Keep hidden • </Text>
                    <WoundTokenIcon size={14} />
                    <Text style={styles.peekSub}> {gameState.myWounds}  •  </Text>
                    <BiteTokenIcon size={14} />
                    <Text style={styles.peekSub}> {gameState.myBiteTokens}</Text>
                  </View>
                </View>
              </View>
            )}
          </Pressable>
        )}

        {/* Secret Naughty or Nice Peek Banner (Krampus Expansion) */}
        {gameState.krampusEnabled && gameState.myNonStatus && (
          <Pressable
            onPress={() => {
              hapticLight();
              setNonVisible((v) => !v);
            }}
            style={[
              styles.roleBanner,
              {
                borderColor: '#2EE5E5',
                backgroundColor: nonVisible ? 'rgba(6, 42, 46, 0.94)' : 'rgba(8, 28, 32, 0.88)',
              },
            ]}
          >
            {nonVisible ? (
              <View style={styles.roleOpenRow}>
                <View style={[styles.roleThumbWrap, { borderColor: '#2EE5E5' }]}>
                  <Image
                    source={gameState.myNonStatus === 'nice' ? NON_NICE_IMAGE : NON_NAUGHTY_IMAGE}
                    style={styles.roleCardThumbImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.roleTitle,
                      { color: gameState.myNonStatus === 'nice' ? '#7EF5F5' : '#FF9EAA' },
                    ]}
                  >
                    {gameState.myNonStatus === 'nice' ? 'NICE LIST' : 'NAUGHTY LIST'}
                    {gameState.myNonRevealed ? ' (REVEALED • LOCKED)' : ' (SECRET)'}
                  </Text>
                  <Text style={styles.roleGoal}>
                    {gameState.myNonStatus === 'nice'
                      ? 'If Krampus wins while alive, you win too!'
                      : 'Krampus must kill you to win!'}
                  </Text>
                </View>
                <Text style={styles.peekHint}>Hide</Text>
              </View>
            ) : (
              <View style={styles.roleClosedRow}>
                <View style={[styles.roleClosedBackWrap, { borderColor: '#2EE5E5', backgroundColor: '#009E9E' }]}>
                  <Image
                    source={NON_CARD_BACK_IMAGE}
                    style={styles.roleCardThumbImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.roleClosedText, { color: '#7EF5F5' }]}>
                    {gameState.myNonRevealed
                      ? `NAUGHTY/NICE: ${gameState.myNonStatus.toUpperCase()} (LOCKED)`
                      : 'NAUGHTY OR NICE — TAP TO PEEK'}
                  </Text>
                  <Text style={styles.peekSub}>
                    {gameState.myNonRevealed
                      ? 'Permanently revealed — cannot be moved'
                      : 'Keep hidden from Krampus & other players'}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>
        )}

        {/* Vault + Table Inspector + Status Chips */}
        <View style={styles.statusBar}>
          <Pressable onPress={() => setVaultOpen(true)} style={styles.vaultBtn}>
            <Text style={styles.vaultBtnText}>
              🂠 Face-Down Vault ({gameState.myKeepDown.length})
            </Text>
          </Pressable>
          <Pressable onPress={() => openInspector(null)} style={styles.vaultBtn}>
            <Text style={styles.vaultBtnText}>👁 Inspect Table</Text>
          </Pressable>
          {gameState.roundPeaceCount > 0 && (
            <View style={styles.peaceChip}>
              <Text style={styles.chipText}>🕊 Peace ×{gameState.roundPeaceCount}</Text>
            </View>
          )}
          {gameState.myBiteTokens > 0 && (
            <View style={[styles.biteChip, styles.inlineStatRow]}>
              <BiteTokenIcon size={14} />
              <Text style={styles.chipText}> {gameState.myBiteTokens} Bite</Text>
            </View>
          )}
          {gameState.myUnderTerror && (
            <View style={styles.terrorChip}>
              <Text style={styles.chipText}>😱 Terror</Text>
            </View>
          )}
          {isCursed && (
            <View style={styles.curseChip}>
              <Text style={styles.chipText}>☠️ Cursed</Text>
            </View>
          )}
          {gameState.myMustPlayAttack && (
            <View style={styles.mindChip}>
              <Text style={styles.chipText}>👁 Mind Ctrl</Text>
            </View>
          )}
          {hasWolfVenom && (
            <View style={styles.wolfVenomChip}>
              <Text style={styles.chipText}>🧪 Wolf Venom</Text>
            </View>
          )}
        </View>

        {/* Phase instruction banner */}
        <View style={styles.promptBox}>
          {!gameState.myAlive && !isGhostPlayer ? (
            <Text style={styles.promptSlain}>
              You have been slain. Watch the survivors finish the night...
            </Text>
          ) : isKnockedOut ? (
            <Text style={styles.promptSlain}>
              💤 You are Knocked Out this round — skipping draw, play &amp; reactions...
            </Text>
          ) : gameState.phase === 'daylight_window' ? (
            <Text style={styles.promptText}>Checking Daylight before Selection Phase...</Text>
          ) : gameState.phase === 'select_pick1' ? (
            isPossessed ? (
              <Text style={styles.promptSlain}>
                🕳️ Possessed! {possessedController?.name || 'Another player'} is choosing your cards this round...
              </Text>
            ) : draftLocked ? (
              <View style={styles.lockedRow}>
                <Text style={styles.lockedText}>
                  {isGhostPlayer
                    ? `Ghost card picked (${sealedCount}/${livingCount}) — waiting...`
                    : gameState.myIsZombie
                      ? `1st Zombie card picked (${sealedCount}/${livingCount}) — waiting...`
                      : gameState.myIsKrampus
                        ? `1st Krampus card picked (${sealedCount}/${livingCount}) — waiting...`
                        : gameState.myIsTransformedWolf && !gameState.passLeftTargetName
                          ? `1st Wolf card picked (${sealedCount}/${livingCount}) — waiting to pick 2nd...`
                          : gameState.myIsRisenRevenant
                            ? `1st card picked (${sealedCount}/${livingCount}) — waiting to pick 2nd...`
                            : `1st card picked (${sealedCount}/${livingCount}) — waiting to pass Left...`}
                </Text>
                <Pressable onPress={() => onUnselectDraftPick()} style={styles.unsealBtn}>
                  <Text style={styles.unsealText}>Undo</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.promptText}>
                {isGhostPlayer
                  ? 'GHOST DRAFT: Pick 1 of 2 Ghost cards to play (2nd discarded, no passing)'
                  : gameState.myIsZombie
                    ? 'ZOMBIE DRAFT 1/2: Pick 1 of 3 Zombie cards (no passing — you keep 2 of 3)'
                    : gameState.myIsKrampus
                      ? 'KRAMPUS DRAFT 1/2: Pick 1 of 3 Krampus cards (no passing — you keep 2 of 3)'
                      : gameState.myIsTransformedWolf && !gameState.passLeftTargetName
                        ? 'WOLF DRAFT 1/2: Pick 1 of 3 Wolf cards (solo wolf — no passing)'
                        : gameState.myIsRisenRevenant
                          ? 'REVENANT DRAFT 1/2: Pick 1 of 3 cards (no passing — you keep the other 2)'
                          : `SELECTION 1/2: Keep 1 of 3 cards, pass 2 Left ← to ${gameState.passLeftTargetName || 'neighbor'}`}
              </Text>
            )
          ) : gameState.phase === 'select_pick2' ? (
            isPossessed ? (
              <Text style={styles.promptSlain}>
                🕳️ Possessed! {possessedController?.name || 'Another player'} is choosing your 2nd card...
              </Text>
            ) : isGhostPlayer ? (
              <Text style={styles.promptText}>
                Waiting for living players to finish drafting their 2nd card...
              </Text>
            ) : draftLocked ? (
              <View style={styles.lockedRow}>
                <Text style={styles.lockedText}>
                  2nd card picked ({sealedCount}/{livingCount}) — discarding last...
                </Text>
                <Pressable onPress={() => onUnselectDraftPick()} style={styles.unsealBtn}>
                  <Text style={styles.unsealText}>Undo</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.promptText}>
                {gameState.myIsZombie
                  ? 'ZOMBIE DRAFT 2/2: Pick 1 of your remaining 2 cards (3rd discarded)'
                  : gameState.myIsKrampus
                    ? 'KRAMPUS DRAFT 2/2: Pick 1 of your remaining 2 cards (3rd discarded)'
                    : gameState.myIsRisenRevenant
                      ? 'REVENANT DRAFT 2/2: Pick 1 of your remaining 2 cards (3rd discarded)'
                      : 'SELECTION 2/2: Keep 1 of 2 passed cards (last card discarded)'}
              </Text>
            )
          ) : gameState.phase === 'pre_resolve' ? (
            <Text style={styles.promptText}>Checking Bait / Mob / Vervain triggers...</Text>
          ) : gameState.phase === 'mob_discard' ? (
            <Text style={styles.promptText}>
              MOB! Choose 1 drafted card to discard ({gameState.pendingPromptCount} remaining)...
            </Text>
          ) : gameState.phase === 'play_phase' ? (
            isPossessed ? (
              <Text style={styles.promptSlain}>
                🕳️ Possessed! {possessedController?.name || 'Another player'} is playing your cards this round...
              </Text>
            ) : playLocked ? (
              <View style={styles.lockedRow}>
                <Text style={styles.lockedText}>
                  Cards locked ({sealedCount}/{livingCount}) — awaiting reveal...
                </Text>
                <Pressable onPress={onUnselectPlayCards} style={styles.unsealBtn}>
                  <Text style={styles.unsealText}>Undo</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.promptText}>
                PLAY PHASE: Assign each chosen card to a DIFFERENT living player!
              </Text>
            )
          ) : (
            <Text style={styles.promptText}>
              Resolving round choices
              {gameState.pendingPromptNames && gameState.pendingPromptNames.length > 0
                ? ` — waiting on ${gameState.pendingPromptNames.join(', ')}`
                : ` (${gameState.pendingPromptCount} remaining)`}
              ...
            </Text>
          )}
        </View>

        {/* Players Grid */}
        <Text style={styles.gridLabel}>
          PLAYERS ({sealedCount}/{livingCount} READY)
        </Text>
        <View style={styles.playerGrid}>
          {gameState.players.map((p) => {
            const assignedCardUid = Object.keys(playMap).find((k) => playMap[k] === p.id);
            const assignedCard = assignedCardUid
              ? gameState.myChosenCards.find((c) => c.uid === assignedCardUid)
              : null;
            const targetable = canTargetInPlay(p);
            const showRole = p.revealedRole && (!p.alive || p.roleRevealed || p.isAlly);
            const rDef = showRole && p.revealedRole ? ROLE_DEFS[p.revealedRole] : null;
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  if (targetable) handleTargetPress(p);
                  else openInspector(p.id);
                }}
                onLongPress={() => openInspector(p.id)}
                style={[
                  styles.targetCard,
                  p.isZombie && p.alive && {
                    borderColor: '#8CB84A',
                    borderWidth: 2,
                    backgroundColor: 'rgba(18, 34, 10, 0.92)',
                  },
                  p.isHybrid && p.alive && {
                    borderColor: '#B96CE6',
                    borderWidth: 2,
                    backgroundColor: 'rgba(34, 12, 48, 0.9)',
                  },
                  p.wolfTransformed && !p.isHybrid && !p.isZombie && p.alive && {
                    borderColor: '#4C8CE6',
                    borderWidth: 1.8,
                    backgroundColor: 'rgba(10, 26, 58, 0.9)',
                  },
                  p.isKnownNecromancer && !p.isSelf && p.alive && {
                    borderColor: '#D98E2B',
                    borderWidth: 2,
                    backgroundColor: 'rgba(48, 30, 8, 0.9)',
                  },
                  !p.alive && styles.targetDead,
                  Boolean(assignedCard) && styles.targetSelected,
                  isPlayPhase && !playLocked && usedByOtherCard(p.id) && styles.targetNoSelf,
                ]}
              >
                <View style={styles.targetTop}>
                  <Text style={styles.targetCrest}>{p.isZombie && p.alive ? '🧟' : p.crest}</Text>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={styles.targetName}>
                      {p.name}
                      {p.isSelf ? ' (You)' : ''}
                    </Text>
                    {p.isZombie && p.alive && (
                      <Text style={[styles.allyTag, { color: '#B9E86F', fontSize: 10.5 }]}>
                        🧟 ZOMBIE • 4 WND TO KILL
                      </Text>
                    )}
                    {p.isKnownNecromancer && !p.isSelf && p.alive && (
                      <Text style={[styles.allyTag, { color: '#FFD28A' }]}>
                        💀 NECROMANCER (MASTER)
                      </Text>
                    )}
                    {p.nonStatus && !p.isSelf && p.alive && (
                      <Text
                        style={[
                          styles.allyTag,
                          { color: p.nonStatus === 'nice' ? '#7EF5F5' : '#FF9EAA' },
                        ]}
                      >
                        {p.nonRevealed ? '🔒 ' : '❄️ '}
                        {p.nonStatus === 'nice' ? 'NICE' : 'NAUGHTY'}
                      </Text>
                    )}
                    {p.isAlly && !p.isSelf && p.alive && (
                      <Text style={styles.allyTag}>VAMPIRE ALLY</Text>
                    )}
                    {p.isHybrid && p.alive && (
                      <Text style={[styles.allyTag, { color: '#D89CFF' }]}>
                        🦇🐺 HYBRID (SOLO)
                      </Text>
                    )}
                    {p.wolfTransformed && !p.isHybrid && p.alive && (
                      <Text style={[styles.allyTag, { color: '#7FB6FF' }]}>
                        🐺 WEREWOLF
                      </Text>
                    )}
                    {p.isWolfAlly && !p.wolfTransformed && !p.isSelf && p.alive && (
                      <Text style={[styles.allyTag, { color: '#7FB6FF' }]}>
                        🐺 WOLF ALLY
                      </Text>
                    )}
                    {p.turnedRevealed && p.alive && (
                      <Text style={styles.slainTag}>REVEALED: TURNED</Text>
                    )}
                    {p.roleRevealed && p.alive && !p.isAlly && !p.isZombie && rDef && (
                      <Text style={[styles.allyTag, { color: rDef.accent }]}>
                        REVEALED: {p.curedOriginal ? 'HUMAN (CURED)' : rDef.name.toUpperCase()}
                      </Text>
                    )}
                    {p.knockedOut && p.alive && (
                      <Text style={[styles.allyTag, { color: '#D8DDE6' }]}>💤 KNOCKED OUT</Text>
                    )}
                    {!p.alive && (
                      <Text style={[styles.slainTag, p.isGhost && { color: '#E5E9F0' }]}>
                        {p.isGhost ? '👻 GHOST' : 'SLAIN'}{p.isZombie ? ' • ZOMBIE' : rDef ? ` • ${rDef.name}` : ''}
                      </Text>
                    )}
                  </View>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      openInspector(p.id);
                    }}
                    hitSlop={6}
                    style={styles.eyeBtn}
                  >
                    <Text style={styles.eyeIcon}>👁</Text>
                  </Pressable>
                  {p.alive && (isDraftPhase || isPlayPhase) && (
                    <View
                      style={[
                        styles.sealChip,
                        p.hasSealed ? styles.sealChipDone : styles.sealChipWait,
                      ]}
                    >
                      <Text style={styles.sealChipText}>{p.hasSealed ? '✓' : '…'}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.inlineStatRow}>
                    <WoundTokenIcon size={16} />
                    <Text style={styles.metaTxt}> {p.wounds}</Text>
                  </View>
                  <View style={styles.inlineStatRow}>
                    <BiteTokenIcon size={16} />
                    <Text style={styles.metaTxt}> {p.biteTokens}</Text>
                  </View>
                  <View style={styles.downPill}>
                    <Image
                      source={CARD_BACK_IMAGE}
                      style={styles.miniBackImg}
                      resizeMode="contain"
                    />
                    <Text style={styles.downPillText}>{p.keepDownCount}</Text>
                  </View>
                </View>

                {assignedCard && (
                  <Text style={styles.assignedTag}>
                    → {CARD_DEFS[assignedCard.cardId].name}
                  </Text>
                )}

                {p.roundInstantsReceived.length > 0 && (
                  <View style={styles.keepUpRow}>
                    {p.roundInstantsReceived.map((cid, i) => (
                      <Text key={`ri_${cid}_${i}`} style={styles.instantTag}>
                        {CARD_DEFS[cid]?.glyph} {CARD_DEFS[cid]?.name}
                      </Text>
                    ))}
                  </View>
                )}

                {((p.revealedKeepDown?.length || 0) > 0 || p.keepUp.length > 0) && (
                  <View style={styles.keepUpRow}>
                    {(p.revealedKeepDown || []).map((rk, i) => (
                      <Text key={`rk_${rk}_${i}`} style={styles.revealedKdTag}>
                        👁 {CARD_DEFS[rk]?.name}
                      </Text>
                    ))}
                    {p.keepUp.map((ku, i) => (
                      <Text key={`${ku}_${i}`} style={styles.keepUpTag}>
                        {CARD_DEFS[ku]?.glyph} {CARD_DEFS[ku]?.name}
                      </Text>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {gameState.myLastSentSummary && (
          <Text style={styles.lastSentText}>
            Last round: <Text style={styles.gold}>{gameState.myLastSentSummary.summaryText}</Text>
          </Text>
        )}
      </ScrollView>

      {/* BOTTOM DOCK: Selection Phase OR Play Phase */}
      {canActInDraft && isDraftPhase && (
        <View style={[styles.handDock, { paddingBottom: bottomPad }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.handRow}>
            {gameState.myHand.map((card) => {
              const allowed = draftCardAllowed(card.cardId);
              const chosen = draftUid === card.uid || gameState.myPendingDraftUid === card.uid;
              return (
                <GameCard
                  key={card.uid}
                  cardId={card.cardId}
                  cardUid={card.uid}
                  size="hand"
                  selected={chosen}
                  sealed={gameState.myPendingDraftUid === card.uid}
                  dimmed={!allowed || (draftLocked && gameState.myPendingDraftUid !== card.uid)}
                  onPress={() => handleDraftCardPress(card.uid)}
                />
              );
            })}
          </ScrollView>
          <Pressable
            onPress={handleConfirmDraft}
            disabled={!draftUid || draftLocked}
            style={({ pressed }) => [
              styles.sealBtn,
              draftUid && !draftLocked ? SHADOWS.crimsonGlow : null,
              (!draftUid || draftLocked) && styles.sealBtnDisabled,
              pressed && { transform: [{ scale: 0.985 }] },
            ]}
          >
            <Text style={styles.sealBtnText}>
              {draftLocked
                ? `AWAITING ${livingCount - sealedCount} PLAYER${livingCount - sealedCount === 1 ? '' : 'S'}...`
                : gameState.phase === 'select_pick1'
                  ? isGhostPlayer
                    ? 'KEEP 1 OF 2 GHOST CARDS'
                    : gameState.myIsZombie
                      ? 'KEEP 1ST OF 3 ZOMBIE CARDS'
                      : gameState.myIsRisenRevenant
                        ? 'KEEP 1ST OF 3 CARDS'
                        : 'KEEP 1 CARD & PASS 2 LEFT ←'
                  : 'KEEP 2ND CARD & DISCARD LAST'}
            </Text>
          </Pressable>
        </View>
      )}

      {canActInPlay && isPlayPhase && (
        <View style={[styles.handDock, { paddingBottom: bottomPad }]}>
          <View style={styles.playRow}>
            {gameState.myChosenCards.map((card) => {
              const isActive = activePlayCardUid === card.uid;
              const target = gameState.players.find((p) => p.id === playMap[card.uid]);
              return (
                <View key={card.uid} style={styles.playCardSlot}>
                  <GameCard
                    cardId={card.cardId}
                    cardUid={card.uid}
                    size="hand"
                    selected={isActive && !playLocked}
                    sealed={playLocked}
                    onPress={() => {
                      if (playLocked) return;
                      hapticLight();
                      setActivePlayCardUid(card.uid);
                    }}
                  />
                  <Text numberOfLines={1} style={styles.playTargetLabel}>
                    {target ? `→ ${target.name}` : isActive ? 'Tap a player ↑' : 'Tap to assign'}
                  </Text>
                </View>
              );
            })}
          </View>
          <Pressable
            onPress={handleConfirmPlay}
            disabled={!allPlayAssigned || playLocked}
            style={({ pressed }) => [
              styles.sealBtn,
              allPlayAssigned && !playLocked ? SHADOWS.crimsonGlow : null,
              (!allPlayAssigned || playLocked) && styles.sealBtnDisabled,
              pressed && { transform: [{ scale: 0.985 }] },
            ]}
          >
            <Text style={styles.sealBtnText}>
              {playLocked
                ? `AWAITING ${livingCount - sealedCount} PLAYER${livingCount - sealedCount === 1 ? '' : 'S'}...`
                : allPlayAssigned
                  ? `PLAY ${gameState.myChosenCards.length} CARD${gameState.myChosenCards.length === 1 ? '' : 'S'}`
                  : 'ASSIGN EACH CARD TO A PLAYER'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* ROLE CARD FULL ZOOM */}
      <Modal
        visible={roleZoomOpen && Boolean(myRoleDef?.image)}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleZoomOpen(false)}
      >
        <Pressable style={styles.modalBg} onPress={() => setRoleZoomOpen(false)}>
          {myRoleDef?.image && (
            <Image source={myRoleDef.image} style={styles.roleCardLarge} resizeMode="contain" />
          )}
          <Text style={[styles.peekSub, { marginTop: 10 }]}>Tap anywhere to hide</Text>
        </Pressable>
      </Modal>

      {/* ANYTIME TABLE & PLAYER INSPECTOR MODAL */}
      <TableInspectorModal
        visible={inspectorOpen}
        gameState={gameState}
        focusPlayerId={inspectorPlayerId}
        onClose={() => setInspectorOpen(false)}
      />

      {/* FACE-DOWN VAULT */}
      <Modal visible={vaultOpen} transparent animationType="fade" onRequestClose={() => setVaultOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>YOUR FACE-DOWN VAULT</Text>
            <Text style={styles.modalSub}>Only you can see these Keep-Down cards.</Text>
            {gameState.myKeepDown.length === 0 ? (
              <Text style={styles.emptyVault}>No face-down cards stored yet.</Text>
            ) : (
              <ScrollView horizontal contentContainerStyle={styles.vaultRow}>
                {gameState.myKeepDown.map((c) => (
                  <View key={c.uid} style={{ alignItems: 'center', gap: 4 }}>
                    <GameCard cardId={c.cardId} cardUid={c.uid} size="hand" />
                    {c.revealed && (
                      <Text style={styles.revealedVaultLabel}>REVEALED</Text>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={styles.modalActions}>
              {hasFruitCake && !isCursed && !hasSpoiledNog && onUseFruitCake && (gameState.myWounds > 0 || gameState.myBiteTokens > 0) && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onUseFruitCake();
                    setVaultOpen(false);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="fruit_cake" width={40} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>EAT FRUIT CAKE</Text>
                    <Text style={styles.cardActionSub}>Remove 1 Wound or Bite token</Text>
                  </View>
                </Pressable>
              )}
              {hasWolfsbane && hasWolfVenom && onUseWolfsbane && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onUseWolfsbane();
                    setVaultOpen(false);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn, { borderColor: '#A98CD9' }]}
                >
                  <CardThumb cardId="wolfsbane" width={40} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>USE WOLFSBANE</Text>
                    <Text style={styles.cardActionSub}>Remove Wolf Venom (restore healing &amp; defenses)</Text>
                  </View>
                </Pressable>
              )}
              {hasFeed && gameState.myWounds > 0 && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    setVaultOpen(false);
                    setFeedPickerOpen(true);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="feed" width={40} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>USE FEED</Text>
                    <Text style={styles.cardActionSub}>Transfer 1 Wound to another player</Text>
                  </View>
                </Pressable>
              )}
              {hasVervain && isCursed && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    onUseVervainCurse();
                    setVaultOpen(false);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="vervain" width={40} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>BURN VERVAIN</Text>
                    <Text style={styles.cardActionSub}>Remove your Curse card</Text>
                  </View>
                </Pressable>
              )}
              {hasCrossOrBible && isHaunted && onRemoveStatusWithHoly && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    onRemoveStatusWithHoly('haunted');
                    setVaultOpen(false);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb
                    cardId="haunted"
                    cardUid={gameState.myKeepUp.find((c) => c.cardId === 'haunted')?.uid}
                    width={40}
                  />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>REMOVE HAUNTED</Text>
                    <Text style={styles.cardActionSub}>Discard Cross or Bible</Text>
                  </View>
                </Pressable>
              )}
              {hasCrossOrBible && hasVengeance && onRemoveStatusWithHoly && gameState.myAlive && !isKnockedOut && (
                <Pressable
                  onPress={() => {
                    onRemoveStatusWithHoly('vengeance');
                    setVaultOpen(false);
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="vengeance" width={40} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>REMOVE VENGEANCE</Text>
                    <Text style={styles.cardActionSub}>Discard Cross or Bible</Text>
                  </View>
                </Pressable>
              )}
              <Pressable onPress={() => setVaultOpen(false)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>CLOSE</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* POSSESSION DRAFT MODAL (choose a possessed player's drafted card!) */}
      <Modal
        visible={
          isDraftPhase &&
          controllerOwnDraftDone &&
          Boolean(gameState.possessedTargets && gameState.possessedTargets.length > 0) &&
          !inspectorOpen &&
          !hasOverlayActive &&
          !activePrompt
        }
        transparent
        animationType="fade"
      >
        <View style={styles.modalBg}>
          {gameState.possessedTargets?.[0] && (() => {
            const pt = gameState.possessedTargets[0];
            const ptHand = pt.hand || [];
            const alreadyAttack = pt.chosenCards.some(
              (c) => c.cardId === 'wound' || c.cardId === 'bite'
            );
            const allowedCard = (cardId: string) => {
              if (gameState.phase !== 'select_pick2' || !pt.mustPlayAttack || alreadyAttack) {
                return true;
              }
              return cardId === 'wound' || cardId === 'bite';
            };
            return (
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>
                  POSSESSION — {pt.name.toUpperCase()} ({gameState.phase === 'select_pick1' ? '1/2' : '2/2'})
                </Text>
                <CardThumb
                  cardId="possession"
                  cardUid={pt.possessionCardUid || undefined}
                  width={64}
                />
                <Text style={styles.modalSub}>
                  You control {pt.crest} {pt.name}’s entire turn! Pick which card they keep:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vaultRow}>
                  {ptHand.map((c) => {
                    const allowed = allowedCard(c.cardId);
                    const picked = possessedDraftUid === c.uid;
                    return (
                      <GameCard
                        key={c.uid}
                        cardId={c.cardId}
                        cardUid={c.uid}
                        size="hand"
                        selected={picked}
                        dimmed={!allowed}
                        onPress={() => {
                          if (!allowed) return;
                          hapticLight();
                          setPossessedDraftUid(c.uid);
                        }}
                      />
                    );
                  })}
                </ScrollView>
                <View style={styles.modalActions}>
                  <Pressable
                    disabled={!possessedDraftUid}
                    onPress={() => {
                      if (!possessedDraftUid) return;
                      playCardFlick();
                      onSubmitDraftPick(possessedDraftUid, pt.id);
                      setPossessedDraftUid(null);
                    }}
                    style={[styles.actionBtn, !possessedDraftUid && { opacity: 0.42 }]}
                  >
                    <Text style={styles.actionBtnText}>
                      {gameState.phase === 'select_pick1'
                        ? `KEEP 1 FOR ${pt.name.toUpperCase()}`
                        : `KEEP 2ND FOR ${pt.name.toUpperCase()}`}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => openInspector(null)} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>👁 INSPECT TABLE</Text>
                  </Pressable>
                </View>
              </View>
            );
          })()}
        </View>
      </Modal>

      {/* POSSESSION CONTROLLER MODAL (play a possessed player's cards!) */}
      <Modal
        visible={
          isPlayPhase &&
          controllerOwnPlayDone &&
          Boolean(gameState.possessedTargets && gameState.possessedTargets.length > 0) &&
          !inspectorOpen &&
          !hasOverlayActive &&
          !activePrompt &&
          !gameState.myCanPreResolve &&
          !gameState.myCanPlayDaylight
        }
        transparent
        animationType="fade"
      >
        <View style={styles.modalBg}>
          {gameState.possessedTargets?.[0] && (() => {
            const pt = gameState.possessedTargets[0];
            const allAssigned =
              pt.chosenCards.length > 0 &&
              pt.chosenCards.every((c) => Boolean(possessedTargetPick[c.uid]));
            const living = gameState.players.filter((p) => p.alive);
            return (
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>POSSESSION — {pt.name.toUpperCase()}</Text>
                <CardThumb
                  cardId="possession"
                  cardUid={pt.possessionCardUid || undefined}
                  width={64}
                />
                <Text style={styles.modalSub}>
                  You control {pt.crest} {pt.name} this round! Assign each card to a different living player:
                </Text>
                <ScrollView style={styles.promptScroll} contentContainerStyle={styles.choiceList}>
                  {pt.chosenCards.map((c) => {
                    const selectedTid = possessedTargetPick[c.uid];
                    return (
                      <View key={c.uid} style={{ gap: 6, width: '100%' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <CardThumb cardId={c.cardId} cardUid={c.uid} width={44} />
                          <Text style={styles.cardActionTitle}>
                            {CARD_DEFS[c.cardId]?.name}
                            {selectedTid
                              ? ` → ${living.find((p) => p.id === selectedTid)?.name || ''}`
                              : ''}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          {living.map((p) => {
                            const usedOther = Object.entries(possessedTargetPick).some(
                              ([uid, tid]) => uid !== c.uid && tid === p.id
                            );
                            const isPicked = selectedTid === p.id;
                            return (
                              <Pressable
                                key={`${c.uid}_${p.id}`}
                                disabled={usedOther}
                                onPress={() => {
                                  playCardFlick();
                                  setPossessedTargetPick((prev) => ({ ...prev, [c.uid]: p.id }));
                                }}
                                style={[
                                  styles.vaultBtn,
                                  isPicked && { borderColor: COLORS.goldBright, backgroundColor: COLORS.crimson },
                                  usedOther && { opacity: 0.35 },
                                ]}
                              >
                                <Text style={styles.vaultBtnText}>
                                  {p.crest} {p.name}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
                <View style={styles.modalActions}>
                  <Pressable
                    disabled={!allAssigned}
                    onPress={() => {
                      playCardFlick();
                      const assigns = pt.chosenCards.map((c) => ({
                        cardUid: c.uid,
                        targetId: possessedTargetPick[c.uid],
                      }));
                      onSubmitPlayCards(assigns, pt.id);
                      setPossessedTargetPick({});
                    }}
                    style={[styles.actionBtn, !allAssigned && { opacity: 0.42 }]}
                  >
                    <Text style={styles.actionBtnText}>
                      SUBMIT {pt.name.toUpperCase()}’S PLAY
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => openInspector(null)} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>👁 INSPECT TABLE</Text>
                  </Pressable>
                </View>
              </View>
            );
          })()}
        </View>
      </Modal>

      {/* FEED TARGET PICKER */}
      <Modal visible={feedPickerOpen} transparent animationType="fade" onRequestClose={() => setFeedPickerOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>FEED — TRANSFER 1 WOUND</Text>
            <CardThumb cardId="feed" width={78} />
            <Text style={styles.modalSub}>Cannot kill; target may exceed 3 wounds.</Text>
            <View style={styles.choiceList}>
              {gameState.players
                .filter((p) => p.alive && !p.isSelf)
                .map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => {
                      onUseFeed(p.id);
                      setFeedPickerOpen(false);
                    }}
                    style={styles.choiceBtn}
                  >
                    <View style={styles.inlineStatRow}>
                      <Text style={styles.choiceBtnText}>{p.crest} {p.name} (</Text>
                      <WoundTokenIcon size={14} />
                      <Text style={styles.choiceBtnText}> {p.wounds})</Text>
                    </View>
                  </Pressable>
                ))}
            </View>
            <Pressable onPress={() => setFeedPickerOpen(false)} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>CANCEL</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* DAYLIGHT WINDOW (yields cleanly while Table Inspector or overlay is open) */}
      <Modal visible={gameState.myCanPlayDaylight && !inspectorOpen && !hasOverlayActive} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>DAYLIGHT WINDOW</Text>
            <GameCard cardId="daylight" size="hand" />
            <Text style={styles.modalSub}>
              Discard Daylight before the Selection Phase to block ALL Bite, Turned & Mist Form cards this round?
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => {
                  playCardFlick();
                  onPlayDaylight();
                }}
                style={styles.actionBtn}
              >
                <Text style={styles.actionBtnText}>PLAY DAYLIGHT</Text>
              </Pressable>
              <Pressable onPress={() => openInspector(null)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>👁 INSPECT TABLE</Text>
              </Pressable>
              <Pressable onPress={onSkipDaylight} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>KEEP FACE-DOWN</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* UNIFIED PRE-RESOLVE & REACTIVE PROMPT MODAL (single Modal prevents iOS dropping Horror/Hallucination swap!) */}
      <Modal
        visible={
          (Boolean(activePrompt) || gameState.myCanPreResolve) &&
          !inspectorOpen &&
          !hasOverlayActive
        }
        transparent
        animationType="fade"
      >
        <View style={styles.modalBg}>
          {!activePrompt && gameState.myCanPreResolve && (
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>AFTER SELECTION TRIGGERS</Text>
            <Text style={styles.modalSub}>
              Discard a Keep-Down card before the Play Phase begins?
            </Text>
            <ScrollView style={styles.promptScroll} contentContainerStyle={styles.modalActions}>
              {hasBait && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('bait');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="bait" width={54} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>PLAY BAIT</Text>
                    <Text style={styles.cardActionSub}>Attract all Bites this round</Text>
                  </View>
                </Pressable>
              )}
              {hasMob && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('mob');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="mob" width={54} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>PLAY MOB</Text>
                    <Text style={styles.cardActionSub}>Force all players to discard down to 1 card</Text>
                  </View>
                </Pressable>
              )}
              {hasVervain && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('vervain_round');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="vervain" width={54} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>PLAY VERVAIN</Text>
                    <Text style={styles.cardActionSub}>Block Bites & discard Mind Control</Text>
                  </View>
                </Pressable>
              )}
              {hasVervain && isCursed && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('vervain_curse');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb cardId="vervain" width={54} />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>BURN VERVAIN</Text>
                    <Text style={styles.cardActionSub}>Remove your Curse card</Text>
                  </View>
                </Pressable>
              )}
              {hasHallucination && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('hallucination');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb
                    cardId="hallucination"
                    cardUid={gameState.myKeepDown.find((c) => c.cardId === 'hallucination')?.uid}
                    width={54}
                  />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>PLAY HALLUCINATION</Text>
                    <Text style={styles.cardActionSub}>Swap 2 players’ chosen hands</Text>
                  </View>
                </Pressable>
              )}
              {hasHorror && (
                <Pressable
                  onPress={() => {
                    playCardFlick();
                    onTriggerKeepDown('horror');
                  }}
                  style={[styles.actionBtn, styles.cardActionBtn]}
                >
                  <CardThumb
                    cardId="horror"
                    cardUid={gameState.myKeepDown.find((c) => c.cardId === 'horror')?.uid}
                    width={54}
                  />
                  <View style={styles.cardActionTextCol}>
                    <Text style={styles.cardActionTitle}>PLAY HORROR</Text>
                    <Text style={styles.cardActionSub}>Force 1 player to discard their hand</Text>
                  </View>
                </Pressable>
              )}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable onPress={() => openInspector(null)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>👁 INSPECT TABLE</Text>
              </Pressable>
              <Pressable onPress={onSkipPreResolve} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>CONTINUE TO PLAY PHASE</Text>
              </Pressable>
            </View>
          </View>
          )}

          {activePrompt && (
            <View style={styles.modalCard}>
              {activePrompt.possessedTargetName && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: activePrompt.possessionCardUid?.startsWith('ghost_')
                      ? '#E5E9F0'
                      : '#3FA865',
                    backgroundColor: 'rgba(10, 4, 8, 0.72)',
                    marginBottom: 4,
                  }}
                >
                  <CardThumb
                    cardId="possession"
                    cardUid={activePrompt.possessionCardUid || undefined}
                    width={30}
                  />
                  <Text
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 10.5,
                      letterSpacing: 1,
                      color: activePrompt.possessionCardUid?.startsWith('ghost_')
                        ? '#E5E9F0'
                        : '#7CE2A0',
                    }}
                  >
                    POSSESSION — FOR {activePrompt.possessedTargetName.toUpperCase()}
                  </Text>
                </View>
              )}
              <Text style={styles.modalTitle}>{activePrompt.title}</Text>
              {promptHeaderCardId && (
                <CardThumb
                  cardId={promptHeaderCardId}
                  cardUid={activePrompt.sourceCardUid || undefined}
                  width={
                    activePrompt.type === 'choose_revolver_target' ||
                    activePrompt.type === 'choose_crossbow_target'
                      ? 76
                      : 84
                  }
                />
              )}
              <Text style={styles.modalSub}>{activePrompt.subtitle}</Text>

              <Pressable onPress={() => openInspector(null)} style={styles.inspectInlineBtn}>
                <Text style={styles.inspectInlineText}>
                  👁 INSPECT TABLE{gameState.roundPeaceCount > 0 ? ` (🕊 PEACE ×${gameState.roundPeaceCount})` : ''}
                </Text>
              </Pressable>

              {(activePrompt.type === 'choose_revolver_target' ||
                activePrompt.type === 'choose_crossbow_target') && (
                <View style={{ width: '100%', gap: 8 }}>
                  {activePrompt.type === 'choose_revolver_target' &&
                    hasSilverBullet &&
                    activePrompt.playerId === gameState.viewerId && (
                      <Pressable
                        onPress={() => {
                          hapticLight();
                          setUseSilverBullet((v) => !v);
                        }}
                        style={[
                          styles.choiceBtn,
                          {
                            flexDirection: 'row',
                            justifyContent: 'center',
                            gap: 8,
                            borderColor: useSilverBullet ? '#98C4FF' : COLORS.goldHairline,
                            backgroundColor: useSilverBullet
                              ? 'rgba(30, 92, 194, 0.55)'
                              : 'rgba(18, 28, 48, 0.72)',
                          },
                        ]}
                      >
                        <Text style={styles.choiceBtnText}>
                          {useSilverBullet ? '☑ SILVER BULLET LOADED (LETHAL TO WOLF 3+)' : '☐ ATTACH SILVER BULLET'}
                        </Text>
                      </Pressable>
                    )}
                  <ScrollView style={{ maxHeight: 240, width: '100%' }}>
                    <View style={styles.choiceList}>
                      {gameState.players
                        .filter((p) => p.alive)
                        .map((p) => (
                          <Pressable
                            key={p.id}
                            onPress={() =>
                              onSubmitChoice(
                                activePrompt.id,
                                activePrompt.type === 'choose_revolver_target' && useSilverBullet
                                  ? { targetId: p.id, useSilverBullet: true }
                                  : { targetId: p.id }
                              )
                            }
                            style={styles.choiceBtn}
                          >
                            <View style={styles.inlineStatRow}>
                              <Text style={styles.choiceBtnText}>
                                {p.crest} {p.name}
                                {p.isSelf ? ' (You)' : ''} •{' '}
                              </Text>
                              <WoundTokenIcon size={14} />
                              <Text style={styles.choiceBtnText}> {p.wounds}</Text>
                            </View>
                          </Pressable>
                        ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              {activePrompt.type === 'choose_eclipse' && (
                <View style={styles.choiceList}>
                  {activePrompt.options?.[0] && (
                    <Pressable
                      onPress={() => {
                        playCardFlick();
                        onSubmitChoice(activePrompt.id, { cardUid: activePrompt.options![0].uid });
                      }}
                      style={styles.actionBtn}
                    >
                      <Text style={styles.actionBtnText}>DISCARD ECLIPSE (BLOCK DAYLIGHT)</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => onSubmitChoice(activePrompt.id, { skip: true })}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>ALLOW DAYLIGHT</Text>
                  </Pressable>
                </View>
              )}

              {(activePrompt.type === 'choose_blood_lust_target' ||
                activePrompt.type === 'choose_horror_target' ||
                activePrompt.type === 'choose_seeing_things_target' ||
                activePrompt.type === 'choose_protect_target' ||
                activePrompt.type === 'choose_loyalty_target' ||
                activePrompt.type === 'choose_eye_for_an_eye_target' ||
                activePrompt.type === 'choose_mistletoe_target' ||
                activePrompt.type === 'choose_ruten_target' ||
                activePrompt.type === 'choose_snowball_target' ||
                activePrompt.type === 'choose_cracker_target') && (
                <View style={{ width: '100%', gap: 8 }}>
                  <ScrollView style={{ maxHeight: 240, width: '100%' }}>
                    <View style={styles.choiceList}>
                      {gameState.players
                        .filter(
                          (p) =>
                            activePrompt.type === 'choose_protect_target' ||
                            activePrompt.type === 'choose_loyalty_target' ||
                            activePrompt.type === 'choose_mistletoe_target' ||
                            activePrompt.type === 'choose_ruten_target' ||
                            activePrompt.type === 'choose_snowball_target' ||
                            activePrompt.type === 'choose_cracker_target'
                              ? Boolean(activePrompt.options?.some((o) => o.uid === p.id))
                              : p.alive &&
                                ((activePrompt.type !== 'choose_blood_lust_target' &&
                                  activePrompt.type !== 'choose_seeing_things_target' &&
                                  activePrompt.type !== 'choose_eye_for_an_eye_target') ||
                                  p.id !== activePrompt.playerId)
                        )
                        .map((p) => (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              playCardFlick();
                              onSubmitChoice(activePrompt.id, { targetId: p.id });
                            }}
                            style={styles.choiceBtn}
                          >
                            <View style={styles.inlineStatRow}>
                              <Text style={styles.choiceBtnText}>
                                {p.crest} {p.name}
                                {p.isSelf ? ' (You)' : ''} •{' '}
                              </Text>
                              <WoundTokenIcon size={14} />
                              <Text style={styles.choiceBtnText}> {p.wounds}</Text>
                            </View>
                          </Pressable>
                        ))}
                    </View>
                  </ScrollView>
                  {activePrompt.type === 'choose_loyalty_target' && (
                    <Pressable
                      onPress={() => onSubmitChoice(activePrompt.id, { skip: true })}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>DECLINE (KEEP LOYALTY)</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {activePrompt.type === 'choose_christmas_spirit' && (
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => {
                      playCardFlick();
                      onSubmitChoice(activePrompt.id, { choiceMode: 'take_wounds' });
                    }}
                    style={styles.actionBtn}
                  >
                    <Text style={styles.actionBtnText}>TAKE 2 WOUNDS</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      playCardFlick();
                      onSubmitChoice(activePrompt.id, { choiceMode: 'reveal_non' });
                    }}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>REVEAL NAUGHTY / NICE CARD</Text>
                  </Pressable>
                </View>
              )}

              {activePrompt.type === 'choose_gift_action' && (
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => {
                      playCardFlick();
                      onSubmitChoice(activePrompt.id, { choiceMode: 'heal' });
                    }}
                    style={styles.actionBtn}
                  >
                    <Text style={styles.actionBtnText}>REMOVE 1 WOUND</Text>
                  </Pressable>
                  <Text style={[styles.modalSub, { marginTop: 4 }]}>OR wound another player:</Text>
                  <ScrollView style={{ maxHeight: 170, width: '100%' }}>
                    <View style={styles.choiceList}>
                      {gameState.players
                        .filter((p) => p.alive && p.id !== activePrompt.playerId)
                        .map((p) => (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              playCardFlick();
                              onSubmitChoice(activePrompt.id, { choiceMode: 'wound', targetId: p.id });
                            }}
                            style={styles.choiceBtn}
                          >
                            <Text style={styles.choiceBtnText}>
                              {p.crest} {p.name} • {p.wounds} Wnd
                            </Text>
                          </Pressable>
                        ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              {activePrompt.type === 'choose_pud_action' && (
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => {
                      playCardFlick();
                      onSubmitChoice(activePrompt.id, { choiceMode: 'reveal_role' });
                    }}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>REVEAL YOUR ROLE CARD</Text>
                  </Pressable>
                  {gameState.myWounds > 0 && (
                    <>
                      <Text style={[styles.modalSub, { marginTop: 4 }]}>OR give 1 wound to:</Text>
                      <ScrollView style={{ maxHeight: 170, width: '100%' }}>
                        <View style={styles.choiceList}>
                          {gameState.players
                            .filter((p) => p.alive && p.id !== activePrompt.playerId)
                            .map((p) => (
                              <Pressable
                                key={p.id}
                                onPress={() => {
                                  playCardFlick();
                                  onSubmitChoice(activePrompt.id, { choiceMode: 'give_wound', targetId: p.id });
                                }}
                                style={styles.choiceBtn}
                              >
                                <Text style={styles.choiceBtnText}>
                                  {p.crest} {p.name} • {p.wounds} Wnd
                                </Text>
                              </Pressable>
                            ))}
                        </View>
                      </ScrollView>
                    </>
                  )}
                </View>
              )}

              {(activePrompt.type === 'choose_hallucination_targets' ||
                activePrompt.type === 'choose_rage_targets') && (
                <View style={styles.choiceList}>
                  <ScrollView style={{ maxHeight: 220, width: '100%' }}>
                    <View style={styles.choiceList}>
                      {gameState.players
                        .filter((p) => p.alive)
                        .map((p) => {
                          const picked = multiTargets.includes(p.id);
                          return (
                            <Pressable
                              key={p.id}
                              onPress={() => {
                                hapticLight();
                                setMultiTargets((prev) =>
                                  prev.includes(p.id)
                                    ? prev.filter((id) => id !== p.id)
                                    : prev.length < 2
                                      ? [...prev, p.id]
                                      : [prev[1], p.id]
                                );
                              }}
                              style={[
                                styles.choiceBtn,
                                picked && { borderColor: COLORS.goldBright, backgroundColor: 'rgba(139, 18, 40, 0.45)' },
                              ]}
                            >
                              <Text style={styles.choiceBtnText}>
                                {picked ? '✓ ' : ''}
                                {p.crest} {p.name}
                                {p.isSelf ? ' (You)' : ''}
                              </Text>
                            </Pressable>
                          );
                        })}
                    </View>
                  </ScrollView>
                  <Pressable
                    disabled={multiTargets.length !== 2}
                    onPress={() => {
                      playCardFlick();
                      onSubmitChoice(activePrompt.id, { targetIds: multiTargets });
                      setMultiTargets([]);
                    }}
                    style={[styles.actionBtn, multiTargets.length !== 2 && { opacity: 0.45 }]}
                  >
                    <Text style={styles.actionBtnText}>
                      {activePrompt.type === 'choose_rage_targets'
                        ? `CONFIRM 2 WOUND TARGETS (${multiTargets.length}/2)`
                        : `SWAP 2 HANDS (${multiTargets.length}/2)`}
                    </Text>
                  </Pressable>
                </View>
              )}

              {activePrompt.type === 'choose_feed_save' && (
                <View style={styles.choiceList}>
                  <ScrollView style={{ maxHeight: 240, width: '100%' }}>
                    <View style={styles.choiceList}>
                      {gameState.players
                        .filter((p) => p.alive && p.id !== activePrompt.playerId)
                        .map((p) => (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              playCardFlick();
                              onSubmitChoice(activePrompt.id, { targetId: p.id });
                            }}
                            style={styles.choiceBtn}
                          >
                            <View style={styles.inlineStatRow}>
                              <Text style={styles.choiceBtnText}>
                                {p.crest} {p.name} •{' '}
                              </Text>
                              <WoundTokenIcon size={14} />
                              <Text style={styles.choiceBtnText}> {p.wounds}</Text>
                            </View>
                          </Pressable>
                        ))}
                    </View>
                  </ScrollView>
                  <Pressable
                    onPress={() => onSubmitChoice(activePrompt.id, { skip: true })}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>DECLINE (KEEP FEED)</Text>
                  </Pressable>
                </View>
              )}

              {activePrompt.type === 'choose_heal_type' && (
                <View style={styles.choiceList}>
                  <Pressable
                    onPress={() => onSubmitChoice(activePrompt.id, { healTarget: 'wound' })}
                    style={styles.choiceBtn}
                  >
                    <View style={styles.inlineStatRow}>
                      <WoundTokenIcon size={20} />
                      <Text style={styles.choiceBtnText}>
                        {'  '}Remove / Prevent 1 Wound
                        {activePrompt.healMeta ? ` (${activePrompt.healMeta.availWounds})` : ''}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => onSubmitChoice(activePrompt.id, { healTarget: 'bite' })}
                    style={styles.choiceBtn}
                  >
                    <View style={styles.inlineStatRow}>
                      <BiteTokenIcon size={20} />
                      <Text style={styles.choiceBtnText}>
                        {'  '}Remove / Prevent 1 Bite
                        {activePrompt.healMeta ? ` (${activePrompt.healMeta.availBites})` : ''}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              )}

              {activePrompt.type === 'choose_wolfsbane_block' && (
                <View style={styles.modalActions}>
                  {activePrompt.options?.[0] && (
                    <Pressable
                      onPress={() => {
                        playCardFlick();
                        onSubmitChoice(activePrompt.id, { cardUid: activePrompt.options![0].uid });
                      }}
                      style={[styles.actionBtn, { borderColor: '#A98CD9' }]}
                    >
                      <Text style={styles.actionBtnText}>DISCARD WOLFSBANE (BLOCK WOLF BITE)</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => onSubmitChoice(activePrompt.id, { skip: true })}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>TAKE THE WOLF BITE</Text>
                  </Pressable>
                </View>
              )}

              {(activePrompt.type === 'discard_keep_down' ||
                activePrompt.type === 'choose_mob_discard' ||
                activePrompt.type === 'choose_fright_discard' ||
                activePrompt.type === 'suspicion_flip' ||
                activePrompt.type === 'choose_defense') && (
                <View style={styles.choiceList}>
                  <ScrollView style={styles.promptScroll} contentContainerStyle={styles.choiceList}>
                    {activePrompt.options?.map((opt) => {
                      const optDef = CARD_DEFS[opt.cardId];
                      return (
                        <Pressable
                          key={opt.uid}
                          onPress={() => {
                            playCardFlick();
                            onSubmitChoice(activePrompt.id, { cardUid: opt.uid });
                          }}
                          style={[styles.choiceBtn, styles.cardActionBtn]}
                        >
                          <CardThumb cardId={opt.cardId} cardUid={opt.uid} width={54} />
                          <View style={styles.cardActionTextCol}>
                            <Text style={styles.cardChoiceTitle}>
                              {optDef?.name}
                            </Text>
                            <Text style={styles.cardChoiceBadge}>
                              {optDef?.badge}
                            </Text>
                            <Text style={styles.cardActionSub} numberOfLines={2}>
                              {optDef?.summary}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                    {activePrompt.type === 'suspicion_flip' && activePrompt.canFlipRole && (
                      <Pressable
                        onPress={() => onSubmitChoice(activePrompt.id, { flipRole: true })}
                        style={[
                          styles.actionBtn,
                          myRoleDef?.image && !gameState.myIsTurned ? styles.cardActionBtn : null,
                        ]}
                      >
                        {myRoleDef?.image && !gameState.myIsTurned && (
                          <View style={[styles.promptCardThumbWrap, { width: 54, height: 74, borderColor: myRoleDef.accent }]}>
                            <Image
                              source={myRoleDef.image}
                              style={styles.roleCardThumbImg}
                              resizeMode="contain"
                            />
                          </View>
                        )}
                        <View style={styles.cardActionTextCol}>
                          <Text
                            style={
                              myRoleDef?.image && !gameState.myIsTurned
                                ? styles.cardActionTitle
                                : styles.actionBtnText
                            }
                          >
                            FLIP MY ROLE CARD FACE-UP
                          </Text>
                        </View>
                      </Pressable>
                    )}
                  </ScrollView>
                  {activePrompt.type === 'choose_defense' && (
                    <Pressable
                      onPress={() => onSubmitChoice(activePrompt.id, { skip: true })}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>TAKE THE HIT (SAVE CARDS)</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 48,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
  },
  hudBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    backgroundColor: 'rgba(10, 4, 8, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudBtnText: { fontFamily: FONTS.display, fontSize: 13, color: COLORS.goldBright },
  hudCenter: { alignItems: 'center', flex: 1 },
  brandText: { fontFamily: FONTS.display, fontSize: 18, letterSpacing: 5, paddingLeft: 5, color: COLORS.goldBright },
  roundText: { fontFamily: FONTS.displayRegular, fontSize: 9.5, letterSpacing: 1.1, color: COLORS.parchmentSoft },
  hudRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(212, 175, 55, 0.16)', borderWidth: 1, borderColor: COLORS.gold },
  timerUrgent: { backgroundColor: 'rgba(184, 29, 56, 0.55)', borderColor: '#FF8A98' },
  timerBadgeText: { fontFamily: FONTS.display, fontSize: 11, color: COLORS.parchment },
  scroll: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 16, gap: 9 },
  daylightBanner: { backgroundColor: 'rgba(240, 207, 107, 0.2)', borderWidth: 1, borderColor: COLORS.goldBright, borderRadius: 10, padding: 8, alignItems: 'center' },
  daylightText: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.goldBright },
  zombieBanner: {
    backgroundColor: 'rgba(10, 18, 6, 0.96)',
    borderWidth: 2,
    borderColor: '#8CB84A',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 4,
  },
  zombieBannerTitle: {
    fontFamily: FONTS.display,
    fontSize: 17,
    letterSpacing: 1.8,
    color: '#B9E86F',
    textAlign: 'center',
  },
  zombieBannerSub: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    color: '#DCEBC2',
    textAlign: 'center',
  },
  zombieMasterPill: {
    marginTop: 4,
    backgroundColor: 'rgba(217, 142, 43, 0.22)',
    borderWidth: 1,
    borderColor: '#D98E2B',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  zombieMasterText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    letterSpacing: 1,
    color: '#FFD28A',
  },
  zombieMasterHidden: {
    marginTop: 2,
    fontFamily: FONTS.bodyItalic,
    fontSize: 12,
    color: '#A9B896',
    textAlign: 'center',
  },
  hybridBanner: {
    backgroundColor: 'rgba(28, 10, 40, 0.95)',
    borderWidth: 2,
    borderColor: '#B96CE6',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 5,
  },
  hybridBannerTitle: {
    fontFamily: FONTS.display,
    fontSize: 15,
    letterSpacing: 1.5,
    color: '#E2B3FF',
    textAlign: 'center',
  },
  hybridBannerSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: '#EAD7F7',
    textAlign: 'center',
  },
  hybridDeckRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    width: '100%',
  },
  hybridDeckBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(185, 108, 230, 0.45)',
    backgroundColor: 'rgba(10, 4, 16, 0.72)',
    alignItems: 'center',
  },
  hybridDeckBtnActive: {
    borderColor: '#E2B3FF',
    backgroundColor: '#6D2D96',
  },
  hybridDeckBtnText: {
    fontFamily: FONTS.display,
    fontSize: 10,
    letterSpacing: 0.9,
    color: '#CBA2E8',
  },
  wolfVenomChip: {
    backgroundColor: 'rgba(30, 82, 168, 0.35)',
    borderWidth: 1,
    borderColor: '#4C8CE6',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleBanner: { borderWidth: 1.3, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 },
  roleBannerHidden: { backgroundColor: 'rgba(28, 12, 22, 0.92)', borderColor: COLORS.goldHairline },
  roleClosedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  roleClosedBackWrap: {
    width: 40,
    height: 55,
    borderRadius: 6,
    borderWidth: 1.2,
    borderColor: COLORS.gold,
    backgroundColor: '#3A0308',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleClosedText: { fontFamily: FONTS.display, fontSize: 11.5, letterSpacing: 1.2, color: COLORS.goldBright },
  peekSub: { fontFamily: FONTS.bodyItalic, fontSize: 13, color: COLORS.parchmentDim },
  roleOpenRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roleThumbWrap: {
    width: 50,
    height: 68,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.gold,
    backgroundColor: '#050203',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardThumbImg: { width: '100%', height: '100%' },
  roleCardLarge: { width: 320, height: 436, borderRadius: 14 },
  roleEmoji: { fontSize: 25 },
  roleTitle: { fontFamily: FONTS.display, fontSize: 11.5, letterSpacing: 0.7 },
  roleGoal: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.parchmentSoft, lineHeight: 16 },
  allyNote: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.goldBright, marginTop: 2 },
  peekHint: { fontFamily: FONTS.display, fontSize: 9.5, color: COLORS.parchmentDim },
  statusBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  vaultBtn: { backgroundColor: 'rgba(40, 16, 28, 0.92)', borderWidth: 1, borderColor: COLORS.goldHairline, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  vaultBtnText: { fontFamily: FONTS.display, fontSize: 10, color: COLORS.goldBright },
  biteChip: { backgroundColor: 'rgba(209, 31, 62, 0.28)', borderWidth: 1, borderColor: '#E0344E', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  terrorChip: { backgroundColor: 'rgba(224, 103, 59, 0.28)', borderWidth: 1, borderColor: '#E0673B', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  curseChip: { backgroundColor: 'rgba(89, 166, 127, 0.26)', borderWidth: 1, borderColor: '#59A67F', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  mindChip: { backgroundColor: 'rgba(196, 104, 75, 0.3)', borderWidth: 1, borderColor: '#C4684B', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  peaceChip: { backgroundColor: 'rgba(130, 199, 126, 0.24)', borderWidth: 1, borderColor: '#82C77E', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  chipText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.parchment },
  promptBox: { backgroundColor: 'rgba(139, 18, 40, 0.18)', borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.28)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' },
  promptText: { fontFamily: FONTS.bodyBold, fontSize: 14.5, color: COLORS.parchment, textAlign: 'center' },
  promptSlain: { fontFamily: FONTS.bodyItalic, fontSize: 15, color: COLORS.danger, textAlign: 'center' },
  lockedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lockedText: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.parchment, flexShrink: 1 },
  unsealBtn: { borderLeftWidth: 1, borderLeftColor: COLORS.goldDim, paddingLeft: 10 },
  unsealText: { fontFamily: FONTS.display, fontSize: 10.5, color: COLORS.goldBright },
  gridLabel: { fontFamily: FONTS.display, fontSize: 10.5, letterSpacing: 1.5, color: COLORS.gold },
  playerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targetCard: { width: '48.7%', backgroundColor: 'rgba(20, 9, 16, 0.9)', borderWidth: 1.2, borderColor: 'rgba(212, 175, 55, 0.25)', borderRadius: 11, padding: 8, gap: 5 },
  targetSelected: { borderColor: COLORS.goldBright, borderWidth: 2, backgroundColor: 'rgba(139, 18, 40, 0.34)' },
  targetDead: { opacity: 0.52, borderColor: 'rgba(140, 120, 130, 0.25)' },
  targetNoSelf: { opacity: 0.5 },
  targetTop: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  targetCrest: { fontSize: 15 },
  targetName: { fontFamily: FONTS.display, fontSize: 10.5, color: COLORS.parchment },
  allyTag: { fontFamily: FONTS.display, fontSize: 8, color: COLORS.goldBright },
  slainTag: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.danger },
  eyeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  eyeIcon: { fontSize: 11 },
  sealChip: { width: 19, height: 19, borderRadius: 9.5, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  sealChipDone: { backgroundColor: COLORS.waxSeal, borderColor: COLORS.gold },
  sealChipWait: { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(212, 175, 55, 0.3)' },
  sealChipText: { fontSize: 10, color: COLORS.parchment, fontWeight: '700' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inlineStatRow: { flexDirection: 'row', alignItems: 'center' },
  metaTxt: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.parchmentSoft },
  downPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(139, 18, 40, 0.36)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  miniBackImg: {
    width: 11,
    height: 15,
    borderRadius: 2,
    borderWidth: 0.6,
    borderColor: COLORS.gold,
  },
  downPillText: {
    fontFamily: FONTS.display,
    fontSize: 10,
    color: COLORS.goldBright,
  },
  assignedTag: { fontFamily: FONTS.display, fontSize: 9.5, color: COLORS.goldBright },
  keepUpRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  revealedKdTag: { fontFamily: FONTS.bodyBold, fontSize: 10.5, color: COLORS.goldBright, backgroundColor: 'rgba(212, 175, 55, 0.2)', borderWidth: 0.7, borderColor: COLORS.goldHairline, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, overflow: 'hidden' },
  revealedVaultLabel: { fontFamily: FONTS.display, fontSize: 9, letterSpacing: 0.8, color: COLORS.goldBright },
  keepUpTag: { fontFamily: FONTS.body, fontSize: 11, color: '#FFE3B0', backgroundColor: 'rgba(139, 18, 40, 0.32)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, overflow: 'hidden' },
  instantTag: { fontFamily: FONTS.body, fontSize: 10.5, color: '#CFE8FF', backgroundColor: 'rgba(65, 105, 155, 0.34)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, overflow: 'hidden' },
  lastSentText: { fontFamily: FONTS.bodyItalic, fontSize: 13.5, color: COLORS.parchmentDim, textAlign: 'center' },
  gold: { color: COLORS.goldBright, fontFamily: FONTS.bodyBold },
  handDock: { borderTopWidth: 1, borderTopColor: 'rgba(212, 175, 55, 0.25)', backgroundColor: 'rgba(13, 6, 10, 0.96)', paddingTop: 12, paddingBottom: 22, paddingHorizontal: 10, gap: 10 },
  handRow: { paddingHorizontal: 6, gap: 10, justifyContent: 'center', flexGrow: 1 },
  playRow: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  playCardSlot: { alignItems: 'center', gap: 5 },
  playTargetLabel: { fontFamily: FONTS.display, fontSize: 9.5, color: COLORS.goldBright, maxWidth: 118, textAlign: 'center' },
  sealBtn: { backgroundColor: COLORS.crimson, borderWidth: 1.5, borderColor: COLORS.gold, borderRadius: 13, paddingVertical: 14, marginHorizontal: 4, alignItems: 'center' },
  sealBtnDisabled: { opacity: 0.42 },
  sealBtnText: { fontFamily: FONTS.display, fontSize: 12, letterSpacing: 1.2, color: COLORS.parchment, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(6, 2, 5, 0.85)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  modalCard: { width: '100%', maxHeight: '88%', backgroundColor: '#1B0C15', borderWidth: 1.5, borderColor: COLORS.gold, borderRadius: 18, padding: 18, gap: 12, alignItems: 'center' },
  modalTitle: { fontFamily: FONTS.display, fontSize: 16, letterSpacing: 1.6, color: COLORS.goldBright, textAlign: 'center' },
  modalSub: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.parchmentSoft, textAlign: 'center', lineHeight: 20 },
  emptyVault: { fontFamily: FONTS.bodyItalic, fontSize: 15, color: COLORS.parchmentDim, paddingVertical: 14 },
  vaultRow: { gap: 10, paddingVertical: 8 },
  promptScroll: { width: '100%', maxHeight: 310 },
  modalActions: { width: '100%', gap: 8 },
  choiceList: { width: '100%', gap: 8 },
  choiceBtn: { width: '100%', backgroundColor: 'rgba(40, 16, 28, 0.9)', borderWidth: 1, borderColor: COLORS.goldHairline, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'center' },
  choiceBtnText: { fontFamily: FONTS.display, fontSize: 12, color: COLORS.parchment, textAlign: 'center' },
  actionBtn: { width: '100%', backgroundColor: COLORS.crimson, borderWidth: 1.3, borderColor: COLORS.gold, borderRadius: 11, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' },
  actionBtnText: { fontFamily: FONTS.display, fontSize: 11.5, letterSpacing: 1, color: COLORS.parchment, textAlign: 'center' },
  cardActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', paddingVertical: 8, paddingHorizontal: 10, gap: 12 },
  cardActionTextCol: { flex: 1, gap: 2, alignItems: 'flex-start' },
  cardActionTitle: { fontFamily: FONTS.display, fontSize: 12.5, letterSpacing: 0.9, color: COLORS.parchment },
  cardChoiceTitle: { fontFamily: FONTS.display, fontSize: 13, letterSpacing: 0.7, color: COLORS.parchment },
  cardChoiceBadge: { fontFamily: FONTS.display, fontSize: 9.5, letterSpacing: 0.8, color: COLORS.goldBright },
  cardActionSub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.parchmentSoft, lineHeight: 16 },
  promptCardThumbWrap: {
    borderRadius: 7,
    borderWidth: 1.2,
    backgroundColor: '#050203',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: { width: '100%', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: COLORS.goldDim, borderRadius: 11, paddingVertical: 11, alignItems: 'center' },
  secondaryBtnText: { fontFamily: FONTS.display, fontSize: 11.5, letterSpacing: 1.2, color: COLORS.parchmentSoft },
  inspectInlineBtn: {
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  inspectInlineText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    letterSpacing: 1,
    color: COLORS.goldBright,
  },
});
