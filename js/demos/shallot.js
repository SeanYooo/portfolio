/*
 * shallot.js: the research demo.
 * Guess which part of the shallot did best in the lab assay, then see all
 * eight measured values (manuscript Table 18). Bars start at zero so the
 * differences look as small as they are.
 */
const PARTS = [
  { id: "skin", name: "Skin", fresh: 92.78, dried: 89.5 },
  { id: "flesh", name: "Flesh", fresh: 83.95, dried: 87.15 },
  { id: "roots", name: "Roots", fresh: 78.84, dried: 80.1 },
  { id: "shoots", name: "Shoots", fresh: 75.89, dried: 81.19 },
];
const CONTROL = { name: "Diclofenac sodium", value: 89.0 };
const NS = "http://www.w3.org/2000/svg";
const s = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };

export function mount(host, { h }) {
  const say = h("p", { class: "demo__say", "aria-live": "polite" });
  const buttons = {};
  // One shallot, drawn as four shapes that light up with their buttons.
  const art = {
    shoots: s("path", { class: "sh__shoots", d: "M96 92C92 60 78 34 58 14c26 14 40 38 46 66 0-30 6-54 22-72-6 26-10 52-8 84z" }),
    skin: s("path", { class: "sh__skin", d: "M108 84c10 22 58 36 58 86 0 34-26 54-58 54s-58-20-58-54c0-50 48-64 58-86z" }),
    flesh: s("g", { class: "sh__flesh" }, s("path", { d: "M108 112c8 18 42 28 42 60 0 26-20 40-42 40s-42-14-42-40c0-32 34-42 42-60z" }), s("path", { class: "sh__ring", d: "M108 134c5 12 26 20 26 40 0 18-12 26-26 26s-26-8-26-26c0-20 21-28 26-40z" })),
    roots: s("path", { class: "sh__roots", d: "M88 222c-4 14-14 20-20 34M100 224c-2 14-6 24-8 36M112 225c2 14 2 24 6 36M124 222c4 12 14 20 22 32" }),
  };
  const svg = s("svg", { viewBox: "30 0 156 268", class: "sh__art", "aria-hidden": "true" }, art.shoots, art.roots, art.skin, art.flesh);
  for (const p of PARTS) {
    const b = buttons[p.id] = h("button", { type: "button", class: "ibtn sh__guess" }, p.name);
    const lit = (on) => art[p.id].classList.toggle("is-lit", on);
    b.addEventListener("pointerenter", () => lit(true)); b.addEventListener("pointerleave", () => lit(false));
    b.addEventListener("focus", () => lit(true)); b.addEventListener("blur", () => lit(false));
    b.addEventListener("click", () => reveal(p));
    art[p.id].addEventListener("click", () => reveal(p));
  }
  const bar = (v, kind, part) => h("div", { class: `sh__bar sh__bar--${kind}`, title: `${part}, ${kind}: ${v.toFixed(2)}%` },
    h("span", { class: "sh__fill", style: `--w:${v}%` }), h("span", { class: "sh__v" }, v.toFixed(2)));
  const chart = h("figure", { class: "sh__chart", hidden: "" },
    h("figcaption", null, h("strong", null, "Protein denaturation prevented, %"),
      h("span", { class: "sh__legend" }, h("i", { class: "k k--fresh" }), "Fresh", h("i", { class: "k k--dried" }), "Dried", h("i", { class: "k k--control" }), `${CONTROL.name}, 89.00`)),
    h("div", { class: "sh__rows" }, PARTS.map((p) => h("div", { class: "sh__row", "data-part": p.id }, h("span", { class: "sh__name" }, p.name), h("div", { class: "sh__bars" }, bar(p.fresh, "fresh", p.name), bar(p.dried, "dried", p.name))))),
    h("p", { class: "demo__fine" }, "Average of three readings each. Diclofenac sodium is the anti-inflammatory drug we compared against. This is one test-tube assay, so it says the extract is worth studying, not that it treats lupus."));

  function reveal(p) {
    chart.hidden = false;
    host.classList.add("is-open");
    chart.querySelectorAll(".sh__row").forEach((r) => r.classList.toggle("is-guess", r.dataset.part === p.id));
    for (const k in buttons) buttons[k].setAttribute("aria-pressed", String(k === p.id));
    say.textContent = p.id === "skin"
      ? "Right. The skin, the part people throw away, scored highest: 92.78% fresh."
      : `${p.name} reached ${Math.max(p.fresh, p.dried).toFixed(2)}% at best. The skin, the part people throw away, scored highest: 92.78% fresh.`;
  }
  host.replaceChildren(h("div", { class: "sh" }, svg,
    h("div", { class: "sh__side" },
      h("p", { class: "demo__ask" }, "We tested four parts of the shallot in the lab. Which one do you think worked best?"),
      h("div", { class: "demo__row" }, PARTS.map((p) => buttons[p.id])), say, chart)));
}
