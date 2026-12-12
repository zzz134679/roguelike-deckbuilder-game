// combatRender.js — the fight screen of Ember Spire Deckbuilder.
// One job: draw one combat (enemies, player, hand, energy, piles) and
// register every clickable region. Rules live in combat.js, not here.

import { C, CARD_W, CARD_H } from './config.js';
import { resolveCard, cardCost } from './cards.js';
import { drawCard, drawEnemy, drawHpBar, drawIntent, drawPanel, drawButton, drawTopBar, drawStatuses } from './render.js';
import { aliveEnemies } from './state.js';
import { roundRect, text, reg, isHover } from './ui.js';

// The hooded climber: cloak, hood and staff, drawn in canvas shapes.
function drawPlayer(ctx, x, y, t) {
  const bob = Math.sin(t / 450) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#3d5a80';
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(34, -40, 30, 26);
  ctx.quadraticCurveTo(0, 38, -30, 26);
  ctx.quadraticCurveTo(-34, -40, 0, -78);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -62, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#2b3f5e';
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -60, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#14101d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-5, -62, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd54f'; ctx.fill();
  ctx.beginPath();
  ctx.arc(5, -62, 3, 0, Math.PI * 2);
  ctx.fill();
  // Staff with an ember tip.
  ctx.strokeStyle = '#8d6b4a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(38, 30); ctx.lineTo(38, -70); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, -78, 9, 0, Math.PI * 2);
  ctx.fillStyle = C.ember; ctx.fill();
  ctx.restore();
}

