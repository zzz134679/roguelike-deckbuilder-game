// enemies.js — every foe in Ember Spire Deckbuilder.
// One job: enemy definitions and intent choice. A move is plain data
// ({kind, dmg, hits, block, status, value}); combat.js resolves it.
// Intents are always visible before the enemy acts, so the player can plan.

// Move kinds:
//   attack {dmg, hits} · block {block} · buff {stat:'strength', value}
//   debuff {status:'weak'|'vuln'|'burn', value}
//   attackDebuff {dmg, hits?, status, value} · attackBlock {dmg, block}
export const ENEMIES = {
  ashRat: {
    name: '灰鼠', hp: [12, 16], color: '#8d8d9e', shape: 'rat',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 4 } },
      { w: 2, move: { kind: 'attack', dmg: 6 } },
    ],
  },
  emberBat: {
    name: '烬蝠', hp: [10, 14], color: '#c96a3b', shape: 'bat',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 3, hits: 2 } },
      { w: 2, move: { kind: 'debuff', status: 'weak', value: 1 } },
    ],
  },
  rustGuard: {
    name: '锈甲兵', hp: [20, 26], color: '#7d8a99', shape: 'guard',
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 6 } },
      { w: 2, move: { kind: 'block', block: 8 } },
      { w: 1, move: { kind: 'attackBlock', dmg: 4, block: 6 } },
    ],
  },
  spireSpider: {
    name: '塔蛛', hp: [16, 20], color: '#9a6bc9', shape: 'spider',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 5 } },
      { w: 2, move: { kind: 'attackDebuff', dmg: 3, status: 'vuln', value: 1 } },
    ],
  },
  mistWisp: {
    name: '雾灵', hp: [14, 18], color: '#8fd0e8', shape: 'wisp',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 4 } },
      { w: 2, move: { kind: 'buff', stat: 'strength', value: 2 } },
    ],
  },
  lavaSlime: {
    name: '熔岩史莱姆', hp: [24, 30], color: '#e85d3d', shape: 'slime',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 7 } },
      { w: 2, move: { kind: 'attackBlock', dmg: 5, block: 7 } },
    ],
  },
  nightWatcher: {
    name: '守夜人', hp: [22, 28], color: '#5d6bc9', shape: 'watcher',
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 8 } },
      { w: 2, move: { kind: 'attackDebuff', dmg: 5, status: 'weak', value: 1 } },
      { w: 1, move: { kind: 'block', block: 10 } },
    ],
  },
  chainBrute: {
    name: '链锤手', hp: [28, 34], color: '#b3543f', shape: 'brute',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 10 } },
      { w: 2, move: { kind: 'attack', dmg: 6, hits: 2 } },
    ],
  },
  emberCrow: {
    name: '烬鸦', hp: [18, 22], color: '#3d3d4d', shape: 'crow',
    moves: [
      { w: 3, move: { kind: 'attack', dmg: 3, hits: 3 } },
      { w: 2, move: { kind: 'attackDebuff', dmg: 4, status: 'burn', value: 2 } },
    ],
  },
  gargoyle: {
    name: '石像鬼', hp: [30, 36], color: '#6e6e7d', shape: 'gargoyle',
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 9 } },
      { w: 2, move: { kind: 'block', block: 12 } },
      { w: 1, move: { kind: 'attackBlock', dmg: 6, block: 8 } },
    ],
  },
  // Elites (drop a relic).
  twoHeadedHound: {
    name: '双头犬', hp: [48, 48], color: '#a33327', shape: 'hound', elite: true,
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 8 } },
      { w: 2, move: { kind: 'attack', dmg: 6, hits: 2 } },
      { w: 1, move: { kind: 'buff', stat: 'strength', value: 3 } },
    ],
  },
  moltenColossus: {
    name: '熔火巨像', hp: [60, 60], color: '#d35400', shape: 'colossus', elite: true,
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 12 } },
      { w: 2, move: { kind: 'attackBlock', dmg: 8, block: 15 } },
      { w: 1, move: { kind: 'buff', stat: 'strength', value: 2 } },
    ],
  },
  mistweaver: {
    name: '织雾女巫', hp: [44, 44], color: '#7a4fa3', shape: 'witch', elite: true,
    moves: [
      { w: 2, move: { kind: 'attackDebuff', dmg: 7, status: 'vuln', value: 2 } },
      { w: 2, move: { kind: 'attack', dmg: 5, hits: 2 } },
      { w: 1, move: { kind: 'attackDebuff', dmg: 4, status: 'weak', value: 2 } },
    ],
  },
  // The boss of floor 8.
  ashenWarden: {
    name: '守塔者', hp: [85, 85], color: '#ff7a3c', shape: 'warden', boss: true,
    moves: [
      { w: 2, move: { kind: 'attack', dmg: 12 } },
      { w: 2, move: { kind: 'attackBlock', dmg: 9, block: 10 } },
      { w: 1, move: { kind: 'buff', stat: 'strength', value: 3 } },
      { w: 1, move: { kind: 'attack', dmg: 7, hits: 2 } },
    ],
  },
};

