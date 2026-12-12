// main.js — the state machine of Ember Spire Deckbuilder.
// One job: own the game object, move it between screens, and run the loop.
// Every screen change and click lands here; drawing lives in the renderers,
// rules in combat.js, data in cards/enemies/map/relics/events.

import { W, H, RUN, SHOP, REST } from './config.js';
import { newRun } from './state.js';
import { startCombat, playCard, endTurn, claimRewards } from './combat.js';
import { pickEncounter } from './enemies.js';
import { nodeById, advanceMap } from './map.js';
import { grantRelic, shopDiscount, RELIC_IDS, RELICS } from './relics.js';
import { EVENTS, pickEvent } from './events.js';
import { rewardPool, resolveCard } from './cards.js';
import { drawCombat } from './combatRender.js';
import { drawTitle, drawMap, drawReward, drawShop, drawRest, drawEvent, drawVictory, drawDefeat } from './screens.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { beginFrame, text } from './ui.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { choice, sampleN, randInt } from './random.js';

const BEST_KEY = 'ember-spire-best';

export const G = {
  run: null,
  combat: null,
  screen: 'title',
  picker: null,
  restDone: false,
  viewPile: null,
  best: null,
};

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    G.best = raw ? JSON.parse(raw) : null;
  } catch { G.best = null; }
}

function saveBest(result, floor) {
  const seconds = Math.floor((Date.now() - G.run.stats.startedAt) / 1000);
  const record = { result, floor, fights: G.run.stats.fights, seconds };
  const prev = G.best;
  if (!prev || (result === 'win' && prev.result !== 'win') || (result === 'win' && seconds < prev.seconds)) {
    G.best = record;
    try { localStorage.setItem(BEST_KEY, JSON.stringify(record)); } catch { /* offline play */ }
  }
}

function newGame(seed = (Date.now() % 2147483647)) {
  G.run = newRun(seed);
  G.combat = null;
  G.screen = 'title';
  G.picker = null;
  G.restDone = false;
  G.viewPile = null;
}

function toMap() {
  G.screen = 'map';
  G.picker = null;
  G.viewPile = null;
}

function enterNode(nodeId) {
  const run = G.run;
  const node = nodeById(run.map, nodeId);
  if (!node || !node.available) return;
  advanceMap(run.map, nodeId);
  run.currentNode = nodeId;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const ids = pickEncounter(run.rng, node.floor, node.type);
    G.combat = startCombat(run, ids, node.type);
    G.screen = 'combat';
  } else if (node.type === 'rest') {
    G.restDone = false;
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    buildShop(run);
    G.screen = 'shop';
  } else if (node.type === 'event') {
    const eventId = pickEvent(run.rng);
    run.event = EVENTS[eventId];
    run.eventResult = null;
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    openTreasure(run);
    G.screen = 'event';
  }
}

function buildShop(run) {
  const pool = rewardPool();
  const cards = sampleN(run.rng, pool, 3);
  const discount = shopDiscount(run);
  run.shop = {
    cards: cards.map((id) => ({
      id,
      price: Math.round(randInt(run.rng, SHOP.cardPriceMin, SHOP.cardPriceMax) * discount),
      sold: false,
    })),
    removePrice: Math.round(SHOP.removePrice * discount),
    healPrice: Math.round(SHOP.healPrice * discount),
    healAmount: SHOP.healAmount,
  };
}

function openTreasure(run) {
  const missing = RELIC_IDS.filter((id) => !run.relics.includes(id));
  let text = '你撬开一只旧宝箱，里面躺着 60 枚金币。';
  run.gold += 60;
  if (missing.length) {
    const id = choice(run.rng, missing);
    grantRelic(run, id);
    text += ` 箱底还压着一件遗物「${RELICS[id].name}」。`;
    sfx.relic();
  } else {
    sfx.coin();
  }
  run.event = {
    title: '宝箱',
    text: '一只蒙尘的旧宝箱，锁已经锈死了。',
    choices: [{ label: '收下战利品', apply() { return text; } }],
  };
  run.eventResult = text;
}

// ---- combat clicks ----

