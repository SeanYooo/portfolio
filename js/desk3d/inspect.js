/*
 * inspect.js
 * ----------
 * The "inspect" popups. Each object opens the same centered <dialog>, but
 * with its own skin, so each popup looks like the thing you picked up:
 *
 *   laptop       -> "os"       a warm desktop app: project list + section tabs
 *   notebook     -> "notebook" an open spread, with sticky-flag tabs for more pages
 *   photo strip  -> "photo"    a black photo-album page with the strip in photo corners
 *   iPad/shallot -> "lab"      a lab notebook page on graph paper with a taped printout
 *   shelf books  -> "library"  index cards, one per skill group
 *   certificate  -> "frame"    a framed certificate
 *   printed CV   -> "document" a page preview with a cover note
 *   phone        -> "letter"   a business card tucked into a kraft envelope
 *   guitar       -> "journal"  a handwritten about-me page
 *   strat        -> "music"    a gig setlist taped down with gaffer tape
 *
 * All text comes from content.js and goes in through textContent (via
 * Render.h), never innerHTML. Every content field is optional: a section
 * with nothing in it is simply left out.
 */

const C = window.CONTENT;
const R = window.Render;
const h = R.h;
const has = (a) => Array.isArray(a) && a.length > 0;
const str = (s) => typeof s === "string" && s.trim() !== "";
const projects = () => (has(C.projects) ? C.projects : []);
const project = (id) => projects().find((p) => p.id === id);
const ext = (url, label, cls = "ibtn") => h("a", { href: url, class: cls, target: "_blank", rel: "noopener noreferrer" }, label);

/* ======================= shared building blocks ======================= */

function tags(list) {
  return has(list) ? h("ul", { class: "itags" }, list.map((t) => h("li", null, t))) : null;
}
function bullets(list, cls = "ilist") {
  return has(list) ? h("ul", { class: cls }, list.map((t) => h("li", null, t))) : null;
}
function links(p) {
  return has(p.links) ? h("p", { class: "ilinks" }, p.links.map((l, i) => ext(l.url, l.label + " ↗", i === 0 ? "ibtn ibtn--primary" : "ibtn"))) : null;
}

/* At-a-glance facts for a recruiter: "When / Status / Built with".
 * Uses project.facts when content.js has it, otherwise builds a few from
 * the fields every project already has. */
function facts(p) {
  let list = has(p.facts) ? p.facts.filter((f) => f && str(String(f.value ?? ""))) : [
    { label: "When", value: p.when },
    { label: "Status", value: p.status },
    { label: "Built with", value: has(p.tools) ? p.tools.slice(0, 3).join(", ") : null },
  ].filter((f) => str(f.value));
  if (!list.length) return null;
  return h("dl", { class: "ifacts" }, list.map((f) => h("div", null, h("dt", null, f.label), h("dd", null, String(f.value)))));
}

/* Group names used for tabs, notebook flags, and lab margin labels. */
const GROUPS = { try: "Try it", overview: "Overview", how: "How it works", decisions: "Decisions", challenges: "Challenges", outcomes: "Outcomes", stack: "Stack" };

/*
 * Turns one project into a flat list of "blocks". Each block is one small
 * section ({ group, label, node }). Skins then lay the same blocks out in
 * their own way: the laptop shows one group per tab, the notebook packs
 * them onto pages, and the lab notebook prints them down the page with the
 * label in the margin. Same information everywhere, different object.
 */
