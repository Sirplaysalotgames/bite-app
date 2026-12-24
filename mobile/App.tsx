import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useFonts,
  Cinzel_400Regular,
  Cinzel_600SemiBold,
  Cinzel_700Bold,
} from '@expo-google-fonts/cinzel';
import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_700Bold,
} from '@expo-google-fonts/cormorant-garamond';
import { COLORS } from './src/theme';
import { useGameClient } from './src/hooks/useGameClient';
import { useBackgroundMusic } from './src/hooks/useBackgroundMusic';
import { preloadSfx } from './src/utils/sfx';
import { HomeScreen } from './src/screens/HomeScreen';
import { LobbyScreen } from './src/screens/LobbyScreen';
import { GameTableScreen } from './src/screens/GameTableScreen';
import { ScoreOverlay } from './src/screens/ScoreOverlay';
import { RulesModal } from './src/components/RulesModal';
import {
  StatusEffectEvent,
  StatusEffectOverlay,
} from './src/components/StatusEffectOverlay';
import {
  CardPhaseAnimEvent,
  CardPhaseAnimation,
} from './src/components/CardPhaseAnimation';
import { IntroSplashOverlay } from './src/components/IntroSplashOverlay';

function MusicToggleButton({ muted, onPress }: { muted: boolean; onPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={muted ? 'Unmute background music' : 'Mute background music'}
      style={[
        styles.musicBtn,
        { top: Math.max(insets.top, 20) + 56 },
        muted && styles.musicBtnMuted,
      ]}
    >
      <Text style={styles.musicBtnText}>{muted ? '🔇' : '🎵'}</Text>
    </Pressable>
  );
}

