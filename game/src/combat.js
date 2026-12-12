// combat.js — the rules of a fight in Ember Spire Deckbuilder.
// One job: turn structure, playing cards, enemy actions and rewards.
// Statuses: weak = attacks deal 25% less; vuln = takes 50% more damage;
// burn = takes its stacks as damage at the start of its turn; strength adds
// to every attack; thorns reflects damage to attackers; block absorbs damage
// and clears at the start of its owner's turn.

import { shuffle, sampleN, clamp } from './random.js';
import { resolveCard, cardCost, rewardPool, rarityOf } from './cards.js';
import { makeEnemy, chooseIntent } from './enemies.js';
import { newCombat, aliveEnemies } from './state.js';
import { grantRelic, goldMultiplier, RELIC_IDS } from './relics.js';
import { PLAYER, RUN } from './config.js';

export function startCombat(run, enemyIds, kind) {
  const combat = newCombat();
  combat.kind = kind;
  combat.enemies = enemyIds.map((id) => makeEnemy(id, run.rng));
  combat.drawPile = run.deck.map((c) => ({ ...c }));
  shuffle(run.rng, combat.drawPile);
  if (kind === 'boss') run.stats.bosses++;
  else if (kind === 'elite') run.stats.elites++;
  run.stats.fights++;
  if (run.relics.includes('thornCharm')) combat.thorns = 3;
  combat.maxEnergy = PLAYER.baseEnergy;
  combat.energy = combat.maxEnergy;
  beginTurn(run, combat, true);
  return combat;
}

function log(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 5) combat.log.shift();
}

export function beginTurn(run, combat, first = false) {
  combat.turn++;
  combat.block = 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 && run.relics.includes('emberCore') ? 1 : 0);
  if (combat.sturdy > 0) combat.block += combat.sturdy;
  if (combat.emberHeart) {
    combat.energy += 1;
    if (combat.emberHeartDraw > 0) drawCards(run, combat, combat.emberHeartDraw);
  }
  // Weak and vulnerable wear off by one at the start of the player's turn.
  if (!first) {
    if (combat.statuses.weak > 0) combat.statuses.weak--;
    if (combat.statuses.vuln > 0) combat.statuses.vuln--;
  }
  drawCards(run, combat, PLAYER.drawPerTurn);
  for (const enemy of aliveEnemies(combat)) {
    chooseIntent(run.rng, enemy);
  }
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= PLAYER.handLimit) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = combat.discardPile;
      combat.discardPile = [];
      shuffle(run.rng, combat.drawPile);
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function damageDealt(amount, attacker) {
  let dmg = amount + (attacker.strength ?? 0);
  if ((attacker.statuses?.weak ?? 0) > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function damageTaken(combat, target, raw) {
  let dmg = raw;
  if ((target.statuses?.vuln ?? 0) > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function hurtEnemy(run, combat, enemy, raw, pierce) {
  const dmg = damageTaken(combat, enemy, raw);
  let rest = dmg;
  if (!pierce && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, rest);
    enemy.block -= absorbed;
    rest -= absorbed;
  }
  enemy.hp -= rest;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    log(combat, `${enemy.name} 被击败了！`);
  }
  return rest;
}

function hurtPlayer(run, combat, raw) {
  const dmg = damageTaken(combat, { statuses: combat.statuses }, raw);
  let rest = dmg;
  if (combat.block > 0) {
    const absorbed = Math.min(combat.block, rest);
    combat.block -= absorbed;
    rest -= absorbed;
  }
  run.hp -= rest;
  if (run.hp < 0) run.hp = 0;
  return rest;
}

// Play the card at hand index `i` against enemy index `t` (-1 = no target).
export function playCard(run, combat, i, t = -1) {
  const card = combat.hand[i];
  if (!card || combat.over) return false;
  const resolved = resolveCard(card);
  const target = t >= 0 ? combat.enemies[t] : aliveEnemies(combat)[0] ?? null;
  const cost = cardCost(card, target);
  if (combat.energy < cost) return false;
  const eff = resolved.effect;
  if (eff.hpCost && run.hp <= eff.hpCost) return false;
  if (eff.dmg && !eff.all && (!target || target.hp <= 0)) return false;
  if (eff.apply && !eff.all && !target) return false;

  combat.energy -= cost;
  if (eff.hpCost) run.hp -= eff.hpCost;
  combat.hand.splice(i, 1);
  combat.selected = -1;
  run.stats.cardsPlayed++;

  const player = { strength: combat.strength, statuses: combat.statuses };
  const targets = eff.all ? aliveEnemies(combat) : target ? [target] : [];
  if (eff.dmg) {
    const hits = eff.hits ?? 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        const raw = damageDealt(eff.dmg, player);
        hurtEnemy(run, combat, enemy, raw, eff.pierce);
        if (combat.thorns > 0) { /* thorns only reflects enemy attacks */ }
      }
    }
  }
  if (eff.apply) {
    for (const enemy of targets) {
      for (const [status, value] of Object.entries(eff.apply)) {
        enemy.statuses[status] = (enemy.statuses[status] ?? 0) + value;
      }
    }
  }
  if (eff.block) combat.block += eff.block;
  if (eff.heal) run.hp = Math.min(run.maxHp, run.hp + eff.heal);
  if (eff.draw) drawCards(run, combat, eff.draw);
  if (eff.energy) combat.energy += eff.energy;
  if (eff.self) {
    if (eff.self.strength) combat.strength += eff.self.strength;
    if (eff.self.thorns) combat.thorns += eff.self.thorns;
    if (eff.self.sturdy) combat.sturdy += eff.self.sturdy;
  }
  if (eff.power === 'emberHeart') {
    combat.emberHeart = true;
    if (eff.draw) combat.emberHeartDraw = eff.draw;
  }

  if (eff.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  checkEnd(run, combat);
  return true;
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Unplayed cards go to the discard pile.
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selected = -1;

  // Each living enemy: burn ticks, then it acts on its intent.
  for (const enemy of aliveEnemies(combat)) {
    if (enemy.statuses.burn > 0) {
      enemy.hp -= enemy.statuses.burn;
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        log(combat, `${enemy.name} 被灼烧击败了！`);
        continue;
      }
    }
    enemyAct(run, combat, enemy);
    if (run.hp <= 0) break;
  }
  for (const enemy of combat.enemies) enemy.block = 0;
  checkEnd(run, combat);
  if (!combat.over) beginTurn(run, combat);
}

