// render.js — shared drawing for Ember Spire Deckbuilder.
// One job: the reusable pieces every screen uses — cards, enemies, health
// bars, panels and the top status bar. Screens compose these; they never
// duplicate the drawing code.

import { C, CARD_W, CARD_H, CARD_HOVER_W, CARD_HOVER_H } from './config.js';
import { resolveCard } from './cards.js';
import { intentText } from './enemies.js';
import { roundRect, text, wrapText, reg, isHover } from './ui.js';

const TYPE_COLOR = { attack: C.cardAttack, skill: C.cardSkill, power: C.cardPower };
const TYPE_LABEL = { attack: '攻击', skill: '技能', power: '能力' };
const RARITY_EDGE = { starter: '#5a4a72', common: '#8d8d9e', uncommon: '#4fc3f7', rare: '#f2b544' };

// A small glyph per card, drawn from its id so every card reads at a glance.
const CARD_GLYPH = {
  strike: '⚔', guard: '🛡', heavySlam: '🔨', flurry: '🌀', pierce: '🏹',
  ember: '🔥', cleave: '🌪', bash: '💥', thrust: '🗡', execute: '☠',
  ironWall: '🧱', dodge: '💨', focus: '👁', rally: '⚡', weakenCurse: '🌫',
  expose: '🎯', adrenaline: '💉', secondWind: '🍃', strengthUp: '💪',
  thorns: '🌵', emberHeart: '❤️‍🔥', sturdy: '🗿', bloodPrice: '🩸', flameWave: '🌊',
};

export function drawCard(ctx, card, x, y, w = CARD_W, h = CARD_H, opts = {}) {
  const r = resolveCard(card);
  const scale = w / CARD_W;
  const hovered = opts.hoverId && isHover(opts.hoverId);
  const top = hovered ? y - 26 : y;
  const typeColor = TYPE_COLOR[r.type];

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = hovered ? 22 : 10;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, top, w, h, 12 * scale);
  ctx.fillStyle = C.cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2 * scale;
  ctx.strokeStyle = card.up ? C.gold : (RARITY_EDGE[r.rarity] ?? C.cardEdge);
  ctx.stroke();
  ctx.restore();

  // Type band.
  ctx.save();
  roundRect(ctx, x + 4 * scale, top + 4 * scale, w - 8 * scale, 26 * scale, 8 * scale);
  ctx.fillStyle = typeColor;
  ctx.fill();
  ctx.restore();
  text(ctx, TYPE_LABEL[r.type], x + w / 2, top + 18 * scale, 13 * scale, '#fff', 'center', 'bold');

  // Cost orb.
  ctx.beginPath();
  ctx.arc(x + 18 * scale, top + 44 * scale, 15 * scale, 0, Math.PI * 2);
  ctx.fillStyle = C.energy;
  ctx.fill();
  ctx.lineWidth = 2 * scale;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  text(ctx, String(r.cost), x + 18 * scale, top + 45 * scale, 16 * scale, '#06222e', 'center', 'bold');

  // Glyph art.
  text(ctx, CARD_GLYPH[card.id] ?? '✦', x + w / 2, top + 88 * scale, 40 * scale, '#fff', 'center');

  // Name.
  text(ctx, r.name, x + w / 2, top + 132 * scale, 17 * scale, C.ink, 'center', 'bold');

  // Rules text.
  wrapText(ctx, r.text, x + 12 * scale, top + 150 * scale, w - 24 * scale, 15 * scale, 12 * scale, C.dim, 'center');

  return { x, y: top, w, h };
}

export function drawHpBar(ctx, x, y, w, hp, maxHp, block = 0, color = C.hpGreen) {
  const h = 14;
  roundRect(ctx, x, y, w, h, 7);
  ctx.fillStyle = '#0c0a14';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    roundRect(ctx, x, y, w * frac, h, 7);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.stroke();
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 0.5, 11, '#fff', 'center', 'bold');
  if (block > 0) {
    ctx.beginPath();
    ctx.arc(x - 14, y + h / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = C.block;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    text(ctx, String(block), x - 14, y + h / 2 + 0.5, 11, '#fff', 'center', 'bold');
  }
}