export default function App() {
  const [rulesVisible, setRulesVisible] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const resultShownRef = useRef<string | null>(null);

  const [fontsLoaded] = useFonts({
    Cinzel_400Regular,
    Cinzel_600SemiBold,
    Cinzel_700Bold,
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_700Bold,
  });

  const client = useGameClient();
  const music = useBackgroundMusic();

  useEffect(() => {
    preloadSfx();
  }, []);

  // Queue private Wound / Bite / Turned / Cards Received / Global animations (all tap-to-dismiss!)
  const [effectQueue, setEffectQueue] = useState<StatusEffectEvent[]>([]);
  const [phaseAnimQueue, setPhaseAnimQueue] = useState<CardPhaseAnimEvent[]>([]);
  const prevStatusRef = useRef<{
    code: string;
    phase: string;
    round: number;
    wounds: number;
    bites: number;
    isTurned: boolean;
    curedOriginal: boolean;
    reportRound: number;
    cardsReceivedShownRound: number;
    revealedRoles: Record<string, boolean>;
    revealedTurneds: Record<string, boolean>;
    holyWaterKeys: string[];
    curedKeys: string[];
    revRisenKeys: string[];
    revDamagedKeys: string[];
    remainsKeys: string[];
    ghostRevivedKeys: string[];
    zombieKeys: string[];
    disintKeys: string[];
    nonRevealKeys: string[];
    wolfTransformKeys: string[];
    hybridKeys: string[];
  } | null>(null);

  const gs = client.gameState;

  useEffect(() => {
    if (!gs || gs.phase === 'lobby') {
      prevStatusRef.current = null;
      setEffectQueue([]);
      setPhaseAnimQueue([]);
      return;
    }

    const currentReportRound = gs.lastRoundReport?.round || 0;
    const hwReveals = gs.roundHolyWaterReveals || [];
    const curedNotices = gs.roundCuredNotices || [];
    const revRisenNotices = gs.roundRevenantRisenNotices || [];
    const revDamagedNotices = gs.roundRevenantDamagedNotices || [];
    const remainsNotices = gs.roundRemainsFoundNotices || [];
    const ghostRevivedNotices = gs.roundGhostRevivedNotices || [];
    const zombieNotices = gs.roundZombieNotices || [];
    const disintNotices = gs.roundDisintegrationNotices || [];
    const nonRevealNotices = gs.roundNonRevealNotices || [];
    const wolfTransformNotices = gs.roundWolfTransformNotices || [];
    const hybridNotices = gs.roundHybridNotices || [];
    const prev = prevStatusRef.current;

    // Queue short card deal / pass / discard animations for active players & Ghosts
    const isActiveGhost = Boolean(gs.ghostEnabled && gs.myIsGhost && !gs.myAlive);
    if ((gs.myAlive && !gs.myKnockedOut) || isActiveGhost) {
      const nextPhaseAnims: CardPhaseAnimEvent[] = [];
      const stamp = Date.now();
      if (
        gs.phase === 'select_pick1' &&
        (!prev || prev.code !== gs.code || prev.phase !== 'select_pick1' || prev.round !== gs.round)
      ) {
        nextPhaseAnims.push({
          id: `deal_${gs.round}_${stamp}`,
          type: 'deal',
          round: gs.round,
          cardCount: isActiveGhost ? 2 : 3,
        });
      } else if (
        prev &&
        prev.code === gs.code &&
        prev.phase === 'select_pick1' &&
        gs.phase === 'select_pick2' &&
        !gs.myIsRisenRevenant &&
        !gs.myIsZombie &&
        !gs.myIsKrampus &&
        !(gs.myIsTransformedWolf && !gs.passLeftTargetName) &&
        !isActiveGhost
      ) {
        const livingPlayers = gs.players.filter((p) => p.alive);
        const myIdx = livingPlayers.findIndex((p) => p.id === gs.viewerId);
        const fallbackFrom =
          myIdx >= 0 && livingPlayers.length > 1
            ? livingPlayers[(myIdx - 1 + livingPlayers.length) % livingPlayers.length]?.name
            : null;
        nextPhaseAnims.push({
          id: `pass_${gs.round}_${stamp}`,
          type: 'pass',
          round: gs.round,
          targetName: gs.passLeftTargetName,
          fromName: gs.passFromName || fallbackFrom,
        });
      } else if (
        prev &&
        prev.code === gs.code &&
        prev.phase === 'select_pick2' &&
        (gs.phase === 'pre_resolve' || gs.phase === 'mob_discard' || gs.phase === 'play_phase')
      ) {
        nextPhaseAnims.push({
          id: `discard_${gs.round}_${stamp}`,
          type: 'discard',
          round: gs.round,
        });
      }
      if (nextPhaseAnims.length > 0) {
        setPhaseAnimQueue((q) => [...q, ...nextPhaseAnims]);
      }
    }

    let cardsReceivedShownRound = prev?.code === gs.code ? prev.cardsReceivedShownRound : 0;

    if (prev && prev.code === gs.code && prev.phase !== 'lobby' && prev.phase !== 'game_over') {
      const nextEvents: StatusEffectEvent[] = [];
      const stamp = Date.now();

      // Queue private CARDS RECEIVED notification FIRST once the Play Phase resolves each round!
      if (
        gs.myAlive &&
        gs.roundCardsResolved &&
        cardsReceivedShownRound < gs.round
      ) {
        cardsReceivedShownRound = gs.round;
        nextEvents.push({
          id: `received_${gs.round}_${stamp}`,
          type: 'cards_received',
          amount: (gs.myRoundCardsReceived || []).length,
          receivedCards: gs.myRoundCardsReceived || [],
          receivedCardItems: gs.myRoundCardItemsReceived || [],
          roundNumber: gs.round,
        });
      }

      const gainedWounds = gs.myWounds - prev.wounds;
      const gainedBites = gs.myBiteTokens - prev.bites;
      const becameTurned = !prev.isTurned && gs.myIsTurned;
      const curedSelfInNotices = curedNotices.some((c) => c.playerId === gs.viewerId);
      const becameCured =
        !curedSelfInNotices &&
        ((prev.isTurned && !gs.myIsTurned) || (!prev.curedOriginal && gs.myCuredOriginal));

      // Detect healing (including same-round prevented Wound/Bite from report!)
      let healedAmount = 0;
      if (currentReportRound > prev.reportRound && gs.lastRoundReport) {
        const myEntry = gs.lastRoundReport.entries.find((e) => e.playerId === gs.viewerId);
        if (myEntry && myEntry.healsUsed > 0) healedAmount = myEntry.healsUsed;
      }

      if (healedAmount > 0) {
        nextEvents.push({
          id: `heal_${stamp}`,
          type: 'heal',
          amount: healedAmount,
        });
      }
      if (gainedWounds > 0) {
        nextEvents.push({
          id: `wound_${stamp}`,
          type: 'wound',
          amount: gainedWounds,
        });
      }
      if (gainedBites > 0) {
        nextEvents.push({
          id: `bite_${stamp}`,
          type: 'bite',
          amount: gainedBites,
        });
      }
      if (becameTurned) {
        nextEvents.push({
          id: `turned_${stamp}`,
          type: 'turned',
          amount: 1,
          isTurnedHunter: gs.myIsTurnedHunter,
        });
      }
      if (becameCured) {
        nextEvents.push({
          id: `cure_${stamp}`,
          type: 'cure',
          amount: 1,
          isCuredOriginal: gs.myCuredOriginal,
          curedIsSelf: true,
        });
      }

      // Build current reveal maps for ALL players
      const slainIdsThisRound = new Set(
        currentReportRound > prev.reportRound && gs.lastRoundReport
          ? gs.lastRoundReport.newlyEliminated.map((s) => s.playerId)
          : []
      );
      const hwHandledIds = new Set<string>();
      const curedOriginalHandledIds = new Set<string>();

      // Queue global HOLY WATER REVEAL animations for ALL players!
      for (const hw of hwReveals) {
        const key = `${gs.round}_${hw.playerId}`;
        hwHandledIds.add(hw.playerId);
        if (prev.holyWaterKeys.includes(key)) continue;
        if (slainIdsThisRound.has(hw.playerId)) continue;
        nextEvents.push({
          id: `hw_rev_${stamp}_${hw.playerId}`,
          type: 'role_revealed',
          amount: 1,
          holyWaterReveal: true,
          revealedName: hw.playerName,
          revealedCrest: hw.crest,
          revealedRole: hw.wasTurned ? undefined : hw.role || 'vampire',
          revealedTurnedOnly: hw.wasTurned,
        });
      }

      // Queue global CURED animations for ALL players whenever a player is successfully cured!
      for (const cn of curedNotices) {
        const key = `${gs.round}_${cn.playerId}_${cn.nullifiedTurned ? 'null' : 'cure'}`;
        if (cn.wasOriginal) curedOriginalHandledIds.add(cn.playerId);
        if (prev.curedKeys.includes(key)) continue;
        nextEvents.push({
          id: `cure_all_${stamp}_${cn.playerId}`,
          type: 'cure',
          amount: 1,
          isCuredOriginal: cn.wasOriginal,
          curedName: cn.playerName,
          curedCrest: cn.crest,
          curedIsSelf: cn.playerId === gs.viewerId,
          curedNullifiedTurned: cn.nullifiedTurned,
          curedCardUid: cn.cardUid,
        });
      }

      // Queue global REVENANT RISEN & REMAINS DRAWN animations!
      for (const rr of revRisenNotices) {
        const key = `${gs.round}_${rr.playerId}`;
        if (prev.revRisenKeys.includes(key)) continue;
        nextEvents.push({
          id: `rev_risen_${stamp}_${rr.playerId}`,
          type: 'revenant_risen',
          amount: 1,
          actorName: rr.playerName,
          actorCrest: rr.crest,
        });
      }
      for (const rd of revDamagedNotices) {
        const key = `${gs.round}_${rd.playerId}_${rd.wounds}`;
        if (prev.revDamagedKeys.includes(key)) continue;
        nextEvents.push({
          id: `rev_dmg_${stamp}_${rd.playerId}_${rd.wounds}`,
          type: 'revenant_damaged',
          amount: 1,
          actorName: rd.playerName,
          actorCrest: rd.crest,
          revenantAttackerName: rd.attackerName,
          revenantWounds: rd.wounds,
          revenantMaxWounds: rd.maxWounds,
          revenantFinalDeath: rd.finalDeath,
        });
      }
      for (const rem of remainsNotices) {
        const key = `${gs.round}_${rem.playerId}`;
        if (prev.remainsKeys.includes(key)) continue;
        nextEvents.push({
          id: `remains_${stamp}_${rem.playerId}`,
          type: 'remains_found',
          amount: 1,
          actorName: rem.playerName,
          actorCrest: rem.crest,
        });
      }
      for (const gr of ghostRevivedNotices) {
        const key = `${gs.round}_${gr.playerId}`;
        if (prev.ghostRevivedKeys.includes(key)) continue;
        nextEvents.push({
          id: `ghost_rev_${stamp}_${gr.playerId}`,
          type: 'ghost_revived',
          amount: 1,
          actorName: gr.playerName,
          actorCrest: gr.crest,
          curedName: gr.reviverName,
        });
      }
      for (const zn of zombieNotices) {
        const key = `${gs.round}_${zn.playerId}`;
        if (prev.zombieKeys.includes(key)) continue;
        nextEvents.push({
          id: `zmb_risen_${stamp}_${zn.playerId}`,
          type: 'zombie_risen',
          amount: 1,
          actorName: zn.playerName,
          actorCrest: zn.crest,
          curedName: zn.reason,
          zombieRole: zn.role,
          zombieCauseCardId: zn.causeCardId || 'sigil',
          zombieCauseCardUid: zn.causeCardUid || null,
        });
      }
      for (const dn of disintNotices) {
        const key = `${gs.round}_${dn.cardUid}`;
        if (prev.disintKeys.includes(key)) continue;
        nextEvents.push({
          id: `disint_${stamp}_${dn.cardUid}`,
          type: 'disintegration',
          amount: 3,
          actorName: dn.senderName,
          curedName: dn.targetName,
        });
      }
      for (const nr of nonRevealNotices) {
        if (nr.toKrampusOnly && !gs.myIsKrampus && nr.playerId !== gs.viewerId) continue;
        const key = `${gs.round}_${nr.playerId}_${nr.toKrampusOnly ? 'k' : 'all'}`;
        if (prev.nonRevealKeys.includes(key)) continue;
        nextEvents.push({
          id: `non_${stamp}_${nr.playerId}_${nr.toKrampusOnly ? 'k' : 'all'}`,
          type: 'non_reveal',
          amount: 1,
          actorName: nr.playerName,
          actorCrest: nr.crest,
          nonStatus: nr.nonStatus,
        });
      }
      for (const wt of wolfTransformNotices) {
        const key = `${gs.round}_${wt.playerId}`;
        if (prev.wolfTransformKeys.includes(key)) continue;
        nextEvents.push({
          id: `wolf_tf_${stamp}_${wt.playerId}`,
          type: 'wolf_transform',
          amount: 1,
          actorName: wt.playerName,
          actorCrest: wt.crest,
        });
      }
      for (const hb of hybridNotices) {
        const key = `${gs.round}_${hb.playerId}`;
        if (prev.hybridKeys.includes(key)) continue;
        nextEvents.push({
          id: `hybrid_${stamp}_${hb.playerId}`,
          type: 'hybrid_risen',
          amount: 1,
          actorName: hb.playerName,
          actorCrest: hb.crest,
        });
      }

      // Queue global ROLE REVEALED animations when a living player's role (or Turned card) flips face-up!
      // (Skip players slain this same round or already announced by Holy Water / Cure above.)
      for (const pl of gs.players) {
        if (!pl.alive || slainIdsThisRound.has(pl.id)) continue;
        if (hwHandledIds.has(pl.id) || curedOriginalHandledIds.has(pl.id)) continue;
        const wasRoleRev = Boolean(prev.revealedRoles[pl.id]);
        const wasTurnedRev = Boolean(prev.revealedTurneds[pl.id]);
        if (!wasRoleRev && pl.roleRevealed && pl.revealedRole) {
          nextEvents.push({
            id: `rev_role_${stamp}_${pl.id}`,
            type: 'role_revealed',
            amount: 1,
            revealedName: pl.name,
            revealedCrest: pl.crest,
            revealedRole: pl.revealedRole,
            revealedCuredOriginal: pl.curedOriginal,
          });
        } else if (!wasTurnedRev && pl.turnedRevealed) {
          nextEvents.push({
            id: `rev_turned_${stamp}_${pl.id}`,
            type: 'role_revealed',
            amount: 1,
            revealedName: pl.name,
            revealedCrest: pl.crest,
            revealedTurnedOnly: true,
          });
        }
      }

      // Queue global SLAIN animations for EVERY player when someone dies!
      if (currentReportRound > prev.reportRound && gs.lastRoundReport) {
        for (const s of gs.lastRoundReport.newlyEliminated) {
          nextEvents.push({
            id: `slain_${stamp}_${s.playerId}`,
            type: 'slain',
            amount: 1,
            slainName: s.playerName,
            slainCrest: s.crest,
            slainRole: s.role,
            slainWasTurned: Boolean(s.wasTurned),
            isTurnedHunter: Boolean(s.isTurnedHunter),
            slainIsSelf: s.playerId === gs.viewerId,
          });
        }
      }

      if (nextEvents.length > 0) {
        setEffectQueue((q) => [...q, ...nextEvents]);
      }
    }

    const nextRevealedRoles: Record<string, boolean> = {};
    const nextRevealedTurneds: Record<string, boolean> = {};
    for (const pl of gs.players) {
      nextRevealedRoles[pl.id] = pl.roleRevealed;
      nextRevealedTurneds[pl.id] = pl.turnedRevealed;
    }

    prevStatusRef.current = {
      code: gs.code,
      phase: gs.phase,
      round: gs.round,
      wounds: gs.myWounds,
      bites: gs.myBiteTokens,
      isTurned: gs.myIsTurned,
      curedOriginal: gs.myCuredOriginal,
      reportRound: currentReportRound,
      cardsReceivedShownRound,
      revealedRoles: nextRevealedRoles,
      revealedTurneds: nextRevealedTurneds,
      holyWaterKeys: hwReveals.map((hw) => `${gs.round}_${hw.playerId}`),
      curedKeys: curedNotices.map(
        (cn) => `${gs.round}_${cn.playerId}_${cn.nullifiedTurned ? 'null' : 'cure'}`
      ),
      revRisenKeys: revRisenNotices.map((rr) => `${gs.round}_${rr.playerId}`),
      revDamagedKeys: revDamagedNotices.map((rd) => `${gs.round}_${rd.playerId}_${rd.wounds}`),
      remainsKeys: remainsNotices.map((rem) => `${gs.round}_${rem.playerId}`),
      ghostRevivedKeys: ghostRevivedNotices.map((gr) => `${gs.round}_${gr.playerId}`),
      zombieKeys: zombieNotices.map((zn) => `${gs.round}_${zn.playerId}`),
      disintKeys: disintNotices.map((dn) => `${gs.round}_${dn.cardUid}`),
      nonRevealKeys: nonRevealNotices.map(
        (nr) => `${gs.round}_${nr.playerId}_${nr.toKrampusOnly ? 'k' : 'all'}`
      ),
      wolfTransformKeys: wolfTransformNotices.map((wt) => `${gs.round}_${wt.playerId}`),
      hybridKeys: hybridNotices.map((hb) => `${gs.round}_${hb.playerId}`),
    };
  }, [gs]);

  const handleFinishEffect = useCallback(() => {
    setEffectQueue((q) => q.slice(1));
  }, []);

  const handleFinishPhaseAnim = useCallback(() => {
    setPhaseAnimQueue((q) => q.slice(1));
  }, []);

  const handleFinishIntro = useCallback(() => {
    setIntroVisible(false);
  }, []);

  // Show individual "You Win!" / "You Lose!" animation when a game ends
  useEffect(() => {
    if (!gs || gs.phase !== 'game_over' || !gs.finalResults) {
      if (gs && gs.phase !== 'game_over') {
        resultShownRef.current = null;
      }
      return;
    }
    const key = `${gs.code}_${gs.finalResults.roundsPlayed}_${gs.finalResults.winner}`;
    if (resultShownRef.current === key) return;
    resultShownRef.current = key;

    const me = gs.finalResults.players.find((pl) => pl.id === gs.viewerId);
    const w = gs.finalResults.winner;
    const isDraw = w === 'draw';
    let didWin = false;
    if (me && !isDraw) {
      if (w === 'revenant') {
        didWin = me.role === 'revenant';
      } else if (w === 'krampus') {
        didWin = (!me.isZombie && me.role === 'krampus') || me.nonStatus === 'nice';
      } else if (w === 'necromancer') {
        didWin = me.role === 'necromancer' || Boolean(me.isZombie);
      } else if (w === 'hybrid') {
        didWin = Boolean(me.isHybrid);
      } else if (w === 'werewolves') {
        didWin =
          !me.isZombie &&
          !me.isHybrid &&
          (me.role === 'werewolf' || Boolean(me.wolfTransformed));
      } else if (w === 'turned_hunter') {
        didWin = Boolean(me.isTurnedHunter);
      } else if (w === 'vampires') {
        // Original Vampires + Humans who died/finished as Turned Vampires win with Vampires!
        didWin =
          !me.isZombie &&
          (me.role === 'vampire' || (me.role === 'human' && me.turnedCount > 0));
      } else if (w === 'town') {
        // Slain & living Humans/Hunters who were NOT Turned or Zombies win with Town!
        didWin =
          !me.isZombie &&
          (me.role === 'human' || me.role === 'hunter') &&
          me.turnedCount === 0;
      }
    }
    setEffectQueue((q) => [
      ...q,
      {
        id: `game_result_${Date.now()}`,
        type: 'game_result',
        amount: 1,
        didWin,
        isDraw,
        resultTitle: gs.finalResults!.title,
        resultRole: me?.role,
        resultWasTurned: Boolean(me && me.turnedCount > 0),
      },
    ]);
  }, [gs]);

  if (!fontsLoaded || !client.hydrated) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!gs ? (
        <HomeScreen
          serverUrl={client.serverUrl}
          playerName={client.playerName}
          crest={client.crest}
          status={client.status}
          errorMessage={client.errorMessage}
          lastSession={client.lastSession}
          onSetServerUrl={client.setServerUrl}
          onSetCrest={client.setCrest}
          onCreateRoom={client.createRoom}
          onJoinRoom={client.joinRoom}
          onResumeSession={client.resumeLastSession}
          onDismissSession={client.dismissLastSession}
          onOpenRules={() => setRulesVisible(true)}
          onClearError={client.clearError}
        />
      ) : gs.phase === 'lobby' ? (
        <LobbyScreen
          gameState={gs}
          serverUrl={client.serverUrl}
          errorMessage={client.errorMessage}
          onAddBot={client.addBot}
          onRemoveBot={client.removeBot}
          onSetTimer={client.setTimer}
          onSetExpansion={client.setExpansion}
          onStartGame={client.startGame}
          onLeave={client.leaveRoom}
          onOpenRules={() => setRulesVisible(true)}
        />
      ) : gs.phase === 'round_end' || gs.phase === 'game_over' ? (
        <ScoreOverlay
          gameState={gs}
          onReadyNextRound={client.readyNextRound}
          onPlayAgain={client.playAgain}
          onLeave={client.leaveRoom}
        />
      ) : (
        <GameTableScreen
          gameState={gs}
          onSubmitDraftPick={client.submitDraftPick}
          onUnselectDraftPick={client.unselectDraftPick}
          onSubmitPlayCards={client.submitPlayCards}
          onUnselectPlayCards={client.unselectPlayCards}
          onPlayDaylight={client.playDaylight}
          onSkipDaylight={client.skipDaylight}
          onTriggerKeepDown={client.triggerKeepDown}
          onSkipPreResolve={client.skipPreResolve}
          onSubmitChoice={client.submitChoice}
          onUseFeed={client.useFeed}
          onUseVervainCurse={client.useVervainCurse}
          onUseFruitCake={client.useFruitCake}
          onUseWolfsbane={client.useWolfsbane}
          onChooseHybridDeck={client.chooseHybridDeck}
          onRemoveStatusWithHoly={client.removeStatusWithHoly}
          onOpenRules={() => setRulesVisible(true)}
          onLeave={client.leaveRoom}
          hasOverlayActive={effectQueue.length > 0 || phaseAnimQueue.length > 0}
        />
      )}

      <MusicToggleButton muted={music.muted} onPress={music.toggleMute} />

      <CardPhaseAnimation
        event={phaseAnimQueue[0] || null}
        isRevenantDeck={Boolean(client.gameState?.myAlive && client.gameState?.myIsRisenRevenant)}
        isGhostDeck={Boolean(
          client.gameState?.ghostEnabled &&
            client.gameState?.myIsGhost &&
            !client.gameState?.myAlive
        )}
        isZombieDeck={Boolean(client.gameState?.myAlive && client.gameState?.myIsZombie)}
        isKrampusDeck={Boolean(
          client.gameState?.myAlive &&
            client.gameState?.myIsKrampus &&
            !client.gameState?.myIsZombie
        )}
        isWerewolfDeck={Boolean(
          client.gameState?.myAlive &&
            !client.gameState?.myIsZombie &&
            !client.gameState?.myIsKrampus &&
            (client.gameState?.myIsTransformedWolf ||
              (client.gameState?.myIsHybrid && client.gameState?.myHybridDeckChoice === 'wolf'))
        )}
        onFinished={handleFinishPhaseAnim}
      />

      <StatusEffectOverlay
        event={effectQueue[0] || null}
        onFinished={handleFinishEffect}
      />

      <RulesModal visible={rulesVisible} onClose={() => setRulesVisible(false)} />

      <IntroSplashOverlay visible={introVisible} onFinished={handleFinishIntro} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.void,
    alignItems: 'center',
    justifyContent: 'center',
  },
  musicBtn: {
    position: 'absolute',
    top: 94,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(17, 7, 14, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
  musicBtnMuted: {
    opacity: 0.55,
    borderColor: COLORS.goldDim,
  },
  musicBtnText: {
    fontSize: 15,
  },
});
