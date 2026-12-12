// state.js — the run and combat state of Ember Spire Deckbuilder.
// One job: create and hold the two state objects (the run that persists
// across floors, and the combat that lives for one fight). No rules live here.

import { makeRng } from './random.js';
import { starterDeck } from './cards.js';
import { generateMap } from './map.js';
import { PLAYER } from './config.js';

// A run: everything that survives from floor to floor.
export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    gold: PLAYER.startGold,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    currentNode: null,
    screen: 'title',
    stats: {
      fights: 0,
      elites: 0,
      bosses: 0,
      goldEarned: 0,
      cardsPlayed: 0,
      startedAt: Date.now(),
      playSeconds: 0,
    },
    // Transient screens carry their payload here.
    reward: null,
    shop: null,
    event: null,
    eventResult: null,
    message: null,
  };
}

// A combat: one fight, rebuilt fresh each time.
export function newCombat() {
  return {
    enemies: [],
    hand: [],
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: PLAYER.baseEnergy,
    turn: 0,
    block: 0,
    strength: 0,
    thorns: 0,
    sturdy: 0,
    emberHeart: false,
    emberHeartDraw: 0,
    statuses: { weak: 0, vuln: 0 },
    selected: -1,
    log: [],
    over: null,
    kind: 'battle',
    rewards: null,
    floaters: [],
  };
}

export function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function combatOver(combat) {
  return combat.over !== null;
}

export function deckCount(run) {
  return run.deck.length;
}
