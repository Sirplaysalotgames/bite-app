import { ALL_CARD_DEFS, getTeamNow, isVampireNow } from './cards.js';
import { mustPlayAttackFromHand } from './resolution.js';

export const BOT_NAMES = [
  'Lady Carmilla',
  'Lord Ashford',
  'Baroness Vane',
  'Dr. Hawthorne',
  'Count Orlok',
  'Miss Seward',
  'Sir Malcolm',
  'Mina Harker',
  'Lord Ruthven',
  'Lady Lenore',
  'Victor Moreau',
  'Baron Kramp',
  'Lord Lupin',
  'Lady Selene',
];

export const BOT_CRESTS = ['🦇', '🍷', '🌹', '🕯️', '🗝️', '🗡️', '🌙', '⚰️', '👑', '🩸', '💀', '❄️', '🐺', '🌕'];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Picks 1 card during Selection Phase (pick 1 of 3, then pick 1 of 2 passed from right).
 */
export function chooseBotDraftPick(bot) {
  const pool = [...bot.hand];
  if (!pool.length) return null;

  // Enforce Mind Control if choosing first card or only attack available
  if (mustPlayAttackFromHand(bot)) {
    const attacks = pool.filter((c) => c.cardId === 'wound' || c.cardId === 'bite');
    const chosenAlreadyHasAttack = bot.chosenCards.some(
      (c) => c.cardId === 'wound' || c.cardId === 'bite'
    );
    if (attacks.length > 0 && !chosenAlreadyHasAttack) {
      return pickRandom(attacks).uid;
    }
  }

  const team = getTeamNow(bot);
  if (team === 'vampires') {
    const pref = pool.find((c) => c.cardId === 'bite' || c.cardId === 'turned' || c.cardId === 'mist_form');
    if (pref && Math.random() < 0.72) return pref.uid;
  } else if (team === 'town' && bot.wounds >= 2) {
    const pref = pool.find((c) => c.cardId === 'heal' || c.cardId === 'dodge' || c.cardId === 'padding');
    if (pref) return pref.uid;
  }

  return pickRandom(pool).uid;
}

/**
 * Returns the Set of living teammate player IDs this bot legitimately knows about
 * (never peeks at hidden roles of other players).
 */
export function getBotKnownAllyIds(bot, room) {
  const ids = new Set();
  const myTeam = getTeamNow(bot);
  for (const p of room.players) {
    if (!p.alive || p.id === bot.id) continue;
    if (myTeam === 'vampires' && bot.knowsTeammates) {
      if (Array.isArray(bot.knownAllyIds) && bot.knownAllyIds.length > 0) {
        if (bot.knownAllyIds.includes(p.id)) ids.add(p.id);
      } else if (getTeamNow(p) === 'vampires') {
        ids.add(p.id);
      }
    } else if (bot.isZombie) {
      if (p.isZombie) ids.add(p.id);
      if (bot.knownNecromancerId && p.id === bot.knownNecromancerId) ids.add(p.id);
      if (p.roleRevealed && p.role === 'necromancer') ids.add(p.id);
    } else if (bot.role === 'necromancer') {
      if (p.isZombie) ids.add(p.id);
    } else if (bot.role === 'krampus') {
      if (p.nonStatus === 'nice' && (p.nonRevealed || p.nonKnownToKrampus)) {
        ids.add(p.id);
      }
    } else if (myTeam === 'werewolves' && Array.isArray(bot.knownWolfAllyIds)) {
      if (bot.knownWolfAllyIds.includes(p.id)) ids.add(p.id);
    }
  }
  return ids;
}

/**
 * Assigns targets to the bot's 1–2 chosen cards for Play Phase.
 * Rulebook: "You may only play 1 card on any player, including yourself."
 * Bots never prioritize harming their known teammates (e.g., Zombies never kill the Necromancer).
 */
