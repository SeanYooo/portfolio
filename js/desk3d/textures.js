/*
 * textures.js
 * -----------
 * Every texture in the scene is drawn at runtime with the Canvas 2D API,
 * then handed to Three.js as a CanvasTexture. No image files to download,
 * everything is original, and text (book titles, today's date) stays sharp
 * and easy to change.
 */
import { drawShot, pose, seeded } from "../demos/flowers.js";
import * as THREE from "../vendor/three.bundle.min.js";

let maxAniso = 8;
export function setMaxAnisotropy(n) { maxAniso = n; }

/** Create a canvas of w x h, let `draw(ctx, w, h)` paint it, return a texture. */
export function canvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  return t;
}

// Small seeded random so the wood grain looks the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const SERIF = "Fraunces, Georgia, serif";
const SANS = "Inter, system-ui, sans-serif";
const HAND = "Caveat, 'Comic Sans MS', cursive";

/* ---------------- surfaces ---------------- */

export function woodTexture(base = "#B9773F", dark = "#8E5328", seed = 7) {
  return canvasTexture(1024, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // long wavy grain lines
    for (let i = 0; i < 140; i++) {
      const y = r() * h, amp = 2 + r() * 6, freq = 0.004 + r() * 0.01;
      g.strokeStyle = `rgba(${r() < 0.5 ? "90,48,20" : "220,160,100"},${0.05 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * freq + i) * amp);
      g.stroke();
    }
    // a few knots
    for (let i = 0; i < 3; i++) {
      const x = r() * w, y = r() * h;
      const grd = g.createRadialGradient(x, y, 1, x, y, 18 + r() * 14);
      grd.addColorStop(0, dark); grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd; g.beginPath(); g.ellipse(x, y, 34, 12, 0, 0, Math.PI * 2); g.fill();
    }
  });
}

// Older single-texture helpers, kept for callers that only want the color.
export function plankTexture() { return floorSet().map; }
export function wallTexture() { return plasterSet([4, 2]).map; }
export function matTexture() { return matSet().map; }

/* ---------------- screens ---------------- */

/** The photobooth mid-session, with its two test guests. */
export function laptopScreen() {
  return canvasTexture(1024, 650, (g, w, h) => {
    g.fillStyle = "#F4F8F1"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#E4EBDD"; g.fillRect(0, 0, w, 40);
    ["#E8685A", "#F6B655", "#9BB872"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(26 + i * 24, 20, 7, 0, 7); g.fill(); });
    g.save(); roundRect(g, 36, 78, 640, 490, 18); g.clip(); drawShot(g, pose(seeded(5), 0), 36, 78, 640, 490); g.restore();
    g.strokeStyle = "#fff"; g.lineWidth = 9; roundRect(g, 36, 78, 640, 490, 18); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#0B5A2B";
    g.font = `800 26px ${SANS}`; g.fillText("SNAP 2 / 6", 848, 150);
    g.lineWidth = 16; g.strokeStyle = "#DDE7DA"; g.beginPath(); g.arc(848, 300, 92, 0, 7); g.stroke();
    g.strokeStyle = "#2FA45A"; g.beginPath(); g.arc(848, 300, 92, -Math.PI / 2, Math.PI * 0.6); g.stroke();
    g.font = `800 104px ${SANS}`; g.fillText("2", 848, 337);
    g.fillStyle = "#0B5A2B"; roundRect(g, 724, 470, 248, 66, 33); g.fill();
    g.fillStyle = "#fff"; g.font = `700 24px ${SANS}`; g.fillText("PHOTOSYNTHESIS", 848, 512);
  });
}

/** The seven real docking scores (content.js), as the bars in Figure 1. */
export function ipadScreen() {
  const study = window.CONTENT.projects.find((p) => p.docking) || { docking: [] };
  return canvasTexture(600, 800, (g, w, h) => {
    g.fillStyle = "#FFF8EC"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2E2018"; g.font = `700 46px ${SERIF}`; g.fillText("Quercetin", 40, 80); g.fillText("docking", 40, 130);
    g.fillStyle = "#6B5446"; g.font = `500 24px ${SANS}`; g.fillText("predicted, kcal/mol", 40, 172);
    study.docking.forEach((d, i) => {
      const y = 236 + i * 78, len = (Math.abs(d.value) / 10.1) * 330;
      g.fillStyle = "#2E2018"; g.font = `700 27px ${SANS}`; g.fillText(d.target, 40, y + 27);
      g.fillStyle = i ? "#3D6CB0" : "#C2352B"; g.fillRect(160, y, len, 40);
      g.fillStyle = "#2E2018"; g.font = `600 27px ${SANS}`; g.fillText(d.value.toFixed(1).replace("-", "−"), 160 + len + 12, y + 29);
    });
  });
}

/** The street map from the QuakEscape demo, on graph paper. `d` is the
 *  detail of its "demo:route" event; null draws a starting sketch. */
export function drawRoute(g, w, h, d) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#FBF7EE"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(80,110,160,.22)"; g.lineWidth = 1;
  for (let x = 0; x < w; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const N = d ? d.nodes : { A: [56, 322], B: [56, 196], C: [56, 66], D: [206, 322], E: [206, 196], F: [206, 66], G: [368, 322], H: [368, 196], I: [368, 66], J: [508, 262], K: [508, 122], X: [604, 192] };
  const P = d ? d.paths : ["AB", "AD", "BC", "BE", "CF", "DE", "DG", "EF", "EH", "FI", "GH", "GJ", "HI", "HJ", "HK", "IK", "JK", "JX", "KX"];
  const path = d ? d.path : ["A", "B", "E", "H", "K", "X"];
  const at = (n) => [12 + (N[n][0] / 660) * (w - 24), 34 + (N[n][1] / 384) * (h - 44)];
  const line = (ns, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = "round"; g.beginPath(); ns.forEach((n) => g.lineTo(...at(n))); g.stroke(); };
  for (const p of P) line([...p], "#8A7766", 4);
  if (d) for (const p of P) if (d.state[p] !== "clear") line([...p], d.state[p] === "smoke" ? "rgba(60,50,48,.75)" : "#E5A22E", 11);
  line(path, "#C2352B", 7);
  for (const n in N) { g.fillStyle = n === "X" ? "#4E7A3E" : "#2E2018"; g.beginPath(); g.arc(...at(n), n === "X" || n === "A" ? 10 : 6, 0, 7); g.fill(); }
  g.fillStyle = "#2E2018"; g.font = `600 25px ${HAND}`; g.textAlign = "left"; g.fillText("QuakEscape", 10, 26);
}

/** Folded name card at the front of the desk. */
export function nameCard() {
  return canvasTexture(900, 280, (g, w, h) => {
    g.fillStyle = "#FFF9EC"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 8);
    g.fillStyle = "#C2352B"; g.fillRect(0, h - 22, w, 22);
    g.textAlign = "center"; g.fillStyle = "#2E2018";
    g.font = `600 150px ${HAND}`; g.fillText("Hi, I'm Sean", w / 2, 172);
  });
}

/** Lock screen, drawn at the phone screen's 19.5:9 shape (360 x 780 px). */
export function phoneScreen() {
  return canvasTexture(360, 780, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#F6B655"); grd.addColorStop(1, "#C2352B");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = "#050505"; roundRect(g, w / 2 - 58, 22, 116, 34, 17); g.fill();       // camera cut-out ("island")
    g.fillStyle = "#FFF4E2"; g.textAlign = "center";
    const now = new Date();
    g.font = `500 22px ${SANS}`; g.fillText(now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), w / 2, 140);
    g.font = `600 96px ${SANS}`;
    g.fillText(now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""), w / 2, 236);
    g.fillStyle = "rgba(255,244,226,.92)"; roundRect(g, 22, 470, w - 44, 120, 26); g.fill();
    g.fillStyle = "#C2352B"; roundRect(g, 42, 496, 68, 68, 16); g.fill();
    g.strokeStyle = "#FFF4E2"; g.lineWidth = 5; g.strokeRect(55, 513, 42, 32);
    g.beginPath(); g.moveTo(55, 513); g.lineTo(76, 531); g.lineTo(97, 513); g.stroke();
    g.textAlign = "left"; g.fillStyle = "#2E2018"; g.font = `700 26px ${SANS}`; g.fillText("Mail", 128, 524);
    g.font = `500 21px ${SANS}`; g.fillStyle = "#6B5446"; g.fillText("Say hi to Sean", 128, 556);
    g.fillStyle = "rgba(255,244,226,.85)"; roundRect(g, w / 2 - 70, h - 26, 140, 8, 4); g.fill();   // home bar
  });
}

/* ---------------- paper things ---------------- */

// Faint paper fiber and tone drift, drawn under the text so paper is not a flat fill.
function paperGrain(g, w, h, seed = 1, k = 1) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 220; i++) {
    const x = r() * w, y = r() * h, a = r() * 6.3, l = 3 + r() * 9;
    g.strokeStyle = r() < 0.6 ? `rgba(120,90,60,${0.035 * k})` : `rgba(255,255,255,${0.12 * k})`; g.lineWidth = 0.5 + r() * 0.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  gr.addColorStop(0, "rgba(160,120,70,0)"); gr.addColorStop(1, `rgba(160,120,70,${0.07 * k})`); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

export function notebookCover({ title, sub, color, ink = "#FFF4E2" }) {
  return canvasTexture(512, 680, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, 0, 36, h);            // binding
    { const r = rng(title.length * 13); g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 1200; i++) g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = "rgba(255,244,226,.92)"; roundRect(g, 58, 190, 342, 200, 10); g.fill();   // stops short of the elastic band
    g.fillStyle = "#2E2018"; g.textAlign = "center";
    fitText(g, title, 229, 288, 312, 700, SERIF, 60);
    g.fillStyle = "#6B5446"; g.font = `500 29px ${SANS}`; g.fillText(sub, 229, 345);
    g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeRect(60, 40, w - 100, h - 80); g.globalAlpha = 1;
  });
}

export function cvPaper(name) {
  return canvasTexture(620, 860, (g, w, h) => {
    g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 2);
    g.fillStyle = "#2E2018"; g.textAlign = "center";
    g.font = `700 40px ${SERIF}`; g.fillText(name, w / 2, 90);
    g.font = `500 18px ${SANS}`; g.fillStyle = "#6B5446"; g.fillText("Curriculum Vitae", w / 2, 122);
    let y = 170;
    for (const sec of ["EDUCATION", "RESEARCH", "PROJECTS", "ORGANIZATIONS", "SKILLS"]) {
      g.textAlign = "left"; g.fillStyle = "#2E2018"; g.font = `700 18px ${SANS}`; g.fillText(sec, 50, y);
      g.fillRect(50, y + 8, w - 100, 2);
      y += 34;
      for (let i = 0; i < 3; i++) { g.fillStyle = "#D2C4B2"; g.fillRect(64, y, (w - 140) * (0.6 + ((i * 37 + y) % 40) / 100), 8); y += 20; }
      y += 22;
    }
    g.fillStyle = "#C2352B"; g.font = `700 22px ${SANS}`; g.textAlign = "center"; g.fillText("Click to download", w / 2, h - 40);
  });
}

/** Same proportions as the booth's real strip (1600 x 4800). */
export function photoStrip() {
  return canvasTexture(400, 1200, (g, w, h) => {
    g.fillStyle = "#FBE3BC"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 3);
    g.fillStyle = "#2E2018"; g.textAlign = "center"; g.font = `700 38px ${SERIF}`; g.fillText("PHOTOSYNTHESIS", w / 2, 84);
    const r = seeded(41);
    for (let i = 0; i < 4; i++) drawShot(g, pose(r, i), 31, 127.5 + i * 260.5, 337.5, 251.75);
  });
}

export function setlist() {
  return canvasTexture(420, 560, (g, w, h) => {
    g.fillStyle = "#FFFBEF"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 4);
    g.strokeStyle = "rgba(120,160,210,.45)"; g.lineWidth = 2;
    for (let y = 120; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(220,90,90,.5)"; g.beginPath(); g.moveTo(56, 0); g.lineTo(56, h); g.stroke();
    g.fillStyle = "#2E2018"; g.font = `600 52px ${HAND}`; g.fillText("Setlist", 80, 90);
    g.font = `600 34px ${HAND}`; g.fillStyle = "#2B3A5C";
    ["1. church band", "2. rock", "3. post-hardcore", "4. emo", "5. OPM"].forEach((t, i) => g.fillText(t, 80, 158 + i * 46));
    g.fillStyle = "#C2352B"; g.fillText("new strings!", 170, 440);
  });
}

export function certificate() {
  return canvasTexture(800, 580, (g, w, h) => {
    g.fillStyle = "#FFF9EC"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 5);
    g.strokeStyle = "#C9A24B"; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
    g.lineWidth = 2; g.strokeRect(42, 42, w - 84, h - 84);
    g.fillStyle = "#2E2018"; g.textAlign = "center";
    g.font = `700 96px ${SERIF}`; g.fillText("1st Place", w / 2, 180);
    g.font = `600 34px ${SANS}`; g.fillStyle = "#6B5446"; g.fillText("Division Science and", w / 2, 252); g.fillText("Technology Fair 2025", w / 2, 296);
    g.font = `600 50px ${HAND}`; g.fillStyle = "#2B3A5C"; g.fillText("Life Science", w / 2, 368);
    g.fillStyle = "#C2352B"; g.beginPath(); g.arc(w / 2, 470, 44, 0, 7); g.fill();
    g.fillStyle = "#F6B655"; g.beginPath(); g.arc(w / 2, 470, 30, 0, 7); g.fill();
  });
}

export function calendarPage() {
  const now = new Date();
  return canvasTexture(400, 420, (g, w, h) => {
    g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 6);
    g.fillStyle = "#C2352B"; g.fillRect(0, 0, w, 110);
    g.fillStyle = "#FFF4E2"; g.textAlign = "center"; g.font = `700 54px ${SANS}`;
    g.fillText(now.toLocaleString("en", { month: "short" }).toUpperCase(), w / 2, 78);
    g.fillStyle = "#2E2018"; g.font = `800 200px ${SERIF}`; g.fillText(String(now.getDate()), w / 2, 330);
    g.fillStyle = "#6B5446"; g.font = `600 30px ${SANS}`; g.fillText(now.toLocaleString("en", { weekday: "long" }), w / 2, 390);
  });
}

export function bookSpine(title, color) {
  return canvasTexture(128, 640, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,244,226,.85)"; g.fillRect(0, 40, w, 6); g.fillRect(0, h - 46, w, 6);
    g.save(); g.translate(w / 2 + 12, h / 2); g.rotate(-Math.PI / 2);
    g.fillStyle = "#FFF4E2"; g.textAlign = "center";
    fitText(g, title, 0, 0, h - 120, 700, SERIF, 40);
    g.restore();
  });
}

export function shallotSkin() {
  return canvasTexture(256, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#C98A6B"); grd.addColorStop(0.5, "#A85A5E"); grd.addColorStop(1, "#7E3F4A");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // papery skin: fine vertical veins, a few darker ones, and a soft mottle
    const r = rng(42);
    for (let x = 0; x < w; x += 3) { const dark = r() < 0.3; g.strokeStyle = dark ? `rgba(90,30,40,${0.05 + r() * 0.1})` : `rgba(255,230,210,${0.04 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 8, h * 0.35, x + (r() - 0.5) * 8, h * 0.65, x + (r() - 0.5) * 6, h); g.stroke(); }
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = 0.5; g.drawImage(noiseCanvas(128, 4, 3, 43), 0, 0, w, h); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  });
}

