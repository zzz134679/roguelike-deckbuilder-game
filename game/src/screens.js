// screens.js — every non-combat screen of Ember Spire Deckbuilder.
// One job: draw title, map, reward, shop, rest, event, victory and defeat,
// plus the deck-picker overlay shop/rest share. State changes happen in
// main.js; these screens only draw and register clicks.

import { C, CARD_W, CARD_H } from './config.js';
import { NODE_TYPES, availableNodes } from './map.js';
import { resolveCard } from './cards.js';
import { RELICS } from './relics.js';
import { drawCard, drawPanel, drawButton, drawTopBar, drawHpBar } from './render.js';
import { roundRect, text, wrapText, reg, isHover } from './ui.js';

function nodePos(node) {
  return {
    x: 170 + (node.floor - 1) * 138,
    y: node.col === 0 ? 190 : node.col === 1 ? 360 : 530,
  };
}

export function drawTitle(ctx, G, t) {
  // Tower silhouette against an ember sky.
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#241b38');
  grad.addColorStop(0.55, '#3a2030');
  grad.addColorStop(1, '#14101d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Embers rising.
  for (let i = 0; i < 40; i++) {
    const x = (i * 137.5) % 1280;
    const y = 720 - ((t / 14 + i * 97) % 720);
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 40;
    ctx.fillStyle = i % 3 ? C.ember : C.gold;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The spire.
  ctx.fillStyle = '#0c0a14';
  ctx.beginPath();
  ctx.moveTo(560, 720); ctx.lineTo(600, 180); ctx.lineTo(640, 120); ctx.lineTo(680, 180); ctx.lineTo(720, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  for (let f = 0; f < 7; f++) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t / 600 + f);
    ctx.fillRect(628, 200 + f * 68, 24, 16);
  }
  ctx.globalAlpha = 1;

  text(ctx, '烬 塔 牌 组', 640, 250, 84, '#f2e8d5', 'center', 'bold');
  text(ctx, 'EMBER SPIRE · ROGUELIKE DECKBUILDER', 640, 306, 17, C.gold, 'center');
  text(ctx, '带上一副旧牌，爬上八层烬塔，击败守塔者', 640, 348, 18, C.dim, 'center');
  drawButton(ctx, 530, 400, 220, 54, '开始攀登', 'start', { size: 20 });
  text(ctx, '鼠标点击出牌 · 数字键 1-9 出牌 · 空格结束回合 · M 静音', 640, 490, 14, C.faint, 'center');
  text(ctx, '每层选路：战斗 / 精英 / 篝火 / 商店 / 事件 / 宝箱，塔顶是 Boss', 640, 518, 14, C.faint, 'center');
  const best = G.best;
  if (best) {
    text(ctx, `最佳纪录：${best.result === 'win' ? '通关' : '阵亡于第 ' + best.floor + ' 层'} · ${best.fights} 战 · ${best.seconds} 秒`, 640, 560, 14, C.gold, 'center');
  }
  text(ctx, '原创游戏 · 离线可玩 · 无内购', 640, 664, 12, C.faint, 'center');
}

export function drawMap(ctx, G, t) {
  const { run } = G;
  drawTopBar(ctx, run);
  text(ctx, '选择下一层的前进方向', 640, 76, 18, C.ink, 'center', 'bold');

  // Edges first, under the nodes.
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const p = nodePos(node);
      for (const nextId of node.next) {
        const next = run.map.floors.flat().find((n) => n.id === nextId);
        if (!next) continue;
        const q = nodePos(next);
        ctx.strokeStyle = node.visited ? 'rgba(242,181,68,0.55)' : 'rgba(125,115,145,0.35)';
        ctx.lineWidth = node.visited ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
  }
  // Floor labels.
  for (let f = 1; f <= 8; f++) {
    text(ctx, f === 8 ? '塔顶' : `第 ${f} 层`, 170 + (f - 1) * 138, 120, 13, C.faint, 'center');
  }
  // Nodes.
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const p = nodePos(node);
      const type = NODE_TYPES[node.type];
      const isCurrent = run.currentNode === node.id;
      const pulse = node.available ? 4 + 3 * Math.sin(t / 300) : 0;
      ctx.save();
      if (node.available) {
        ctx.shadowColor = C.gold;
        ctx.shadowBlur = 18 + pulse * 2;
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, 30 + pulse * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = node.visited ? '#3a3348' : typeColor(node.type);
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = node.available ? 3 : 2;
      ctx.strokeStyle = node.available ? '#ffd54f' : 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 30 + pulse * 0.4, 0, Math.PI * 2); ctx.stroke();
      text(ctx, node.visited ? '✓' : type.icon, p.x, p.y + 1, 24, '#fff', 'center');
      text(ctx, type.label, p.x, p.y + 48, 13, node.visited ? C.faint : C.ink, 'center', 'bold');
      if (node.available) reg(p.x - 34, p.y - 34, 68, 68, `node-${node.id}`, { nodeId: node.id });
    }
  }
  // Legend + run summary.
  text(ctx, '⚔ 战斗　💀 精英（掉遗物）　🔥 篝火（治疗/升级）　🛒 商店　？ 事件　🎁 宝箱　👑 守塔者', 640, 640, 14, C.dim, 'center');
  text(ctx, `已打 ${run.stats.fights} 场 · 金币 ${run.gold} · 牌组 ${run.deck.length} 张`, 640, 668, 13, C.faint, 'center');
  if (G.picker) drawPicker(ctx, G);
}

