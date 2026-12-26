/*
 * peel.js: the two moving pieces of the front page.
 *   Peel.shallot(canvas, { onPeeled, onWhole })  the shallot you peel
 *   Peel.wells(canvas, scores)                   quercetin dropping into seven wells
 *
 * Both are plain Canvas 2D. Each draws only while something is moving and
 * then stops, so a phone isn't kept busy by a still picture.
 * It's an ordinary script, not a module, so it also runs when index.html is
 * opened straight from disk.
 */
(function () {
  "use strict";

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /* A canvas that keeps its drawing size equal to its size on the page, and a
   * loop that sleeps. step(dt) moves things and returns true while it needs
   * another frame. */
  function stage(canvas, draw, step) {
    const g = canvas.getContext("2d");
    const size = { w: 0, h: 0 };
    let raf = 0, last = 0, visible = true;
    function fit() {
      const b = canvas.getBoundingClientRect(), r = Math.min(window.devicePixelRatio || 1, 2);
      size.w = b.width; size.h = b.height;
      if (!b.width) return;                       // hidden while the 3D room shows
      canvas.width = Math.round(b.width * r); canvas.height = Math.round(b.height * r);
      g.setTransform(r, 0, 0, r, 0, 0);
      paint();
    }
    const paint = () => { if (size.w) { g.clearRect(0, 0, size.w, size.h); draw(g, size); if (canvas.onpaint) canvas.onpaint(); } };   // the desktop copies the picture
    function frame(now) {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; raf = 0;
      const more = step(dt, size);
      paint();
      if (more && visible) raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new ResizeObserver(fit).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
    return { wake, size };
  }

  /* ---------- the shallot ---------- */
  function shallot(canvas, { onPeeled, onWhole }) {
    const STRIPS = 9;
    let p = 0, goal = 0;           // how peeled it is, and where it's heading (0 to 1)
    let peeled = false, touched = false;

    // Half the bulb's width at height u, from the tip (0) to the base (1).
    const half = (R, u) => R * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 0.72) * (1 - 0.12 * u) + R * 0.05 * (1 - u);

    function draw(g, { w, h }) {
      const H = Math.min(h * 0.68, w * 0.86), R = H * 0.4;
      g.save(); g.translate(w / 2, h * 0.48);
      g.lineCap = "round";
      g.strokeStyle = "#E6CBB0"; g.lineWidth = 2;
      for (let k = -5; k <= 5; k++) { g.beginPath(); g.moveTo(k * 4, H * 0.48); g.quadraticCurveTo(k * 9, H * 0.54, k * 11 + Math.sin(k * 7) * 6, H * 0.6); g.stroke(); }

      // the flesh underneath
      const fill = g.createRadialGradient(-R * 0.35, -H * 0.05, R * 0.1, 0, 0, R * 1.25);
      fill.addColorStop(0, "#FFE9EE"); fill.addColorStop(0.55, "#EDA9BD"); fill.addColorStop(1, "#A8446B");
      g.beginPath();
      for (let k = 0; k <= 40; k++) g.lineTo(half(R, k / 40) * 0.95, (k / 40 - 0.5) * H * 0.995);
      for (let k = 40; k >= 0; k--) g.lineTo(-half(R, k / 40) * 0.95, (k / 40 - 0.5) * H * 0.995);
      g.closePath(); g.fillStyle = fill; g.fill();
      g.strokeStyle = "#B9557A66"; g.lineWidth = 1.4;
      for (let j = -4; j <= 4; j++) { g.beginPath(); for (let k = 0; k <= 30; k++) g.lineTo(half(R, k / 30) * 0.95 * Math.sin(j * 0.3), (k / 30 - 0.5) * H * 0.995); g.stroke(); }

      // The skin, in strips. Each lifts at the tip, curls outward, then falls.
      for (let j = 0; j < STRIPS; j++) {
        const turn = (j * 4) % STRIPS;                       // they come off out of order
        const q = clamp(p * 1.7 - (turn / STRIPS) * 0.7);
        if (q >= 1) continue;
        const a0 = -Math.PI / 2 + (Math.PI * j) / STRIPS, a1 = a0 + Math.PI / STRIPS + 0.02, mid = (a0 + a1) / 2;
        const dir = Math.sin(mid) || 0.2, curl = q * q * (3 - 2 * q), fall = Math.max(0, q - 0.55);
        const at = (a, u) => {
          const lift = curl * (1 - u) * (1 - u);
          return [half(R, u) * Math.sin(a) + dir * R * (2.1 * lift + 0.5 * curl), (u - 0.5) * H + H * 0.95 * lift * lift + H * 2.4 * fall * fall];
        };
        g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
        g.beginPath();
        for (let k = 0; k <= 26; k++) g.lineTo(...at(a0, k / 26));
        for (let k = 26; k >= 0; k--) g.lineTo(...at(a1, k / 26));
        g.closePath();
        g.fillStyle = `hsl(${17 + q * 8} ${62 - (j % 2) * 7}% ${25 + Math.cos(mid + 0.5) * 24 + q * 14}%)`; g.fill();
        g.strokeStyle = "#5C1F1888"; g.lineWidth = 1; g.stroke();
        g.strokeStyle = "#FFD7A044";
        for (const m of [0.3, 0.6]) { g.beginPath(); for (let k = 1; k <= 26; k++) g.lineTo(...at(a0 + (a1 - a0) * m, k / 26)); g.stroke(); }
        g.globalAlpha = 1;
      }
      g.restore();
    }

    const s = stage(canvas, draw, (dt) => {
      p = still.matches ? goal : p + (goal - p) * Math.min(1, dt * 4);
      if (Math.abs(goal - p) < 0.002) p = goal;
      if (p > 0.9 && goal > 0.9 && !peeled) { peeled = true; onPeeled(); }
      return p !== goal;
    });
    const to = (x) => { goal = clamp(x); s.wake(); };

    let drag = null;
    canvas.addEventListener("pointerdown", (e) => { touched = true; drag = { x: e.clientX, y: e.clientY, from: goal, far: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      to(Math.max(goal, drag.from + drag.far / (Math.min(s.size.w, 620) * 0.6)));
    });
    canvas.addEventListener("pointerup", () => { if (drag) to(drag.far < 8 ? goal + 0.34 : goal > 0.7 ? 1 : goal); drag = null; });
    canvas.addEventListener("pointercancel", () => { drag = null; });   // the page scrolled instead

    // The first strips lift by themselves, to show that it peels.
    if (!still.matches) setTimeout(() => { if (!touched) to(0.24); }, 900);

    return {
      peel() { touched = true; to(1); },
      reset() { peeled = false; to(0); onWhole(); },
    };
  }

  /* ---------- the wells ---------- */

  // Quercetin (C15H10O7), drawn flat with bonds of length 1: three rings, five
  // OH groups, one C=O, and the ring oxygen. Not its docked pose.
  const S3 = Math.sqrt(3);
  const hex = (x, y) => [30, 90, 150, 210, 270, 330].map((a) => [x + Math.cos((a * Math.PI) / 180), y + Math.sin((a * Math.PI) / 180)]);
  const A = hex(0, 0), C = hex(S3, 0), B = hex(2.5 * S3, 1.5);
  const bonds = [], oxygens = [C[1]];
  const ring = (r, doubles) => r.forEach((v, k) => bonds.push([v, r[(k + 1) % 6], doubles.includes(k)]));
  ring(A, [0, 2, 4]); ring(C, [5]); ring(B, [0, 2, 4]);
  bonds.push([C[0], B[3], false]);
  const oxygen = (v, cx, cy, dbl) => { const o = [v[0] * 2 - cx, v[1] * 2 - cy]; bonds.push([v, o, !!dbl]); oxygens.push(o); };
  oxygen(C[4], S3, 0, true); oxygen(C[5], S3, 0); oxygen(A[4], 0, 0); oxygen(A[2], 0, 0); oxygen(B[5], 2.5 * S3, 1.5); oxygen(B[0], 2.5 * S3, 1.5);

  function molecule(g, x, y, size, turn) {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, -size); g.translate(-S3 * 1.25, -0.5);
    g.lineCap = "round";
    // a pale edge first, so it stays readable against the dark walls
    g.strokeStyle = g.fillStyle = "#FBE6E4"; g.lineWidth = 0.62;
    for (const [a, b] of bonds) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    for (const o of oxygens) { g.beginPath(); g.arc(...o, 0.52, 0, 7); g.fill(); }
    g.strokeStyle = "#38102A";
    for (const [a, b, dbl] of bonds) {
      g.lineWidth = 0.17; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
      if (!dbl) continue;
      const ox = -(b[1] - a[1]) * 0.24, oy = (b[0] - a[0]) * 0.24, on = (t) => [a[0] + (b[0] - a[0]) * t + ox, a[1] + (b[1] - a[1]) * t + oy];
      g.lineWidth = 0.1; g.beginPath(); g.moveTo(...on(0.15)); g.lineTo(...on(0.85)); g.stroke();
    }
    g.fillStyle = "#C8481A";
    for (const o of oxygens) { g.beginPath(); g.arc(...o, 0.3, 0, 7); g.fill(); }
    g.restore();
  }

  /** scores: [{ value }], in kcal/mol. Depth is drawn from zero, to scale. */
  function wells(canvas, scores, { onDrop } = {}) {
    const n = scores.length, deepest = Math.max(...scores.map((s) => -s.value));
    let sel = -1, y = 0, vy = 0, turn = 0, tour = null;
    const geo = ({ w, h }) => { const top = h * 0.2; return { top, unit: (h * 0.74) / deepest, cw: w / n }; };
    const floorOf = (size) => { const { top, unit, cw } = geo(size); return top - scores[sel].value * unit - Math.min(cw * 0.24, 34); };

    function draw(g, size) {
      const { w, h } = size, { top, unit, cw } = geo(size);
      g.beginPath(); g.moveTo(0, top);
      scores.forEach((s, k) => {
        const x = cw * k, b = top - s.value * unit, l = x + cw * 0.09, r = x + cw * 0.91;
        g.lineTo(l, top); g.bezierCurveTo(l + cw * 0.1, top, l + cw * 0.03, b, x + cw * 0.5, b); g.bezierCurveTo(r - cw * 0.03, b, r - cw * 0.1, top, r, top);
      });
      g.lineTo(w, top); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = "#7B2A4C"; g.fill();
      if (sel >= 0) molecule(g, cw * (sel + 0.5), y, Math.min(cw * 0.085, 14), turn);
    }

    const s = stage(canvas, draw, (dt, size) => {
      if (sel < 0) return false;
      const f = floorOf(size);
      if (still.matches) { y = f; turn = 0; return false; }
      vy += (f - y) * 60 * dt - vy * 7 * dt; y += vy * dt; turn *= 1 - 2.4 * dt;
      const moving = Math.abs(f - y) > 0.3 || Math.abs(vy) > 2;
      if (!moving) y = f;
      return moving;
    });
    // A new size moves the floor, so let the molecule settle again.
    new ResizeObserver(() => { if (sel >= 0) s.wake(); }).observe(canvas);

    function drop(k) { sel = k; y = geo(s.size).top * 0.45; vy = 0; turn = 0.5; if (onDrop) onDrop(k); s.wake(); }

    // First time it's on screen: try each one, weakest to strongest.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || sel >= 0) return;
      seen.disconnect();
      if (still.matches) { drop(0); return; }
      let k = n - 1; drop(k);
      tour = setInterval(() => { drop(--k); if (k === 0) clearInterval(tour); }, 1000);
    }, { threshold: 0.6 });
    seen.observe(canvas);

    return { drop(k) { clearInterval(tour); seen.disconnect(); drop(k); } };
  }

  window.Peel = { shallot, wells };
})();