function projectBlocks(p, research = false) {
  const blocks = [];
  const add = (group, label, node) => { if (node) blocks.push({ group, label, node }); };
  const did = has(p.contributions) ? p.contributions : p.details;

  add("overview", "Research question", str(p.question) ? h("p", { class: "iquestion" }, p.question) : null);
  add("overview", null, str(p.overview || p.summary) ? h("p", { class: "ilead" }, p.overview || p.summary) : null);
  add("overview", "Why I built it", str(p.motivation) ? h("p", null, p.motivation) : null);
  add("overview", "My role", str(p.role) ? h("p", null, p.role) : null);
  add("overview", research && !has(p.contributions) ? "Methods" : "What I did", bullets(did));
  add("overview", "Mentors", str(p.people) ? h("p", { class: "ipeople" }, p.people) : null);
  // When `contributions` exists it replaces `details` (showing both repeats facts).

  add("how", "How it works", has(p.architecture) ? h("ol", { class: "ilist ilist--steps" }, p.architecture.map((t) => h("li", null, t))) : null);

  add("decisions", "Decisions", has(p.decisions) ? h("dl", { class: "idefs" }, p.decisions.filter(Boolean).map((d) =>
    h("div", { class: "idefs__row" }, h("dt", null, d.title), h("dd", null, d.text)))) : null);

  add("challenges", "Challenges", has(p.challenges) ? h("ol", { class: "ichal" }, p.challenges.filter(Boolean).map((c) =>
    h("li", null,
      h("p", { class: "ichal__p" }, h("span", { class: "ichal__k" }, "Problem"), c.problem),
      str(c.approach) ? h("p", { class: "ichal__a" }, h("span", { class: "ichal__k" }, "What I did"), c.approach) : null))) : null);

  const outcomes = has(p.outcomes) ? p.outcomes : p.results;
  add("outcomes", research ? "Findings" : "Outcomes", bullets(outcomes));
  add("outcomes", "Recognition", bullets(p.recognition));
  // Honest limits: what the results do NOT show. Kept visible on purpose.
  add("outcomes", "What it does not show", has(p.limits) ? h("ul", { class: "ilist ilimits" }, p.limits.map((t) => h("li", null, t))) : null);
  add("outcomes", "What I learned", str(p.learned) ? h("p", { class: "ilearned" }, p.learned) : null);

  // Stack: name plus how it was used. Falls back to the plain tool list.
  add("stack", "Stack", has(p.stack)
    ? h("dl", { class: "istack" }, p.stack.filter(Boolean).map((s) => h("div", { class: "istack__row" }, h("dt", null, s.name), s.use ? h("dd", null, s.use) : null)))
    : tags(p.tools));
  return blocks;
}

/** One block as a small <section> with its own heading. */
function blockNode(b, headCls = "ihead") {
  return h("section", { class: "isec" }, b.label ? h("h4", { class: headCls }, b.label) : null, b.node);
}

/** Groups in display order, each with its blocks. Empty groups are skipped. */
function grouped(blocks) {
  return Object.keys(GROUPS)
    .map((g) => ({ id: g, label: GROUPS[g], blocks: blocks.filter((b) => b.group === g) }))
    .filter((g) => g.blocks.length);
}

/*
 * Accessible tabs (WAI-ARIA tabs pattern). Real buttons with role="tab"
 * and aria-selected; Left/Right/Home/End move between them. We stop those
 * arrow keys from bubbling up, because the dialog uses Left/Right to flip
 * between sections and we don't want both to happen.
 */
let tabUid = 0;
function makeTabs(labels, cls, render) {
  const id = "itab" + ++tabUid;
  const panel = h("div", { class: cls + "__panel", role: "tabpanel", id: id + "-panel", tabindex: "0" });
  if (labels.length < 2) {           // one group only: no tab row needed
    panel.removeAttribute("role");
    panel.removeAttribute("tabindex");
    render(0, panel);
    return { list: null, panel };
  }
  const btns = labels.map((label, i) => {
    const b = h("button", { type: "button", role: "tab", id: `${id}-${i}`, class: cls + "__tab", "aria-controls": id + "-panel" }, label);
    b.addEventListener("click", () => show(i, false));
    return b;
  });
  const list = h("div", { class: cls + "__tabs", role: "tablist", "aria-label": "Sections" }, btns);
  list.addEventListener("keydown", (e) => {
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const n = btns.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    show(j, true);
  });
  function show(i, focus) {
    btns.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    panel.setAttribute("aria-labelledby", btns[i].id);
    render(i, panel);
    if (focus) btns[i].focus();
  }
  show(0, false);
  return { list, panel };
}

/* ======================= skins ======================= */

/* ---- laptop: a warm, slightly old-fashioned desktop app ----
 * Left: a file list of projects. Right: the selected project with a facts
 * strip and links on top (the recruiter view), then tabs for the deeper
 * sections (the interviewer view). A status bar along the bottom. */
