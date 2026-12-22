/*
 * render.js
 * ---------
 * Turns window.CONTENT (from content.js) into HTML.
 *
 * Key idea: every piece of text goes in with textContent, never innerHTML.
 * textContent treats the string as plain text, so a stray "<" in content.js
 * can't break the page or inject markup. That's the same reason you'd use
 * parameterized queries instead of string-building SQL.
 *
 * The section builders (buildProject, buildSkills, ...) return DOM nodes
 * instead of writing into the page directly, so the desk's popups can reuse
 * them (inspect.js), including the hands-on demos.
 */

(function () {
  "use strict";

  const C = window.CONTENT;

  /* Small helper to create elements.
   *   h("a", { href: "/x", class: "btn" }, "Click")
   * Children can be strings (turned into text nodes), nodes, arrays, or
   * null/false (skipped). Skipping empties is what lets content.js leave
   * fields out without leaving blank gaps on the page. */
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") el.className = value;
      else el.setAttribute(key, value);
    }
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false || child === "") continue;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
  }

  const has = (list) => Array.isArray(list) && list.length > 0;

  /* Links that leave the site open in a new tab. rel="noopener" stops the
   * new page from getting a handle back to this one (window.opener). */
  function extLink(url, label, cls) {
    return h("a", { href: url, class: cls, target: "_blank", rel: "noopener noreferrer" }, label);
  }

  function mailto() {
    return "mailto:" + C.contact.email;
  }

  /* ---------- hands-on demos ----------
   * Each work has a small interactive demo in js/demos/. A demo is an ES
   * module that exports mount(host, tools). It is only downloaded when its
   * box is about to be seen, and it only uses listeners on its own elements,
   * so throwing the box away is all the cleanup it needs.
   * If the download fails (offline, or opened from file://), the box says so
   * and the write-up around it still tells the whole story. */
  const DEMOS = {
    quakescape: { file: "route", title: "Block the short way", note: "A small rebuild made for this site. The map and penalties are made up; the original 2024 files aren't online." },
    photosynthesis: { file: "booth", title: "Make a strip", note: "The two flowers are the booth's own test guests. Same slot sizes and layer order as the real booth, no camera needed." },
    tracker: { file: "grade", title: "What do I need on the final?", note: "This runs the plugin's actual calculation file on a made-up course." },
    quercetin: { file: "shallot", title: "Guess the best part", note: null },
  };
  const VERSION = "2";   // change on each release so browsers don't mix old and new files

  function buildDemo(id, eager) {
    const d = DEMOS[id];
    if (!d) return null;
    const host = h("div", { class: "demo__host" }, h("p", { class: "demo__say" }, "Loading…"));
    const box = h("section", { class: "demo demo--" + d.file, "aria-label": "Try it: " + d.title },
      h("p", { class: "demo__title" }, h("span", null, "Try it"), d.title), host,
      d.note ? h("p", { class: "demo__fine" }, d.note) : null);
    const load = () => import(`./demos/${d.file}.js?v=${VERSION}`)
      .then((m) => m.mount(host, {
        h,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        // The 3D room listens for these, so what you make shows up on the desk.
        emit: (name, detail) => document.dispatchEvent(new CustomEvent("demo:" + name, { detail })),
      }))
      .catch((err) => {
        console.warn("Demo failed to load", err);
        host.replaceChildren(h("p", { class: "demo__say" }, "This demo couldn't load here. The write-up covers the same idea."));
      });
    if (eager || !("IntersectionObserver" in window)) load();
    else {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "300px" });
      io.observe(box);
    }
    return box;
  }

  /* ---------- section builders ---------- */

  /* A labeled block: small uppercase label, then a list. Skipped if empty. */
  function block(label, items, cls) {
    if (!has(items)) return null;
    return h("div", { class: cls || null },
      h("p", { class: "label" }, label),
      h("ul", { class: "list" }, items.map((i) => h("li", null, i))));
  }

  /* "Role: Lead programmer · Team: 5 · ..." on one line. */
  function buildFacts(facts) {
    if (!has(facts)) return null;
    return h("dl", { class: "card__facts" },
      facts.map((f) => h("div", { class: "card__fact" }, h("dt", null, f.label), h("dd", null, f.value))));
  }

  /* Tools with what each one did. Falls back to plain tags from `tools`. */
  function buildStack(p) {
    if (has(p.stack)) {
      return h("div", { class: "card__stack" },
        h("p", { class: "label" }, "Stack"),
        h("ul", { class: "stack" },
          p.stack.map((s) => h("li", { class: "stack__item" },
            h("strong", { class: "stack__name" }, s.name),
            s.use ? h("span", { class: "stack__use" }, s.use) : null))));
    }
    return has(p.tools) ? h("ul", { class: "tags", "aria-label": "Tools used" }, p.tools.map((t) => h("li", { class: "tag" }, t))) : null;
  }

  /* Everything an interviewer might dig into. It sits in a <details>, so the
   * page stays short for a quick scan. */
  function buildDepth(p) {
    const pairs = (list, a, b) => has(list) ? h("ul", { class: "list" }, list.map((d) => h("li", null, a(d), b(d)))) : null;
    const part = (label, node) => (node ? h("div", null, h("p", { class: "label" }, label), node) : null);
    const kids = [
      p.motivation ? part("Why", h("p", null, p.motivation)) : null,
      has(p.contributions) && p.contributions.length > 3 ? block("More of what I did", p.contributions.slice(3)) : null,
      has(p.results) && has(p.outcomes) ? block("Results in full", p.outcomes) : null,
      block("How it works", p.architecture),
      part("Decisions", pairs(p.decisions, (d) => h("strong", null, d.title + ". "), (d) => d.text)),
      part("Challenges", pairs(p.challenges, (c) => [h("strong", null, "Problem: "), c.problem, " "], (c) => [h("strong", null, "Fix: "), c.approach])),
      p.poster && p.poster.full ? h("figure", { class: "card__poster" },
        h("a", { href: p.poster.full, target: "_blank", rel: "noopener" },
          h("img", { src: p.poster.thumb || p.poster.full, alt: p.poster.alt || "Research poster", loading: "lazy", width: "900", height: "1675" })),
        h("figcaption", null, p.poster.caption || "", p.poster.pdf ? [" ", h("a", { href: p.poster.pdf, download: "" }, "Download PDF")] : null)) : null,
      p.people ? part("Mentors", h("p", null, p.people)) : null,
      p.learned ? part("What I learned", h("p", null, p.learned)) : null,
      buildStack(p),
    ].filter(Boolean);
    return kids.length ? h("details", { class: "card__more" }, h("summary", null, "How it works, decisions, and stack"), kids) : null;
  }

  /* The seven docking scores as bars from zero. */
  function buildDocking(p) {
    const max = Math.max(...p.docking.map((d) => Math.abs(d.value)));
    return h("figure", { class: "dock" },
      h("figcaption", null, h("strong", null, "My docking runs"), " Predicted binding of quercetin to seven lupus-related proteins, in kcal/mol. More negative means stronger. These are predictions from AutoDock Vina, not measurements."),
      h("ul", null, p.docking.map((d) => h("li", { title: d.why || null },
        h("b", null, d.target),
        h("span", { class: "dock__track" }, h("i", { style: `width:${(Math.abs(d.value) / max) * 100}%` })),
        h("span", { class: "dock__v" }, d.value.toFixed(1).replace("-", "−"))))));
  }

  function buildProject(p, headingLevel) {
    const H = "h" + (headingLevel || 3);
    // Short results here; the longer version is in the fold below.
    const short = (has(p.results) ? p.results : p.outcomes || []).filter((x) => !(p.recognition || []).includes(x));
    const demo = buildDemo(p.id);
    return h("article", { class: "card" + (demo ? " card--demo" : ""), id: "project-" + p.id, tabindex: "-1" },
      h("div", { class: "card__text" },
        h("header", { class: "card__head" },
          h(H, { class: "card__title" }, p.title),
          h("p", { class: "card__meta" }, [p.subtitle, p.when].filter(Boolean).join(" · "),
            p.status ? h("span", { class: "tag tag--status" }, p.status) : null)),
        h("p", { class: "card__sum" }, p.summary),
        buildFacts(p.facts),
        has(short) ? block("Results", short, "card__results") : null,
        block("What I did", (p.contributions || p.details || []).slice(0, 3)),
        has(p.recognition) ? block("Recognition", p.recognition) : null,
        has(p.links) ? h("p", { class: "card__links" }, p.links.map((l) => extLink(l.url, l.label + " ↗", "btn btn--small"))) : null),
      demo && has(p.docking) ? h("div", { class: "card__side" }, demo, buildDocking(p)) : demo,
      has(p.limits) ? h("div", { class: "card__limits" }, block("What it does not show", p.limits)) : null,
      buildDepth(p));
  }

  /* Strengths, each with the evidence that backs it. */
  function buildStrengths() {
    const list = C.profile.strengths;
    if (!has(list)) return null;
    return h("ul", { class: "strengths" },
      list.map((s) => h("li", { class: "strengths__item" },
        h("strong", { class: "strengths__title" }, s.title),
        h("span", { class: "strengths__evidence" }, s.evidence))));
  }

  function buildMusic() {
    const m = C.music;
    if (!m) return null;
    return h("div", { class: "music" },
      h("h3", { class: "music__title" }, m.title),
      m.intro ? h("p", null, m.intro) : null,
      has(m.items)
        ? h("dl", { class: "card__facts music__items" },
            m.items.map((i) => h("div", { class: "card__fact" }, h("dt", null, i.label), h("dd", null, i.text))))
        : null);
  }

  function buildAbout() {
    return h("div", { class: "prose" }, C.profile.about.map((para) => h("p", null, para)));
  }

  function buildProjectList(kind) {
    return h("div", { class: "cards" }, C.projects.filter((p) => p.kind === kind).map((p) => buildProject(p)));
  }

  // A skill item is { name, level, note } or a plain string ("applied").
  // Levels are defined in C.skillLevels; an unknown level falls back to "applied".
  function skillItem(i) {
    const it = typeof i === "string" ? { name: i } : i;
    const lv = (C.skillLevels || []).find((l) => l.key === it.level) ||
      (C.skillLevels || []).find((l) => l.key === "applied") || { key: "applied", label: "" };
    return { name: it.name, note: it.note || null, level: lv.key, label: lv.label };
  }
  // Three-dot mark: filled dots = level. Text label for screen readers.
  function skillMark(level, label) {
    const n = { deep: 3, applied: 2, course: 1 }[level] || 2;
    return h("span", { class: "lv lv--" + level, role: "img", "aria-label": label || level },
      [0, 1, 2].map((k) => h("i", { class: k < n ? "on" : null })));
  }

  function buildSkills() {
    const levels = C.skillLevels || [];
    return h("div", null,
      levels.length ? h("ul", { class: "skills__key" }, levels.map((l) =>
        h("li", null, skillMark(l.key, l.label), h("b", null, l.label), " " + l.text))) : null,
      h(
        "dl",
        { class: "skills" },
        C.skills.map((s) =>
          h("div", { class: "skills__row" },
            h("dt", null, s.group, h("span", { class: "skills__from" }, s.from)),
            h("dd", null, h("ul", { class: "tags" }, s.items.map((raw) => {
              const i = skillItem(raw);
              return h("li", { class: "tag tag--" + i.level, title: i.label }, skillMark(i.level, i.label), i.name, i.note ? " (" + i.note + ")" : null);
            }))))
        )
      ));
  }

  function buildExperience() {
    return h(
      "ul",
      { class: "timeline" },
      C.experience.map((e) =>
        h("li", { class: "timeline__item" },
          h("p", { class: "timeline__role" }, h("strong", null, e.role), ", ", e.org),
          e.when ? h("p", { class: "timeline__when" }, e.when) : null,
          has(e.details) ? h("ul", { class: "list" }, e.details.map((d) => h("li", null, d))) : null,
          e.learned ? h("p", { class: "timeline__learned" }, e.learned) : null,
          has(e.skills) ? h("ul", { class: "tags", "aria-label": "Skills used" }, e.skills.map((k) => h("li", { class: "tag" }, k))) : null)
      )
    );
  }

  function buildAwards() {
    return h("ul", { class: "list" }, C.awards.map((a) => h("li", null, a)));
  }

  function buildContact() {
    const c = C.contact;
    return h(
      "div",
      { class: "contact" },
      h("p", null, "The fastest way to reach me is email. I'm open to internships."),
      h(
        "p",
        { class: "contact__links" },
        h("a", { href: mailto(), class: "btn btn--primary" }, "Email me"),
        c.cv ? h("a", { href: c.cv, class: "btn", download: "" }, "Download CV") : null,
        c.linkedin ? extLink(c.linkedin, "LinkedIn ↗", "btn") : null,
        c.github ? extLink(c.github, "GitHub ↗", "btn") : null
      ),
      h("p", { class: "contact__email" }, c.email)
    );
  }

  /* ---------- page assembly ---------- */

  function section(id, title, ...body) {
    return h("section", { id, class: "section", "aria-labelledby": id + "-title" },
      h("h2", { id: id + "-title", class: "section__title" }, title), body);
  }

  function renderSimpleView() {
    const root = document.getElementById("simple");
    const p = C.profile;
    const nav = [["research", "Research"], ["projects", "Projects"], ["skills", "Skills"], ["awards", "Awards"], ["experience", "Orgs"], ["about", "About"], ["contact", "Contact"]];

    root.append(
      h("header", { class: "hero" },
        h("div", { class: "hero__text" },
          h("h1", { class: "hero__name" }, p.name),
          h("p", { class: "hero__headline" }, p.headline),
          h("p", { class: "hero__intro" }, p.intro),
          h("p", { class: "hero__cta" },
            h("a", { href: mailto(), class: "btn btn--primary" }, "Email me"),
            C.contact.cv ? h("a", { href: C.contact.cv, class: "btn", download: "" }, "Download CV") : null,
            C.contact.github ? extLink(C.contact.github, "GitHub ↗", "btn btn--ghost") : null,
            C.contact.linkedin ? extLink(C.contact.linkedin, "LinkedIn ↗", "btn btn--ghost") : null)),
        h("button", { type: "button", class: "hero__room", "data-open-desk": "" },
          h("img", { src: "assets/img/room.webp", alt: "", loading: "lazy", width: "1200", height: "750" }),
          h("span", null, "Step into the room"))),
      has(p.proof) ? h("ul", { class: "proof" }, p.proof.map((x) => h("li", null, h("a", { href: "#project-" + x.project }, h("strong", null, x.big), h("span", null, x.text))))) : null,
      h("nav", { class: "jump", "aria-label": "Sections" }, nav.map(([id, label]) => h("a", { href: "#" + id }, label))),
      section("research", "Research", buildProjectList("research")),
      section("projects", "Projects",
        C.projectsNote ? h("p", { class: "section__note" }, C.projectsNote) : null,
        buildProjectList("software")),
      section("skills", "Skills", buildSkills()),
      section("awards", "Awards and scholarships", buildAwards()),
      section("experience", "Organizations", buildExperience()),
      section("about", "About", buildAbout(), buildMusic()),
      section("contact", "Contact", buildContact())
    );
  }

  /* The top bar is static HTML; here we only fill in links from content.js
   * so the email and CV live in one place. */
  function wireTopBar() {
    document.querySelectorAll("[data-email]").forEach((a) => (a.href = mailto()));
    document.querySelectorAll("[data-cv]").forEach((a) => {
      if (C.contact.cv) a.href = C.contact.cv;
      else a.hidden = true; // no CV yet, so don't show a dead button
    });
    document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = C.profile.shortName));
    document.getElementById("year").textContent = new Date().getFullYear();
  }

  // Shared with the desk popups (js/desk3d/inspect.js).
  window.Render = { h, buildDemo, buildProject, buildStrengths, buildMusic, buildAbout, buildProjectList, buildSkills, skillItem, skillMark, buildExperience, buildAwards, buildContact };

  /* The strip under the 3D room: who this is and three things worth opening.
   * The name and pitch are static HTML; the proof links come from content.js. */
  function renderIntro() {
    const slot = document.getElementById("intro-proof");
    if (slot && has(C.profile.proof)) slot.append(...C.profile.proof.map((x) =>
      h("li", null, h("a", { href: "#/" + x.route }, h("strong", null, x.big), h("span", null, x.text)))));
  }

  wireTopBar();
  renderIntro();
  renderSimpleView();
})();