function typeColor(type) {
  return {
    battle: C.nodeBattle, elite: C.nodeElite, rest: C.nodeRest,
    shop: C.nodeShop, event: C.nodeEvent, treasure: C.nodeTreasure, boss: C.nodeBoss,
  }[type] ?? '#888';
}

export function drawReward(ctx, G) {
  const { run, combat } = G;
  const rewards = combat.rewards;
  if (!rewards) return;
  drawTopBar(ctx, run);
  text(ctx, '⚔ 战斗胜利', 640, 90, 30, C.gold, 'center', 'bold');
  text(ctx, `获得 ${rewards.gold} 金币`, 640, 132, 18, C.gold, 'center', 'bold');
  if (rewards.relic) {
    const relic = RELICS[rewards.relic];
    drawPanel(ctx, 490, 158, 300, 56);
    text(ctx, `${relic.icon} 遗物：${relic.name}`, 640, 178, 16, C.gold, 'center', 'bold');
    text(ctx, relic.text, 640, 200, 12.5, C.dim, 'center');
  }
  text(ctx, '选择一张牌加入牌组（或跳过）', 640, 252, 17, C.ink, 'center');
  rewards.cards.forEach((id, i) => {
    const x = 640 - 260 + i * 180;
    drawCard(ctx, { id, up: false }, x, 290, CARD_W, CARD_H, { hoverId: `reward-${i}` });
    reg(x, 290, CARD_W, CARD_H, `reward-${i}`, { cardId: id });
  });
  drawButton(ctx, 540, 540, 200, 46, '跳过，不加牌', 'reward-skip');
  text(ctx, '点击一张牌将它加入牌组，然后继续攀登', 640, 620, 13, C.faint, 'center');
}