function osSkin(selected, onSelect, xray) {
  const software = projects().filter((p) => p.kind === "software");
  const current = project(selected) || software[0];
  const pane = h("div", { class: "os__pane", tabindex: "-1" });
  const side = h("nav", { class: "os__side", "aria-label": "Projects" });
  const buttons = software.map((p) => {
    const b = h("button", { type: "button", class: "os__item" },
      h("span", { class: "os__icon", "aria-hidden": "true" }),
      h("span", { class: "os__name" }, p.title, p.subtitle ? h("small", null, p.subtitle) : null));
    b.addEventListener("click", () => select(p, true));
    return b;
  });
  side.append(h("p", { class: "os__group" }, "Projects"), ...buttons);
  const statusLeft = h("span");

  function select(p, focus) {
    buttons.forEach((b, i) => b.setAttribute("aria-current", software[i] === p ? "true" : "false"));
    const groups = grouped(projectBlocks(p));
    // The demo comes first: trying the thing beats reading about it.
    const demo = R.buildDemo(p.id, true);
    if (demo) groups.unshift({ id: "try", label: GROUPS.try, blocks: [{ node: demo }] });
    const tabs = makeTabs(groups.map((g) => g.label), "os", (i, panel) => {
      panel.replaceChildren(...groups[i].blocks.map((b) => blockNode(b)));
    });
    const wire = p.id === "site" && xray ? h("button", { type: "button", class: "ibtn" }, "X-ray the room") : null;
    if (wire) wire.addEventListener("click", () => xray(true));
    if (focus && onSelect) onSelect(p.id);
    pane.replaceChildren(...[
      h("header", { class: "os__head" },
        h("h3", { class: "os__title" }, p.title),
        p.subtitle ? h("p", { class: "os__meta" }, p.subtitle) : null),
      demo ? h("p", { class: "os__sum" }, p.summary) : null,
      facts(p),
      wire ? h("div", { class: "os__acts" }, links(p), wire) : links(p),
      tabs.list, tabs.panel].filter(Boolean));
    pane.scrollTop = 0;
    statusLeft.textContent = `${software.indexOf(p) + 1} of ${software.length} projects`;
    if (focus) pane.focus({ preventScroll: true });
    // On phones the list is a sideways row: keep the chosen project in sight.
    const b = buttons[software.indexOf(p)];
    requestAnimationFrame(() => { side.scrollLeft = b.offsetLeft - side.offsetLeft - 8; });
  }
  if (current) select(current, false);

  const win = h("div", { class: "os" },
    h("div", { class: "os__body" }, side, pane),
    h("footer", { class: "os__status" }, statusLeft, str(C.projectsNote) ? h("span", { class: "os__note" }, C.projectsNote) : null));
  return { skin: "os", title: "Projects", node: win };
}

/* ---- notebooks: an open two-page spread ----
 * Page 1 is the quick read (title, facts, overview, what I did, links).
 * The remaining sections are packed onto the following pages by how much
 * text they hold, two pages per spread. If there is more than one spread,
 * sticky flags along the top switch between them. */
