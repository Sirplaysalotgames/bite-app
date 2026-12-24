import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ROLE_DEFS } from '../cards';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { GameStateView } from '../types';
import { BiteTokenIcon, FiligreeCorner, WoundTokenIcon } from '../components/VictorianIcons';
import { TableInspectorModal } from '../components/TableInspectorModal';

interface ScoreOverlayProps {
  gameState: GameStateView;
  onReadyNextRound: () => void;
  onPlayAgain: () => void;
  onLeave: () => void;
}

export function ScoreOverlay({
  gameState,
  onReadyNextRound,
  onPlayAgain,
  onLeave,
}: ScoreOverlayProps) {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, 20) + 18;
  const bottomPad = Math.max(insets.bottom, 16) + 22;
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorPlayerId, setInspectorPlayerId] = useState<string | null>(null);
  const isFinal = gameState.phase === 'game_over' && Boolean(gameState.finalResults);
  const report = gameState.lastRoundReport;
  const me = gameState.players.find((p) => p.isSelf);

  return (
    <LinearGradient colors={['#210C17', '#10060C', '#090307']} style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>
            {isFinal ? 'DAWN BREAKS' : `ROUND ${report?.round ?? gameState.round} COMPLETE`}
          </Text>
          <Text style={styles.title}>
            {isFinal ? gameState.finalResults!.title : 'ROUND CHRONICLE'}
          </Text>
          <Text style={styles.subtitle}>
            {isFinal
              ? gameState.finalResults!.subtitle
              : 'Senders stay anonymous • Wounds resolve before Stakes'}
          </Text>
        </View>

        {/* Automated Vampire Check Banner */}
        {!isFinal && report && report.vampireCheckMessage && (
          <View style={styles.vampCheckBox}>
            <Text style={styles.vampCheckText}>{report.vampireCheckMessage}</Text>
          </View>
        )}
        {!isFinal && report && report.zombieCheckMessage && (
          <View style={styles.zombieCheckBox}>
            <Text style={styles.zombieCheckText}>🧟 {report.zombieCheckMessage}</Text>
          </View>
        )}
        {!isFinal && report && report.wolfCheckMessage && (
          <View style={styles.wolfCheckBox}>
            <Text style={styles.wolfCheckText}>🐺 {report.wolfCheckMessage}</Text>
          </View>
        )}

        {/* Slain Banner */}
        {!isFinal && report && report.newlyEliminated.length > 0 && (
          <View style={styles.slainBanner}>
            <Text style={styles.slainHeading}>SLAIN THIS ROUND</Text>
            {report.newlyEliminated.map((s) => {
              const r = ROLE_DEFS[s.role];
              return (
                <Text key={s.playerId} style={styles.slainLine}>
                  {s.crest} <Text style={styles.bold}>{s.playerName}</Text> fell —{' '}
                  <Text style={{ color: r.accent, fontFamily: FONTS.bodyBold }}>
                    {s.isZombie
                      ? '🧟 Zombie (Necromancer Team)'
                      : s.isTurnedHunter
                        ? '🗡️🦇 Turned Hunter (Solo Team)'
                        : s.wasTurned
                          ? '🦇 Turned Vampire'
                          : `${r.emoji} ${r.name}`}
                  </Text>
                  !
                </Text>
              );
            })}
          </View>
        )}

        {/* Events Log */}
        {report && report.events.length > 0 && (
          <View style={styles.eventsCard}>
            <Text style={styles.panelHeading}>EVENTS</Text>
            {report.events.map((evt, idx) => (
              <Text key={idx} style={styles.eventLine}>
                • {evt}
              </Text>
            ))}
          </View>
        )}

        {/* Final Reveal */}
        {isFinal && gameState.finalResults && (
          <View style={styles.panel}>
            <View style={styles.cTL} pointerEvents="none">
              <FiligreeCorner size={16} position="tl" />
            </View>
            <View style={styles.cTR} pointerEvents="none">
              <FiligreeCorner size={16} position="tr" />
            </View>
            <View style={styles.cBL} pointerEvents="none">
              <FiligreeCorner size={16} position="bl" />
            </View>
            <View style={styles.cBR} pointerEvents="none">
              <FiligreeCorner size={16} position="br" />
            </View>

            <Text style={styles.panelHeading}>
              FINAL ROLES ({gameState.finalResults.roundsPlayed} ROUNDS)
            </Text>
            {gameState.finalResults.players.map((p) => {
              const r = ROLE_DEFS[p.role];
              const roleLabel = p.isZombie
                ? `Zombie (was ${r.name})`
                : p.isHybrid
                  ? 'Hybrid (Solo)'
                  : p.isTurnedHunter
                    ? 'Turned Hunter (Solo)'
                    : p.turnedCount > 0
                      ? 'Turned Vampire'
                      : p.wolfTransformed && p.role !== 'werewolf'
                        ? `Werewolf (was ${r.name})`
                        : p.curedOriginal
                          ? 'Cured Vampire'
                          : r.name;
              return (
                <View
                  key={p.id}
                  style={[
                    styles.playerRow,
                    { borderColor: p.alive ? r.accent : 'rgba(160,130,140,0.22)' },
                  ]}
                >
                  <Text style={styles.playerEmoji}>{p.crest}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{p.name}</Text>
                    <View style={styles.inlineRow}>
                      <Text style={styles.playerSub}>
                        {p.alive ? 'Survived' : 'Slain'}
                        {p.nonStatus ? ` • ${p.nonStatus === 'nice' ? 'Nice' : 'Naughty'}` : ''} •{' '}
                      </Text>
                      <WoundTokenIcon size={13} />
                      <Text style={styles.playerSub}> {p.wounds} • </Text>
                      <BiteTokenIcon size={13} />
                      <Text style={styles.playerSub}> {p.biteTokens}</Text>
                    </View>
                  </View>
                  <View style={[styles.roleTag, { backgroundColor: r.bg, borderColor: r.accent }]}>
                    <Text style={[styles.roleTagText, { color: r.accent }]}>
                      {p.turnedCount > 0 ? '🦇' : r.emoji} {roleLabel}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Per-player summary */}
        {report && (
          <View style={styles.section}>
            <Text style={styles.panelHeading}>ROUND {report.round} STATUS</Text>
            {report.entries.map((entry) => {
              const tags: string[] = [];
              if (entry.blockedTotal > 0) tags.push(`🛡 ${entry.blockedTotal} Blocked`);
              if (entry.healsUsed > 0) tags.push(`✚ ${entry.healsUsed} Healed`);
              if (entry.bitesTaken > 0) tags.push(`+${entry.bitesTaken} Bite`);
              if (entry.woundsTaken > 0) tags.push(`+${entry.woundsTaken} Wound`);
              if (entry.stakesTaken > 0) tags.push(`🪵 +${entry.stakesTaken} Stake`);
              return (
                <Pressable
                  key={entry.playerId}
                  onPress={() => {
                    setInspectorPlayerId(entry.playerId);
                    setInspectorOpen(true);
                  }}
                  style={styles.entryCard}
                >
                  <View style={styles.entryHead}>
                    <Text style={styles.entryName}>
                      {entry.crest} {entry.playerName}
                    </Text>
                    {entry.eliminated ? (
                      <Text style={[styles.entryHp, { color: COLORS.danger }]}>
                        SLAIN
                      </Text>
                    ) : (
                      <View style={styles.inlineRow}>
                        <WoundTokenIcon size={14} />
                        <Text style={styles.entryHp}> {entry.afterWounds}  •  </Text>
                        <BiteTokenIcon size={14} />
                        <Text style={styles.entryHp}> {entry.afterBites}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.entryDetail}>
                    {tags.length > 0 ? tags.join('   •   ') : 'Unscathed this round.'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            onPress={() => {
              setInspectorPlayerId(null);
              setInspectorOpen(true);
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>
              👁 INSPECT TABLE{gameState.roundPeaceCount > 0 ? ` (🕊 PEACE ×${gameState.roundPeaceCount})` : ''}
            </Text>
          </Pressable>
          {isFinal ? (
            <>
              {gameState.isHost ? (
                <Pressable
                  onPress={onPlayAgain}
                  style={[styles.primaryBtn, SHADOWS.crimsonGlow]}
                >
                  <Text style={styles.primaryBtnText}>DEAL A NEW GAME</Text>
                </Pressable>
              ) : (
                <View style={styles.waitingBox}>
                  <Text style={styles.waitingText}>
                    Waiting for the host to start a new game of Bite...
                  </Text>
                </View>
              )}
              <Pressable onPress={onLeave} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>LEAVE ROOM</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={onReadyNextRound}
              style={[styles.primaryBtn, SHADOWS.crimsonGlow]}
            >
              <Text style={styles.primaryBtnText}>
                {gameState.isHost
                  ? `START ROUND ${gameState.round + 1}`
                  : me?.readyForNextRound
                    ? 'WAITING FOR HOST...'
                    : `READY FOR ROUND ${gameState.round + 1}`}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
      <TableInspectorModal
        visible={inspectorOpen}
        gameState={gameState}
        focusPlayerId={inspectorPlayerId}
        onClose={() => setInspectorOpen(false)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingTop: 54, paddingBottom: 38, gap: 14 },
  header: { alignItems: 'center' },
  eyebrow: { fontFamily: FONTS.display, fontSize: 11, letterSpacing: 3, color: COLORS.gold },
  title: {
    fontFamily: FONTS.display,
    fontSize: 28,
    color: COLORS.parchment,
    textAlign: 'center',
    letterSpacing: 1.8,
    marginTop: 4,
  },
  subtitle: { fontFamily: FONTS.bodyItalic, fontSize: 15, color: COLORS.parchmentSoft, textAlign: 'center', marginTop: 4 },
  slainBanner: {
    backgroundColor: 'rgba(139, 18, 40, 0.3)',
    borderWidth: 1.4,
    borderColor: COLORS.danger,
    borderRadius: 14,
    padding: 13,
    gap: 5,
    alignItems: 'center',
  },
  vampCheckBox: {
    backgroundColor: 'rgba(212, 175, 55, 0.16)',
    borderWidth: 1.3,
    borderColor: COLORS.gold,
    borderRadius: 12,
    padding: 11,
    alignItems: 'center',
  },
  vampCheckText: {
    fontFamily: FONTS.display,
    fontSize: 11,
    color: COLORS.goldBright,
    textAlign: 'center',
    letterSpacing: 0.7,
    lineHeight: 16,
  },
  zombieCheckBox: {
    backgroundColor: 'rgba(20, 32, 10, 0.75)',
    borderWidth: 1.3,
    borderColor: '#8CB84A',
    borderRadius: 12,
    padding: 11,
    alignItems: 'center',
  },
  zombieCheckText: {
    fontFamily: FONTS.display,
    fontSize: 11,
    color: '#B9E86F',
    textAlign: 'center',
    letterSpacing: 0.7,
    lineHeight: 16,
  },
  wolfCheckBox: {
    backgroundColor: 'rgba(10, 28, 68, 0.78)',
    borderWidth: 1.3,
    borderColor: '#4C8CE6',
    borderRadius: 12,
    padding: 11,
    alignItems: 'center',
  },
  wolfCheckText: {
    fontFamily: FONTS.display,
    fontSize: 11,
    color: '#98C4FF',
    textAlign: 'center',
    letterSpacing: 0.7,
    lineHeight: 16,
  },
  slainHeading: { fontFamily: FONTS.display, fontSize: 11, letterSpacing: 1.8, color: '#FF9EAA' },
  slainLine: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.parchment, textAlign: 'center' },
  bold: { fontFamily: FONTS.bodyBold },
  eventsCard: {
    backgroundColor: 'rgba(28, 12, 22, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  eventLine: { fontFamily: FONTS.body, fontSize: 14.5, color: COLORS.parchmentSoft, lineHeight: 19 },
  panel: {
    backgroundColor: 'rgba(28, 12, 22, 0.92)',
    borderWidth: 1.4,
    borderColor: COLORS.goldHairline,
    borderRadius: 16,
    padding: 15,
    gap: 8,
    position: 'relative',
  },
  cTL: { position: 'absolute', top: 6, left: 6 },
  cTR: { position: 'absolute', top: 6, right: 6 },
  cBL: { position: 'absolute', bottom: 6, left: 6 },
  cBR: { position: 'absolute', bottom: 6, right: 6 },
  panelHeading: { fontFamily: FONTS.display, fontSize: 11, letterSpacing: 1.6, color: COLORS.gold, marginBottom: 2 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(10, 4, 8, 0.6)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  playerEmoji: { fontSize: 19 },
  playerName: { fontFamily: FONTS.display, fontSize: 13, color: COLORS.parchment },
  playerSub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.parchmentDim },
  roleTag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  roleTagText: { fontFamily: FONTS.display, fontSize: 9.5 },
  section: { gap: 8 },
  entryCard: {
    backgroundColor: 'rgba(18, 8, 14, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
    borderRadius: 12,
    padding: 11,
    gap: 4,
  },
  entryHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inlineRow: { flexDirection: 'row', alignItems: 'center' },
  entryName: { fontFamily: FONTS.display, fontSize: 13, color: COLORS.parchment },
  entryHp: { fontFamily: FONTS.display, fontSize: 11, color: COLORS.goldBright },
  entryDetail: { fontFamily: FONTS.body, fontSize: 14.5, color: COLORS.parchmentSoft },
  actions: { gap: 10, marginTop: 4 },
  primaryBtn: {
    backgroundColor: COLORS.crimson,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: { fontFamily: FONTS.display, fontSize: 14, letterSpacing: 1.8, color: COLORS.parchment },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: 'rgba(18, 8, 14, 0.7)',
  },
  secondaryBtnText: { fontFamily: FONTS.display, fontSize: 12.5, letterSpacing: 1.6, color: COLORS.goldBright },
  waitingBox: {
    backgroundColor: 'rgba(28, 12, 22, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  waitingText: { fontFamily: FONTS.bodyItalic, fontSize: 16, color: COLORS.parchmentSoft },
});
