/*
 * strings.js: a guitar and a bass you can play on the front page.
 * Press a string, strum them all, or drag across them with a mouse. It holds
 * the site's only plucked string, so the guitar in the 3D room uses it too.
 *
 * Nothing sounds until the visitor touches a string.
 */

/** Karplus-Strong: a burst of noise runs through a short loop whose length
 *  sets the pitch, and averaging neighbors on each pass makes it decay. */
export function pluck(ctx, out, freq, when, gain = 0.35, decay = 0.996) {
  const sr = ctx.sampleRate, dur = 2.8, len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr), data = buf.getChannelData(0);
  const N = Math.round(sr / freq), line = new Float32Array(N);
  for (let i = 0; i < N; i++) line[i] = Math.random() * 2 - 1;      // the "pluck"
  for (let i = 0, p = 0; i < len; i++) {
    const next = (p + 1) % N;
    const v = decay * 0.5 * (line[p] + line[next]);                 // average = low-pass = decay
    data[i] = line[p]; line[p] = v; p = next;
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = gain;
  const tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 3200;
  src.connect(tone).connect(g).connect(out); src.start(when);
}

// Standard tuning, thickest string first: [name, hertz].
const TUNING = {
  Guitar: [["E", 82.41], ["A", 110], ["D", 146.83], ["G", 196], ["B", 246.94], ["E", 329.63]],
  Bass: [["E", 41.2], ["A", 55], ["D", 73.42], ["G", 98]],
};
const NS = "http://www.w3.org/2000/svg", W = 1000;
let ctx = null, out = null;

export function mount(host, { h, still, says }) {
  let strings = [], raf = 0, last = null;
  const line = says ? h("p", { class: "strings__says", "aria-live": "polite" }) : null;   // a line about each instrument
  const neck = h("div", { class: "strings__neck" });
  const tabs = Object.keys(TUNING).map((name) => {
    const b = h("button", { type: "button", class: "strings__tab" }, name);
    b.addEventListener("click", () => tune(name));
    return b;
  });

  function sound(s) {
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination); }
      // Wait until it's really running, or the notes pile up and all sound later.
      ctx.resume().then(() => pluck(ctx, out, s.hz, ctx.currentTime + 0.005, 0.3, s.hz < 100 ? 0.993 : 0.996));
    } catch (_) { /* no Web Audio: the string still moves */ }
  }
  function play(s, x = 0.5) {
    sound(s);
    s.amp = 9; s.x = Math.min(0.9, Math.max(0.1, x)); s.t = 0;
    if (still) { s.row.classList.add("is-lit"); setTimeout(() => s.row.classList.remove("is-lit"), 250); return; }
    if (!raf) { let was = performance.now(); raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(0.033, (now - was) / 1000); was = now; let busy = false;
      for (const k of strings) if (k.amp) {
        k.t += dt; k.amp *= Math.exp(-3.2 * dt); if (k.amp < 0.15) k.amp = 0; else busy = true;
        const y = 22 + k.amp * Math.cos(k.t * (34 + k.i * 7));
        k.path.setAttribute("d", `M0 22Q${W * k.x} ${2 * y - 22} ${W} 22`);
      }
      raf = busy ? requestAnimationFrame(step) : 0;
    }); }
  }

  function tune(name) {
    tabs.forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === name)));
    if (line) line.textContent = says[name];
    strings = TUNING[name].map(([note, hz], i, all) => {
      const path = document.createElementNS(NS, "path"), svg = document.createElementNS(NS, "svg");
      path.setAttribute("d", `M0 22L${W} 22`); path.setAttribute("stroke-width", (name === "Bass" ? 6 : 4) - i * (name === "Bass" ? 0.9 : 0.55));
      svg.setAttribute("viewBox", `0 0 ${W} 44`); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true"); svg.append(path);
      const row = h("button", { type: "button", class: "strings__row", "aria-label": `${name}, ${note} string, ${i + 1} of ${all.length}` }, h("span", { "aria-hidden": "true" }, note), svg);
      const s = { row, path, hz, i, amp: 0, x: 0.5, t: 0 };
      row.addEventListener("click", (e) => { if (!e.detail || touch) play(s); });   // a tap, the keyboard, a screen reader; the mouse is handled below
      return s;
    });
    neck.replaceChildren(...strings.map((s) => s.row).reverse());   // thickest at the bottom, the way a player looks down at it
  }

  // Dragging the mouse plays every string it passes over. A finger doesn't
  // drag: it has to be able to scroll the page past the strings.
  const under = (e) => {
    const r = neck.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    return [strings.find((s) => { const b = s.row.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; }), x];
  };
  let down = false, touch = false;
  neck.addEventListener("pointerdown", (e) => { touch = e.pointerType === "touch"; if (e.button || touch) return; down = true; const [s, x] = under(e); last = s; if (s) play(s, x); });
  neck.addEventListener("pointermove", (e) => {
    if (!down) return; const [s, x] = under(e);
    if (!s || s === last) return;
    // A fast strum can skip strings between two events, so play those as well.
    const from = last ? last.i : s.i, way = Math.sign(s.i - from) || 1;
    for (let i = last ? from + way : s.i; ; i += way) { play(strings[i], x); if (i === s.i) break; }
    last = s;
  });
  for (const t of ["pointerup", "pointercancel"]) window.addEventListener(t, () => { down = false; last = null; });

  const strum = h("button", { type: "button", class: "strings__tab strings__strum" }, "Strum");
  strum.addEventListener("click", () => strings.forEach((s, i) => setTimeout(() => play(s, 0.7), i * 35)));
  host.replaceChildren(h("div", { class: "strings__tabs" }, h("div", { role: "group", "aria-label": "Instrument" }, tabs), strum), neck, ...(line ? [line] : []));
  tune("Guitar");
}