function notebookSkin(id) {
  const p = project(id);
  if (!p) return journalSkin();
  const blocks = projectBlocks(p, p.kind === "research");
  // With a demo, the first spread is the short version on the left and the
  // demo on the right. The rest of the overview moves to the next spread.
  const demo = R.buildDemo(p.id, true);
  const isLead = (b) => b.group === "overview" && (!demo || !b.label || b.label === "My role");
  const intro = blocks.filter(isLead);
  const rest = blocks.filter((b) => !isLead(b));

  const first = [
    p.subtitle ? h("p", { class: "nb__kicker" }, p.subtitle) : null,
    h("h3", { class: "nb__title" }, p.title),
    facts(p),
    links(p),
    ...intro.map((b) => blockNode(b, "nb__hand")),
    p.kind === "software" && str(C.projectsNote) ? h("p", { class: "nb__foot" }, C.projectsNote) : null,
  ];

  // Greedy packing: keep adding sections to a page until it holds about
  // 650 characters, then start a new page. Rough, but keeps pages even.
  // On a phone the pages stack, so the demo goes right under the links.
  const narrow = window.matchMedia("(max-width: 640px)").matches;
  if (demo && narrow) first.splice(4, 0, demo);
  const pages = demo && !narrow ? [first, [demo]] : [first];
  let page = null, size = 0;
  for (const b of rest) {
    const len = (b.node.textContent || "").length + 60;
    if (!page || size + len > 650) { page = []; pages.push(page); size = 0; }
    page.push(blockNode(b, "nb__hand"));
    size += len;
  }
  const spreads = [];
  for (let i = 0; i < pages.length; i += 2) spreads.push([pages[i], pages[i + 1] || []]);
  // Flag label: the section names on that spread ("Challenges & Outcomes").
  const names = (i) => {
    if (i === 0) return demo ? "Try it" : "Overview";
    const left = rest.filter((b) => pages[i * 2].some((n) => n.contains(b.node)));
    const right = pages[i * 2 + 1] ? rest.filter((b) => pages[i * 2 + 1].some((n) => n.contains(b.node))) : [];
    const groups = [...new Set([...left, ...right].map((b) => GROUPS[b.group]))];
    return groups.slice(0, 2).join(" & ");
  };

  const pageNum = (n) => h("p", { class: "nb__folio", "aria-hidden": "true" }, String(n));
  const tabs = makeTabs(spreads.map((_, i) => names(i)), "nb", (i, panel) => {
    const [l, r] = spreads[i];
    panel.replaceChildren(h("div", { class: "nb__spread" + (demo && !narrow && i === 0 ? " nb__spread--demo" : "") },
      h("div", { class: "nb__page nb__page--left" }, l, pageNum(i * 2 + 1)),
      h("div", { class: "nb__spine", "aria-hidden": "true" }),
      r.length ? h("div", { class: "nb__page nb__page--right" }, r, pageNum(i * 2 + 2)) : null));
  });
  return { skin: "notebook", title: p.title, node: h("div", { class: "nb" }, tabs.list, tabs.panel) };
}

/* ---- photo strip: a page from an old black photo album ----
 * The strip is held by paper photo corners; the write-up is a cream slip
 * glued beside it, with the same tabs as the laptop. */
function photoSkin(stripImage) {
  const p = project("photosynthesis");
  if (!p) return journalSkin();
  const groups = grouped(projectBlocks(p));
  const demo = R.buildDemo(p.id, true);
  if (demo) groups.unshift({ id: "try", label: GROUPS.try, blocks: [{ node: demo }] });
  const tabs = makeTabs(groups.map((g) => g.label), "ph", (i, panel) => {
    panel.replaceChildren(...groups[i].blocks.map((b) => blockNode(b)));
  });
  return {
    skin: "photo", title: p.title,
    node: h("div", { class: stripImage ? "ph" : "ph ph--text" },
      stripImage ? h("figure", { class: "ph__photo" },
        h("img", { class: "ph__strip", src: stripImage, alt: "Photo strip printed by the PHOTOSYNTHESIS photobooth" }),
        h("span", { class: "ph__corner ph__corner--tl", "aria-hidden": "true" }),
        h("span", { class: "ph__corner ph__corner--br", "aria-hidden": "true" }),
        h("figcaption", { class: "ph__caption" }, p.subtitle || p.title)) : null,
      h("div", { class: "ph__slip" },
        h("h3", { class: "ph__title" }, p.title),
        facts(p),
        links(p),
        tabs.list, tabs.panel)),
  };
}

/* ---- iPad: a lab notebook page on graph paper ----
 * Reads top to bottom like a real lab write-up. Section names sit in the
 * left margin in handwriting. The key numbers are a typed table on a
 * printout taped to the page, with the headline number circled in red pen. */