/* ---------------- helpers ---------------- */

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Shrink the font until the text fits the width.
function fitText(g, text, x, y, maxW, weight, family, size) {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; s -= 2; } while (g.measureText(text).width > maxW && s > 14);
  g.fillText(text, x, y);
}

/* ======================= PBR detail maps =======================
 * Color alone makes everything look like smooth plastic. Real surfaces
 * also vary in bumpiness (normal map) and shininess (roughness map).
 * We draw a grayscale "height" image, then turn it into a normal map with
 * a Sobel filter: the slope between neighboring pixels tells us which way
 * the surface tilts, and that direction is stored as RGB.
 */

/** Height canvas (grayscale) -> normal map texture. */
export function heightToNormal(src, strength = 2, repeat) {
  const w = src.width, h = src.height;
  const d = src.getContext("2d").getImageData(0, 0, w, h).data;
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  const g = out.getContext("2d"), img = g.createImageData(w, h), p = img.data;
  // Same Sobel filter as before, written for speed: heights are read into a
  // float array once, and the wrapped neighbor rows/columns are looked up
  // instead of computed with % for every sample. (This runs on ~40 maps at
  // load, so it was the single biggest JavaScript cost of building the room.)
  const hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) hgt[i] = d[i * 4] / 255;
  const xl = new Int32Array(w), xr = new Int32Array(w);
  for (let x = 0; x < w; x++) { xl[x] = (x - 1 + w) % w; xr[x] = (x + 1) % w; }
  for (let y = 0; y < h; y++) {
    const ru = ((y - 1 + h) % h) * w, rc = y * w, rd = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const a = xl[x], b = xr[x];
      const ul = hgt[ru + a], uc = hgt[ru + x], ur = hgt[ru + b], cl = hgt[rc + a], cr = hgt[rc + b], dl = hgt[rd + a], dc = hgt[rd + x], dr = hgt[rd + b];
      const dx = (ur + 2 * cr + dr) - (ul + 2 * cl + dl);
      const dy = (dl + 2 * dc + dr) - (ul + 2 * uc + ur);
      const nx = -dx * strength, ny = dy * strength, il = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (rc + x) * 4;
      p[i] = (nx * il * 0.5 + 0.5) * 255; p[i + 1] = (ny * il * 0.5 + 0.5) * 255; p[i + 2] = (il * 0.5 + 0.5) * 255; p[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = maxAniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function canvas(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }

function toTex(c, srgb, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = maxAniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/* ---------------- shared helpers for the material sets ---------------- */

// Hex color <-> HSL, so we can nudge hue / saturation / lightness per board,
// per plank, per thread.
function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hexHsl(hex) {
  let [r, g, b] = hexRgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s * 100, l * 100];
}
const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;
function tone(hex, dh = 0, ds = 0, dl = 0, a = 1) { const [h, s, l] = hexHsl(hex); return hsl(h + dh, Math.max(0, s + ds), Math.max(0, Math.min(100, l + dl)), a); }

/**
 * Tileable fractal value noise (size x size, values 0..1).
 * Random numbers sit on a small grid that wraps around (cell cells-1 is
 * next to cell 0), and we blend between them with a smooth curve. Adding
 * a few "octaves" (finer grids at half strength) gives natural mottling.
 */
function fbm(size, cells, octaves, seed, gain = 0.5) {
  const r = rng(seed), out = new Float32Array(size * size);
  let amp = 1, total = 0, c = cells;
  for (let o = 0; o < octaves; o++) {
    const lat = new Float32Array(c * c); for (let i = 0; i < lat.length; i++) lat[i] = r();
    const k = c / size;
    for (let y = 0; y < size; y++) {
      const fy = y * k, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ra = (y0 % c) * c, rb = ((y0 + 1) % c) * c;
      for (let x = 0; x < size; x++) {
        const fx = x * k, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % c, xb = (x0 + 1) % c;
        const top = lat[ra + xa] + (lat[ra + xb] - lat[ra + xa]) * sx, bot = lat[rb + xa] + (lat[rb + xb] - lat[rb + xa]) * sx;
        out[y * size + x] += (top + (bot - top) * sy) * amp;
      }
    }
    total += amp; amp *= gain; c *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** Tileable Worley ("cell") noise: distance to the nearest and 2nd nearest random point, in cell units. */
function worley(size, cells, seed) {
  const r = rng(seed), px = new Float32Array(cells * cells), py = new Float32Array(cells * cells), cr = new Float32Array(cells * cells);
  for (let i = 0; i < px.length; i++) { px[i] = r(); py[i] = r(); cr[i] = r(); }
  const f1 = new Float32Array(size * size), f2 = new Float32Array(size * size), id = new Float32Array(size * size), k = cells / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x * k, fy = y * k, cx = Math.floor(fx), cy = Math.floor(fy);
    let d1 = 9, d2 = 9, best = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cx + i, gy = cy + j, wi = ((gy + cells) % cells) * cells + ((gx + cells) % cells);
      const dx = gx + px[wi] - fx, dy = gy + py[wi] - fy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; best = cr[wi]; } else if (d < d2) d2 = d;
    }
    const o = y * size + x; f1[o] = d1; f2[o] = d2; id[o] = best;
  }
  return { f1, f2, id };
}

// Per-pixel canvas helpers. fn(x, y, out) writes out[0..2] (rgb) or returns a gray value.
function rgbPix(w, h, fn) {
  const c = canvas(w, h, () => {}), g = c.getContext("2d"), img = g.createImageData(w, h), p = img.data, o = [0, 0, 0];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { fn(x, y, o); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; p[i + 3] = 255; }
  g.putImageData(img, 0, 0); return c;
}
function grayPix(w, h, fn) {
  const c = canvas(w, h, () => {}), g = c.getContext("2d"), img = g.createImageData(w, h), p = img.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const v = fn(x, y); p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
  g.putImageData(img, 0, 0); return c;
}
const noiseCanvas = (size, cells, oct, seed, lo = 0, hi = 255) => { const n = fbm(size, cells, oct, seed); return grayPix(size, size, (x, y) => lo + (hi - lo) * n[y * size + x]); };

// Draw a shape and, if it pokes over an edge, its copies on the opposite
// side too. That is what makes a texture tile without visible seams.
function wrapped(w, h, x, y, s, draw) {
  for (const ox of [-w, 0, w]) {
    if (x + ox + s < 0 || x + ox - s > w) continue;
    for (const oy of [-h, 0, h]) { if (y + oy + s < 0 || y + oy - s > h) continue; draw(x + ox, y + oy); }
  }
}
// Height canvases go through a per-pixel normal filter, so keep them <= 512.
const smallSize = (w, h, max = 512) => { const s = Math.min(1, max / Math.max(w, h)); return [Math.max(8, Math.round(w * s)), Math.max(8, Math.round(h * s)), s]; };
function setRepeat(set, repeat, onlyS = false) {
  for (const t of Object.values(set)) { t.wrapS = THREE.RepeatWrapping; if (!onlyS) t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); }
  return set;
}

/* ---------------- wood grain ----------------
 * Real wood is mostly LOW contrast: thousands of fine parallel fibers, a few
 * darker growth rings (latewood), and tiny open pores. We first "plan" all
 * the strokes (as point lists), then paint the same plan three times: into
 * the color map, the height map (-> normal map) and the roughness map, so all
 * three line up exactly.
 */
