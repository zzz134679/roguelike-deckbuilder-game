// input.js — mouse and keyboard for Ember Spire Deckbuilder.
// One job: translate browser events into game actions. It only reads the
// click registry (ui.js) and forwards ids to the handlers main.js provides.

import { hitAt, updateHover } from './ui.js';

export function bindInput(canvas, handlers) {
  function scalePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = scalePos(e);
    updateHover(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = scalePos(e);
    const hit = hitAt(p.x, p.y);
    if (hit) handlers.onClick(hit.id, hit.data);
    else handlers.onClick(null, null);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    handlers.onKey(e.key);
  });
}
