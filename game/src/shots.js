// shots.js — deterministic screenshot states for Ember Spire Deckbuilder.
// One job: `?shot=<name>` builds the exact game state each screenshot needs,
// with a fixed seed, so the four screenshots are reproducible renders of the
// game's own code. `?debug=1` exposes the game object for playtesting.

import { newRun } from './state.js';
import { startCombat } from './combat.js';
import { nodeById, advanceMap } from './map.js';
import { grantRelic } from './relics.js';

export function applyShot(G) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (params.get('debug') === '1') window.__game = G;
  if (!shot) return false;

  const seed = 20261213;
  if (shot === 'title') {
    G.run = newRun(seed);
    G.screen = 'title';
    return true;
  }
  if (shot === 'combat') {
    const run = newRun(seed);
    run.hp = 58;
    run.gold = 86;
    run.relics = ['emberCore'];
    // A mid-fight look: two enemies, one hurt, player blocking, a full hand.
    const combat = startCombat(run, ['rustGuard', 'emberBat'], 'battle');
    combat.enemies[0].hp = 14;
    combat.enemies[0].block = 6;
    combat.enemies[1].hp = 8;
    combat.block = 8;
    combat.energy = 2;
    combat.hand = [
      { id: 'heavySlam', up: false }, { id: 'flurry', up: false },
      { id: 'guard', up: true }, { id: 'ember', up: false },
      { id: 'focus', up: false },
    ];
    combat.drawPile = run.deck.slice();
    combat.log = ['锈甲兵举起了盾牌。', '你打出了防御，获得 8 点格挡。'];
    G.run = run;
    G.combat = combat;
    G.screen = 'combat';
    return true;
  }
  if (shot === 'map') {
    const run = newRun(seed);
    run.hp = 61;
    run.gold = 142;
    run.relics = ['emberCore', 'goldBeetle'];
    run.deck.push({ id: 'heavySlam', up: false }, { id: 'flurry', up: false }, { id: 'ironWall', up: false });
    // Walk a path through floors 1-3 so the map shows history and a choice.
    const path = ['f1n1', 'f2n1', 'f3n0'];
    for (const id of path) {
      const node = nodeById(run.map, id);
      if (node) advanceMap(run.map, id);
    }
    run.currentNode = 'f3n0';
    run.stats.fights = 3;
    G.run = run;
    G.screen = 'map';
    return true;
  }
  if (shot === 'victory') {
    const run = newRun(seed);
    run.hp = 23;
    run.gold = 214;
    run.stats.fights = 9;
    run.stats.elites = 2;
    run.stats.bosses = 1;
    run.stats.goldEarned = 342;
    run.stats.cardsPlayed = 87;
    run.stats.startedAt = Date.now() - (14 * 60 + 32) * 1000;
    run.deck.push(
      { id: 'heavySlam', up: true }, { id: 'flurry', up: true }, { id: 'ironWall', up: false },
      { id: 'flameWave', up: false }, { id: 'strengthUp', up: false }, { id: 'thorns', up: false },
    );
    run.relics = ['emberCore', 'goldBeetle', 'mossBandage', 'thornCharm'];
    G.run = run;
    G.screen = 'victory';
    return true;
  }
  return false;
}
