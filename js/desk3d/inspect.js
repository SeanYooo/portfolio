/*
 * inspect.js
 * ----------
 * What goes inside the popups. Each object opens the same centered <dialog>,
 * but with its own skin, so each popup looks like the thing you picked up:
 *
 *   laptop          -> "os"       a warm desktop app: project list, one project
 *   notebooks       -> "notebook" an open spread with two page flags
 *   photo strip     -> "notebook" PHOTOSYNTHESIS, with that strip clipped in
 *   iPad, shallot   -> "lab"      a lab notebook page on graph paper
 *   shelf books     -> "library"  index cards, one per group
 *   certificate     -> "frame"    a framed certificate
 *   printed CV      -> "document" the page, in a folder
 *   phone           -> "letter"   a card tucked into a kraft envelope
 *   name card       -> "journal"  a handwritten about-me page
 *   guitars         -> "music"    a gig setlist held down with gaffer tape
 *
 * Every skin returns { skin, title, node } and maybe `bar`: controls that sit
 * next to the title and stay put while the page scrolls.
 *
 * All text comes from content.js and goes in through textContent (via
 * Render.h), never innerHTML. The short version, the write-up, the chart and
 * the demos are the same builders the quick read uses (render.js).
 */

const C = window.CONTENT;
const R = window.Render;
const h = R.h;
const project = (id) => C.projects.find((p) => p.id === id);
const ext = (url, label, cls = "ibtn") => R.extLink(url, label, cls);

/*
 * Accessible tabs (WAI-ARIA tabs pattern). Real buttons with role="tab"
 * and aria-selected; Left/Right/Home/End move between them. We stop those
 * arrow keys from bubbling up, because the popup uses Left/Right to flip
 * between sections and we don't want both to happen.
 * `tabs` is a list of [label, function that builds the page].
 */
let tabUid = 0;
function makeTabs(tabs, cls) {
  const id = "itab" + ++tabUid, pages = [];
  const panel = h("div", { class: cls + "__panel", role: "tabpanel", id: id + "-panel" });
  const btns = tabs.map(([label], i) => {
    const b = h("button", { type: "button", role: "tab", id: `${id}-${i}`, class: cls + "__tab", "aria-controls": id + "-panel" }, label);
    b.addEventListener("click", () => show(i));
    return b;
  });
  const list = h("div", { class: cls + "__tabs", role: "tablist", "aria-label": "Pages" }, btns);
  list.addEventListener("keydown", (e) => {
    const i = btns.indexOf(document.activeElement), n = btns.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    show(j);
    btns[j].focus();
  });
  function show(i) {
    btns.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    panel.setAttribute("aria-labelledby", btns[i].id);
    panel.replaceChildren(pages[i] = pages[i] || tabs[i][1]());   // built once, so a demo keeps its state
    // The notebook's flags stay in view above the page, so a new page starts at
    // its top. The laptop's tabs sit inside the page: leave the scroll alone.
    const page = cls === "nb" && panel.closest(".inspect__body");
    if (page) page.scrollTop = 0;
  }
  show(0);
  return { list, panel };
}

/* ======================= skins ======================= */

/* ---- laptop: a warm, slightly old-fashioned desktop app ----
 * Left: the list of projects. Right: the chosen one, short version first,
 * with the demo and the full write-up under two tabs. */
function osSkin(selected, onSelect, xray) {
  const list = C.projects.filter((p) => p.kind === "software");
  const pane = h("div", { class: "os__pane", tabindex: "-1" });
  const buttons = list.map((p) => {
    const b = h("button", { type: "button", class: "os__item" }, p.title, h("small", null, p.subtitle));
    b.addEventListener("click", () => { select(p); onSelect(p.id); pane.focus({ preventScroll: true }); });
    return b;
  });

  /** This room is its own demo: strip the paint off and look at the shapes. */
  function xrayDemo() {
    const b = h("button", { type: "button", class: "ibtn" }, "X-ray the room");
    b.addEventListener("click", () => xray(true));
    return h("div", null, h("p", null, "See the desk the way the graphics card does: bare triangles, before any paint or light."), b);
  }

  function select(p) {
    buttons.forEach((b, i) => b.setAttribute("aria-current", String(list[i] === p)));
    const tabs = makeTabs([
      ["Try it", () => (p.id === "site" ? xrayDemo() : R.buildDemo(p.id))],
      ["How I built it", () => R.buildDepth(p, "h4")],
    ], "os");
    pane.replaceChildren(h("h3", { class: "os__title" }, p.title), R.buildWhen(p), R.buildShort(p), tabs.list, tabs.panel);
    pane.scrollTop = 0;
  }
  select(list.find((p) => p.id === selected) || list[0]);
  return { skin: "os", title: "Projects", node: h("div", { class: "os" }, h("nav", { class: "os__side", "aria-label": "Projects" }, buttons, C.projectsNote ? h("p", { class: "os__note" }, C.projectsNote) : null), pane) };
}

