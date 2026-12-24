import assert from 'node:assert/strict';
import { chooseBotPlayAssignments } from './bots.js';
import {
  CARD_DEFS,
  EXPECTED_DECK_TOTAL,
  assignSecretRoles,
  createExactDeck,
  getTeamNow,
} from './cards.js';
import {
  applyFeedTransfer,
  applyStakeDamage,
  applyWoundDamage,
  checkWinCondition,
  getEligibleDefenseCards,
  stakeCountsAsLethalStake,
} from './resolution.js';
import { GameManager } from './engine.js';

// 1. Exact 27-card / 105-card deck verification
const deck = createExactDeck();
assert.equal(Object.keys(CARD_DEFS).length, 27);
assert.equal(EXPECTED_DECK_TOTAL, 105);
assert.equal(deck.length, 105);

// 2. Official death thresholds: Human = 3 wounds, Hunter = 4 wounds!
const human = { role: 'human', turnedCount: 0, wounds: 0 };
assert.equal(applyWoundDamage(human, 2), false);
assert.equal(applyWoundDamage(human, 1), true, 'Human dies on 3rd wound');

const hunter = { role: 'hunter', turnedCount: 0, wounds: 0 };
assert.equal(applyWoundDamage(hunter, 3), false, 'Hunter survives 3 wounds!');
assert.equal(applyWoundDamage(hunter, 1), true, 'Hunter dies on 4th wound!');

// 3. Turned Hunter solo team: requires 4 wounds AND a Stake!
const turnedHunter = { role: 'hunter', turnedCount: 1, wounds: 3, keepDown: [{ uid: 'p', cardId: 'padding' }, { uid: 'm', cardId: 'mist_form' }] };
assert.equal(getTeamNow(turnedHunter), 'turned_hunter');
assert.equal(applyWoundDamage(turnedHunter, 1), false, 'Turned Hunter survives 4th wound without Stake');
assert.equal(stakeCountsAsLethalStake(turnedHunter, 3), false, 'Stake at 3 wounds is NOT lethal on Turned Hunter');
assert.equal(stakeCountsAsLethalStake(turnedHunter, 4), true, 'Stake at 4 wounds IS lethal on Turned Hunter');
// When lethal STAKE, ONLY Mist Form can defend (NOT Padding)!
const defsLethal = getEligibleDefenseCards(
  turnedHunter,
  { wounds: 0, bites: 0, stakesAsWound: 0, lethalStakes: 1 },
  { daylightActive: false, underTerror: false }
);
assert.deepEqual(defsLethal.map((c) => c.cardId), ['mist_form']);
assert.equal(applyStakeDamage(turnedHunter).died, true);

// 4. Turned Hunter solo win condition
assert.equal(
  checkWinCondition([
    { alive: true, role: 'hunter', turnedCount: 1 },
    { alive: false, role: 'vampire', turnedCount: 0 },
    { alive: false, role: 'human', turnedCount: 0 },
  ])?.winner,
  'turned_hunter'
);
assert.equal(
  checkWinCondition([
    { alive: true, role: 'hunter', turnedCount: 1 },
    { alive: true, role: 'vampire', turnedCount: 0 },
  ]),
  null,
  'Vampires must kill Turned Hunter to win!'
);

// 5. Same-round Bite + Turned & Cure nullifying Turned & 3-phase full round!
const gm = new GameManager(() => {});
const { room, playerId: hostId } = gm.createRoom({ hostName: 'Host', crest: '🦇' });
gm.joinRoom({ code: room.code, name: 'Elena', crest: '🌹' });
gm.joinRoom({ code: room.code, name: 'Van', crest: '🗡️' });
gm.startGame(room.code, hostId);

const [host, elena, van] = room.players;
host.role = 'vampire'; host.knowsTeammates = true;
elena.role = 'human'; elena.knowsTeammates = false;
van.role = 'hunter'; van.knowsTeammates = false;

assert.equal(room.phase, 'select_pick1');
assert.equal(host.hand.length, 3);

// Pick 1 of 3 for everyone -> passes 2 left
gm.submitDraftPick(room.code, host.id, host.hand[0].uid);
gm.submitDraftPick(room.code, elena.id, elena.hand[0].uid);
gm.submitDraftPick(room.code, van.id, van.hand[0].uid);
assert.equal(room.phase, 'select_pick2');
assert.equal(host.chosenCards.length, 1);
assert.equal(host.hand.length, 2);

// Pick 1 of 2 for everyone -> discards 1, enters Play Phase!
gm.submitDraftPick(room.code, host.id, host.hand[0].uid);
gm.submitDraftPick(room.code, elena.id, elena.hand[0].uid);
gm.submitDraftPick(room.code, van.id, van.hand[0].uid);
assert.equal(room.phase, 'play_phase');
assert.equal(host.chosenCards.length, 2);

// Enforce: CANNOT play both cards on the same player!
assert.ok(
  gm.submitPlayCards(room.code, host.id, [
    { cardUid: host.chosenCards[0].uid, targetId: elena.id },
    { cardUid: host.chosenCards[1].uid, targetId: elena.id },
  ]).error,
  'Must reject playing both cards on 1 player'
);

// Player who begins the round with 0 Bite tokens CANNOT be Turned by same-round Bite + Turned!
elena.biteTokens = 0;
elena.turnedCount = 0;
elena.keepDown = [];
host.chosenCards = [
  { uid: 'b_same', cardId: 'bite' },
  { uid: 'w_dummy', cardId: 'wound' },
];
van.chosenCards = [
  { uid: 't_same', cardId: 'turned' },
  { uid: 'd_dummy', cardId: 'dodge' },
];
elena.chosenCards = [
  { uid: 'h_dummy', cardId: 'heal' },
  { uid: 'g_dummy', cardId: 'garlic' },
];
gm.submitPlayCards(room.code, host.id, [
  { cardUid: 'b_same', targetId: elena.id },
  { cardUid: 'w_dummy', targetId: van.id },
]);
gm.submitPlayCards(room.code, van.id, [
  { cardUid: 't_same', targetId: elena.id },
  { cardUid: 'd_dummy', targetId: host.id },
]);
gm.submitPlayCards(room.code, elena.id, [
  { cardUid: 'h_dummy', targetId: van.id },
  { cardUid: 'g_dummy', targetId: host.id },
]);
assert.equal(elena.biteTokens, 1, 'Player still receives the Bite token');
assert.equal(elena.turnedCount, 0, 'Cannot be Turned if player did NOT begin the round with a Bite!');

// Next round: Elena NOW begins the round with 1 Bite token -> Turned succeeds!
gm.readyNextRound(room.code, host.id);
room.phase = 'play_phase';
host.chosenCards = [{ uid: 'g_next1', cardId: 'garlic' }, { uid: 'd_next1', cardId: 'dodge' }];
van.chosenCards = [{ uid: 't_next', cardId: 'turned' }, { uid: 'd_next2', cardId: 'dodge' }];
elena.chosenCards = [{ uid: 'g_next2', cardId: 'garlic' }, { uid: 'd_next3', cardId: 'dodge' }];
gm.submitPlayCards(room.code, host.id, [
  { cardUid: 'g_next1', targetId: van.id },
  { cardUid: 'd_next1', targetId: elena.id },
]);
gm.submitPlayCards(room.code, van.id, [
  { cardUid: 't_next', targetId: elena.id },
  { cardUid: 'd_next2', targetId: host.id },
]);
gm.submitPlayCards(room.code, elena.id, [
  { cardUid: 'g_next2', targetId: host.id },
  { cardUid: 'd_next3', targetId: van.id },
]);
assert.equal(elena.turnedCount, 1, 'Player who began the round with a Bite IS Turned!');

// Verify Cured nullifies Turned in same round
const testP = { ...gm.makePlayer({ id: 'x', token: 'x', name: 'X', crest: '🦇', isBot: false }), role: 'human', biteTokens: 1 };
assert.equal(applyFeedTransfer({ wounds: 1 }, { wounds: 3 }), true);

// 6. Verify 3..10 role distribution
for (let n = 3; n <= 10; n++) {
  assert.equal(assignSecretRoles(n).length, n);
}

// 7. Verify knownAllyIds ONLY updates after a player is slain & Vampire Check completes!
const gm2 = new GameManager(() => {});
const { room: r2, playerId: h2Id } = gm2.createRoom({ hostName: 'Vamp1', crest: '🦇' });
gm2.joinRoom({ code: r2.code, name: 'Vamp2', crest: '🍷' });
gm2.joinRoom({ code: r2.code, name: 'HumanA', crest: '🕯️' });
gm2.joinRoom({ code: r2.code, name: 'HumanB', crest: '🌹' });
gm2.joinRoom({ code: r2.code, name: 'HunterX', crest: '🗡️' });
gm2.startGame(r2.code, h2Id);

const [v1, v2, humA, humB, hunX] = r2.players;
v1.role = 'vampire'; v1.knowsTeammates = true;
v2.role = 'vampire'; v2.knowsTeammates = true;
humA.role = 'human'; humA.knowsTeammates = false;
humB.role = 'human'; humB.knowsTeammates = false;
hunX.role = 'hunter'; hunX.knowsTeammates = false;
// Reset initial setup snapshot to reflect forced roles
v1.knownAllyIds = [v2.id];
v2.knownAllyIds = [v1.id];
humA.knownAllyIds = [];
humB.knownAllyIds = [];
hunX.knownAllyIds = [];

// Round 1: HumanA (starting with 1 Bite token) gets Turned (NO death yet -> knownAllyIds must NOT change!)
humA.biteTokens = 1;
r2.phase = 'play_phase';
v1.chosenCards = [{ uid: 'b1', cardId: 'bite' }, { uid: 'd1', cardId: 'dodge' }];
v2.chosenCards = [{ uid: 't1', cardId: 'turned' }, { uid: 'g1', cardId: 'garlic' }];
humA.chosenCards = [{ uid: 'd2', cardId: 'dodge' }, { uid: 'g2', cardId: 'garlic' }];
humB.chosenCards = [{ uid: 'd3', cardId: 'dodge' }, { uid: 'g3', cardId: 'garlic' }];
hunX.chosenCards = [{ uid: 'd4', cardId: 'dodge' }, { uid: 'g4', cardId: 'garlic' }];

gm2.submitPlayCards(r2.code, v1.id, [{ cardUid: 'b1', targetId: humA.id }, { cardUid: 'd1', targetId: v2.id }]);
gm2.submitPlayCards(r2.code, v2.id, [{ cardUid: 't1', targetId: humA.id }, { cardUid: 'g1', targetId: v1.id }]);
gm2.submitPlayCards(r2.code, humA.id, [{ cardUid: 'd2', targetId: humB.id }, { cardUid: 'g2', targetId: hunX.id }]);
gm2.submitPlayCards(r2.code, humB.id, [{ cardUid: 'd3', targetId: humA.id }, { cardUid: 'g3', targetId: v1.id }]);
gm2.submitPlayCards(r2.code, hunX.id, [{ cardUid: 'd4', targetId: humA.id }, { cardUid: 'g4', targetId: humB.id }]);

assert.equal(humA.turnedCount, 1);
assert.deepEqual(gm2.getPlayerView(r2, v1.id).knownAllyIds, [v2.id], 'No death yet — v1 allies unchanged!');
assert.deepEqual(gm2.getPlayerView(r2, humA.id).knownAllyIds, [], 'No death yet — turned human allies unchanged!');

// Round 2: Slay HumanB -> Vampire Check completes -> v1, v2, and Turned HumanA ALL see each other!
humB.wounds = 2;
r2.phase = 'play_phase';
v1.chosenCards = [{ uid: 'w9', cardId: 'wound' }, { uid: 'd9', cardId: 'dodge' }];
v2.chosenCards = [{ uid: 'd10', cardId: 'dodge' }, { uid: 'g10', cardId: 'garlic' }];
humA.chosenCards = [{ uid: 'd11', cardId: 'dodge' }, { uid: 'g11', cardId: 'garlic' }];
humB.chosenCards = [{ uid: 'd12', cardId: 'dodge' }, { uid: 'g12', cardId: 'garlic' }];
hunX.chosenCards = [{ uid: 'd13', cardId: 'dodge' }, { uid: 'g13', cardId: 'garlic' }];

gm2.submitPlayCards(r2.code, v1.id, [{ cardUid: 'w9', targetId: humB.id }, { cardUid: 'd9', targetId: v2.id }]);
gm2.submitPlayCards(r2.code, v2.id, [{ cardUid: 'd10', targetId: v1.id }, { cardUid: 'g10', targetId: humA.id }]);
gm2.submitPlayCards(r2.code, humA.id, [{ cardUid: 'd11', targetId: hunX.id }, { cardUid: 'g11', targetId: v1.id }]);
gm2.submitPlayCards(r2.code, humB.id, [{ cardUid: 'd12', targetId: humA.id }, { cardUid: 'g12', targetId: v2.id }]);
gm2.submitPlayCards(r2.code, hunX.id, [{ cardUid: 'd13', targetId: humA.id }, { cardUid: 'g13', targetId: humB.id }]);

assert.equal(humB.alive, false);
assert.deepEqual(
  gm2.getPlayerView(r2, v1.id).knownAllyIds.sort(),
  [v2.id, humA.id].sort(),
  'After death + Vampire Check, v1 sees both v2 and Turned HumanA!'
);
assert.deepEqual(
  gm2.getPlayerView(r2, humA.id).knownAllyIds.sort(),
  [v1.id, v2.id].sort(),
  'After death + Vampire Check, Turned HumanA sees both Original Vampires!'
);

// Round 3: Cure HumanA with NO death -> v1 & humA allies remain frozen until NEXT Vampire Check!
r2.phase = 'play_phase';
v1.chosenCards = [{ uid: 'c1', cardId: 'cure' }, { uid: 'd14', cardId: 'dodge' }];
v2.chosenCards = [{ uid: 'd15', cardId: 'dodge' }, { uid: 'g15', cardId: 'garlic' }];
humA.chosenCards = [{ uid: 'd16', cardId: 'dodge' }, { uid: 'g16', cardId: 'garlic' }];
hunX.chosenCards = [{ uid: 'd17', cardId: 'dodge' }, { uid: 'g17', cardId: 'garlic' }];

gm2.submitPlayCards(r2.code, v1.id, [{ cardUid: 'c1', targetId: humA.id }, { cardUid: 'd14', targetId: v2.id }]);
gm2.submitPlayCards(r2.code, v2.id, [{ cardUid: 'd15', targetId: v1.id }, { cardUid: 'g15', targetId: humA.id }]);
gm2.submitPlayCards(r2.code, humA.id, [{ cardUid: 'd16', targetId: hunX.id }, { cardUid: 'g16', targetId: v1.id }]);
gm2.submitPlayCards(r2.code, hunX.id, [{ cardUid: 'd17', targetId: humA.id }, { cardUid: 'g17', targetId: v2.id }]);

assert.equal(humA.turnedCount, 0);
assert.deepEqual(
  gm2.getPlayerView(r2, v1.id).knownAllyIds.sort(),
  [v2.id, humA.id].sort(),
  'Cure without a death MUST NOT alter knownAllyIds until the next Vampire Check!'
);

// 8. Verify public Table Inspection tracks Instant cards received & Peace played this round
// (and NEVER leaks Keep Down cards or secret Turned cards!)
const humAView = gm2.getPlayerView(r2, hunX.id).players.find((p) => p.id === humA.id);
assert.ok(humAView.roundInstantsReceived.includes('cure'), 'Instant Cure is visible to all players');
assert.ok(humAView.roundInstantsReceived.includes('garlic'), 'Instant Garlic is visible to all players');
assert.ok(!humAView.roundInstantsReceived.includes('turned'), 'Turned must NOT appear in public instants');

r2.phase = 'play_phase';
v1.chosenCards = [{ uid: 'pc1', cardId: 'peace' }, { uid: 'd20', cardId: 'dodge' }];
v2.chosenCards = [{ uid: 'd21', cardId: 'dodge' }, { uid: 'g21', cardId: 'garlic' }];
humA.chosenCards = [{ uid: 'd22', cardId: 'dodge' }, { uid: 'g22', cardId: 'garlic' }];
hunX.chosenCards = [{ uid: 'd23', cardId: 'dodge' }, { uid: 'g23', cardId: 'garlic' }];
gm2.submitPlayCards(r2.code, v1.id, [{ cardUid: 'pc1', targetId: hunX.id }, { cardUid: 'd20', targetId: v2.id }]);
gm2.submitPlayCards(r2.code, v2.id, [{ cardUid: 'd21', targetId: v1.id }, { cardUid: 'g21', targetId: humA.id }]);
gm2.submitPlayCards(r2.code, humA.id, [{ cardUid: 'd22', targetId: hunX.id }, { cardUid: 'g22', targetId: v1.id }]);
gm2.submitPlayCards(r2.code, hunX.id, [{ cardUid: 'd23', targetId: humA.id }, { cardUid: 'g23', targetId: v2.id }]);
assert.equal(gm2.getPlayerView(r2, humA.id).roundPeaceCount, 1, 'Peace played count visible to all!');

// 9. Verify Stakes & Crossbows deal wounds whenever they do NOT slay a Vampire!
const sHuman = { role: 'human', turnedCount: 0, curedOriginal: false, wounds: 0 };
assert.deepEqual(applyStakeDamage(sHuman), { died: false, stakedVampire: false });
assert.equal(sHuman.wounds, 1, 'Stake deals +1 wound to Human');

const sHunter = { role: 'hunter', turnedCount: 0, curedOriginal: false, wounds: 2 };
assert.deepEqual(applyStakeDamage(sHunter), { died: false, stakedVampire: false });
assert.equal(sHunter.wounds, 3, 'Stake deals +1 wound to Hunter (survives 3rd!)');
assert.deepEqual(applyStakeDamage(sHunter), { died: true, stakedVampire: false });
assert.equal(sHunter.wounds, 4, '4th wound via Stake kills Hunter');

const sVamp = { role: 'vampire', turnedCount: 0, curedOriginal: false, wounds: 1 };
assert.deepEqual(applyStakeDamage(sVamp), { died: false, stakedVampire: false });
assert.equal(sVamp.wounds, 2, 'Non-lethal Stake deals +1 wound to Original Vampire');
assert.deepEqual(applyStakeDamage(sVamp), { died: false, stakedVampire: false });
assert.equal(sVamp.wounds, 3, '2nd Stake brings Vampire to 3 wounds without slaying yet');
assert.deepEqual(applyStakeDamage(sVamp), { died: true, stakedVampire: true });
assert.equal(sVamp.wounds, 4, 'Stake at 3+ wounds slays Vampire');

// Live Crossbow -> Vampire with 1 wound deals +1 wound (2 total), does NOT slay!
// Live Stake + Wound + Dodge on Vampire with 2 wounds -> Dodge blocks Wound, Stake deals +1 wound (3 total), survives!
const gm3 = new GameManager(() => {});
const { room: r3, playerId: h3 } = gm3.createRoom({ hostName: 'Vamp', crest: '🦇' });
gm3.joinRoom({ code: r3.code, name: 'Hun', crest: '🗡️' });
gm3.joinRoom({ code: r3.code, name: 'Hum', crest: '🕯️' });
gm3.startGame(r3.code, h3);
const [rv, rh, rm] = r3.players;
rv.role = 'vampire'; rv.wounds = 1; rv.keepDown = [];
rh.role = 'hunter'; rh.wounds = 0; rh.keepDown = [];
rm.role = 'human'; rm.wounds = 0; rm.keepDown = [];
r3.phase = 'play_phase';
rv.chosenCards = [{ uid: 'cb1', cardId: 'crossbow' }, { uid: 'd30', cardId: 'dodge' }];
rh.chosenCards = [{ uid: 'sk1', cardId: 'stake' }, { uid: 'g30', cardId: 'garlic' }];
rm.chosenCards = [{ uid: 'd31', cardId: 'dodge' }, { uid: 'g31', cardId: 'garlic' }];
gm3.submitPlayCards(r3.code, rv.id, [{ cardUid: 'cb1', targetId: rh.id }, { cardUid: 'd30', targetId: rv.id }]);
gm3.submitPlayCards(r3.code, rh.id, [{ cardUid: 'sk1', targetId: rm.id }, { cardUid: 'g30', targetId: rv.id }]);
gm3.submitPlayCards(r3.code, rm.id, [{ cardUid: 'd31', targetId: rh.id }, { cardUid: 'g31', targetId: rv.id }]);
// Hunter answers Crossbow prompt targeting Vampire!
const cbPrompt = r3.pendingPrompts.find((p) => p.type === 'choose_crossbow_target');
assert.ok(cbPrompt, 'Crossbow triggers target prompt');
gm3.submitPromptChoice(r3.code, rh.id, cbPrompt.id, { targetId: rv.id });
// rv had dodge on self which blocks the non-lethal Crossbow Stake -> stays at 1 wound!
assert.equal(rv.wounds, 1, 'Dodge blocks non-lethal Crossbow Stake on Vampire');
assert.equal(rm.wounds, 1, 'Unblocked Stake deals +1 wound to Human');
assert.equal(rm.alive, true, 'Human survives 1st wound from Stake');