function onCombatClick(id, data) {
  const combat = G.combat;
  if (!combat) return;
  if (combat.over === 'win' && id === 'claim-rewards') {
    G.screen = 'reward';
    sfx.coin();
    return;
  }
  if (combat.over === 'lose' && id === 'restart') { newGame(); return; }
  if (combat.over) return;
  if (id === 'end-turn') {
    endTurn(G.run, combat);
    sfx.draw();
    afterCombatTurn();
    return;
  }
  if (id === 'pile-draw') { G.viewPile = 'draw'; return; }
  if (id === 'pile-discard') { G.viewPile = 'discard'; return; }
  if (id && id.startsWith('card-')) {
    const i = data.index;
    const card = combat.hand[i];
    if (!card) return;
    const resolved = resolveCard(card);
    if (!resolved) return;
    const needsTarget = !!resolved.effect.dmg && !resolved.effect.all;
    const needsApplyTarget = !!resolved.effect.apply && !resolved.effect.all && resolved.type !== 'power';
    if (needsTarget || needsApplyTarget) {
      if (combat.selected === i) combat.selected = -1;
      else {
        combat.selected = i;
        sfx.click();
      }
      return;
    }
    if (playCard(G.run, combat, i, -1)) {
      sfx.playCard();
      afterCombatTurn();
    }
    return;
  }
  if (id && id.startsWith('enemy-')) {
    if (combat.selected < 0) return;
    const i = combat.selected;
    const t = data.index;
    if (playCard(G.run, combat, i, t)) {
      sfx.playCard();
      afterCombatTurn();
    }
    return;
  }
}

function afterCombatTurn() {
  const combat = G.combat;
  if (!combat) return;
  if (combat.over === 'lose') {
    saveBest('lose', G.run.map.currentFloor);
    G.screen = 'defeat';
    sfx.defeat();
  } else if (combat.over === 'win') {
    sfx.victory();
  }
}

// ---- picker ----

function openPicker(title, mode) {
  G.picker = { title, mode };
}

function onPickerClick(id, data) {
  if (id === 'pick-cancel') { G.picker = null; return; }
  if (!id || !id.startsWith('pick-')) return;
  const i = data.index;
  const run = G.run;
  if (G.picker.mode === 'upgrade') {
    run.deck[i].up = true;
    G.restDone = true;
    sfx.heal();
  } else if (G.picker.mode === 'remove') {
    if (run.deck.length <= 1) return;
    run.deck.splice(i, 1);
    run.gold -= run.shop.removePrice;
    sfx.click();
  }
  G.picker = null;
}

// ---- top-level click dispatch ----

function onClick(id, data) {
  if (G.picker) { onPickerClick(id, data); return; }
  if (G.viewPile) { G.viewPile = null; return; }
  if (!id) return;
  const run = G.run;
  switch (G.screen) {
    case 'title':
      if (id === 'start') { sfx.click(); G.screen = 'map'; }
      break;
    case 'map':
      if (id.startsWith('node-')) enterNode(data.nodeId);
      break;
    case 'combat':
      onCombatClick(id, data);
      break;
    case 'reward': {
      if (id.startsWith('reward-')) {
        claimRewards(run, G.combat, data.cardId);
        sfx.coin();
        if (G.combat.kind === 'boss') { saveBest('win', 8); G.screen = 'victory'; }
        else toMap();
      } else if (id === 'reward-skip') {
        claimRewards(run, G.combat, null);
        if (G.combat.kind === 'boss') { saveBest('win', 8); G.screen = 'victory'; }
        else toMap();
      }
      break;
    }
    case 'shop': {
      const shop = run.shop;
      if (id.startsWith('shop-') && id !== 'shop-remove' && id !== 'shop-heal' && id !== 'shop-leave') {
        const offer = shop.cards[data.index];
        if (offer && !offer.sold && run.gold >= offer.price) {
          run.gold -= offer.price;
          run.deck.push({ id: offer.id, up: false });
          offer.sold = true;
          sfx.coin();
        }
      } else if (id === 'shop-remove') {
        if (run.gold >= shop.removePrice && run.deck.length > 1) openPicker('选择一张牌，将它永久移除', 'remove');
      } else if (id === 'shop-heal') {
        if (run.gold >= shop.healPrice && run.hp < run.maxHp) {
          run.gold -= shop.healPrice;
          run.hp = Math.min(run.maxHp, run.hp + shop.healAmount);
          sfx.heal();
        }
      } else if (id === 'shop-leave') toMap();
      break;
    }
    case 'rest':
      if (id === 'rest-heal') {
        run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * REST.healFraction));
        G.restDone = true;
        sfx.heal();
      } else if (id === 'rest-upgrade') {
        openPicker('选择一张牌，将它升级', 'upgrade');
      } else if (id === 'rest-leave') toMap();
      break;
    case 'event': {
      if (id === 'event-leave') { run.eventResult = null; toMap(); break; }
      if (id.startsWith('event-')) {
        const choiceDef = run.event.choices[data.index];
        if (!choiceDef) break;
        if (choiceDef.can && !choiceDef.can(run)) break;
        run.eventResult = choiceDef.apply(run);
        sfx.coin();
      }
      break;
    }
    case 'victory':
    case 'defeat':
      if (id === 'restart') newGame();
      break;
  }
}