/* ---- notebooks: an open two-page spread ----
 * First flag: the short version on the left page (with a line on why, if
 * there is room for it), something to try on the right. Second flag: the
 * whole write-up on one long page. */
function notebookSkin(p, strip) {
  let photo = null;
  if (strip) {
    const copy = h("canvas", { width: strip.width, height: strip.height, role: "img", "aria-label": "The photo strip from my desk" });
    copy.getContext("2d").drawImage(strip, 0, 0);
    photo = h("div", { class: "nb__strip" }, copy);
  }
  const tabs = makeTabs([
    ["Short version", () => h("div", { class: "nb__spread" },
      h("div", { class: "nb__page nb__page--left" + (photo ? " has-strip" : "") },
        h("div", null, R.buildWhen(p), R.buildShort(p),
          p.why && !photo ? h("div", { class: "nb__why" }, h("h3", null, "Why"), h("p", null, p.why)) : null),
        photo),
      h("div", { class: "nb__page nb__page--right" }, R.buildDemo(p.id), C.projectsNote ? h("p", { class: "demo__fine nb__ai" }, C.projectsNote) : null))],
    ["How I built it", () => h("div", { class: "nb__page nb__page--long" }, R.buildDepth(p))],
  ], "nb");
  return { skin: "notebook", title: p.title, bar: tabs.list, node: tabs.panel };
}

/* ---- iPad and shallot: a lab notebook page on graph paper ----
 * Labels sit in the left margin. Top to bottom: what we asked, my part, the
 * result, the chart, what it does not show, and only then the details. */
function labSkin() {
  const p = C.projects.find((x) => x.kind === "research");
  const x = R.parts(p);
  const row = (label, ...body) => h("section", { class: "lab__row" }, h("h4", { class: "lab__label" }, label), h("div", { class: "lab__cell" }, body));
  // The follow-up: the same study's docking, rebuilt and rerun a year later.
  const after = C.projects.filter((q) => q.kind === "research-code").map((q) => {
    const y = R.parts(q);
    return [
      h("div", { class: "lab__after" },
        h("h3", { class: "lab__title" }, q.title), R.buildWhen(q), h("p", { class: "lab__pitch" }, q.pitch), R.buildFacts(q)),
      R.buildRedock(q),
      q.links ? h("p", { class: "ilinks lab__links" }, q.links.map((l) => ext(l.url, l.label + " ↗"))) : null,
      row("Findings", R.ul(q.outcomes)),
      row("What it does not show", R.ul(q.limits)),
      row("What I did", y.did),
      row("How it works", y.how),
      row("Decisions", y.decisions),
      row("What I learned", y.learned),
    ];
  });
  return {
    skin: "lab", title: "Research",
    node: h("div", { class: "lab" },
      h("h3", { class: "lab__title" }, p.title),
      R.buildWhen(p),
      h("p", { class: "lab__pitch" }, p.pitch),
      R.buildFacts(p),
      R.buildDocking(p),
      row("What it does not show", R.ul(p.limits)),
      row("Results in full", R.ul(p.outcomes)),
      row("Try it", R.buildDemo(p.id)),
      row("Poster", R.buildPoster(p)),
      row("Why", x.why),
      row("What I did", x.did),
      row("Methods", x.how),
      row("Decisions", x.decisions),
      row("How I used each tool", x.stack),
      row("What I learned", x.learned),
      row("Mentors", h("p", null, p.people)),
      after),
  };
}

/* ---- shelf books: one index card per group ---- */
function librarySkin() {
  const card = (s) => h("section", { class: "lib__card" },
    h("h3", { class: "lib__name" }, s.group),
    s.note ? h("p", { class: "lib__from" }, s.note) : null,
    s.text ? h("p", { class: "lib__text" }, s.text) : h("ul", { class: "lib__items" }, s.items.map((t) => h("li", null, t))));
  // Two columns of about the same height: the last two lists are the longer pair.
  const lists = C.skills.filter((s) => s.items), words = C.skills.filter((s) => s.text);
  return {
    skin: "library", title: "Skills",
    node: h("div", { class: "lib" },
      h("div", null, [...lists.slice(0, 2), ...words].map(card)),
      h("div", null, lists.slice(2).map(card))),
  };
}

/* ---- certificate: a wooden frame with a cream mat ----
 * The certificate on the desk says "1st Place", so that comes first. */
