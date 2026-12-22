/*
 * booth.js: the PHOTOSYNTHESIS demo.
 * Pick four of six shots and the strip is composited the way the real booth
 * does it: base, photos, then an overlay on top. Slot sizes are the real ones
 * (a 1600 x 4800 canvas), drawn here at a quarter of that. The frames were
 * drawn for this page; the event frames stay in the booth itself.
 */
import { pose, drawShot } from "./flowers.js";

const K = 0.25, W = 1600 * K, H = 4800 * K;
const SLOT = { w: 1350 * K, h: 1007 * K, x: 125 * K, y: 510 * K, gap: 35 * K };
const slotY = (i) => SLOT.y + i * (SLOT.h + SLOT.gap);

const title = (g, color, font) => { g.fillStyle = color; g.textAlign = "center"; g.font = font; g.fillText("PHOTOSYNTHESIS", W / 2, 84); };
const FRAMES = [
  {
    name: "Golden hour", chip: "#F6B655",
    base(g) {
      const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, "#FFE3A6"); s.addColorStop(0.6, "#F6A35A"); s.addColorStop(1, "#C2352B");
      g.fillStyle = s; g.fillRect(0, 0, W, H); title(g, "#7A2119", "700 38px Fraunces, Georgia, serif");
    },
    overlay(g) {
      const petal = (x, y, r) => { g.save(); g.translate(x, y); g.fillStyle = "#C2352B"; for (let i = 0; i < 5; i++) { g.rotate((Math.PI * 2) / 5); g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.48, r * 0.62, 0, 0, 7); g.fill(); } g.fillStyle = "#2E2018"; g.beginPath(); g.arc(0, 0, r * 0.28, 0, 7); g.fill(); g.restore(); };
      petal(38, 395, 34); petal(368, 655, 40); petal(30, 925, 38); petal(352, 1170, 26); petal(362, 130, 26);
    },
  },
  {
    name: "Lab notebook", chip: "#BFD3DA",
    base(g) {
      g.fillStyle = "#FBF8EF"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(70,120,140,.3)"; g.lineWidth = 1;
      for (let i = 0; i < W; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); }
      for (let i = 0; i < H; i += 16) { g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
      title(g, "#2B3A5C", "600 58px Caveat, cursive");
    },
    overlay(g) {
      g.fillStyle = "rgba(236,222,190,.92)";
      for (let i = 0; i < 4; i++) for (const k of [0, 1]) { g.save(); g.translate(k ? W - 44 : 44, slotY(i) + 6); g.rotate(k ? 0.7 : -0.7); g.fillRect(-36, -12, 72, 24); g.restore(); }
      g.fillStyle = "#C2352B"; g.font = "600 40px Caveat, cursive"; g.textAlign = "left"; g.fillText("specimen A + B", 90, H - 14);
    },
  },
  {
    name: "Darkroom", chip: "#17120F", mono: true,
    base(g) { g.fillStyle = "#17120F"; g.fillRect(0, 0, W, H); title(g, "#EFE2CC", "600 36px Fraunces, Georgia, serif"); },
    overlay(g) {
      for (let i = 0; i < 4; i++) { const y = slotY(i), v = g.createRadialGradient(W / 2, y + SLOT.h / 2, 60, W / 2, y + SLOT.h / 2, 220); v.addColorStop(0, "rgba(20,12,6,0)"); v.addColorStop(1, "rgba(20,12,6,.6)"); g.fillStyle = v; g.fillRect(SLOT.x, y, SLOT.w, SLOT.h); }
    },
  },
];