function onKey(key) {
  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if ((key === 'r' || key === 'R') && (G.screen === 'victory' || G.screen === 'defeat' || (G.combat && G.combat.over === 'lose'))) {
    newGame();
    return;
  }
  if (G.screen === 'title' && (key === 'Enter' || key === ' ')) { G.screen = 'map'; return; }
  if (G.screen !== 'combat' || !G.combat || G.combat.over) return;
  if (key === ' ' || key === 'Enter') {
    endTurn(G.run, G.combat);
    afterCombatTurn();
    return;
  }
  const n = parseInt(key, 10);
  if (n >= 1 && n <= 9) {
    const i = n - 1;
    const combat = G.combat;
    if (i < combat.hand.length) onCombatClick(`card-${i}`, { index: i });
  }
}

// ---- boot ----

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  loadBest();
  newGame();
  applyShot(G);
  bindInput(canvas, { onClick, onKey });
  window.__game = G;
  window.__actions = { newGame, enterNode, onClick, onKey, toMap };

  function frame(ts) {
    const t = ts || 0;
    if (G.run) G.run.stats.playSeconds = Math.floor((Date.now() - G.run.stats.startedAt) / 1000);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#14101d';
    ctx.fillRect(0, 0, W, H);
    beginFrame();
    switch (G.screen) {
      case 'title': drawTitle(ctx, G, t); break;
      case 'map': drawMap(ctx, G, t); break;
      case 'combat': if (G.combat) drawCombat(ctx, G, t); break;
      case 'reward': drawReward(ctx, G); break;
      case 'shop': drawShop(ctx, G); break;
      case 'rest': drawRest(ctx, G); break;
      case 'event': drawEvent(ctx, G); break;
      case 'victory': drawVictory(ctx, G); break;
      case 'defeat': drawDefeat(ctx, G); break;
    }
    if (G.viewPile) drawPileView(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function drawPileView(ctx, G) {
  const combat = G.combat;
  if (!combat) return;
  const cards = G.viewPile === 'draw' ? combat.drawPile : combat.discardPile;
  ctx.fillStyle = 'rgba(10,8,16,0.88)';
  ctx.fillRect(0, 0, W, H);
  const title = G.viewPile === 'draw' ? `抽牌堆（${cards.length} 张）` : `弃牌堆（${cards.length} 张）`;
  text(ctx, title, 640, 70, 24, '#f2e8d5', 'center', 'bold');
  const perRow = 8;
  cards.forEach((card, i) => {
    const x = 640 - (perRow * 150 + (perRow - 1) * 12) / 2 + (i % perRow) * 162;
    const y = 110 + Math.floor(i / perRow) * 216;
    if (y > 660) return;
    drawCard(ctx, card, x, y, 150, 200);
  });
  text(ctx, '点击任意处关闭', 640, 690, 14, '#7d7391', 'center');
}
