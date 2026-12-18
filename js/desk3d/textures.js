/*
 * textures.js
 * -----------
 * Every texture in the scene is drawn at runtime with the Canvas 2D API,
 * then handed to Three.js as a CanvasTexture. No image files to download,
 * everything is original, and text (book titles, today's date) stays sharp
 * and easy to change.
 */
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

export function plankTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(3);
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const y = (i * h) / rows, ph = h / rows;
      const l = 32 + r() * 8;
      g.fillStyle = `hsl(24, 38%, ${l}%)`; g.fillRect(0, y, w, ph);
      for (let k = 0; k < 18; k++) {
        g.strokeStyle = `rgba(40,20,8,${0.05 + r() * 0.1})`; g.lineWidth = 1 + r() * 2;
        const yy = y + r() * ph; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 4, w * 0.6, yy - 4, w, yy + r() * 4); g.stroke();
      }
      g.fillStyle = "rgba(30,15,5,.55)"; g.fillRect(0, y, w, 3);
      const cut = r() * w; g.fillRect(cut, y, 3, ph);
    }
  }, { repeat: [3, 3] });
}

export function wallTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = "#EFD3AE"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,80,40"},${r() * 0.05})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  }, { repeat: [4, 2] });
}

export function matTexture() {
  return canvasTexture(1024, 512, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = "#2C3B5E"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    g.setLineDash([10, 8]); g.strokeStyle = "rgba(240,220,190,.5)"; g.lineWidth = 3;
    g.strokeRect(18, 18, w - 36, h - 36);
  });
}

/* ---------------- screens ---------------- */

export function laptopScreen() {
  return canvasTexture(1024, 680, (g, w, h) => {
    g.fillStyle = "#1E1A24"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2A2432"; g.fillRect(0, 0, w, 44);
    ["#E8685A", "#F6B655", "#9BB872"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(28 + i * 26, 22, 8, 0, 7); g.fill(); });
    g.fillStyle = "#B9A3C2"; g.font = `500 20px ${SANS}`; g.fillText("photobooth.js", 120, 29);
    const lines = [
      [["#E8685A", "const "], ["#FFF4E2", "stream = "], ["#E8685A", "await "], ["#F6B655", "navigator.mediaDevices"]],
      [["#FFF4E2", "  ."], ["#9BB872", "getUserMedia"], ["#FFF4E2", "({ video: "], ["#B9A3C2", "true"], ["#FFF4E2", " });"]],
      [["#FFF4E2", "video.srcObject = stream;"]],
      [],
      [["#E8685A", "function "], ["#9BB872", "snap"], ["#FFF4E2", "(frame) {"]],
      [["#FFF4E2", "  ctx."], ["#9BB872", "drawImage"], ["#FFF4E2", "(video, 0, 0);"]],
      [["#FFF4E2", "  ctx."], ["#9BB872", "drawImage"], ["#FFF4E2", "(frame, 0, 0);"]],
      [["#E8685A", "  return "], ["#FFF4E2", "canvas."], ["#9BB872", "toDataURL"], ["#FFF4E2", "();"]],
      [["#FFF4E2", "}"]],
    ];
    g.font = `500 26px ui-monospace, Menlo, monospace`;
    lines.forEach((parts, i) => {
      let x = 70; const y = 100 + i * 44;
      g.fillStyle = "#5E5468"; g.fillText(String(i + 1).padStart(2, " "), 20, y);
      for (const [c, t] of parts) { g.fillStyle = c; g.fillText(t, x, y); x += g.measureText(t).width; }
    });
    g.fillStyle = "#F6B655"; g.fillRect(70, 100 + 9 * 44 - 22, 14, 28);
  });
}

export function ipadScreen() {
  return canvasTexture(600, 800, (g, w, h) => {
    g.fillStyle = "#FFF8EC"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#5E4A63"; g.font = `700 34px ${SERIF}`; g.fillText("Quercetin docking", 40, 70);
    g.fillStyle = "#8A7766"; g.font = `500 22px ${SANS}`; g.fillText("S100A8 · −10.1 kcal/mol", 40, 108);
    // quercetin-ish skeleton: two fused rings plus a pendant ring
    const hex = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.stroke(); };
    g.strokeStyle = "#2E2018"; g.lineWidth = 5;
    hex(200, 360, 70); hex(321, 360, 70); hex(480, 270, 62);
    g.beginPath(); g.moveTo(381, 325); g.lineTo(425, 300); g.stroke();
    g.fillStyle = "#C2352B";
    [[140, 260], [260, 470], [540, 210], [520, 360], [380, 470]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); });
    // protein ribbon hint
    g.strokeStyle = "rgba(94,74,99,.35)"; g.lineWidth = 18; g.lineCap = "round";
    g.beginPath(); g.moveTo(40, 600); g.bezierCurveTo(160, 520, 260, 700, 380, 600); g.bezierCurveTo(470, 530, 520, 640, 570, 600); g.stroke();
    g.fillStyle = "#D9CBB8"; [660, 690, 720].forEach((y, i) => g.fillRect(40, y, 480 - i * 90, 12));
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