// Which enemies can appear in a normal fight on each stretch of the climb.
const NORMAL_POOL_EARLY = ['ashRat', 'emberBat', 'spireSpider', 'mistWisp'];
const NORMAL_POOL_MID = ['rustGuard', 'lavaSlime', 'nightWatcher', 'emberCrow', 'spireSpider', 'mistWisp'];
const NORMAL_POOL_LATE = ['chainBrute', 'gargoyle', 'nightWatcher', 'lavaSlime', 'emberCrow'];
const ELITE_POOL = ['twoHeadedHound', 'moltenColossus', 'mistweaver'];

export function pickEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['ashenWarden'];
  if (kind === 'elite') return [choice(rng, ELITE_POOL)];
  const pool = floor <= 2 ? NORMAL_POOL_EARLY : floor <= 5 ? NORMAL_POOL_MID : NORMAL_POOL_LATE;
  const count = floor >= 4 && rng() < 0.45 ? 2 : 1;
  const ids = [];
  const used = new Set();
  while (ids.length < count) {
    const id = choice(rng, pool);
    if (used.has(id) && pool.length > count) continue;
    used.add(id);
    ids.push(id);
  }
  return ids;
}

function choice(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Make a live enemy instance from its definition.
export function makeEnemy(id, rng) {
  const def = ENEMIES[id];
  const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1));
  return {
    id,
    name: def.name,
    color: def.color,
    shape: def.shape,
    elite: !!def.elite,
    boss: !!def.boss,
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    statuses: { weak: 0, vuln: 0, burn: 0 },
    intent: null,
    moveHistory: [],
  };
}

// Choose this enemy's next intent: weighted pick, never repeating the same
// move twice in a row when there is an alternative.
export function chooseIntent(rng, enemy) {
  const def = ENEMIES[enemy.id];
  const moves = def.moves;
  const total = moves.reduce((s, m) => s + m.w, 0);
  let pick = rng() * total;
  let chosen = moves[moves.length - 1].move;
  for (const m of moves) {
    pick -= m.w;
    if (pick <= 0) { chosen = m.move; break; }
  }
  const last = enemy.moveHistory[enemy.moveHistory.length - 1];
  if (moves.length > 1 && last && JSON.stringify(last) === JSON.stringify(chosen)) {
    const alt = moves.find((m) => JSON.stringify(m.move) !== JSON.stringify(chosen));
    if (alt) chosen = alt.move;
  }
  enemy.moveHistory.push(chosen);
  enemy.intent = { ...chosen };
  return enemy.intent;
}

// Human-readable intent line for the canvas ("⚔ 12" / "🛡 10" / "↑ 力量+3").
export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ ${intent.dmg}${intent.hits > 1 ? '×' + intent.hits : ''}`;
    case 'block': return `🛡 ${intent.block}`;
    case 'buff': return `▲ 力量+${intent.value}`;
    case 'debuff': return intent.status === 'weak' ? `▼ 虚弱 ${intent.value}` : intent.status === 'vuln' ? `▼ 易伤 ${intent.value}` : `🔥 灼烧 ${intent.value}`;
    case 'attackDebuff': {
      const s = intent.status === 'weak' ? '虚弱' : intent.status === 'vuln' ? '易伤' : '灼烧';
      return `⚔ ${intent.dmg}${intent.hits > 1 ? '×' + intent.hits : ''} + ${s} ${intent.value}`;
    }
    case 'attackBlock': return `⚔ ${intent.dmg} 🛡 ${intent.block}`;
    default: return '';
  }
}
