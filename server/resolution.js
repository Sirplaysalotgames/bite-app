import {
  ALL_CARD_DEFS,
  REVENANT_FINAL_WOUNDS,
  getMortalLethalThreshold,
  getStakeLethalThreshold,
  getTeamNow,
  isMortalNow,
  isRisenRevenant,
  isTurnedHunter,
  isVampireNow,
} from './cards.js';

export function removeKeepDownByUid(player, uid) {
  const idx = player.keepDown.findIndex((c) => c.uid === uid && c.cardId !== 'turned');
  if (idx < 0) return null;
  const [removed] = player.keepDown.splice(idx, 1);
  return removed;
}

export function removeKeepDownByType(player, cardId) {
  // Prefer removing an already-revealed copy first if the player holds duplicates
  let idx = player.keepDown.findIndex((c) => c.cardId === cardId && c.revealed);
  if (idx < 0) idx = player.keepDown.findIndex((c) => c.cardId === cardId);
  if (idx < 0) return null;
  const [removed] = player.keepDown.splice(idx, 1);
  return removed;
}

export function getDiscardableKeepDown(player) {
  return player.keepDown.filter((c) => c.cardId !== 'turned');
}

/**
 * Applies regular Wound damage (Wound / Revolver).
 * - Human (not turned): dies at 3 wounds
 * - Hunter (not turned): dies at 4 wounds
 * - Original Vampire (uncured): cannot die from regular Wounds
 * - Cured Original Vampire: dies at 3 wounds (or +1 more wound if already >=3 when cured)
 * - Turned Human / Turned Hunter: cannot die from regular Wounds alone (needs Stake!)
 */
export function applyWoundDamage(player, amount = 1) {
  // Risen Revenant can ONLY be wounded via Daylight played by the Remains holder!
  if (isRisenRevenant(player)) return false;
  let died = false;
  for (let i = 0; i < amount; i++) {
    player.wounds += 1;
    if (player.role === 'vampire') {
      if (player.curedOriginal) {
        if (player.curedNeedsExtraWound) {
          died = true;
          player.curedNeedsExtraWound = false;
        } else if (player.wounds >= 3) {
          died = true;
        }
      }
    } else if (isMortalNow(player)) {
      if (player.wounds >= getMortalLethalThreshold(player)) {
        died = true;
      }
    }
  }
  return died;
}

/**
 * Determines whether an incoming Stake counts as a lethal STAKE on this player
 * given their wounds AFTER regular wounds this round.
 * Per rulebook: "A stake received on the same turn as the third wound counts as a STAKE."
 */
export function stakeCountsAsLethalStake(player, woundsAfterRegularWounds) {
  if (!isVampireNow(player)) return false;
  if (player.role === 'vampire' && player.curedOriginal) return false;
  return woundsAfterRegularWounds >= getStakeLethalThreshold(player);
}

/**
 * Applies a Stake attack (resolves AFTER regular Wounds).
 */
export function applyStakeDamage(player) {
  // Risen Revenant can ONLY be wounded via Daylight played by the Remains holder!
  if (isRisenRevenant(player)) return { died: false, stakedVampire: false };
  const woundsBefore = player.wounds;
  if (stakeCountsAsLethalStake(player, woundsBefore)) {
    player.wounds += 1;
    return { died: true, stakedVampire: true };
  }
  player.wounds += 1;
  if (isMortalNow(player)) {
    if (player.curedNeedsExtraWound) {
      player.curedNeedsExtraWound = false;
      return { died: true, stakedVampire: false };
    }
    if (player.wounds >= getMortalLethalThreshold(player)) {
      return { died: true, stakedVampire: false };
    }
  }
  return { died: false, stakedVampire: false };
}

/**
 * Pure check: would applying netWounds then netStakes kill this player right now?
 */
export function wouldBeSlain(player, netWounds = 0, netStakes = 0) {
  if (!player.alive) return false;
  if (isRisenRevenant(player)) return false;
  const clone = {
    role: player.role,
    isZombie: player.isZombie,
    revenantRisen: player.revenantRisen,
    revenantFinalDead: player.revenantFinalDead,
    turnedCount: player.turnedCount,
    curedOriginal: player.curedOriginal,
    curedNeedsExtraWound: player.curedNeedsExtraWound,
    wounds: player.wounds,
  };
  let died = false;
  if (netWounds > 0) {
    if (applyWoundDamage(clone, netWounds)) died = true;
  }
  for (let s = 0; s < netStakes; s++) {
    if (applyStakeDamage(clone).died) died = true;
  }
  return died;
}