// Round 2: Unblocked Stake on Vampire (1 wound) -> deals +1 wound (2 total), survives!
// AND unblocked Stake on Hunter (0 wounds) -> deals +1 wound (1 total)!
r3.phase = 'play_phase';
rv.chosenCards = [{ uid: 'g41', cardId: 'garlic' }, { uid: 'h40', cardId: 'heal' }];
rh.chosenCards = [{ uid: 'sk2', cardId: 'stake' }, { uid: 'w40', cardId: 'wound' }];
rm.chosenCards = [{ uid: 'sk3', cardId: 'stake' }, { uid: 'g40', cardId: 'garlic' }];
gm3.submitPlayCards(r3.code, rv.id, [{ cardUid: 'g41', targetId: rv.id }, { cardUid: 'h40', targetId: rm.id }]);
gm3.submitPlayCards(r3.code, rh.id, [{ cardUid: 'sk2', targetId: rv.id }, { cardUid: 'w40', targetId: rm.id }]);
gm3.submitPlayCards(r3.code, rm.id, [{ cardUid: 'sk3', targetId: rh.id }, { cardUid: 'g40', targetId: rv.id }]);
assert.equal(rv.wounds, 2, 'Unblocked Stake deals +1 wound to Vampire at 1 wound (now 2 wounds)');
assert.equal(rv.alive, true, 'Stake on Vampire at 1 wound does NOT slay them');
assert.equal(rh.wounds, 1, 'Unblocked Stake deals +1 wound to Hunter');

// 10. Verify Turned Hunter joins Vampire Check eyes-open snapshot DISGUISED as 'vampire' (never leaks 'hunter'!)
const gm4 = new GameManager(() => {});
const { room: r4, playerId: h4 } = gm4.createRoom({ hostName: 'OVamp', crest: '🦇' });
gm4.joinRoom({ code: r4.code, name: 'THunter', crest: '🗡️' });
gm4.joinRoom({ code: r4.code, name: 'THuman', crest: '🕯️' });
gm4.joinRoom({ code: r4.code, name: 'Victim', crest: '🌹' });
gm4.joinRoom({ code: r4.code, name: 'GoodHun', crest: '🗝️' });
gm4.startGame(r4.code, h4);
const [ov, th, tm, vic, gh] = r4.players;
ov.role = 'vampire'; ov.knownAllyIds = []; ov.knowsTeammates = true;
th.role = 'hunter'; th.turnedCount = 1; th.knownAllyIds = []; th.knowsTeammates = false;
tm.role = 'human'; tm.turnedCount = 0; tm.knownAllyIds = []; tm.knowsTeammates = false;
vic.role = 'human'; vic.wounds = 2; vic.knownAllyIds = [];
gh.role = 'hunter'; gh.turnedCount = 0; gh.knownAllyIds = []; gh.knowsTeammates = false;

// Before Vampire Check: Turned Hunter does NOT know OVamp, OVamp does NOT know Turned Hunter
assert.deepEqual(gm4.getPlayerView(r4, th.id).knownAllyIds, []);
assert.deepEqual(gm4.getPlayerView(r4, ov.id).knownAllyIds, []);

// Slay Victim -> triggers Vampire Check!
r4.phase = 'play_phase';
ov.chosenCards = [{ uid: 'w50', cardId: 'wound' }, { uid: 'g50', cardId: 'garlic' }];
th.chosenCards = [{ uid: 'g51', cardId: 'garlic' }, { uid: 'd51', cardId: 'dodge' }];
tm.chosenCards = [{ uid: 'g52', cardId: 'garlic' }, { uid: 'd52', cardId: 'dodge' }];
vic.chosenCards = [{ uid: 'g53', cardId: 'garlic' }, { uid: 'd53', cardId: 'dodge' }];
gh.chosenCards = [{ uid: 'g54', cardId: 'garlic' }, { uid: 'd54', cardId: 'dodge' }];
gm4.submitPlayCards(r4.code, ov.id, [{ cardUid: 'w50', targetId: vic.id }, { cardUid: 'g50', targetId: th.id }]);
gm4.submitPlayCards(r4.code, th.id, [{ cardUid: 'g51', targetId: ov.id }, { cardUid: 'd51', targetId: tm.id }]);
gm4.submitPlayCards(r4.code, tm.id, [{ cardUid: 'g52', targetId: ov.id }, { cardUid: 'd52', targetId: gh.id }]);
gm4.submitPlayCards(r4.code, vic.id, [{ cardUid: 'g53', targetId: ov.id }, { cardUid: 'd53', targetId: th.id }]);
gm4.submitPlayCards(r4.code, gh.id, [{ cardUid: 'g54', targetId: ov.id }, { cardUid: 'd54', targetId: tm.id }]);

assert.equal(vic.alive, false);
// Turned Hunter now knows OVamp!
assert.deepEqual(gm4.getPlayerView(r4, th.id).knownAllyIds, [ov.id]);
// OVamp sees Turned Hunter as an ally, DISGUISED as 'vampire' (NOT 'hunter'!)
const ovViewOfTh = gm4.getPlayerView(r4, ov.id).players.find((p) => p.id === th.id);
assert.equal(ovViewOfTh.isAlly, true);
assert.equal(ovViewOfTh.isKnownVampire, true);
assert.equal(ovViewOfTh.revealedRole, 'vampire', 'MUST disguise Turned Hunter as vampire, never hunter!');
// Non-Turned Hunter MUST NOT know any vampires!
assert.deepEqual(gm4.getPlayerView(r4, gh.id).knownAllyIds, []);

// 11. Verify Heal prompts Wound vs Bite when player has BOTH, and choosing Bite cancels same-round Turned!
const gm5 = new GameManager(() => {});
const { room: r5, playerId: h5 } = gm5.createRoom({ hostName: 'V', crest: '🦇' });
gm5.joinRoom({ code: r5.code, name: 'H', crest: '🕯️' });
gm5.joinRoom({ code: r5.code, name: 'X', crest: '🗡️' });
gm5.startGame(r5.code, h5);
const [pv, ph, px] = r5.players;
pv.role = 'vampire'; pv.keepDown = []; pv.wounds = 0; pv.biteTokens = 0;
ph.role = 'human'; ph.keepDown = []; ph.wounds = 1; ph.biteTokens = 1;
px.role = 'hunter'; px.keepDown = []; px.wounds = 0; px.biteTokens = 0;
r5.phase = 'play_phase';
pv.chosenCards = [{ uid: 't99', cardId: 'turned' }, { uid: 'd99', cardId: 'dodge' }];
ph.chosenCards = [{ uid: 'hl99', cardId: 'heal' }, { uid: 'g99', cardId: 'garlic' }];
px.chosenCards = [{ uid: 'd98', cardId: 'dodge' }, { uid: 'g98', cardId: 'garlic' }];
gm5.submitPlayCards(r5.code, pv.id, [{ cardUid: 't99', targetId: ph.id }, { cardUid: 'd99', targetId: px.id }]);
gm5.submitPlayCards(r5.code, ph.id, [{ cardUid: 'hl99', targetId: ph.id }, { cardUid: 'g99', targetId: pv.id }]);
gm5.submitPlayCards(r5.code, px.id, [{ cardUid: 'd98', targetId: ph.id }, { cardUid: 'g98', targetId: px.id }]);
const healPrompt = r5.pendingPrompts.find((pr) => pr.type === 'choose_heal_type' && pr.playerId === ph.id);
assert.ok(healPrompt, 'Heal prompt MUST fire when player has both Wound and Bite!');
// Human chooses to heal Bite -> removes Bite token BEFORE Turned resolves, avoiding being Turned!
gm5.submitPromptChoice(r5.code, ph.id, healPrompt.id, { healTarget: 'bite' });
assert.equal(ph.biteTokens, 0, 'Choosing Bite removed the Bite token');
assert.equal(ph.wounds, 1, 'Wound token remained untouched');
assert.equal(ph.turnedCount, 0, 'Removing Bite prevented being Turned this round!');

// 12. Verify Bait/Mob/Vervain pre_resolve never soft-locks the game
{
  const gm6 = new GameManager(() => {});
  const { room: r6, playerId: h6 } = gm6.createRoom({ hostName: 'A', crest: '🦇' });
  gm6.joinRoom({ code: r6.code, name: 'B', crest: '🕯️' });
  gm6.joinRoom({ code: r6.code, name: 'C', crest: '🗡️' });
  gm6.startGame(r6.code, h6);
  const [pa, pb, pc] = r6.players;

  // Case 12a: Single holder plays Mob -> enters mob_discard so EACH player chooses which card to discard!
  pa.keepDown = [{ uid: 'mob1', cardId: 'mob' }];
  pb.keepDown = [];
  pc.keepDown = [];
  for (const pl of [pa, pb, pc]) {
    pl.chosenCards = [{ uid: `c1_${pl.id}`, cardId: 'dodge' }, { uid: `c2_${pl.id}`, cardId: 'garlic' }];
  }
  r6.phase = 'pre_resolve';
  r6.preResolveDoneIds = [];
  r6.mobTriggered = false;
  gm6.triggerKeepDown(r6.code, pa.id, 'mob');
  assert.equal(r6.phase, 'mob_discard', 'Playing Mob must let each player choose which card to discard');
  assert.equal(r6.pendingPrompts.length, 3, 'All 3 living players receive Mob discard prompt');
  for (const pr of [...r6.pendingPrompts]) {
    const pickUid = pr.playerId === pa.id ? `c1_${pa.id}` : `c2_${pr.playerId}`;
    gm6.submitPromptChoice(r6.code, pr.playerId, pr.id, { cardUid: pickUid });
  }
  assert.equal(r6.phase, 'play_phase', 'After all Mob discards, advances to play_phase');
  assert.equal(pa.chosenCards[0].cardId, 'garlic', 'Player A kept their chosen card (garlic)');
  assert.equal(pb.chosenCards[0].cardId, 'dodge', 'Player B kept their chosen card (dodge)');

  // Case 12b: Two holders (Bait + Vervain) — first plays Bait (waits for second), second plays Vervain -> advances!
  pa.keepDown = [{ uid: 'bait1', cardId: 'bait' }];
  pb.keepDown = [{ uid: 'verv1', cardId: 'vervain' }];
  r6.phase = 'pre_resolve';
  r6.preResolveDoneIds = [];
  r6.mobTriggered = false;
  gm6.triggerKeepDown(r6.code, pa.id, 'bait');
  assert.equal(r6.phase, 'pre_resolve', 'Should wait for second holder who still has Vervain');
  assert.equal(gm6.getPlayerView(r6, pa.id).myCanPreResolve, false, 'Player A modal closes after last trigger');
  assert.equal(gm6.getPlayerView(r6, pb.id).myCanPreResolve, true, 'Player B modal remains open');
  gm6.triggerKeepDown(r6.code, pb.id, 'vervain_round');
  assert.equal(r6.phase, 'play_phase', 'Playing last Vervain must advance pre_resolve -> play_phase');
  assert.equal(r6.baitTargetId, pa.id);
  assert.equal(r6.vervainBlockedBites, true);

  // Case 12c: Holder with Bait + Mob plays Bait -> stays open; plays Mob -> enters mob_discard!
  pa.keepDown = [{ uid: 'bait2', cardId: 'bait' }, { uid: 'mob2', cardId: 'mob' }];
  pb.keepDown = [];
  for (const pl of [pa, pb, pc]) {
    pl.chosenCards = [{ uid: `m1_${pl.id}`, cardId: 'heal' }, { uid: `m2_${pl.id}`, cardId: 'wound' }];
  }
  r6.phase = 'pre_resolve';
  r6.preResolveDoneIds = [];
  r6.mobTriggered = false;
  gm6.triggerKeepDown(r6.code, pa.id, 'bait');
  assert.equal(r6.phase, 'pre_resolve', 'Player A still holds Mob so stays in pre_resolve');
  assert.equal(gm6.getPlayerView(r6, pa.id).myCanPreResolve, true);
  gm6.triggerKeepDown(r6.code, pa.id, 'mob');
  assert.equal(r6.phase, 'mob_discard', 'Enters mob_discard after playing final trigger card (Mob)');
  for (const pr of [...r6.pendingPrompts]) {
    gm6.submitPromptChoice(r6.code, pr.playerId, pr.id, { cardUid: pr.options[0].uid });
  }
  assert.equal(r6.phase, 'play_phase', 'Advances to play_phase after all Mob discards complete');

  // Case 12d: Cursed holder burns Vervain to remove Curse during pre_resolve -> advances!
  pa.keepDown = [{ uid: 'verv2', cardId: 'vervain' }];
  pa.keepUp = [{ uid: 'cur1', cardId: 'curse' }];
  r6.phase = 'pre_resolve';
  r6.preResolveDoneIds = [];
  r6.mobTriggered = false;
  gm6.triggerKeepDown(r6.code, pa.id, 'vervain_curse');
  assert.equal(pa.keepUp.length, 0, 'Curse removed');
  assert.equal(r6.phase, 'play_phase', 'Burning last Vervain for Curse during pre_resolve must advance');
}

// 14. Verify bot never soft-locks with 2 living players & 2 allowSelf:false cards, and Cursed self-Peace resolves cleanly
{
  const gm8 = new GameManager(() => {});
  const { room: r8, playerId: h8 } = gm8.createRoom({ hostName: 'Cursed', crest: '🦇' });
  gm8.joinRoom({ code: r8.code, name: 'Bot', crest: '🕯️' });
  gm8.joinRoom({ code: r8.code, name: 'Dead', crest: '🗡️' });
  gm8.startGame(r8.code, h8);
  const [cu, bot, dead] = r8.players;
  dead.alive = false;
  cu.role = 'human'; cu.keepUp = [{ uid: 'cu_x', cardId: 'curse' }]; cu.wounds = 1; cu.biteTokens = 0;
  bot.role = 'vampire'; bot.isBot = true; bot.wounds = 0; bot.biteTokens = 0;
  r8.phase = 'play_phase';
  cu.chosenCards = [{ uid: 'p8', cardId: 'peace' }, { uid: 'g8', cardId: 'garlic' }];
  bot.chosenCards = [{ uid: 'b8', cardId: 'bite' }, { uid: 't8', cardId: 'turned' }];
  const botAssigns = chooseBotPlayAssignments(bot, r8);
  assert.equal(botAssigns.length, 2, 'Bot MUST assign both cards even when only 2 living players remain');
  const r1 = gm8.submitPlayCards(r8.code, cu.id, [{ cardUid: 'p8', targetId: cu.id }, { cardUid: 'g8', targetId: bot.id }]);
  const r2 = gm8.submitPlayCards(r8.code, bot.id, botAssigns);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r8.phase, 'round_end', 'Cursed self-Peace + bot plays resolve cleanly without stalling');
  assert.equal(cu.wounds, 1, 'Cursed player did NOT benefit from Peace');
}

// 13. Verify Holy Water reveals & Cure notices broadcast to ALL players (without leaking Hunter role)
{
  const gm7 = new GameManager(() => {});
  const { room: r7, playerId: h7 } = gm7.createRoom({ hostName: 'OV', crest: '🦇' });
  gm7.joinRoom({ code: r7.code, name: 'TH', crest: '🗡️' });
  gm7.joinRoom({ code: r7.code, name: 'HM', crest: '🕯️' });
  gm7.startGame(r7.code, h7);
  const [ov, th, hm] = r7.players;
  ov.role = 'vampire'; ov.roleRevealed = false; ov.curedOriginal = false; ov.turnedCount = 0; ov.keepDown = []; ov.keepUp = [];
  th.role = 'hunter'; th.roleRevealed = false; th.turnedCount = 1; th.turnedRevealed = false; th.keepDown = [{ uid: 't_th', cardId: 'turned' }]; th.keepUp = [];
  hm.role = 'human'; hm.roleRevealed = false; hm.turnedCount = 0; hm.keepDown = []; hm.keepUp = [];
  r7.phase = 'play_phase';
  ov.chosenCards = [{ uid: 'g70', cardId: 'garlic' }, { uid: 'd70', cardId: 'dodge' }];
  th.chosenCards = [{ uid: 'g71', cardId: 'garlic' }, { uid: 'd71', cardId: 'dodge' }];
  hm.chosenCards = [{ uid: 'hw70', cardId: 'holy_water' }, { uid: 'cu70', cardId: 'cure' }];
  gm7.submitPlayCards(r7.code, ov.id, [{ cardUid: 'g70', targetId: th.id }, { cardUid: 'd70', targetId: hm.id }]);
  gm7.submitPlayCards(r7.code, th.id, [{ cardUid: 'g71', targetId: ov.id }, { cardUid: 'd71', targetId: hm.id }]);
  gm7.submitPlayCards(r7.code, hm.id, [{ cardUid: 'hw70', targetId: ov.id }, { cardUid: 'cu70', targetId: th.id }]);

  const hmView = gm7.getPlayerView(r7, hm.id);
  assert.equal(hmView.roundHolyWaterReveals.length, 1, 'Holy Water reveal recorded for all players');
  assert.equal(hmView.roundHolyWaterReveals[0].playerId, ov.id);
  assert.equal(hmView.roundHolyWaterReveals[0].wasTurned, false);
  assert.equal(hmView.roundCuredNotices.length, 1, 'Cure notice recorded for all players');
  assert.equal(hmView.roundCuredNotices[0].playerId, th.id);
  assert.equal(hmView.roundCuredNotices[0].wasOriginal, false);
  assert.equal(hmView.roundCuredNotices[0].nullifiedTurned, false);
  assert.equal(th.turnedCount, 0, 'Turned Hunter reverted');
}

// 15. Verify a player may hold at most 1 Turned card face-down at any time
{
  const gm9 = new GameManager(() => {});
  const { room: r9, playerId: h9 } = gm9.createRoom({ hostName: 'V1', crest: '🦇' });
  gm9.joinRoom({ code: r9.code, name: 'V2', crest: '🍷' });
  gm9.joinRoom({ code: r9.code, name: 'Vic', crest: '🕯️' });
  gm9.startGame(r9.code, h9);
  const [v1, v2, vic] = r9.players;
  v1.role = 'vampire'; v2.role = 'vampire'; vic.role = 'human';
  vic.biteTokens = 1; vic.turnedCount = 0; vic.keepDown = [];
  r9.discard = [];

  // Same-round double Turned -> only 1 kept, 1 discarded
  r9.phase = 'play_phase';
  v1.chosenCards = [{ uid: 't_d1', cardId: 'turned' }, { uid: 'g_d1', cardId: 'garlic' }];
  v2.chosenCards = [{ uid: 't_d2', cardId: 'turned' }, { uid: 'g_d2', cardId: 'garlic' }];
  vic.chosenCards = [{ uid: 'g_d3', cardId: 'garlic' }, { uid: 'd_d3', cardId: 'dodge' }];
  gm9.submitPlayCards(r9.code, v1.id, [{ cardUid: 't_d1', targetId: vic.id }, { cardUid: 'g_d1', targetId: v2.id }]);
  gm9.submitPlayCards(r9.code, v2.id, [{ cardUid: 't_d2', targetId: vic.id }, { cardUid: 'g_d2', targetId: v1.id }]);
  gm9.submitPlayCards(r9.code, vic.id, [{ cardUid: 'g_d3', targetId: v1.id }, { cardUid: 'd_d3', targetId: v2.id }]);
  assert.equal(vic.turnedCount, 1, 'Double Turned in same round caps at 1');
  assert.equal(vic.keepDown.filter((c) => c.cardId === 'turned').length, 1);
  assert.equal(r9.discard.filter((c) => c.cardId === 'turned').length, 1, 'Extra Turned card returned to discard');

  // Next round: already-Turned player receives another Turned -> stays at 1, discarded!
  gm9.readyNextRound(r9.code, h9);
  r9.phase = 'play_phase';
  v1.chosenCards = [{ uid: 't_d3', cardId: 'turned' }, { uid: 'g_d4', cardId: 'garlic' }];
  v2.chosenCards = [{ uid: 'g_d5', cardId: 'garlic' }, { uid: 'd_d5', cardId: 'dodge' }];
  vic.chosenCards = [{ uid: 'g_d6', cardId: 'garlic' }, { uid: 'd_d6', cardId: 'dodge' }];
  gm9.submitPlayCards(r9.code, v1.id, [{ cardUid: 't_d3', targetId: vic.id }, { cardUid: 'g_d4', targetId: v2.id }]);
  gm9.submitPlayCards(r9.code, v2.id, [{ cardUid: 'g_d5', targetId: v1.id }, { cardUid: 'd_d5', targetId: vic.id }]);
  gm9.submitPlayCards(r9.code, vic.id, [{ cardUid: 'g_d6', targetId: v1.id }, { cardUid: 'd_d6', targetId: v2.id }]);
  assert.equal(vic.turnedCount, 1, 'Already-Turned player cannot hold more than 1 Turned card');
  assert.equal(vic.keepDown.filter((c) => c.cardId === 'turned').length, 1);
  assert.equal(r9.discard.filter((c) => c.cardId === 'turned').length, 2, '2nd extra Turned card discarded');
}