// Status pips under a creature: weak (blue down), vuln (red down), burn (fire).
export function drawStatuses(ctx, x, y, statuses) {
  const parts = [];
  if (statuses.weak > 0) parts.push({ icon: '▼', n: statuses.weak, color: '#6fa8dc', label: '虚弱' });
  if (statuses.vuln > 0) parts.push({ icon: '▼', n: statuses.vuln, color: '#e5484d', label: '易伤' });
  if (statuses.burn > 0) parts.push({ icon: '🔥', n: statuses.burn, color: C.ember, label: '灼烧' });
  if (statuses.strength > 0) parts.push({ icon: '▲', n: statuses.strength, color: '#f2b544', label: '力量' });
  let cx = x;
  for (const p of parts) {
    ctx.beginPath();
    ctx.arc(cx, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill();
    text(ctx, `${p.icon}${p.n}`, cx, y + 0.5, 10, p.color, 'center', 'bold');
    cx += 26;
  }
  return cx;
}

// Canvas-drawn creature: a stylised body per shape, always in its own colour.
export function drawEnemy(ctx, enemy, cx, cy, r, t) {
  const bob = Math.sin(t / 500 + cx) * 4;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = enemy.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;

  const body = (w, h) => { ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
  const eyes = (dx, dy, s = 6) => {
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.arc(sgn * dx, dy, s, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(sgn * dx, dy, s * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1a1024'; ctx.fill();
    }
  };

  switch (enemy.shape) {
    case 'rat':
      body(r * 0.9, r * 0.7);
      ctx.beginPath(); ctx.arc(-r * 0.6, -r * 0.55, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.6, -r * 0.55, r * 0.3, 0, Math.PI * 2); ctx.fill();
      eyes(r * 0.32, -r * 0.1);
      break;
    case 'bat':
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(-r * 0.5, -r * 0.9); ctx.lineTo(0, -r * 0.2);
      ctx.lineTo(r * 0.5, -r * 0.9); ctx.lineTo(r, 0); ctx.lineTo(0, r * 0.4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      body(r * 0.55, r * 0.5);
      eyes(r * 0.2, -r * 0.05, 5);
      break;
    case 'guard':
      roundRect(ctx, -r * 0.7, -r * 0.8, r * 1.4, r * 1.6, 10);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.32, 0, Math.PI * 2); ctx.fill();
      eyes(r * 0.3, -r * 0.15);
      break;
    case 'spider':
      body(r * 0.85, r * 0.6);
      ctx.strokeStyle = enemy.color; ctx.lineWidth = 4;
      for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(sgn * r * 0.6, -r * 0.2 + i * r * 0.25);
        ctx.lineTo(sgn * r * 1.3, -r * 0.5 + i * r * 0.35); ctx.stroke();
      }
      eyes(r * 0.3, -r * 0.1);
      break;
    case 'wisp':
      ctx.globalAlpha = 0.85;
      body(r * 0.8, r * 0.95);
      ctx.globalAlpha = 1;
      eyes(r * 0.28, -r * 0.1);
      break;
    case 'slime':
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.6);
      ctx.quadraticCurveTo(-r, -r * 0.7, 0, -r * 0.8);
      ctx.quadraticCurveTo(r, -r * 0.7, r * 0.9, r * 0.6);
      ctx.quadraticCurveTo(0, r * 0.9, -r * 0.9, r * 0.6);
      ctx.fill(); ctx.stroke();
      eyes(r * 0.3, -r * 0.1);
      break;
    case 'watcher':
      body(r * 0.6, r * 0.9);
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#e5484d'; ctx.fill();
      break;
    case 'brute':
      body(r * 1.0, r * 0.75);
      ctx.beginPath(); ctx.arc(0, -r * 0.6, r * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eyes(r * 0.18, -r * 0.6, 5);
      break;
    case 'crow':
      body(r * 0.7, r * 0.55);
      ctx.beginPath(); ctx.moveTo(r * 0.6, -r * 0.1); ctx.lineTo(r * 1.15, r * 0.05); ctx.lineTo(r * 0.6, r * 0.2); ctx.closePath();
      ctx.fillStyle = '#f2b544'; ctx.fill();
      eyes(r * 0.25, -r * 0.15, 5);
      break;
    case 'gargoyle':
      body(r * 0.8, r * 0.85);
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.7); ctx.lineTo(-r * 0.3, -r * 1.25); ctx.lineTo(-r * 0.1, -r * 0.7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.7); ctx.lineTo(r * 0.3, -r * 1.25); ctx.lineTo(r * 0.1, -r * 0.7); ctx.closePath(); ctx.fill();
      eyes(r * 0.3, -r * 0.1);
      break;
    case 'hound':
      body(r * 1.0, r * 0.7);
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.arc(sgn * r * 0.35, -r * 0.75, r * 0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(sgn * r * 0.35 - r * 0.12, -r * 0.75, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#e5484d'; ctx.fill(); ctx.fillStyle = enemy.color;
      }
      break;
    case 'colossus':
      roundRect(ctx, -r * 0.85, -r, r * 1.7, r * 2, 14);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * 0.6, r * 0.3, 0, Math.PI * 2); ctx.fill();
      eyes(r * 0.3, -r * 0.15);
      break;
    case 'witch':
      body(r * 0.7, r * 0.9);
      ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.6); ctx.lineTo(0, -r * 1.5); ctx.lineTo(r * 0.7, -r * 0.6); ctx.closePath();
      ctx.fillStyle = '#3d2b52'; ctx.fill(); ctx.stroke();
      eyes(r * 0.28, -r * 0.1);
      break;
    case 'warden':
      body(r * 0.9, r * 1.0);
      ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.8); ctx.lineTo(0, -r * 1.6); ctx.lineTo(r * 0.9, -r * 0.8); ctx.closePath();
      ctx.fillStyle = '#ffd54f'; ctx.fill();
      eyes(r * 0.32, -r * 0.15);
      ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd54f'; ctx.fill();
      break;
    default:
      body(r, r * 0.8);
      eyes(r * 0.3, -r * 0.1);
  }
  ctx.restore();

  // Elite / boss ring.
  if (enemy.elite || enemy.boss) {
    ctx.save();
    ctx.strokeStyle = enemy.boss ? C.gold : '#b388eb';
    ctx.lineWidth = enemy.boss ? 4 : 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.arc(cx, y, r + 14, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Name + HP bar under the creature.
  text(ctx, enemy.name, cx, cy + r + 26, 15, C.ink, 'center', 'bold');
  drawHpBar(ctx, cx - 55, cy + r + 38, 110, enemy.hp, enemy.maxHp, enemy.block);
  drawStatuses(ctx, cx - 24, cy + r + 68, { ...enemy.statuses, strength: enemy.strength });
}

// The intent bubble above an enemy: what it will do next.
export function drawIntent(ctx, enemy, cx, cy) {
  const label = intentText(enemy.intent);
  if (!label) return;
  ctx.save();
  ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(label).width + 24;
  const x = cx - w / 2;
  roundRect(ctx, x, cy, w, 30, 15);
  ctx.fillStyle = 'rgba(20,12,28,0.92)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = C.ember;
  ctx.stroke();
  text(ctx, label, cx, cy + 15.5, 15, '#ffd9a8', 'center', 'bold');
  ctx.restore();
}

export function drawPanel(ctx, x, y, w, h, fill = C.panel) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = C.panelEdge;
  ctx.stroke();
}

