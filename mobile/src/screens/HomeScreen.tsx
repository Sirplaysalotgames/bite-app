import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BITE_LOGO_IMAGE, PARLOR_BG_IMAGE } from '../cards';
import { COLORS, CREST_OPTIONS, FONTS, SHADOWS } from '../theme';
import { ConnectionStatus } from '../hooks/useGameClient';
import { FiligreeCorner } from '../components/VictorianIcons';

interface HomeScreenProps {
  serverUrl: string;
  playerName: string;
  crest: string;
  status: ConnectionStatus;
  errorMessage: string | null;
  lastSession: { roomCode: string; serverUrl: string } | null;
  onSetServerUrl: (url: string) => void;
  onSetCrest: (crest: string) => void;
  onCreateRoom: (name: string, crest: string, urlOverride?: string) => void;
  onJoinRoom: (code: string, name: string, crest: string, urlOverride?: string) => void;
  onResumeSession: () => void;
  onDismissSession: () => void;
  onOpenRules: () => void;
  onClearError: () => void;
}

export function HomeScreen({
  serverUrl,
  playerName,
  crest,
  status,
  errorMessage,
  lastSession,
  onSetServerUrl,
  onSetCrest,
  onCreateRoom,
  onJoinRoom,
  onResumeSession,
  onDismissSession,
  onOpenRules,
  onClearError,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, 20) + 14;
  const bottomPad = Math.max(insets.bottom, 16) + 22;
  const [nameInput, setNameInput] = useState(playerName);
  const [joinCode, setJoinCode] = useState('');
  const [urlInput, setUrlInput] = useState(serverUrl);
  const [mode, setMode] = useState<'main' | 'join'>('main');
  const [showServerConfig, setShowServerConfig] = useState(false);

  const isBusy = status === 'connecting';

  const handleCreate = () => {
    onClearError();
    onSetServerUrl(urlInput);
    onCreateRoom(nameInput, crest, urlInput);
  };

  const handleJoin = () => {
    onClearError();
    onSetServerUrl(urlInput);
    onJoinRoom(joinCode, nameInput, crest, urlInput);
  };

  return (
    <ImageBackground source={PARLOR_BG_IMAGE} style={styles.bg} resizeMode="cover">
      <LinearGradient
        colors={['rgba(10, 4, 8, 0.35)', 'rgba(13, 5, 10, 0.72)', 'rgba(10, 4, 8, 0.96)']}
        locations={[0, 0.45, 0.85]}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: topPad, paddingBottom: bottomPad },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top utility bar */}
          <View style={styles.topRow}>
            <Pressable
              onPress={() => setShowServerConfig((v) => !v)}
              style={styles.serverPill}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      status === 'connected'
                        ? '#5EC27F'
                        : status === 'error'
                          ? COLORS.danger
                          : COLORS.gold,
                  },
                ]}
              />
              <Text style={styles.serverPillText} numberOfLines={1}>
                {showServerConfig ? 'Hide Server' : 'Parlor Server'}
              </Text>
            </Pressable>

            <Pressable onPress={onOpenRules} style={styles.codexBtn}>
              <Text style={styles.codexBtnText}>CODEX ?</Text>
            </Pressable>
          </View>

          {/* Expandable server address box */}
          {showServerConfig && (
            <View style={styles.serverCard}>
              <Text style={styles.fieldLabel}>MULTIPLAYER SERVER (WI-FI OR URL)</Text>
              <TextInput
                value={urlInput}
                onChangeText={setUrlInput}
                placeholder="wss://bite-server.onrender.com"
                placeholderTextColor={COLORS.parchmentDim}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              <Text style={styles.serverHint}>
                All players on the same Wi-Fi enter the IP shown when you run{' '}
                <Text style={styles.mono}>npm start</Text> inside <Text style={styles.mono}>server/</Text>.
              </Text>
            </View>
          )}

          {/* Spacer pushing title over shadowed parlor lower half */}
          <View style={styles.heroSpace}>
            <Text style={styles.eyebrow}>3–10 PLAYERS • SECRET ROLES</Text>
            <Image
              source={BITE_LOGO_IMAGE}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bite"
            />
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerGlyph}>◆</Text>
              <View style={styles.dividerLine} />
            </View>
            <Text style={styles.tagline}>
              A game by Evan Ward • Artwork by Daniel Humble
            </Text>
          </View>

          {/* Rejoin banner */}
          {lastSession && (
            <View style={styles.rejoinBanner}>
              <View style={styles.flex}>
                <Text style={styles.rejoinTitle}>
                  Resume Parlor {lastSession.roomCode}?
                </Text>
                <Text style={styles.rejoinSub}>{lastSession.serverUrl}</Text>
              </View>
              <Pressable onPress={onResumeSession} style={styles.rejoinBtn}>
                <Text style={styles.rejoinBtnText}>REJOIN</Text>
              </Pressable>
              <Pressable onPress={onDismissSession} style={styles.dismissBtn}>
                <Text style={styles.dismissText}>✕</Text>
              </Pressable>
            </View>
          )}

          {/* Main gilded panel */}
          <View style={styles.panel}>
            <View style={styles.cTL} pointerEvents="none">
              <FiligreeCorner size={18} position="tl" />
            </View>
            <View style={styles.cTR} pointerEvents="none">
              <FiligreeCorner size={18} position="tr" />
            </View>
            <View style={styles.cBL} pointerEvents="none">
              <FiligreeCorner size={18} position="bl" />
            </View>
            <View style={styles.cBR} pointerEvents="none">
              <FiligreeCorner size={18} position="br" />
            </View>

            <Text style={styles.fieldLabel}>YOUR NOBLE TITLE</Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="e.g. Lady Carmilla"
              placeholderTextColor={COLORS.parchmentDim}
              maxLength={18}
              style={styles.input}
            />

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>CHOOSE YOUR CREST</Text>
            <View style={styles.crestRow}>
              {CREST_OPTIONS.map((c) => {
                const active = crest === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => onSetCrest(c)}
                    style={[styles.crestBtn, active && styles.crestBtnActive]}
                  >
                    <Text style={styles.crestEmoji}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>

            {errorMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            {mode === 'main' ? (
              <View style={styles.btnStack}>
                <Pressable
                  onPress={handleCreate}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    SHADOWS.crimsonGlow,
                    pressed && styles.pressed,
                  ]}
                >
                  {isBusy ? (
                    <ActivityIndicator color={COLORS.parchment} />
                  ) : (
                    <Text style={styles.primaryBtnText}>HOST A PARLOR</Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    onClearError();
                    setMode('join');
                  }}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.secondaryBtnText}>JOIN BY SEAL CODE</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.btnStack}>
                <Text style={[styles.fieldLabel, { marginTop: 2 }]}>
                  4-LETTER PARLOR SEAL
                </Text>
                <TextInput
                  value={joinCode}
                  onChangeText={(t) => setJoinCode(t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
                  placeholder="NOCT"
                  placeholderTextColor={COLORS.parchmentDim}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={[styles.input, styles.codeInput]}
                />

                <Pressable
                  onPress={handleJoin}
                  disabled={isBusy || joinCode.length < 4}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    (isBusy || joinCode.length < 4) && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  {isBusy ? (
                    <ActivityIndicator color={COLORS.parchment} />
                  ) : (
                    <Text style={styles.primaryBtnText}>ENTER PARLOR</Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    onClearError();
                    setMode('main');
                  }}
                  style={styles.backLink}
                >
                  <Text style={styles.backLinkText}>← Back</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.void },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 34,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(17, 7, 14, 0.78)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  serverPillText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.parchmentSoft,
  },
  codexBtn: {
    backgroundColor: 'rgba(17, 7, 14, 0.78)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  codexBtnText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: COLORS.goldBright,
  },
  serverCard: {
    marginTop: 10,
    backgroundColor: 'rgba(17, 7, 14, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 12,
    padding: 12,
  },
  serverHint: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 13.5,
    color: COLORS.parchmentDim,
    marginTop: 6,
    lineHeight: 18,
  },
  mono: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.goldBright,
  },
  heroSpace: {
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 18,
  },
  logo: {
    width: 148,
    height: 195,
    marginTop: 6,
    marginBottom: 2,
  },
  eyebrow: {
    fontFamily: FONTS.displayRegular,
    fontSize: 11,
    letterSpacing: 4,
    color: COLORS.gold,
    marginBottom: 6,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 64,
    lineHeight: 68,
    color: COLORS.parchment,
    textAlign: 'center',
    letterSpacing: 12,
    paddingLeft: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 16,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '62%',
    marginVertical: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.goldHairline,
  },
  dividerGlyph: {
    color: COLORS.goldBright,
    fontSize: 11,
  },
  tagline: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 18,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
    lineHeight: 24,
  },
  rejoinBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(40, 16, 28, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  rejoinTitle: {
    fontFamily: FONTS.display,
    fontSize: 12.5,
    color: COLORS.goldBright,
  },
  rejoinSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.parchmentDim,
  },
  rejoinBtn: {
    backgroundColor: COLORS.crimson,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  rejoinBtnText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    color: COLORS.parchment,
    letterSpacing: 1,
  },
  dismissBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dismissText: {
    color: COLORS.parchmentDim,
    fontSize: 14,
  },
  panel: {
    backgroundColor: 'rgba(18, 8, 14, 0.9)',
    borderWidth: 1.2,
    borderColor: COLORS.goldHairline,
    borderRadius: 18,
    padding: 18,
    position: 'relative',
  },
  cTL: { position: 'absolute', top: 6, left: 6 },
  cTR: { position: 'absolute', top: 6, right: 6 },
  cBL: { position: 'absolute', bottom: 6, left: 6 },
  cBR: { position: 'absolute', bottom: 6, right: 6 },
  fieldLabel: {
    fontFamily: FONTS.display,
    fontSize: 10,
    letterSpacing: 1.6,
    color: COLORS.gold,
    marginBottom: 6,
  },
  input: {
    backgroundColor: 'rgba(10, 4, 8, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.34)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.parchment,
    fontFamily: FONTS.bodyBold,
    fontSize: 18,
  },
  codeInput: {
    fontFamily: FONTS.display,
    fontSize: 28,
    letterSpacing: 10,
    textAlign: 'center',
    color: COLORS.goldBright,
  },
  crestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  crestBtn: {
    width: '18.2%',
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    backgroundColor: 'rgba(10, 4, 8, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestBtnActive: {
    borderColor: COLORS.goldBright,
    borderWidth: 1.8,
    backgroundColor: 'rgba(139, 18, 40, 0.38)',
  },
  crestEmoji: {
    fontSize: 21,
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: 'rgba(184, 29, 56, 0.25)',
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
  btnStack: {
    marginTop: 16,
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: COLORS.crimson,
    borderWidth: 1.4,
    borderColor: COLORS.gold,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: FONTS.display,
    fontSize: 14.5,
    letterSpacing: 2,
    color: COLORS.parchment,
  },
  secondaryBtn: {
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1.2,
    borderColor: COLORS.goldHairline,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    letterSpacing: 1.8,
    color: COLORS.goldBright,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.92,
  },
  backLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  backLinkText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    color: COLORS.parchmentDim,
  },
});
