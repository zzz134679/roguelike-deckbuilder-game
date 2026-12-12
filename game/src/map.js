// map.js — the eight-floor branching map of Ember Spire Deckbuilder.
// One job: generate the node graph the player climbs, and answer which nodes
// can be reached next. Floors 1..7 hold three nodes each; floor 8 is the boss.

import { choice, randInt } from './random.js';
import { RUN } from './config.js';

export const NODE_TYPES = {
  battle: { label: '战斗', icon: '⚔' },
  elite: { label: '精英', icon: '💀' },
  rest: { label: '篝火', icon: '🔥' },
  shop: { label: '商店', icon: '🛒' },
  event: { label: '事件', icon: '?' },
  treasure: { label: '宝箱', icon: '🎁' },
  boss: { label: '守塔者', icon: '👑' },
};

function pickType(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === RUN.restFloor) return 'rest';
  const roll = rng();
  if (roll < 0.38) return 'battle';
  if (roll < 0.53) return 'elite';
  if (roll < 0.68) return 'rest';
  if (roll < 0.82) return 'shop';
  if (roll < 0.92) return 'event';
  return 'treasure';
}

// Build the map: nodes[floor][col] with `next` lists of node ids.
// Every node on a floor connects to 1-2 nodes on the next floor, and every
// node (except floor 1) has at least one incoming edge.
export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f <= RUN.floors; f++) {
    const count = f === RUN.bossFloor ? 1 : RUN.nodesPerFloor;
    const nodes = [];
    for (let c = 0; c < count; c++) {
      nodes.push({
        id: `f${f}n${c}`,
        floor: f,
        col: c,
        type: f === RUN.bossFloor ? 'boss' : pickType(rng, f),
        next: [],
        visited: false,
        available: f === 1,
      });
    }
    floors.push(nodes);
  }
  // Connect floors: each node links to a nearby column next floor.
  for (let f = 0; f < RUN.floors - 1; f++) {
    const cur = floors[f];
    const nxt = floors[f + 1];
    for (const node of cur) {
      const target = Math.min(nxt.length - 1, Math.max(0, node.col + randInt(rng, -1, 1)));
      node.next.push(nxt[target].id);
      if (nxt.length > 1 && rng() < 0.5) {
        const other = (target + (rng() < 0.5 ? 1 : -1) + nxt.length) % nxt.length;
        if (!node.next.includes(nxt[other].id)) node.next.push(nxt[other].id);
      }
    }
    // Guarantee every next-floor node is reachable from somewhere.
    for (const node of nxt) {
      const hasIncoming = cur.some((n) => n.next.includes(node.id));
      if (!hasIncoming) {
        const from = choice(rng, cur);
        from.next.push(node.id);
      }
    }
  }
  return { floors, currentFloor: 1 };
}

export function nodeById(map, id) {
  for (const floor of map.floors) {
    for (const node of floor) if (node.id === id) return node;
  }
  return null;
}

// After entering a node, mark the next floor's reachable nodes available.
export function advanceMap(map, nodeId) {
  const node = nodeById(map, nodeId);
  if (!node) return;
  node.visited = true;
  node.available = false;
  for (const floor of map.floors) {
    for (const n of floor) n.available = false;
  }
  for (const nextId of node.next) {
    const next = nodeById(map, nextId);
    if (next) next.available = true;
  }
  map.currentFloor = node.floor + 1;
}

export function availableNodes(map) {
  const out = [];
  for (const floor of map.floors) {
    for (const node of floor) if (node.available) out.push(node);
  }
  return out;
}