function planGrain(R, rnd, o) {
  const amp = o.amp ?? 2 + rnd() * 4, f = o.f ?? 0.002 + rnd() * 0.004, ph = rnd() * 6.3, slope = (rnd() - 0.5) * 0.015;
  const flow = (x) => amp * Math.sin(x * f + ph) + amp * 0.45 * Math.sin(x * f * 2.7 + ph * 1.3) + slope * (x - R.x);
  const knots = [];
  for (let i = 0; i < (o.knots || 0); i++) knots.push({ x: R.x + R.w * (0.15 + rnd() * 0.7), y: R.y + R.h * (0.2 + rnd() * 0.6), s: 6 + rnd() * 8 });
  const bend = (x, y) => { for (const k of knots) { const dx = (x - k.x) * 0.45, dy = y - k.y, dd = dx * dx + dy * dy, rr = k.s * k.s * 30; if (dd < rr) y += (dy > 0 ? 1 : -1) * (rr - dd) / (k.s * 26); } return y; };
  const step = Math.max(4, R.w / 160), lines = [], pores = [];
  const wavy = (kind, n, a0, a1, lw0, lw1) => {
    for (let i = 0; i < n; i++) {
      const y0 = R.y - 8 + rnd() * (R.h + 16), k = 0.6 + rnd() * 0.8, f2 = 0.004 + rnd() * 0.02, p2 = rnd() * 6.3, a2 = 0.2 + rnd() * 1.1;
      const pts = [];
      for (let x = R.x; x <= R.x + R.w + step; x += step) pts.push(x, bend(x, y0 + flow(x) * k + a2 * Math.sin(x * f2 + p2)));
      lines.push({ kind, pts, a: a0 + rnd() * (a1 - a0), lw: lw0 + rnd() * (lw1 - lw0), light: kind === "fiber" && rnd() < 0.42 });
    }
  };
  wavy("fiber", o.fibers, 0.025, 0.08, 0.5, 1.4);
  if (o.figure === "cathedral") {
    // Flat-sawn boards cut the log's rings at a slant. A ring of radius rj is
    // visible where the cut depth d(x) < rj, at y = yc +/- sqrt(rj^2 - d^2):
    // that draws nested arches ("cathedrals") with long straight tails.
    const yc = R.y + R.h * (0.35 + rnd() * 0.3), dmin = R.h * (0.03 + rnd() * 0.05), dmax = R.h * (0.45 + rnd() * 0.35);
    const flip = rnd() < 0.5, xa = R.w * (0.05 + rnd() * 0.3), xb = R.w * (0.65 + rnd() * 0.35), pd = rnd() * 6.3, sp = R.h / (o.ringsPerBoard || 14);
    const depth = (x) => { let t = Math.min(1, Math.max(0, ((flip ? R.x + R.w - x : x - R.x) - xa) / (xb - xa))); return dmin + (dmax - dmin) * Math.pow(t, 1.3) + R.h * 0.04 * Math.sin(x * 0.009 + pd); };
    for (let j = 1; j * sp < R.h * 1.25; j++) {
      const rj = j * sp * (0.92 + rnd() * 0.16), a = 0.07 + rnd() * 0.09, lw = 0.9 + rnd() * 1.4, sq = 0.85 + rnd() * 0.2;
      for (const side of [-1, 1]) {
        let pts = [];
        for (let x = R.x; x <= R.x + R.w + step; x += step) {
          const d = depth(x), fl = flow(x);
          if (rj > d) { if (!pts.length) pts.push(x - step * 0.5, yc + fl); pts.push(x, yc + side * rj * Math.pow(1 - (d * d) / (rj * rj), 0.75) * (side > 0 ? sq : 1) + fl + Math.sin(x * 0.03 + j) * 0.6); }
          else if (pts.length) { pts.push(x - step * 0.5, yc + fl); lines.push({ kind: "ring", pts, a, lw }); pts = []; }
        }
        if (pts.length > 2) lines.push({ kind: "ring", pts, a, lw });
      }
    }
  } else wavy("ring", o.rings, 0.06, 0.15, 0.9, 2.2);
  for (let i = 0; i < (o.pores || 0); i++) pores.push(R.x + rnd() * R.w, R.y + rnd() * R.h, 3 + rnd() * 10, 0.35 + rnd() * 0.5, 0.05 + rnd() * 0.16);
  return { lines, pores, knots };
}

// Paint a plan with a "style" that picks colors for this map type.
function paintGrain(g, P, st) {
  g.lineCap = "round"; g.lineJoin = "round";
  for (const L of P.lines) {
    const pts = L.pts, path = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };
    if (L.kind === "ring") { path(); g.strokeStyle = st.ringSoft(L.a); g.lineWidth = L.lw * 4; g.stroke(); }
    path(); g.strokeStyle = L.kind === "ring" ? st.ring(L.a) : st.fiber(L.a, L.light); g.lineWidth = L.lw; g.stroke();
  }
  const p = P.pores;
  for (let i = 0; i < p.length; i += 5) { g.fillStyle = st.pore(p[i + 4]); g.fillRect(p[i], p[i + 1], p[i + 2], p[i + 3]); }
  for (const k of P.knots) {
    const gr = g.createRadialGradient(k.x, k.y, 0.5, k.x, k.y, k.s * 1.6);
    gr.addColorStop(0, st.knot(0.85)); gr.addColorStop(0.45, st.knot(0.45)); gr.addColorStop(1, st.knot(0));
    g.fillStyle = gr; g.beginPath(); g.ellipse(k.x, k.y, k.s * 1.8, k.s * 0.9, 0, 0, 7); g.fill();
  }
}

const WOOD_STYLE = {
  color: { fiber: (a, l) => (l ? `rgba(240,190,130,${a * 0.8})` : `rgba(70,34,12,${a})`), ring: (a) => `rgba(84,40,14,${a})`, ringSoft: (a) => `rgba(110,56,22,${a * 0.3})`, pore: (a) => `rgba(46,22,8,${a})`, knot: (a) => `rgba(60,28,10,${a})` },
  height: { fiber: (a, l) => (l ? `rgba(255,255,255,${a * 2})` : `rgba(0,0,0,${a * 2.4})`), ring: (a) => `rgba(0,0,0,${a * 1.5})`, ringSoft: (a) => `rgba(0,0,0,${a * 0.4})`, pore: (a) => `rgba(0,0,0,${a * 1.2})`, knot: (a) => `rgba(0,0,0,${a * 0.5})` },
  rough: { fiber: (a, l) => (l ? `rgba(90,90,90,${a * 1.5})` : `rgba(175,175,175,${a * 1.5})`), ring: (a) => `rgba(170,170,170,${a})`, ringSoft: (a) => `rgba(160,160,160,${a * 0.3})`, pore: (a) => `rgba(215,215,215,${a})`, knot: (a) => `rgba(170,170,170,${a})` },
};

/**
 * Varnished wood: color, normal (grain + pores), roughness.
 * Grain runs along u (canvas x). Options:
 *  boards  - glue-up of N boards stacked along v, each a little different
 *  pores   - fine dark pore flecks along the grain
 *  figure  - "flat" (straight grain) or "cathedral" (flat-sawn arches)
 *  wear    - 0..1, lighter + smoother patches where hands rub the finish
 */
