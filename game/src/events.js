// events.js — the roadside events of Ember Spire Deckbuilder.
// One job: the three random events and their choices. Each choice applies its
// effect to the run and returns the line the game shows afterwards.

import { choice, sampleN } from './random.js';
import { CARDS, rewardPool } from './cards.js';
import { RELIC_IDS } from './relics.js';

export const EVENTS = {
  rustAltar: {
    title: '锈蚀祭坛',
    text: '一座生锈的祭坛上放着一柄旧剑。祭坛低语：以血换锋。',
    choices: [
      {
        label: '献上 6 点上限生命，取走祭坛之剑',
        apply(run) {
          run.maxHp = Math.max(1, run.maxHp - 6);
          run.hp = Math.min(run.hp, run.maxHp);
          const rares = rewardPool().filter((id) => CARDS[id].rarity === 'rare');
          const id = choice(run.rng, rares);
          run.deck.push({ id, up: false });
          return `你献上鲜血，祭坛赐予你「${CARDS[id].name}」。`;
        },
      },
      { label: '转身离开', apply() { return '你没有理会祭坛的低语。'; } },
    ],
  },
  wanderingMerchant: {
    title: '流浪商人',
    text: '一个背着大包的商人拦住你：“遗物，童叟无欺，只要 40 金。”',
    choices: [
      {
        label: '付 40 金买一件遗物',
        can(run) { return run.gold >= 40; },
        apply(run) {
          run.gold -= 40;
          const missing = RELIC_IDS.filter((id) => !run.relics.includes(id));
          if (!missing.length) return '商人摊开空空的口袋，耸了耸肩。';
          const id = choice(run.rng, missing);
          run.relics.push(id);
          return `商人递给你一件「${RELICS_NAME(id)}」。`;
        },
      },
      { label: '离开', apply() { return '商人挥挥手，消失在雾里。'; } },
    ],
  },
  oldMural: {
    title: '古老壁画',
    text: '墙上绘着登塔者的壁画。画中人伸出手，掌心是一枚金币。',
    choices: [
      {
        label: '取走壁画后的暗格金币（+25 金）',
        apply(run) { run.gold += 25; return '暗格里躺着 25 枚旧金币。'; },
      },
      {
        label: '在壁画前歇息（恢复 10 点生命）',
        apply(run) {
          run.hp = Math.min(run.maxHp, run.hp + 10);
          return '壁画前的暖意让你恢复了 10 点生命。';
        },
      },
    ],
  },
};

function RELICS_NAME(id) {
  // Lazy import target kept local to avoid a cycle: relics.js never imports events.
  return { pocketwatch: '旧怀表', emberCore: '烬火核心', mossBandage: '苔藓绷带', merchantSeal: '商人徽章', goldBeetle: '金甲虫', thornCharm: '棘刺护符' }[id] ?? id;
}

export function pickEvent(rng) {
  const ids = Object.keys(EVENTS);
  return ids[Math.floor(rng() * ids.length)];
}