export function drawShop(ctx, G) {
  const { run } = G;
  const shop = run.shop;
  drawTopBar(ctx, run);
  text(ctx, '🛒 商店', 640, 90, 30, C.gold, 'center', 'bold');
  text(ctx, `你的金币：${run.gold}`, 640, 132, 17, C.gold, 'center', 'bold');
  shop.cards.forEach((offer, i) => {
    const x = 640 - 260 + i * 180;
    const affordable = run.gold >= offer.price;
    ctx.save();
    if (!affordable) ctx.globalAlpha = 0.5;
    drawCard(ctx, { id: offer.id, up: false }, x, 180, CARD_W, CARD_H, { hoverId: `shop-${i}` });
    ctx.restore();
    drawButton(ctx, x + 10, 400, 130, 40, `${offer.price} 金`, `shop-${i}`, { disabled: !affordable || offer.sold, color: offer.sold ? '#3a3348' : C.gold, size: 15 });
    if (offer.sold) text(ctx, '已售出', x + 75, 420, 14, C.faint, 'center', 'bold');
    if (!offer.sold) reg(x, 180, CARD_W, CARD_H, `shop-${i}`, { index: i });
  });
  drawPanel(ctx, 330, 470, 300, 110);
  text(ctx, '🧹 删牌服务', 480, 500, 16, C.ink, 'center', 'bold');
  text(ctx, `从牌组中永久移除一张牌`, 480, 528, 13, C.dim, 'center');
  drawButton(ctx, 405, 540, 150, 36, `${shop.removePrice} 金`, 'shop-remove', { disabled: run.gold < shop.removePrice });
  drawPanel(ctx, 650, 470, 300, 110);
  text(ctx, '🩹 治疗', 800, 500, 16, C.ink, 'center', 'bold');
  text(ctx, `恢复 ${shop.healAmount} 点生命`, 800, 528, 13, C.dim, 'center');
  drawButton(ctx, 725, 540, 150, 36, `${shop.healPrice} 金`, 'shop-heal', { disabled: run.gold < shop.healPrice || run.hp >= run.maxHp });
  drawButton(ctx, 540, 610, 200, 46, '离开商店 →', 'shop-leave');
  if (G.picker) drawPicker(ctx, G);
}

export function drawRest(ctx, G) {
  const { run } = G;
  drawTopBar(ctx, run);
  text(ctx, '🔥 篝火', 640, 110, 30, C.ember, 'center', 'bold');
  text(ctx, '在火边歇一会儿，塔风暂时吹不进来。', 640, 154, 16, C.dim, 'center');
  if (G.restDone) {
    text(ctx, '你已在此歇过，火焰渐渐熄了。', 640, 220, 16, C.ink, 'center');
    drawButton(ctx, 540, 280, 200, 48, '继续攀登 →', 'rest-leave');
    return;
  }
  drawPanel(ctx, 300, 200, 300, 190);
  text(ctx, '🩹 治疗', 450, 240, 20, C.ink, 'center', 'bold');
  text(ctx, `恢复 ${Math.floor(run.maxHp * 0.3)} 点生命`, 450, 272, 14, C.dim, 'center');
  text(ctx, `（当前 ${run.hp} / ${run.maxHp}）`, 450, 296, 13, C.faint, 'center');
  drawButton(ctx, 360, 330, 180, 42, '坐下休息', 'rest-heal', { color: C.hpGreen });
  drawPanel(ctx, 680, 200, 300, 190);
  text(ctx, '⚒ 升级一张牌', 830, 240, 20, C.ink, 'center', 'bold');
  text(ctx, '挑选牌组中的一张牌，', 830, 272, 14, C.dim, 'center');
  text(ctx, '让它变得更强。', 830, 296, 14, C.dim, 'center');
  drawButton(ctx, 740, 330, 180, 42, '磨利牌刃', 'rest-upgrade', { color: C.energy });
  if (G.picker) drawPicker(ctx, G);
}

