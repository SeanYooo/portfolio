/*
 * flowers.js: the two flower guests from PHOTOSYNTHESIS.
 * The booth's repo uses an illustrated test feed (two potted flowers) in place
 * of real people. This redraws them in code, so the portfolio can show how the
 * booth works without a camera and without anyone's photo.
 * Used by the booth demo and by the 3D photo strip and laptop screen.
 */
export const BACKDROPS = ["#FFDD80", "#DCC8FF", "#A9E0FF", "#FFB4A8", "#BFE3B4", "#FFF1B0"];

function flower(g, x, y, s, petals, face) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(face.tilt);
  // stem and leaves
  g.strokeStyle = "#0F6B34"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 60); g.lineTo(0, 118); g.stroke();
  g.fillStyle = "#2F9150";
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 27, 92, 26, 12, k * 0.2, 0, 7); g.fill(); }
  g.fillStyle = petals;
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.5; g.beginPath(); g.arc(Math.cos(a) * 45, Math.sin(a) * 45, 32, 0, 7); g.fill(); }
  g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill();
  g.fillStyle = g.strokeStyle = "#141414"; g.lineWidth = 4.5; g.lineCap = "round";
  for (const k of [-1, 1]) {
    g.beginPath();
    if (face.eyes === "happy") { g.arc(k * 16, -4, 7, Math.PI, 0); g.stroke(); }
    else if (face.eyes === "wink" && k > 0) { g.moveTo(9, -6); g.lineTo(23, -6); g.stroke(); }
    else { g.ellipse(k * 16, -6, 5.5, 9.5, 0, 0, 7); g.fill(); }
  }
  g.beginPath();
  if (face.mouth === "oh") { g.ellipse(0, 19, 7, 9, 0, 0, 7); g.fill(); }
  else if (face.mouth === "grin") { g.arc(0, 11, 15, 0, Math.PI); g.closePath(); g.fill(); }
  else { g.arc(0, 8, 15, 0.35, Math.PI - 0.35); g.stroke(); }
  g.restore();
  // the pot stays level while the flower leans
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "#C4592E"; g.beginPath(); g.moveTo(-46, 122); g.lineTo(46, 122); g.lineTo(37, 196); g.lineTo(-37, 196); g.fill();
  g.fillStyle = "#D96B3D"; g.fillRect(-56, 104, 112, 23);
  g.restore();
}

/** Random poses. `rand` is any () => 0..1 function. */
export function pose(rand, i = 0) {
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const face = () => ({ eyes: pick(["open", "open", "happy", "wink"]), mouth: pick(["smile", "smile", "oh", "grin"]), tilt: (rand() - 0.5) * 0.45, dy: rand() * 26 });
  return { bg: BACKDROPS[i % BACKDROPS.length], sun: 0.2 + rand() * 0.6, a: face(), b: face(), gap: rand() * 40 };
}

/** Draw one "photo" into the rectangle x, y, w, h. */
export function drawShot(g, p, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x, y); const k = Math.max(w / 540, h / 403); g.translate((w - 540 * k) / 2, (h - 403 * k) / 2); g.scale(k, k);
  g.fillStyle = p.bg; g.fillRect(-300, -300, 1200, 1100);
  g.fillStyle = "rgba(255,255,236,.9)"; g.beginPath(); g.arc(540 * p.sun, 78, 38, 0, 7); g.fill();
  g.fillStyle = "rgba(70,40,30,.3)"; g.fillRect(-300, 338, 1200, 400);
  flower(g, 168 + p.gap, 176 - p.a.dy * 0.5, 1.02, "#0B5A2B", p.a);
  flower(g, 392 - p.gap, 226 - p.b.dy, 0.8, "#EF6038", p.b);
  g.restore();
}

/** Small seeded generator, so the 3D strip looks the same on every visit. */
export function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
