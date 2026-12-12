// cards.js — every card in Ember Spire Deckbuilder.
// One job: the card catalogue. Effects are plain data (damage, block, draw,
// energy, statuses, powers) so combat.js can resolve any card without
// special-casing it; only the two conditional cards carry a `special` tag.

export const CARD_TYPES = { ATTACK: 'attack', SKILL: 'skill', POWER: 'power' };

export const RARITY = { STARTER: 'starter', COMMON: 'common', UNCOMMON: 'uncommon', RARE: 'rare' };

// Effect fields (all optional):
//   dmg, hits, all, pierce — damage; block; draw; energy; heal
//   apply: { weak, vuln, burn } on target (or all with all:true)
//   self: { strength, thorns } on the player
//   power: 'strength' | 'thorns' | 'emberHeart' | 'sturdy' — a lasting power
//   exhaust — the card leaves the run's combat after one play
//   special: 'execute' — costs 1 while the target is vulnerable
export const CARDS = {
  strike: {
    name: '打击', cost: 1, type: 'attack', rarity: 'starter',
    text: '造成 6 点伤害。', upText: '造成 9 点伤害。',
    effect: { dmg: 6 }, up: { dmg: 9 },
  },
  guard: {
    name: '防御', cost: 1, type: 'skill', rarity: 'starter',
    text: '获得 5 点格挡。', upText: '获得 8 点格挡。',
    effect: { block: 5 }, up: { block: 8 },
  },
  heavySlam: {
    name: '重劈', cost: 2, type: 'attack', rarity: 'common',
    text: '造成 12 点伤害。', upText: '造成 16 点伤害。',
    effect: { dmg: 12 }, up: { dmg: 16 },
  },
  flurry: {
    name: '连斩', cost: 1, type: 'attack', rarity: 'common',
    text: '造成 3 点伤害，共 3 次。', upText: '造成 4 点伤害，共 3 次。',
    effect: { dmg: 3, hits: 3 }, up: { dmg: 4 },
  },
  pierce: {
    name: '穿刺', cost: 1, type: 'attack', rarity: 'common',
    text: '造成 8 点伤害，无视格挡。', upText: '造成 11 点伤害，无视格挡。',
    effect: { dmg: 8, pierce: true }, up: { dmg: 11 },
  },
  ember: {
    name: '烬火', cost: 1, type: 'attack', rarity: 'common',
    text: '造成 4 点伤害，施加 3 层灼烧。', upText: '造成 6 点伤害，施加 4 层灼烧。',
    effect: { dmg: 4, apply: { burn: 3 } }, up: { dmg: 6, apply: { burn: 4 } },
  },
  cleave: {
    name: '横扫', cost: 1, type: 'attack', rarity: 'common',
    text: '对所有敌人造成 5 点伤害。', upText: '对所有敌人造成 8 点伤害。',
    effect: { dmg: 5, all: true }, up: { dmg: 8 },
  },
  bash: {
    name: '猛击', cost: 2, type: 'attack', rarity: 'common',
    text: '造成 9 点伤害，施加 2 层易伤。', upText: '造成 12 点伤害，施加 3 层易伤。',
    effect: { dmg: 9, apply: { vuln: 2 } }, up: { dmg: 12, apply: { vuln: 3 } },
  },
  thrust: {
    name: '突刺', cost: 0, type: 'attack', rarity: 'common',
    text: '造成 3 点伤害，抽 1 张牌。', upText: '造成 5 点伤害，抽 1 张牌。',
    effect: { dmg: 3, draw: 1 }, up: { dmg: 5 },
  },
  execute: {
    name: '处决', cost: 2, type: 'attack', rarity: 'uncommon',
    text: '造成 14 点伤害。目标易伤时只需 1 点能量。', upText: '造成 18 点伤害。目标易伤时只需 1 点能量。',
    effect: { dmg: 14 }, up: { dmg: 18 }, special: 'execute',
  },
  ironWall: {
    name: '铁壁', cost: 2, type: 'skill', rarity: 'common',
    text: '获得 11 点格挡。', upText: '获得 14 点格挡。',
    effect: { block: 11 }, up: { block: 14 },
  },
  dodge: {
    name: '闪避', cost: 1, type: 'skill', rarity: 'common',
    text: '获得 6 点格挡，抽 1 张牌。', upText: '获得 9 点格挡，抽 1 张牌。',
    effect: { block: 6, draw: 1 }, up: { block: 9 },
  },
  focus: {
    name: '凝神', cost: 1, type: 'skill', rarity: 'common',
    text: '抽 2 张牌。', upText: '抽 3 张牌。',
    effect: { draw: 2 }, up: { draw: 3 },
  },
  rally: {
    name: '集气', cost: 0, type: 'skill', rarity: 'uncommon',
    text: '获得 1 点能量。消耗。', upText: '获得 2 点能量。消耗。',
    effect: { energy: 1, exhaust: true }, up: { energy: 2 },
  },
  weakenCurse: {
    name: '虚弱咒', cost: 1, type: 'skill', rarity: 'common',
    text: '对目标施加 2 层虚弱。', upText: '对所有敌人施加 2 层虚弱。',
    effect: { apply: { weak: 2 } }, up: { all: true, apply: { weak: 2 } },
  },
  expose: {
    name: '破绽', cost: 1, type: 'skill', rarity: 'common',
    text: '对所有敌人施加 2 层易伤。', upText: '对所有敌人施加 3 层易伤。',
    effect: { apply: { vuln: 2 }, all: true }, up: { apply: { vuln: 3 } },
  },
  adrenaline: {
    name: '肾上腺素', cost: 0, type: 'skill', rarity: 'uncommon',
    text: '获得 2 点能量，抽 1 张牌。消耗。', upText: '获得 2 点能量，抽 2 张牌。消耗。',
    effect: { energy: 2, draw: 1, exhaust: true }, up: { draw: 2 },
  },
  secondWind: {
    name: '回气', cost: 1, type: 'skill', rarity: 'common',
    text: '获得 8 点格挡，恢复 3 点生命。', upText: '获得 11 点格挡，恢复 5 点生命。',
    effect: { block: 8, heal: 3 }, up: { block: 11, heal: 5 },
  },
  strengthUp: {
    name: '力量', cost: 1, type: 'power', rarity: 'uncommon',
    text: '获得 2 点力量。', upText: '获得 3 点力量。',
    effect: { power: 'strength', self: { strength: 2 } }, up: { self: { strength: 3 } },
  },
  thorns: {
    name: '荆棘甲', cost: 1, type: 'power', rarity: 'uncommon',
    text: '获得 4 点荆棘。', upText: '获得 6 点荆棘。',
    effect: { power: 'thorns', self: { thorns: 4 } }, up: { self: { thorns: 6 } },
  },
  emberHeart: {
    name: '烬心', cost: 2, type: 'power', rarity: 'rare',
    text: '每回合开始时获得 1 点能量。', upText: '每回合开始时获得 1 点能量，抽 1 张牌。',
    effect: { power: 'emberHeart' }, up: { power: 'emberHeart', draw: 1 },
  },
  sturdy: {
    name: '坚毅', cost: 1, type: 'power', rarity: 'uncommon',
    text: '每回合开始时获得 4 点格挡。', upText: '每回合开始时获得 7 点格挡。',
    effect: { power: 'sturdy', self: { sturdy: 4 } }, up: { self: { sturdy: 7 } },
  },
  bloodPrice: {
    name: '血价', cost: 0, type: 'skill', rarity: 'rare',
    text: '失去 4 点生命，抽 3 张牌，获得 1 点能量。', upText: '失去 3 点生命，抽 3 张牌，获得 1 点能量。',
    effect: { hpCost: 4, draw: 3, energy: 1 }, up: { hpCost: 3 },
  },
  flameWave: {
    name: '烈焰波', cost: 2, type: 'attack', rarity: 'rare',
    text: '对所有敌人造成 7 点伤害并施加 2 层灼烧。', upText: '对所有敌人造成 10 点伤害并施加 3 层灼烧。',
    effect: { dmg: 7, all: true, apply: { burn: 2 } }, up: { dmg: 10, apply: { burn: 3 } },
  },
};

// The starter deck: six strikes, four guards.
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 6; i++) deck.push({ id: 'strike', up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'guard', up: false });
  return deck;
}

// Resolve a card instance to its playable stats (upgrade merged in).
export function resolveCard(card) {
  const def = CARDS[card.id];
  if (!def) return null;
  const eff = { ...def.effect, ...(card.up ? def.up : {}) };
  // `up` may override only part of `apply`; merge nested apply objects.
  if (def.effect.apply && def.up && def.up.apply) {
    eff.apply = { ...def.effect.apply, ...def.up.apply };
  }
  return {
    id: card.id,
    name: def.name + (card.up ? '+' : ''),
    cost: def.cost,
    type: def.type,
    rarity: def.rarity,
    text: card.up ? def.upText : def.text,
    effect: eff,
    special: def.special ?? null,
  };
}

// Effective cost, honouring the execute discount.
export function cardCost(card, target) {
  const resolved = resolveCard(card);
  if (resolved.special === 'execute' && target && (target.statuses.vuln ?? 0) > 0) return 1;
  return resolved.cost;
}

// The reward pool: everything except starters, weighted by rarity.
export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}

export function rarityOf(id) {
  return CARDS[id].rarity;
}