function labSkin() {
  const p = projects().find((x) => x.kind === "research");
  if (!p) return journalSkin();
  const blocks = projectBlocks(p, true);
  const lead = blocks.find((b) => b.group === "overview" && !b.label);
  const question = blocks.find((b) => b.label === "Research question");
  const rows = blocks.filter((b) => b !== lead && b !== question);

  // Figure 1: predicted binding energy per target, drawn as ink bars on the
  // graph paper. Bar length is |kcal/mol| scaled to the strongest binder.
  const dock = has(p.docking) ? p.docking : null;
  const maxE = dock ? Math.max(...dock.map((d) => Math.abs(d.value))) : 1;
  const chart = dock ? h("figure", { class: "lab__chart" },
    h("figcaption", { class: "lab__cap" }, "Figure 1. Predicted binding energy of quercetin by target (AutoDock Vina, best pose)"),
    h("ol", { class: "lab__bars" }, dock.map((d, i) => h("li", { class: "lab__bar" + (i === 0 ? " is-top" : "") },
      h("span", { class: "lab__bt" }, d.target),
      h("span", { class: "lab__track" }, h("span", { class: "lab__fill", style: `--w:${((Math.abs(d.value) / maxE) * 100).toFixed(1)}%` })),
      h("span", { class: "lab__bv" }, d.value.toFixed(1).replace("-", "−")),
      d.why ? h("span", { class: "lab__bw" }, d.why) : null))),
    h("p", { class: "lab__note" }, "kcal/mol, more negative means stronger predicted binding. These are docking predictions, not measured binding.")) : null;

  const poster = p.poster && str(p.poster.full) ? h("figure", { class: "lab__poster" },
    h("a", { class: "lab__plink", href: p.poster.full, target: "_blank", rel: "noopener" },
      h("img", { src: p.poster.thumb || p.poster.full, alt: p.poster.alt || "Research poster", loading: "lazy", width: "900", height: "1675" })),
    h("figcaption", null,
      h("span", { class: "lab__cap" }, "Figure 2. Competition poster"),
      p.poster.caption ? h("p", { class: "lab__note" }, p.poster.caption) : null,
      h("p", { class: "lab__note" }, h("a", { href: p.poster.full, target: "_blank", rel: "noopener" }, "Open full size ↗"),
        p.poster.pdf ? [" · ", h("a", { href: p.poster.pdf, download: "" }, "Download PDF")] : null))) : null;

  const figure = has(p.highlights) ? h("figure", { class: "lab__fig" },
    h("figcaption", { class: "lab__cap" }, "Table 1. Key results"),
    h("table", { class: "lab__table" },
      h("thead", null, h("tr", null, h("th", { scope: "col" }, "Measure"), h("th", { scope: "col" }, "Value"))),
      h("tbody", null, p.highlights.map((t, i) => h("tr", null,
        h("td", null, t.label),
        h("td", { class: "lab__val" }, h("span", { class: i === 0 ? "lab__circled" : null }, t.value), t.unit ? h("small", null, " " + t.unit) : null)))))) : null;

  const meta = [p.subtitle, p.when].filter(str);
  return {
    skin: "lab", title: "Research",
    node: h("div", { class: "lab" },
      h("header", { class: "lab__top" },
        h("p", { class: "lab__hand" }, "Lab notebook"),
        meta.length ? h("p", { class: "lab__meta" }, meta.join(" · ")) : null),
      h("h3", { class: "lab__title" }, p.title),
      question ? h("p", { class: "lab__q" }, h("span", { class: "lab__qk" }, "Question. "), p.question) : null,
      lead ? lead.node : null,
      facts(p),
      R.buildDemo(p.id, true),
      figure,
      chart,
      poster,
      ...rows.map((b) => h("section", { class: "lab__row" },
        h("h4", { class: "lab__label" }, b.label),
        h("div", { class: "lab__cell" }, b.node))),
      links(p)),
  };
}

/* ---- shelf books: index cards ----
 * One card per area. Each line carries a three-dot level mark (see
 * C.skillLevels). The key at the top doubles as a filter: tapping a level
 * fades the other lines, tapping it again (or "All") shows everything. */
function librarySkin() {
  const skills = has(C.skills) ? C.skills : [];
  const levels = has(C.skillLevels) ? C.skillLevels : [];
  const root = h("div", { class: "lib", "data-show": "all" });
  const chips = [{ key: "all", label: "All" }, ...levels].map((l) =>
    h("button", { type: "button", class: "lib__chip", "data-level": l.key, "aria-pressed": l.key === "all" ? "true" : "false", title: l.text || null },
      l.key === "all" ? null : R.skillMark(l.key, l.label), l.label));
  const pick = (key) => {
    root.dataset.show = key;
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.level === key)));
  };
  chips.forEach((c) => c.addEventListener("click", () => pick(root.dataset.show === c.dataset.level ? "all" : c.dataset.level)));
  root.append(
    h("p", { class: "lib__intro" }, "One card per area. The dots show how far I've taken each one."),
    levels.length ? h("div", { class: "lib__key", role: "group", "aria-label": "Filter by level" }, chips) : null,
    levels.length ? h("ul", { class: "lib__legend" }, levels.map((l) => h("li", null, R.skillMark(l.key, l.label), h("b", null, l.label + ": "), l.text))) : null,
    h("div", { class: "lib__cards" }, skills.map((s, i) =>
      h("article", { class: "lib__card", style: `--tilt:${((i * 7) % 5) - 2}deg` },
        h("h3", { class: "lib__name" }, s.group),
        h("ul", { class: "lib__items" }, s.items.map((raw) => {
          const it = R.skillItem(raw);
          return h("li", { "data-level": it.level }, R.skillMark(it.level, it.label),
            h("span", { class: "lib__txt" }, it.name, it.note ? h("span", { class: "lib__note" }, " (" + it.note + ")") : null));
        })),
        str(s.note) ? h("p", { class: "lib__cnote" }, s.note) : null,
        s.from ? h("p", { class: "lib__stamp" }, "Used in: " + s.from) : null))));
  return { skin: "library", title: "Skills", node: root };
}