export function drawButton(ctx, x, y, w, h, label, id, opts = {}) {
  const hovered = isHover(id);
  const disabled = opts.disabled;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? '#3a3348' : hovered ? '#ff8a4d' : (opts.color ?? C.ember);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size ?? 17, disabled ? '#8d8d9e' : '#fff', 'center', 'bold');
  if (!disabled) reg(x, y, w, h, id, opts.data ?? null);
}

// The top status bar: floor, HP, gold, deck size, relics.
export function drawTopBar(ctx, run) {
  drawPanel(ctx, 0, 0, 1280, 46, 'rgba(24,17,40,0.95)');
  text(ctx, `烬塔 · 第 ${run.map.currentFloor} / 8 层`, 20, 24, 16, C.ink, 'left', 'bold');
  drawHpBar(ctx, 260, 16, 170, run.hp, run.maxHp);
  text(ctx, `🪙 ${run.gold}`, 470, 24, 16, C.gold, 'left', 'bold');
  text(ctx, `🂠 牌组 ${run.deck.length} 张`, 580, 24, 16, C.ink, 'left');
  let rx = 720;
  for (const id of run.relics) {
    text(ctx, relicIcon(id), rx, 24, 18, C.gold, 'left');
    rx += 30;
  }
  text(ctx, 'M 静音 · Esc 地图', 1230, 24, 13, C.faint, 'right');
}

function relicIcon(id) {
  return { pocketwatch: '🕰', emberCore: '🔥', mossBandage: '🌿', merchantSeal: '🏅', goldBeetle: '🪲', thornCharm: '🌵' }[id] ?? '✦';
}

export { CARD_HOVER_W, CARD_HOVER_H };