export function woodSet({ base = "#B66E39", seed = 7, w = 1024, h = 512, rings = 150, boards = 1, pores = true, figure = "flat", wear = 0 } = {}) {
  const r = rng(seed), bh = h / boards, plans = [], fills = [];
  for (let b = 0; b < boards; b++) {
    const R = { x: 0, y: b * bh, w, h: bh };
    const multi = boards > 1 ? 1 : 0;
    fills.push({ R, dh: (r() - 0.5) * 4 * multi, ds: (r() - 0.5) * 6 * multi, dl: (r() - 0.5) * 6 * multi, rough: 128 + (r() - 0.5) * 24 * multi });
    plans.push(planGrain(R, r, {
      fibers: Math.round((rings * 2.2) / boards), rings: Math.max(3, Math.round(rings / 9 / boards)), ringsPerBoard: Math.max(6, Math.round(bh / 9)),
      figure, pores: pores ? Math.round((w * bh) / 110) : 0, knots: figure === "flat" && w >= 512 && r() < 0.5 ? 1 : 0,
    }));
  }
  const worn = [];
  for (let i = 0; i < Math.round(wear * 10); i++) worn.push([r() * w, h * (0.3 + r() * 0.7), w * (0.05 + r() * 0.12), h * (0.06 + r() * 0.15)]);
  const mott = noiseCanvas(256, 3, 4, seed + 1), streak = noiseCanvas(256, 32, 3, seed + 2);

  // Paint everything at canvas size cw x ch (scaled from the w x h plan).
  const paint = (cw, ch, mode) => canvas(cw, ch, (g) => {
    g.save(); g.scale(cw / w, ch / h);
    for (let b = 0; b < boards; b++) {
      const F = fills[b], R = F.R;
      g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
      if (mode === "color") {
        const grd = g.createLinearGradient(0, R.y, w, R.y + R.h);
        grd.addColorStop(0, tone(base, F.dh, F.ds, F.dl)); grd.addColorStop(0.5, tone(base, F.dh + 1, F.ds, F.dl + 2.5)); grd.addColorStop(1, tone(base, F.dh - 1, F.ds, F.dl - 2));
        g.fillStyle = grd;
      } else g.fillStyle = mode === "height" ? "#808080" : `rgb(${F.rough},${F.rough},${F.rough})`;
      g.fillRect(R.x, R.y, R.w, R.h);
      paintGrain(g, plans[b], WOOD_STYLE[mode]);
      g.restore();
    }
    // glue seams between boards
    for (let b = 1; b < boards; b++) {
      const y = b * bh;
      g.fillStyle = mode === "color" ? "rgba(40,20,8,.45)" : mode === "height" ? "rgba(0,0,0,.8)" : "rgba(210,210,210,.8)"; g.fillRect(0, y - 0.8, w, 1.6);
      if (mode === "color") { g.fillStyle = "rgba(255,220,180,.10)"; g.fillRect(0, y + 0.8, w, 1.2); }
    }
    // worn patches: lighter in color, smoother (darker) in roughness
    for (const [x, y, rx, ry] of worn) {
      if (mode === "height") continue;
      const gr = g.createRadialGradient(x, y, 1, x, y, rx);
      const c = mode === "color" ? "255,214,160" : "40,40,40", a = mode === "color" ? 0.16 : 0.45;
      gr.addColorStop(0, `rgba(${c},${a * wear})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
    g.restore();
    // broad, soft tone variation so the surface is never one flat color, plus
    // long streaks: a narrow strip of noise stretched along the grain
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = mode === "color" ? 0.35 : mode === "rough" ? 0.5 : 0.15;
    g.drawImage(mott, 0, 0, cw, ch);
    g.globalAlpha = mode === "color" ? 0.5 : 0.3; g.drawImage(streak, 0, 0, 48, 256, 0, 0, cw, ch);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  });
  const [hw, hh] = smallSize(w, h);
  return {
    map: toTex(paint(w, h, "color"), true),
    normalMap: heightToNormal(paint(hw, hh, "height"), 1.8),
    roughnessMap: toTex(paint(Math.max(32, w / 2), Math.max(16, h / 2), "rough"), false),
  };
}

/** Tileable noise-based normal maps for paper, felt, brushed metal, plaster, ceramic, wood-end, plastic. */
export function noiseNormal(kind, repeat = [1, 1], strength) {
  const size = 256, r = rng(kind.length * 31 + kind.charCodeAt(0));
  let c;
  if (kind === "ceramic") {
    // orange peel: soft mid-size bumps, like a sprayed glaze
    const n = fbm(size, 16, 3, 77, 0.45); c = grayPix(size, size, (x, y) => 100 + 56 * n[y * size + x]);
  } else if (kind === "plastic") {
    const n = fbm(size, 64, 2, 91, 0.6); c = grayPix(size, size, (x, y) => 118 + 20 * n[y * size + x] + (r() - 0.5) * 10);
  } else if (kind === "wood-end") {
    // end grain: growth rings around a pith, wobbly, with a few radial rays
    const n = fbm(size, 4, 3, 55), cx = size * 0.42, cy = size * 0.55;
    c = grayPix(size, size, (x, y) => {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) + n[y * size + x] * 14;
      const ring = Math.pow(0.5 + 0.5 * Math.sin(d * 0.55), 6), ray = Math.pow(Math.abs(Math.sin(Math.atan2(dy, dx) * 23 + d * 0.02)), 60);
      return 150 - ring * 70 - ray * 30 + (r() - 0.5) * 16;
    });
  } else {
    c = canvas(size, size, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      if (kind === "paper") {
        // paper fiber: a soft cloudy base plus many short, thin, curved fibers
        g.globalAlpha = 0.5; g.drawImage(noiseCanvas(size, 8, 3, 13, 90, 166), 0, 0); g.globalAlpha = 1;
        for (let i = 0; i < 1400; i++) {
          const x = r() * w, y = r() * h, a = r() * 6.3, l = 4 + r() * 14, v = r() < 0.5 ? 0 : 255, al = 0.06 + r() * 0.12, lw = 0.4 + r() * 0.8, bend = (r() - 0.5) * 6;
          wrapped(w, h, x, y, l, (px, py) => { g.strokeStyle = `rgba(${v},${v},${v},${al})`; g.lineWidth = lw; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l / 2 - Math.sin(a) * bend, py + Math.sin(a) * l / 2 + Math.cos(a) * bend, px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); });
        }
      } else if (kind === "felt") {
        for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
      } else if (kind === "brushed") {
        for (let y = 0; y < h; y++) { const v = 100 + r() * 56; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
      } else if (kind === "plaster") {
        for (let i = 0; i < 2500; i++) { const v = r() < 0.5 ? 0 : 255, s = 1 + r() * 4, x = r() * w, y = r() * h, al = r() * 0.12; wrapped(w, h, x, y, s, (px, py) => { g.fillStyle = `rgba(${v},${v},${v},${al})`; g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); }); }
      }
    });
  }
  const s = strength ?? { paper: 1.4, felt: 3, brushed: 2, plaster: 2, ceramic: 1.2, "wood-end": 2, plastic: 0.6 }[kind] ?? 1;
  return heightToNormal(c, s, repeat);
}


/** Soft round shadow for small objects (used on low-power devices instead of AO). */
export function blobShadow() {
  return canvasTexture(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.6, "rgba(0,0,0,.2)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

/** Soft vertical gradient used for the visible beam of sunlight. */
export function beamTexture() {
  return canvasTexture(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(255,226,170,0.9)"); gr.addColorStop(1, "rgba(255,226,170,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sx = g.createLinearGradient(0, 0, w, 0);
    sx.addColorStop(0, "rgba(0,0,0,1)"); sx.addColorStop(0.2, "rgba(0,0,0,0)"); sx.addColorStop(0.8, "rgba(0,0,0,0)"); sx.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = sx; g.fillRect(0, 0, w, h);
  });
}

export function stickyNote(text, color = "#FFE07A") {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h); paperGrain(g, w, h, 7, 0.8);
    g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(0, 0, w, 30);
    g.fillStyle = "#2E2018"; g.font = `600 44px ${HAND}`; g.textAlign = "center";
    text.split("\n").forEach((line, i, a) => g.fillText(line, w / 2, h / 2 + 10 + (i - (a.length - 1) / 2) * 50));
  });
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/* ---------------- electric guitar finish ----------------
 * One set of maps for the black solid-body guitar. The body's UVs are set in
 * models.js as a flat projection from the front: the left half of each map
 * is the front of the body, the right half is the back (mirrored, as if you
 * flipped the guitar over). Units below are guitar units (x across, y up from
 * the bottom edge of the body).
 *
 * Relic wear is drawn in layers, the way real nitro lacquer wears:
 *  1. black gloss everywhere,
 *  2. a dull, thinned ring where the paint is worn but not through,
 *  3. pale undercoat and bare wood in the middle of the worn spot,
 * plus fine scratches. The same spots also go into the roughness map (worn
 * = matte), the clearcoat map (worn = no gloss layer), and a height map
 * that becomes a normal map (chips sit a little lower).
 */
export const STRAT_UV = { x0: -1.75, x1: 1.75, y0: -0.15, y1: 4.75 };
export function stratFinish() {
  const W = 1024, H = 720, U = STRAT_UV;
  const sx = (W / 2) / (U.x1 - U.x0), sy = H / (U.y1 - U.y0);
  // guitar (x, y) -> canvas pixel, on the front (left half) or back (right half)
  const P = (x, y, back) => [back ? W / 2 + (U.x1 - x) * sx : (x - U.x0) * sx, (U.y1 - y) * sy];
  const r = rng(1957);

  // Worn spots: [x, y, radius x, radius y, angle, how far through (0..1), back?]
  const spots = [
    [-1.45, 1.6, 0.2, 0.42, -0.25, 0.75, false],  // forearm contour, bass side
    [0.95, 0.12, 0.3, 0.1, -0.35, 0.6, false],    // lower bout edge, treble side
    [-0.55, 0.02, 0.16, 0.07, 0.15, 0.45, false], // lower edge, small
    [-1.05, 4.6, 0.08, 0.06, 0, 0.45, false],     // bass horn tip chip
    [-1.5, 1.6, 0.16, 0.4, 0.25, 0.8, true],      // the same worn edge seen from the back
    [0.1, 2.3, 0.5, 0.34, 0.1, 0.55, true],       // belt-buckle rash on the back
  ];
  // Draw a blotchy patch: many small random dabs inside an ellipse, denser in
  // the middle, so the edge looks worn away and not like a clean oval.
  const blotch = (g, [x, y, rx, ry, a, deep, back], scale, fill) => {
    const [cx, cy] = P(x, y, back);
    for (let i = 0; i < 300 * deep; i++) {
      const t = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * scale;
      const px = Math.cos(t) * rx * d, py = Math.sin(t) * ry * d;
      const qx = px * Math.cos(a) - py * Math.sin(a), qy = px * Math.sin(a) + py * Math.cos(a);
      g.fillStyle = fill(d); g.beginPath();
      g.ellipse(cx + (back ? -qx : qx) * sx, cy - qy * sy, (0.02 + r() * 0.05) * sx, (0.015 + r() * 0.04) * sy, r() * 3, 0, 7); g.fill();
    }
  };
  const scratches = (g, n, color, back, box) => {
    g.strokeStyle = color; g.lineWidth = 0.8;
    for (let i = 0; i < n; i++) {
      const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]), a = r() * 6.3, l = 0.04 + r() * 0.18;
      const [ax, ay] = P(x, y, back), [bx, by] = P(x + Math.cos(a) * l, y + Math.sin(a) * l, back);
      g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2 + r() * 4, (ay + by) / 2 + r() * 4, bx, by); g.stroke();
    }
  };
  const all = [U.x0, U.y0, U.x1, U.y1];

  const color = canvas(W, H, (g) => {
    g.fillStyle = "#0B0B0D"; g.fillRect(0, 0, W, H);
    // very faint lacquer checking: thin lighter lines across the grain
    g.strokeStyle = "rgba(255,255,255,0.025)"; g.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const y = r() * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 30); g.stroke(); }
    for (const s of spots) {
      blotch(g, s, 1.25, () => "rgba(48,46,44,0.25)");                     // dull thinned paint
      blotch(g, s, 0.95 * s[5], (d) => (d < 0.55 ? "rgba(168,132,90,0.8)" : "rgba(190,184,170,0.35)")); // pale wood, a little undercoat at the rim
    }
    scratches(g, 220, "rgba(120,120,120,0.10)", false, all);
    scratches(g, 380, "rgba(140,140,140,0.16)", true, [-0.6, 1.6, 0.8, 3.0]);
  });
  const rough = canvas(W, H, (g) => {
    g.fillStyle = "rgb(38,38,38)"; g.fillRect(0, 0, W, H);             // glossy base (~0.15)
    scratches(g, 300, "rgb(110,110,110)", false, all);
    scratches(g, 500, "rgb(140,140,140)", true, [-0.6, 1.6, 0.8, 3.0]);
    for (const s of spots) { blotch(g, s, 1.25, () => "rgba(120,120,120,0.3)"); blotch(g, s, 0.95 * s[5], () => "rgb(185,185,185)"); }
  });
  const coat = canvas(W, H, (g) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    for (const s of spots) { blotch(g, s, 1.25, () => "rgba(0,0,0,0.18)"); blotch(g, s, 0.95 * s[5], () => "#000"); }
  });
  const height = canvas(W / 2, H / 2, (g, w, h) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    g.save(); g.scale(0.5, 0.5);
    // forearm contour: the surface slopes down toward the bass-side edge
    const [fx, fy] = P(-1.62, 1.5, false), gr = g.createRadialGradient(fx, fy, 2, fx, fy, 0.75 * sx);
    gr.addColorStop(0, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (const s of spots) blotch(g, s, 0.95 * s[5], () => "rgba(40,40,40,0.6)");
    scratches(g, 160, "rgba(60,60,60,0.8)", true, [-0.6, 1.6, 0.8, 3.0]);
    g.restore();
  });
  return { map: toTex(color, true), roughnessMap: toTex(rough, false), clearcoatMap: toTex(coat, false), normalMap: heightToNormal(height, 3) };
}

/* ======================= material sets (v2) =======================
 * Each function below returns an object of textures whose keys are
 * material property names ({ map, normalMap, roughnessMap }), so a caller
 * can write: new THREE.MeshStandardMaterial({ ...T.floorSet(), roughness: 1 }).
 * Note: three.js MULTIPLIES `roughness` by the roughness map's green channel,
 * so the maps below store the actual roughness and `roughness: 1` keeps it.
 */

/** Oak plank floor: staggered butt joints, per-plank tone, bevelled seams, worn satin finish. */
export function floorSet() {
  const W = 1024, rows = 8, ph = W / rows, r = rng(3), planks = [];
  for (let i = 0; i < rows; i++) {
    let x = r() * W, left = W;
    while (left > 0) {
      let len = Math.min(left, W * (0.34 + r() * 0.4));
      if (left - len < W * 0.22) len = left;              // no tiny offcuts at the end of a row
      const R = { x, y: i * ph, w: len, h: ph };
      planks.push({ R, hue: 21 + r() * 6, sat: 31 + r() * 9, lit: 30 + r() * 8, rough: 120 + r() * 40,
        plan: planGrain(R, r, { fibers: 34, rings: 5, figure: r() < 0.4 ? "cathedral" : "flat", ringsPerBoard: 9, pores: 260, knots: r() < 0.2 ? 1 : 0, amp: 1 + r() * 2.5 }) });
      x += len; left -= len;
    }
  }
  const worn = [0, 1, 2, 3, 4].map(() => [r() * W, r() * W, 90 + r() * 160]);
  const mott = noiseCanvas(256, 4, 4, 33), streak = noiseCanvas(256, 32, 3, 34);
  const paint = (S, mode) => canvas(S, S, (g) => {
    g.save(); g.scale(S / W, S / W);
    g.fillStyle = mode === "height" ? "#1c1c1c" : mode === "rough" ? "#d0d0d0" : "#24140b"; g.fillRect(0, 0, W, W);
    for (const p of planks) for (const ox of [0, -W]) {
      const R = p.R; if (R.x + ox >= W || R.x + ox + R.w <= 0) continue;
      g.save(); g.translate(ox, 0); g.beginPath(); g.rect(R.x + 1.5, R.y + 1.5, R.w - 3, R.h - 3); g.clip();
      if (mode === "color") {
        const grd = g.createLinearGradient(R.x, 0, R.x + R.w, 0);
        grd.addColorStop(0, hsl(p.hue, p.sat, p.lit - 1.5)); grd.addColorStop(0.5, hsl(p.hue, p.sat, p.lit + 1)); grd.addColorStop(1, hsl(p.hue + 1, p.sat, p.lit - 1));
        g.fillStyle = grd; g.fillRect(R.x, R.y, R.w, R.h);
      } else if (mode === "height") {
        // bevel: a few nested rectangles, each a bit higher, round the plank edges
        [70, 130, 175, 200].forEach((v, k) => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R.x + 1.5 + k * 1.2, R.y + 1.5 + k * 1.2, R.w - 3 - k * 2.4, R.h - 3 - k * 2.4); });
      } else { g.fillStyle = `rgb(${p.rough | 0},${p.rough | 0},${p.rough | 0})`; g.fillRect(R.x, R.y, R.w, R.h); }
      paintGrain(g, p.plan, WOOD_STYLE[mode]);
      if (mode === "color") {
        // darker edges where the bevel catches less light and dirt collects
        g.strokeStyle = "rgba(30,14,5,.35)"; g.lineWidth = 5; g.strokeRect(R.x + 1.5, R.y + 1.5, R.w - 3, R.h - 3);
        g.strokeStyle = "rgba(255,214,170,.06)"; g.lineWidth = 2; g.beginPath(); g.moveTo(R.x + 4, R.y + 5); g.lineTo(R.x + R.w - 4, R.y + 5); g.stroke();
      }
      g.restore();
    }
    // traffic wear: slightly lighter, duller finish
    if (mode !== "height") for (const [x, y, s] of worn) wrapped(W, W, x, y, s, (px, py) => {
      const gr = g.createRadialGradient(px, py, 1, px, py, s), c = mode === "color" ? "255,210,160" : "235,235,235";
      gr.addColorStop(0, `rgba(${c},${mode === "color" ? 0.06 : 0.22})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(px - s, py - s, s * 2, s * 2);
    });
    g.restore();
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = mode === "height" ? 0.1 : 0.35; g.drawImage(mott, 0, 0, S, S);
    g.globalAlpha = mode === "height" ? 0.15 : 0.4; for (let i = 0; i < rows; i++) g.drawImage(streak, (i * 37) % 200, 0, 48, 256, 0, (i * S) / rows, S, S / rows);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  });
  return setRepeat({ map: toTex(paint(1024, "color"), true), normalMap: heightToNormal(paint(512, "height"), 2.2), roughnessMap: toTex(paint(512, "rough"), false) }, [3, 3]);
}