// 16. Verify 3 Suspicion keeps revealed face-down card visibly face-up until discarded
{
  const gm10 = new GameManager(() => {});
  const { room: r10, playerId: h10 } = gm10.createRoom({ hostName: 'Obs', crest: '🦇' });
  gm10.joinRoom({ code: r10.code, name: 'Sus', crest: '🕯️' });
  gm10.joinRoom({ code: r10.code, name: 'Oth', crest: '🗡️' });
  gm10.startGame(r10.code, h10);
  const [obs, sus, oth] = r10.players;
  sus.keepDown = [{ uid: 'v_sus', cardId: 'vervain' }, { uid: 'p_sus', cardId: 'padding' }];
  sus.keepUp = [{ uid: 's1', cardId: 'suspicion' }, { uid: 's2', cardId: 'suspicion' }, { uid: 'cu_sus', cardId: 'curse' }];
  r10.phase = 'play_phase';
  obs.chosenCards = [{ uid: 's3', cardId: 'suspicion' }, { uid: 'g_10', cardId: 'garlic' }];
  sus.chosenCards = [{ uid: 'g_11', cardId: 'garlic' }, { uid: 'd_11', cardId: 'dodge' }];
  oth.chosenCards = [{ uid: 'g_12', cardId: 'garlic' }, { uid: 'd_12', cardId: 'dodge' }];
  gm10.submitPlayCards(r10.code, obs.id, [{ cardUid: 's3', targetId: sus.id }, { cardUid: 'g_10', targetId: oth.id }]);
  gm10.submitPlayCards(r10.code, sus.id, [{ cardUid: 'g_11', targetId: obs.id }, { cardUid: 'd_11', targetId: oth.id }]);
  gm10.submitPlayCards(r10.code, oth.id, [{ cardUid: 'g_12', targetId: obs.id }, { cardUid: 'd_12', targetId: sus.id }]);

  const sp = r10.pendingPrompts.find((pr) => pr.type === 'suspicion_flip' && pr.playerId === sus.id);
  assert.ok(sp, '3 Suspicion prompt fired');
  gm10.submitPromptChoice(r10.code, sus.id, sp.id, { cardUid: 'v_sus' });

  // Card stays in keepDown, marked revealed, visible to all players when inspecting
  const obsView = gm10.getPlayerView(r10, obs.id);
  const susInObs = obsView.players.find((pl) => pl.id === sus.id);
  assert.equal(susInObs.keepDownCount, 2, 'Card is NOT discarded when flipped by Suspicion');
  assert.deepEqual(susInObs.revealedKeepDown, ['vervain'], 'Revealed Vervain visible to other players');

  // Using Vervain removes the revealed card and clears it from revealedKeepDown
  gm10.useVervainRemoveCurse(r10.code, sus.id);
  const susAfter = gm10.getPlayerView(r10, obs.id).players.find((pl) => pl.id === sus.id);
  assert.equal(susAfter.keepDownCount, 1);
  assert.deepEqual(susAfter.revealedKeepDown, [], 'Discarded revealed card no longer shown');
}

// 17. Verify Torch & Hallowed Ground fully resolve BEFORE Revolver / Crossbow target prompts, and myRoundCardsReceived tracks accurately
{
  const gm11 = new GameManager(() => {});
  const { room: r11, playerId: h11 } = gm11.createRoom({ hostName: 'P1', crest: '🦇' });
  gm11.joinRoom({ code: r11.code, name: 'P2', crest: '🕯️' });
  gm11.joinRoom({ code: r11.code, name: 'P3', crest: '🗡️' });
  gm11.startGame(r11.code, h11);
  const [p1, p2, p3] = r11.players;
  p1.keepDown = [{ uid: 'kd_p1', cardId: 'padding' }];
  p2.keepDown = [{ uid: 'kd_p2', cardId: 'bible' }];
  p3.keepDown = [{ uid: 'kd_p3', cardId: 'cross' }];
  r11.phase = 'play_phase';
  p1.chosenCards = [{ uid: 'hg1', cardId: 'hallowed_ground' }, { uid: 'rev1', cardId: 'revolver' }];
  p2.chosenCards = [{ uid: 'to1', cardId: 'torch' }, { uid: 'cb1', cardId: 'crossbow' }];
  p3.chosenCards = [{ uid: 'g11a', cardId: 'garlic' }, { uid: 'd11a', cardId: 'dodge' }];
  // Note: P1 gives Hallowed Ground to P2, Revolver to P3; P2 gives Torch to P1, Crossbow to P3; P3 gives Garlic to P1, Dodge to P2
  gm11.submitPlayCards(r11.code, p1.id, [{ cardUid: 'hg1', targetId: p2.id }, { cardUid: 'rev1', targetId: p3.id }]);
  gm11.submitPlayCards(r11.code, p2.id, [{ cardUid: 'to1', targetId: p1.id }, { cardUid: 'cb1', targetId: p3.id }]);
  gm11.submitPlayCards(r11.code, p3.id, [{ cardUid: 'g11a', targetId: p1.id }, { cardUid: 'd11a', targetId: p2.id }]);

  assert.equal(r11.resolutionStage, 'discards', 'Torch & Hallowed Ground MUST resolve first');
  assert.ok(r11.pendingPrompts.every((pr) => pr.type === 'discard_keep_down'), 'No Revolver/Crossbow prompts yet!');
  assert.equal(gm11.getPlayerView(r11, p3.id).roundCardsResolved, true);
  assert.deepEqual(gm11.getPlayerView(r11, p3.id).myRoundCardsReceived.sort(), ['crossbow', 'revolver']);

  // Resolve ALL discard prompts -> now weapons stage opens!
  for (const pr of [...r11.pendingPrompts]) {
    gm11.submitPromptChoice(r11.code, pr.playerId, pr.id, { cardUid: pr.options[0].uid });
  }
  assert.equal(r11.resolutionStage, 'weapons', 'Weapons stage opens ONLY after all discards resolve');
  assert.ok(
    r11.pendingPrompts.every((pr) => pr.type === 'choose_revolver_target' || pr.type === 'choose_crossbow_target')
  );
  assert.equal(r11.pendingPrompts.length, 2, 'Both Revolver and Crossbow prompts queued');
}

// 18. Verify Cure + Turned same round only notifies if player actually began the round with a Bite token
{
  const gm12 = new GameManager(() => {});
  const { room: r12, playerId: h12 } = gm12.createRoom({ hostName: 'C1', crest: '🦇' });
  gm12.joinRoom({ code: r12.code, name: 'C2', crest: '🕯️' });
  gm12.joinRoom({ code: r12.code, name: 'Tar', crest: '🗡️' });
  gm12.startGame(r12.code, h12);
  const [c1, c2, tar] = r12.players;
  c1.role = 'vampire'; c2.role = 'hunter'; tar.role = 'human';

  // Case 18a: Tar starts with 0 Bites -> Cure + Turned MUST NOT notify!
  tar.biteTokens = 0; tar.turnedCount = 0; tar.keepDown = [];
  r12.phase = 'play_phase';
  c1.chosenCards = [{ uid: 't18a', cardId: 'turned' }, { uid: 'g18a', cardId: 'garlic' }];
  c2.chosenCards = [{ uid: 'cu18a', cardId: 'cure' }, { uid: 'd18a', cardId: 'dodge' }];
  tar.chosenCards = [{ uid: 'g18b', cardId: 'garlic' }, { uid: 'd18b', cardId: 'dodge' }];
  gm12.submitPlayCards(r12.code, c1.id, [{ cardUid: 't18a', targetId: tar.id }, { cardUid: 'g18a', targetId: c2.id }]);
  gm12.submitPlayCards(r12.code, c2.id, [{ cardUid: 'cu18a', targetId: tar.id }, { cardUid: 'd18a', targetId: c1.id }]);
  gm12.submitPlayCards(r12.code, tar.id, [{ cardUid: 'g18b', targetId: c1.id }, { cardUid: 'd18b', targetId: c2.id }]);
  assert.equal(tar.turnedCount, 0);
  assert.equal(r12.roundCuredNotices.length, 0, 'NO cure notice when target did not begin with a Bite token');

  // Case 18b: Tar starts with 1 Bite -> Cure + Turned MUST notify (actually prevented turning!)
  gm12.readyNextRound(r12.code, h12);
  tar.biteTokens = 1; tar.turnedCount = 0; tar.keepDown = [];
  r12.phase = 'play_phase';
  c1.chosenCards = [{ uid: 't18b', cardId: 'turned' }, { uid: 'g18c', cardId: 'garlic' }];
  c2.chosenCards = [{ uid: 'cu18b', cardId: 'cure' }, { uid: 'd18c', cardId: 'dodge' }];
  tar.chosenCards = [{ uid: 'g18d', cardId: 'garlic' }, { uid: 'd18d', cardId: 'dodge' }];
  gm12.submitPlayCards(r12.code, c1.id, [{ cardUid: 't18b', targetId: tar.id }, { cardUid: 'g18c', targetId: c2.id }]);
  gm12.submitPlayCards(r12.code, c2.id, [{ cardUid: 'cu18b', targetId: tar.id }, { cardUid: 'd18c', targetId: c1.id }]);
  gm12.submitPlayCards(r12.code, tar.id, [{ cardUid: 'g18d', targetId: c1.id }, { cardUid: 'd18d', targetId: c2.id }]);
  assert.equal(tar.turnedCount, 0);
  assert.equal(r12.roundCuredNotices.length, 1, 'Cure notice fires when target began with a Bite token');
  assert.equal(r12.roundCuredNotices[0].nullifiedTurned, true);
}

