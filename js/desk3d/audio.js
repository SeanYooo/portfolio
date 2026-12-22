/*
 * audio.js
 * --------
 * Every sound is synthesized with the Web Audio API: no audio files, no
 * licenses to track, and nothing to download.
 *
 * - Guitar: Karplus-Strong plucked string. Start with a burst of noise,
 *   feed it through a short delay line whose length sets the pitch, and
 *   average neighboring samples each pass so it decays like a real string.
 * - Keyboard: short filtered noise "clack" plus a low sine "thock",
 *   tuned to sound creamy rather than clicky.
 * - Paper and pages: band-passed noise with a quick envelope.
 * - Ambience: very quiet low room tone and the odd bird outside.
 *
 * Sound is off until the visitor turns it on (browsers also block audio
 * until a user gesture). The choice is saved in localStorage.
 */

let ctx = null, master = null, ambient = null, enabled = false;

export function isOn() { return enabled; }

export function setOn(on) {
  enabled = on;
  try { localStorage.setItem("sound", on ? "on" : "off"); } catch (_) {}
  if (on) { ensure(); ctx.resume(); startAmbient(); }
  else if (ctx) { stopAmbient(); }
}

export function savedPreference() {
  try { return localStorage.getItem("sound") === "on"; } catch (_) { return false; }
}

/** Go quiet while the visitor is outside the room, without changing their
 *  saved choice. */
export function pause() { if (ctx) ctx.suspend(); }
export function resume() { if (ctx && enabled) ctx.resume(); }

function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
}

function noiseBuffer(seconds, color = "white") {
  const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (color === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return buf;
}

/* ---------------- guitar ---------------- */

function pluck(freq, when, gain = 0.35, decay = 0.996) {
  const sr = ctx.sampleRate, dur = 2.8, len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
  const N = Math.round(sr / freq), line = new Float32Array(N);
  for (let i = 0; i < N; i++) line[i] = Math.random() * 2 - 1;      // the "pluck"
  for (let i = 0, p = 0; i < len; i++) {
    const next = (p + 1) % N;
    const v = decay * 0.5 * (line[p] + line[next]);                 // average = low-pass = decay
    out[i] = line[p]; line[p] = v; p = next;
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = gain;
  const tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 3200;
  src.connect(tone).connect(g).connect(master); src.start(when);
}

export function chord() {
  if (!enabled) return;
  // G major, open position: G2 B2 D3 G3 B3 G4, strummed downward
  const notes = [98.0, 123.47, 146.83, 196.0, 246.94, 392.0];
  const t = ctx.currentTime + 0.02;
  notes.forEach((f, i) => pluck(f, t + i * 0.028, 0.28 - i * 0.02));
}

/* ---------------- keyboard ---------------- */

function keyClick(when, pitch = 1) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.04);
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800 * pitch; bp.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.12, when + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
  n.connect(bp).connect(g).connect(master); n.start(when);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(190 * pitch, when); o.frequency.exponentialRampToValueAtTime(90, when + 0.05);
  const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, when); og.gain.exponentialRampToValueAtTime(0.18, when + 0.003); og.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
  o.connect(og).connect(master); o.start(when); o.stop(when + 0.08);
}

export function typing(count = 7) {
  if (!enabled) return;
  let t = ctx.currentTime + 0.02;
  for (let i = 0; i < count; i++) { keyClick(t, 0.9 + Math.random() * 0.25); t += 0.06 + Math.random() * 0.07; }
}

/* ---------------- paper, taps, switches ---------------- */

function swish(dur, freq, q, peak, when = ctx.currentTime + 0.01) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuffer(dur + 0.05);
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(freq, when); bp.frequency.linearRampToValueAtTime(freq * 1.8, when + dur); bp.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(peak, when + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  n.connect(bp).connect(g).connect(master); n.start(when);
}

export function page() { if (enabled) { swish(0.28, 1400, 0.7, 0.16); } }
export function paper() { if (enabled) { swish(0.12, 2600, 1.4, 0.1); swish(0.1, 3400, 1.4, 0.07, ctx.currentTime + 0.09); } }

export function tap() {
  if (!enabled) return;
  const t = ctx.currentTime + 0.01, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.25);
}

export function click() {
  if (!enabled) return;
  const t = ctx.currentTime + 0.01;
  keyClick(t, 1.6); keyClick(t + 0.05, 1.2);
}

export function open() { if (enabled) swish(0.18, 900, 0.8, 0.05); }

/* ---------------- ambience ---------------- */

function startAmbient() {
  if (ambient) return;
  const tone = ctx.createBufferSource(); tone.buffer = noiseBuffer(4, "brown"); tone.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2);
  tone.connect(lp).connect(g).connect(master); tone.start();
  const timer = setInterval(() => { if (Math.random() < 0.5) bird(); }, 7000);
  ambient = { tone, g, timer };
}

function stopAmbient() {
  if (!ambient) return;
  const { tone, g, timer } = ambient; ambient = null;
  clearInterval(timer);
  g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
  tone.stop(ctx.currentTime + 0.6);
}

function bird() {
  if (!enabled || ctx.state !== "running") return;
  let t = ctx.currentTime + 0.05;
  const chirps = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1400;
  for (let i = 0; i < chirps; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    pan.pan.value = -0.6;                                   // from the window, on the left
    o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g).connect(pan).connect(master); o.start(t); o.stop(t + 0.1);
    t += 0.12 + Math.random() * 0.08;
  }
}
