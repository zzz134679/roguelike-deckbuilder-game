// relics.js — the relics of Ember Spire Deckbuilder.
// One job: the relic catalogue and what each one does. Relics are passive:
// elites and treasure chests grant them, and combat.js / state.js apply them.

export const RELICS = {
  pocketwatch: {
    name: '旧怀表', icon: '🕰',
    text: '获得时上限生命 +8，并恢复 8 点生命。',
    onPickup(run) { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 8); },
  },
  emberCore: {
    name: '烬火核心', icon: '🔥',
    text: '每场战斗的第一回合获得 1 点额外能量。',
  },
  mossBandage: {
    name: '苔藓绷带', icon: '🌿',
    text: '每场战斗胜利后恢复 6 点生命。',
    onCombatWin(run) { run.hp = Math.min(run.maxHp, run.hp + 6); },
  },
  merchantSeal: {
    name: '商人徽章', icon: '🏅',
    text: '商店价格降低 20%。',
  },
  goldBeetle: {
    name: '金甲虫', icon: '🪲',
    text: '战斗奖励金币 +25%。',
  },
  thornCharm: {
    name: '棘刺护符', icon: '🌵',
    text: '每场战斗开始时获得 3 点荆棘。',
  },
};

export const RELIC_IDS = Object.keys(RELICS);

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function shopDiscount(run) {
  return hasRelic(run, 'merchantSeal') ? 0.8 : 1;
}

export function goldMultiplier(run) {
  return hasRelic(run, 'goldBeetle') ? 1.25 : 1;
}

// Apply on-pickup effects and record the relic.
export function grantRelic(run, id) {
  if (run.relics.includes(id)) return false;
  run.relics.push(id);
  const def = RELICS[id];
  if (def.onPickup) def.onPickup(run);
  return true;
}