/**
 * Returns eligible Keep-Down defense cards for the current attack bucket.
 * Per rulebook:
 * - "When a Stake counts as a Wound it can be prevented like a wound or a Stake."
 * - "When a Stake counts as a STAKE it can only be prevented like a STAKE (Mist Form)."
 */
export function getEligibleDefenseCards(
  player,
  { wounds, bites, stakesAsWound, lethalStakes },
  { daylightActive, underTerror }
) {
  if (
    underTerror ||
    player.knockedOut ||
    player.keepUp?.some((c) => c.cardId === 'haunted' || c.cardId === 'wolf_venom')
  ) {
    return [];
  }
  const totalWoundLike = wounds + stakesAsWound;
  const totalStakeLike = stakesAsWound + lethalStakes;
  const options = [];
  for (const c of player.keepDown) {
    if (c.cardId === 'bible' && (totalWoundLike > 0 || bites > 0)) options.push(c);
    else if ((c.cardId === 'padding' || c.cardId === 'tough_skin') && totalWoundLike > 0) options.push(c);
    else if (c.cardId === 'cross' && bites > 0) options.push(c);
    else if (c.cardId === 'mist_form' && totalStakeLike > 0 && !daylightActive) options.push(c);
  }
  return options;
}

/**
 * Feed transfers 1 wound non-lethally (target may exceed 3/4 wounds).
 */
export function applyRevenantDaylightWound(player) {
  if (!isRisenRevenant(player)) return false;
  player.wounds += 1;
  return player.wounds >= REVENANT_FINAL_WOUNDS;
}

/**
 * Official Rulebook Win Conditions (including Turned Hunter solo team!):
 * - Turned Hunter wins ONLY if they are the sole survivor (all Humans & Vampires dead).
 * - Vampires win if all living players are Vampires (no Turned Hunter) AND all Hunters are dead.
 * - Humans & Hunters win if NO Vampires (Original, Turned Human, or Turned Hunter) remain alive.
 */
export function applyFeedTransfer(fromPlayer, toPlayer) {
  if (fromPlayer.wounds <= 0) return false;
  fromPlayer.wounds -= 1;
  toPlayer.wounds += 1;
  return true;
}

