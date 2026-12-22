/*
 * route.js: the QuakEscape demo.
 * A small made-up map. Tap a path to fill it with smoke or people and
 * Dijkstra's algorithm runs again. The map and the penalties are illustrative:
 * the original project's files aren't available, so this rebuilds the idea.
 */
const NODES = {
  A: [56, 322, "Classrooms"], B: [56, 196], C: [56, 66], D: [206, 322], E: [206, 196], F: [206, 66],
  G: [368, 322], H: [368, 196], I: [368, 66], J: [508, 262], K: [508, 122], X: [604, 192, "Open field"],
};
const PATHS = ["AB", "AD", "BC", "BE", "CF", "DE", "DG", "EF", "EH", "FI", "GH", "GJ", "HI", "HJ", "HK", "IK", "JK", "JX", "KX"];
const STATES = ["clear", "smoke", "crowd"];
const WORDS = { clear: "clear", smoke: "smoke", crowd: "crowded" };

/**
 * Dijkstra's shortest path. `graph[a]` is a list of { to, cost }.
 * Always settles the cheapest unsettled place next, so once a place is
 * settled no cheaper way to it can turn up later (costs are never negative).
 */
export function dijkstra(graph, start, goal) {
  const cost = { [start]: 0 }, from = {}, settled = [];
  const open = new Set([start]);
  while (open.size) {
    const here = [...open].reduce((a, b) => (cost[a] <= cost[b] ? a : b));
    open.delete(here);
    settled.push(here);
    if (here === goal) break;
    for (const { to, cost: step } of graph[here]) {
      const total = cost[here] + step;
      if (cost[to] === undefined || total < cost[to]) {
        cost[to] = total;
        from[to] = here;
        open.add(to);
      }
    }
  }
  const path = [goal];
  while (path[0] !== start) path.unshift(from[path[0]]);
  return { path, cost: cost[goal], cost_at: cost, settled };
}

/** What a path costs: its length, multiplied up when it's smoky or crowded. */
export function pathCost(metres, state, penalty) {
  return metres * (state === "clear" ? 1 : penalty[state]);
}

const metres = (id) => { const [a, b] = [NODES[id[0]], NODES[id[1]]]; return Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 5); };
const edgeId = (a, b) => (PATHS.includes(a + b) ? a + b : b + a);
const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  e.append(...kids);
  return e;
}
const pts = (path) => path.map((n) => NODES[n].slice(0, 2).join(",")).join(" ");