export function chooseBotPlayAssignments(bot, room) {
  const living = room.players.filter((p) => p.alive);
  const chosen = [...bot.chosenCards];
  if (!chosen.length || !living.length) return [];

  const allyIds = getBotKnownAllyIds(bot, room);
  const usedTargetIds = new Set();
  const assignments = [];

  for (const card of chosen) {
    const def = ALL_CARD_DEFS[card.cardId] || { allowSelf: true };
    let available = living.filter(
      (p) => !usedTargetIds.has(p.id) && (def.allowSelf || p.id !== bot.id)
    );
    // Prevent soft-lock when few living players remain (e.g., 2 players left and card #2 has allowSelf: false)
    if (available.length === 0) {
      available = living.filter((p) => !usedTargetIds.has(p.id));
    }
    if (available.length === 0) break;

    const enemies = available.filter((p) => p.id !== bot.id && !allyIds.has(p.id));
    const availableAllies = available.filter((p) => allyIds.has(p.id));
    const isHelpful =
      card.cardId === 'heal' ||
      card.cardId === 'regenerate' ||
      card.cardId === 'nog' ||
      card.cardId === 'coco' ||
      card.cardId === 'fruit_cake' ||
      card.cardId === 'dodge' ||
      card.cardId === 'garlic' ||
      card.cardId === 'bible' ||
      card.cardId === 'cross' ||
      card.cardId === 'padding' ||
      card.cardId === 'mist_form' ||
      card.cardId === 'tough_skin' ||
      card.cardId === 'loyalty' ||
      card.cardId === 'wolfsbane' ||
      card.cardId === 'vervain' ||
      card.cardId === 'daylight' ||
      card.cardId === 'feed' ||
      card.cardId === 'bait' ||
      card.cardId === 'mob' ||
      card.cardId === 'peace' ||
      card.cardId === 'protect';

    let target;
    if (isHelpful && available.some((p) => p.id === bot.id)) {
      target = bot;
    } else if (isHelpful && availableAllies.length > 0) {
      target = pickRandom(availableAllies);
    } else if (enemies.length > 0) {
      const bittenEnemy =
        card.cardId === 'turned' ? enemies.find((p) => p.biteTokens > 0) : null;
      const nonZombieEnemy =
        card.cardId === 'sigil' || card.cardId === 'infect'
          ? enemies.find((p) => !p.isZombie)
          : null;
      target = bittenEnemy || nonZombieEnemy || pickRandom(enemies);
    } else if (!isHelpful && def.allowSelf && available.some((p) => p.id === bot.id)) {
      // Last resort before harming a known teammate (e.g., Necromancer): take it on self if allowed
      target = bot;
    } else {
      target = pickRandom(available);
    }

    usedTargetIds.add(target.id);
    assignments.push({ cardUid: card.uid, targetId: target.id });
  }

  return assignments;
}

