import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { GameStateView } from '../types';
import { FiligreeCorner } from '../components/VictorianIcons';

interface LobbyScreenProps {
  gameState: GameStateView;
  serverUrl: string;
  errorMessage: string | null;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onSetTimer: (seconds: number) => void;
  onSetExpansion: (payload: {
    revenantEnabled?: boolean;
    ghostEnabled?: boolean;
    necromancerEnabled?: boolean;
    krampusEnabled?: boolean;
    werewolfEnabled?: boolean;
  }) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

const TIMER_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '30s', value: 30 },
  { label: '45s', value: 45 },
  { label: '60s', value: 60 },
];

export function LobbyScreen({
  gameState,
  serverUrl,
  errorMessage,
  onAddBot,
  onRemoveBot,
  onSetTimer,
  onSetExpansion,
  onStartGame,
  onLeave,
  onOpenRules,
}: LobbyScreenProps) {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, 20) + 14;
  const bottomPad = Math.max(insets.bottom, 16) + 22;
  const count = gameState.players.length;
  const canStart = count >= gameState.minPlayers && count <= gameState.maxPlayers;
  const dist = gameState.roleDistribution;
  const qrPayload = JSON.stringify({
    game: 'bite',
    code: gameState.code,
    server: serverUrl,
  });

  return (
    <LinearGradient colors={['#1D0B15', '#10060C', '#0A0408']} style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable onPress={onLeave} style={styles.topBtn}>
            <Text style={styles.topBtnText}>← LEAVE</Text>
          </Pressable>
          <Text style={styles.topTitle}>BITE LOBBY</Text>
          <Pressable onPress={onOpenRules} style={styles.topBtn}>
            <Text style={styles.topBtnText}>CODEX ?</Text>
          </Pressable>
        </View>

        <View style={styles.sealCard}>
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

          <Text style={styles.sealEyebrow}>ROOM CODE</Text>
          <Text style={styles.sealCode}>{gameState.code}</Text>
          <Text style={styles.sealUrl}>{serverUrl}</Text>

          <View style={styles.qrWrap}>
            <QRCode
              value={qrPayload}
              size={98}
              backgroundColor={COLORS.parchment}
              color="#1A0A12"
            />
          </View>
          <Text style={styles.qrHint}>
            Friends join with code <Text style={styles.gold}>{gameState.code}</Text> on their own phones
          </Text>
        </View>

        {/* Live Secret Role Breakdown */}
        <View style={styles.distCard}>
          <Text style={styles.distTitle}>SECRET ROLES AT {count} PLAYERS</Text>
          {dist ? (
            <View style={styles.distRow}>
              <View style={[styles.distPill, { borderColor: '#E0344E' }]}>
                <Text style={styles.distText}>
                  🦇 {dist.vampires} Vampire{dist.vampires === 1 ? '' : 's'}
                </Text>
              </View>
              <View style={[styles.distPill, { borderColor: '#E8C55A' }]}>
                <Text style={styles.distText}>
                  🗡️ {dist.hunters} Hunter{dist.hunters === 1 ? '' : 's'}
                </Text>
              </View>
              <View style={[styles.distPill, { borderColor: '#9EC1DF' }]}>
                <Text style={styles.distText}>
                  🕯️ {dist.humans} Human{dist.humans === 1 ? '' : 's'}
                </Text>
              </View>
              {(dist.revenants || 0) > 0 && (
                <View style={[styles.distPill, { borderColor: '#3FA865' }]}>
                  <Text style={styles.distText}>🪦 {dist.revenants} Revenant</Text>
                </View>
              )}
              {(dist.necromancers || 0) > 0 && (
                <View style={[styles.distPill, { borderColor: '#D98E2B' }]}>
                  <Text style={styles.distText}>💀 {dist.necromancers} Necromancer</Text>
                </View>
              )}
              {(dist.krampus || 0) > 0 && (
                <View style={[styles.distPill, { borderColor: '#CC2936' }]}>
                  <Text style={styles.distText}>🎅 {dist.krampus} Krampus</Text>
                </View>
              )}
              {(dist.werewolves || 0) > 0 && (
                <View style={[styles.distPill, { borderColor: '#4C8CE6' }]}>
                  <Text style={styles.distText}>
                    🐺 {dist.werewolves} Werewol{dist.werewolves === 1 ? 'f' : 'ves'}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.distWait}>
              Add {Math.max(0, gameState.minPlayers - count)} more player
              {gameState.minPlayers - count === 1 ? '' : 's'} ({gameState.minPlayers}–{gameState.maxPlayers} supported)
            </Text>
          )}
        </View>

        {/* Optional Revenant Expansion Toggle */}
        <Pressable
          disabled={!gameState.isHost}
          onPress={() => onSetExpansion({ revenantEnabled: !gameState.revenantEnabled })}
          style={[
            styles.expansionCard,
            gameState.revenantEnabled && styles.expansionCardOn,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.expansionTitle}>
              🪦 REVENANT EXPANSION {gameState.revenantEnabled ? '• ON' : '• OFF'}
            </Text>
            <Text style={styles.expansionSub}>
              Replaces 1 Human with the Revenant, adds +4 Daylight cards, &amp; unlocks the 47-card Revenant Deck + Remains.
            </Text>
          </View>
          <View
            style={[
              styles.expansionToggle,
              gameState.revenantEnabled && styles.expansionToggleOn,
            ]}
          >
            <Text style={styles.expansionToggleText}>
              {gameState.revenantEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </Pressable>

        {/* Optional Ghost Expansion Toggle */}
        <Pressable
          disabled={!gameState.isHost}
          onPress={() => onSetExpansion({ ghostEnabled: !gameState.ghostEnabled })}
          style={[
            styles.expansionCard,
            { borderColor: 'rgba(229, 233, 240, 0.35)' },
            gameState.ghostEnabled && styles.ghostExpansionCardOn,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.expansionTitle, { color: '#E5E9F0' }]}>
              👻 GHOST EXPANSION {gameState.ghostEnabled ? '• ON' : '• OFF'}
            </Text>
            <Text style={styles.expansionSub}>
              Dead players (except Revenant) become Ghosts &amp; play from the 35-card Ghost Deck — usable standalone or with Revenant!
            </Text>
          </View>
          <View
            style={[
              styles.expansionToggle,
              gameState.ghostEnabled && styles.ghostExpansionToggleOn,
            ]}
          >
            <Text style={[styles.expansionToggleText, gameState.ghostEnabled && { color: '#10141C' }]}>
              {gameState.ghostEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </Pressable>

        {/* Optional Necromancer Expansion Toggle */}
        <Pressable
          disabled={!gameState.isHost}
          onPress={() => onSetExpansion({ necromancerEnabled: !gameState.necromancerEnabled })}
          style={[
            styles.expansionCard,
            { borderColor: 'rgba(217, 142, 43, 0.4)', backgroundColor: 'rgba(24, 16, 8, 0.72)' },
            gameState.necromancerEnabled && styles.necroExpansionCardOn,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.expansionTitle, { color: '#F0B65E' }]}>
              💀 NECROMANCER EXPANSION {gameState.necromancerEnabled ? '• ON' : '• OFF'}
            </Text>
            <Text style={styles.expansionSub}>
              Replaces 1 Human with the Necromancer (5 wounds), adds 6 Sigils to main deck, &amp; unlocks the 28-card black Zombie Deck (4+ players with Revenant).
            </Text>
          </View>
          <View
            style={[
              styles.expansionToggle,
              gameState.necromancerEnabled && styles.necroExpansionToggleOn,
            ]}
          >
            <Text style={[styles.expansionToggleText, gameState.necromancerEnabled && { color: '#120A04' }]}>
              {gameState.necromancerEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </Pressable>

        {/* Optional Krampus Expansion Toggle */}
        <Pressable
          disabled={!gameState.isHost}
          onPress={() => onSetExpansion({ krampusEnabled: !gameState.krampusEnabled })}
          style={[
            styles.expansionCard,
            { borderColor: 'rgba(204, 41, 54, 0.45)', backgroundColor: 'rgba(8, 30, 18, 0.78)' },
            gameState.krampusEnabled && styles.krampusExpansionCardOn,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.expansionTitle, { color: '#FF8A94' }]}>
              🎅 KRAMPUS EXPANSION {gameState.krampusEnabled ? '• ON' : '• OFF'}
            </Text>
            <Text style={styles.expansionSub}>
              Reveals Krampus (+1 max player), deals secret Naughty/Nice cards, &amp; unlocks the 40-card Krampus Deck!
            </Text>
          </View>
          <View
            style={[
              styles.expansionToggle,
              gameState.krampusEnabled && styles.krampusExpansionToggleOn,
            ]}
          >
            <Text style={[styles.expansionToggleText, gameState.krampusEnabled && { color: '#FFFFFF' }]}>
              {gameState.krampusEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </Pressable>

        {/* Optional Werewolf Expansion Toggle */}
        <Pressable
          disabled={!gameState.isHost}
          onPress={() => onSetExpansion({ werewolfEnabled: !gameState.werewolfEnabled })}
          style={[
            styles.expansionCard,
            { borderColor: 'rgba(76, 140, 230, 0.45)', backgroundColor: 'rgba(8, 22, 48, 0.78)' },
            gameState.werewolfEnabled && styles.werewolfExpansionCardOn,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.expansionTitle, { color: '#7FB6FF' }]}>
              🐺 WEREWOLF EXPANSION {gameState.werewolfEnabled ? '• ON' : '• OFF'}
            </Text>
            <Text style={styles.expansionSub}>
              Replaces 1 Human (2 at 8+P) with Alpha Werewolves (+2 max players), adds 20 main cards, &amp; unlocks the 49-card royal-blue Wolf Deck + Hybrids!
            </Text>
          </View>
          <View
            style={[
              styles.expansionToggle,
              gameState.werewolfEnabled && styles.werewolfExpansionToggleOn,
            ]}
          >
            <Text style={[styles.expansionToggleText, gameState.werewolfEnabled && { color: '#FFFFFF' }]}>
              {gameState.werewolfEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </Pressable>

        {/* Players */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>
              PLAYERS ({count}/{gameState.maxPlayers})
            </Text>
            {gameState.isHost && count < gameState.maxPlayers && (
              <Pressable onPress={onAddBot} style={styles.addBotBtn}>
                <Text style={styles.addBotText}>+ SUMMON AI GUEST</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.playerList}>
            {gameState.players.map((p) => (
              <View key={p.id} style={styles.playerRow}>
                <View style={styles.playerCrestWrap}>
                  <Text style={styles.playerCrest}>{p.crest}</Text>
                </View>
                <View style={styles.playerMeta}>
                  <Text style={styles.playerName}>
                    {p.name}{' '}
                    {p.isSelf && <Text style={styles.youTag}>(You)</Text>}
                  </Text>
                  <Text style={styles.playerRole}>
                    {p.isHost ? 'Host' : p.isBot ? 'AI Guest' : 'Connected'}
                  </Text>
                </View>
                {gameState.isHost && p.isBot && (
                  <Pressable onPress={() => onRemoveBot(p.id)} style={styles.removeBtn}>
                    <Text style={styles.removeText}>✕</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Timer */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ROUND CLOCK</Text>
          <View style={styles.timerRow}>
            {TIMER_OPTIONS.map((opt) => {
              const active = gameState.turnTimerSeconds === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  disabled={!gameState.isHost}
                  onPress={() => onSetTimer(opt.value)}
                  style={[
                    styles.timerBtn,
                    active && styles.timerBtnActive,
                    !gameState.isHost && !active && { opacity: 0.55 },
                  ]}
                >
                  <Text style={[styles.timerBtnText, active && styles.timerBtnTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {gameState.isHost ? (
          <Pressable
            onPress={onStartGame}
            disabled={!canStart}
            style={({ pressed }) => [
              styles.startBtn,
              SHADOWS.crimsonGlow,
              !canStart && { opacity: 0.45 },
              pressed && { transform: [{ scale: 0.985 }] },
            ]}
          >
            <Text style={styles.startBtnText}>
              {canStart
                ? 'ASSIGN SECRET ROLES & BEGIN'
                : `NEED ${gameState.minPlayers}+ PLAYERS TO START`}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.waitingBox}>
            <Text style={styles.waitingText}>
              Waiting for the host to deal secret roles and start Bite...
            </Text>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 34,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topTitle: {
    fontFamily: FONTS.display,
    fontSize: 16,
    letterSpacing: 2.2,
    color: COLORS.goldBright,
  },
  topBtn: {
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 4, 8, 0.6)',
  },
  topBtnText: {
    fontFamily: FONTS.display,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.parchmentSoft,
  },
  sealCard: {
    backgroundColor: 'rgba(28, 12, 22, 0.85)',
    borderWidth: 1.4,
    borderColor: COLORS.goldHairline,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    position: 'relative',
  },
  cTL: { position: 'absolute', top: 6, left: 6 },
  cTR: { position: 'absolute', top: 6, right: 6 },
  cBL: { position: 'absolute', bottom: 6, left: 6 },
  cBR: { position: 'absolute', bottom: 6, right: 6 },
  sealEyebrow: {
    fontFamily: FONTS.display,
    fontSize: 10,
    letterSpacing: 2.2,
    color: COLORS.gold,
  },
  sealCode: {
    fontFamily: FONTS.display,
    fontSize: 46,
    letterSpacing: 12,
    color: COLORS.goldBright,
    marginTop: 2,
    paddingLeft: 12,
  },
  sealUrl: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.parchmentDim,
    marginBottom: 10,
  },
  qrWrap: {
    padding: 7,
    backgroundColor: COLORS.parchment,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.gold,
  },
  qrHint: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 14,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
    marginTop: 8,
  },
  gold: {
    color: COLORS.goldBright,
    fontFamily: FONTS.bodyBold,
  },
  distCard: {
    backgroundColor: 'rgba(139, 18, 40, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    borderRadius: 12,
    padding: 11,
    alignItems: 'center',
    gap: 8,
  },
  distTitle: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: COLORS.gold,
  },
  distRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },
  distPill: {
    backgroundColor: 'rgba(10, 4, 8, 0.72)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  distText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.parchment,
  },
  distWait: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 15,
    color: COLORS.parchmentSoft,
  },
  section: { gap: 9 },
  expansionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(18, 28, 22, 0.72)',
    borderWidth: 1.2,
    borderColor: 'rgba(63, 168, 101, 0.35)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  expansionCardOn: {
    backgroundColor: 'rgba(26, 68, 42, 0.45)',
    borderColor: '#3FA865',
  },
  ghostExpansionCardOn: {
    backgroundColor: 'rgba(216, 224, 236, 0.16)',
    borderColor: '#E5E9F0',
  },
  ghostExpansionToggleOn: {
    borderColor: '#FFFFFF',
    backgroundColor: '#E5E9F0',
  },
  necroExpansionCardOn: {
    backgroundColor: 'rgba(72, 46, 12, 0.5)',
    borderColor: '#D98E2B',
  },
  necroExpansionToggleOn: {
    borderColor: '#FFD28A',
    backgroundColor: '#D98E2B',
  },
  krampusExpansionCardOn: {
    backgroundColor: 'rgba(12, 54, 28, 0.7)',
    borderColor: '#CC2936',
  },
  krampusExpansionToggleOn: {
    borderColor: '#FF8A94',
    backgroundColor: '#CC2936',
  },
  werewolfExpansionCardOn: {
    backgroundColor: 'rgba(14, 46, 108, 0.62)',
    borderColor: '#4C8CE6',
  },
  werewolfExpansionToggleOn: {
    borderColor: '#98C4FF',
    backgroundColor: '#1E5CC2',
  },
  expansionTitle: {
    fontFamily: FONTS.display,
    fontSize: 11.5,
    letterSpacing: 1.1,
    color: '#7CE2A0',
  },
  expansionSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.parchmentSoft,
    lineHeight: 16,
    marginTop: 2,
  },
  expansionToggle: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: 'rgba(10, 4, 8, 0.6)',
  },
  expansionToggleOn: {
    borderColor: '#7CE2A0',
    backgroundColor: '#2E7D4C',
  },
  expansionToggleText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    color: COLORS.parchment,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: FONTS.display,
    fontSize: 11.5,
    letterSpacing: 1.6,
    color: COLORS.gold,
  },
  addBotBtn: {
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addBotText: {
    fontFamily: FONTS.display,
    fontSize: 9.5,
    letterSpacing: 0.8,
    color: COLORS.goldBright,
  },
  playerList: { gap: 7 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: 'rgba(18, 8, 14, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
    borderRadius: 11,
    padding: 9,
  },
  playerCrestWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(139, 18, 40, 0.28)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerCrest: { fontSize: 18 },
  playerMeta: { flex: 1 },
  playerName: {
    fontFamily: FONTS.display,
    fontSize: 13.5,
    color: COLORS.parchment,
  },
  youTag: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 14,
    color: COLORS.goldBright,
  },
  playerRole: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.parchmentDim,
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(209, 75, 89, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { color: COLORS.danger, fontSize: 13 },
  timerRow: { flexDirection: 'row', gap: 8 },
  timerBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    backgroundColor: 'rgba(18, 8, 14, 0.8)',
    alignItems: 'center',
  },
  timerBtnActive: {
    borderColor: COLORS.goldBright,
    backgroundColor: 'rgba(139, 18, 40, 0.4)',
  },
  timerBtnText: {
    fontFamily: FONTS.display,
    fontSize: 12,
    color: COLORS.parchmentDim,
  },
  timerBtnTextActive: { color: COLORS.goldBright },
  errorBox: {
    backgroundColor: 'rgba(184, 29, 56, 0.24)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: '#FFD7DC',
    textAlign: 'center',
  },
  startBtn: {
    backgroundColor: COLORS.crimson,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  startBtnText: {
    fontFamily: FONTS.display,
    fontSize: 13.5,
    letterSpacing: 1.8,
    color: COLORS.parchment,
  },
  waitingBox: {
    backgroundColor: 'rgba(28, 12, 22, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  waitingText: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 16,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
  },
});