/* Organizations, with the optional "learned" and "skills" fields. */
function experienceList() {
  if (!has(C.experience)) return null;
  return h("ol", { class: "fr__exp" }, C.experience.map((e) => h("li", null,
    h("p", { class: "fr__role" }, h("strong", null, e.role), e.org ? ", " + e.org : null),
    e.when ? h("p", { class: "fr__when" }, e.when) : null,
    bullets(e.details, "fr__list"),
    str(e.learned) ? h("p", { class: "fr__learned" }, h("span", { class: "fr__k" }, "Learned: "), e.learned) : null,
    has(e.skills) ? h("p", { class: "fr__skills" }, h("span", { class: "fr__k" }, "Skills: "), e.skills.join(", ")) : null)));
}

/* ---- certificate: a wooden frame with a cream mat ---- */
function frameSkin() {
  return {
    skin: "frame", title: "Awards & organizations",
    node: h("div", { class: "fr" }, h("div", { class: "fr__mat" },
      h("div", { class: "fr__col" }, h("h3", { class: "fr__h" }, "Awards and scholarships"), bullets(C.awards, "fr__list fr__list--awards")),
      h("div", { class: "fr__col" }, h("h3", { class: "fr__h" }, "Organizations"), experienceList()),
      h("span", { class: "fr__seal", "aria-hidden": "true" }))),
  };
}

/* ---- printed CV: the page, with a paper-clipped cover note ---- */
function documentSkin() {
  const c = C.contact || {};
  return {
    skin: "document", title: "CV",
    node: h("div", { class: "doc" },
      c.cvPreview ? h("img", { class: "doc__page", src: c.cvPreview, alt: "Preview of page 1 of my CV", loading: "lazy" }) : null,
      h("div", { class: "doc__note" },
        h("h3", { class: "doc__title" }, "Curriculum vitae"),
        h("p", null, "One page. What's on it:"),
        h("ol", { class: "doc__toc" }, ["Education", "Research", "Projects", "Organizations", "Skills"].map((t) => h("li", null, t))),
        c.cv ? h("p", { class: "ilinks" },
          h("a", { href: c.cv, class: "ibtn ibtn--primary", download: "" }, "Download PDF"),
          ext(c.cv, "Open in new tab ↗")) : h("p", null, "CV coming soon."))),
  };
}

/** "Copy address" button: copies the email and says so (also to screen readers). */
function copyButton(text) {
  const label = "Copy address";
  const b = h("button", { type: "button", class: "ibtn ibtn--quiet" }, label);
  const live = h("span", { class: "sr-only", "aria-live": "polite" });
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; live.textContent = "Email copied"; }
    catch (_) { b.textContent = "Copy failed, select it above"; }
    setTimeout(() => { b.textContent = label; live.textContent = ""; }, 2200);
  });
  return [b, live];
}

/* Lets a long address wrap after the "@" instead of mid-word. */
const emailParts = (e) => { const i = e.indexOf("@"); return i < 0 ? e : [e.slice(0, i + 1), h("wbr"), e.slice(i + 1)]; };

/* "https://www.linkedin.com/in/x" -> "linkedin.com/in/x", for the card. */
const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/* ---- phone: a business card tucked into a kraft envelope ----
 * The card holds the real contact links as plain typed lines, like a
 * printed card would. Stamp and postmark are decoration only. */
