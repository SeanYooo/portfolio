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
 * The builders return DOM nodes instead of writing into the page directly.
 * The ones that look the same in both views (the short version, the write-up,
 * the docking chart, the poster, the awards, the demos) are shared with the
 * desk's popups through window.Render at the bottom.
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
   * module that exports mount(host, tools). It is only downloaded when someone
   * opens it, and it only uses listeners on its own elements, so throwing the
   * box away is all the cleanup it needs. (index.html adds the version number
   * to every module's address.)
   * If the download fails (offline, or opened from file://), the box says so
   * and the write-up around it still tells the whole story. */
  const DEMOS = {
    quakescape: { file: "route", title: "Block the short way", note: "Made for this site. The map and penalties are made up." },
    photosynthesis: { file: "booth", title: "Make a strip", note: "The two flowers are the booth's own test guests. Same slot sizes and layer order as the real booth, no camera needed." },
    tracker: { file: "grade", title: "What do I need on the final?", note: "This runs v0.2.0's actual calculation file on a made-up course." },
    quercetin: { file: "shallot", title: "Guess the best part", note: null },
    erdos1045: { file: "polygon", title: "Beat the regular polygon", note: "Drawn here from the points themselves, for a few sizes. The Lean proof is what covers every even n from 4 up." },
  };

  function buildDemo(id, extra) {
    const d = DEMOS[id];
    if (!d) return null;
    const host = h("div", { class: "demo__host" }, h("p", { class: "demo__say" }, "Loading…"));
    const box = h("section", { class: "demo demo--" + d.file, "aria-label": "Try it: " + d.title },
      h("p", { class: "demo__title" }, h("span", null, "Try it"), d.title), host,
      d.note ? h("p", { class: "demo__fine" }, d.note) : null);
    import(`./demos/${d.file}.js`)
      .then((m) => {
        // A demo lands later than the rest of the page and is taller than the
        // space held for it, so anything under it moves. boot.js listens, and
        // lines a #/ link up again if the visitor hasn't started scrolling.
        queueMicrotask(() => document.dispatchEvent(new CustomEvent("demo:mounted")));
        return m.mount(host, {
          h, ...extra,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          // The 3D room listens for these, so what you make shows up on the desk.
          emit: (name, detail) => document.dispatchEvent(new CustomEvent("demo:" + name, { detail })),
        });
      })
      .catch((err) => {
        console.warn("Demo failed to load", err);
        host.replaceChildren(h("p", { class: "demo__say" }, "This demo couldn't load here. The write-up covers the same idea."));
      });
    return box;
  }

  /* ---------- section builders ---------- */

  /* "My part / Outcome / Built with": the short version of any project. */
  function buildFacts(p) {
    const row = (label, text, cls) => text ? h("div", { class: cls }, h("dt", null, label), h("dd", null, text)) : null;
    return h("dl", { class: "facts" }, row("My part", p.part), row("Outcome", p.outcome, "facts__outcome"), row(p.kind === "research" ? "Tools" : "Built with", p.built), row("Note", p.note));
  }

  const ul = (list) => has(list) ? h("ul", { class: "list" }, list.map((t) => h("li", null, t))) : null;

  /* The short version, the same in both views: what it is, my part, what came
   * of it, what it's built with, and where to see it. */
  function buildShort(p) {
    return h("div", { class: "short" },
      h("p", { class: "short__pitch" }, p.pitch),
      buildFacts(p),
      has(p.links) ? h("p", { class: "ilinks" }, p.links.map((l) => extLink(l.url, l.label + " ↗", "ibtn"))) : null);
  }

  /* What kind of project and when, in one quiet line (the desk's popups). */
  function buildWhen(p) {
    return h("p", { class: "when" }, [p.subtitle, p.when].filter(Boolean).join(" · "));
  }

  /* Everything an interviewer might dig into, as { heading: node }. A field
   * that isn't in content.js gives null, and buildDepth() leaves it out. */
  function parts(p) {
    return {
      why: p.motivation ? h("p", null, p.motivation) : null,
      did: ul(p.contributions),
      how: ul(p.architecture),
      decisions: has(p.decisions) ? h("dl", { class: "pairs" }, p.decisions.map((d) => h("div", null, h("dt", null, d.title), h("dd", null, d.text)))) : null,
      challenges: has(p.challenges) ? h("dl", { class: "pairs" }, p.challenges.map((c) => h("div", null, h("dt", null, c.problem), h("dd", null, c.approach)))) : null,
      learned: p.learned ? h("p", null, p.learned) : null,
      stack: has(p.stack) ? h("dl", { class: "pairs pairs--side" }, p.stack.map((s) => h("div", null, h("dt", null, s.name), h("dd", null, s.use)))) : null,
    };
  }

  const titled = (H, label, node) => h("section", null, h(H, { class: "depth__h" }, label), node);

  /* "How I built it": the parts above in reading order, each with a heading. */
  function buildDepth(p, H = "h3") {
    const x = parts(p);
    const rows = [["Why", x.why], ["What I did", x.did], ["How it works", x.how], ["Decisions", x.decisions], ["Challenges", x.challenges], ["What I learned", x.learned], ["Stack", x.stack]];
    return h("div", { class: "depth" }, rows.filter((r) => r[1]).map(([label, node]) => titled(H, label, node)));
  }

  function buildPoster(p) {
    const x = p.poster;
    if (!x) return null;
    return h("figure", { class: "poster" },
      h("a", { href: x.full, target: "_blank", rel: "noopener" }, h("img", { src: x.thumb, alt: x.alt, loading: "lazy", width: "900", height: "1675" })),
      h("figcaption", null, h("p", null, x.caption),
        h("p", { class: "poster__links" }, extLink(x.full, "Open full size ↗"), h("a", { href: x.pdf, download: "" }, "Download PDF"))));
  }

  /* The seven docking scores as bars from zero. */
  function buildDocking(p) {
    if (!has(p.docking)) return null;
    const max = Math.max(...p.docking.map((d) => Math.abs(d.value)));
    return h("figure", { class: "dock" },
      h("figcaption", null, h("strong", null, "Figure 1. Predicted binding of quercetin to seven lupus-related proteins"), "AutoDock Vina, best pose, in kcal/mol. More negative means stronger. These are predictions, not measurements."),
      h("ul", null, p.docking.map((d) => h("li", null,
        h("b", null, d.target),
        h("span", { class: "dock__track", "aria-hidden": "true" }, h("i", { style: `width:${(Math.abs(d.value) / max) * 100}%` })),
        h("span", { class: "dock__v" }, d.value.toFixed(1).replace("-", "−")),
        h("span", { class: "dock__why" }, d.why)))));
  }

  /* Awards and organizations: a name, then what it is. */
  function buildAwards() {
    return h("ul", { class: "entries" }, C.awards.map((a) => h("li", null, h("strong", null, a.name), a.text ? h("span", null, a.text) : null)));
  }
  function buildOrgs() {
    return h("ul", { class: "entries" }, C.experience.map((e) => h("li", null,
      h("strong", null, e.role), h("em", null, [e.org, e.when].filter(Boolean).join(" · ")), h("span", null, e.line))));
  }

  /* ---------- quick read only ---------- */

  /* A row that opens. What's inside is only built (and a demo's code only
   * downloaded) the first time it's opened. */
  function buildRow(label, make) {
    const row = h("details", { class: "more" }, h("summary", null, label));
    row.addEventListener("toggle", () => row.append(...[make()].flat().filter(Boolean)), { once: true });
    return row;
  }

  /* Something that loads when it's about to scroll into view. */
  function whenNear(el, load) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "400px" });
    io.observe(el);
    return el;
  }

  /* One screenshot of the thing running, with its caption. */
  function buildShot(p) {
    const { caption, ...img } = p.shot;
    return h("figure", { class: "shot" }, h("img", { ...img, loading: "lazy" }), caption ? h("figcaption", null, caption) : null);
  }

  /* What stands beside each project: the thing itself, not a picture of text. */
  function buildMedia(p) {
    if (p.images) return h("div", { class: "work__strips" }, p.images.map((x) => h("img", { ...x, loading: "lazy" })));
    if (p.id === "tracker" || p.id === "erdos1045") {
      const box = h("div", { class: "work__demo" });
      return whenNear(box, () => box.append(...[buildDemo(p.id), p.shot && buildShot(p)].filter(Boolean)));
    }
    if (p.id === "site") return h("button", { type: "button", class: "work__room", "data-open-desk": "" },
      h("img", { src: "assets/img/room.webp", alt: "", loading: "lazy", width: "1200", height: "750" }), h("span", null, "Step into the room"));
    return null;
  }

  /* One project: the short version, the thing itself, and two rows that open. */
  function buildProject(p) {
    const inline = p.id === "tracker" || p.id === "erdos1045";   // its demo is already on the page
    return h("article", { class: "work work--" + p.id + (p.small ? " work--small" : ""), id: "project-" + p.id, tabindex: "-1" },
      h("div", { class: "work__text" },
        h("h3", { class: "work__title" }, p.title), buildWhen(p), buildShort(p),
        h("div", { class: "work__more" },
          DEMOS[p.id] && !inline ? buildRow("Try it: " + DEMOS[p.id].title, () => buildDemo(p.id)) : null,
          buildRow("How I built it", () => buildDepth(p, "h4")))),
      buildMedia(p));
  }

  /* The opening: a shallot to peel, who I am, and three facts. */
  function buildHero() {
    const { before, after } = C.peel, assay = C.projects.find((x) => x.assay).assay;
    const canvas = h("canvas", { class: "peel__canvas", "aria-hidden": "true" });
    const start = h("button", { type: "button", class: "btn btn--sun" }, "Peel it");
    const again = h("button", { type: "button", class: "peel__again" }, "Put the skin back");
    const first = h("div", { class: "peel__state" }, h("p", { class: "peel__title" }, before.title), h("p", null, before.text), start);
    const second = h("div", { class: "peel__state", inert: "" }, h("p", { class: "peel__title" }, after.title), h("p", null, after.text),
      h("ul", { class: "peel__bars", "aria-label": "Protein denaturation prevented by fresh extract of each part" }, assay.parts.map((x) =>
        h("li", null, h("span", null, x.name), h("i", { style: `--w:${x.fresh / 100}`, "aria-hidden": "true" }), h("span", null, x.fresh.toFixed(2) + "%")))), again);
    const live = h("p", { class: "sr-only", "aria-live": "polite" });
    const box = h("section", { class: "peel", "aria-label": "Introduction" },
      h("div", { class: "peel__copy" }, h("h1", { class: "peel__who" }, h("span", { class: "sr-only" }, C.profile.shortName + ". "), C.profile.hero),
        h("div", { class: "peel__states" }, first, second), live),
      canvas,
      h("ul", { class: "proof" }, proofLinks((x) => "#project-" + x.project)));
    function show(done) {
      const hadFocus = box.contains(document.activeElement) && document.activeElement !== canvas;
      box.classList.toggle("is-peeled", done);
      first.toggleAttribute("inert", done); second.toggleAttribute("inert", !done);
      live.textContent = done ? after.title + " " + after.text : "";
      if (hadFocus) (done ? again : start).focus({ preventScroll: true });
    }
    const bulb = window.Peel.shallot(canvas, { onPeeled: () => show(true), onWhole: () => show(false) });
    start.addEventListener("click", () => bulb.peel());
    again.addEventListener("click", () => bulb.reset());
    return box;
  }

  /* The study. Each protein is a button with its score, under a well as deep
   * as that score. */
  function buildResearch(p) {
    const fmt = (d) => d.value.toFixed(1).replace("-", "−");
    const canvas = h("canvas", { class: "wells__canvas", "aria-hidden": "true" });
    const say = h("p", { class: "wells__say" });
    const buttons = p.docking.map((d) => h("button", { type: "button", "aria-pressed": "false" }, h("b", null, d.target), h("span", null, fmt(d))));
    const wells = window.Peel.wells(canvas, p.docking, {
      onDrop(k) {
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
        const d = p.docking[k];
        say.textContent = `${d.target}, ${fmt(d)} kcal/mol predicted. ${d.why}.` + (k === 0 ? " The strongest prediction of the seven." : "");
      },
    });
    // Read out only what the visitor picks, not the opening run-through.
    buttons.forEach((b, i) => b.addEventListener("click", () => { say.setAttribute("aria-live", "polite"); wells.drop(i); }));
    return h("section", { id: "research", class: "section research", "aria-labelledby": "research-title", tabindex: "-1" },
      h("h2", { id: "research-title", class: "section__title" }, "I dropped quercetin into seven proteins."),
      h("p", { class: "research__lead" }, "Quercetin is a compound found in shallot skin, and these seven proteins are linked to lupus. I did this part on a computer: AutoDock Vina predicts how strongly a molecule could bind. The deeper the well, the stronger the prediction."),
      h("figure", { class: "wells" }, canvas, h("div", { class: "wells__pick" }, buttons), say,
        h("figcaption", null, "Best pose for each protein, in kcal/mol, drawn from zero. These are predictions, not measurements. The molecule is a flat drawing, not its docked pose.")),
      h("article", { class: "study", id: "project-" + p.id, tabindex: "-1" },
        h("div", null, h("h3", { class: "work__title" }, p.title), buildWhen(p), buildShort(p)),
        h("div", { class: "study__limits" }, titled("h3", "What it does not show", ul(p.limits))),
        h("div", { class: "work__more" },
          buildRow("All eight assay readings", () => buildDemo(p.id, { known: true })),
          buildRow("Methods, results, and poster", () => [titled("h4", "Results in full", ul(p.outcomes)), buildDepth(p, "h4"), buildPoster(p), p.people ? h("p", null, p.people) : null]))),
      // Once, under the first study, however many studies there are.
      C.projects.indexOf(p) === C.projects.findIndex((x) => x.kind === "research")
        ? C.projects.filter((x) => x.kind === "research-code").map(buildRerun) : null);
  }

  /* The follow-up to the study: what came back and what didn't, with the
   * write-up's first page beside it. Same parts as a project, its own look. */
  function buildRerun(p) {
    return h("article", { class: "rerun", id: "project-" + p.id, tabindex: "-1" },
      h("div", { class: "rerun__text" },
        h("p", { class: "rerun__flag" }, "The follow-up, a year later"),
        h("h3", { class: "work__title" }, p.title), buildWhen(p), buildShort(p),
        h("div", { class: "work__more" },
          buildRow("What came back, and what didn't", () => [titled("h4", "Findings", ul(p.outcomes)), titled("h4", "What it does not show", ul(p.limits))]),
          buildRow("How I built it", () => buildDepth(p, "h4")))),
      p.shot ? buildShot(p) : null);
  }

  function buildAbout() {
    return h("div", { class: "prose" }, C.profile.about.map((para) => h("p", null, para)));
  }

  function buildSkills() {
    return h("dl", { class: "skills" }, C.skills.filter((s) => s.items).map((s) =>
      h("div", { class: "skills__row" },
        h("dt", null, s.group, s.note ? h("span", { class: "skills__from" }, s.note) : null),
        h("dd", null, s.items.join(" · ")))));
  }

  function buildContact() {
    const c = C.contact;
    return h(
      "div",
      { class: "contact" },
      h("p", null, "I'm looking for an internship or a lab to learn in. Email is the fastest way to reach me."),
      h(
        "p",
        { class: "contact__links" },
        h("a", { href: mailto(), class: "btn btn--primary" }, "Email me"),
        c.cv ? h("a", { href: c.cv, class: "btn", download: "" }, "Download CV") : null,
        c.linkedin ? extLink(c.linkedin, "LinkedIn ↗", "btn") : null,
        c.github ? extLink(c.github, "GitHub ↗", "btn") : null
      ),
      h("p", { class: "contact__email" }, h("a", { href: mailto() }, c.email))
    );
  }

  /* ---------- page assembly ---------- */

  function section(id, title, cls, ...body) {
    return h("section", { id, class: "section " + cls, "aria-labelledby": id + "-title", tabindex: "-1" },
      h("h2", { id: id + "-title", class: "section__title" }, title), body);
  }

  /* The three things worth opening first, in both views. */
  function proofLinks(href) {
    return C.profile.proof.map((x) => h("li", null, h("a", { href: href(x) }, h("strong", null, x.big),
      h("span", { class: "proof__long" }, x.text), h("span", { class: "proof__short" }, x.short))));
  }
  const smallLine = () => C.profile.heroSmall.map((t) => h("span", null, t));

  function renderSimpleView() {
    const fair = C.projects.flatMap((x) => x.recognition || []);
    document.getElementById("simple").append(
      buildHero(),
      ...C.projects.filter((p) => p.kind === "research").map(buildResearch),
      section("projects", "Projects", "", C.projectsNote ? h("p", { class: "section__note" }, C.projectsNote) : null, C.projects.filter((p) => p.kind === "software").map(buildProject)),
      section("skills", "Skills", "section--side", buildSkills()),
      section("awards", "Awards and scholarships", "section--side", h("div", null,
        h("ul", { class: "entries" }, fair.map((t) => h("li", null, h("strong", null, t)))), buildAwards())),
      section("experience", "Organizations", "section--side", buildOrgs()),
      section("about", "About", "section--side", buildAbout()),
      section("contact", "Contact", "section--side section--dark", buildContact())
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

  /* The strip under the 3D room: who this is and three things worth opening.
   * index.html has the first line too, for the first paint and for search
   * engines; setting it again here keeps the two from drifting apart. */
  function renderIntro() {
    const p = C.profile;
    document.getElementById("intro-hero").textContent = p.hero;
    document.getElementById("intro-small").append(...smallLine());
    document.getElementById("intro-proof").append(...proofLinks((x) => "#/" + x.route));
  }

  // Shared with the desk popups (js/desk3d/inspect.js).
  window.Render = { h, extLink, buildDemo, buildShort, buildFacts, buildWhen, buildDepth, buildDocking, buildPoster, buildShot, buildAwards, buildOrgs, parts, ul };

  wireTopBar();
  renderIntro();
  renderSimpleView();
})();