export function drawCombat(ctx, G, t) {
  const { run, combat } = G;
  drawTopBar(ctx, run);

  // Turn banner.
  text(ctx, `第 ${combat.turn} 回合`, 640, 66, 15, C.faint, 'center');

  // Enemies, centred as a row.
  const alive = aliveEnemies(combat);
  const slots = combat.enemies.length;
  combat.enemies.forEach((enemy, i) => {
    const cx = slots === 1 ? 640 : 420 + i * 440;
    const cy = 210;
    const r = enemy.boss ? 72 : enemy.elite ? 60 : 48;
    if (enemy.hp > 0) {
      drawIntent(ctx, enemy, cx, cy - r - 78);
      drawEnemy(ctx, enemy, cx, cy, r, t);
      if (combat.selected >= 0) {
        const card = combat.hand[combat.selected];
        const resolved = card ? resolveCard(card) : null;
        if (resolved && resolved.effect.dmg && !resolved.effect.all) {
          ctx.save();
          ctx.strokeStyle = isHover(`enemy-${i}`) ? '#ffd54f' : C.ember;
          ctx.lineWidth = isHover(`enemy-${i}`) ? 4 : 2;
          ctx.beginPath(); ctx.arc(cx, cy, r + 22, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
      reg(cx - r - 20, cy - r - 30, (r + 20) * 2, r * 2 + 110, `enemy-${i}`, { index: i });
    } else {
      text(ctx, '✝', cx, cy, 34, '#5a4a72', 'center');
    }
  });

  // Player, bottom-left of the arena.
  drawPlayer(ctx, 190, 400, t);
  text(ctx, '登塔者', 190, 452, 15, C.ink, 'center', 'bold');
  drawHpBar(ctx, 120, 466, 140, run.hp, run.maxHp, combat.block);
  const statusX = drawStatuses(ctx, 130, 500, { ...combat.statuses, strength: combat.strength });
  if (combat.thorns > 0) text(ctx, `🌵 ${combat.thorns}`, statusX + 8, 500, 12, C.poison, 'left', 'bold');

  // Combat log, top-left under the bar.
  combat.log.forEach((line, i) => {
    text(ctx, line, 20, 74 + i * 18, 12.5, C.faint, 'left');
  });

  // Energy orb, bottom-left.
  ctx.save();
  ctx.shadowColor = 'rgba(79,195,247,0.7)';
  ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(88, 616, 34, 0, Math.PI * 2);
  ctx.fillStyle = C.energy; ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  text(ctx, `${combat.energy}`, 88, 612, 26, '#06222e', 'center', 'bold');
  text(ctx, `/ ${combat.maxEnergy}`, 88, 634, 11, '#06222e', 'center', 'bold');
  text(ctx, '能量', 88, 664, 12, C.dim, 'center');

  // Draw / discard piles.
  drawPile(ctx, 30, 520, combat.drawPile.length, '抽牌堆', 'pile-draw');
  drawPile(ctx, 1226, 520, combat.discardPile.length, '弃牌堆', 'pile-discard');

  // End turn.
  drawButton(ctx, 1120, 596, 132, 48, '结束回合 ⏎', 'end-turn', { color: '#5d4a8a', size: 16 });

  // Hand: overlapping cards, centred.
  const n = combat.hand.length;
  const spacing = n > 1 ? Math.min(150, (760 - CARD_W) / (n - 1)) : 0;
  const totalW = CARD_W + spacing * (n - 1);
  let hx = 640 - totalW / 2;
  const hy = 512;
  combat.hand.forEach((card, i) => {
    const resolved = resolveCard(card);
    const target = alive[0] ?? null;
    const cost = cardCost(card, target);
    const affordable = cost <= combat.energy;
    const selected = combat.selected === i;
    const hovered = isHover(`card-${i}`);
    const y = hy - (selected ? 34 : 0);
    ctx.save();
    if (!affordable) ctx.globalAlpha = 0.55;
    const pos = drawCard(ctx, card, hx, y, CARD_W, CARD_H, { hoverId: `card-${i}` });
    ctx.restore();
    if (selected) {
      ctx.save();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3;
      roundRect(ctx, pos.x - 3, pos.y - 3, pos.w + 6, pos.h + 6, 14);
      ctx.stroke();
      ctx.restore();
      text(ctx, '选择目标…', 640, 496, 14, C.gold, 'center', 'bold');
    }
    if (hovered) {
      text(ctx, `第 ${i + 1} 张 · ${resolved.type === 'attack' ? '攻击' : resolved.type === 'skill' ? '技能' : '能力'} · ${cost} 能量`, 640, 700, 13, C.dim, 'center');
    }
    reg(pos.x, pos.y, pos.w, pos.h, `card-${i}`, { index: i });
    hx += spacing;
  });

  if (combat.over === 'win') {
    drawWinBanner(ctx);
  } else if (combat.over === 'lose') {
    drawLoseBanner(ctx);
  }
}

function drawPile(ctx, x, y, count, label, id) {
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, -26, -34, 52, 68, 8);
  ctx.fillStyle = C.panel;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = C.panelEdge;
  ctx.stroke();
  text(ctx, '🂠', 0, -6, 22, C.ink, 'center');
  text(ctx, String(count), 0, 20, 14, C.ink, 'center', 'bold');
  ctx.restore();
  text(ctx, label, x, y + 48, 11, C.faint, 'center');
  reg(x - 26, y - 34, 52, 68, id);
}

function drawWinBanner(ctx) {
  ctx.fillStyle = 'rgba(10,8,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 390, 240, 500, 200);
  text(ctx, '⚔ 胜利！', 640, 300, 34, C.gold, 'center', 'bold');
  text(ctx, '点击继续，领取战利品', 640, 352, 16, C.ink, 'center');
  drawButton(ctx, 540, 382, 200, 44, '领取奖励 →', 'claim-rewards');
}

function drawLoseBanner(ctx) {
  ctx.fillStyle = 'rgba(10,8,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 390, 240, 500, 200);
  text(ctx, '☠ 你倒在了塔中', 640, 300, 32, C.blood, 'center', 'bold');
  text(ctx, '按 R 重新开始一次攀登', 640, 352, 16, C.ink, 'center');
  drawButton(ctx, 540, 382, 200, 44, '重新开始 (R)', 'restart');
}