function letterSkin() {
  const c = C.contact || {};
  const prof = C.profile || {};
  const month = new Date().toLocaleDateString("en", { month: "short", year: "numeric" }).toUpperCase();
  const line = (k, v) => h("div", { class: "lt__line" }, h("dt", null, k), h("dd", null, v));
  return {
    skin: "letter", title: "Contact",
    node: h("div", { class: "lt" },
      h("div", { class: "lt__stamp", "aria-hidden": "true" }, h("span", { class: "lt__sun" }), h("span", { class: "lt__val" }, "SC")),
      h("div", { class: "lt__postmark", "aria-hidden": "true" }, h("span", null, "Sent from"), h("strong", null, "the desk"), h("span", null, month)),
      h("p", { class: "lt__to" }, "To whoever is reading this,"),
      h("div", { class: "lt__card" },
        h("h3", { class: "lt__name" }, prof.name || prof.shortName),
        prof.headline ? h("p", { class: "lt__role" }, prof.headline) : null,
        h("dl", { class: "lt__lines" },
          c.email ? line("Email", h("span", { class: "lt__email" }, emailParts(c.email))) : null,
          c.linkedin ? line("LinkedIn", ext(c.linkedin, shortUrl(c.linkedin), "lt__link")) : null,
          c.github ? line("GitHub", ext(c.github, shortUrl(c.github), "lt__link")) : null),
        h("p", { class: "ilinks lt__actions" },
          c.email ? h("a", { href: "mailto:" + c.email, class: "ibtn ibtn--primary" }, "Write to me") : null,
          c.email ? copyButton(c.email) : null,
          c.cv ? h("a", { href: c.cv, class: "ibtn ibtn--quiet", download: "" }, "Download CV") : null)),
      h("p", { class: "lt__note" }, "Email is the fastest way to reach me. I'm open to internships.")),
  };
}

/* ---- guitar: a handwritten journal page ---- */
function journalSkin() {
  const prof = C.profile || {};
  const strengths = has(prof.strengths) ? prof.strengths.filter((s) => s && s.title) : [];
  return {
    skin: "journal", title: "About me",
    node: h("div", { class: "jr" },
      h("p", { class: "jr__hand" }, "About me"),
      ...(has(prof.about) ? prof.about : []).map((para) => h("p", null, para)),
      strengths.length ? h("section", { class: "jr__strengths" },
        h("h3", { class: "jr__hand" }, "What I'm good at, and the proof"),
        h("ol", { class: "jr__list" }, strengths.map((s) => h("li", null,
          h("strong", null, s.title),
          s.evidence ? h("span", { class: "jr__proof" }, " " + s.evidence) : null)))) : null,
      h("p", { class: "jr__sig" }, "Sean")),
  };
}

/* ---- electric guitar: a gig setlist ----
 * Printed on plain paper, written over in marker, taped to the floor with
 * gaffer tape. Each "song" is one music item; the small typed line under
 * it is the liner note. Falls back to the guitar paragraph from About. */
function musicSkin() {
  const m = C.music || {};
  const about = has(C.profile && C.profile.about) ? C.profile.about : [];
  const intro = m.intro || about.find((t) => /guitar|band|music/i.test(t)) || "";
  const items = has(m.items) ? m.items.filter((i) => i && i.label) : [];
  return {
    skin: "music", title: m.title || "Music",
    node: h("div", { class: "mu" },
      h("p", { class: "mu__head" }, h("span", null, "Setlist"), h("span", { class: "mu__sub" }, m.title || "Music")),
      str(intro) ? h("p", { class: "mu__intro" }, intro) : null,
      items.length ? h("ol", { class: "mu__list" }, items.map((it) => h("li", null,
        h("span", { class: "mu__song" }, it.label),
        it.text ? h("span", { class: "mu__note" }, it.text) : null))) : null),
  };
}

/** Build the popup content for a section key. */
export function build(key, opts = {}) {
  if (key.startsWith("project:")) {
    const id = key.slice(8);
    return id === "photosynthesis" && opts.photo ? photoSkin(opts.stripImage) : notebookSkin(id);
  }
  switch (key) {
    case "projects": return osSkin(opts.select, opts.onSelect, opts.xray);
    case "research": return labSkin();
    case "skills": return librarySkin();
    case "awards": return frameSkin();
    case "cv": return documentSkin();
    case "contact": return letterSkin();
    case "music": return musicSkin();
    case "about": default: return journalSkin();
  }
}
