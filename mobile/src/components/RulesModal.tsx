import React, { useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALL_CARD_IDS, CARD_DEFS, GHOST_CARD_COUNTS, GHOST_CARD_IDS, KRAMPUS_CARD_COUNTS, KRAMPUS_CARD_IDS, NON_NAUGHTY_IMAGE, NON_NICE_IMAGE, REVENANT_CARD_IDS, ROLE_DEFS, ROLE_TABLE, WEREWOLF_CARD_COUNTS, WEREWOLF_CARD_IDS, WEREWOLF_MAIN_IDS, ZOMBIE_CARD_COUNTS, ZOMBIE_CARD_IDS } from '../cards';
import { COLORS, FONTS } from '../theme';
import { GameCard } from './GameCard';

interface RulesModalProps {
  visible: boolean;
  onClose: () => void;
}

type CodexTab = 'base' | 'revenant' | 'ghost' | 'necromancer' | 'krampus' | 'werewolf';

export function RulesModal({ visible, onClose }: RulesModalProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 14;
  const [tab, setTab] = useState<CodexTab>('base');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const switchTab = (next: CodexTab) => {
    setTab(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <LinearGradient colors={['#210E19', '#12070E']} style={[styles.sheet, { paddingBottom: bottomPad }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>CODEX OF BITE</Text>
              <Text style={styles.subtitle}>
                {tab === 'base'
                  ? '27 Unique Cards • 105-Card Deck • 3–10 Players'
                  : tab === 'revenant'
                    ? 'Optional Expansion • 47-Card Revenant Deck'
                    : tab === 'ghost'
                      ? 'Optional Expansion • 35-Card Ghost Deck'
                      : tab === 'necromancer'
                        ? 'Optional Expansion • 28-Card Zombie Deck'
                        : tab === 'krampus'
                          ? 'Optional Expansion • 40-Card Krampus Deck'
                          : 'Optional Expansion • 49-Card Werewolf Deck'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.tabBar}>
            <View style={styles.tabRow}>
              <Pressable
                onPress={() => switchTab('base')}
                style={[styles.tabBtn, tab === 'base' && styles.tabBtnBaseActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'base' && styles.tabTextActive]}>
                  BASE GAME
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('revenant')}
                style={[styles.tabBtn, tab === 'revenant' && styles.tabBtnRevActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'revenant' && { color: '#7CE2A0' }]}>
                  REVENANT
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('ghost')}
                style={[styles.tabBtn, tab === 'ghost' && styles.tabBtnGhostActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'ghost' && { color: '#FFFFFF' }]}>
                  GHOST
                </Text>
              </Pressable>
            </View>
            <View style={styles.tabRow}>
              <Pressable
                onPress={() => switchTab('necromancer')}
                style={[styles.tabBtn, tab === 'necromancer' && styles.tabBtnNecroActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'necromancer' && { color: '#F0B65E' }]}>
                  NECROMANCER
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('krampus')}
                style={[styles.tabBtn, tab === 'krampus' && styles.tabBtnKrampusActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'krampus' && { color: '#FF8A94' }]}>
                  KRAMPUS
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('werewolf')}
                style={[styles.tabBtn, tab === 'werewolf' && styles.tabBtnWolfActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, tab === 'werewolf' && { color: '#7FB6FF' }]}>
                  WEREWOLF
                </Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {tab === 'base' && (
              <>
            <View style={styles.howBox}>
              <Text style={styles.sectionLabel}>3 PHASES EVERY ROUND</Text>
              <Text style={styles.howBody}>
                • <Text style={styles.gold}>1. Selection:</Text> Draw 3, keep 1, pass 2 Left. From those 2, keep 1 & discard the last.{'\n'}
                • <Text style={styles.gold}>2. Play:</Text> Play your 2 chosen cards simultaneously on <Text style={styles.gold}>2 different players</Text> (max 1 card per player, including yourself).{'\n'}
                • <Text style={styles.gold}>3. Reveal:</Text> Resolve Instant, Keep Up & Keep Down in order: <Text style={styles.gold}>1st → 2nd → Wounds/Bites/Heals → Stakes</Text>.
              </Text>
            </View>

            <View style={styles.howBox}>
              <Text style={styles.sectionLabel}>DEATH, STAKES & TURNED RULES</Text>
              <Text style={styles.howBody}>
                • <Text style={styles.gold}>Human:</Text> dies on <Text style={styles.gold}>3rd wound</Text>.{'\n'}
                • <Text style={styles.gold}>Hunter:</Text> dies on <Text style={styles.gold}>4th wound</Text>.{'\n'}
                • <Text style={styles.gold}>Vampire:</Text> dies when <Text style={styles.gold}>Staked at 3+ wounds</Text> (same-turn 3rd wound + Stake is lethal; blockable only by Mist Form!).{'\n'}
                • <Text style={styles.gold}>Turned:</Text> only turns you if you <Text style={styles.gold}>began the round with a Bite token</Text> (max 1 Turned card at a time). <Text style={styles.gold}>Cure + Turned same round:</Text> Cure nullifies Turned.{'\n'}
                • <Text style={styles.gold}>Turned Hunter:</Text> becomes a <Text style={styles.gold}>solo team</Text> (must kill all Humans & Vampires; takes <Text style={styles.gold}>4 wounds + Stake</Text> to kill).{'\n'}
                • After any death, an automated <Text style={styles.gold}>Vampire Check</Text> runs.{'\n'}
                • <Text style={styles.gold}>A game by Evan Ward • Artwork by Daniel Humble</Text>
              </Text>
            </View>

            <Text style={styles.sectionLabel}>ALL 27 CARDS (105 TOTAL)</Text>
            {ALL_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={id} style={styles.cardRow}>
                  <GameCard cardId={id} size="mini" />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{def.count}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: def.accent, color: def.accent }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}

            <Text style={[styles.sectionLabel, { marginTop: 8 }]}>SECRET ROLES</Text>
            {(['vampire', 'hunter', 'human'] as const).map((rId) => {
              const r = ROLE_DEFS[rId];
              return (
                <View
                  key={rId}
                  style={[styles.roleRow, { backgroundColor: r.bg, borderColor: r.accent }]}
                >
                  {r.image ? (
                    <View style={[styles.roleCardWrap, { borderColor: r.accent }]}>
                      <Image
                        source={r.image}
                        style={styles.roleCardImg}
                        resizeMode="contain"
                      />
                    </View>
                  ) : (
                    <Text style={styles.roleEmoji}>{r.emoji}</Text>
                  )}
                  <View style={styles.cardMeta}>
                    <Text style={[styles.roleName, { color: r.accent }]}>{r.name}</Text>
                    <Text style={styles.cardDetail}>{r.goal}</Text>
                  </View>
                </View>
              );
            })}

            <Text style={[styles.sectionLabel, { marginTop: 8 }]}>
              ROLE DISTRIBUTION (3–10 PLAYERS)
            </Text>
            <View style={styles.tableBox}>
              <View style={styles.tableHead}>
                <Text style={[styles.tCell, styles.tHead]}>Players</Text>
                <Text style={[styles.tCell, styles.tHead]}>Vampires</Text>
                <Text style={[styles.tCell, styles.tHead]}>Hunters</Text>
                <Text style={[styles.tCell, styles.tHead]}>Humans</Text>
              </View>
              {ROLE_TABLE.map((row) => (
                <View key={row.players} style={styles.tableRow}>
                  <Text style={[styles.tCell, styles.tBold]}>{row.players}</Text>
                  <Text style={[styles.tCell, { color: '#F06A7E' }]}>{row.dist.vampires}</Text>
                  <Text style={[styles.tCell, { color: COLORS.goldBright }]}>{row.dist.hunters}</Text>
                  <Text style={[styles.tCell, { color: '#9EC1DF' }]}>{row.dist.humans}</Text>
                </View>
              ))}
            </View>
              </>
            )}

            {tab === 'revenant' && (
              <>
            <Text style={styles.sectionLabel}>
              REVENANT EXPANSION (OPTIONAL)
            </Text>
            <View style={[styles.roleRow, { backgroundColor: ROLE_DEFS.revenant.bg, borderColor: ROLE_DEFS.revenant.accent }]}>
              {ROLE_DEFS.revenant.image && (
                <View style={[styles.roleCardWrap, { borderColor: ROLE_DEFS.revenant.accent }]}>
                  <Image source={ROLE_DEFS.revenant.image} style={styles.roleCardImg} resizeMode="contain" />
                </View>
              )}
              <View style={styles.cardMeta}>
                <Text style={[styles.roleName, { color: ROLE_DEFS.revenant.accent }]}>{ROLE_DEFS.revenant.name}</Text>
                <Text style={styles.cardDetail}>{ROLE_DEFS.revenant.goal}</Text>
              </View>
            </View>
            <View style={[styles.howBox, { borderColor: 'rgba(63, 168, 101, 0.45)', backgroundColor: 'rgba(26, 68, 42, 0.24)' }]}>
              <Text style={styles.howBody}>
                • Adds <Text style={styles.gold}>+4 Daylight</Text> cards to the main deck (109 total) and replaces <Text style={styles.gold}>1 Human</Text> with the <Text style={styles.gold}>Revenant</Text>.{'\n'}
                • <Text style={styles.gold}>Revenant goal:</Text> Die once (3 wounds) to rise, shuffle the <Text style={styles.gold}>Remains</Text> into the main deck, and play from the 47-card Revenant Deck (draw 3, choose 2 to play, discard the 3rd — no passing; regular play rules apply). If the player holding the <Text style={styles.gold}>Remains</Text> dies, the <Text style={styles.gold}>Revenant WINS!</Text>{'\n'}
                • <Text style={styles.gold}>Killing the Revenant:</Text> Cannot be healed. Can only be wounded by the <Text style={styles.gold}>Remains</Text> holder playing a successful <Text style={styles.gold}>Daylight</Text> card (dies at <Text style={styles.gold}>3 wounds</Text>).
              </Text>
            </View>
            {REVENANT_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`rev_codex_${id}`} style={[styles.cardRow, { borderColor: 'rgba(63, 168, 101, 0.35)' }]}>
                  <GameCard cardId={id} size="mini" isRevenantDeck={id !== 'remains'} />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{def.count}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: '#3FA865', color: '#7CE2A0' }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}
              </>
            )}

            {tab === 'ghost' && (
              <>
            <Text style={styles.sectionLabel}>
              GHOST EXPANSION (OPTIONAL)
            </Text>
            <View style={[styles.howBox, { borderColor: 'rgba(229, 233, 240, 0.45)', backgroundColor: 'rgba(229, 233, 240, 0.08)' }]}>
              <Text style={styles.howBody}>
                • Usable standalone or with the Revenant Expansion. Adds the <Text style={styles.gold}>35-card Ghost Deck</Text> (no role changes).{'\n'}
                • Eliminated players (except the <Text style={styles.gold}>Revenant</Text>) become <Text style={styles.gold}>Ghosts</Text>: considered dead, cannot be targeted, draw <Text style={styles.gold}>2</Text>, play <Text style={styles.gold}>1</Text> on a living player, discard the 2nd (no passing). Ghost cards played on a risen Revenant have <Text style={styles.gold}>no effect</Text>.{'\n'}
                • <Text style={styles.gold}>Revival:</Text> Collecting <Text style={styles.gold}>3 Blood Rituals</Text> discards them, deals 2 non-lethal wounds, and revives a random Ghost with no wounds, bites, or cards.
              </Text>
            </View>
            {GHOST_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`ghost_codex_${id}`} style={[styles.cardRow, { borderColor: 'rgba(229, 233, 240, 0.3)' }]}>
                  <GameCard cardId={id} size="mini" isGhostDeck />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{GHOST_CARD_COUNTS[id] || 1}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: '#D8DDE6', color: '#E5E9F0' }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}
              </>
            )}

            {tab === 'necromancer' && (
              <>
            <Text style={styles.sectionLabel}>
              NECROMANCER EXPANSION (OPTIONAL)
            </Text>
            <View style={[styles.roleRow, { backgroundColor: ROLE_DEFS.necromancer.bg, borderColor: ROLE_DEFS.necromancer.accent }]}>
              {ROLE_DEFS.necromancer.image && (
                <View style={[styles.roleCardWrap, { borderColor: ROLE_DEFS.necromancer.accent }]}>
                  <Image source={ROLE_DEFS.necromancer.image} style={styles.roleCardImg} resizeMode="contain" />
                </View>
              )}
              <View style={styles.cardMeta}>
                <Text style={[styles.roleName, { color: ROLE_DEFS.necromancer.accent }]}>{ROLE_DEFS.necromancer.name}</Text>
                <Text style={styles.cardDetail}>{ROLE_DEFS.necromancer.goal}</Text>
              </View>
            </View>
            <View style={[styles.howBox, { borderColor: 'rgba(217, 142, 43, 0.45)', backgroundColor: 'rgba(58, 38, 12, 0.28)' }]}>
              <Text style={styles.howBody}>
                • Replaces <Text style={styles.gold}>1 Human</Text> with the <Text style={styles.gold}>Necromancer</Text> (needs 4+ players with Revenant), adds <Text style={styles.gold}>6 Sigils</Text> (red border) to main deck, &amp; adds the <Text style={styles.gold}>28-card black Zombie Deck</Text>.{'\n'}
                • <Text style={styles.gold}>Zombies:</Text> Any player (except Necromancer/Revenant) who dies with a <Text style={styles.gold}>Sigil</Text> OR gets <Text style={styles.gold}>3 unprevented Infect</Text> cards becomes a Zombie (4 wounds to kill; draw 3, play 2, discard 3rd — no passing). Takes precedence over becoming a Ghost.{'\n'}
                • <Text style={styles.gold}>Necromancer:</Text> 5 wounds to kill, plays from main deck, immune to turning Vampire/Zombie. If slain, <Text style={styles.gold}>all Zombies die</Text> and no new Zombies can be made.{'\n'}
                • <Text style={styles.gold}>Ghost interplay:</Text> Slain Zombies become Ghosts on the Necromancer team (revert to original role if revived). Slain Necromancer returns as Necromancer if revived.
              </Text>
            </View>
            <View style={[styles.cardRow, { borderColor: 'rgba(196, 35, 54, 0.45)' }]}>
              <GameCard cardId="sigil" size="mini" />
              <View style={styles.cardMeta}>
                <View style={styles.cardNameRow}>
                  <Text style={styles.cardName}>
                    Sigil (Main Deck) <Text style={styles.countTag}>×6</Text>
                  </Text>
                  <Text style={[styles.cardBadge, { borderColor: '#C42336', color: '#F07382' }]}>
                    Keep Up
                  </Text>
                </View>
                <Text style={styles.cardDetail}>{CARD_DEFS.sigil.detail}</Text>
              </View>
            </View>
            <Text style={[styles.sectionLabel, { marginTop: 6 }]}>ZOMBIE DECK (28 CARDS)</Text>
            {ZOMBIE_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`zmb_codex_${id}`} style={[styles.cardRow, { borderColor: 'rgba(217, 142, 43, 0.32)' }]}>
                  <GameCard cardId={id} size="mini" isZombieDeck />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{ZOMBIE_CARD_COUNTS[id] || 1}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: '#D98E2B', color: '#F0B65E' }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}
              </>
            )}
            {tab === 'krampus' && (
              <>
            <Text style={styles.sectionLabel}>
              KRAMPUS EXPANSION (OPTIONAL)
            </Text>
            <View style={[styles.roleRow, { backgroundColor: ROLE_DEFS.krampus.bg, borderColor: ROLE_DEFS.krampus.accent }]}>
              {ROLE_DEFS.krampus.image && (
                <View style={[styles.roleCardWrap, { borderColor: ROLE_DEFS.krampus.accent }]}>
                  <Image source={ROLE_DEFS.krampus.image} style={styles.roleCardImg} resizeMode="contain" />
                </View>
              )}
              <View style={styles.cardMeta}>
                <Text style={[styles.roleName, { color: '#FF8A94' }]}>{ROLE_DEFS.krampus.name}</Text>
                <Text style={styles.cardDetail}>{ROLE_DEFS.krampus.goal}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={[styles.cardRow, { flex: 1, borderColor: '#2EE5E5' }]}>
                <View style={[styles.roleCardWrap, { borderColor: '#2EE5E5', width: 42, height: 57 }]}>
                  <Image source={NON_NICE_IMAGE} style={styles.roleCardImg} resizeMode="contain" />
                </View>
                <View style={styles.cardMeta}>
                  <Text style={[styles.cardName, { color: '#7EF5F5' }]}>Nice</Text>
                  <Text style={styles.cardDetail}>If Krampus wins, so do you!</Text>
                </View>
              </View>
              <View style={[styles.cardRow, { flex: 1, borderColor: '#2EE5E5' }]}>
                <View style={[styles.roleCardWrap, { borderColor: '#2EE5E5', width: 42, height: 57 }]}>
                  <Image source={NON_NAUGHTY_IMAGE} style={styles.roleCardImg} resizeMode="contain" />
                </View>
                <View style={styles.cardMeta}>
                  <Text style={[styles.cardName, { color: '#FF9EAA' }]}>Naughty</Text>
                  <Text style={styles.cardDetail}>Krampus must kill you to win.</Text>
                </View>
              </View>
            </View>
            <View style={[styles.howBox, { borderColor: 'rgba(204, 41, 54, 0.45)', backgroundColor: 'rgba(10, 56, 30, 0.35)' }]}>
              <Text style={styles.howBody}>
                • Adds <Text style={styles.gold}>+1 max player</Text> (up to 13 with Rev + Necro + Krampus). Krampus is <Text style={styles.gold}>revealed at game start</Text> and plays from the 40-card Krampus Deck (draw 3, play 2, discard 3rd — no passing).{'\n'}
                • <Text style={styles.gold}>Naughty or Nice (NoN):</Text> Secretly dealt to everyone except Krampus (3P: 0 Nice, 4–5P: 1, 6–7P: 2, 8–9P: 3, 10–11P: 4, 12+: 5 Nice). Revealed NoN cards <Text style={styles.gold}>cannot be moved</Text>.{'\n'}
                • <Text style={styles.gold}>Objectives:</Text> While Krampus is alive, all other objectives are void (except Revenant). Krampus &amp; Nice win when all Naughty players die.{'\n'}
                • <Text style={styles.gold}>Killing Krampus:</Text> <Text style={styles.gold}>Holy Water</Text> kills Krampus at <Text style={styles.gold}>5+ wounds</Text> (otherwise deals 1 wound).
              </Text>
            </View>
            <Text style={[styles.sectionLabel, { marginTop: 6 }]}>KRAMPUS DECK (40 CARDS)</Text>
            {KRAMPUS_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`krm_codex_${id}`} style={[styles.cardRow, { borderColor: 'rgba(204, 41, 54, 0.35)' }]}>
                  <GameCard cardId={id} size="mini" isKrampusDeck={id === 'stake' || id === 'torch'} />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {id === 'stake' ? 'Stake (Candy Cane)' : def.name} <Text style={styles.countTag}>×{KRAMPUS_CARD_COUNTS[id] || 1}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: '#CC2936', color: '#FF8A94' }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>
                      {id === 'stake'
                        ? 'Take 1 Wound OR kills a Vampire with at least 4 Wounds (blockable like a Stake).'
                        : def.detail}
                    </Text>
                  </View>
                </View>
              );
            })}
              </>
            )}
            {tab === 'werewolf' && (
              <>
            <Text style={styles.sectionLabel}>
              WEREWOLF EXPANSION (OPTIONAL)
            </Text>
            <View style={[styles.roleRow, { backgroundColor: ROLE_DEFS.werewolf.bg, borderColor: ROLE_DEFS.werewolf.accent }]}>
              {ROLE_DEFS.werewolf.image && (
                <View style={[styles.roleCardWrap, { borderColor: ROLE_DEFS.werewolf.accent }]}>
                  <Image source={ROLE_DEFS.werewolf.image} style={styles.roleCardImg} resizeMode="contain" />
                </View>
              )}
              <View style={styles.cardMeta}>
                <Text style={[styles.roleName, { color: '#7FB6FF' }]}>{ROLE_DEFS.werewolf.name}</Text>
                <Text style={styles.cardDetail}>{ROLE_DEFS.werewolf.goal}</Text>
              </View>
            </View>
            <View style={[styles.howBox, { borderColor: 'rgba(76, 140, 230, 0.5)', backgroundColor: 'rgba(14, 46, 108, 0.28)' }]}>
              <Text style={styles.howBody}>
                • Adds <Text style={styles.gold}>+2 max players</Text> (up to 15 with all expansions). Replaces <Text style={styles.gold}>1 Human</Text> in 3–7P, <Text style={styles.gold}>2 Humans</Text> in 8+P with Alpha Werewolves.{'\n'}
                • <Text style={styles.gold}>Transformation &amp; Wolf Check:</Text> Alphas or <Text style={styles.gold}>Wolf Bite</Text> holders transform when hit by <Text style={styles.gold}>Full Moon</Text> (or Krampus <Text style={styles.gold}>Silver Bells</Text>). Transformed wolves play from the royal-blue <Text style={styles.gold}>49-card Wolf Deck</Text> (2+ wolves pass 2 left in the Wolf ring; 1 wolf keeps 2 of 3).{'\n'}
                • <Text style={styles.gold}>Killing Werewolves:</Text> Takes <Text style={styles.gold}>Revolver + Silver Bullet</Text> at <Text style={styles.gold}>3+ wounds</Text> (4+ Hunter), or Krampus <Text style={styles.gold}>Silver Bells</Text> at 4+ wounds.{'\n'}
                • <Text style={styles.gold}>Hybrids:</Text> Vampire <Text style={styles.gold}>Turned</Text> + <Text style={styles.gold}>Full Moon</Text> in the <Text style={styles.gold}>same round</Text> creates a solo Hybrid! Choose Main / Wolf / Both (2+1) each round. Killed by <Text style={styles.gold}>Stake</Text> OR <Text style={styles.gold}>Revolver + Silver Bullet</Text> at <Text style={styles.gold}>5+ wounds</Text> (6+ Hunter).
              </Text>
            </View>
            <Text style={[styles.sectionLabel, { marginTop: 4 }]}>MAIN DECK ADDITIONS (20 CARDS)</Text>
            {WEREWOLF_MAIN_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`wolf_main_${id}`} style={[styles.cardRow, { borderColor: 'rgba(196, 35, 54, 0.4)' }]}>
                  <GameCard cardId={id} size="mini" />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{def.count}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: def.accent, color: def.accent }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}
            <Text style={[styles.sectionLabel, { marginTop: 6 }]}>WEREWOLF DECK (49 CARDS)</Text>
            {WEREWOLF_CARD_IDS.map((id) => {
              const def = CARD_DEFS[id];
              return (
                <View key={`wolf_codex_${id}`} style={[styles.cardRow, { borderColor: 'rgba(76, 140, 230, 0.35)' }]}>
                  <GameCard cardId={id} size="mini" isWerewolfDeck />
                  <View style={styles.cardMeta}>
                    <View style={styles.cardNameRow}>
                      <Text style={styles.cardName}>
                        {def.name} <Text style={styles.countTag}>×{WEREWOLF_CARD_COUNTS[id] || 1}</Text>
                      </Text>
                      <Text style={[styles.cardBadge, { borderColor: '#4C8CE6', color: '#7FB6FF' }]}>
                        {def.timing}
                      </Text>
                    </View>
                    <Text style={styles.cardDetail}>{def.detail}</Text>
                  </View>
                </View>
              );
            })}
              </>
            )}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>CLOSE CODEX</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 2, 5, 0.82)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1.5,
    borderColor: COLORS.goldHairline,
    paddingHorizontal: 18,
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
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: COLORS.goldBright,
    letterSpacing: 1.8,
  },
  subtitle: {
    fontFamily: FONTS.bodyItalic,
    fontSize: 14,
    color: COLORS.parchmentDim,
    marginTop: 2,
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
  tabBar: {
    gap: 6,
    marginTop: 10,
    marginBottom: 4,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 7,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    backgroundColor: 'rgba(10, 4, 8, 0.55)',
    alignItems: 'center',
  },
  tabBtnBaseActive: {
    borderColor: COLORS.goldBright,
    backgroundColor: 'rgba(139, 18, 40, 0.42)',
  },
  tabBtnRevActive: {
    borderColor: '#3FA865',
    backgroundColor: 'rgba(26, 68, 42, 0.48)',
  },
  tabBtnGhostActive: {
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(229, 233, 240, 0.22)',
  },
  tabBtnNecroActive: {
    borderColor: '#D98E2B',
    backgroundColor: 'rgba(72, 46, 12, 0.5)',
  },
  tabBtnKrampusActive: {
    borderColor: '#CC2936',
    backgroundColor: 'rgba(12, 54, 28, 0.72)',
  },
  tabBtnWolfActive: {
    borderColor: '#4C8CE6',
    backgroundColor: 'rgba(14, 46, 108, 0.72)',
  },
  tabText: {
    fontFamily: FONTS.display,
    fontSize: 10,
    letterSpacing: 1.1,
    color: COLORS.parchmentDim,
  },
  tabTextActive: {
    color: COLORS.goldBright,
  },
  scrollContent: { paddingVertical: 14, gap: 9 },
  sectionLabel: {
    fontFamily: FONTS.display,
    fontSize: 11,
    color: COLORS.gold,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  howBox: {
    backgroundColor: 'rgba(139, 18, 40, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 6,
  },
  howBody: {
    fontFamily: FONTS.body,
    fontSize: 14.5,
    color: COLORS.parchmentSoft,
    lineHeight: 20,
  },
  gold: {
    color: COLORS.goldBright,
    fontFamily: FONTS.bodyBold,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: 'rgba(10, 4, 8, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.18)',
    borderRadius: 12,
    padding: 8,
  },
  cardMeta: { flex: 1 },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardName: {
    fontFamily: FONTS.display,
    fontSize: 12.5,
    color: COLORS.parchment,
  },
  countTag: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.goldBright,
  },
  cardBadge: {
    fontFamily: FONTS.display,
    fontSize: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  cardDetail: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.parchmentSoft,
    lineHeight: 17,
    marginTop: 2,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  roleEmoji: { fontSize: 24 },
  roleCardWrap: {
    width: 50,
    height: 68,
    borderRadius: 6,
    borderWidth: 1.4,
    backgroundColor: '#050203',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardImg: {
    width: '100%',
    height: '100%',
  },
  roleName: {
    fontFamily: FONTS.display,
    fontSize: 13.5,
    letterSpacing: 0.8,
  },
  tableBox: {
    backgroundColor: 'rgba(10, 4, 8, 0.65)',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: 'rgba(139, 18, 40, 0.28)',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.goldDim,
    paddingVertical: 7,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.1)',
  },
  tCell: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bodyBold,
    fontSize: 14.5,
    color: COLORS.parchment,
  },
  tHead: {
    fontFamily: FONTS.display,
    fontSize: 9.5,
    color: COLORS.gold,
    letterSpacing: 0.8,
  },
  tBold: { color: COLORS.parchment },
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
});
