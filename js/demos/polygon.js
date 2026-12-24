/*
 * polygon.js: the Erdős 1045 demo.
 * Draws the regular n-gon of diameter 2 and slides one opposite pair of
 * corners sideways by t, the construction the Lean proof uses. Everything
 * shown is computed from the points themselves. It illustrates the theorem for
 * a few values of n; the proof is what covers every even n from 4 up.
 */
const NS = "http://www.w3.org/2000/svg";
const s = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const SIZES = [4, 6, 8, 10, 12];
const STEPS = 100;

/** The n-th roots of unity, with corners 0 and n/2 moved right by t. */
export function corners(n, t) {
  return Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * k) / n;
    return [Math.cos(a) + (k === 0 || k === n / 2 ? t : 0), Math.sin(a)];
  });
}

/** Δ / n^n (the product over ordered pairs, against the regular n-gon) and the longest distance. */
export function measure(n, t) {
  const p = corners(n, t);
  let log = -n * Math.log(n), longest = 0, pair = null;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
    const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
    log += 2 * Math.log(d);   // each pair counts twice, once in each order
    if (d > longest + 1e-12) { longest = d; pair = [p[i], p[j]]; }
  }
  return { ratio: Math.exp(log), longest, pair };
}

/** How far the pair can slide before some distance passes 2. */
export function furthest(n) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (measure(n, mid).longest <= 2 + 1e-12) lo = mid; else hi = mid; }
  return lo;
}

export function mount(host, { h }) {
  let n = 6, step = 0;
  const svg = s("svg", { viewBox: "-1.32 -1.14 2.98 2.28", class: "pg__art", "aria-hidden": "true" });
  const say = h("p", { class: "demo__say", "aria-live": "polite" });
  const gain = h("strong", { class: "gr__num" }), far = h("strong", { class: "gr__num" });
  const slider = h("input", { type: "range", min: 0, max: STEPS, value: 0, "aria-label": "How far the two corners slide" });
  slider.addEventListener("input", () => { step = +slider.value; draw(); });
  const tabs = SIZES.map((k) => {
    const b = h("button", { type: "button", class: "gr__target", "aria-label": k + " points" }, k);
    b.addEventListener("click", () => { n = k; draw(); });
    return b;
  });

  function draw() {
    // The slider runs a little past the limit, so you can break the rule.
    const t = furthest(n) * 1.25 * (step / STEPS), p = corners(n, t), m = measure(n, t), tooFar = m.longest > 2 + 1e-9;
    const pts = (q) => q.map((v) => v.join(",")).join(" ");
    svg.replaceChildren(s("polygon", { class: "pg__was", points: pts(corners(n, 0)) }), s("polygon", { class: "pg__now", points: pts(p) }));
    if (tooFar) svg.append(s("line", { class: "pg__far", x1: m.pair[0][0], y1: m.pair[0][1], x2: m.pair[1][0], y2: m.pair[1][1] }));
    p.forEach((v, k) => svg.append(s("circle", { class: k === 0 || k === n / 2 ? "pg__dot is-moved" : "pg__dot", cx: v[0], cy: v[1], r: k === 0 || k === n / 2 ? 0.075 : 0.05 })));
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(SIZES[i] === n)));
    const pct = (m.ratio - 1) * 100;
    gain.textContent = step === 0 ? "Even" : "+" + (pct < 0.01 ? "<0.01" : pct.toFixed(2)) + "%";
    if (pct < 0.01 && step) gain.textContent = "Under +0.01%";
    far.textContent = m.longest.toFixed(3);
    slider.setAttribute("aria-valuetext", `${t.toFixed(3)}, product ${gain.textContent}`);
    host.classList.toggle("is-wrong", tooFar);
    say.textContent = step === 0 ? "This is the regular polygon. Slide the two orange corners to the right."
      : tooFar ? "Too far. Two points are now more than 2 apart, which the problem doesn't allow."
      : "Every distance is still 2 or less, and the product is already bigger. So the regular polygon isn't the best.";
  }
  host.replaceChildren(
    h("p", { class: "demo__ask" }, "Keep every pair of points within 2, and make the product of all the distances as big as you can."),
    svg,
    h("div", { class: "demo__row", role: "group", "aria-label": "Number of points" }, h("span", { class: "gr__k" }, "Points"), tabs),
    slider,
    h("div", { class: "gr__out" },
      h("div", { class: "gr__cell" }, h("span", { class: "gr__k" }, "Product vs regular"), gain),
      h("div", { class: "gr__cell gr__cell--now" }, h("span", { class: "gr__k" }, "Longest distance"), far)),
    say);
  draw();
}