export function drawEvent(ctx, G) {
  const { run } = G;
  const ev = run.event;
  drawTopBar(ctx, run);
  text(ctx, '？ 路边事件', 640, 110, 26, C.energy, 'center', 'bold');
  drawPanel(ctx, 340, 170, 600, 130);
  text(ctx, ev.title, 640, 205, 22, C.ink, 'center', 'bold');
  wrapText(ctx, ev.text, 380, 248, 520, 24, 15, C.dim, 'center');
  if (run.eventResult) {
    wrapText(ctx, run.eventResult, 380, 340, 520, 24, 16, C.gold, 'center');
    drawButton(ctx, 540, 420, 200, 48, '继续攀登 →', 'event-leave');
    return;
  }
  ev.choices.forEach((choice, i) => {
    const y = 330 + i * 64;
    const can = !choice.can || choice.can(run);
    drawButton(ctx, 340, y, 600, 50, choice.label, `event-${i}`, { disabled: !can, size: 16 });
  });
}

export function drawVictory(ctx, G) {
  const { run } = G;
  const seconds = Math.floor((Date.now() - run.stats.startedAt) / 1000);
  ctx.fillStyle = '#1a2410';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '👑 守塔者倒下了', 640, 150, 44, C.gold, 'center', 'bold');
  text(ctx, '你登上了烬塔之顶，塔火为你而明。', 640, 210, 18, C.ink, 'center');
  drawPanel(ctx, 440, 260, 400, 210);
  const rows = [
    ['用时', `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`],
    ['战斗', `${run.stats.fights} 场（精英 ${run.stats.elites}）`],
    ['获得金币', `${run.stats.goldEarned}`],
    ['出牌', `${run.stats.cardsPlayed} 张`],
    ['最终牌组', `${run.deck.length} 张 · ${run.relics.length} 件遗物`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 480, 292 + i * 36, 16, C.dim, 'left');
    text(ctx, v, 800, 292 + i * 36, 16, C.ink, 'right', 'bold');
  });
  drawButton(ctx, 530, 510, 220, 52, '再爬一次 (R)', 'restart', { size: 18 });
  text(ctx, '胜利！感谢游玩《烬塔牌组》', 640, 610, 14, C.faint, 'center');
}

export function drawDefeat(ctx, G) {
  const { run } = G;
  ctx.fillStyle = '#241016';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '☠ 你倒在了第 ' + run.map.currentFloor + ' 层', 640, 180, 40, C.blood, 'center', 'bold');
  text(ctx, '烬塔不记失败，只记攀登。', 640, 238, 18, C.dim, 'center');
  drawPanel(ctx, 440, 290, 400, 140);
  const rows = [
    ['战斗', `${run.stats.fights} 场`],
    ['获得金币', `${run.stats.goldEarned}`],
    ['出牌', `${run.stats.cardsPlayed} 张`],
    ['牌组', `${run.deck.length} 张`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 480, 320 + i * 32, 16, C.dim, 'left');
    text(ctx, v, 800, 320 + i * 32, 16, C.ink, 'right', 'bold');
  });
  drawButton(ctx, 530, 470, 220, 52, '重新开始 (R)', 'restart', { size: 18 });
}

// Deck picker overlay: choose one card from the run's deck.
export function drawPicker(ctx, G) {
  const picker = G.picker;
  ctx.fillStyle = 'rgba(10,8,16,0.85)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, picker.title, 640, 70, 24, C.ink, 'center', 'bold');
  const perRow = 7;
  const cw = 150;
  const gap = 14;
  const rows = Math.ceil(runDeck(G).length / perRow);
  const totalW = perRow * cw + (perRow - 1) * gap;
  const startX = 640 - totalW / 2;
  const startY = 110;
  runDeck(G).forEach((card, i) => {
    const x = startX + (i % perRow) * (cw + gap);
    const y = startY + Math.floor(i / perRow) * (CARD_H + 16);
    const r = resolveCard(card);
    drawCard(ctx, card, x, y, 130, 174, { hoverId: `pick-${i}` });
    reg(x, y, 130, 174, `pick-${i}`, { index: i });
  });
  drawButton(ctx, 540, 110 + rows * (CARD_H + 16) + 10, 200, 44, '取消', 'pick-cancel');
}

function runDeck(G) {
  return G.run.deck;
}
