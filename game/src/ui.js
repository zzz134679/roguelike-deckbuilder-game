// ui.js — the click registry for Ember Spire Deckbuilder.
// One job: every frame the renderers register the rectangles they drew as
// clickable with an id; input.js asks this registry what a click hit.
// Hover state lives here too, so cards can grow under the mouse.

export const ui = {
  hot: [],
  hover: null,
  mouse: { x: -1, y: -1 },
};

export function beginFrame() {
  ui.hot = [];
}

export function reg(x, y, w, h, id, data = null) {
  ui.hot.push({ x, y, w, h, id, data });
}

export function hitAt(x, y) {
  for (let i = ui.hot.length - 1; i >= 0; i--) {
    const r = ui.hot[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

export function isHover(id) {
  return ui.hover === id;
}

export function updateHover(x, y) {
  ui.mouse.x = x;
  ui.mouse.y = y;
  const hit = hitAt(x, y);
  ui.hover = hit ? hit.id : null;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxW, lineH, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const chars = [...str];
  let line = '';
  let cy = y;
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = ch;
      cy += lineH;
    } else {
      line += ch;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}