function enemyAct(run, combat, enemy) {
  const intent = enemy.intent;
  if (!intent) return;
  const attacker = { strength: enemy.strength, statuses: enemy.statuses };
  switch (intent.kind) {
    case 'attack':
    case 'attackDebuff':
    case 'attackBlock': {
      const hits = intent.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        const raw = damageDealt(intent.dmg, attacker);
        const dealt = hurtPlayer(run, combat, raw);
        if (dealt > 0 && combat.thorns > 0) {
          enemy.hp -= combat.thorns;
          if (enemy.hp <= 0) { enemy.hp = 0; log(combat, `${enemy.name} 被荆棘反伤击败了！`); }
        }
        if (run.hp <= 0) break;
      }
      if (intent.kind === 'attackDebuff' && enemy.hp > 0 && run.hp > 0) {
        combat.statuses[intent.status] = (combat.statuses[intent.status] ?? 0) + intent.value;
      }
      if (intent.kind === 'attackBlock') enemy.block += intent.block;
      break;
    }
    case 'block':
      enemy.block += intent.block;
      break;
    case 'buff':
      enemy.strength += intent.value;
      break;
    case 'debuff':
      combat.statuses[intent.status] = (combat.statuses[intent.status] ?? 0) + intent.value;
      break;
  }
}

export function checkEnd(run, combat) {
  if (combat.over) return;
  if (aliveEnemies(combat).length === 0) {
    combat.over = 'win';
    buildRewards(run, combat);
    return;
  }
  if (run.hp <= 0) combat.over = 'lose';
}

function buildRewards(run, combat) {
  const kind = combat.kind;
  let gold;
  if (kind === 'boss') gold = RUN.bossGold;
  else if (kind === 'elite') gold = Math.floor((RUN.eliteGoldMin + run.rng() * (RUN.eliteGoldMax - RUN.eliteGoldMin + 1)) * goldMultiplier(run));
  else gold = Math.floor((RUN.combatGoldMin + run.rng() * (RUN.combatGoldMax - RUN.combatGoldMin + 1)) * goldMultiplier(run));
  const pool = rewardPool();
  const weighted = [];
  for (const id of pool) {
    const r = rarityOf(id);
    const w = r === 'common' ? 6 : r === 'uncommon' ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const cards = sampleN(run.rng, weighted, 3).filter((v, i, a) => a.indexOf(v) === i);
  while (cards.length < 3) {
    const id = pool[Math.floor(run.rng() * pool.length)];
    if (!cards.includes(id)) cards.push(id);
  }
  let relic = null;
  if (kind === 'elite' || kind === 'boss') {
    const missing = RELIC_IDS.filter((id) => !run.relics.includes(id));
    if (missing.length) relic = missing[Math.floor(run.rng() * missing.length)];
  }
  combat.rewards = { gold, cards, relic };
}

// Take the win rewards into the run (called once, from the reward screen).
export function claimRewards(run, combat, pickedCardId) {
  const rewards = combat.rewards;
  if (!rewards) return;
  run.gold += rewards.gold;
  run.stats.goldEarned += rewards.gold;
  if (pickedCardId) run.deck.push({ id: pickedCardId, up: false });
  if (rewards.relic) grantRelic(run, rewards.relic);
  if (run.relics.includes('mossBandage')) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
  }
  combat.rewards = null;
}