// 19. Verify players about to be slain with Feed cards are prompted to use them (Human & Vampire)
{
  const gm13 = new GameManager(() => {});
  const { room: r13, playerId: h13 } = gm13.createRoom({ hostName: 'Hum', crest: '🦇' });
  gm13.joinRoom({ code: r13.code, name: 'Vamp', crest: '🍷' });
  gm13.joinRoom({ code: r13.code, name: 'Hun', crest: '🗡️' });
  gm13.startGame(r13.code, h13);
  const [hum, vamp, hun] = r13.players;
  hum.role = 'human'; vamp.role = 'vampire'; hun.role = 'hunter';

  // Case 19a: Human at 2 wounds takes 1 wound -> prompted for Feed -> transfers 1 to Hunter -> survives!
  hum.wounds = 2; hum.keepDown = [{ uid: 'f1', cardId: 'feed' }];
  vamp.wounds = 0; vamp.keepDown = [];
  hun.wounds = 2; hun.keepDown = [];
  r13.phase = 'play_phase';
  hum.chosenCards = [{ uid: 'g13a', cardId: 'garlic' }, { uid: 'd13a', cardId: 'dodge' }];
  vamp.chosenCards = [{ uid: 'w13a', cardId: 'wound' }, { uid: 'g13b', cardId: 'garlic' }];
  hun.chosenCards = [{ uid: 'g13c', cardId: 'garlic' }, { uid: 'd13c', cardId: 'dodge' }];
  gm13.submitPlayCards(r13.code, hum.id, [{ cardUid: 'g13a', targetId: vamp.id }, { cardUid: 'd13a', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, vamp.id, [{ cardUid: 'w13a', targetId: hum.id }, { cardUid: 'g13b', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, hun.id, [{ cardUid: 'g13c', targetId: hum.id }, { cardUid: 'd13c', targetId: vamp.id }]);
  const feedPrompt = r13.pendingPrompts.find((pr) => pr.type === 'choose_feed_save' && pr.playerId === hum.id);
  assert.ok(feedPrompt, 'Human about to be slain MUST be prompted to use Feed');
  gm13.submitPromptChoice(r13.code, hum.id, feedPrompt.id, { targetId: hun.id });
  assert.equal(hum.alive, true, 'Feed saved the Human from lethal wound!');
  assert.equal(hum.wounds, 2, 'Human ended at 2 wounds (2 - 1 + 1)');
  assert.equal(hun.wounds, 3, 'Hunter received 1 wound from Feed (non-lethal)');
  assert.equal(hum.keepDown.length, 0, 'Feed was discarded');

  // Case 19b: Original Vampire at 2 wounds takes 1 wound + 1 Stake -> prompted for Feed -> saves self!
  gm13.readyNextRound(r13.code, h13);
  vamp.wounds = 2; vamp.keepDown = [{ uid: 'f2', cardId: 'feed' }];
  hum.wounds = 0; hum.keepDown = [];
  hun.wounds = 0; hun.keepDown = [];
  r13.phase = 'play_phase';
  hum.chosenCards = [{ uid: 'w13b', cardId: 'wound' }, { uid: 'g13d', cardId: 'garlic' }];
  vamp.chosenCards = [{ uid: 'g13e', cardId: 'garlic' }, { uid: 'd13e', cardId: 'dodge' }];
  hun.chosenCards = [{ uid: 'sk13', cardId: 'stake' }, { uid: 'd13f', cardId: 'dodge' }];
  gm13.submitPlayCards(r13.code, hum.id, [{ cardUid: 'w13b', targetId: vamp.id }, { cardUid: 'g13d', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, vamp.id, [{ cardUid: 'g13e', targetId: hum.id }, { cardUid: 'd13e', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, hun.id, [{ cardUid: 'sk13', targetId: vamp.id }, { cardUid: 'd13f', targetId: hum.id }]);
  const vFeedPrompt = r13.pendingPrompts.find((pr) => pr.type === 'choose_feed_save' && pr.playerId === vamp.id);
  assert.ok(vFeedPrompt, 'Vampire about to be Staked MUST be prompted to use Feed');
  gm13.submitPromptChoice(r13.code, vamp.id, vFeedPrompt.id, { targetId: hum.id });
  assert.equal(vamp.alive, true, 'Feed dropped Vampire below lethal Stake threshold!');
  assert.equal(vamp.wounds, 3, 'Vampire survived at 3 wounds (2 - 1 + 1 + 1)');

  // Case 19c: Declining Feed lets player be slain
  gm13.readyNextRound(r13.code, h13);
  hum.wounds = 2; hum.keepDown = [{ uid: 'f3', cardId: 'feed' }];
  r13.phase = 'play_phase';
  hum.chosenCards = [{ uid: 'g13g', cardId: 'garlic' }, { uid: 'd13g', cardId: 'dodge' }];
  vamp.chosenCards = [{ uid: 'w13c', cardId: 'wound' }, { uid: 'g13h', cardId: 'garlic' }];
  hun.chosenCards = [{ uid: 'g13i', cardId: 'garlic' }, { uid: 'd13i', cardId: 'dodge' }];
  gm13.submitPlayCards(r13.code, hum.id, [{ cardUid: 'g13g', targetId: vamp.id }, { cardUid: 'd13g', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, vamp.id, [{ cardUid: 'w13c', targetId: hum.id }, { cardUid: 'g13h', targetId: hun.id }]);
  gm13.submitPlayCards(r13.code, hun.id, [{ cardUid: 'g13i', targetId: hum.id }, { cardUid: 'd13i', targetId: vamp.id }]);
  const declinePrompt = r13.pendingPrompts.find((pr) => pr.type === 'choose_feed_save' && pr.playerId === hum.id);
  assert.ok(declinePrompt, 'Decline test prompt fired');
  gm13.submitPromptChoice(r13.code, hum.id, declinePrompt.id, { skip: true });
  assert.equal(hum.alive, false, 'Declining Feed allows player to be slain');
}

// 20. Verify Revenant Expansion (decks, roles, rise, Remains, Eclipse, Daylight 5-wound kill, Revenant win, key cards)
{
  const gmRev = new GameManager(() => {});
  const { room: rr, playerId: hr } = gmRev.createRoom({ hostName: 'Rev', crest: '🦇' });
  gmRev.joinRoom({ code: rr.code, name: 'Vamp', crest: '🍷' });
  gmRev.joinRoom({ code: rr.code, name: 'Hun', crest: '🗡️' });
  gmRev.joinRoom({ code: rr.code, name: 'Hum', crest: '🕯️' });
  assert.equal(gmRev.setExpansion(rr.code, hr, { revenantEnabled: true }).ok, true);
  gmRev.startGame(rr.code, hr);

  // 109 main cards (+4 Daylight) minus 12 dealt in Round 1 = 97 remaining!
  assert.equal(rr.deck.length + rr.players.reduce((s, p) => s + p.hand.length, 0), 109, 'Revenant main deck has 109 cards (+4 Daylight)');
  assert.equal(rr.revenantDeck.length, 47, 'Revenant deck has exactly 47 cards');
  assert.equal(rr.players.filter((p) => p.role === 'revenant').length, 1, '1 Human replaced by Revenant');
  assert.equal(rr.players.filter((p) => p.role === 'human').length, 1, '4P expansion has 1 Human (was 2)');

  const [rev, vamp, hun, hum] = rr.players;
  rev.role = 'revenant'; rev.revenantRisen = false; rev.revenantFinalDead = false;
  vamp.role = 'vampire'; hun.role = 'hunter'; hum.role = 'human';

  // Revenant dies at 3 wounds -> immediately rises, role revealed, Remains shuffled into main deck!
  rev.wounds = 2;
  rr.phase = 'play_phase';
  rev.chosenCards = [{ uid: 'rg1', cardId: 'garlic' }, { uid: 'rg2', cardId: 'dodge' }];
  vamp.chosenCards = [{ uid: 'rw1', cardId: 'wound' }, { uid: 'rg3', cardId: 'garlic' }];
  hun.chosenCards = [{ uid: 'rg4', cardId: 'garlic' }, { uid: 'rg5', cardId: 'dodge' }];
  hum.chosenCards = [{ uid: 'rg6', cardId: 'garlic' }, { uid: 'rg7', cardId: 'dodge' }];
  gmRev.submitPlayCards(rr.code, rev.id, [{ cardUid: 'rg1', targetId: vamp.id }, { cardUid: 'rg2', targetId: hun.id }]);
  gmRev.submitPlayCards(rr.code, vamp.id, [{ cardUid: 'rw1', targetId: rev.id }, { cardUid: 'rg3', targetId: hun.id }]);
  gmRev.submitPlayCards(rr.code, hun.id, [{ cardUid: 'rg4', targetId: hum.id }, { cardUid: 'rg5', targetId: vamp.id }]);
  gmRev.submitPlayCards(rr.code, hum.id, [{ cardUid: 'rg6', targetId: vamp.id }, { cardUid: 'rg7', targetId: hun.id }]);

  assert.equal(rev.alive, true, 'Revenant rises immediately after 1st death');
  assert.equal(rev.revenantRisen, true);
  assert.equal(rev.roleRevealed, true);
  assert.equal(rev.wounds, 0);
  assert.ok(rr.deck.some((c) => c.cardId === 'remains'), 'Remains shuffled into main deck!');

  // Risen Revenant is immune to normal Wounds/Claws and cannot be healed!
  gmRev.readyNextRound(rr.code, hr);
  rr.phase = 'play_phase';
  rev.chosenCards = [{ uid: 'rc1', cardId: 'claws' }, { uid: 'rheal', cardId: 'heal' }];
  vamp.chosenCards = [{ uid: 'rw2', cardId: 'wound' }, { uid: 'rg8', cardId: 'garlic' }];
  hun.chosenCards = [{ uid: 'rg9', cardId: 'garlic' }, { uid: 'rg10', cardId: 'dodge' }];
  hum.chosenCards = [{ uid: 'rg11', cardId: 'garlic' }, { uid: 'rg12', cardId: 'dodge' }];
  gmRev.submitPlayCards(rr.code, rev.id, [{ cardUid: 'rc1', targetId: hum.id }, { cardUid: 'rheal', targetId: rev.id }]);
  gmRev.submitPlayCards(rr.code, vamp.id, [{ cardUid: 'rw2', targetId: rev.id }, { cardUid: 'rg8', targetId: hun.id }]);
  gmRev.submitPlayCards(rr.code, hun.id, [{ cardUid: 'rg9', targetId: hum.id }, { cardUid: 'rg10', targetId: vamp.id }]);
  gmRev.submitPlayCards(rr.code, hum.id, [{ cardUid: 'rg11', targetId: vamp.id }, { cardUid: 'rg12', targetId: hun.id }]);
  assert.equal(rev.wounds, 0, 'Risen Revenant immune to normal wounds');
  assert.equal(hum.wounds, 2, 'Claws dealt 2 wounds to Human');

  // Remains drawn -> placed face-up on hum immediately!
  rr.deck.push({ uid: 'rem_test', cardId: 'remains' });
  const drawn = gmRev.drawForPlayer(rr, hum);
  assert.ok(drawn.cardId !== 'remains', 'Remains replaced on draw');
  assert.ok(hum.keepUp.some((c) => c.cardId === 'remains'), 'Remains placed immediately face-up');

  // Eclipse blocks Daylight played by Remains holder!
  hum.keepDown = [{ uid: 'dl1', cardId: 'daylight' }];
  rev.keepDown = [{ uid: 'ec1', cardId: 'eclipse' }];
  rr.phase = 'daylight_window';
  gmRev.playDaylight(rr.code, hum.id);
  const ecPrompt = rr.pendingPrompts.find((pr) => pr.type === 'choose_eclipse' && pr.playerId === rev.id);
  assert.ok(ecPrompt, 'Eclipse prompt offered to Revenant');
  gmRev.submitPromptChoice(rr.code, rev.id, ecPrompt.id, { cardUid: 'ec1' });
  assert.equal(rr.daylightActive, false, 'Eclipse completely prevented Daylight');
  assert.equal(rev.wounds, 0, 'Eclipse prevented Revenant Daylight wound');

  // Unblocked Daylight by Remains holder wounds Revenant (3 wounds kills Revenant for good!)
  // Re-ensure hum holds Remains (Eclipse's beginSelectionPick1 may have randomly drawn Reburial!)
  for (const pl of rr.players) pl.keepUp = pl.keepUp.filter((c) => c.cardId !== 'remains');
  hum.keepUp.push({ uid: 'rem_test2', cardId: 'remains' });
  rev.wounds = 2;
  hum.keepDown = [{ uid: 'dl2', cardId: 'daylight' }];
  rev.keepDown = [];
  rr.phase = 'daylight_window';
  gmRev.playDaylight(rr.code, hum.id);
  assert.equal(rev.alive, false, '3rd Daylight wound kills Revenant for good!');
  assert.equal(rev.revenantFinalDead, true);
  assert.ok(rr.roundRevenantDamagedNotices.length >= 1, 'Revenant Daylight damage announced to all players');
  assert.equal(rr.roundRevenantDamagedNotices[rr.roundRevenantDamagedNotices.length - 1].finalDeath, true);
  assert.equal(rr.phase, 'select_pick1', 'Game continues normally after Revenant final death');

  // Revenant WIN condition: Remains holder dies while Revenant is risen!
  const gmWin = new GameManager(() => {});
  const { room: rw, playerId: hw } = gmWin.createRoom({ hostName: 'RevW', crest: '🦇' });
  gmWin.joinRoom({ code: rw.code, name: 'VampW', crest: '🍷' });
  gmWin.joinRoom({ code: rw.code, name: 'HunW', crest: '🗡️' });
  gmWin.joinRoom({ code: rw.code, name: 'HumW', crest: '🕯️' });
  gmWin.setExpansion(rw.code, hw, { revenantEnabled: true });
  gmWin.startGame(rw.code, hw);
  const [rv, vp, hn, hm] = rw.players;
  rv.role = 'revenant'; rv.revenantRisen = true; rv.revenantFinalDead = false;
  vp.role = 'vampire'; hn.role = 'hunter'; hm.role = 'human';
  hm.keepUp = [{ uid: 'rem_w', cardId: 'remains' }]; hm.wounds = 2;
  rw.phase = 'play_phase';
  rv.chosenCards = [{ uid: 'kw1', cardId: 'wound' }, { uid: 'kw2', cardId: 'dodge' }];
  vp.chosenCards = [{ uid: 'kw3', cardId: 'garlic' }, { uid: 'kw4', cardId: 'dodge' }];
  hn.chosenCards = [{ uid: 'kw5', cardId: 'garlic' }, { uid: 'kw6', cardId: 'dodge' }];
  hm.chosenCards = [{ uid: 'kw7', cardId: 'garlic' }, { uid: 'kw8', cardId: 'dodge' }];
  gmWin.submitPlayCards(rw.code, rv.id, [{ cardUid: 'kw1', targetId: hm.id }, { cardUid: 'kw2', targetId: vp.id }]);
  gmWin.submitPlayCards(rw.code, vp.id, [{ cardUid: 'kw3', targetId: hn.id }, { cardUid: 'kw4', targetId: rv.id }]);
  gmWin.submitPlayCards(rw.code, hn.id, [{ cardUid: 'kw5', targetId: vp.id }, { cardUid: 'kw6', targetId: rv.id }]);
  gmWin.submitPlayCards(rw.code, hm.id, [{ cardUid: 'kw7', targetId: vp.id }, { cardUid: 'kw8', targetId: hn.id }]);
  assert.equal(rw.phase, 'game_over');
  assert.equal(rw.finalResults.winner, 'revenant', 'Revenant WINS when Remains holder dies!');

  // Haunted removal via Cross / Bible
  hm.alive = true; hm.keepUp = [{ uid: 'ht1', cardId: 'haunted' }]; hm.keepDown = [{ uid: 'cr1', cardId: 'cross' }];
  rw.phase = 'play_phase';
  assert.equal(gmWin.useRemoveRevenantStatus(rw.code, hm.id, 'haunted').ok, true);
  assert.equal(hm.keepUp.length, 0, 'Cross removed Haunted status');

  // Official rulebook check: pre-rise Revenant counts as alive Human against Vampires win;
  // once risen (1st death), Revenant is considered Dead for all other teams' objectives!
  assert.equal(
    checkWinCondition([
      { alive: true, role: 'vampire', turnedCount: 0 },
      { alive: true, role: 'revenant', revenantRisen: false, turnedCount: 0 },
    ]),
    null,
    'Pre-rise Revenant blocks Vampire win (behaves like Human)'
  );
  assert.equal(
    checkWinCondition([
      { alive: true, role: 'vampire', turnedCount: 0 },
      { alive: true, role: 'revenant', revenantRisen: true, turnedCount: 0 },
    ])?.winner,
    'vampires',
    'Post-rise Revenant is considered Dead for Vampire win condition'
  );
  assert.equal(
    checkWinCondition(
      [
        { alive: true, role: 'vampire', turnedCount: 0 },
        { alive: true, role: 'revenant', revenantRisen: true, turnedCount: 0 },
      ],
      { revenantWon: true }
    )?.winner,
    'revenant',
    'Revenant wins ties when completing objective simultaneously with another team'
  );
}

// 21. Verify risen Revenant draw-3, keep-2, discard-3rd (no passing into main ring) & regular play rules
{
  const gmD = new GameManager(() => {});
  const { room: rd, playerId: hd } = gmD.createRoom({ hostName: 'RevD', crest: '🦇' });
  gmD.joinRoom({ code: rd.code, name: 'VampD', crest: '🍷' });
  gmD.joinRoom({ code: rd.code, name: 'HunD', crest: '🗡️' });
  gmD.joinRoom({ code: rd.code, name: 'HumD', crest: '🕯️' });
  gmD.setExpansion(rd.code, hd, { revenantEnabled: true });
  gmD.startGame(rd.code, hd);

  const [rev, vamp, hun, hum] = rd.players;
  rev.role = 'revenant'; rev.revenantRisen = true; rev.revenantFinalDead = false; rev.alive = true;
  vamp.role = 'vampire'; hun.role = 'hunter'; hum.role = 'human';

  gmD.beginSelectionPick1(rd);
  assert.equal(rd.phase, 'select_pick1');
  assert.equal(rev.hand.length, 3, 'Risen Revenant draws 3 cards from Revenant deck');
  assert.ok(rev.hand.every((c) => c.uid.startsWith('rev_')), 'All 3 Revenant cards come from Revenant deck');
  assert.ok(
    [vamp, hun, hum].every((pl) => pl.hand.every((c) => !c.uid.startsWith('rev_'))),
    'Main players draw only from main deck'
  );

  const revOriginalUids = rev.hand.map((c) => c.uid);
  const [rPick1, rPick2, rDiscard] = revOriginalUids;
  const vampView = gmD.getPlayerView(rd, vamp.id);
  const revView = gmD.getPlayerView(rd, rev.id);
  assert.equal(revView.passLeftTargetName, null, 'Risen Revenant has no pass-left target');
  assert.equal(revView.passFromName, null, 'Risen Revenant has no pass-from neighbor');
  assert.notEqual(vampView.passLeftTargetName, rev.name, 'Main ring skips risen Revenant when passing');

  // Pick 1
  gmD.submitDraftPick(rd.code, rev.id, rPick1);
  gmD.submitDraftPick(rd.code, vamp.id, vamp.hand[0].uid);
  gmD.submitDraftPick(rd.code, hun.id, hun.hand[0].uid);
  gmD.submitDraftPick(rd.code, hum.id, hum.hand[0].uid);
  assert.equal(rd.phase, 'select_pick2');
  assert.deepEqual(
    rev.hand.map((c) => c.uid).sort(),
    [rPick2, rDiscard].sort(),
    'Risen Revenant keeps their own remaining 2 cards (not passed)'
  );
  assert.ok(
    [vamp, hun, hum].every((pl) => pl.hand.every((c) => !c.uid.startsWith('rev_'))),
    'No Revenant cards leaked into main player ring'
  );

  // Pick 2 (keep 2nd, discard 3rd to revenantDiscard)
  const prevRevDiscardLen = rd.revenantDiscard.length;
  gmD.submitDraftPick(rd.code, rev.id, rPick2);
  gmD.submitDraftPick(rd.code, vamp.id, vamp.hand[0].uid);
  gmD.submitDraftPick(rd.code, hun.id, hun.hand[0].uid);
  gmD.submitDraftPick(rd.code, hum.id, hum.hand[0].uid);
  assert.equal(rev.chosenCards.length, 2, 'Risen Revenant plays 2 chosen cards');
  assert.deepEqual(rev.chosenCards.map((c) => c.uid), [rPick1, rPick2]);
  assert.equal(rd.revenantDiscard.length, prevRevDiscardLen + 1, '3rd Revenant card discarded to Revenant discard pile');
  assert.equal(rd.revenantDiscard[rd.revenantDiscard.length - 1].uid, rDiscard);

  // Regular play rules: cannot play both cards on the same target
  rd.phase = 'play_phase';
  const dupAttempt = gmD.submitPlayCards(rd.code, rev.id, [
    { cardUid: rPick1, targetId: vamp.id },
    { cardUid: rPick2, targetId: vamp.id },
  ]);
  assert.ok(dupAttempt.error, 'Regular rule enforced: risen Revenant cannot play 2 cards on same player');
  const validAttempt = gmD.submitPlayCards(rd.code, rev.id, [
    { cardUid: rPick1, targetId: vamp.id },
    { cardUid: rPick2, targetId: hun.id },
  ]);
  assert.equal(validAttempt.ok, true, 'Risen Revenant plays 2 cards on 2 different players');
}

// 22. Verify Ghost Expansion (standalone + combined with Revenant!)
{
  const gmG = new GameManager(() => {});
  const { room: rg, playerId: hg } = gmG.createRoom({ hostName: 'GHost', crest: '🦇' });
  gmG.joinRoom({ code: rg.code, name: 'GVamp', crest: '🍷' });
  gmG.joinRoom({ code: rg.code, name: 'GHun', crest: '🗡️' });
  gmG.joinRoom({ code: rg.code, name: 'GHum1', crest: '🕯️' });
  gmG.joinRoom({ code: rg.code, name: 'GHum2', crest: '🗝️' });
  assert.equal(gmG.setExpansion(rg.code, hg, { revenantEnabled: true, ghostEnabled: true }).ok, true);
  gmG.startGame(rg.code, hg);

  assert.equal(rg.ghostDeck.length, 35, 'Ghost deck has exactly 35 cards');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'blood_ritual').length, 4, '4 Blood Ritual in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'madness').length, 4, '4 Madness in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'possession').length, 2, '2 Possession in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'cure').length, 1, '1 Cured in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'peace').length, 1, '1 Peace in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'heal').length, 2, '2 Heal in Ghost deck');
  assert.equal(rg.ghostDeck.filter((c) => c.cardId === 'truth').length, 1, '1 Truth in Ghost deck');
  assert.equal(rg.revenantDeck.length, 47, 'Revenant deck coexists with Ghost deck');

  const [rev, vamp, hun, hum1, hum2] = rg.players;
  rev.role = 'revenant'; rev.revenantRisen = false; rev.revenantFinalDead = false;
  vamp.role = 'vampire'; hun.role = 'hunter'; hum1.role = 'human'; hum2.role = 'human';

  // Kill hum1 -> becomes Ghost!
  hum1.wounds = 2;
  rg.phase = 'play_phase';
  rev.chosenCards = [{ uid: 'g_a1', cardId: 'garlic' }, { uid: 'g_a2', cardId: 'dodge' }];
  vamp.chosenCards = [{ uid: 'g_w1', cardId: 'wound' }, { uid: 'g_a3', cardId: 'garlic' }];
  hun.chosenCards = [{ uid: 'g_a4', cardId: 'garlic' }, { uid: 'g_a5', cardId: 'dodge' }];
  hum1.chosenCards = [{ uid: 'g_a6', cardId: 'garlic' }, { uid: 'g_a7', cardId: 'dodge' }];
  hum2.chosenCards = [{ uid: 'g_a8', cardId: 'garlic' }, { uid: 'g_a9', cardId: 'dodge' }];
  gmG.submitPlayCards(rg.code, rev.id, [{ cardUid: 'g_a1', targetId: vamp.id }, { cardUid: 'g_a2', targetId: hun.id }]);
  gmG.submitPlayCards(rg.code, vamp.id, [{ cardUid: 'g_w1', targetId: hum1.id }, { cardUid: 'g_a3', targetId: hun.id }]);
  gmG.submitPlayCards(rg.code, hun.id, [{ cardUid: 'g_a4', targetId: hum1.id }, { cardUid: 'g_a5', targetId: vamp.id }]);
  gmG.submitPlayCards(rg.code, hum1.id, [{ cardUid: 'g_a6', targetId: vamp.id }, { cardUid: 'g_a7', targetId: hun.id }]);
  gmG.submitPlayCards(rg.code, hum2.id, [{ cardUid: 'g_a8', targetId: vamp.id }, { cardUid: 'g_a9', targetId: hun.id }]);

  assert.equal(hum1.alive, false, 'Slain Human is dead');
  assert.equal(hum1.isGhost, true, 'Slain Human becomes a Ghost');
  assert.equal(hum1.knowsTeammates, false, 'Human Ghost does NOT know Vampires after Vampire Check');
  assert.equal(hum1.knownAllyIds.length, 0, 'Human Ghost has no known Vampire allies');

  // Revenant 2nd (final) death -> NEVER becomes a Ghost!
  rev.revenantRisen = true; rev.revenantFinalDead = true; rev.alive = false; rev.isGhost = true;
  // Reset properly and test draft isolation for hum1 ghost (and a 2nd ghost hum2)
  rev.revenantFinalDead = false; rev.alive = true; rev.isGhost = false;
  hum2.alive = false; hum2.isGhost = true;

  gmG.beginSelectionPick1(rg);
  assert.equal(hum1.hand.length, 2, 'Ghost draws 2 cards from Ghost deck');
  assert.equal(hum2.hand.length, 2, '2nd Ghost draws 2 cards from Ghost deck');
  assert.ok(hum1.hand.every((c) => c.uid.startsWith('ghost_')), 'Ghost hand comes from Ghost deck');
  const g1Keep = hum1.hand[0].uid;
  const g1Drop = hum1.hand[1].uid;
  const g2Keep = hum2.hand[0].uid;

  gmG.submitDraftPick(rg.code, rev.id, rev.hand[0].uid);
  gmG.submitDraftPick(rg.code, vamp.id, vamp.hand[0].uid);
  gmG.submitDraftPick(rg.code, hun.id, hun.hand[0].uid);
  gmG.submitDraftPick(rg.code, hum1.id, g1Keep);
  gmG.submitDraftPick(rg.code, hum2.id, g2Keep);

  assert.equal(hum1.chosenCards.length, 1, 'Ghost keeps 1 card to play');
  assert.equal(hum1.hand.length, 0, 'Ghost discards 2nd card immediately (no passing)');
  assert.ok(rg.ghostDiscard.some((c) => c.uid === g1Drop), 'Ghost discarded card goes to ghostDiscard');

  // Ghost cannot target another Ghost!
  rg.phase = 'play_phase';
  const badGhostTarget = gmG.submitPlayCards(rg.code, hum1.id, [{ cardUid: g1Keep, targetId: hum2.id }]);
  assert.ok(badGhostTarget.error, 'Ghosts cannot target other Ghosts');
  const okGhostTarget = gmG.submitPlayCards(rg.code, hum1.id, [{ cardUid: g1Keep, targetId: vamp.id }]);
  assert.equal(okGhostTarget.ok, true, 'Ghost can play card on a living player');

  // Truth reveals role, Madness (2x) deals 1 non-lethal wound, Blood Ritual (3x) deals 2 non-lethal wounds & revives a Ghost!
  hun.roleRevealed = false;
  hun.wounds = 3; // Human=3, Hunter=4 lethal — Madness & Blood Ritual MUST NOT kill Hunter!
  hun.keepUp = [
    { uid: 'mad1', cardId: 'madness' },
    { uid: 'br1', cardId: 'blood_ritual' },
    { uid: 'br2', cardId: 'blood_ritual' },
  ];
  rg.roundPasses = [
    { senderId: hum1.id, cardUid: 'ghost_truth_1', cardId: 'truth', targetId: hun.id },
    { senderId: hum1.id, cardUid: 'ghost_mad_2', cardId: 'madness', targetId: hun.id },
    { senderId: hum1.id, cardUid: 'ghost_br_3', cardId: 'blood_ritual', targetId: hun.id },
  ];
  rg.pendingAttacks = new Map(rg.players.filter((p) => p.alive).map((p) => [p.id, {
    wounds: 0, bites: 0, stakes: 0, dodgeInstants: 0, garlicInstants: 0, healInstants: 0,
    peaceCount: 0, healsRemaining: 0, healChoices: [], blockedWounds: 0, blockedBites: 0,
    blockedStakes: 0, turnedCardReceived: null, curedThisRound: false, woundsBefore: p.wounds, bitesBefore: p.biteTokens,
  }]));
  gmG.executeResolutionPasses(rg);
  assert.equal(hun.roleRevealed, true, 'Truth flipped target role face-up');
  assert.equal(hun.wounds, 3, 'Madness & Blood Ritual cannot kill a player at threshold-1');
  assert.equal(hun.keepUp.filter((c) => c.cardId === 'madness').length, 0, 'Both Madness discarded');
  assert.equal(hun.keepUp.filter((c) => c.cardId === 'blood_ritual').length, 0, 'All 3 Blood Rituals discarded');
  const revivedCount = [hum1, hum2].filter((g) => g.alive && !g.isGhost).length;
  assert.equal(revivedCount, 1, 'Blood Ritual revived exactly 1 random Ghost!');

  // Fright cannot discard Curse or Remains!
  vamp.keepUp = [
    { uid: 'c_no', cardId: 'curse' },
    { uid: 'r_no', cardId: 'remains' },
    { uid: 's_ok', cardId: 'suspicion' },
  ];
  rg.roundPasses = [{ senderId: hum1.id, cardUid: 'ghost_fr_1', cardId: 'fright', targetId: vamp.id }];
  rg.pendingPrompts = [];
  gmG.beginResolutionPipeline(rg);
  const frightPrompt = rg.pendingPrompts.find((pr) => pr.type === 'choose_fright_discard' && pr.playerId === vamp.id);
  assert.ok(frightPrompt, 'Fright prompt created');
  assert.equal(frightPrompt.options.length, 1, 'Fright excludes Curse and Remains');
  assert.equal(frightPrompt.options[0].cardId, 'suspicion');

  // Knocked Out nullifies same-round Possession & skips next round!
  vamp.possessionPendingFrom = null;
  vamp.keepUp = [];
  rg.roundPasses = [
    { senderId: hun.id, cardUid: 'pos_1', cardId: 'possession', targetId: vamp.id },
    { senderId: hum1.id, cardUid: 'ko_1', cardId: 'knocked_out', targetId: vamp.id },
  ];
  rg.pendingPrompts = [];
  gmG.beginResolutionPipeline(rg);
  assert.equal(vamp.possessionPendingFrom, null, 'Knocked Out nullified same-round Possession');
  assert.equal(vamp.knockedOutPending, true, 'Knocked Out scheduled for next round');
  gmG.prepareRound(rg);
  assert.equal(vamp.knockedOut, true, 'Knocked Out active next round');
  assert.equal(vamp.hand.length, 0, 'Knocked Out player does not draw');

  // Seeing Things swaps incoming cards BEFORE anything else!
  vamp.knockedOut = false;
  const vampWoundsBefore = vamp.wounds;
  const hunWoundsBefore = hun.wounds;
  rg.roundPasses = [
    { senderId: hum1.id, cardUid: 'st_1', cardId: 'seeing_things', targetId: hun.id },
    { senderId: hum2.id, cardUid: 'w_swap', cardId: 'wound', targetId: hun.id },
    { senderId: rev.id, cardUid: 'h_swap', cardId: 'heal', targetId: vamp.id },
  ];
  gmG.beginResolutionPipeline(rg);
  assert.equal(rg.resolutionStage, 'seeing_things', 'Seeing Things runs before everything else');
  assert.equal(
    gmG.getPlayerView(rg, hun.id).roundCardsResolved,
    false,
    'Cards Received overlay waits until Seeing Things finishes swapping cards'
  );
  const stPrompt = rg.pendingPrompts.find((pr) => pr.type === 'choose_seeing_things_target' && pr.playerId === hun.id);
  assert.ok(stPrompt, 'Seeing Things prompt created');
  gmG.submitPromptChoice(rg.code, hun.id, stPrompt.id, { targetId: vamp.id });
  assert.equal(vamp.wounds, vampWoundsBefore + 1, 'Wound swapped to vamp by Seeing Things');
  assert.equal(hun.wounds, Math.max(0, hunWoundsBefore - 1), 'Heal swapped to hun by Seeing Things');
  assert.equal(
    gmG.getPlayerView(rg, hun.id).roundCardsResolved,
    true,
    'Cards Received overlay unlocks after Seeing Things finishes swapping'
  );
  assert.ok(
    gmG.getPlayerView(rg, hun.id).myRoundCardsReceived.includes('heal'),
    'Swapped-in Heal appears in affected player Cards Received list'
  );
  assert.ok(
    gmG.getPlayerView(rg, vamp.id).myRoundCardsReceived.includes('wound'),
    'Swapped-in Wound appears in other affected player Cards Received list'
  );

  // Ghost cards played on a risen Revenant are accepted but have NO effect!
  rev.revenantRisen = true; rev.revenantFinalDead = false; rev.alive = true;
  rev.roleRevealed = false; rev.keepUp = []; rev.keepDown = []; rev.knockedOutPending = false;
  hum1.alive = false; hum1.isGhost = true;
  rg.roundPasses = [
    { senderId: hum1.id, cardUid: 'ghost_t_rev', cardId: 'truth', targetId: rev.id },
    { senderId: hum1.id, cardUid: 'ghost_ko_rev', cardId: 'knocked_out', targetId: rev.id },
    { senderId: hum1.id, cardUid: 'ghost_c_rev', cardId: 'curse', targetId: rev.id },
  ];
  gmG.beginResolutionPipeline(rg);
  assert.equal(rev.roleRevealed, false, 'Ghost Truth has no effect on risen Revenant');
  assert.equal(rev.knockedOutPending, false, 'Ghost Knocked Out has no effect on risen Revenant');
  assert.equal(rev.keepUp.length, 0, 'Ghost Curse has no effect on risen Revenant');
}

// 23. Verify Daylight+Knocked Out no stall, Knocked Out 1-round lockout, and Ghost/living Possession 1-round remote control
{
  const gmK = new GameManager(() => {});
  const { room: rk, playerId: hk } = gmK.createRoom({ hostName: 'P1', crest: '🦇' });
  gmK.joinRoom({ code: rk.code, name: 'P2', crest: '🍷' });
  gmK.joinRoom({ code: rk.code, name: 'P3', crest: '🗡️' });
  gmK.joinRoom({ code: rk.code, name: 'P4', crest: '🕯️' });
  gmK.setExpansion(rk.code, hk, { revenantEnabled: true, ghostEnabled: true });
  gmK.startGame(rk.code, hk);

  const [p1, p2, p3, p4] = rk.players;
  p1.role = 'vampire'; p2.role = 'hunter'; p3.role = 'human'; p4.role = 'human';

  // Knocked Out player holding Daylight must NOT stall Daylight window!
  p2.keepUp = [{ uid: 'ko_x', cardId: 'knocked_out' }];
  p2.knockedOutPending = true;
  p2.keepDown = [{ uid: 'dl_ko', cardId: 'daylight' }, { uid: 'fd_ko', cardId: 'feed' }];
  p2.wounds = 1;
  p3.keepDown = [{ uid: 'dl_ok', cardId: 'daylight' }];
  gmK.prepareRound(rk);
  assert.equal(rk.phase, 'daylight_window');
  assert.equal(p2.knockedOut, true);
  assert.equal(gmK.getPlayerView(rk, p2.id).myCanPlayDaylight, false, 'Knocked Out cannot play Daylight');
  assert.ok(gmK.playDaylight(rk.code, p2.id).error, 'playDaylight rejected while Knocked Out');
  assert.ok(gmK.useFeed(rk.code, p2.id, p3.id).error, 'Feed rejected while Knocked Out');
  gmK.skipDaylight(rk.code, p3.id);
  assert.equal(rk.phase, 'select_pick1', 'Knocked Out Daylight holder does NOT stall daylight_window');

  // After that 1 round, Knocked Out expires & card is discarded!
  gmK.prepareRound(rk);
  assert.equal(p2.knockedOut, false, 'Knocked Out lasts only 1 round');
  assert.equal(p2.keepUp.filter((c) => c.cardId === 'knocked_out').length, 0, 'Knocked Out card discarded after 1 round');

  // Possession by a GHOST lasts 1 round & controller plays from their own phone!
  p4.alive = false; p4.isGhost = true;
  p3.keepUp = []; p3.possessionPendingFrom = null; p3.possessedBy = null;
  rk.roundPasses = [{ senderId: p4.id, cardUid: 'ghost_pos_1', cardId: 'possession', targetId: p3.id }];
  gmK.beginResolutionPipeline(rk);
  assert.equal(p3.possessionPendingFrom, p4.id, 'Ghost can inflict Possession');
  gmK.prepareRound(rk);
  assert.equal(p3.possessedBy, p4.id, 'Ghost controls possessed player next round');
  const p3ViewPos = gmK.getPlayerView(rk, p3.id).players.find((pl) => pl.id === p3.id);
  assert.equal(p3ViewPos.keepUpItems?.[0]?.uid, 'ghost_pos_1', 'Inspector exposes exact ghost_ UID for white Possession art');

  // Full Possession control: controller drafts Pick 1 & Pick 2 AND submits play!
  rk.phase = 'select_pick1';
  p3.hand = [{ uid: 'pd1', cardId: 'dodge' }, { uid: 'pd2', cardId: 'garlic' }, { uid: 'pd3', cardId: 'wound' }];
  p3.chosenCards = [];
  p3.pendingDraftUid = null;
  assert.ok(gmK.submitDraftPick(rk.code, p3.id, 'pd1').error, 'Possessed player cannot draft their own cards');
  assert.equal(gmK.getPlayerView(rk, p4.id).possessedTargets[0]?.hand?.length, 3, 'Controller sees possessed hand in draft');
  assert.equal(gmK.submitDraftPick(rk.code, p4.id, 'pd1', p3.id).ok, true, 'Controller picks Pick 1 for possessed player');
  p3.pendingDraftUid = null;

  rk.phase = 'play_phase';
  p3.chosenCards = [{ uid: 'pc1', cardId: 'dodge' }, { uid: 'pc2', cardId: 'garlic' }];
  assert.ok(
    gmK.submitPlayCards(rk.code, p3.id, [
      { cardUid: 'pc1', targetId: p1.id },
      { cardUid: 'pc2', targetId: p2.id },
    ]).error,
    'Possessed player cannot override controller from their own phone'
  );
  assert.equal(gmK.getPlayerView(rk, p4.id).possessedTargets.length, 1, 'Ghost controller sees possessed target on own phone');
  assert.equal(gmK.getPlayerView(rk, p4.id).possessedTargets[0].possessionCardUid, 'ghost_pos_1', 'Possession modal gets exact ghost_ card UID');
  assert.equal(
    gmK.submitPlayCards(
      rk.code,
      p4.id,
      [
        { cardUid: 'pc1', targetId: p1.id },
        { cardUid: 'pc2', targetId: p2.id },
      ],
      p3.id
    ).ok,
    true,
    'Ghost controller submits possessed player cards from their own phone'
  );

  // Interactive prompt (Revolver) received by possessed player p3 routes to controller p4!
  p1.wounds = 0;
  rk.roundPasses = [{ senderId: p2.id, cardUid: 'rev_p3', cardId: 'revolver', targetId: p3.id }];
  gmK.beginResolutionPipeline(rk);
  assert.equal(gmK.getPlayerView(rk, p3.id).myPrompts.length, 0, 'Possessed player does not get Revolver prompt');
  const p4Prompts = gmK.getPlayerView(rk, p4.id).myPrompts;
  assert.equal(p4Prompts.length, 1, 'Controller receives Revolver prompt for possessed player');
  assert.equal(p4Prompts[0].possessedTargetName, p3.name);
  assert.equal(p4Prompts[0].possessionCardUid, 'ghost_pos_1');
  assert.ok(gmK.submitPromptChoice(rk.code, p3.id, p4Prompts[0].id, { targetId: p2.id }).error, 'Possessed player cannot answer redirected prompt');
  assert.equal(gmK.submitPromptChoice(rk.code, p4.id, p4Prompts[0].id, { targetId: p1.id }).ok, true, 'Controller chooses Revolver target for possessed player');
  assert.equal(p1.wounds, 1, 'Redirected Revolver wounded chosen target p1');

  gmK.prepareRound(rk);
  assert.equal(p3.possessedBy, null, 'Possession lasts only 1 round');
  assert.equal(p3.keepUp.filter((c) => c.cardId === 'possession').length, 0, 'Possession card discarded after 1 round');
}

// 24. Verify strict deck isolation (no ghost_/rev_ leak into main deck) and ghost_cure parity with main Cure
{
  const gmI = new GameManager(() => {});
  const { room: ri, playerId: hi } = gmI.createRoom({ hostName: 'Vamp', crest: '🦇' });
  gmI.joinRoom({ code: ri.code, name: 'TurnedH', crest: '🍷' });
  gmI.joinRoom({ code: ri.code, name: 'Hum', crest: '🗡️' });
  gmI.joinRoom({ code: ri.code, name: 'Ghost', crest: '🕯️' });
  gmI.setExpansion(ri.code, hi, { revenantEnabled: true, ghostEnabled: true });
  gmI.startGame(ri.code, hi);

  const [vamp, th, hum, gh] = ri.players;
  vamp.role = 'vampire'; th.role = 'human'; hum.role = 'human'; gh.role = 'human';
  gh.alive = false; gh.isGhost = true;

  // Deck isolation via discardCard
  const mainDiscBefore = ri.discard.length;
  gmI.discardCard(ri, { uid: 'ghost_dodge_test', cardId: 'dodge' });
  gmI.discardCard(ri, { uid: 'rev_wound_test', cardId: 'wound' });
  assert.equal(ri.discard.length, mainDiscBefore, 'ghost_ and rev_ cards NEVER enter main discard pile');
  assert.ok(ri.ghostDiscard.some((c) => c.uid === 'ghost_dodge_test'), 'ghost_ routed to ghostDiscard');
  assert.ok(ri.revenantDiscard.some((c) => c.uid === 'rev_wound_test'), 'rev_ routed to revenantDiscard');

  // Defensive drawOne filter
  ri.deck = [];
  ri.discard = [{ uid: 'ghost_bad_1', cardId: 'madness' }, { uid: 'rev_bad_1', cardId: 'rage' }, { uid: 'main_ok_1', cardId: 'dodge' }];
  const drawnMain = gmI.drawOne(ri);
  assert.equal(drawnMain.uid, 'main_ok_1', 'drawOne ignores any stray ghost_/rev_ cards');

  // ghost_cure on Turned Vampire
  th.turnedCount = 1;
  th.keepDown = [{ uid: 't_card', cardId: 'turned' }];
  ri.roundPasses = [{ senderId: gh.id, cardUid: 'ghost_cure_t', cardId: 'cure', targetId: th.id }];
  gmI.beginResolutionPipeline(ri);
  assert.equal(th.turnedCount, 0, 'ghost_cure reverts Turned Vampire identically to main Cure');
  assert.equal(th.keepDown.length, 0, 'Turned card removed by ghost_cure');
  assert.ok(ri.ghostDiscard.some((c) => c.uid === 'ghost_cure_t'), 'ghost_cure discarded to ghostDiscard (not main deck)');
  assert.equal(ri.roundCuredNotices[0]?.cardUid, 'ghost_cure_t', 'Cure notice keeps exact ghost_cure UID');
  assert.equal(gmI.getPlayerView(ri, th.id).myRoundCardItemsReceived[0]?.uid, 'ghost_cure_t', 'Cards Received overlay keeps exact ghost_cure UID');

  // ghost_cure on Original Vampire
  vamp.curedOriginal = false;
  vamp.roleRevealed = false;
  vamp.keepUp = [];
  ri.roundPasses = [{ senderId: gh.id, cardUid: 'ghost_cure_o', cardId: 'cure', targetId: vamp.id }];
  gmI.beginResolutionPipeline(ri);
  assert.equal(vamp.curedOriginal, true, 'ghost_cure cures Original Vampire identically to main Cure');
  assert.equal(vamp.roleRevealed, true, 'ghost_cure reveals Original Vampire role');
  const vampPublic = gmI.getPlayerView(ri, hum.id).players.find((pl) => pl.id === vamp.id);
  assert.equal(vampPublic.keepUpItems[0]?.uid, 'ghost_cure_o', 'Original Vampire keeps white ghost_cure face-up in Inspector');
}

// 25. Verify same-round Keep-Down defensive cards (Bible, Padding, Mist Form) + multi-defense re-prompt
{
  const gmDef = new GameManager(() => {});
  const { room: rdf, playerId: hdf } = gmDef.createRoom({ hostName: 'Hum1', crest: '🦇' });
  gmDef.joinRoom({ code: rdf.code, name: 'Vamp1', crest: '🍷' });
  gmDef.joinRoom({ code: rdf.code, name: 'Hum2', crest: '🗡️' });
  gmDef.startGame(rdf.code, hdf);
  const [h1, v1, h2] = rdf.players;
  h1.role = 'human'; v1.role = 'vampire'; h2.role = 'human';

  // Case A: Receive Bible + Wound + Revolver (self) + Padding -> blocks BOTH wounds in same round!
  h1.wounds = 0; h1.keepDown = [];
  rdf.roundPasses = [
    { senderId: v1.id, cardUid: 'bib_sr', cardId: 'bible', targetId: h1.id },
    { senderId: h2.id, cardUid: 'pad_sr', cardId: 'padding', targetId: h1.id },
    { senderId: v1.id, cardUid: 'wnd_sr', cardId: 'wound', targetId: h1.id },
    { senderId: h2.id, cardUid: 'rev_sr', cardId: 'revolver', targetId: h1.id },
  ];
  gmDef.beginResolutionPipeline(rdf);
  const revPr = rdf.pendingPrompts.find((pr) => pr.type === 'choose_revolver_target');
  assert.ok(revPr);
  gmDef.submitPromptChoice(rdf.code, h1.id, revPr.id, { targetId: h1.id });
  const defPr1 = rdf.pendingPrompts.find((pr) => pr.type === 'choose_defense' && pr.playerId === h1.id);
  assert.ok(defPr1, 'Same-round Bible & Padding offered against Wound + Revolver');
  assert.equal(defPr1.options.length, 2);
  gmDef.submitPromptChoice(rdf.code, h1.id, defPr1.id, { cardUid: 'bib_sr' });
  const defPr2 = rdf.pendingPrompts.find((pr) => pr.type === 'choose_defense' && pr.playerId === h1.id);
  assert.ok(defPr2, 'Re-prompted for 2nd same-round defense card against 2nd incoming wound');
  gmDef.submitPromptChoice(rdf.code, h1.id, defPr2.id, { cardUid: 'pad_sr' });
  assert.equal(h1.wounds, 0, 'Both incoming wounds prevented by same-round Bible & Padding');

  // Case B: Bible + Wound + Dodge + Bite -> Bible blocks the unblocked Bite (not the Dodge-blocked Wound)!
  h1.wounds = 0; h1.biteTokens = 0; h1.keepDown = [];
  rdf.roundPasses = [
    { senderId: v1.id, cardUid: 'bib_b2', cardId: 'bible', targetId: h1.id },
    { senderId: h2.id, cardUid: 'dod_b2', cardId: 'dodge', targetId: h1.id },
    { senderId: v1.id, cardUid: 'wnd_b2', cardId: 'wound', targetId: h1.id },
    { senderId: h2.id, cardUid: 'bit_b2', cardId: 'bite', targetId: h1.id },
  ];
  gmDef.beginResolutionPipeline(rdf);
  const defB2 = rdf.pendingPrompts.find((pr) => pr.type === 'choose_defense' && pr.playerId === h1.id);
  assert.ok(defB2, 'Same-round Bible offered against unblocked Bite');
  gmDef.submitPromptChoice(rdf.code, h1.id, defB2.id, { cardUid: 'bib_b2' });
  assert.equal(h1.wounds, 0, 'Dodge blocked Wound');
  assert.equal(h1.biteTokens, 0, 'Bible smartly blocked unblocked Bite');

  // Case C: Vampire at 3 wounds receives Mist Form + Crossbow (self) -> survives lethal Stake!
  v1.wounds = 3; v1.keepDown = []; v1.alive = true;
  rdf.roundPasses = [
    { senderId: h1.id, cardUid: 'mf_sr', cardId: 'mist_form', targetId: v1.id },
    { senderId: h2.id, cardUid: 'xb_sr', cardId: 'crossbow', targetId: v1.id },
  ];
  gmDef.beginResolutionPipeline(rdf);
  const xbPr = rdf.pendingPrompts.find((pr) => pr.type === 'choose_crossbow_target');
  gmDef.submitPromptChoice(rdf.code, v1.id, xbPr.id, { targetId: v1.id });
  const mfPr = rdf.pendingPrompts.find((pr) => pr.type === 'choose_defense' && pr.playerId === v1.id);
  assert.ok(mfPr, 'Same-round Mist Form offered against lethal Crossbow Stake');
  gmDef.submitPromptChoice(rdf.code, v1.id, mfPr.id, { cardUid: 'mf_sr' });
  assert.equal(v1.alive, true, 'Vampire survived lethal Stake using same-round Mist Form');
}

// 26. Necromancer Expansion: setup, 28-card Zombie deck, Sigil, Infect, Holy Water, Disintegration, Protect, Regenerate, Ghost & Revenant interactions, win conditions
{
  const gmN = new GameManager(() => {});
  const { room: rn, playerId: hostId } = gmN.createRoom({ hostName: 'P1', crest: '💀' });
  gmN.joinRoom({ code: rn.code, name: 'P2', crest: '🦇' });
  gmN.joinRoom({ code: rn.code, name: 'P3', crest: '🗡️' });

  // 3-player game blocks Revenant + Necromancer together
  assert.ok(gmN.setExpansion(rn.code, hostId, { revenantEnabled: true }).ok);
  const block3 = gmN.setExpansion(rn.code, hostId, { necromancerEnabled: true });
  assert.ok(block3.error, '3-player game blocks Revenant + Necromancer together');

  // 4-player game allows Revenant + Necromancer + Ghost all together!
  gmN.joinRoom({ code: rn.code, name: 'P4', crest: '🕯️' });
  assert.ok(gmN.setExpansion(rn.code, hostId, { necromancerEnabled: true, ghostEnabled: true }).ok);
  assert.ok(gmN.startGame(rn.code, hostId).ok);

  // Check deck sizes & sigil count
  assert.equal(rn.zombieDeck.length, 28, 'Zombie deck has exact 28 cards');
  assert.ok(rn.zombieDeck.every((c) => c.uid.startsWith('zmb_')), 'All Zombie cards have zmb_ UID prefix');
  const totalSigils =
    rn.deck.filter((c) => c.cardId === 'sigil').length +
    rn.players.reduce((s, pl) => s + pl.hand.filter((c) => c.cardId === 'sigil').length, 0);
  assert.equal(totalSigils, 6, 'Main deck has 6 red Sigil cards');

  const [necro, hum, vamp, rev] = rn.players;
  necro.role = 'necromancer'; necro.isZombie = false; necro.alive = true; necro.wounds = 0; necro.biteTokens = 0;
  hum.role = 'human'; hum.isZombie = false; hum.alive = true; hum.wounds = 0; hum.biteTokens = 0;
  vamp.role = 'vampire'; vamp.isZombie = false; vamp.alive = true; vamp.wounds = 0; vamp.biteTokens = 0;
  rev.role = 'revenant'; rev.revenantRisen = true; rev.alive = true; rev.wounds = 0; rev.isZombie = false;

  // Necromancer dies at 5 wounds (survives 4) & cannot be turned Vampire!
  necro.biteTokens = 1;
  rn.roundPasses = [
    { senderId: vamp.id, cardUid: 'h_n1', cardId: 'hunger', targetId: necro.id },
    { senderId: hum.id, cardUid: 'h_n2', cardId: 'hunger', targetId: necro.id },
    { senderId: vamp.id, cardUid: 'trn_n', cardId: 'turned', targetId: necro.id },
  ];
  gmN.beginResolutionPipeline(rn);
  assert.equal(necro.wounds, 4, 'Necromancer took 4 wounds');
  assert.equal(necro.alive, true, 'Necromancer survives 4 wounds');
  assert.equal(necro.turnedCount, 0, 'Necromancer cannot be turned into a Vampire');

  // Holy Water removes Sigil!
  hum.keepUp = [{ uid: 'sigil_hw', cardId: 'sigil' }];
  rn.roundPasses = [{ senderId: vamp.id, cardUid: 'hw_s', cardId: 'holy_water', targetId: hum.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.keepUp.some((c) => c.cardId === 'sigil'), false, 'Holy Water removes Sigil');

  // Infect: prevented by Dodge is NOT kept face-up; unprevented IS kept face-up; 3 Infect turns player into Zombie!
  hum.wounds = 0; hum.keepUp = [];
  rn.roundPasses = [
    { senderId: necro.id, cardUid: 'zmb_inf_1', cardId: 'infect', targetId: hum.id },
    { senderId: vamp.id, cardUid: 'zmb_dod_1', cardId: 'dodge', targetId: hum.id },
  ];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.keepUp.filter((c) => c.cardId === 'infect').length, 0, 'Prevented Infect is discarded');
  assert.equal(hum.wounds, 0, 'Dodge prevented Infect wound');

  // Now 2 unprevented Infects stay face-up, 3rd triggers Zombie conversion!
  rn.roundPasses = [
    { senderId: necro.id, cardUid: 'zmb_inf_2', cardId: 'infect', targetId: hum.id },
    { senderId: vamp.id, cardUid: 'zmb_inf_3', cardId: 'infect', targetId: hum.id },
  ];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.keepUp.filter((c) => c.cardId === 'infect').length, 2, '2 unprevented Infects stay face-up');
  rn.roundPasses = [{ senderId: necro.id, cardUid: 'zmb_inf_4', cardId: 'infect', targetId: hum.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.isZombie, true, '3rd Infect turns Human into a Zombie (precedence over Ghost!)');
  assert.equal(hum.isGhost, false, 'Zombie conversion takes precedence over Ghost');
  assert.equal(hum.alive, true, 'New Zombie is alive');
  assert.equal(hum.wounds, 0, 'New Zombie starts at 0 wounds');
  assert.equal(hum.role, 'human', 'Original role preserved for Ghost Blood Ritual revival');

  // Risen Revenant ignores Zombie cards!
  rn.roundPasses = [{ senderId: hum.id, cardUid: 'zmb_hun_rev', cardId: 'hunger', targetId: rev.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(rev.wounds, 0, 'Risen Revenant ignores Zombie card effects');

  // Protect: receiver takes 1 incoming wound for another living player
  vamp.wounds = 0; hum.wounds = 0;
  rn.roundPasses = [
    { senderId: necro.id, cardUid: 'zmb_wnd_p', cardId: 'wound', targetId: vamp.id },
    { senderId: hum.id, cardUid: 'zmb_pro_p', cardId: 'protect', targetId: hum.id },
  ];
  gmN.beginResolutionPipeline(rn);
  const prProt = rn.pendingPrompts.find((p) => p.type === 'choose_protect_target');
  assert.ok(prProt, 'Protect prompt fired');
  gmN.submitPromptChoice(rn.code, hum.id, prProt.id, { targetId: vamp.id });
  assert.equal(vamp.wounds, 0, 'Protect shielded target from 1 wound');
  assert.equal(hum.wounds, 1, 'Protector took the 1 wound instead');

  // Regenerate heals 2 wounds!
  hum.wounds = 3;
  rn.roundPasses = [{ senderId: hum.id, cardUid: 'zmb_reg_1', cardId: 'regenerate', targetId: hum.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.wounds, 1, 'Regenerate removed 2 wounds from Zombie');

  // Zombie draft draws 3 from Zombie deck, plays 2, discards 3rd (no passing), zmb_ isolated in zombieDiscard!
  const beforeZDisc = rn.zombieDiscard.length;
  gmN.beginSelectionPick1(rn);
  assert.equal(hum.hand.length, 3, 'Zombie draws 3 cards from Zombie deck');
  assert.ok(hum.hand.every((c) => c.uid.startsWith('zmb_')), 'All drawn Zombie cards have zmb_ prefix');
  const zPick1 = hum.hand[0].uid;
  for (const pl of rn.players) {
    if (pl.alive && pl.hand.length > 0) {
      gmN.submitDraftPick(rn.code, pl.id, pl.id === hum.id ? zPick1 : pl.hand[0].uid);
    }
  }
  assert.equal(hum.hand.length, 2, 'Zombie keeps remaining 2 cards without passing');
  for (const pl of rn.players) {
    if (pl.alive && pl.hand.length > 0) {
      gmN.submitDraftPick(rn.code, pl.id, pl.hand[0].uid);
    }
  }
  assert.equal(hum.chosenCards.length, 2, 'Zombie plays 2 cards');
  assert.ok(rn.zombieDiscard.length > beforeZDisc, '3rd Zombie card discarded to zombieDiscard');
  assert.ok(rn.discard.every((c) => !String(c.uid).startsWith('zmb_')), 'No zmb_ cards leaked into main discard');

  // Disintegration deals 3 preventable wounds & kills sender Zombie!
  hum.alive = true; hum.wounds = 0; vamp.wounds = 0;
  rn.roundPasses = [
    { senderId: hum.id, cardUid: 'zmb_dis_1', cardId: 'disintegration', targetId: vamp.id },
    { senderId: necro.id, cardUid: 'dod_dis', cardId: 'dodge', targetId: vamp.id },
  ];
  gmN.beginResolutionPipeline(rn);
  assert.equal(vamp.wounds, 2, 'Disintegration dealt 3 wounds (1 dodged = 2)');
  assert.equal(hum.alive, false, 'Sender Zombie died from Disintegration');
  assert.equal(hum.isGhost, true, 'Slain Zombie becomes a Ghost with Ghost Expansion active');

  // Zombie-Ghost revived via Blood Ritual reverts to original role (Human, isZombie=false)!
  necro.keepUp = [
    { uid: 'ghost_br1', cardId: 'blood_ritual' },
    { uid: 'ghost_br2', cardId: 'blood_ritual' },
  ];
  rn.roundPasses = [{ senderId: hum.id, cardUid: 'ghost_br3', cardId: 'blood_ritual', targetId: necro.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.alive, true, 'Zombie-Ghost revived by Blood Ritual');
  assert.equal(hum.isGhost, false, 'No longer a Ghost');
  assert.equal(hum.isZombie, false, 'Reverted from Zombie back to original role!');
  assert.equal(hum.role, 'human', 'Original role is Human');

  // Turn Human back into Zombie via Sigil on death, then kill Necromancer -> Zombie dies too!
  hum.keepUp = [{ uid: 'sigil_d', cardId: 'sigil' }];
  hum.wounds = 2;
  rn.roundPasses = [{ senderId: vamp.id, cardUid: 'w_sig', cardId: 'wound', targetId: hum.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(hum.isZombie, true, 'Sigil on death turned Human into a Zombie');
  assert.equal(hum.alive, true, 'Sigil Zombie rose alive');

  necro.wounds = 4;
  rn.roundPasses = [{ senderId: vamp.id, cardUid: 'w_nk', cardId: 'wound', targetId: necro.id }];
  gmN.beginResolutionPipeline(rn);
  assert.equal(necro.alive, false, 'Necromancer dies on 5th wound');
  assert.equal(hum.alive, false, 'All living Zombies die immediately when Necromancer dies!');

  // Win condition: Necromancer & Zombies win when only Necromancer team survives (ignoring risen Revenant)!
  necro.alive = true; necro.wounds = 0; hum.alive = true; hum.isZombie = true; vamp.alive = false;
  rn.roundPasses = [];
  gmN.beginResolutionPipeline(rn);
  assert.equal(rn.phase, 'game_over', 'Game ends when only Necromancer team remains');
  assert.equal(rn.finalResults.winner, 'necromancer', 'Necromancer & Zombies win!');
}

// 27. Zombie Check reveals Necromancer ONLY to Zombies (and persists for the rest of the game!)
{
  const gmZ = new GameManager(() => {});
  const { room: rz, playerId: hz } = gmZ.createRoom({ hostName: 'Vesper', crest: '💀' });
  gmZ.joinRoom({ code: rz.code, name: 'Zmb', crest: '🧟' });
  gmZ.joinRoom({ code: rz.code, name: 'Vamp', crest: '🦇' });
  gmZ.joinRoom({ code: rz.code, name: 'Victim', crest: '🕯️' });
  assert.ok(gmZ.setExpansion(rz.code, hz, { necromancerEnabled: true, ghostEnabled: true }).ok);
  assert.ok(gmZ.startGame(rz.code, hz).ok);
  const [necro, zmb, vamp, victim] = rz.players;
  necro.role = 'necromancer'; necro.roleRevealed = false; necro.isZombie = false; necro.alive = true; necro.wounds = 0;
  zmb.role = 'human'; zmb.roleRevealed = true; zmb.isZombie = true; zmb.alive = true; zmb.wounds = 0; zmb.knownNecromancerId = null;
  vamp.role = 'vampire'; vamp.roleRevealed = false; vamp.isZombie = false; vamp.alive = true; vamp.wounds = 0; vamp.knownNecromancerId = null;
  victim.role = 'human'; victim.roleRevealed = false; victim.isZombie = false; victim.alive = true; victim.wounds = 2;

  // Before any death: Zombie does NOT know who the Necromancer is
  const zViewBefore = gmZ.getPlayerView(rz, zmb.id);
  assert.equal(zViewBefore.myKnownNecromancerId, null, 'Zombie does not know Necromancer before Zombie Check');
  assert.equal(zViewBefore.players.find((p) => p.id === necro.id).revealedRole, null);

  // Victim dies -> triggers Vampire Check + Zombie Check!
  rz.roundPasses = [{ senderId: vamp.id, cardUid: 'w_zc', cardId: 'wound', targetId: victim.id }];
  gmZ.beginResolutionPipeline(rz);
  assert.ok(rz.lastRoundReport.zombieCheckMessage, 'Zombie Check ran on player death');
  assert.ok(
    !rz.lastRoundReport.zombieCheckMessage.includes(necro.name),
    'Public Zombie Check message does not leak Necromancer name'
  );

  // Zombie NOW knows the Necromancer's exact identity (NOT disguised as vampire!)
  const zViewAfter = gmZ.getPlayerView(rz, zmb.id);
  const zNecro = zViewAfter.players.find((p) => p.id === necro.id);
  assert.equal(zViewAfter.myKnownNecromancerId, necro.id, 'Zombie knows Necromancer ID');
  assert.equal(zNecro.isKnownNecromancer, true, 'Necromancer flagged isKnownNecromancer for Zombie');
  assert.equal(zNecro.revealedRole, 'necromancer', 'Zombie sees true role necromancer (not disguised vampire)');
  assert.equal(zNecro.isKnownVampire, false, 'Necromancer is not marked Vampire');

  // Non-Zombie (Vampire) does NOT learn the Necromancer's identity!
  const vViewAfter = gmZ.getPlayerView(rz, vamp.id);
  const vNecro = vViewAfter.players.find((p) => p.id === necro.id);
  assert.equal(vViewAfter.myKnownNecromancerId, null, 'Vampire does not learn Necromancer');
  assert.equal(vNecro.isKnownNecromancer, false);
  assert.equal(vNecro.revealedRole, null, 'Necromancer stays hidden from non-Zombies');

  // Zombie keeps the knowledge even if later revived back to Human!
  zmb.alive = false; zmb.isGhost = true;
  necro.keepUp = [{ uid: 'gbr1', cardId: 'blood_ritual' }, { uid: 'gbr2', cardId: 'blood_ritual' }, { uid: 'gbr3', cardId: 'blood_ritual' }];
  gmZ.tryTriggerBloodRitual(rz, necro);
  const zViewRevived = gmZ.getPlayerView(rz, zmb.id);
  assert.equal(zViewRevived.myKnownNecromancerId, necro.id, 'Former Zombie retains Necromancer knowledge for rest of game');

  // Turning Zombie via ONLY 3 Infect: clears ALL cards, runs Vampire+Zombie Check, knows Necro immediately, causeCardId='infect'
  const victim2 = rz.players.find((p) => p.id === zmb.id);
  victim2.role = 'hunter'; victim2.isZombie = false; victim2.alive = true; victim2.wounds = 0;
  victim2.knownNecromancerId = null;
  victim2.keepDown = [{ uid: 'bib_lost', cardId: 'bible' }];
  victim2.keepUp = [
    { uid: 'zmb_inf_a', cardId: 'infect' },
    { uid: 'zmb_inf_b', cardId: 'infect' },
    { uid: 'curse_lost', cardId: 'curse' },
  ];
  rz.roundZombieNotices = [];
  rz.roundPasses = [{ senderId: vamp.id, cardUid: 'zmb_inf_c', cardId: 'infect', targetId: victim2.id }];
  gmZ.beginResolutionPipeline(rz);
  const bibPr = rz.pendingPrompts.find((p) => p.type === 'choose_defense' && p.playerId === victim2.id);
  if (bibPr) gmZ.submitPromptChoice(rz.code, victim2.id, bibPr.id, { skip: true });
  assert.equal(victim2.isZombie, true);
  assert.equal(victim2.keepUp.length, 0, 'New Zombie loses ALL face-up cards');
  assert.equal(victim2.keepDown.length, 0, 'New Zombie loses ALL face-down cards');
  assert.equal(victim2.knownNecromancerId, necro.id, 'New Zombie IMMEDIATELY knows the Necromancer');
  assert.ok(rz.lastRoundReport.vampireCheckMessage, 'Vampire Check ran when player turned into Zombie');
  assert.ok(rz.lastRoundReport.zombieCheckMessage, 'Zombie Check ran when player turned into Zombie');
  assert.equal(rz.roundZombieNotices[0].role, 'hunter', 'Zombie notice records original role');
  assert.equal(rz.roundZombieNotices[0].causeCardId, 'infect', '3 Infect alone sets causeCardId=infect');

  // Both Sigil AND 3 Infect at the same time -> Sigil takes priority!
  victim2.isZombie = false; victim2.alive = true; victim2.wounds = 2; victim2.role = 'human';
  victim2.keepUp = [
    { uid: 'zmb_sigil_prio', cardId: 'sigil' },
    { uid: 'zmb_inf_x', cardId: 'infect' },
    { uid: 'zmb_inf_y', cardId: 'infect' },
  ];
  rz.roundZombieNotices = [];
  rz.roundPasses = [{ senderId: vamp.id, cardUid: 'zmb_inf_z', cardId: 'infect', targetId: victim2.id }];
  gmZ.beginResolutionPipeline(rz);
  assert.equal(rz.roundZombieNotices[0].causeCardId, 'sigil', 'Sigil takes priority when BOTH Sigil and 3 Infect trigger');
  assert.equal(rz.roundZombieNotices[0].causeCardUid, 'zmb_sigil_prio', 'Exact Sigil UID preserved for white vs red border');
}

// 28. AI guests never prioritize harming known teammates (e.g., Zombie never kills Necromancer)
{
  const { chooseBotPlayAssignments, chooseBotPromptAnswer } = await import('./bots.js');
  const gmB = new GameManager(() => {});
  const { room: rb, playerId: hb } = gmB.createRoom({ hostName: 'Necro', crest: '💀' });
  gmB.joinRoom({ code: rb.code, name: 'Zmb1', crest: '🧟' });
  gmB.joinRoom({ code: rb.code, name: 'Zmb2', crest: '🧟' });
  gmB.joinRoom({ code: rb.code, name: 'Enemy1', crest: '🕯️' });
  gmB.joinRoom({ code: rb.code, name: 'Enemy2', crest: '🗡️' });
  assert.ok(gmB.setExpansion(rb.code, hb, { necromancerEnabled: true }).ok);
  assert.ok(gmB.startGame(rb.code, hb).ok);
  const [necro, z1, z2, e1, e2] = rb.players;
  necro.role = 'necromancer'; necro.isZombie = false; necro.alive = true;
  z1.role = 'human'; z1.isZombie = true; z1.alive = true; z1.knownNecromancerId = necro.id;
  z2.role = 'human'; z2.isZombie = true; z2.alive = true; z2.knownNecromancerId = necro.id;
  e1.role = 'human'; e1.isZombie = false; e1.alive = true;
  e2.role = 'hunter'; e2.isZombie = false; e2.alive = true;

  // Over 50 trials, Zombie bot playing Disintegration + Hunger NEVER targets Necromancer or Zmb2!
  z1.chosenCards = [
    { uid: 'zmb_dis_t', cardId: 'disintegration' },
    { uid: 'zmb_hun_t', cardId: 'hunger' },
  ];
  for (let i = 0; i < 50; i++) {
    const assigns = chooseBotPlayAssignments(z1, rb);
    for (const a of assigns) {
      assert.ok(
        a.targetId !== necro.id && a.targetId !== z2.id,
        'Zombie bot must never attack Necromancer or fellow Zombie when enemies exist'
      );
    }
  }

  // Necromancer bot playing Wound + Stake NEVER targets Zmb1 or Zmb2!
  necro.chosenCards = [
    { uid: 'wnd_nt', cardId: 'wound' },
    { uid: 'stk_nt', cardId: 'stake' },
  ];
  for (let i = 0; i < 50; i++) {
    const assigns = chooseBotPlayAssignments(necro, rb);
    for (const a of assigns) {
      assert.ok(
        a.targetId !== z1.id && a.targetId !== z2.id,
        'Necromancer bot must never attack its own Zombies when enemies exist'
      );
    }
  }

  // Revolver/Crossbow/Rage/Protect prompts respect Necromancer/Zombie teammates!
  for (let i = 0; i < 30; i++) {
    const revAns = chooseBotPromptAnswer({ type: 'choose_revolver_target' }, z1, rb);
    assert.ok(revAns.targetId === e1.id || revAns.targetId === e2.id, 'Zombie Revolver avoids allies');
    const rageAns = chooseBotPromptAnswer({ type: 'choose_rage_targets' }, z1, rb);
    assert.ok(rageAns.targetIds.every((id) => id === e1.id || id === e2.id), 'Zombie Rage avoids allies');
  }
  const protAns = chooseBotPromptAnswer(
    {
      type: 'choose_protect_target',
      options: [
        { uid: e1.id, cardId: 'protect' },
        { uid: necro.id, cardId: 'protect' },
      ],
    },
    z1,
    rb
  );
  assert.equal(protAns.targetId, necro.id, 'Zombie Protect prioritizes shielding the Necromancer');
}

// 29. Horror & Hallucination during pre_resolve never freeze or collide with myCanPreResolve
{
  const gmH = new GameManager(() => {});
  const { room: rh, playerId: hh } = gmH.createRoom({ hostName: 'Host', crest: '🦇' });
  gmH.joinRoom({ code: rh.code, name: 'P2', crest: '🍷' });
  gmH.joinRoom({ code: rh.code, name: 'P3', crest: '🗡️' });
  assert.ok(gmH.setExpansion(rh.code, hh, { revenantEnabled: true }).ok);
  assert.ok(gmH.startGame(rh.code, hh).ok);
  const [p1, p2, p3] = rh.players;
  p1.chosenCards = [{ uid: 'c1', cardId: 'wound' }, { uid: 'c2', cardId: 'heal' }];
  p2.chosenCards = [{ uid: 'c3', cardId: 'bite' }, { uid: 'c4', cardId: 'dodge' }];
  p3.chosenCards = [{ uid: 'c5', cardId: 'stake' }, { uid: 'c6', cardId: 'cure' }];
  p1.keepDown = [{ uid: 'rev_horror_t', cardId: 'horror' }, { uid: 'bait_t', cardId: 'bait' }];
  rh.phase = 'pre_resolve';
  rh.preResolveDoneIds = [];

  assert.equal(gmH.getPlayerView(rh, p1.id).myCanPreResolve, true);
  assert.ok(gmH.triggerKeepDown(rh.code, p1.id, 'horror').ok);
  const viewDuringHorror = gmH.getPlayerView(rh, p1.id);
  assert.equal(viewDuringHorror.myCanPreResolve, false, 'PRE-RESOLVE yields while choose_horror_target is active');
  assert.equal(viewDuringHorror.myPrompts[0]?.type, 'choose_horror_target');
  assert.equal(viewDuringHorror.myPrompts[0]?.sourceCardUid, 'rev_horror_t');

  // Answer Horror targeting p2 -> p2 loses chosen hand, p1 cleanly returns to remaining Bait trigger!
  assert.ok(gmH.submitPromptChoice(rh.code, p1.id, viewDuringHorror.myPrompts[0].id, { targetId: p2.id }).ok);
  assert.equal(p2.chosenCards.length, 0, 'Horror discarded target chosen hand');
  assert.equal(rh.phase, 'pre_resolve', 'Returns to pre_resolve for remaining Bait');
  assert.equal(gmH.getPlayerView(rh, p1.id).myCanPreResolve, true, 'PRE-RESOLVE returns cleanly for Bait');

  // Skip remaining Bait -> advances cleanly to play_phase!
  gmH.skipPreResolve(rh.code, p1.id);
  assert.equal(rh.phase, 'play_phase', 'Cleanly advances to play_phase after Horror + Bait');
  assert.equal(p2.pendingPlayAssignments.length, 0, 'Target with discarded hand auto-completes play phase');
}

// 30. Dynamic max players: 10 (base), 11 (Revenant OR Necromancer), 12 (both!)
{
  const gmM = new GameManager(() => {});
  const { room: rm, playerId: hm } = gmM.createRoom({ hostName: 'Host', crest: '🦇' });
  for (let i = 0; i < 9; i++) {
    assert.ok(gmM.addBot(rm.code, hm).ok);
  }
  assert.equal(rm.players.length, 10);
  assert.equal(gmM.getPlayerView(rm, hm).maxPlayers, 10);
  assert.ok(gmM.addBot(rm.code, hm).error, 'Base game caps at 10 players');

  // Enable Revenant -> cap becomes 11!
  assert.ok(gmM.setExpansion(rm.code, hm, { revenantEnabled: true }).ok);
  assert.equal(gmM.getPlayerView(rm, hm).maxPlayers, 11);
  assert.ok(gmM.addBot(rm.code, hm).ok, '11th player allowed with Revenant');
  assert.ok(gmM.addBot(rm.code, hm).error, 'Caps at 11 with only Revenant');
  assert.ok(gmM.setExpansion(rm.code, hm, { revenantEnabled: false }).error, 'Cannot disable Revenant while at 11 players');

  // Enable Necromancer too -> cap becomes 12!
  assert.ok(gmM.setExpansion(rm.code, hm, { necromancerEnabled: true }).ok);
  assert.equal(gmM.getPlayerView(rm, hm).maxPlayers, 12);
  assert.ok(gmM.addBot(rm.code, hm).ok, '12th player allowed with Revenant + Necromancer');
  assert.ok(gmM.addBot(rm.code, hm).error, 'Caps at 12 with both expansions');

  assert.ok(gmM.startGame(rm.code, hm).ok, '12-player game starts cleanly!');
  assert.equal(rm.players.filter((p) => p.role === 'vampire').length, 2);
  assert.equal(rm.players.filter((p) => p.role === 'hunter').length, 2);
  assert.equal(rm.players.filter((p) => p.role === 'human').length, 6);
  assert.equal(rm.players.filter((p) => p.role === 'revenant').length, 1);
  assert.equal(rm.players.filter((p) => p.role === 'necromancer').length, 1);
}

// 31. Krampus Expansion: 13P max, 40-card deck, NoN counts, Holy Water kill, Candy Cane Stake, Coal/Gift/Spoiled Nog/Coco/Nog/Fruit Cake/Possessed Gift/Snowball/Ruten/Mistletoe/Cracker/Pud, Win conditions
{
  const gmK = new GameManager(() => {});
  const { room: rk, playerId: hk } = gmK.createRoom({ hostName: 'Krm', crest: '🎅' });
  for (let i = 0; i < 3; i++) assert.ok(gmK.addBot(rk.code, hk).ok);
  assert.ok(gmK.setExpansion(rk.code, hk, { revenantEnabled: true, necromancerEnabled: true, krampusEnabled: true }).ok);
  assert.equal(gmK.getPlayerView(rk, hk).maxPlayers, 13, 'Max players is 13 with all 3 expansions');
  for (let i = 0; i < 9; i++) assert.ok(gmK.addBot(rk.code, hk).ok);
  assert.ok(gmK.addBot(rk.code, hk).error, 'Caps at 13 players');
  assert.ok(gmK.startGame(rk.code, hk).ok, '13-player game starts cleanly!');

  assert.equal(rk.krampusDeck.length + rk.players.reduce((s, p) => s + p.hand.length, 0) - (12 * 3), 40, 'Krampus deck has 40 cards total');
  const kr = rk.players.find((p) => p.role === 'krampus');
  assert.ok(kr, 'Krampus role assigned');
  assert.equal(kr.roleRevealed, true, 'Krampus is revealed at game start');
  assert.equal(kr.nonStatus, null, 'Krampus does NOT receive a NoN card');
  assert.equal(rk.players.filter((p) => p.nonStatus === 'nice').length, 5, '13P deals exactly 5 Nice cards');
  assert.equal(rk.players.filter((p) => p.nonStatus === 'naughty').length, 7, '13P deals remaining 7 Naughty cards');

  // Smaller 4-player Krampus game for focused mechanic tests
  const gmK4 = new GameManager(() => {});
  const { room: r4, playerId: h4 } = gmK4.createRoom({ hostName: 'Krampus', crest: '🎅' });
  gmK4.joinRoom({ code: r4.code, name: 'Vamp', crest: '🦇' });
  gmK4.joinRoom({ code: r4.code, name: 'NiceP', crest: '🕯️' });
  gmK4.joinRoom({ code: r4.code, name: 'NaughtyP', crest: '🗡️' });
  assert.ok(gmK4.setExpansion(r4.code, h4, { krampusEnabled: true }).ok);
  assert.ok(gmK4.startGame(r4.code, h4).ok);
  const [kp, vp, niceP, naughtyP] = r4.players;
  kp.role = 'krampus'; kp.roleRevealed = true; kp.nonStatus = null; kp.wounds = 0; kp.alive = true;
  vp.role = 'vampire'; vp.nonStatus = 'naughty'; vp.nonRevealed = false; vp.wounds = 0; vp.alive = true;
  niceP.role = 'human'; niceP.nonStatus = 'nice'; niceP.nonRevealed = false; niceP.wounds = 0; niceP.alive = true;
  naughtyP.role = 'hunter'; naughtyP.nonStatus = 'naughty'; naughtyP.nonRevealed = false; naughtyP.wounds = 0; naughtyP.alive = true;

  // Krampus draws 3 from Krampus Deck, keeps 2, discards 3rd (no passing!)
  gmK4.beginSelectionPick1(r4);
  assert.equal(kp.hand.length, 3);
  assert.ok(kp.hand.every((c) => c.uid.startsWith('krm_')), 'Krampus draws krm_ cards');
  for (const pl of r4.players) gmK4.submitDraftPick(r4.code, pl.id, pl.hand[0].uid);
  assert.equal(kp.hand.length, 2, 'Krampus keeps remaining 2 cards without passing');
  for (const pl of r4.players) gmK4.submitDraftPick(r4.code, pl.id, pl.hand[0].uid);
  assert.equal(kp.chosenCards.length, 2);
  assert.ok(r4.krampusDiscard.length >= 1, 'Krampus 3rd card discarded to krampusDiscard');
  assert.ok(r4.discard.every((c) => !String(c.uid).startsWith('krm_')), 'No krm_ cards leaked into main discard');

  // Candy Cane Stake kills Vampire at 4+ wounds (survives at 3!)
  vp.wounds = 3;
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_stake_1', cardId: 'stake', targetId: vp.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(vp.alive, true, 'Vampire survives Candy Cane Stake at 3 wounds (takes 4th)');
  assert.equal(vp.wounds, 4);
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_stake_2', cardId: 'stake', targetId: vp.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(vp.alive, false, 'Vampire dies to Candy Cane Stake at 4+ wounds');
  // While Krampus is alive, Town does NOT win even though Vampire is dead!
  assert.equal(r4.phase, 'round_end', 'Other win conditions void while Krampus is alive');

  // Spoiled Nog blocks Heal, Coco removes Spoiled Nog!
  niceP.wounds = 0; niceP.keepUp = [];
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_sn_1', cardId: 'spoiled_nog', targetId: niceP.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(niceP.keepUp.some((c) => c.cardId === 'spoiled_nog'), true, 'Unprevented Spoiled Nog stays face-up');
  assert.equal(niceP.wounds, 1);
  r4.roundPasses = [{ senderId: naughtyP.id, cardUid: 'heal_sn', cardId: 'heal', targetId: niceP.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(niceP.wounds, 1, 'Spoiled Nog blocked normal Heal');
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_coco_1', cardId: 'coco', targetId: kp.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(niceP.keepUp.some((c) => c.cardId === 'spoiled_nog'), false, 'Coco bypassed & removed Spoiled Nog');

  // Fruit Cake heals 1 wound from vault
  niceP.keepDown = [{ uid: 'krm_fc_1', cardId: 'fruit_cake' }];
  assert.ok(gmK4.useFruitCake(r4.code, niceP.id).ok);
  assert.equal(niceP.wounds, 0, 'Fruit Cake healed 1 wound');

  // Coal on Nice player reveals NoN (locked!), wounds Krampus!
  kp.wounds = 0;
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_coal_1', cardId: 'coal', targetId: niceP.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(niceP.nonRevealed, true, 'Coal permanently revealed Nice NoN card');
  assert.equal(kp.wounds, 1, 'Coal on Nice player backfired on Krampus');

  // Possessed Gift x2 discards both, +1 wound, reveals NoN privately to Krampus!
  naughtyP.wounds = 0; naughtyP.nonKnownToKrampus = false;
  naughtyP.keepUp = [{ uid: 'krm_pg_1', cardId: 'possessed_gift' }];
  r4.roundPasses = [{ senderId: kp.id, cardUid: 'krm_pg_2', cardId: 'possessed_gift', targetId: naughtyP.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(naughtyP.keepUp.filter((c) => c.cardId === 'possessed_gift').length, 0);
  assert.equal(naughtyP.wounds, 1);
  assert.equal(naughtyP.nonKnownToKrampus, true, '2 Possessed Gifts revealed NoN privately to Krampus');
  assert.equal(gmK4.getPlayerView(r4, kp.id).players.find((p) => p.id === naughtyP.id).nonStatus, 'naughty');
  assert.equal(gmK4.getPlayerView(r4, niceP.id).players.find((p) => p.id === naughtyP.id).nonStatus, null, 'Other players do not see Krampus-only reveal');

  // Holy Water deals 1 wound below 5 wounds, then kills Krampus at 5+ wounds!
  kp.wounds = 4;
  r4.roundPasses = [{ senderId: naughtyP.id, cardUid: 'hw_k1', cardId: 'holy_water', targetId: kp.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(kp.wounds, 5, 'Holy Water dealt 1 wound to Krampus (4->5)');
  assert.equal(kp.alive, true, 'Krampus survives 5th wound from Holy Water');
  r4.roundPasses = [{ senderId: naughtyP.id, cardUid: 'hw_k2', cardId: 'holy_water', targetId: kp.id }];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(kp.alive, false, 'Holy Water kills Krampus at 5+ wounds!');
  assert.equal(r4.phase, 'game_over', 'Standard win conditions resume after Krampus dies');
  assert.equal(r4.finalResults.winner, 'town', 'Town wins now that Vampire & Krampus are dead');

  // Krampus & Nice win if all Naughty players die while Krampus is alive!
  kp.alive = true; kp.wounds = 0; naughtyP.alive = false; vp.alive = false; niceP.alive = true;
  r4.phase = 'round_end'; r4.roundPasses = [];
  gmK4.beginResolutionPipeline(r4);
  assert.equal(r4.phase, 'game_over');
  assert.equal(r4.finalResults.winner, 'krampus', 'Krampus & Nice win when all Naughty players die!');

  // Krampus + Necromancer + Ghost: other players can still turn Vampire while Krampus lives;
  // Krampus cannot turn Vampire, CAN become a Zombie (switches to Zombie deck & Necromancer team),
  // and CAN become a Ghost when slain!
  const gmCombo = new GameManager(() => {});
  const { room: rc, playerId: hc } = gmCombo.createRoom({ hostName: 'Krm', crest: '🎅' });
  gmCombo.joinRoom({ code: rc.code, name: 'Nec', crest: '💀' });
  gmCombo.joinRoom({ code: rc.code, name: 'Hum', crest: '🕯️' });
  gmCombo.joinRoom({ code: rc.code, name: 'Vmp', crest: '🦇' });
  assert.ok(gmCombo.setExpansion(rc.code, hc, { krampusEnabled: true, necromancerEnabled: true, ghostEnabled: true }).ok);
  assert.ok(gmCombo.startGame(rc.code, hc).ok);
  const [ck, cn, ch, cv] = rc.players;
  ck.role = 'krampus'; ck.roleRevealed = true; ck.isZombie = false; ck.alive = true; ck.wounds = 0; ck.biteTokens = 1; ck.nonStatus = null;
  cn.role = 'necromancer'; cn.isZombie = false; cn.alive = true; cn.wounds = 0; cn.nonStatus = 'naughty';
  ch.role = 'human'; ch.isZombie = false; ch.alive = true; ch.wounds = 0; ch.biteTokens = 1; ch.nonStatus = 'naughty';
  cv.role = 'vampire'; cv.isZombie = false; cv.alive = true; cv.wounds = 0; cv.nonStatus = 'nice';

  // Human CAN turn Vampire while Krampus is alive; Krampus CANNOT turn Vampire!
  rc.roundPasses = [
    { senderId: cv.id, cardUid: 'trn_ch', cardId: 'turned', targetId: ch.id },
    { senderId: cv.id, cardUid: 'trn_ck', cardId: 'turned', targetId: ck.id },
  ];
  gmCombo.beginResolutionPipeline(rc);
  assert.equal(ch.turnedCount, 1, 'Other players can still be turned into Vampires while Krampus is alive');
  assert.equal(ck.turnedCount, 0, 'Krampus cannot be turned into a Vampire');

  // Krampus dying with Sigil (and Necromancer alive) becomes a ZOMBIE!
  ck.wounds = 5;
  ck.keepUp = [{ uid: 'sigil_ck', cardId: 'sigil' }];
  rc.roundPasses = [{ senderId: ch.id, cardUid: 'hw_ckz', cardId: 'holy_water', targetId: ck.id }];
  gmCombo.beginResolutionPipeline(rc);
  assert.equal(ck.isZombie, true, 'Krampus can become a Zombie via Sigil when Necromancer is alive');
  assert.equal(ck.alive, true, 'Zombie Krampus rises alive');
  assert.equal(ck.knownNecromancerId, cn.id, 'Zombie Krampus knows the Necromancer');
  assert.ok(gmCombo.drawForPlayer(rc, ck).uid.startsWith('zmb_'), 'Zombie Krampus draws from the black Zombie deck');

  // Slain Krampus becomes a Ghost when Ghost Expansion is enabled!
  ck.isZombie = false; ck.wounds = 5; ck.keepUp = [];
  rc.roundPasses = [{ senderId: ch.id, cardUid: 'hw_ckg', cardId: 'holy_water', targetId: ck.id }];
  gmCombo.beginResolutionPipeline(rc);
  assert.equal(ck.alive, false);
  assert.equal(ck.isGhost, true, 'Slain Krampus becomes a Ghost when Ghost Expansion is active');
}

// =====================================================================
// Test 32: Werewolf Expansion (49-card deck, 20 main additions, 15P max,
//   Wolf Bite/Wolfsbane/Cure, Full Moon, Wolf ring passing, Silver Bullet,
//   Hybrids, Eye for an Eye/Loyalty/Tough Skin/Maul/Wolf Venom/Scent/Senses,
//   Krampus Silver Bells cross-expansion, Werewolf & Hybrid win conditions)
// =====================================================================
{
  const gmW = new GameManager(() => {});
  const { room: rw, playerId: hw } = gmW.createRoom({ hostName: 'HostW', crest: '🐺' });
  for (let i = 0; i < 3; i++) gmW.addBot(rw.code, hw);
  assert.ok(
    gmW.setExpansion(rw.code, hw, {
      revenantEnabled: true,
      necromancerEnabled: true,
      krampusEnabled: true,
      werewolfEnabled: true,
    }).ok,
    'All 4 expansions can be enabled together'
  );
  assert.equal(gmW.getPlayerView(rw, hw).maxPlayers, 15, 'Max players scales to 15 with Rev + Necro + Krampus + Werewolf');
  for (let i = 0; i < 11; i++) assert.ok(gmW.addBot(rw.code, hw).ok, `Should allow adding bot up to 15P (#${i + 5})`);
  assert.ok(gmW.addBot(rw.code, hw).error, 'Should reject 16th player');
  assert.ok(gmW.startGame(rw.code, hw).ok);
  assert.equal(
    rw.players.filter((p) => p.role === 'werewolf').length,
    2,
    '8+ player game deals 2 Alpha Werewolves'
  );
  assert.equal(rw.werewolfDeck.length, 49, 'Werewolf deck has exactly 49 cards');

  // Check standalone 4P Werewolf game: 1 Alpha, 105 + 20 = 125 main deck cards total (deck + dealt hands)
  const gmW4 = new GameManager(() => {});
  const { room: r4, playerId: h4 } = gmW4.createRoom({ hostName: 'Alpha', crest: '🐺' });
  gmW4.joinRoom({ code: r4.code, name: 'Vamp', crest: '🦇' });
  gmW4.joinRoom({ code: r4.code, name: 'Hunt', crest: '🗡️' });
  gmW4.joinRoom({ code: r4.code, name: 'Huma', crest: '🕯️' });
  assert.ok(gmW4.setExpansion(r4.code, h4, { werewolfEnabled: true }).ok);
  assert.equal(gmW4.getPlayerView(r4, h4).maxPlayers, 12, 'Werewolf standalone gives max 12 players');
  assert.ok(gmW4.startGame(r4.code, h4).ok);
  assert.equal(
    r4.players.filter((p) => p.role === 'werewolf').length,
    1,
    '3-7 player game deals 1 Alpha Werewolf'
  );
  const totalMain = r4.deck.length + r4.players.reduce((sum, p) => sum + p.hand.length, 0);
  assert.equal(totalMain, 125, 'Main deck with Werewolf additions totals 125 cards (105 + 20)');

  // Set up deterministic roles for mechanic checks
  const [wa, wv, wh, wm] = r4.players;
  wa.role = 'werewolf'; wa.alive = true; wa.wounds = 0; wa.biteTokens = 0; wa.wolfTransformed = false; wa.isHybrid = false; wa.keepDown = []; wa.keepUp = [];
  wv.role = 'vampire';  wv.alive = true; wv.wounds = 0; wv.biteTokens = 0; wv.wolfTransformed = false; wv.isHybrid = false; wv.keepDown = []; wv.keepUp = [];
  wh.role = 'hunter';   wh.alive = true; wh.wounds = 0; wh.biteTokens = 0; wh.wolfTransformed = false; wh.isHybrid = false; wh.keepDown = []; wh.keepUp = [];
  wm.role = 'human';    wm.alive = true; wm.wounds = 0; wm.biteTokens = 0; wm.wolfTransformed = false; wm.isHybrid = false; wm.keepDown = []; wm.keepUp = [];

  // Alpha Werewolf is immune to Turned
  wa.biteTokens = 1;
  r4.roundPasses = [{ senderId: wv.id, cardUid: 'trn_wa', cardId: 'turned', targetId: wa.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wa.turnedCount, 0, 'Alpha Werewolf cannot be Turned into a Vampire');

  // Wolf Bite blocked by Wolfsbane!
  wm.keepDown = [{ uid: 'wb_wm', cardId: 'wolfsbane' }];
  r4.roundPasses = [{ senderId: wa.id, cardUid: 'wolf_bite_1', cardId: 'wolf_bite', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  const wbPrompt = r4.pendingPrompts.find((pr) => pr.type === 'choose_wolfsbane_block');
  assert.ok(wbPrompt, 'Wolfsbane triggers block prompt for incoming Wolf Bite');
  gmW4.submitPromptChoice(r4.code, wm.id, wbPrompt.id, { cardUid: 'wb_wm' });
  assert.equal(wm.keepDown.some((c) => c.cardId === 'wolf_bite'), false, 'Wolfsbane blocked Wolf Bite');

  // Unblocked Wolf Bite stored face-down, then removed by Cure!
  r4.roundPasses = [{ senderId: wa.id, cardUid: 'wolf_bite_2', cardId: 'wolf_bite', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wm.keepDown.some((c) => c.cardId === 'wolf_bite'), true, 'Unblocked Wolf Bite kept face-down');
  r4.roundPasses = [{ senderId: wh.id, cardUid: 'cure_wm', cardId: 'cure', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wm.keepDown.some((c) => c.cardId === 'wolf_bite'), false, 'Cure removed Wolf Bite');

  // Full Moon transforms Alpha Werewolf (draws from wolf_ deck, solo wolf does NOT pass)
  wa.biteTokens = 0; wa.keepDown = [];
  r4.roundPasses = [{ senderId: wm.id, cardUid: 'fm_wa', cardId: 'full_moon', targetId: wa.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wa.wolfTransformed, true, 'Full Moon transformed Alpha Werewolf');
  assert.equal(wa.roleRevealed, true, 'Transformed Alpha reveals Werewolf role');
  const waView = gmW4.getPlayerView(r4, wa.id);
  assert.equal(waView.passLeftTargetName, null, 'Solo transformed wolf has no pass target');
  const wolfDraw = gmW4.drawForPlayer(r4, wa);
  assert.ok(wolfDraw.uid.startsWith('wolf_'), 'Transformed wolf draws from royal-blue Wolf deck');
  gmW4.discardCard(r4, wolfDraw);
  assert.ok(r4.werewolfDiscard.some((c) => c.uid === wolfDraw.uid), 'wolf_ card discards strictly into werewolfDiscard');

  // Wolf Bite + Full Moon transforms Human -> 2 transformed wolves pass 2 left in Wolf ring!
  wm.keepDown = [{ uid: 'wb_wm_2', cardId: 'wolf_bite' }];
  r4.roundPasses = [{ senderId: wa.id, cardUid: 'wolf_fm_2', cardId: 'full_moon', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wm.wolfTransformed, true, 'Full Moon transformed Wolf Bite holder');
  const waView2 = gmW4.getPlayerView(r4, wa.id);
  assert.equal(waView2.passLeftTargetName, wm.name, '2+ transformed wolves pass left to each other in Wolf ring');
  assert.ok(waView2.myKnownWolfAllyIds.includes(wm.id), 'Transforming immediately reveals pack ally');

  // Tough Skin blocks 1 wound; Wolf Venom blocks heal & defenses until Wolfsbane removes it
  wm.wounds = 1; wm.keepDown = [{ uid: 'wolf_ts', cardId: 'tough_skin' }]; wm.keepUp = [];
  r4.roundPasses = [{ senderId: wh.id, cardUid: 'wnd_ts', cardId: 'wound', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  const tsPrompt = r4.pendingPrompts.find((pr) => pr.type === 'choose_defense');
  assert.ok(tsPrompt && tsPrompt.options.some((o) => o.cardId === 'tough_skin'), 'Tough Skin offered to block wound');
  gmW4.submitPromptChoice(r4.code, wm.id, tsPrompt.id, { cardUid: 'wolf_ts' });
  assert.equal(wm.wounds, 1, 'Tough Skin blocked 1 wound');

  r4.roundPasses = [{ senderId: wh.id, cardUid: 'wolf_ven_1', cardId: 'wolf_venom', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wm.keepUp.some((c) => c.cardId === 'wolf_venom'), true, 'Wolf Venom stored in keepUp');
  r4.roundPasses = [{ senderId: wa.id, cardUid: 'wolf_heal_1', cardId: 'heal', targetId: wm.id }];
  gmW4.beginResolutionPipeline(r4);
  assert.equal(wm.wounds, 1, 'Wolf Venom blocked healing');
  wm.keepDown.push({ uid: 'wb_cure_ven', cardId: 'wolfsbane' });
  assert.ok(gmW4.useWolfsbaneRemoveVenom(r4.code, wm.id).ok, 'Wolfsbane removes Wolf Venom from vault');
  assert.equal(wm.keepUp.some((c) => c.cardId === 'wolf_venom'), false);

  // Maul deals 3 wounds; Vampiric Scent reveals role privately to Wolves; Heightened Senses prompts flip
  wh.wounds = 0; wh.roleKnownToWolves = false;
  r4.roundPasses = [
    { senderId: wa.id, cardUid: 'wolf_maul_1', cardId: 'maul', targetId: wh.id },
    { senderId: wa.id, cardUid: 'wolf_scent_1', cardId: 'vampiric_scent', targetId: wv.id },
    { senderId: wa.id, cardUid: 'wolf_hs_1', cardId: 'heightened_senses', targetId: wh.id },
  ];
  gmW4.beginResolutionPipeline(r4);
  const hsPrompt = r4.pendingPrompts.find((pr) => pr.type === 'suspicion_flip');
  assert.ok(hsPrompt, 'Heightened Senses opens flip prompt');
  gmW4.submitPromptChoice(r4.code, wh.id, hsPrompt.id, { flipRole: true });
  assert.equal(wh.wounds, 3, 'Maul dealt 3 wounds to Hunter (survives at 3/4)');
  assert.equal(wv.roleKnownToWolves, true, 'Vampiric Scent revealed target role privately to wolves');

  // Eye for an Eye retaliates when wounded; Loyalty lets ally absorb a wound!
  wh.wounds = 0; wm.wounds = 0;
  wa.wounds = 0; wa.keepDown = [{ uid: 'wolf_loy', cardId: 'loyalty' }];
  r4.roundPasses = [
    { senderId: wv.id, cardUid: 'wolf_e4e', cardId: 'eye_for_an_eye', targetId: wh.id },
    { senderId: wv.id, cardUid: 'wnd_wh', cardId: 'wound', targetId: wh.id },
  ];
  gmW4.beginResolutionPipeline(r4);
  const loyPrompt = r4.pendingPrompts.find((pr) => pr.type === 'choose_loyalty_target');
  const e4ePrompt = r4.pendingPrompts.find((pr) => pr.type === 'choose_eye_for_an_eye_target');
  assert.ok(loyPrompt, 'Loyalty prompt triggered when ally faces incoming wound');
  assert.ok(e4ePrompt, 'Eye for an Eye prompt triggered when wounded');
  gmW4.submitPromptChoice(r4.code, wa.id, loyPrompt.id, { targetId: wh.id });
  gmW4.submitPromptChoice(r4.code, wh.id, e4ePrompt.id, { targetId: wv.id });
  assert.equal(wa.wounds, 1, 'Loyalty transferred 1 wound to ally');
  assert.equal(wv.wounds, 1, 'Eye for an Eye wounded chosen retaliation target');

  // Revolver alone does NOT kill a Werewolf at 3+ wounds; Revolver + Silver Bullet DOES!
  wm.wounds = 3; wm.alive = true; wm.keepDown = []; wm.keepUp = [];
  wh.keepDown = [{ uid: 'sb_wh', cardId: 'silver_bullet' }];
  r4.roundPasses = [{ senderId: wm.id, cardUid: 'rev_wh_1', cardId: 'revolver', targetId: wh.id }];
  gmW4.beginResolutionPipeline(r4);
  const revPrompt1 = r4.pendingPrompts.find((pr) => pr.type === 'choose_revolver_target');
  gmW4.submitPromptChoice(r4.code, wh.id, revPrompt1.id, { targetId: wm.id, useSilverBullet: false });
  assert.equal(wm.alive, true, 'Normal Revolver alone does NOT kill a Werewolf at 3+ wounds');
  assert.equal(wm.wounds, 4);

  r4.roundPasses = [{ senderId: wm.id, cardUid: 'rev_wh_2', cardId: 'revolver', targetId: wh.id }];
  gmW4.beginResolutionPipeline(r4);
  const revPrompt2 = r4.pendingPrompts.find((pr) => pr.type === 'choose_revolver_target');
  gmW4.submitPromptChoice(r4.code, wh.id, revPrompt2.id, { targetId: wm.id, useSilverBullet: true });
  assert.equal(wm.alive, false, 'Revolver + Silver Bullet kills a Werewolf at 3+ wounds!');

  // Same-round Turned + Full Moon creates a HYBRID (solo team, chooses main/wolf/both, killed at 5+ wnd + Stake or Silver Bullet)!
  const gmH = new GameManager(() => {});
  const { room: rh, playerId: hh } = gmH.createRoom({ hostName: 'H_Wolf', crest: '🐺' });
  gmH.joinRoom({ code: rh.code, name: 'H_Vamp', crest: '🦇' });
  gmH.joinRoom({ code: rh.code, name: 'H_Bite', crest: '🕯️' });
  assert.ok(gmH.setExpansion(rh.code, hh, { werewolfEnabled: true }).ok);
  assert.ok(gmH.startGame(rh.code, hh).ok);
  const [hw1, hv1, hb1] = rh.players;
  hw1.role = 'werewolf'; hw1.wolfTransformed = true; hw1.alive = true; hw1.wounds = 0; hw1.keepDown = [];
  hv1.role = 'vampire';  hv1.alive = true; hv1.wounds = 0; hv1.keepDown = [];
  hb1.role = 'human';    hb1.alive = true; hb1.wounds = 0; hb1.biteTokens = 1; hb1.turnedCount = 0; hb1.keepDown = [{ uid: 'wb_hb', cardId: 'wolf_bite' }];
  rh.roundPasses = [
    { senderId: hv1.id, cardUid: 'trn_hb', cardId: 'turned', targetId: hb1.id },
    { senderId: hw1.id, cardUid: 'fm_hb', cardId: 'full_moon', targetId: hb1.id },
  ];
  gmH.beginResolutionPipeline(rh);
  assert.equal(hb1.isHybrid, true, 'Same-round Turned + Full Moon creates a Hybrid!');
  assert.equal(hb1.wolfTransformed, true);
  assert.ok(gmH.setHybridDeckChoice(rh.code, hb1.id, 'wolf').ok);
  assert.equal(hb1.hybridDeckChoice, 'wolf');
  assert.ok(gmH.drawForPlayer(rh, hb1).uid.startsWith('wolf_'), 'Hybrid wolf choice draws from Wolf deck');
  assert.ok(gmH.setHybridDeckChoice(rh.code, hb1.id, 'main').ok);
  assert.ok(!gmH.drawForPlayer(rh, hb1).uid.startsWith('wolf_'), 'Hybrid main choice draws from Main deck');

  // Hybrid survives Stake at 4 wounds, dies to Stake at 5+ wounds!
  hb1.wounds = 4;
  rh.roundPasses = [{ senderId: hv1.id, cardUid: 'stk_hb1', cardId: 'stake', targetId: hb1.id }];
  gmH.beginResolutionPipeline(rh);
  assert.equal(hb1.alive, true, 'Hybrid survives Stake at 4 wounds (takes 5th)');
  assert.equal(hb1.wounds, 5);
  rh.roundPasses = [{ senderId: hv1.id, cardUid: 'stk_hb2', cardId: 'stake', targetId: hb1.id }];
  gmH.beginResolutionPipeline(rh);
  assert.equal(hb1.alive, false, 'Hybrid dies to Stake at 5+ wounds!');

  // Hybrid sole-survivor win condition!
  hb1.alive = true; hb1.wounds = 0; hw1.alive = false; hv1.alive = false;
  rh.phase = 'round_end'; rh.roundPasses = [];
  gmH.beginResolutionPipeline(rh);
  assert.equal(rh.phase, 'game_over');
  assert.equal(rh.finalResults.winner, 'hybrid', 'Solo living Hybrid wins!');

  // Werewolves win when all non-wolves are slain!
  hb1.isHybrid = false; hb1.alive = false; hv1.alive = false; hw1.alive = true;
  rh.phase = 'round_end'; rh.roundPasses = [];
  gmH.beginResolutionPipeline(rh);
  assert.equal(rh.phase, 'game_over');
  assert.equal(rh.finalResults.winner, 'werewolves', 'Werewolves win when all non-wolves die!');

  // Krampus + Werewolf cross-expansion: Silver Bells transforms Alpha & kills Werewolf at 4+ wounds!
  const gmKW = new GameManager(() => {});
  const { room: rkw, playerId: hkw } = gmKW.createRoom({ hostName: 'KrmW', crest: '🎅' });
  gmKW.joinRoom({ code: rkw.code, name: 'WlfK', crest: '🐺' });
  gmKW.joinRoom({ code: rkw.code, name: 'HumK', crest: '🕯️' });
  assert.ok(gmKW.setExpansion(rkw.code, hkw, { krampusEnabled: true, werewolfEnabled: true }).ok);
  assert.ok(gmKW.startGame(rkw.code, hkw).ok);
  const [kk, wk, hk] = rkw.players;
  kk.role = 'krampus'; kk.alive = true; kk.wounds = 0; kk.nonStatus = null;
  wk.role = 'werewolf'; wk.alive = true; wk.wounds = 0; wk.wolfTransformed = false; wk.nonStatus = 'naughty';
  hk.role = 'human'; hk.alive = true; hk.wounds = 0; hk.nonStatus = 'nice';
  rkw.roundPasses = [{ senderId: kk.id, cardUid: 'krm_sb_1', cardId: 'silver_bells', targetId: wk.id }];
  gmKW.beginResolutionPipeline(rkw);
  assert.equal(wk.wolfTransformed, true, 'Krampus Silver Bells transformed Alpha Werewolf');
  assert.equal(wk.wounds, 1);
  wk.wounds = 4;
  rkw.roundPasses = [{ senderId: kk.id, cardUid: 'krm_sb_2', cardId: 'silver_bells', targetId: wk.id }];
  gmKW.beginResolutionPipeline(rkw);
  assert.equal(wk.alive, false, 'Krampus Silver Bells killed Werewolf at 4+ wounds!');

  // Revenant rising (1st death) force-discards ALL cards in front of them & in hand,
  // routing each card back to its own deck's discard pile!
  const gmRR = new GameManager(() => {});
  const { room: rrr, playerId: hrr } = gmRR.createRoom({ hostName: 'RevR', crest: '🪦' });
  for (let i = 0; i < 3; i++) gmRR.addBot(rrr.code, hrr);
  assert.ok(gmRR.setExpansion(rrr.code, hrr, { revenantEnabled: true, ghostEnabled: true, necromancerEnabled: true, werewolfEnabled: true }).ok);
  assert.ok(gmRR.startGame(rrr.code, hrr).ok);
  const [rvP, atkP] = rrr.players;
  rvP.role = 'revenant'; rvP.revenantRisen = false; rvP.alive = true; rvP.wounds = 2;
  rvP.keepUp = [
    { uid: 'ghost_br_r', cardId: 'blood_ritual' },
    { uid: 'zmb_inf_r', cardId: 'infect' },
    { uid: 'curse_r', cardId: 'curse' },
    { uid: 'krm_sn_r', cardId: 'spoiled_nog' },
    { uid: 'wolf_ven_r', cardId: 'wolf_venom' },
  ];
  rvP.keepDown = [
    { uid: 'bible_drop', cardId: 'bible' },
    { uid: 'turned_drop', cardId: 'turned' },
    { uid: 'wb_drop', cardId: 'wolf_bite' },
    { uid: 'wolf_ts_drop', cardId: 'tough_skin' },
    { uid: 'ghost_kd_drop', cardId: 'dodge' },
    { uid: 'zmb_kd_drop', cardId: 'dodge' },
    { uid: 'krm_fc_drop', cardId: 'fruit_cake' },
  ];
  rrr.roundPasses = [{ senderId: atkP.id, cardUid: 'wnd_rev_rise', cardId: 'wound', targetId: rvP.id }];
  gmRR.beginResolutionPipeline(rrr);
  const biblePrompt = rrr.pendingPrompts.find((pr) => pr.type === 'choose_defense');
  if (biblePrompt) gmRR.submitPromptChoice(rrr.code, rvP.id, biblePrompt.id, { skip: true });
  assert.equal(rvP.revenantRisen, true, 'Revenant rose on 3rd wound');
  assert.equal(rvP.keepUp.length, 0, 'All keepUp cards discarded when Revenant rises');
  assert.equal(rvP.keepDown.length, 0, 'All keepDown cards discarded when Revenant rises');
  assert.equal(rvP.hand.length, 0, 'All hand cards discarded when Revenant rises');
  assert.equal(rvP.chosenCards.length, 0, 'All chosenCards discarded when Revenant rises');
  assert.ok(rrr.discard.some((c) => c.uid === 'bible_drop'), 'Main-deck keepDown card returned to main discard');
  assert.ok(rrr.ghostDiscard.some((c) => c.uid === 'ghost_br_r'), 'Ghost card returned to ghostDiscard');
  assert.ok(rrr.ghostDiscard.some((c) => c.uid === 'ghost_kd_drop'), 'Ghost keepDown returned to ghostDiscard');
  assert.ok(rrr.zombieDiscard.some((c) => c.uid === 'zmb_inf_r'), 'Zombie card returned to zombieDiscard');
  assert.ok(rrr.zombieDiscard.some((c) => c.uid === 'zmb_kd_drop'), 'Zombie keepDown returned to zombieDiscard');
  assert.ok(rrr.krampusDiscard.some((c) => c.uid === 'krm_sn_r'), 'Krampus card returned to krampusDiscard');
  assert.ok(rrr.krampusDiscard.some((c) => c.uid === 'krm_fc_drop'), 'Krampus keepDown returned to krampusDiscard');
  assert.ok(rrr.werewolfDiscard.some((c) => c.uid === 'wolf_ven_r'), 'Werewolf card returned to werewolfDiscard');
  assert.ok(rrr.werewolfDiscard.some((c) => c.uid === 'wolf_ts_drop'), 'Werewolf keepDown returned to werewolfDiscard');
}

console.log('✓ All Official Bite Rulebook tests passed!');