export function chooseBotPromptAnswer(prompt, player, room) {
  const living = room.players.filter((p) => p.alive);
  const others = living.filter((p) => p.id !== player.id);
  const allyIds = getBotKnownAllyIds(player, room);
  const enemyOthers = others.filter((p) => !allyIds.has(p.id));

  if (prompt.type === 'choose_eclipse') {
    // Revenant blocks Daylight when holding Eclipse (especially if Remains holder played it!)
    return prompt.options?.[0] ? { cardUid: prompt.options[0].uid } : { skip: true };
  }

  if (prompt.type === 'choose_blood_lust_target') {
    const pool = enemyOthers.length ? enemyOthers : others;
    return pool[0] ? { targetId: pickRandom(pool).id } : { skip: true };
  }

  if (prompt.type === 'choose_rage_targets') {
    const firstPool = enemyOthers.length ? enemyOthers : others;
    const first = (firstPool.length ? pickRandom(firstPool) : player);
    const secondEnemies = enemyOthers.filter((p) => p.id !== first.id);
    const secondFallback = living.filter((p) => p.id !== first.id && !allyIds.has(p.id));
    const secondAny = living.filter((p) => p.id !== first.id);
    const secondPool = secondEnemies.length
      ? secondEnemies
      : secondFallback.length
        ? secondFallback
        : secondAny;
    const second = (secondPool.length ? pickRandom(secondPool) : first);
    return { targetIds: [first.id, second.id] };
  }

  if (prompt.type === 'choose_horror_target') {
    const pool = enemyOthers.length ? enemyOthers : others;
    const target = (pool.length ? pickRandom(pool) : player);
    return { targetId: target.id };
  }

  if (prompt.type === 'choose_hallucination_targets') {
    if (living.length >= 2) {
      return { targetIds: [living[0].id, living[1].id] };
    }
    return { skip: true };
  }

  if (prompt.type === 'choose_seeing_things_target') {
    const pool = enemyOthers.length ? enemyOthers : others;
    return pool[0] ? { targetId: pickRandom(pool).id } : { skip: true };
  }

  if (prompt.type === 'choose_fright_discard') {
    const first = prompt.options?.[0];
    return first ? { cardUid: first.uid } : { skip: true };
  }

  if (prompt.type === 'choose_protect_target') {
    const opts = prompt.options || [];
    const allyOpt = opts.find((o) => allyIds.has(o.uid));
    return allyOpt ? { targetId: allyOpt.uid } : opts[0] ? { targetId: opts[0].uid } : { skip: true };
  }

  if (prompt.type === 'choose_christmas_spirit') {
    return { choiceMode: player.wounds >= 1 ? 'reveal_non' : 'take_wounds' };
  }
  if (prompt.type === 'choose_gift_action') {
    if (player.wounds > 0) return { choiceMode: 'heal' };
    const pool = enemyOthers.length ? enemyOthers : others;
    return pool[0] ? { choiceMode: 'wound', targetId: pickRandom(pool).id } : { choiceMode: 'heal' };
  }
  if (prompt.type === 'choose_pud_action') {
    if (player.wounds > 0 && others.length > 0) {
      const pool = enemyOthers.length ? enemyOthers : others;
      return { choiceMode: 'give_wound', targetId: pickRandom(pool).id };
    }
    return { choiceMode: 'reveal_role' };
  }
  if (prompt.type === 'choose_mistletoe_target' || prompt.type === 'choose_ruten_target' || prompt.type === 'choose_snowball_target' || prompt.type === 'choose_cracker_target') {
    const opts = prompt.options || [];
    const pick = opts.find((o) => !allyIds.has(o.uid)) || opts[0];
    return pick ? { targetId: pick.uid } : { skip: true };
  }
  if (prompt.type === 'choose_eye_for_an_eye_target') {
    const pool = enemyOthers.length ? enemyOthers : others;
    return pool[0] ? { targetId: pickRandom(pool).id } : { skip: true };
  }
  if (prompt.type === 'choose_wolfsbane_block') {
    return prompt.options?.[0] ? { cardUid: prompt.options[0].uid } : { skip: true };
  }
  if (prompt.type === 'choose_loyalty_target') {
    const opts = prompt.options || [];
    const allyOpt = opts.find((o) => allyIds.has(o.uid));
    return allyOpt ? { targetId: allyOpt.uid } : { skip: true };
  }

  if (prompt.type === 'choose_feed_save') {
    const chosen = (enemyOthers.length ? pickRandom(enemyOthers) : others[0]) || null;
    return chosen ? { targetId: chosen.id } : { skip: true };
  }

  if (prompt.type === 'choose_revolver_target' || prompt.type === 'choose_crossbow_target') {
    const chosen = (enemyOthers.length ? pickRandom(enemyOthers) : others[0]) || player;
    return { targetId: chosen.id };
  }

  if (prompt.type === 'choose_mob_discard') {
    const opts = prompt.options || [];
    if (opts.length <= 1) return opts[0] ? { cardUid: opts[0].uid } : { skip: true };
    const mustAttack = mustPlayAttackFromHand({ ...player, hand: player.chosenCards });
    const team = getTeamNow(player);
    // Score each card to KEEP; discard the lowest-scored one
    const keepScore = (opt) => {
      if (mustAttack && (opt.cardId === 'wound' || opt.cardId === 'bite')) return 100;
      if (team === 'vampires' && (opt.cardId === 'bite' || opt.cardId === 'turned' || opt.cardId === 'mist_form')) return 80;
      if (team === 'town' && player.wounds >= 2 && (opt.cardId === 'heal' || opt.cardId === 'dodge' || opt.cardId === 'padding')) return 80;
      if (opt.cardId === 'heal' || opt.cardId === 'dodge' || opt.cardId === 'stake' || opt.cardId === 'cure') return 55;
      return 30 + Math.random() * 10;
    };
    const sorted = [...opts].sort((a, b) => keepScore(a) - keepScore(b));
    return { cardUid: sorted[0].uid };
  }

  if (prompt.type === 'discard_keep_down') {
    const first = prompt.options?.[0];
    return first ? { cardUid: first.uid } : { skip: true };
  }

  if (prompt.type === 'suspicion_flip') {
    return prompt.options?.length ? { cardUid: prompt.options[0].uid } : { flipRole: true };
  }

  if (prompt.type === 'choose_heal_type') {
    // Prioritize Wound if close to lethal; otherwise non-Vampires clear Bite to avoid Turned!
    if (player.wounds >= 2 || isVampireNow(player)) {
      return { healTarget: 'wound' };
    }
    return { healTarget: 'bite' };
  }

  if (prompt.type === 'choose_defense') {
    const first = prompt.options?.[0];
    if (
      first &&
      (player.wounds >= 1 ||
        prompt.incoming?.bites > 0 ||
        prompt.incoming?.lethalStakes > 0 ||
        prompt.incoming?.stakesAsWound > 0)
    ) {
      return { cardUid: first.uid };
    }
    return { skip: true };
  }

  return { skip: true };
}