export function checkWinCondition(players, { revenantWon = false } = {}) {
  if (revenantWon) {
    return {
      winner: 'revenant',
      title: 'The Revenant Wins!',
      subtitle: 'The bearer of the Remains has fallen — vengeance is complete!',
    };
  }
  const living = players.filter((p) => p.alive);
  // Pre-rise Revenant behaves like a Human (still alive for Town/Vampire/Necromancer checks).
  // Once killed the 1st time (revenantRisen), Revenant is considered Dead for all other teams' objectives!
  const nonRevLiving = living.filter((p) => !(p.role === 'revenant' && p.revenantRisen));
  const livingTurnedHunters = nonRevLiving.filter((p) => isTurnedHunter(p));
  const livingVampires = nonRevLiving.filter((p) => getTeamNow(p) === 'vampires');
  const livingWolves = nonRevLiving.filter((p) => getTeamNow(p) === 'werewolves');
  const livingHybrids = nonRevLiving.filter((p) => getTeamNow(p) === 'hybrid');
  const livingNecroTeam = nonRevLiving.filter((p) => getTeamNow(p) === 'necromancer');
  const livingTown = nonRevLiving.filter(
    (p) => getTeamNow(p) === 'town' || (p.role === 'revenant' && !p.revenantRisen)
  );
  const livingHunters = nonRevLiving.filter(
    (p) => p.role === 'hunter' && !isTurnedHunter(p) && !p.isZombie && !p.wolfTransformed && !p.isHybrid
  );
  const livingOrigVamps = nonRevLiving.filter((p) => p.role === 'vampire' && !p.isZombie && !p.isHybrid);

  // Everyone dead
  if (living.length === 0) {
    return {
      winner: 'draw',
      title: 'Blood Draw',
      subtitle: 'No soul survived the night.',
    };
  }

  // Krampus Expansion rule: While Krampus is alive, ALL other objectives are VOID (except Revenant)!
  // Krampus and all Nice players win when all Naughty players are dead.
  const krampusAlive = living.some((p) => p.role === 'krampus' && !p.isZombie);
  if (krampusAlive) {
    const livingNaughty = nonRevLiving.filter(
      (p) => p.role !== 'krampus' && p.nonStatus === 'naughty'
    );
    if (livingNaughty.length === 0 && nonRevLiving.some((p) => p.nonStatus === 'naughty' || p.nonStatus === 'nice')) {
      return {
        winner: 'krampus',
        title: 'Krampus & Nice Win!',
        subtitle: 'Every Naughty player has fallen — holiday judgment is complete!',
      };
    }
    return null;
  }

  // Hybrid sole-survivor win: a single Hybrid outlives every other player (even other Hybrids!)
  if (livingHybrids.length === 1 && nonRevLiving.length === 1 && livingNecroTeam.length === 0) {
    return {
      winner: 'hybrid',
      title: 'Hybrid Wins!',
      subtitle: 'All mortals, Vampires, and Werewolves fell before the apex predator!',
    };
  }

  // Werewolves win: only Werewolves remain alive (no Town, Vamps, Turned Hunters, Necro team, or Hybrids)
  if (
    livingWolves.length > 0 &&
    livingVampires.length === 0 &&
    livingTurnedHunters.length === 0 &&
    livingTown.length === 0 &&
    livingNecroTeam.length === 0 &&
    livingHybrids.length === 0 &&
    livingWolves.length === nonRevLiving.length
  ) {
    return {
      winner: 'werewolves',
      title: 'Werewolves Win!',
      subtitle: 'The pack rules the moonlit night!',
    };
  }

  // Necromancer & Zombies win: only Necromancer team remains alive (no Town, Vamps, Wolves, Hybrids, or Turned Hunters)
  if (
    livingNecroTeam.length > 0 &&
    livingVampires.length === 0 &&
    livingWolves.length === 0 &&
    livingHybrids.length === 0 &&
    livingTurnedHunters.length === 0 &&
    livingTown.length === 0 &&
    livingNecroTeam.length === nonRevLiving.length
  ) {
    return {
      winner: 'necromancer',
      title: 'Necromancer & Zombies Win!',
      subtitle: 'Every mortal and monster has fallen or risen to serve the dead!',
    };
  }

  // Turned Hunter sole-survivor win
  if (
    livingTurnedHunters.length > 0 &&
    livingVampires.length === 0 &&
    livingWolves.length === 0 &&
    livingHybrids.length === 0 &&
    livingTown.length === 0 &&
    livingNecroTeam.length === 0 &&
    livingTurnedHunters.length === nonRevLiving.length
  ) {
    return {
      winner: 'turned_hunter',
      title: 'Turned Hunter Wins!',
      subtitle: 'All Humans, Vampires, and rival monsters have fallen. The lone predator survives!',
    };
  }

  // Town wins: zero Vampires, Werewolves, Hybrids, Turned Hunters, AND zero Necromancer/Zombies remain alive
  if (
    livingVampires.length === 0 &&
    livingWolves.length === 0 &&
    livingHybrids.length === 0 &&
    livingTurnedHunters.length === 0 &&
    livingOrigVamps.length === 0 &&
    livingNecroTeam.length === 0
  ) {
    return {
      winner: 'town',
      title: 'Humans & Hunters Win!',
      subtitle: 'All Vampires, Werewolves, and dark forces have been vanquished!',
    };
  }

  // Vampires win: all living non-Revenant players are Vampires AND all Hunters, Wolves, Hybrids, & Necromancer dead
  if (
    livingTown.length === 0 &&
    livingTurnedHunters.length === 0 &&
    livingHunters.length === 0 &&
    livingWolves.length === 0 &&
    livingHybrids.length === 0 &&
    livingNecroTeam.length === 0
  ) {
    return {
      winner: 'vampires',
      title: 'Vampires Win!',
      subtitle: 'The Hunters and rivals have fallen — every surviving player serves the coven!',
    };
  }

  return null;
}

/**
 * Automated Vampire Check narrative text run whenever a player dies.
 */
export function runVampireCheckSummary(players) {
  const living = players.filter((p) => p.alive);
  const livingVampTeam = living.filter((p) => getTeamNow(p) === 'vampires');
  const livingTurnedHunters = living.filter((p) => isTurnedHunter(p));
  const allLivingVamps = living.length > 0 && livingVampTeam.length === living.length;
  const noLivingVamps = livingVampTeam.length === 0 && livingTurnedHunters.length === 0;
  const outcome = checkWinCondition(players);

  if (outcome) {
    return `Vampire Check: ${outcome.title}`;
  }
  if (allLivingVamps) {
    return 'Vampire Check: All living players are Vampires, but a threat still stands — game continues.';
  }
  if (noLivingVamps) {
    return 'Vampire Check: All Vampires appear gone, yet the night is not over.';
  }
  return 'Vampire Check complete — both mortals and creatures of the night remain. The game continues!';
}

export function mustPlayAttackFromHand(player) {
  if (!player.keepUp.some((c) => c.cardId === 'mind_control')) return false;
  return player.hand.some((c) => c.cardId === 'wound' || c.cardId === 'bite');
}

export function describeCardShort(cardId) {
  return ALL_CARD_DEFS[cardId]?.name || cardId;
}