export function mount(host, { h, still, emit }) {
  const state = Object.fromEntries(PATHS.map((p) => [p, "clear"]));
  const penalty = { smoke: 5, crowd: 2 };
  const START = "A", GOAL = "X";
  let timers = [];

  function graph(costOf) {
    const g = Object.fromEntries(Object.keys(NODES).map((n) => [n, []]));
    for (const p of PATHS) { const c = costOf(p); g[p[0]].push({ to: p[1], cost: c }); g[p[1]].push({ to: p[0], cost: c }); }
    return g;
  }
  const costNow = (p) => pathCost(metres(p), state[p], penalty);
  const along = (path, f) => path.slice(1).reduce((t, n, i) => t + f(edgeId(path[i], n)), 0);
  const shortest = dijkstra(graph(metres), START, GOAL).path;   // by distance alone; never changes

  /* ---- the map ---- */
  const lines = {}, labels = {};
  const base = s("g", {}), hits = s("g", {}), marks = s("g", { "pointer-events": "none" });
  const dotted = s("polyline", { class: "rt__short", points: pts(shortest) });
  const route = s("polyline", { class: "rt__route", pathLength: 1 });
  for (const p of PATHS) {
    const [a, b] = [NODES[p[0]], NODES[p[1]]], pos = { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
    base.append(s("line", { ...pos, class: "rt__path" }), (lines[p] = s("line", { ...pos, class: "rt__fx" })));
    labels[p] = s("text", { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 5, class: "rt__cost" });
    const name = `Path ${PATHS.indexOf(p) + 1}, ${metres(p)} metres`;
    const hit = s("line", { ...pos, class: "rt__hit", tabindex: 0, role: "button", "data-name": name });
    const cycle = () => { state[p] = STATES[(STATES.indexOf(state[p]) + 1) % 3]; draw(); };
    hit.addEventListener("click", cycle);
    hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycle(); } });
    hits.append(hit); marks.append(labels[p]);
    lines[p].hit = hit;
  }
  const dots = {};
  for (const [id, [x, y, name]] of Object.entries(NODES)) {
    const big = id === START || id === GOAL;
    dots[id] = s("circle", { cx: x, cy: y, r: big ? 15 : 8, class: "rt__node" + (id === START ? " is-start" : id === GOAL ? " is-goal" : "") });
    marks.append(dots[id]);
    if (name) marks.append(s("text", { x: id === GOAL ? x + 28 : x - 18, y: id === GOAL ? y - 28 : y + 42, class: "rt__name", "text-anchor": id === GOAL ? "end" : "start" }, name));
  }
  const svg = s("svg", { viewBox: "0 0 660 384", class: "rt__map", role: "group", "aria-label": "Map with 19 paths. Each path is a button that cycles clear, smoke, crowded." }, base, dotted, route, hits, marks);

  /* ---- controls and result ---- */
  const say = h("p", { class: "demo__say", "aria-live": "polite" });
  const btn = (label, fn, cls = "ibtn") => { const b = h("button", { type: "button", class: cls }, label); b.addEventListener("click", fn); return b; };
  const slider = (key, label) => {
    const out = h("output", null, "×" + penalty[key]);
    const i = h("input", { type: "range", min: 1, max: 10, step: 1, value: penalty[key], "aria-label": `${label} penalty` });
    i.addEventListener("input", () => { penalty[key] = +i.value; out.textContent = "×" + i.value; draw(); });
    return h("label", { class: "demo__range" }, h("span", null, h("i", { class: "rt__key rt__key--" + key, "aria-hidden": "true" }), label, " costs ", out), i);
  };
  const replay = btn("Watch it search", search);

  function set(next) { for (const p of PATHS) state[p] = next[p] || "clear"; draw(); }

  // The first draw is quiet: only what a visitor does here may change the map
  // on the desk's corkboard, or reopening the popup would wipe their route.
  function draw({ quiet = false } = {}) {
    timers.forEach(clearTimeout); timers = [];
    route.style.opacity = "";   // a search that was still running had hidden it
    for (const n in dots) dots[n].classList.remove("is-settled");
    const r = dijkstra(graph(costNow), START, GOAL);
    for (const p of PATHS) {
      lines[p].setAttribute("class", "rt__fx is-" + state[p]);
      labels[p].textContent = state[p] === "clear" ? "" : costNow(p);
      lines[p].hit.setAttribute("aria-label", `${lines[p].hit.dataset.name}: ${WORDS[state[p]]}`);
    }
    const old = route.getAttribute("points"), now = pts(r.path);
    route.setAttribute("points", now);
    if (old !== now && !still) { route.classList.remove("is-new"); void route.getBoundingClientRect(); route.classList.add("is-new"); }
    const dShort = along(shortest, metres), cShort = along(shortest, costNow), dNow = along(r.path, metres);
    const same = pts(shortest) === now, bad = shortest.slice(1).map((n, i) => state[edgeId(shortest[i], n)]).filter((x) => x !== "clear");
    if (!bad.length) say.textContent = `The shortest way is clear, so it wins: ${dShort} m, cost ${cShort}.`;
    else if (same) say.textContent = `Still the shortest way. Even with ${bad.includes("smoke") ? "smoke" : "a crowd"} on it, cost ${cShort} beats every detour.`;
    else say.textContent = `Rerouted. The shortest way is ${dShort} m but now costs ${cShort}. This one is ${dNow} m and costs ${r.cost}.`;
    if (!quiet) emit("route", { nodes: NODES, paths: PATHS, state: { ...state }, path: r.path });
    return r;
  }

  // Light up places in the order the algorithm settles them.
  function search() {
    const r = draw();
    route.classList.remove("is-new");
    const step = still ? 0 : 190;
    if (step) route.style.opacity = 0;
    r.settled.forEach((n, i) => timers.push(setTimeout(() => { dots[n].classList.add("is-settled"); say.textContent = `Step ${i + 1}: cheapest place left to visit costs ${r.cost_at[n]} to reach.`; }, i * step)));
    timers.push(setTimeout(() => { route.style.opacity = ""; say.textContent = `Done. It checked ${r.settled.length} of ${Object.keys(NODES).length} places and found a route that costs ${r.cost}.`; }, r.settled.length * step + 200));
  }

  host.replaceChildren(
    h("p", { class: "demo__ask" }, "Tap a path to fill it with smoke. Tap again for a crowd."),
    svg,
    say,
    h("div", { class: "demo__row" }, slider("smoke", "Smoke"), slider("crowd", "A crowd")),
    h("div", { class: "demo__row" },
      btn("Block the short way", () => set({ DG: "smoke", EH: "crowd", GJ: "smoke" }), "ibtn ibtn--primary"),
      replay, btn("Clear the map", () => set({}), "ibtn ibtn--quiet")),
    h("details", { class: "demo__code" }, h("summary", null, "The code that just ran"),
      h("pre", null, h("code", null, pathCost.toString() + "\n\n" + dijkstra.toString()))));
  draw({ quiet: true });
}
