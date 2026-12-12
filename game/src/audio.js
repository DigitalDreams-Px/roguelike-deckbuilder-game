// Inkfall Archive — tiny WebAudio synth. No audio files: every sound is
// an oscillator envelope, so the game stays a handful of text files.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain || 0.08, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, delay) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain || 0.06, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.05, 760); },
  attack() { noiseBurst(0.12, 0.09); tone(180, 0.14, 'sawtooth', 0.05, 70); },
  heavy() { noiseBurst(0.2, 0.13); tone(110, 0.28, 'sawtooth', 0.09, 45); },
  block() { tone(300, 0.12, 'square', 0.035, 210); },
  ink() { tone(880, 0.22, 'sine', 0.05, 330); },
  heal() { tone(523, 0.18, 'sine', 0.05); tone(784, 0.24, 'sine', 0.05, null, 0.09); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.07, 110); },
  gold() { tone(1320, 0.08, 'square', 0.03); tone(1760, 0.12, 'square', 0.03, null, 0.06); },
  draw() { noiseBurst(0.05, 0.025); },
  turn() { tone(392, 0.12, 'triangle', 0.045); tone(523, 0.14, 'triangle', 0.045, null, 0.08); },
  die() { tone(440, 0.4, 'triangle', 0.07, 110); noiseBurst(0.3, 0.05, 0.05); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.06, null, i * 0.13));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.06, null, i * 0.17));
  },
  click() { tone(700, 0.05, 'triangle', 0.03, 900); },
  relic() {
    [784, 988, 1175].forEach((f, i) => tone(f, 0.26, 'sine', 0.055, null, i * 0.1));
  },
};
