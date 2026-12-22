/*
 * grade.js: the Student Tracker demo.
 * Runs the plugin's real calculation engine (tracker-core.js) on a made-up
 * course. Nothing here re-implements the formulas: the page builds the same
 * kind of records the plugin reads from Markdown notes and asks the engine.
 */
import core from "./tracker-core.js";

const CUTOFFS = "A 92, B+ 87, B 83, C+ 79, C 75, D+ 72, D 70";
const TARGETS = [["A", 92], ["B+", 87], ["B", 83], ["C+", 79]];
const WORK = [
  { path: "q1", name: "Quiz 1", part: "quizzes", raw: 17, total: 20 },
  { path: "q2", name: "Quiz 2", part: "quizzes", raw: 15, total: 20 },
  { path: "pr", name: "Project", part: "project", raw: 46, total: 50 },
  { path: "fx", name: "Final exam", part: "final", raw: null, total: 100 },
];
const PARTS = { quizzes: 0.3, project: 0.3, final: 0.4 };
const EMPTY = ["accounts", "transactions", "categories", "budgets", "bills", "goals", "dashboard", "terms"];

/** Ask the engine for this course's projected grade with a given final exam score. */
export function gradeWith(finalScore, work = WORK) {
  const records = Object.fromEntries(EMPTY.map((k) => [k, []]));
  records.courses = [{ path: "course", fm: { units: 3, cutoffs: CUTOFFS } }];
  records.components = Object.entries(PARTS).map(([path, weight]) => ({ path, fm: { weight, course: ["course"] } }));
  records.tasks = work.map((w) => ({ path: w.path, fm: { course: ["course"], component: [w.part], total_score: w.total, raw_score: w.path === "fx" ? finalScore : w.raw } }));
  const f = core.computeAll(records, new Date(), { grading: core.GRADING_PRESETS.qpi }).fields.get("course");
  return { pct: f.live_pct * 100, letter: f.calc_grade };
}

/** Lowest whole-number final score that reaches the target, or null. */
export function neededOnFinal(target, work = WORK) {
  for (let s = 0; s <= 100; s++) if (gradeWith(s, work).pct + 1e-9 >= target) return s;
  return null;
}

export function mount(host, { h }) {
  let work = WORK.map((w) => ({ ...w })), target = TARGETS[1], zero = false;
  const say = h("p", { class: "demo__say", "aria-live": "polite" });
  const now = h("strong", { class: "gr__num" }), letter = h("span", { class: "gr__letter" }), need = h("strong", { class: "gr__num" }), needNote = h("span", { class: "gr__letter" });
  const fmt = (x) => (Math.round(x * 10) / 10).toFixed(1) + "%";

  const rows = work.map((w, i) => {
    if (w.path === "fx") return h("tr", null, h("th", { scope: "row" }, w.name), h("td", null, "40%"), h("td", { class: "gr__blank" }, "not taken yet"));
    const out = h("output", null, `${w.raw}/${w.total}`);
    const r = h("input", { type: "range", min: 0, max: w.total, value: w.raw, "aria-label": `${w.name} score out of ${w.total}` });
    r.addEventListener("input", () => { work[i].raw = +r.value; out.textContent = `${r.value}/${w.total}`; draw(); });
    return h("tr", null, h("th", { scope: "row" }, w.name), h("td", null, w.part === "quizzes" ? "15%" : "30%"), h("td", null, h("span", { class: "gr__score" }, r, out)));
  });
  const tabs = TARGETS.map((t) => { const b = h("button", { type: "button", class: "gr__target" }, t[0]); b.addEventListener("click", () => { target = t; draw(); }); return b; });
  const box = h("input", { type: "checkbox" });
  box.addEventListener("change", () => { zero = box.checked; draw(); });

  function draw() {
    const g = gradeWith(zero ? 0 : null, work), n = neededOnFinal(target[1], work);
    now.textContent = fmt(g.pct); letter.textContent = g.letter;
    need.textContent = n === null ? "Out of reach" : n === 0 ? "Already safe" : `${n}/100`;
    needNote.textContent = `for ${/^A/.test(target[0]) ? "an" : "a"} ${target[0]}`;
    host.classList.toggle("is-wrong", zero);
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(TARGETS[i] === target)));
    say.textContent = zero
      ? `This is what a careless spreadsheet shows: the exam you haven't taken drags you down to ${fmt(g.pct)}.`
      : n === null ? `Even a perfect final can't reach ${target[0]} from here. Better to know now than after the exam.`
      : `The blank final is left out of the ${fmt(g.pct)}, and the target works backward from it.`;
  }
  host.replaceChildren(
    h("p", { class: "demo__ask" }, "Move the scores. What do you need on the final?"),
    h("table", { class: "gr__table" }, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Work"), h("th", { scope: "col" }, "Weight"), h("th", { scope: "col" }, "Score"))), h("tbody", null, rows)),
    h("div", { class: "gr__out" },
      h("div", { class: "gr__cell gr__cell--now" }, h("span", { class: "gr__k" }, "Standing now"), now, letter),
      h("div", { class: "gr__cell" }, h("span", { class: "gr__k" }, "Needed on the final"), need, needNote)),
    h("div", { class: "demo__row", role: "group", "aria-label": "Target grade" }, h("span", { class: "gr__k" }, "I want"), tabs),
    h("label", { class: "gr__zero" }, box, " Count the blank as a zero"),
    say);
  draw();
}