/** Warm painted plaster: soft mottling, faint trowel marks, tiny pits. Seamless. */
export function plasterSet(repeat = [4, 2]) {
  const S = 512, r = rng(11), base = hexRgb("#EFD3AE");
  const n1 = fbm(256, 3, 4, 21), n2 = fbm(256, 5, 3, 22);
  // mottle: +/- ~3% luminance with a hint of warm/cool shift
  const mott = rgbPix(256, 256, (x, y, o) => {
    const i = y * 256 + x, l = 1 + (n1[i] - 0.5) * 0.08, t = (n2[i] - 0.5) * 0.03;
    o[0] = base[0] * l * (1 + t); o[1] = base[1] * l; o[2] = base[2] * l * (1 - t);
  });
  const strokes = [];
  for (let i = 0; i < 70; i++) strokes.push([r() * S, r() * S, 30 + r() * 90, r() * 6.3, 0.5 + r() * 1.4, 14 + r() * 40, r() < 0.5, 0.012 + r() * 0.022]);
  const pits = [];
  for (let i = 0; i < 260; i++) pits.push([r() * S, r() * S, 0.5 + r() * 1.4, 0.1 + r() * 0.2]);
  const trowel = (g, k, lite, dark) => {
    for (const [x, y, rad, a0, sweep, lw, light, al] of strokes) wrapped(S, S, x, y, rad + lw, (px, py) => {
      g.strokeStyle = light ? lite(al * k) : dark(al * k); g.lineWidth = lw * (g.canvas.width / S); const sc = g.canvas.width / S;
      g.beginPath(); g.arc(px * sc, py * sc, rad * sc, a0, a0 + sweep); g.stroke();
    });
  };
  const color = canvas(S, S, (g) => {
    g.drawImage(mott, 0, 0, S, S);
    trowel(g, 1, (a) => `rgba(255,248,235,${a})`, (a) => `rgba(150,105,70,${a * 0.7})`);
    // roller stipple: faint vertical streaks
    for (let i = 0; i < 40; i++) { const x = r() * S, lw = 8 + r() * 30, c = `rgba(${r() < 0.5 ? "255,250,240" : "160,120,90"},${0.003 + r() * 0.006})`; wrapped(S, S, x, 0, lw, (px) => { g.fillStyle = c; g.fillRect(px - lw / 2, 0, lw, S); }); }
    for (const [x, y, s, a] of pits) { g.fillStyle = `rgba(255,255,250,${a})`; g.beginPath(); g.arc(x - 0.6, y - 0.6, s * 1.2, 0, 7); g.fill(); g.fillStyle = `rgba(120,80,50,${a})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  });
  const hn = fbm(256, 24, 3, 23, 0.55), hlow = fbm(256, 4, 2, 24);
  const height = canvas(256, 256, (g) => {
    g.drawImage(grayPix(256, 256, (x, y) => 90 + 50 * hn[y * 256 + x] + 40 * hlow[y * 256 + x]), 0, 0);
    trowel(g, 2.5, (a) => `rgba(255,255,255,${a})`, (a) => `rgba(0,0,0,${a})`);
    for (const [x, y, s] of pits) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(x / 2, y / 2, Math.max(0.6, s / 2), 0, 7); g.fill(); }
  });
  const rough = canvas(256, 256, (g) => {
    g.drawImage(grayPix(256, 256, (x, y) => 222 + 22 * (n1[y * 256 + x] - 0.5)), 0, 0);
    trowel(g, 1.5, (a) => `rgba(170,170,170,${a})`, (a) => `rgba(250,250,250,${a})`);
  });
  return setRepeat({ map: toTex(color, true), normalMap: heightToNormal(height, 1.6), roughnessMap: toTex(rough, false) }, repeat);
}

/* ---------------- woven fabric ----------------
 * A woven cloth is two sets of threads: warp (vertical) and weft
 * (horizontal). At every crossing one of them is on top. For each pixel we
 * work out which thread is on top and how far we are from its center, which
 * gives a rounded "tube" profile. Linen threads also vary in thickness along
 * their length ("slubs").
 */
const FABRIC_DEFAULTS = { linen: "#E9DCC4", felt: "#2C3B5E", canvas: "#6E5B45", bookcloth: "#5E4A63" };

function feltTile(color, seed = 5) {
  // dense matted fibers: thousands of short curly strokes in every direction
  const S = 256, r = rng(seed), [h, s, l] = hexHsl(color);
  const col = canvas(S, S, (g) => { g.fillStyle = color; g.fillRect(0, 0, S, S); });
  const hei = canvas(S, S, (g) => { g.drawImage(noiseCanvas(S, 16, 3, seed + 9, 80, 176), 0, 0); });
  const gc = col.getContext("2d"), gh = hei.getContext("2d");
  gc.lineCap = gh.lineCap = "round";
  for (let i = 0; i < 5200; i++) {
    const x = r() * S, y = r() * S, a = r() * 6.3, len = 3 + r() * 9, b = (r() - 0.5) * 8, lw = 0.4 + r() * 0.9, up = r() < 0.5;
    const cA = up ? hsl(h - 4, s - 8, l + 10 + r() * 10, 0.1 + r() * 0.16) : hsl(h + 4, s, l - 8 - r() * 6, 0.12 + r() * 0.16);
    const hA = up ? `rgba(255,255,255,${0.2 + r() * 0.2})` : `rgba(0,0,0,${0.2 + r() * 0.2})`;
    wrapped(S, S, x, y, len, (px, py) => {
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len, mx = (px + ex) / 2 - Math.sin(a) * b, my = (py + ey) / 2 + Math.cos(a) * b;
      for (const [g, c] of [[gc, cA], [gh, hA]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); }
    });
  }
  gc.globalCompositeOperation = "soft-light"; gc.globalAlpha = 0.22; gc.drawImage(noiseCanvas(S, 16, 3, seed + 3), 0, 0); gc.globalCompositeOperation = "source-over"; gc.globalAlpha = 1;
  return { col, hei };
}

export function fabricSet({ color, kind = "linen", repeat = [4, 4] } = {}) {
  color = color || FABRIC_DEFAULTS[kind] || "#E9DCC4";
  const S = 256;
  if (kind === "felt") {
    const { col, hei } = feltTile(color, 5);
    const rough = grayPix(S, S, (x, y) => 235 + ((x * 7 + y * 13) % 17) - 8);
    return setRepeat({ map: toTex(col, true), normalMap: heightToNormal(hei, 2.4), roughnessMap: toTex(rough, false) }, repeat);
  }
  const r = rng(kind.length * 17 + 3);
  const p = kind === "bookcloth" ? 4 : 8, n = S / p, K = 6;
  const twill = kind === "canvas", slubby = kind === "linen";
  // per-thread thickness, color and slubs (thickness wobble along the length)
  const thread = () => Array.from({ length: n }, () => ({ w: 0.78 + r() * 0.2, t: 1 + (r() - 0.5) * (slubby ? 0.16 : 0.08), s: Array.from({ length: K }, () => (r() < (slubby ? 0.2 : 0.05) ? 1.12 + r() * 0.15 : 0.9 + r() * 0.12)) }));
  const warp = thread(), weft = thread();
  const slub = (T, v) => { const f = (v / S) * K, i = Math.floor(f), t = f - i, a = T.s[i % K], b = T.s[(i + 1) % K], s = (1 - Math.cos(t * Math.PI)) / 2; return a + (b - a) * s; };
  const prof = (t, wd) => { const c = (t - 0.5) / (0.5 * wd); return c >= 1 || c <= -1 ? 0 : Math.sqrt(1 - c * c); };
  const fuzz = fbm(S, 64, 2, 9, 0.6), low = fbm(S, 4, 3, 10);
  const over = (i, j) => (twill ? ((i - j) % 3 + 3) % 3 !== 0 : ((i + j) & 1) === 0);
  const H = new Float32Array(S * S), TONE = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (x / p) | 0, j = (y / p) | 0, fu = x / p - i, fv = y / p - j, A = warp[i], B = weft[j];
    const pw = prof(fu, Math.min(1, A.w * slub(A, y))), pf = prof(fv, Math.min(1, B.w * slub(B, x)));
    let hgt, t;
    if (over(i, j)) { hgt = Math.max(pw * (0.82 + 0.18 * Math.sin(Math.PI * fv)), 0.5 * pf); t = A.t; }
    else { hgt = Math.max(pf * (0.82 + 0.18 * Math.sin(Math.PI * fu)), 0.5 * pw); t = B.t; }
    const k = y * S + x;
    H[k] = Math.min(1, hgt * (slubby ? 0.82 + 0.36 * fuzz[k] : 0.92 + 0.16 * fuzz[k]));
    TONE[k] = t * (1 + (low[k] - 0.5) * 0.06);
  }
  const [cr, cg, cb] = hexRgb(color);
  const lo = slubby ? 0.8 : 0.72, hi = slubby ? 0.26 : 0.36;
  const map = rgbPix(S, S, (x, y, o) => { const k = y * S + x, sh = (lo + hi * H[k]) * TONE[k]; o[0] = cr * sh; o[1] = cg * sh; o[2] = cb * sh; });
  const height = grayPix(S, S, (x, y) => 255 * H[y * S + x]);
  const rb = { linen: 238, canvas: 228, bookcloth: 205 }[kind] ?? 230;
  const rough = grayPix(S, S, (x, y) => rb - 22 * H[y * S + x]);
  return setRepeat({ map: toTex(map, true), normalMap: heightToNormal(height, kind === "bookcloth" ? 1.2 : slubby ? 1.2 : 1.6), roughnessMap: toTex(rough, false) }, repeat);
}

/** Navy felt desk mat (1:1 color map) with a stitched edge, wrist wear and a ghost mug ring. */
export function matSet() {
  const W = 1024, H = 512, r = rng(5), navy = "#2C3B5E";
  const { col, hei } = feltTile(navy, 5);
  const wear = [[W * 0.5, H * 0.84, W * 0.3, H * 0.15], [W * 0.36, H * 0.8, W * 0.1, H * 0.09], [W * 0.64, H * 0.8, W * 0.1, H * 0.09]];
  const ring = [W * 0.82, H * 0.25, 40];
  const ellipse = (g, [x, y, rx, ry], c0, c1) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 1, 0, 0, rx); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  // stitch positions along a rectangle inset 18 px from the edge
  const stitches = [], inset = 18, len = 11, gap = 6;
  for (const [x0, y0, x1, y1] of [[inset, inset, W - inset, inset], [W - inset, inset, W - inset, H - inset], [W - inset, H - inset, inset, H - inset], [inset, H - inset, inset, inset]]) {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    for (let d = 3; d + len < L; d += len + gap) stitches.push([x0 + ux * d, y0 + uy * d, x0 + ux * (d + len), y0 + uy * (d + len), ux, uy, r()]);
  }
  const color = canvas(W, H, (g) => {
    g.fillStyle = g.createPattern(col, "repeat"); g.fillRect(0, 0, W, H);
    // large-scale, non-repeating tone drift
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = 0.45; g.drawImage(noiseCanvas(256, 3, 3, 15), 0, 0, W, H); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    for (const e of wear) ellipse(g, e, "rgba(140,160,205,.09)", "rgba(140,160,205,0)");
    // ghost of a mug ring: a faint, slightly broken darker circle
    const [mx, my, mr] = ring;
    g.fillStyle = "rgba(10,14,30,.04)"; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    for (let a = 0; a < Math.PI * 2; a += 0.15) { g.strokeStyle = `rgba(12,16,34,${0.06 + r() * 0.14})`; g.lineWidth = 2.5 + r() * 2.5; g.beginPath(); g.arc(mx + 1.5, my, mr + (r() - 0.5) * 1.5, a, a + 0.17); g.stroke(); }
    g.strokeStyle = "rgba(12,16,34,.06)"; g.lineWidth = 2; g.beginPath(); g.arc(mx - 4, my + 3, mr - 2, 0.4, 3.6); g.stroke();
    // bound edge: slightly compressed and darker outside the stitching
    const edge = (a, b) => { g.strokeStyle = `rgba(8,12,26,${a})`; g.lineWidth = b; g.strokeRect(b / 2, b / 2, W - b, H - b); };
    edge(0.18, 20); edge(0.18, 8); edge(0.25, 3);
    // stitches: shadow, thread body, highlight, a little twist, needle holes
    g.lineCap = "round";
    for (const [x0, y0, x1, y1, ux, uy, k] of stitches) {
      g.strokeStyle = "rgba(6,8,18,.55)"; g.lineWidth = 4.2; g.beginPath(); g.moveTo(x0 + 1, y0 + 1.6); g.lineTo(x1 + 1, y1 + 1.6); g.stroke();
      g.strokeStyle = hsl(36, 38 + k * 10, 76 + k * 6); g.lineWidth = 3.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = "rgba(255,250,236,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 - uy * 0.7 + ux, y0 + ux * -0.7 + uy); g.lineTo(x1 - uy * 0.7 - ux, y1 - ux * 0.7 - uy); g.stroke();
      g.strokeStyle = "rgba(120,92,60,.35)"; g.lineWidth = 0.8;
      for (const t of [0.33, 0.66]) { const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t; g.beginPath(); g.moveTo(cx - uy * 1.5 - ux, cy + ux * 1.5 - uy); g.lineTo(cx + uy * 1.5 + ux, cy - ux * 1.5 + uy); g.stroke(); }
      g.fillStyle = "rgba(5,7,16,.7)"; for (const [hx, hy] of [[x0 - ux * 1.5, y0 - uy * 1.5], [x1 + ux * 1.5, y1 + uy * 1.5]]) { g.beginPath(); g.arc(hx, hy, 1.2, 0, 7); g.fill(); }
    }
  });
  const rough = canvas(W / 2, H / 2, (g) => {
    g.fillStyle = "rgb(248,248,248)"; g.fillRect(0, 0, W / 2, H / 2); g.scale(0.5, 0.5);
    for (const e of wear) ellipse(g, e, "rgba(200,200,200,.8)", "rgba(200,200,200,0)");
    g.strokeStyle = "rgba(215,215,215,.8)"; g.lineWidth = 5; g.beginPath(); g.arc(ring[0], ring[1], ring[2], 0, 7); g.stroke();
    g.strokeStyle = "rgb(190,190,190)"; g.lineWidth = 3.5; g.lineCap = "round";
    for (const [x0, y0, x1, y1] of stitches) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  });
  const normalMap = heightToNormal(hei, 2.4, [4, 2]);
  return { map: toTex(color, true), normalMap, roughnessMap: toTex(rough, false) };
}

/** Metal finishes: "brushed", "cast" (powder coat orange peel), "aged" (smudges, fingerprints). */
export function metalSet({ kind = "brushed", color = "#C3C7CE", repeat = [1, 1] } = {}) {
  const S = 256, r = rng(kind.length * 41 + 7), [cr, cg, cb] = hexRgb(color);
  let hgt, rough, tint;
  if (kind === "brushed") {
    // each row of pixels is one "scratch" from the abrasive pad; its depth
    // drifts slowly along x. A light blur across rows softens it.
    const row = new Float32Array(S * S), K = 4;
    for (let y = 0; y < S; y++) {
      const base = r(), knots = Array.from({ length: K }, () => r());
      for (let x = 0; x < S; x++) { const f = (x / S) * K, i = f | 0, t = f - i, s = (1 - Math.cos(t * Math.PI)) / 2; row[y * S + x] = base * 0.7 + (knots[i] + (knots[(i + 1) % K] - knots[i]) * s) * 0.3; }
    }
    const B = (x, y) => row[((y + S) % S) * S + x];
    const v = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) v[y * S + x] = (B(x, y - 1) + 2 * B(x, y) + B(x, y + 1)) / 4;
    const low = fbm(S, 4, 2, 61);
    hgt = grayPix(S, S, (x, y) => 90 + 80 * v[y * S + x]);
    rough = grayPix(S, S, (x, y) => 70 + 50 * v[y * S + x] + 25 * (low[y * S + x] - 0.5));
    tint = (x, y) => 0.96 + 0.07 * v[y * S + x] + 0.03 * (low[y * S + x] - 0.5);
  } else if (kind === "cast") {
    const n = fbm(S, 24, 3, 62, 0.5), low = fbm(S, 4, 2, 63);
    hgt = grayPix(S, S, (x, y) => 70 + 120 * n[y * S + x] + (r() - 0.5) * 8);
    rough = grayPix(S, S, (x, y) => 138 + 24 * (n[y * S + x] - 0.5) + 18 * (low[y * S + x] - 0.5));
    tint = (x, y) => 0.97 + 0.04 * n[y * S + x] + 0.03 * (low[y * S + x] - 0.5);
  } else {
    const low = fbm(S, 4, 3, 64), fine = fbm(S, 32, 2, 65);
    hgt = canvas(S, S, (g) => {
      g.drawImage(grayPix(S, S, (x, y) => 118 + 20 * fine[y * S + x]), 0, 0);
      for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, a = r() * 6.3, l = 6 + r() * 30, al = 0.1 + r() * 0.25; wrapped(S, S, x, y, l, (px, py) => { g.strokeStyle = `rgba(0,0,0,${al})`; g.lineWidth = 0.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }); }
    });
    rough = canvas(S, S, (g) => {
      g.drawImage(grayPix(S, S, (x, y) => 92 + 50 * (low[y * S + x] - 0.5)), 0, 0);
      for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S, s = 12 + r() * 30, c = r() < 0.6 ? "170,170,170" : "60,60,60"; wrapped(S, S, x, y, s, (px, py) => { const gr = g.createRadialGradient(px, py, 1, px, py, s); gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(px - s, py - s, s * 2, s * 2); }); }
      // fingerprints: broken concentric ridges, slightly duller than the metal
      for (let f = 0; f < 4; f++) {
        const x = 30 + r() * (S - 60), y = 30 + r() * (S - 60), rot = r() * 6.3;
        g.save(); g.translate(x, y); g.rotate(rot);
        for (let k = 1; k < 13; k++) for (let a = 0; a < 6.3; a += 0.5 + r() * 0.6) { g.strokeStyle = `rgba(175,175,175,${0.15 + r() * 0.25})`; g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, 0, k * 1.6, k * 2.2, 0, a, a + 0.4 + r() * 0.5); g.stroke(); }
        g.restore();
      }
    });
    tint = (x, y) => 0.9 + 0.12 * low[y * S + x];
  }
  const map = rgbPix(S, S, (x, y, o) => { const t = tint(x, y); o[0] = cr * t; o[1] = cg * t; o[2] = cb * t; });
  return setRepeat({ map: toTex(map, true), normalMap: heightToNormal(hgt, kind === "cast" ? 1.4 : kind === "brushed" ? 1.2 : 0.8), roughnessMap: toTex(rough, false) }, repeat);
}

/**
 * Stoneware glaze or unglazed terracotta, for lathe/cylinder UVs (u around,
 * v up). Tiles horizontally only. Canvas top (y = 0) is v = 1 (the rim).
 */
export function ceramicSet({ color, speckle = true, kind = "glaze" } = {}) {
  const W = 512, H = 512, r = rng(kind === "glaze" ? 404 : 505), tc = kind === "terracotta";
  color = color || (tc ? "#B8643F" : "#D9C9AF");
  const [hh, ss, ll] = hexHsl(color);
  const wrapX = (x, s, draw) => { for (const ox of [-W, 0, W]) if (x + ox + s >= 0 && x + ox - s <= W) draw(x + ox); };
  const mott = noiseCanvas(256, 6, 4, tc ? 71 : 72);
  const specks = [];
  if (speckle || tc) for (let i = 0; i < (tc ? 2600 : 1500); i++) specks.push([r() * W, r() * H, 0.4 + Math.pow(r(), 3) * 1.6, r()]);
  const tide = (x) => H * 0.8 + 10 * Math.sin((x / W) * Math.PI * 6 + 1) + 5 * Math.sin((x / W) * Math.PI * 14 + 2);
  const color2 = canvas(W, H, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, H);
    if (tc) { grd.addColorStop(0, hsl(hh, ss, ll + 3)); grd.addColorStop(0.7, hsl(hh, ss, ll)); grd.addColorStop(1, hsl(hh, ss - 4, ll - 4)); }
    else { grd.addColorStop(0, hsl(hh, ss - 6, ll + 6)); grd.addColorStop(0.06, hsl(hh, ss, ll + 1)); grd.addColorStop(0.75, hsl(hh, ss + 2, ll - 1)); grd.addColorStop(1, hsl(hh - 3, ss + 10, ll - 9)); }
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = tc ? 0.3 : 0.4; g.drawImage(mott, 0, 0, W, H); g.drawImage(mott, -W / 2, 0, W, H); g.drawImage(mott, W / 2, 0, W, H);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (!tc) {
      // glaze runs: slightly darker, richer streaks that pool toward the foot
      for (let i = 0; i < 22; i++) {
        const x = r() * W, wd = 5 + r() * 18, y0 = H * (0.03 + r() * 0.2), y1 = y0 + H * (0.25 + r() * 0.6), a = 0.04 + r() * 0.06;
        wrapX(x, wd, (px) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, hsl(hh - 2, ss + 8, ll - 12, 0)); gr.addColorStop(0.4, hsl(hh - 2, ss + 8, ll - 12, a)); gr.addColorStop(1, hsl(hh - 2, ss + 8, ll - 12, 0)); g.fillStyle = gr; g.beginPath(); g.ellipse(px, (y0 + y1) / 2, wd / 2, (y1 - y0) / 2, 0, 0, 7); g.fill(); });
      }
    } else {
      // water stain band at the bottom with a darker tide line, then salt bloom
      // several offset, faint layers give the stain a soft, soaked-in edge
      for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(70,32,18,.06)"; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, tide(x) - 6 + k * 4 + Math.sin(x * 0.05 + k) * 2); g.lineTo(W, H); g.fill(); }
      for (const [lw, a] of [[7, 0.05], [2.5, 0.1]]) { g.strokeStyle = `rgba(60,26,14,${a})`; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, tide(x) - 5); g.stroke(); }
      for (let i = 0; i < 1800; i++) {
        const nearTide = r() < 0.6, x = r() * W, y = nearTide ? tide(x) - 4 - Math.pow(r(), 2) * 40 : r() * H * 0.7, s = 1 + r() * 4, a = 0.03 + r() * 0.07;
        wrapX(x, s, (px) => { g.fillStyle = `rgba(242,228,210,${a})`; g.beginPath(); g.arc(px, y, s, 0, 7); g.fill(); });
      }
    }
    for (const [x, y, s, k] of specks) wrapX(x, s * 3, (px) => {
      if (!tc && k < 0.15) { g.fillStyle = "rgba(120,80,50,.12)"; g.beginPath(); g.arc(px, y, s * 2.6, 0, 7); g.fill(); }
      g.fillStyle = tc ? (k < 0.5 ? `rgba(70,35,20,${0.25 + k * 0.3})` : `rgba(240,200,160,${0.15 + k * 0.15})`) : `rgba(62,40,26,${0.45 + k * 0.45})`;
      g.beginPath(); g.arc(px, y, s, 0, 7); g.fill();
    });
  });
  const fineN = fbm(256, tc ? 64 : 16, 3, 73, tc ? 0.6 : 0.45);
  const height = canvas(256, 256, (g) => {
    g.drawImage(grayPix(256, 256, (x, y) => (tc ? 70 + 120 * fineN[y * 256 + x] : 105 + 50 * fineN[y * 256 + x])), 0, 0);
    for (const [x, y, s, k] of specks) { g.fillStyle = tc ? (k < 0.5 ? "rgba(0,0,0,.5)" : "rgba(255,255,255,.5)") : "rgba(0,0,0,.35)"; g.beginPath(); g.arc(x / 2, y / 2, Math.max(0.5, s / 2), 0, 7); g.fill(); }
  });
  const rough = canvas(256, 256, (g) => {
    g.drawImage(grayPix(256, 256, (x, y) => (tc ? 238 + 14 * (fineN[y * 256 + x] - 0.5) : 46 + 26 * (fineN[y * 256 + x] - 0.5))), 0, 0);
    if (tc) { g.fillStyle = "rgba(200,200,200,.5)"; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= W; x += 8) g.lineTo(x / 2, tide(x) / 2); g.lineTo(256, 256); g.fill(); }
    else { g.fillStyle = "rgba(160,160,160,.8)"; for (const [x, y, s] of specks) g.fillRect(x / 2, y / 2, Math.max(0.6, s / 2), Math.max(0.6, s / 2)); }
  });
  return setRepeat({ map: toTex(color2, true), normalMap: heightToNormal(height, tc ? 1.8 : 0.9), roughnessMap: toTex(rough, false) }, [1, 1], true);
}

/** Cork board: granules of mixed size and tone, with real height detail. */
export function corkSet({ repeat = [1, 1] } = {}) {
  const S = 512, r = rng(808);
  const col = canvas(S, S, (g) => { g.fillStyle = "#7A4E2E"; g.fillRect(0, 0, S, S); });
  const hei = canvas(S, S, (g) => { g.fillStyle = "#262626"; g.fillRect(0, 0, S, S); });
  const gc = col.getContext("2d"), gh = hei.getContext("2d");
  for (let i = 0; i < 11000; i++) {
    const x = r() * S, y = r() * S, rad = 1.9 + Math.pow(r(), 2.2) * 7, n = 5 + ((r() * 3) | 0), rot = r() * 6.3;
    const pts = []; for (let k = 0; k < n; k++) { const a = rot + (k / n) * Math.PI * 2, d = rad * (0.65 + r() * 0.5); pts.push(Math.cos(a) * d, Math.sin(a) * d); }
    const c = hsl(26 + r() * 10, 38 + r() * 18, 40 + r() * 24), hv = 110 + r() * 130 | 0;
    wrapped(S, S, x, y, rad * 1.2, (px, py) => {
      for (const [g, f] of [[gc, c], [gh, `rgb(${hv},${hv},${hv})`]]) { g.fillStyle = f; g.beginPath(); for (let k = 0; k < pts.length; k += 2) g.lineTo(px + pts[k], py + pts[k + 1]); g.closePath(); g.fill(); }
    });
  }
  for (let i = 0; i < 1400; i++) { const x = r() * S, y = r() * S, s = 0.5 + r() * 1.3; gc.fillStyle = `rgba(50,26,12,${0.3 + r() * 0.4})`; gc.beginPath(); gc.arc(x, y, s, 0, 7); gc.fill(); gh.fillStyle = "rgba(0,0,0,.7)"; gh.beginPath(); gh.arc(x, y, s, 0, 7); gh.fill(); }
  gc.globalCompositeOperation = "soft-light"; gc.globalAlpha = 0.5; gc.drawImage(noiseCanvas(256, 5, 3, 809), 0, 0, S, S); gc.globalCompositeOperation = "source-over"; gc.globalAlpha = 1;
  const rough = canvas(256, 256, (g) => { g.fillStyle = "rgb(240,240,240)"; g.fillRect(0, 0, 256, 256); g.globalAlpha = 0.15; g.drawImage(hei, 0, 0, 256, 256); });
  return setRepeat({ map: toTex(col, true), normalMap: heightToNormal(hei, 2.6), roughnessMap: toTex(rough, false) }, repeat);
}

/** Fine pebbled leather / vinyl (Worley cells = pebbles, cell borders = creases). */
export function leatherSet({ color = "#3A2A22", repeat = [4, 4] } = {}) {
  const S = 256, { f1, f2, id } = worley(S, 32, 909), fine = fbm(S, 64, 2, 910, 0.6), low = fbm(S, 4, 3, 911);
  const H = new Float32Array(S * S);
  for (let i = 0; i < H.length; i++) { const e = Math.min(1, (f2[i] - f1[i]) / 0.16); H[i] = Math.pow(e * e * (3 - 2 * e), 0.7) * (0.85 + 0.15 * id[i]) * (0.92 + 0.08 * fine[i]); }
  const [cr, cg, cb] = hexRgb(color);
  const map = rgbPix(S, S, (x, y, o) => { const k = y * S + x, t = (0.86 + 0.18 * H[k]) * (1 + (id[k] - 0.5) * 0.05) * (1 + (low[k] - 0.5) * 0.08); o[0] = cr * t; o[1] = cg * t; o[2] = cb * t; });
  const rough = grayPix(S, S, (x, y) => { const k = y * S + x; return 130 + (1 - H[k]) * 45 + (low[k] - 0.5) * 30; });
  return setRepeat({ map: toTex(map, true), normalMap: heightToNormal(grayPix(S, S, (x, y) => 255 * H[y * S + x]), 2), roughnessMap: toTex(rough, false) }, repeat);
}

/** Stacked page edges seen from the side (u along the edge, v across the thickness). */
export function pageEdges(w = 256, h = 64) {
  return canvasTexture(w, h, (g) => {
    const r = rng(1212);
    g.fillStyle = "#F1E6CF"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 0.9 + r() * 0.9) {
      const f = 0.02 + r() * 0.05, p = r() * 6.3, am = 0.2 + r() * 0.5;
      g.strokeStyle = r() < 0.75 ? `rgba(130,100,70,${0.12 + r() * 0.2})` : `rgba(255,252,240,${0.3 + r() * 0.3})`;
      g.lineWidth = 0.5 + r() * 0.5; g.beginPath();
      for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin(x * f + p) * am);
      g.stroke();
    }
    // aging: outer pages and the corners yellow first
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "rgba(176,130,70,.35)"); v.addColorStop(0.2, "rgba(176,130,70,0)"); v.addColorStop(0.8, "rgba(176,130,70,0)"); v.addColorStop(1, "rgba(176,130,70,.35)");
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    const u = g.createLinearGradient(0, 0, w, 0);
    u.addColorStop(0, "rgba(160,120,70,.2)"); u.addColorStop(0.12, "rgba(160,120,70,0)"); u.addColorStop(0.88, "rgba(160,120,70,0)"); u.addColorStop(1, "rgba(160,120,70,.2)");
    g.fillStyle = u; g.fillRect(0, 0, w, h);
  });
}

/* ---------------- the view out of the window ----------------
 * Painted like a background in an animated film: big simple shapes, depth
 * from atmospheric haze (far things are paler and pinker), and light that
 * comes from one low sun on the left.
 */
export function skyView() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(1993), SX = 300, SY = 640;
    // 1. sky gradient: dusty lavender at the top, warm gold toward the horizon
    const sky = g.createLinearGradient(0, 0, 0, h);
    [[0, "#BBA9C2"], [0.22, "#E3BDB4"], [0.42, "#F8D3A6"], [0.6, "#FFD796"], [0.72, "#FDBE78"], [0.88, "#F2A066"], [1, "#E08A5A"]].forEach(([t, c]) => sky.addColorStop(t, c));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // 2. sun glow
    const glow = (rad, stops) => { const gr = g.createRadialGradient(SX, SY, 0, SX, SY, rad); stops.forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
    glow(700, [[0, "rgba(255,240,205,.75)"], [0.25, "rgba(255,225,170,.35)"], [1, "rgba(255,210,150,0)"]]);
    glow(120, [[0, "rgba(255,253,245,1)"], [0.3, "rgba(255,248,225,.95)"], [0.36, "rgba(255,240,200,.5)"], [1, "rgba(255,230,180,0)"]]);

    // 3. clouds, lit from below: cooler pink-lavender tops, golden bellies
    const cloud = (cx, cy, len, thick, n, near) => {
      const puffs = [];
      // a row of overlapping puffs along the base, then smaller ones on top
      // ("cauliflower" tops); everything is cut off flat at the base line
      for (let k = 0; k < n; k++) { const t = k / (n - 1), rad = thick * (0.5 + 0.5 * Math.sin(Math.PI * t)) * (0.75 + r() * 0.4); puffs.push([cx + (t - 0.5) * len * 0.9, cy - rad * 0.35, rad]); }
      for (let k = 0; k < n * 0.6; k++) { const t = 0.2 + r() * 0.6, rad = thick * (0.35 + r() * 0.45) * Math.sin(Math.PI * t); puffs.push([cx + (t - 0.5) * len * 0.8, cy - thick * (0.6 + r() * 0.4), rad]); }
      const path = () => { g.beginPath(); for (const [x, y, s] of puffs) { g.moveTo(x + s, y); g.arc(x, y, s, 0, Math.PI * 2); } };
      g.save(); g.beginPath(); g.rect(0, 0, w, cy + thick * 0.18); g.clip();
      const sunK = Math.max(0, 1 - Math.hypot(cx - SX, cy - SY) / 900);
      // soft halo so the edges are not cut-out sharp
      for (const [x, y, s] of puffs) { const gr = g.createRadialGradient(x, y, s * 0.6, x, y, s * 1.35); gr.addColorStop(0, `rgba(255,215,190,${0.18 * near})`); gr.addColorStop(1, "rgba(255,215,190,0)"); g.fillStyle = gr; g.fillRect(x - s * 1.4, y - s * 1.4, s * 2.8, s * 2.8); }
      const top = cy - thick * 1.1, body = g.createLinearGradient(0, top, 0, cy + thick * 0.2);
      body.addColorStop(0, `rgba(${200 + 30 * sunK | 0},${160 + 30 * sunK | 0},${172 + 10 * sunK | 0},${0.8 * near})`);
      body.addColorStop(0.65, `rgba(240,${180 + 25 * sunK | 0},160,${0.85 * near})`);
      body.addColorStop(1, `rgba(255,${222 + 25 * sunK | 0},${170 + 40 * sunK | 0},${0.95 * near})`);
      path(); g.fillStyle = body; g.fill();
      // golden light along the underside of each puff
      g.save(); path(); g.clip();
      for (const [x, y, s] of puffs) { const gr = g.createRadialGradient(x - s * 0.3, y + s * 1.05, 0, x - s * 0.3, y + s * 1.05, s * 1.1); gr.addColorStop(0, `rgba(255,245,215,${0.3 + 0.3 * sunK})`); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(x - s * 1.5, y - s * 0.5, s * 3, s * 2.5); }
      // bright, flat underside
      const base = g.createLinearGradient(0, cy - thick * 0.25, 0, cy + thick * 0.18); base.addColorStop(0, "rgba(255,240,205,0)"); base.addColorStop(1, `rgba(255,244,215,${0.7 * near})`);
      g.fillStyle = base; g.fillRect(cx - len, cy - thick * 0.25, len * 2, thick * 0.45);
      g.restore(); g.restore();
    };
    // high wisps
    for (const [x, y, l] of [[260, 120, 380], [620, 70, 300], [180, 250, 260]]) { g.strokeStyle = "rgba(250,220,215,.35)"; g.lineCap = "round"; for (let k = 0; k < 7; k++) { g.lineWidth = 2 + r() * 5; g.beginPath(); const yy = y + k * 6 + r() * 4, xx = x + (r() - 0.5) * 60; g.moveTo(xx - l / 2, yy + 8); g.quadraticCurveTo(xx, yy - 6, xx + l / 2 * (0.6 + r() * 0.4), yy + 2); g.stroke(); } }
    cloud(470, 330, 420, 58, 11, 1);
    cloud(140, 410, 300, 40, 8, 0.95);
    cloud(760, 470, 360, 44, 9, 0.95);
    // low stratus bands near the horizon, glowing where they cross the sun
    for (let i = 0; i < 9; i++) {
      const y = 540 + r() * 70, x = r() * w, l = 180 + r() * 380, th = 3 + r() * 7, near = Math.max(0, 1 - Math.abs(x - SX) / 600);
      const gr = g.createLinearGradient(x - l / 2, 0, x + l / 2, 0), c = `rgba(255,${210 + 35 * near | 0},${170 + 50 * near | 0},`;
      gr.addColorStop(0, c + "0)"); gr.addColorStop(0.3, c + (0.35 + 0.4 * near) + ")"); gr.addColorStop(0.7, c + (0.35 + 0.4 * near) + ")"); gr.addColorStop(1, c + "0)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, l / 2, th, 0, 0, 7); g.fill();
      g.fillStyle = `rgba(214,150,140,${0.18 * (1 - near)})`; g.beginPath(); g.ellipse(x + 10, y - th * 0.6, l * 0.4, th * 0.5, 0, 0, 7); g.fill();
    }

    // 4. rooftops in three layers, far to near
    const skyline = (base, minH, maxH, fill, windows, rim) => {
      const tops = [], blds = []; let x = -20;
      g.beginPath(); g.moveTo(-20, h);
      while (x < w + 20) {
        const bw = 50 + r() * 110, top = base - minH - r() * (maxH - minH), type = r();
        blds.push([x, top, bw]);
        g.lineTo(x, top);
        if (type < 0.45) { const rh = 18 + r() * 34; g.lineTo(x + bw / 2, top - rh); tops.push([x, top, x + bw / 2, top - rh, x + bw, top]); }
        else if (type < 0.7) { g.lineTo(x + 4, top); g.lineTo(x + 4, top - 6); g.lineTo(x + bw - 4, top - 6); g.lineTo(x + bw - 4, top); tops.push([x, top - 6, x + bw, top - 6]); }
        else { const rh = 10 + r() * 16; g.lineTo(x + bw * 0.25, top - rh); g.lineTo(x + bw * 0.75, top - rh); tops.push([x, top, x + bw * 0.25, top - rh, x + bw * 0.75, top - rh, x + bw, top]); }
        g.lineTo(x + bw, top);
        x += bw;
      }
      g.lineTo(w + 20, h); g.closePath(); g.fillStyle = fill; g.fill();
      // small tone differences between neighbouring buildings
      for (const [bx, top, bw] of blds) { g.fillStyle = r() < 0.5 ? `rgba(255,210,180,${r() * 0.06})` : `rgba(40,20,30,${r() * 0.08})`; g.fillRect(bx, top, bw, h - top); }
      // chimneys and antennas on some roofs
      for (const [bx, top, bw] of blds) {
        if (r() < 0.45) { const cx = bx + bw * (0.2 + r() * 0.6), ch = 14 + r() * 22; g.fillStyle = fill; g.fillRect(cx, top - ch - 18, 9 + r() * 6, ch + 18); g.fillRect(cx - 2, top - ch - 22, 14 + r() * 6, 5); }
        if (r() < 0.25) { g.strokeStyle = fill; g.lineWidth = 1.5; const ax = bx + bw * r(); g.beginPath(); g.moveTo(ax, top); g.lineTo(ax, top - 40 - r() * 30); g.moveTo(ax - 9, top - 30); g.lineTo(ax + 9, top - 30); g.stroke(); }
      }
      if (rim) { g.strokeStyle = rim; g.lineWidth = 2; for (const t of tops) { g.beginPath(); for (let k = 0; k < t.length; k += 2) g.lineTo(t[k], t[k + 1]); g.stroke(); } }
      if (windows) for (const [bx, top, bw] of blds) {
        const cols = Math.max(1, Math.floor(bw / 34)), rows = Math.floor((h - top) / 42);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const wx = bx + 12 + i * ((bw - 24) / cols), wy = top + 18 + j * 42, lit = r() < windows;
          if (lit) { const gr = g.createRadialGradient(wx + 7, wy + 9, 1, wx + 7, wy + 9, 22); gr.addColorStop(0, "rgba(255,190,100,.35)"); gr.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = gr; g.fillRect(wx - 16, wy - 14, 46, 46); }
          if (!lit && r() < 0.35) continue;
          g.fillStyle = lit ? (r() < 0.5 ? "#FFC46A" : "#FFD99A") : "rgba(255,215,180,.04)"; g.fillRect(wx, wy, 13, 17);
          if (lit) { g.fillStyle = "rgba(120,70,40,.35)"; g.fillRect(wx + 6, wy, 1.5, 17); }
        }
      }
    };
    const haze = (y0, y1, c0, c1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0); };
    skyline(760, 30, 110, "#E2A79C", 0, "rgba(255,225,190,.5)");
    haze(640, 1024, "rgba(255,214,170,0)", "rgba(255,206,160,.55)");
    // Near layers: a low town in Cavite. Gable roofs, coconut palms, a church
    // front, and a power pole, because every street there has one.
    const house = (x, base, bw, bh, fill, rim, lit) => {
      const roof = bw * 0.32;
      g.fillStyle = fill; g.fillRect(x, base - bh, bw, h - base + bh);
      g.beginPath(); g.moveTo(x - 12, base - bh); g.lineTo(x + bw * 0.5, base - bh - roof); g.lineTo(x + bw + 12, base - bh); g.fill();
      g.strokeStyle = rim; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 12, base - bh); g.lineTo(x + bw * 0.5, base - bh - roof); g.stroke();
      if (lit) for (let k = 0; k < 2; k++) if (r() < lit) { const wx = x + bw * (0.2 + k * 0.38), wy = base - bh + 20; const gl = g.createRadialGradient(wx + 13, wy + 13, 2, wx + 13, wy + 13, 46); gl.addColorStop(0, "rgba(255,190,100,.5)"); gl.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = gl; g.fillRect(wx - 34, wy - 34, 94, 94); g.fillStyle = "#FFCB78"; g.fillRect(wx, wy, 26, 28); g.fillStyle = "rgba(90,45,35,.6)"; g.fillRect(wx + 12, wy, 2.5, 28); g.fillRect(wx, wy + 13, 26, 2.5); }
    };
    const palm = (x, base, tall, s, fill) => {
      const lean = (r() - 0.5) * 60, tx = x + lean, ty = base - tall;
      g.strokeStyle = fill; g.lineCap = "round"; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, base + 60); g.quadraticCurveTo(x, base - tall * 0.5, tx, ty); g.stroke();
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI * (0.02 + (k / 8) * 0.96), L = (82 + r() * 26) * s, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.42, mx = tx + Math.cos(a) * L * 0.55, my = ty + Math.sin(a) * L * 0.75;
        g.lineWidth = 3 * s; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
        g.lineWidth = 2.6 * s;   // leaflets hanging off the frond
        for (let q = 0.2; q < 1; q += 0.1) { const u = 1 - q, px = u * u * tx + 2 * u * q * mx + q * q * ex, py = u * u * ty + 2 * u * q * my + q * q * ey; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 9 * s, py + 24 * s * (1 - q * 0.55)); g.stroke(); }
      }
    };
    const mid = "#B97A78";
    for (const [x, t] of [[70, 170], [430, 190], [690, 160]]) palm(x, 850, t, 0.62, mid);
    for (let x = -20; x < w; x += 118 + r() * 26) house(x, 880, 96 + r() * 26, 34 + r() * 40, mid, "rgba(255,215,175,.6)", 0.15);
    // church front with a stepped gable and a small bell opening
    g.fillStyle = mid; g.fillRect(498, 716, 104, 310); g.beginPath(); g.moveTo(488, 720); g.lineTo(514, 676); g.lineTo(550, 640); g.lineTo(586, 676); g.lineTo(612, 720); g.fill(); g.fillRect(547, 600, 6, 46); g.fillRect(537, 612, 26, 6);
    g.fillStyle = "#F0B98E"; g.beginPath(); g.arc(550, 698, 11, Math.PI, 0); g.lineTo(561, 716); g.lineTo(539, 716); g.fill();
    haze(700, 1024, "rgba(250,190,150,0)", "rgba(244,180,140,.42)");
    const near = "#553B49";
    palm(168, 930, 330, 1.05, near); palm(560, 960, 250, 0.9, near); palm(395, 960, 170, 0.8, near);
    for (const [x, bw, bh] of [[-40, 190, 60], [196, 210, 96], [452, 170, 54], [640, 220, 100], [880, 190, 70]]) house(x, 965, bw, bh, near, "rgba(255,190,130,.7)", 0.8);
    g.fillStyle = near; g.fillRect(318, 420, 13, 604); g.fillRect(272, 452, 106, 8); g.fillRect(284, 484, 82, 7); g.fillRect(334, 500, 24, 42);
    haze(880, 1024, "rgba(70,45,55,0)", "rgba(70,45,55,.6)");
    // sun bloom burning slightly into the far rooftops
    g.globalCompositeOperation = "lighter";
    glow(180, [[0, "rgba(255,220,170,.35)"], [1, "rgba(255,200,140,0)"]]);
    g.globalCompositeOperation = "source-over";

    // 5. utility wires with a gentle sag (and one small bird)
    g.lineCap = "round";
    for (const [y0, y1, sag, lw, a] of [[452, 418, 120, 2.6, 0.75], [480, 452, 130, 1.6, 0.55]]) { g.strokeStyle = `rgba(62,40,46,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(-10, y0); g.quadraticCurveTo(w * 0.5, Math.max(y0, y1) + sag, w + 10, y1); g.stroke(); }
    { const bx = 590, by = 0.25 * 452 + 0.5 * (452 + 120) + 0.25 * 418 - 7; g.fillStyle = "#4A3038"; g.beginPath(); g.ellipse(bx, by, 9, 6, -0.2, 0, 7); g.fill(); g.beginPath(); g.arc(bx + 8, by - 5, 4, 0, 7); g.fill(); g.beginPath(); g.moveTo(bx - 8, by); g.lineTo(bx - 17, by + 4); g.lineTo(bx - 7, by + 4); g.fill(); }

    // 6. tree canopy, top right: dark masses first, then lighter leaves on the
    // side facing the sun (lower left), with a warm rim where light passes
    g.strokeStyle = "#3A2C26"; g.lineCap = "round";
    for (const [x0, y0, x1, y1, lw] of [[1040, 40, 860, 140, 16], [1040, 300, 930, 260, 12], [960, 200, 880, 300, 7], [1040, 420, 1000, 380, 9]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 20, x1, y1); g.stroke(); }
    const clusters = [[900, 90, 130], [770, 50, 95], [985, 250, 120], [850, 240, 95], [1010, 410, 85], [700, 120, 60], [940, 360, 75], [1000, 30, 110]];
    const leaf = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, s, s * 0.5, r() * 6.3, 0, 7); g.fill(); };
    const layers = [[["#2F3A2A", "#36422D"], 1.0, -1], [["#47562F", "#536338", "#4B5A33"], 0.85, -0.1], [["#7C8A45", "#8E9A4E", "#A5A458"], 0.7, 0.35], [["#D2B462", "#E6C36E"], 0.55, 0.7]];
    for (const [colors, spread, bias] of layers) for (const [cx, cy, R] of clusters) {
      const n = Math.round(R * 1.6 * spread);
      for (let i = 0; i < n; i++) {
        // sub-clumps: leaves gather in small bunches, not a uniform disk
        const a = r() * 6.3, d = Math.sqrt(r()) * R * spread, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.85;
        const toSun = ((SX - cx) * (x - cx) + (SY - cy) * (y - cy)) / (Math.hypot(SX - cx, SY - cy) * R + 1e-6);
        if (toSun < bias) continue;
        for (let k = 0; k < 3; k++) leaf(x + (r() - 0.5) * 12, y + (r() - 0.5) * 10, 5 + r() * 7, colors[(r() * colors.length) | 0]);
      }
    }
    // a few gaps of sky showing through the leaves
    for (let i = 0; i < 26; i++) { const [cx, cy, R] = clusters[(r() * clusters.length) | 0], a = r() * 6.3, d = R * (0.3 + r() * 0.5); g.fillStyle = "rgba(240,200,170,.55)"; g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + r() * 4, 1.5 + r() * 2.5, r() * 3, 0, 7); g.fill(); }
    // final warm wash so everything sits in the same light
    g.globalCompositeOperation = "soft-light"; g.fillStyle = "rgba(255,190,120,.25)"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
  });
}

