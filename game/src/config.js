// config.js — tuning and palette for Ember Spire Deckbuilder.
// One job: every number and colour the rest of the game reads.

export const W = 1280;
export const H = 720;

export const PLAYER = {
  maxHp: 70,
  startGold: 60,
  baseEnergy: 3,
  drawPerTurn: 5,
  handLimit: 10,
};

export const RUN = {
  floors: 8,
  nodesPerFloor: 3,
  bossFloor: 8,
  restFloor: 7,
  eliteRelicChance: 1,
  combatGoldMin: 18,
  combatGoldMax: 32,
  eliteGoldMin: 35,
  eliteGoldMax: 55,
  bossGold: 100,
};

export const SHOP = {
  cardPriceMin: 45,
  cardPriceMax: 75,
  removePrice: 75,
  healPrice: 35,
  healAmount: 12,
};

export const REST = {
  healFraction: 0.3,
};

// Palette: ember warm against deep tower night.
export const C = {
  bg: '#14101d',
  bg2: '#1d1530',
  panel: '#241b38',
  panelEdge: '#4a3566',
  ink: '#f2e8d5',
  dim: '#b9a98c',
  faint: '#7d7391',
  gold: '#f2b544',
  ember: '#ff7a3c',
  emberDeep: '#c93b1e',
  blood: '#e5484d',
  hpGreen: '#58c472',
  block: '#6fa8dc',
  energy: '#4fc3f7',
  poison: '#9ccc65',
  cardBg: '#2b2140',
  cardEdge: '#6b5288',
  cardAttack: '#a33327',
  cardSkill: '#2f6db3',
  cardPower: '#7a4fa3',
  nodeBattle: '#e5484d',
  nodeElite: '#b388eb',
  nodeRest: '#58c472',
  nodeShop: '#f2b544',
  nodeEvent: '#4fc3f7',
  nodeTreasure: '#ffd54f',
  nodeBoss: '#ff7a3c',
};

export const CARD_W = 150;
export const CARD_H = 200;
export const CARD_HOVER_W = 180;
export const CARD_HOVER_H = 240;
