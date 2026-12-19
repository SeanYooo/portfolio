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
 * instead of writing into the page directly. That way the desk view in
 * Phase 3.2 can reuse the exact same builders to fill its popup panels.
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

  /* Decisions and challenges are the deep part. They sit in a <details> so the
   * card stays short for a quick scan, and open for anyone who wants more. */
  function buildNotes(p) {
    const decisions = has(p.decisions) ? p.decisions : [];
    const challenges = has(p.challenges) ? p.challenges : [];
    if (!decisions.length && !challenges.length) return null;
    return h("details", { class: "card__more" },
      h("summary", null, "Decisions and challenges"),
      decisions.length
        ? h("div", null,
            h("p", { class: "label" }, "Decisions"),
            h("ul", { class: "list" }, decisions.map((d) => h("li", null, h("strong", null, d.title + ". "), d.text))))
        : null,
      challenges.length
        ? h("div", null,
            h("p", { class: "label" }, "Challenges"),
            h("ul", { class: "list" }, challenges.map((c) =>
              h("li", null, h("strong", null, "Problem: "), c.problem, " ", h("strong", null, "Fix: "), c.approach))))
        : null);
  }

  function buildProject(p, headingLevel) {
    const H = "h" + (headingLevel || 3);
    const outcomes = has(p.outcomes) ? p.outcomes : p.results;
    // The old `details` list overlaps with contributions/architecture, so it
    // only shows for projects that don't have the new fields yet.
    const showDetails = !has(p.contributions) && !has(p.architecture);
    return h(
      "article",
      { class: "card", id: "project-" + p.id },
      h(
        "header",
        { class: "card__head" },
        h(H, { class: "card__title" }, p.title),
        h(
          "p",
          { class: "card__meta" },
          [p.subtitle, p.when].filter(Boolean).join(" · "),
          p.status ? h("span", { class: "tag tag--status" }, p.status) : null
        )
      ),
      buildFacts(p.facts),
      h("p", null, p.summary),
      p.question ? h("p", { class: "card__overview" }, h("strong", null, "Research question: "), p.question) : null,
      p.overview ? h("p", { class: "card__overview" }, p.overview) : null,
      // With a facts line and a "What I did" list, the role sentence repeats them.
      p.role && !(has(p.contributions) && has(p.facts))
        ? h("p", { class: "card__role" }, h("strong", null, "My role: "), p.role) : null,
      showDetails && has(p.details) ? h("ul", { class: "list" }, p.details.map((d) => h("li", null, d))) : null,
      block("What I did", p.contributions),
      block("How it works", p.architecture),
      buildNotes(p),
      has(outcomes) ? block("Results", outcomes, "card__results") : null,
      has(p.recognition) ? block("Recognition", p.recognition) : null,
      p.poster && p.poster.full ? h("figure", { class: "card__poster" },
        h("a", { href: p.poster.full, target: "_blank", rel: "noopener" },
          h("img", { src: p.poster.thumb || p.poster.full, alt: p.poster.alt || "Research poster", loading: "lazy", width: "900", height: "1675" })),
        h("figcaption", null, p.poster.caption || "", p.poster.pdf ? [" ", h("a", { href: p.poster.pdf, download: "" }, "Download PDF")] : null)) : null,
      has(p.limits) ? block("What it does not show", p.limits) : null,
      p.people ? h("p", { class: "card__learned" }, p.people) : null,
      p.learned ? h("p", { class: "card__learned" }, h("strong", null, "What I learned: "), p.learned) : null,
      buildStack(p),
      has(p.links) ? h("p", { class: "card__links" }, p.links.map((l) => extLink(l.url, l.label + " ↗", "btn btn--small"))) : null
    );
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

    root.append(
      h("header", { class: "hero" },
        h("p", { class: "hero__kicker" }, "Hi, I'm"),
        h("h1", { class: "hero__name" }, p.name),
        h("p", { class: "hero__headline" }, p.headline),
        h("p", { class: "hero__intro" }, p.intro),
        h("p", { class: "hero__cta" },
          h("a", { href: mailto(), class: "btn btn--primary" }, "Email me"),
          C.contact.cv ? h("a", { href: C.contact.cv, class: "btn", download: "" }, "Download CV") : null,
          h("a", { href: "#projects", class: "btn btn--ghost" }, "See my projects ↓"))),
      section("about", "About", buildAbout(),
        has(p.strengths) ? h("h3", { class: "strengths__heading" }, "What I bring") : null,
        buildStrengths(),
        buildMusic()),
      section("projects", "Projects",
        C.projectsNote ? h("p", { class: "section__note" }, C.projectsNote) : null,
        buildProjectList("software")),
      section("research", "Research", buildProjectList("research")),
      section("skills", "Skills", buildSkills()),
      section("experience", "Organizations", buildExperience()),
      section("awards", "Awards and scholarships", buildAwards()),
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

  // Expose builders for desk.js (Phase 3.2).
  window.Render = { h, buildProject, buildStrengths, buildMusic, buildAbout, buildProjectList, buildSkills, skillItem, skillMark, buildExperience, buildAwards, buildContact };

  wireTopBar();
  renderSimpleView();
})();