/* ======================= reference: material sets =======================
 * woodSet({ base, seed, w, h, rings, boards = 1, pores = true, figure = "flat" | "cathedral", wear = 0 })
 *     -> { map, normalMap, roughnessMap }   grain along u; roughness map ~0.5
 * floorSet()                         -> { map, normalMap, roughnessMap }   repeat [3,3], oak planks
 * plasterSet(repeat = [4,2])         -> { map, normalMap, roughnessMap }   warm painted wall
 * fabricSet({ color, kind = "linen" | "felt" | "canvas" | "bookcloth", repeat = [4,4] })
 *     -> { map, normalMap, roughnessMap }   256px tile, tints `color`
 * matSet()                           -> { map, normalMap, roughnessMap }   navy desk mat; map 1:1, normal tiles [4,2]
 * metalSet({ kind = "brushed" | "cast" | "aged", color, repeat = [1,1] })
 *     -> { map, normalMap, roughnessMap }   brushing runs along u
 * ceramicSet({ color, speckle = true, kind = "glaze" | "terracotta" })
 *     -> { map, normalMap, roughnessMap }   lathe UVs (u around, v up), wraps in u only
 * corkSet({ repeat = [1,1] })        -> { map, normalMap, roughnessMap }
 * leatherSet({ color, repeat = [4,4] }) -> { map, normalMap, roughnessMap }
 * pageEdges(w = 256, h = 64)         -> texture (sRGB)  u along the edge, v across the stack
 * skyView()                          -> texture (sRGB, 1024x1024) golden-hour view for the window
 * noiseNormal(kind, repeat, strength) kinds: paper, felt, brushed, plaster, ceramic, wood-end, plastic
 * All roughness maps store the real roughness: use `roughness: 1` (or a small
 * multiplier) on the material so the map is not scaled down.
 */
