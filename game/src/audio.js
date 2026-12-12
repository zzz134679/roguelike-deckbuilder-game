// audio.js — synthesized sound effects for Ember Spire Deckbuilder.
// One job: WebAudio bleeps (no audio files, no network). M toggles mute.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.08); },
  playCard() { tone(520, 0.09, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.1, 0.05); },
  hit() { tone(180, 0.12, 'square', 0.1); tone(90, 0.15, 'sawtooth', 0.08, 0.02); },
  block() { tone(300, 0.08, 'sine', 0.1); },
  coin() { tone(990, 0.07, 'sine', 0.1); tone(1320, 0.12, 'sine', 0.1, 0.06); },
  draw() { tone(440, 0.05, 'triangle', 0.06); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.11)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'sine', 0.11, i * 0.14)); },
  heal() { tone(523, 0.15, 'sine', 0.1); tone(784, 0.2, 'sine', 0.09, 0.08); },
  relic() { tone(784, 0.1, 'triangle', 0.1); tone(1047, 0.18, 'triangle', 0.1, 0.07); },
};