function frameSkin() {
  const study = C.projects.find((p) => p.kind === "research");
  const [first, ...others] = study.recognition;
  const [place, where] = first.split(/, (.*)/);   // "1st Place" and the fair it was at
  return {
    skin: "frame", title: "Awards and organizations",
    node: h("div", { class: "fr" },
      h("section", { class: "fr__first" },
        h("span", { class: "fr__seal", "aria-hidden": "true" }),
        h("h3", { class: "fr__place" }, place),
        h("p", { class: "fr__where" }, where),
        h("p", { class: "fr__also" }, others.map((t) => h("span", null, t))),
        h("p", null, h("a", { class: "fr__link", href: "#/research" }, "Read about the research"))),
      h("section", null,
        h("h3", { class: "fr__h" }, "Scholarships and honors"),
        R.buildAwards()),
      h("section", null,
        h("h3", { class: "fr__h" }, "Organizations"),
        R.buildOrgs())),
  };
}

/* ---- printed CV: the page itself, with the two buttons always in reach ---- */
function documentSkin() {
  const c = C.contact;
  return {
    skin: "document", title: "CV",
    bar: h("div", { class: "doc__acts" }, h("a", { href: c.cv, class: "ibtn ibtn--primary", download: "" }, "Download PDF"), ext(c.cv, "Open ↗")),
    node: h("img", { class: "doc__page", src: c.cvPreview, alt: "My CV, one page. The PDF has the same text.", width: "910", height: "1288" }),
  };
}

/** "Copy address" button: copies the email and says so (also to screen readers). */
function copyButton(text) {
  const label = "Copy address";
  const b = h("button", { type: "button", class: "ibtn" }, label);
  const live = h("span", { class: "sr-only", "aria-live": "polite" });
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; live.textContent = "Email copied"; }
    catch (_) { b.textContent = "Copy failed, select it above"; }
    setTimeout(() => { b.textContent = label; live.textContent = ""; }, 2200);
  });
  return [b, live];
}

/* Lets a long address wrap after the "@" instead of mid-word. */
const emailParts = (e) => { const i = e.indexOf("@") + 1; return [e.slice(0, i), h("wbr"), e.slice(i)]; };

/* "https://www.linkedin.com/in/x" -> "linkedin.com/in/x", for the card. */
const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/* ---- phone: a card tucked into a kraft envelope ----
 * The card holds the real contact links as plain lines, like a printed card
 * would. Stamp and postmark are decoration only. */
function letterSkin() {
  const c = C.contact, prof = C.profile;
  const month = new Date().toLocaleDateString("en", { month: "short", year: "numeric" });
  const line = (k, v) => h("div", { class: "lt__line" }, h("dt", null, k), h("dd", null, v));
  return {
    skin: "letter", title: "Contact",
    node: h("div", { class: "lt" },
      h("div", { class: "lt__postmark", "aria-hidden": "true" }, h("span", null, "the desk"), h("span", null, month)),
      h("div", { class: "lt__stamp", "aria-hidden": "true" }, h("span", { class: "lt__sun" })),
      h("p", { class: "lt__to" }, "To whoever is reading this,"),
      h("div", { class: "lt__card" },
        h("h3", { class: "lt__name" }, prof.name),
        h("p", { class: "lt__role" }, prof.hero),
        h("dl", { class: "lt__lines" },
          line("Email", h("a", { class: "lt__link", href: "mailto:" + c.email }, h("span", null, emailParts(c.email)))),
          line("LinkedIn", ext(c.linkedin, shortUrl(c.linkedin), "lt__link")),
          line("GitHub", ext(c.github, shortUrl(c.github), "lt__link"))),
        h("p", { class: "ilinks" },
          h("a", { href: "mailto:" + c.email, class: "ibtn ibtn--primary" }, "Write to me"),
          copyButton(c.email),
          h("a", { href: c.cv, class: "ibtn", download: "" }, "Download CV"))),
      h("p", { class: "lt__note" }, "Email is the fastest way to reach me.")),
  };
}

/* ---- name card: a handwritten journal page ---- */
function journalSkin() {
  return {
    skin: "journal", title: "About me",
    node: h("div", { class: "jr" }, C.profile.about.map((para) => h("p", null, para)), h("p", { class: "jr__sig" }, "Sean")),
  };
}

/* ---- guitars: a gig setlist, each "song" one music item ---- */
function musicSkin() {
  const m = C.music;
  return {
    skin: "music", title: "Setlist",
    node: h("div", { class: "mu" },
      h("p", { class: "mu__intro" }, m.intro),
      h("ol", { class: "mu__list" }, m.items.map((it) => h("li", null, h("span", { class: "mu__song" }, it.label), h("span", { class: "mu__note" }, it.text))))),
  };
}

/** Build the popup content for a section key. */
export function build(key, opts) {
  if (key.startsWith("project:")) return notebookSkin(project(key.slice(8)), opts.strip);
  if (key === "projects") return osSkin(opts.select, opts.onSelect, opts.xray);
  return { research: labSkin, skills: librarySkin, awards: frameSkin, cv: documentSkin, contact: letterSkin, music: musicSkin, about: journalSkin }[key]();
}