export function notebookCover({ title, sub, color, ink = "#FFF4E2" }) {
  return canvasTexture(512, 680, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, 0, 36, h);            // binding
    g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 1200; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    g.fillStyle = "rgba(255,244,226,.92)"; roundRect(g, 80, 200, w - 140, 190, 10); g.fill();
    g.fillStyle = "#2E2018"; g.textAlign = "center";
    fitText(g, title, (w + 20) / 2, 290, w - 180, 700, SERIF, 54);
    g.fillStyle = "#6B5446"; g.font = `500 26px ${SANS}`; g.fillText(sub, (w + 20) / 2, 345);
    g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeRect(60, 40, w - 100, h - 80); g.globalAlpha = 1;
  });
}

export function cvPaper(name) {
  return canvasTexture(620, 860, (g, w, h) => {
    g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, w, h);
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

export function photoStrip() {
  return canvasTexture(200, 640, (g, w, h) => {
    g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, w, h);
    const frames = [["#9BB872", "#5E7A3E"], ["#F6B655", "#FFF4E2"], ["#7FA35E", "#E8F0D6"], ["#E8685A", "#FFF4E2"]];
    frames.forEach(([bg, fg], i) => {
      const y = 16 + i * 138;
      g.fillStyle = bg; g.fillRect(16, y, w - 32, 124);
      g.fillStyle = fg;
      if (i % 2 === 0) { g.beginPath(); g.moveTo(50, y + 110); g.bezierCurveTo(50, y + 40, 120, y + 20, 160, y + 14); g.bezierCurveTo(150, y + 70, 110, y + 104, 50, y + 110); g.fill(); }
      else { g.beginPath(); g.arc(w / 2, y + 62, 34, 0, 7); g.fill(); }
    });
    g.fillStyle = "#2E2018"; g.font = `700 17px ${SANS}`; g.textAlign = "center"; g.fillText("PHOTOSYNTHESIS", w / 2, h - 30);
  });
}

export function setlist() {
  return canvasTexture(420, 560, (g, w, h) => {
    g.fillStyle = "#FFFBEF"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(120,160,210,.45)"; g.lineWidth = 2;
    for (let y = 120; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(220,90,90,.5)"; g.beginPath(); g.moveTo(56, 0); g.lineTo(56, h); g.stroke();
    g.fillStyle = "#2E2018"; g.font = `600 52px ${HAND}`; g.fillText("Setlist", 80, 90);
    g.font = `600 34px ${HAND}`; g.fillStyle = "#2B3A5C";
    ["1. opener  (G)", "2. slow one  (D)", "3. bridge in Em", "4. closer  (C)"].forEach((t, i) => g.fillText(t, 80, 158 + i * 46));
    g.fillStyle = "#C2352B"; g.fillText("capo 2!", 230, 400);
  });
}

export function certificate() {
  return canvasTexture(800, 580, (g, w, h) => {
    g.fillStyle = "#FFF9EC"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#C9A24B"; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
    g.lineWidth = 2; g.strokeRect(42, 42, w - 84, h - 84);
    g.fillStyle = "#2E2018"; g.textAlign = "center";
    g.font = `700 52px ${SERIF}`; g.fillText("Certificate", w / 2, 150);
    g.font = `500 24px ${SANS}`; g.fillStyle = "#6B5446"; g.fillText("Science and Technology Fair", w / 2, 200);
    g.font = `600 44px ${HAND}`; g.fillStyle = "#2B3A5C"; g.fillText("Sean Michael S. Caguiwa", w / 2, 300);
    g.fillStyle = "#D2C4B2"; g.fillRect(200, 340, 400, 8); g.fillRect(250, 370, 300, 8);
    g.fillStyle = "#C2352B"; g.beginPath(); g.arc(w / 2, 470, 44, 0, 7); g.fill();
    g.fillStyle = "#F6B655"; g.beginPath(); g.arc(w / 2, 470, 30, 0, 7); g.fill();
  });
}

export function calendarPage() {
  const now = new Date();
  return canvasTexture(400, 420, (g, w, h) => {
    g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, w, h);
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
    for (let x = 0; x < w; x += 6) { g.strokeStyle = `rgba(255,230,210,${0.05 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.random() * 6 - 3, h); g.stroke(); }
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
  const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    const nx = -dx * strength, ny = dy * strength, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    p[i] = (nx / l * 0.5 + 0.5) * 255; p[i + 1] = (ny / l * 0.5 + 0.5) * 255; p[i + 2] = (1 / l * 0.5 + 0.5) * 255; p[i + 3] = 255;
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

/** Varnished wood: color, normal (grain), roughness (worn lighter spots). */
export function woodSet({ base = "#B66E39", seed = 7, w = 1024, h = 512, rings = 150 } = {}) {
  const r = rng(seed);
  const lines = [];
  for (let i = 0; i < rings; i++) lines.push({ y: r() * h, amp: 2 + r() * 7, f: 0.003 + r() * 0.008, ph: r() * 6, dark: r() < 0.55, a: 0.05 + r() * 0.16, lw: 0.6 + r() * 2.6 });
  const knots = [0, 1].map(() => ({ x: r() * w, y: r() * h, s: 14 + r() * 16 }));
  const grain = (g, colored) => {
    for (const L of lines) {
      g.strokeStyle = colored ? `rgba(${L.dark ? "80,40,15" : "230,170,110"},${L.a})` : `rgba(${L.dark ? "0,0,0" : "255,255,255"},${L.a * 2.2})`;
      g.lineWidth = L.lw; g.beginPath();
      for (let x = 0; x <= w; x += 6) {
        let y = L.y + Math.sin(x * L.f + L.ph) * L.amp;
        for (const k of knots) { const dx = x - k.x, dy = y - k.y, dd = dx * dx + dy * dy; if (dd < 9000) y += (dy > 0 ? 1 : -1) * (9000 - dd) / 600; }
        g.lineTo(x, y);
      }
      g.stroke();
    }
  };
  const color = canvas(w, h, (g) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, base); grd.addColorStop(0.5, shade(base, 0.06)); grd.addColorStop(1, shade(base, -0.05));
    g.fillStyle = grd; g.fillRect(0, 0, w, h); grain(g, true);
    for (const k of knots) { const gr = g.createRadialGradient(k.x, k.y, 1, k.x, k.y, k.s * 2); gr.addColorStop(0, "rgba(70,35,12,.75)"); gr.addColorStop(1, "rgba(70,35,12,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(k.x, k.y, k.s * 2.2, k.s * 0.8, 0, 0, 7); g.fill(); }
  });
  const height = canvas(w, h, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); grain(g, false); });
  const rough = canvas(w / 2, h / 2, (g, ww, hh) => {
    g.fillStyle = "#7a7a7a"; g.fillRect(0, 0, ww, hh);
    for (let i = 0; i < 40; i++) { const x = r() * ww, y = r() * hh, s = 20 + r() * 60; const gr = g.createRadialGradient(x, y, 1, x, y, s); gr.addColorStop(0, `rgba(${r() < 0.5 ? "60,60,60" : "170,170,170"},.5)`); gr.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
  });
  return { map: toTex(color, true), normalMap: heightToNormal(height, 1.6), roughnessMap: toTex(rough, false) };
}

/** Tileable noise-based normal maps for paper, felt, brushed metal, plaster. */
export function noiseNormal(kind, repeat = [1, 1], strength) {
  const size = 256, r = rng(kind.length * 31);
  const c = canvas(size, size, (g, w, h) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    if (kind === "paper") {
      for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${0.08 + r() * 0.12})`; g.lineWidth = 0.5 + r(); const x = r() * w, y = r() * h, a = r() * 6.3, l = 3 + r() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    } else if (kind === "felt") {
      for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    } else if (kind === "brushed") {
      for (let y = 0; y < h; y++) { const v = 100 + r() * 56; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
    } else if (kind === "plaster") {
      for (let i = 0; i < 2500; i++) { const v = r() < 0.5 ? 0 : 255, s = 1 + r() * 4; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.12})`; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 7); g.fill(); }
    } else if (kind === "ceramic") {
      for (let i = 0; i < 300; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.06})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 8, 0, 7); g.fill(); }
    }
  });
  const s = strength ?? { paper: 1.5, felt: 3, brushed: 2, plaster: 2, ceramic: 1 }[kind];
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
    g.fillStyle = color; g.fillRect(0, 0, w, h);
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
