import React, { useEffect, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARD_DEFS, getCardImage, ROLE_CARD_BACK_IMAGE, ROLE_DEFS } from '../cards';
import { COLORS, FONTS } from '../theme';
import { BiteCardId, GameStateView } from '../types';
import { GameCard } from './GameCard';
import { BiteTokenIcon, WoundTokenIcon } from './VictorianIcons';
import { playCardFlick } from '../utils/sfx';

interface TableInspectorModalProps {
  visible: boolean;
  gameState: GameStateView;
  focusPlayerId?: string | null;
  onClose: () => void;
}

export function TableInspectorModal({
  visible,
  gameState,
  focusPlayerId = null,
  onClose,
}: TableInspectorModalProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 14;
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(focusPlayerId);
  const [zoomCardId, setZoomCardId] = useState<BiteCardId | null>(null);
  const [zoomCardUid, setZoomCardUid] = useState<string | undefined>(undefined);
  const [zoomImage, setZoomImage] = useState<ImageSourcePropType | null>(null);

  useEffect(() => {
    if (visible) {
      setSelectedPlayerId(focusPlayerId);
      setZoomCardId(null);
      setZoomCardUid(undefined);
      setZoomImage(null);
    }
  }, [visible, focusPlayerId]);

  const displayedPlayers = selectedPlayerId
    ? gameState.players.filter((p) => p.id === selectedPlayerId)
    : gameState.players;

  const focusedPlayer = selectedPlayerId
    ? gameState.players.find((p) => p.id === selectedPlayerId)
    : null;

  const cardSize = focusedPlayer ? 'hand' : 'mini';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <LinearGradient colors={['#210E19', '#12070E']} style={[styles.sheet, { paddingBottom: bottomPad }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.title} numberOfLines={1}>
                {focusedPlayer
                  ? `${focusedPlayer.crest} ${focusedPlayer.name.toUpperCase()}`
                  : 'TABLE INSPECTOR'}
              </Text>
              <Text style={styles.subtitle}>
                Round {gameState.round} • Tap any card to zoom
              </Text>
            </View>
            {focusedPlayer && (
              <Pressable
                onPress={() => setSelectedPlayerId(null)}
                style={styles.allBtn}
              >
                <Text style={styles.allBtnText}>All</Text>
              </Pressable>
            )}
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Peace played banner — visible to ALL players */}
            {gameState.roundPeaceCount > 0 && (
              <Pressable
                onPress={() => {
                  playCardFlick();
                  setZoomCardId('peace');
                }}
                style={styles.peaceBanner}
              >
                <GameCard cardId="peace" size="mini" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.peaceTitle}>
                    🕊 PEACE PLAYED THIS ROUND (×{gameState.roundPeaceCount})
                  </Text>
                  <Text style={styles.peaceSub}>
                    All living non-Cursed players remove or prevent {gameState.roundPeaceCount} Wound or Bite token(s) this round.
                  </Text>
                </View>
              </Pressable>
            )}

            {displayedPlayers.map((p) => {
              const showRole = p.revealedRole && (!p.alive || p.roleRevealed || p.isAlly);
              const rDef = showRole && p.revealedRole ? ROLE_DEFS[p.revealedRole] : null;
              return (
                <View
                  key={p.id}
                  style={[
                    styles.playerCard,
                    !p.alive && styles.playerDead,
                    p.isZombie && p.alive && { borderColor: '#8CB84A' },
                    p.isHybrid && p.alive && { borderColor: '#B96CE6' },
                    p.wolfTransformed && !p.isHybrid && p.alive && { borderColor: '#4C8CE6' },
                    p.isKnownNecromancer && !p.isSelf && { borderColor: '#D98E2B' },
                  ]}
                >
                  <View style={styles.playerHead}>
                    <Text style={styles.crest}>{p.crest}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.playerName}>
                        {p.name}
                        {p.isSelf ? ' (You)' : ''}
                        {p.isZombie && p.alive ? ' — ZOMBIE' : ''}
                        {p.isHybrid && p.alive ? ' — HYBRID' : p.wolfTransformed && p.alive ? ' — WEREWOLF' : ''}
                        {!p.alive ? (p.isGhost ? ' — GHOST' : ' — SLAIN') : ''}
                      </Text>
                      {p.isZombie && p.alive ? (
                        <Text style={[styles.roleNote, { color: '#8CB84A' }]}>
                          Zombie (Necromancer Team • 4 wounds to kill)
                        </Text>
                      ) : p.isHybrid && p.alive ? (
                        <Text style={[styles.roleNote, { color: '#D89CFF' }]}>
                          🦇🐺 Hybrid (Solo Team • 5 wounds + Stake or Silver Bullet)
                        </Text>
                      ) : p.wolfTransformed && p.alive ? (
                        <Text style={[styles.roleNote, { color: '#7FB6FF' }]}>
                          🐺 Transformed Werewolf (Revolver + Silver Bullet at 3+ wounds)
                        </Text>
                      ) : p.isWolfAlly && !p.isSelf && p.alive ? (
                        <Text style={[styles.roleNote, { color: '#7FB6FF' }]}>
                          🐺 Werewolf Pack Ally
                        </Text>
                      ) : p.isKnownNecromancer && !p.isSelf ? (
                        <Text style={[styles.roleNote, { color: '#F0B65E' }]}>
                          💀 Necromancer (Your Master)
                        </Text>
                      ) : rDef ? (
                        <Text style={[styles.roleNote, { color: rDef.accent }]}>
                          {p.curedOriginal ? 'Cured Vampire ("Human")' : rDef.name}
                        </Text>
                      ) : null}
                      {p.nonStatus && (
                        <Text
                          style={[
                            styles.roleNote,
                            { color: p.nonStatus === 'nice' ? '#7EF5F5' : '#FF9EAA' },
                          ]}
                        >
                          {p.nonRevealed ? '🔒 ' : '❄️ '}
                          {p.nonStatus === 'nice' ? 'NICE' : 'NAUGHTY'}
                          {!p.nonRevealed && p.nonKnownToKrampus ? ' (Known to Krampus)' : ''}
                        </Text>
                      )}
                      {p.turnedRevealed && p.alive && (
                        <Text style={styles.turnedNote}>Revealed: Turned Vampire</Text>
                      )}
                    </View>
                    <View style={styles.statRow}>
                      <WoundTokenIcon size={14} />
                      <Text style={styles.statText}> {p.wounds}  </Text>
                      <BiteTokenIcon size={14} />
                      <Text style={styles.statText}> {p.biteTokens}</Text>
                      <View style={styles.downCountBadge}>
                        <Text style={styles.downCountText}>
                          {(p.revealedKeepDown?.length || 0) > 0
                            ? `${Math.max(0, p.keepDownCount - (p.revealedKeepDown?.length || 0))} DOWN • ${p.revealedKeepDown?.length} REV`
                            : `${p.keepDownCount} DOWN`}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Role Card (Slain/revealed face-up, otherwise official gold-and-white Role Card Back) */}
                  <View style={styles.subBlock}>
                    <Text style={styles.subLabel}>
                      {!p.alive
                        ? 'SLAIN ROLE CARD'
                        : p.roleRevealed
                          ? 'REVEALED ROLE CARD'
                          : 'ROLE CARD (HIDDEN)'}
                    </Text>
                    {rDef?.image && (!p.alive || p.roleRevealed) ? (
                      <Pressable
                        onPress={() => {
                          playCardFlick();
                          setZoomImage(rDef.image || null);
                        }}
                        style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}
                      >
                        <View
                          style={[
                            styles.roleCardWrap,
                            focusedPlayer ? styles.roleCardHand : styles.roleCardMini,
                            { borderColor: rDef.accent },
                          ]}
                        >
                          <Image
                            source={rDef.image}
                            style={styles.roleCardImg}
                            resizeMode="contain"
                          />
                        </View>
                        <Text style={styles.cardName} numberOfLines={1}>
                          {p.curedOriginal ? 'Cured Vamp' : rDef.name}
                        </Text>
                      </Pressable>
                    ) : (
                      <View style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}>
                        <View
                          style={[
                            styles.roleCardWrap,
                            focusedPlayer ? styles.roleCardHand : styles.roleCardMini,
                            { borderColor: COLORS.gold, backgroundColor: '#3A0308' },
                          ]}
                        >
                          <Image
                            source={ROLE_CARD_BACK_IMAGE}
                            style={styles.roleCardImg}
                            resizeMode="contain"
                          />
                        </View>
                        <Text style={styles.cardName} numberOfLines={1}>
                          Hidden Role
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Face-Down (Keep Down) Cards — Suspicion-revealed cards remain visibly face-up until discarded! */}
                  <View style={styles.subBlock}>
                    <Text style={styles.subLabel}>
                      FACE-DOWN CARDS ({p.keepDownCount}
                      {(p.revealedKeepDown?.length || 0) > 0
                        ? ` • ${p.revealedKeepDown?.length} REVEALED`
                        : ''}
                      )
                    </Text>
                    {p.keepDownCount === 0 ? (
                      <Text style={styles.noneText}>None</Text>
                    ) : (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.cardRow}
                      >
                        {(p.revealedKeepDownItems && p.revealedKeepDownItems.length > 0
                          ? p.revealedKeepDownItems
                          : (p.revealedKeepDown || []).map((cid, i) => ({ uid: `rev_fb_${i}`, cardId: cid }))
                        ).map((item, idx) => (
                          <Pressable
                            key={`rev_kd_${p.id}_${item.uid}_${idx}`}
                            onPress={() => {
                              playCardFlick();
                              setZoomCardId(item.cardId);
                              setZoomCardUid(item.uid);
                            }}
                            style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}
                          >
                            <GameCard cardId={item.cardId} cardUid={item.uid} size={cardSize} />
                            <Text style={styles.revealedCardName} numberOfLines={1}>
                              {CARD_DEFS[item.cardId]?.name}
                            </Text>
                            <Text style={styles.revealedBadgeText}>REVEALED</Text>
                          </Pressable>
                        ))}
                        {Array.from({
                          length: Math.max(0, p.keepDownCount - (p.revealedKeepDown?.length || 0)),
                        }).map((_, idx) => (
                          <View
                            key={`kd_${p.id}_${idx}`}
                            style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}
                          >
                            <GameCard cardId="wound" size={cardSize} faceDown />
                            <Text style={styles.cardName} numberOfLines={1}>
                              Hidden #{idx + 1}
                            </Text>
                          </View>
                        ))}
                      </ScrollView>
                    )}
                  </View>

                  {/* Face-Up (Keep Up) Cards */}
                  <View style={styles.subBlock}>
                    <Text style={styles.subLabel}>
                      FACE-UP CARDS ({p.keepUp.length})
                    </Text>
                    {p.keepUp.length === 0 ? (
                      <Text style={styles.noneText}>None</Text>
                    ) : (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.cardRow}
                      >
                        {(p.keepUpItems && p.keepUpItems.length > 0
                          ? p.keepUpItems
                          : p.keepUp.map((cid, i) => ({ uid: `ku_fb_${i}`, cardId: cid }))
                        ).map((item, idx) => (
                          <Pressable
                            key={`ku_${item.uid}_${idx}`}
                            onPress={() => {
                              playCardFlick();
                              setZoomCardId(item.cardId);
                              setZoomCardUid(item.uid);
                            }}
                            style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}
                          >
                            <GameCard cardId={item.cardId} cardUid={item.uid} size={cardSize} />
                            <Text style={styles.cardName} numberOfLines={1}>
                              {CARD_DEFS[item.cardId]?.name}
                            </Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    )}
                  </View>

                  {/* Instant Cards Received This Round */}
                  <View style={styles.subBlock}>
                    <Text style={styles.subLabel}>
                      INSTANTS RECEIVED THIS ROUND ({p.roundInstantsReceived.length})
                    </Text>
                    {p.roundInstantsReceived.length === 0 ? (
                      <Text style={styles.noneText}>None yet</Text>
                    ) : (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.cardRow}
                      >
                        {(p.roundInstantItems && p.roundInstantItems.length > 0
                          ? p.roundInstantItems
                          : p.roundInstantsReceived.map((cid, i) => ({ uid: `inst_fb_${i}`, cardId: cid }))
                        ).map((item, idx) => (
                          <Pressable
                            key={`inst_${item.uid}_${idx}`}
                            onPress={() => {
                              playCardFlick();
                              setZoomCardId(item.cardId);
                              setZoomCardUid(item.uid);
                            }}
                            style={focusedPlayer ? styles.cardItemLarge : styles.cardItem}
                          >
                            <GameCard cardId={item.cardId} cardUid={item.uid} size={cardSize} />
                            <Text style={styles.cardName} numberOfLines={1}>
                              {CARD_DEFS[item.cardId]?.name}
                            </Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>CLOSE INSPECTOR</Text>
          </Pressable>
        </LinearGradient>

        {/* Full-screen card zoom overlay inside inspector */}
        {((zoomCardId && getCardImage(zoomCardId, { cardUid: zoomCardUid })) || zoomImage) && (
          <Pressable
            style={styles.zoomOverlay}
            onPress={() => {
              setZoomCardId(null);
              setZoomCardUid(undefined);
              setZoomImage(null);
            }}
          >
            <Image
              source={zoomImage || (zoomCardId ? getCardImage(zoomCardId, { cardUid: zoomCardUid }) : undefined)}
              style={styles.zoomCardImg}
              resizeMode="contain"
            />
            <Text style={styles.zoomHint}>Tap anywhere to close</Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 2, 5, 0.84)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1.5,
    borderColor: COLORS.goldHairline,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 16.5,
    letterSpacing: 1.5,
    color: COLORS.goldBright,
  },
  subtitle: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 14,
    color: COLORS.parchmentDim,
    marginTop: 2,
  },
  allBtn: {
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  allBtnText: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    color: COLORS.goldBright,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: COLORS.parchment, fontSize: 15 },
  scroll: { paddingVertical: 14, gap: 10 },
  peaceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(130, 199, 126, 0.16)',
    borderWidth: 1.3,
    borderColor: '#82C77E',
    borderRadius: 12,
    padding: 10,
  },
  peaceTitle: {
    fontFamily: FONTS.display,
    fontSize: 11.5,
    color: '#A9E8A4',
    letterSpacing: 0.7,
  },
  peaceSub: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.parchmentSoft,
    marginTop: 2,
    lineHeight: 17,
  },
  playerCard: {
    backgroundColor: 'rgba(10, 4, 8, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.24)',
    borderRadius: 13,
    padding: 11,
    gap: 9,
  },
  playerDead: { opacity: 0.78 },
  roleCardWrap: {
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: '#050203',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardHand: {
    width: 112,
    height: 153,
    borderRadius: 12,
  },
  roleCardMini: {
    width: 50,
    height: 68,
    borderRadius: 6,
  },
  roleCardImg: {
    width: '100%',
    height: '100%',
  },
  playerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.14)',
    paddingBottom: 6,
  },
  crest: { fontSize: 18 },
  playerName: {
    fontFamily: FONTS.display,
    fontSize: 12.5,
    color: COLORS.parchment,
  },
  roleNote: { fontFamily: FONTS.bodyBold, fontSize: 12.5 },
  turnedNote: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.danger },
  revealedCardName: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: COLORS.goldBright,
    textAlign: 'center',
  },
  revealedBadgeText: {
    fontFamily: FONTS.display,
    fontSize: 7.5,
    letterSpacing: 0.6,
    color: COLORS.goldBright,
    textAlign: 'center',
  },
  statRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap' },
  statText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.parchmentSoft },
  downCountBadge: {
    marginLeft: 8,
    backgroundColor: 'rgba(139, 18, 40, 0.42)',
    borderWidth: 1,
    borderColor: COLORS.goldHairline,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  downCountText: {
    fontFamily: FONTS.display,
    fontSize: 9,
    letterSpacing: 0.6,
    color: COLORS.goldBright,
  },
  subBlock: { gap: 5 },
  subLabel: {
    fontFamily: FONTS.display,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: COLORS.gold,
  },
  noneText: { fontFamily: FONTS.bodyItalic, fontSize: 13, color: COLORS.parchmentDim },
  cardRow: { gap: 10, paddingVertical: 2 },
  cardItem: { alignItems: 'center', width: 54, gap: 2 },
  cardItemLarge: { alignItems: 'center', width: 114, gap: 4 },
  cardName: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.parchmentSoft,
    textAlign: 'center',
  },
  doneBtn: {
    marginTop: 12,
    backgroundColor: COLORS.crimson,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  doneBtnText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    color: COLORS.parchment,
    letterSpacing: 1.6,
  },
  zoomOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6, 2, 5, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 50,
  },
  zoomCardImg: {
    width: 310,
    height: 423,
    borderRadius: 14,
  },
  zoomHint: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 14,
    color: COLORS.parchmentDim,
    marginTop: 10,
  },
});