export function mount(host, { h, still, emit }) {
  let shots = [], picks = [], frame = FRAMES[0];
  const mk = (cls, w = W, hh = H) => { const c = h("canvas", { class: cls, width: w, height: hh, "aria-hidden": "true" }); return c; };
  const thumbs = Array.from({ length: 6 }, (_, i) => {
    const c = mk("bt__shot", 270, 202), n = h("span", { class: "bt__n", "aria-hidden": "true" });
    const b = h("button", { type: "button", class: "bt__pick", "aria-pressed": "false" }, c, n);
    b.addEventListener("click", () => { const at = picks.indexOf(i); if (at >= 0) picks.splice(at, 1); else if (picks.length < 4) picks.push(i); else { say.textContent = "That's four already. Tap a numbered shot to swap it out."; return; } draw(); });
    return { b, c, n };
  });
  const layers = [mk("bt__layer"), mk("bt__layer"), mk("bt__layer")];
  const stack = h("div", { class: "bt__stack", role: "img", "aria-label": "Your photo strip" }, layers);
  const names = h("ol", { class: "bt__names", "aria-hidden": "true" }, ["base", "photos", "overlay"].map((t) => h("li", null, t)));
  const say = h("p", { class: "demo__say", "aria-live": "polite" });
  const btn = (label, fn, cls = "ibtn") => { const b = h("button", { type: "button", class: cls }, label); b.addEventListener("click", fn); return b; };
  const peel = btn("Pull the layers apart", () => { const on = stage.classList.toggle("is-apart"); peel.textContent = on ? "Stack them again" : "Pull the layers apart"; peel.setAttribute("aria-pressed", String(on)); });
  const save = btn("Save the strip", () => flat().toBlob((blob) => {
    const a = h("a", { href: URL.createObjectURL(blob), download: "photosynthesis-strip.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }), "ibtn ibtn--quiet");
  const swatches = FRAMES.map((f) => { const b = h("button", { type: "button", class: "bt__frame", "aria-pressed": "false" }, h("i", { style: `background:${f.chip}`, "aria-hidden": "true" }), f.name); b.addEventListener("click", () => { frame = f; draw(); }); return b; });
  const stage = h("div", { class: "bt__stage" }, stack, names);

  const flat = () => { const c = mk(""); const g = c.getContext("2d"); layers.forEach((l) => g.drawImage(l, 0, 0)); return c; };

  function shoot() {
    shots = thumbs.map((_, i) => pose(Math.random, i)); picks = [];
    thumbs.forEach((t, i) => { drawShot(t.c.getContext("2d"), shots[i], 0, 0, 270, 202); if (!still) { t.b.classList.remove("is-flash"); void t.b.offsetWidth; t.b.style.setProperty("--d", i * 90 + "ms"); t.b.classList.add("is-flash"); } });
    draw();
  }
  function draw() {
    const [base, photos, over] = layers.map((l) => { const g = l.getContext("2d"); g.clearRect(0, 0, W, H); return g; });
    frame.base(base);
    for (let i = 0; i < 4; i++) {
      const y = slotY(i);
      if (picks[i] === undefined) { photos.fillStyle = "rgba(255,255,255,.5)"; photos.fillRect(SLOT.x, y, SLOT.w, SLOT.h); photos.fillStyle = "rgba(46,32,24,.45)"; photos.font = "600 60px Caveat, cursive"; photos.textAlign = "center"; photos.fillText(String(i + 1), W / 2, y + SLOT.h / 2 + 18); continue; }
      drawShot(photos, shots[picks[i]], SLOT.x, y, SLOT.w, SLOT.h);
      if (frame.mono) {   // blend modes instead of ctx.filter, like the booth, so Safari matches
        photos.save(); photos.globalCompositeOperation = "saturation"; photos.fillStyle = "#808080"; photos.fillRect(SLOT.x, y, SLOT.w, SLOT.h);
        photos.globalCompositeOperation = "multiply"; photos.fillStyle = "#EAD9BD"; photos.fillRect(SLOT.x, y, SLOT.w, SLOT.h); photos.restore();
      }
    }
    frame.overlay(over);
    thumbs.forEach((t, i) => { const at = picks.indexOf(i); t.b.setAttribute("aria-pressed", String(at >= 0)); t.b.setAttribute("aria-label", `Shot ${i + 1}` + (at >= 0 ? `, picked as photo ${at + 1}` : "")); t.n.textContent = at >= 0 ? at + 1 : ""; });
    swatches.forEach((b, i) => b.setAttribute("aria-pressed", String(FRAMES[i] === frame)));
    const left = 4 - picks.length;
    save.disabled = left > 0;
    say.textContent = left === 4 ? "Six shots taken. Keep four." : left ? `${left} more to go.` : "Strip done. It's on my desk now, next to the green notebook.";
    if (!left) emit("booth", { canvas: flat() });
  }
  host.replaceChildren(
    h("div", { class: "bt" },
      h("div", { class: "bt__side" },
        h("p", { class: "demo__ask" }, "Tap the four shots you'd keep."),
        h("div", { class: "bt__shots" }, thumbs.map((t) => t.b)),
        say,
        h("div", { class: "bt__frames", role: "group", "aria-label": "Frame" }, swatches),
        h("div", { class: "demo__row" }, peel, btn("Retake", shoot), save)),
      stage));
  // The canvas text needs these fonts; redraw once they're in.
  shoot();
  Promise.allSettled(["700 38px Fraunces", "600 58px Caveat"].map((f) => document.fonts.load(f))).then(draw);
}
