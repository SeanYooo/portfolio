/*
 * content.js
 * ----------
 * ALL of the site's text and links live here. To add a project, copy one
 * object in `projects`, change the fields, and save. You never need to touch
 * index.html or the CSS for that.
 *
 * Why a .js file and not .json? Browsers block fetch() on files opened
 * straight from disk (file://). A script tag that sets one global object
 * works both locally and on GitHub Pages, with no build step.
 *
 * Rules for this file:
 *  - Leave a field out (or set it to null) if you don't have it yet.
 *    render.js skips anything empty, so nothing half-done shows up.
 *  - Never put your address, phone number, student ID, course grades, or finances here.
 */

window.CONTENT = {
  profile: {
    name: "Sean Michael S. Caguiwa",
    shortName: "Sean Caguiwa",
    // The first lines a visitor reads, in the room and in the quick read.
    hero: "I'm a first-year CS student at Ateneo working toward bioinformatics. I build things, then check whether they hold up.",
    heroSmall: ["Looking for an internship or a lab to learn in", "DOST-SEI Scholar", "Valedictorian, Rank 1 of 981"],
    about: [
      "I'm from Cavite. I picked CS because my interests in biology, chemistry, and math seemed to meet there.",
      "In senior high I wanted to work in a lab. Then I ran the docking for our lupus study and saw that chemistry and biology could be modeled on a computer. That's the work I want to keep doing.",
      "I was a campus journalist too. One story I remember put me face to face with people living in informal settlements in my area, and I saw up close how they live. It's why I think education, opportunity, and influence should be used for good.",
      "Outside class I play guitar and bass, in a band at church and on my own: rock, post-hardcore, emo, and OPM.",
    ],
    // The About page (js/profile.js). Only things that are true and that I'd
    // say out loud: no ID numbers, birthdays or addresses.
    sheet: {
      line: "BS Computer Science, Ateneo de Manila University, 2026 to 2030",
      photo: { src: "assets/img/sean.webp", file: "sean.bmp", alt: "Sean smiling, in glasses, a white T-shirt and a green and gold sash.", width: 720, height: 900 },
      facts: [
        ["from", "Cavite"],
        ["scholar", "DOST-SEI"],
        ["high school", "Valedictorian, 1st of 981"],
        ["plays", "guitar and bass"],
        ["used to be", "a campus journalist"],
        ["rabbit hole", "Loki, mostly his own show"],
        ["remembers", "Daddy Al's, in Cavite"],
        ["looking for", "an internship or a lab"],
      ],
      chart: {
        title: "Seven docking scores",
        text: "Not ratings of me. These are the seven proteins from my shallot study, in kcal/mol, and further out is a stronger prediction. *What we reported as NRF2 is a second piece of KEAP1.",
        link: "Why six didn't come back",
      },
      // The years each thing touched. A year is as exact as this gets.
      yearsTitle: "What I was doing, by year",
      years: [
        { name: "Robotics club", in: [2023, 2024, 2025] },
        { name: "Photobooth", in: [2025, 2026] },
        { name: "Shallot study", in: [2025] },
        { name: "Research club", in: [2025, 2026] },
        { name: "Church band guitar", in: [2025, 2026] },
        { name: "CS at Ateneo", in: [2026] },
        { name: "The rerun", in: [2026] },
      ],
      exhibits: [
        { draw: "shallot", file: "shallot.bmp", text: "A shallot, cut across. My team tested whether the skin was worth keeping.", href: "research/#quercetin", link: "The study" },
        { draw: "neck", file: "neck.bmp", text: "Rock, post-hardcore, emo, and OPM.", href: "./#win-strings-exe", link: "Pluck the strings" },
        { draw: "paper", file: "page_one.bmp", text: "Newspapers print corrections, so I do too.", href: "corrections/", link: "Things I had wrong" },
      ],
    },
    // Three things worth opening first. `route` opens the popup on the desk,
    // `project` is the write-up it leads to, `short` is the
    // one-line version for phones.
    proof: [
      { big: "1 of 7", text: "docking scores came back when I reran my own study, because the box coordinates were never recorded", short: "came back in my rerun, and I found why", route: "project/rerun", project: "rerun" },
      { big: "2 years", text: "of school events with a photobooth my team built", short: "of events with our photobooth", route: "project/photosynthesis", project: "photosynthesis" },
      { big: "975 checks", text: "on Launo, my open-source grade tracker, which stops rather than guess at a grade", short: "on Launo, my grade tracker", route: "project/tracker", project: "tracker" },
    ],
  },

  contact: {
    email: "sean.michael.caguiwa@student.ateneo.edu",
    linkedin: "https://www.linkedin.com/in/sean-caguiwa",
    github: "https://github.com/SeanYooo",
    cv: "assets/Caguiwa_CV.pdf",
    cvPreview: "assets/img/cv-preview.webp", // image of page 1, shown before download
    // The things a recruiter needs before they can act on the rest of the page.
    availability: [
      "Fully online or hybrid suits me best.",
      "I'm in Quezon City during term and in Cavite outside it, so either works.",
      "Saturdays and Sundays are free, and weekdays can work if we arrange them.",
      "Bioinformatics and research roles interest me most, and I'm open to anything that fits.",
    ],
  },

  // The pages in the header, in order. `desc` is for search engines and link
  // previews, `next` is the line at the end of the page.
  pages: {
    about: { title: "About", desc: "Sean Caguiwa is a first-year CS student at Ateneo from Cavite: a DOST-SEI Scholar, a guitarist, and a former campus journalist.", next: { href: "research/", label: "Next: Research" } },
    research: { title: "Research", line: "Seven docking scores, a year later.", desc: "A 2025 docking and lab study of shallot skin for lupus, and what came back when I reran it from public files a year later.", next: { href: "projects/", label: "Next: Projects" } },
    projects: { title: "Projects", desc: "A school photobooth, Launo (a grade tracker for Obsidian), a Lean proof, a 3D desk, and a safer-route demo, with which part of each was mine.", next: { href: "writing/", label: "Next: Writing" } },
    skills: { title: "Skills", desc: "What I've used, where I used it, and the awards, clubs, and talks that came with it.", next: { href: "contact/", label: "Next: Contact" } },
    contact: { title: "Contact", line: "I'm looking for an internship or a lab to learn in. If you want to know how I checked something, ask. Email is the fastest way to reach me.", desc: "How to reach Sean Caguiwa about an internship, a lab, or something I got wrong.", next: { href: "about/", label: "About me" } },
  },

  // launo/: a short address to say out loud. The calculator, then how to get the plugin.
  launo: {
    title: "What do I need on the final?",
    desc: "Move your scores, pick a grade, and see what you need on the final. Free, from Launo, a grade tracker for Obsidian.",
    intro: "A quick version of Launo, the grade tracker I made after finding out my grades when they were already final. Nothing to install, and nothing you enter leaves this page.",
    more: {
      title: "Want it for your real courses?",
      text: "Launo keeps your grades, deadlines and allowance inside Obsidian, a free notes app. It works with GWA, QPI, GPA and percentages. Set it up on a laptop first.",
    },
    links: [
      { label: "Add to Obsidian", url: "https://community.obsidian.md/plugins/student-tracker" },
      { label: "New to Obsidian? Start here", url: "https://github.com/SeanYooo/student-tracker#im-new-to-obsidian" },
    ],
  },

  // The opening of the front page. `before` shows until the shallot is peeled,
  // `after` once it is. The numbers come from `assay` in the shallot study.
  peel: {
    before: { title: "This is the part people throw away.", text: "Shallot skin. In senior high, my team tested whether it was worth keeping. A year later, I tested whether our study could be repeated." },
    after: { title: "The skin scored highest.", text: "In one lab assay, fresh skin extract prevented 92.78% of protein denaturation. Diclofenac sodium, the drug we compared against, prevented 89.00%. That makes it worth studying further. It doesn't make it a treatment." },
  },

  // How I use AI, said once: at the top of Projects on the front page, and in
  // the laptop's and the notebooks' popups in the room.
  projectsNote: "AI coding tools write most of my code. I decide what to make, set the rules, test it, and fix what breaks. Each project says which part was mine.",

  // kind: "software" shows under Projects, "research" under Research,
  // "research-code" under Research too, as the follow-up beside the study.
  // Every project starts with the short version, the same in both views:
  //   pitch    what it is, in a sentence or two
  //   part     what I did
  //   outcome  what came of it (leave out if there is nothing to claim)
  //   built    the main tools
  //   note     something a reader should know, set apart from the outcome
  //   short    one fact for the label on the desk
  //   file     its window's name, if the title is too long for one
  //   row      its line in the work window: what it is, my role, where it stands
  //   hard     one problem worth asking me about, and what was done about it
  //   flow     the main steps in order, drawn at the top of "How I built it"
  //   why      a line or two from `motivation`, for the notebook's left page
  // The fields after `links` fill "How I built it".
  projects: [
    {
      id: "photosynthesis",
      row: { what: "A photobooth that runs in a browser", role: "Led a team of 5", status: "Live" },
      kind: "software",
      title: "PHOTOSYNTHESIS",
      subtitle: "Browser photobooth for school events",
      when: "2025, rebuilt 2026",
      short: "Two years of school events",
      pitch: "A photobooth that only needs a laptop and a webcam. Take six shots, keep four, pick a frame, then print the strip or get a moving version by QR code.",
      part: "I led development on a team of 5: I set the features and tested it by hand on laptops and phones. Groupmates designed the frames and added printing, upload consent, and the idle reset.",
      outcome: "Used at school events for two years and adopted by P-VALUE Club. It also turned ₱500 of materials into ₱2,500 in profit.",
      built: "JavaScript, Canvas, getUserMedia, MediaRecorder",
      hard: { problem: "A strip or video could still be rendering when the next guest pressed start.", approach: "Each session gets a token. A new session changes it, and old work checks the token and stops." },
      flow: ["Webcam", "Burst of 6 shots", "Guest keeps 4", "1600×4800 canvas", "Print or download", "Moving strip by QR"],
      links: [
        { label: "Try the live booth", url: "https://photosynthesisbooth.pages.dev/" },
        { label: "Code on GitHub", url: "https://github.com/SeanYooo/photosynthesisbooth" },
      ],

      // The booth's own strips, shot with its illustrated test guests.
      images: [
        { src: "assets/img/strip-classic.webp", alt: "A Classic strip: four shots of two smiling potted flowers in a pink science-themed frame.", width: 320, height: 960 },
        { src: "assets/img/strip-vintage.webp", alt: "A Vintage strip: the same two flowers in sepia on a black frame.", width: 320, height: 960 },
      ],
      why: "We'd used commercial photobooths and wanted one with our own frames and customization.",

      // Architecture details below come from the live site's app.js.
      motivation:
        "We'd used commercial photobooths and wanted one with our own frames and customization. A browser app meant all we needed was a laptop and a webcam. We first built it for an entrepreneurship class as something we could sell. It was used at school events for two years, adopted by P-VALUE Club, and run by the next batch at the school's Caravan.",
      contributions: [
        "Defined the features and the guest flow, from countdown to print, based on how people use booths at events.",
        "Directed the implementation with AI coding tools (Claude Code) and reviewed each change before keeping it. I didn't write most of the code by hand.",
        "Tested the booth by hand on laptops and phones, found bugs (a 1.5-second freeze in the moving strip, mirrored replays, broken QR links), and iterated until they were fixed.",
        "Had the frame picker load small previews instead of about 75 MB of full-size frames, so it opens quickly on event Wi-Fi.",
        "Worked with a groupmate who added the event features: printing, consent before upload, and the idle reset.",
      ],
      architecture: [
        "Single-page app in plain JavaScript, hosted on Cloudflare Pages. Screens (start, booth, pick photos, pick frame, result) are panels shown one at a time.",
        "The camera opens with getUserMedia, asking for 1920x1080 at 30 fps from the front camera.",
        "Each session takes a burst of 6 shots on a 3, 5, or 10 second countdown. The guest keeps 4.",
        "The strip is drawn on a 1600x4800 canvas: frame base, then each photo cover-cropped into its slot, then the frame overlay on top.",
        "MediaRecorder records a short clip before each shot. The app combines the clips into a 4-second animated strip using canvas.captureStream.",
        "If the guest agrees, their moving strip uploads to Cloudinary and a QR code (qrcodejs) links to a page where they can save it on their phone.",
        "Guests can also download or print the strip right away. Countdown ticks and the shutter sound are generated with the Web Audio API.",
      ],
      decisions: [
        {
          title: "Save the freeze-frame, not a new capture",
          text: "The saved photo comes from the same mirrored frame the guest saw on screen, so it matches the preview exactly.",
        },
        {
          title: "MP4 first, WebM as fallback",
          text: "The recorder prefers H.264 MP4 so the video plays on iPhones, and falls back to WebM elsewhere. Browsers without MediaRecorder still get the photo booth.",
        },
      ],
      challenges: [
        {
          problem: "Full-size frame PNGs decode to about 30 MB each, so back-to-back sessions could pile up memory.",
          approach: "Only the most recently used frames stay loaded, and the frame picker uses small WebP thumbnails.",
        },
        {
          problem: "Async work (the burst, video render, upload) could keep running after a guest started a new session.",
          approach: "Each session gets a token. Starting a new one bumps it, and old work checks the token and stops.",
        },
        {
          problem: "The frame timer running out and a Finalize click could both fire at once.",
          approach: "A guard lets only the first one generate the strip.",
        },
        {
          problem: "Counting animation frames to time the replay video cut it short on fast displays.",
          approach: "The replay renders by wall-clock time, since captureStream records in real time.",
        },
      ],
      learned:
        "My job was knowing what it should do, catching what the AI got wrong, and testing it until it held up at a real event. No automated tests yet; that's the next thing I'd add.",
      stack: [
        { name: "JavaScript", use: "The whole app, no framework" },
        { name: "HTML Canvas", use: "Compositing photos into frames, vintage color grading, the replay video" },
        { name: "getUserMedia", use: "Webcam access" },
        { name: "MediaRecorder", use: "Recording clips for the animated strip" },
        { name: "Web Audio API", use: "Countdown and shutter sounds, no audio files" },
        { name: "Cloudinary", use: "Hosting uploaded moving strips for the QR link" },
        { name: "qrcodejs", use: "Drawing the QR code" },
        { name: "Cloudflare Pages", use: "Hosting" },
      ],
    },
    {
      id: "tracker",
      row: { what: "Tells me the grade I still need", role: "Solo", status: "v0.4.0, on Obsidian" },
      kind: "software",
      title: "Launo",
      subtitle: "Obsidian plugin for grades, deadlines, and money",
      when: "2026, v0.4.0 in December",
      short: "975 checks, v0.4.0",
      pitch: "I kept finding out my grades when they were already final. This Obsidian plugin tells me what I need on the final exam while I can still do something about it.",
      part: "Solo. I designed the data model, set the grade rules, and kept the formulas separate so they could be tested.",
      outcome: "In Obsidian's plugin directory, open source (MIT), now at v0.4.0. 975 checks pass, including 238 on two devices sharing settings.",
      built: "JavaScript, Obsidian API, Obsidian Bases, Node",
      hard: { problem: "In v0.1, settings lived on each device, so an old copy on a phone could rewrite grades everywhere.", approach: "Since v0.2.0 they live in one note in the vault. If that note and the stored grades disagree, it stops recalculating and says why." },
      flow: ["Markdown notes", "core.js does the math", "Settings checked against stored grades", "Write back, or stop and say why"],
      links: [
        { label: "Add to Obsidian", url: "https://community.obsidian.md/plugins/student-tracker" },
        { label: "Code on GitHub", url: "https://github.com/SeanYooo/student-tracker" },
      ],
      // One screenshot of v0.4.0, beside the demo. `images` is for the strips.
      shot: { src: "assets/img/tracker-courses.webp", alt: "Launo's Courses page: a course's whole grade drawn as one bar, split into points earned, still open and missed, with the target calculator under it.", width: 1300, height: 661, caption: "v0.4.0, with sample grades: the whole course grade as one bar, and the average you need on what's left." },
      why: "A Google Sheet helped until it didn't, so I rebuilt it as an Obsidian vault with a plugin that does the math for me.",

      motivation:
        "For a while I stopped keeping up. Deadlines slipped, I found out my grades when they were already final, and my allowance disappeared. A Google Sheet helped until it didn't, so I rebuilt it as an Obsidian vault with a plugin that does the math for me.",
      contributions: [
        "Built it with AI coding tools, which wrote most of the code. I made the design decisions below and tested the result.",
        "Designed the data model: every course, assessment, account, and transaction is a Markdown note with properties, so the data stays readable without the plugin.",
        "Specified the grade rules real syllabi need: earned, projected, and official grades kept apart, and a blank score never counted as zero.",
        "Made it work for other schools: GPA, GWA, QPI, percentages, or a custom scale, with per-course cutoffs. UP Diliman, Ateneo and UST (undergraduate) are built in, each with its source.",
        "Found the v0.1 bug that mattered most: settings lived on each device, so an old copy on a phone could rewrite grades everywhere. Since v0.2.0 they live in one note in the vault, and the plugin refuses to touch calculated grades when that note and the stored grades disagree.",
        "Kept the calculation engine separate from Obsidian so it could be unit-tested in Node, and grew the checks from 713 in v0.2.0 to 975 in v0.4.0: 238 on the calculations and grading rules, 447 on the pages and forms, 238 on two devices sharing settings, and 52 on the money.",
        "Wrote the v0.2.0 update steps around the risk, not the feature: back up, turn the old version off everywhere, update, then turn it on.",
        "Removed my own data, released it as open source (MIT), and got it into Obsidian's plugin directory. It was called Student Tracker until v0.4.0. Launo is laude plus uno.",
      ],
      architecture: [
        "Dependency-free Obsidian plugin in plain JavaScript, about 6,500 lines across 17 files. A shell script bundles them into main.js, so there is still no toolchain.",
        "Records are Markdown notes with YAML properties. Obsidian Bases show them as tables, and the plugin writes calculated fields (grades, balances) back to the notes.",
        "core.js holds all the formulas and doesn't touch Obsidian APIs, which is why it can run in plain Node for tests. The demo on this page runs that same file.",
        "Since v0.2.0, one settings note holds the grading system, terms and currency, so every device works the same grades out. If it's missing, unreadable, hand-edited or at odds with your stored grades, the plugin stops updating calculated values and says why. What you typed is never lost.",
        "Also since v0.2.0: money per day, counted from your next allowance with unpaid bills taken out first; class times and absences against a limit you set; one-tap repeat expenses; to-dos on Tasks; and a course's whole grade as one bar, split into points earned, still open and missed.",
        "A what-if calculator simulates estimated scores on a copy of the data, saved in a separate JSON file so it never changes real records.",
        "Also: a deadline calendar, budgets and recurring bills, a review queue for things that need a decision, CSV export, and a setup wizard with sample data.",
      ],
      decisions: [
        { title: "Plain notes as the database", text: "Storing records as Markdown with properties means nothing is locked inside the plugin. If it breaks, the data is still readable." },
        { title: "Engine separate from the UI", text: "Keeping the formulas out of Obsidian code made them testable on their own, which matters when the output is someone's grade." },
        { title: "Stop rather than guess", text: "When it can't tell whether its settings match your grades, it refuses to recalculate instead of writing its best guess into your notes. A tracker that silently rewrites a grade is worse than one that stops." },
      ],
      challenges: [
        {
          problem: "A projected percentage sitting exactly on a cutoff could land on the grade below, because 83 can come out of the arithmetic as 82.99999999999999.",
          approach: "The comparison allows a sliver (1e-9) before deciding. Some grades go up after updating, which the changelog says plainly.",
        },
        {
          problem: "Sync services leave second copies of notes, named things like \"Lunch (conflicted copy)\". Counted as records, they double an expense or a score.",
          approach: "Paths that match the conflict-copy patterns of the common sync tools are skipped. Copies named with just a number, like \"Lunch (2)\", still slip through; that's listed as a known limit.",
        },
      ],
      learned:
        "v0.1 was about getting the grade right. v0.2 was about what happens when two devices disagree about it, which is a harder question and the one that can actually lose someone's data.",
      stack: [
        { name: "JavaScript", use: "The whole plugin, no dependencies" },
        { name: "Obsidian plugin API", use: "Pages, commands, and modals" },
        { name: "Obsidian Bases", use: "Tables over the Markdown records" },
        { name: "Node", use: "Running the seven test suites, 975 checks in all" },
      ],
    },
    {
      id: "erdos1045",
      post: "what-counts-as-proved",   // the piece in posts/ about it
      file: "erdos_1045",
      row: { what: "A math proof a computer accepts", role: "Solo, AI wrote the Lean", status: "Checked by machine" },
      kind: "software",
      title: "Erdős problem 1045 in Lean",
      subtitle: "A proof of the even case that a machine checks",
      when: "Dec 2026",
      short: "A proof Lean checks",
      pitch: "Among n points at most 2 apart, does a regular polygon make the product of all the distances as big as possible? Not for even n of 4 or more. Stijn Cambie proved that, and this writes his construction out in Lean 4.",
      part: "I chose the problem, approved the statement and the plan of lemmas, sent two lemmas back, and set up the checks. Claude Opus 5.6 wrote the Lean.",
      outcome: "No gaps left in the proof, and nothing assumed beyond Lean's three standard axioms. No independent human has reviewed it yet.",
      built: "Lean 4.35.0, Mathlib, Lake, GitHub Actions",
      note: "The result isn't new: Cambie posted it on the problem's forum in October 2025. The proof stops there. It doesn't find the biggest product, say how much better you can do, or treat odd n.",
      links: [
        { label: "Code on GitHub", url: "https://github.com/SeanYooo/erdos1045-even" },
        { label: "Palomar registry entry", url: "https://palomar-registry.org/entry.html?id=PALOMAR-2026-12-23-000060" },
      ],
      why: "A proof assistant doesn't take your word for anything. I wanted to find out what it's like to work where every step has to be spelled out.",

      motivation:
        "In class a proof is finished when the reader is convinced. In Lean, every step has to be spelled out until the computer accepts it, and I wanted to see what that feels like on a real problem rather than an exercise. Erdős 1045 fit: the statement was already written down in Google DeepMind's formal-conjectures library with its proof left as a gap, and the even case had a known construction short enough to formalize.",
      contributions: [
        "Chose the problem and the scope: the even case, which Cambie's construction settles, instead of the open general one.",
        "Approved the statement before any proving started, copied unchanged from formal-conjectures so the theorem couldn't quietly drift into something easier.",
        "Approved the plan of lemmas, and sent two back to be redone.",
        "Set up the checks that make the claim worth something: lake check and lake comparator --paranoid, both run on every push.",
        "Cut that check from over 39 minutes to under 15 by trimming imports.",
        "Wrote the metadata and the credits: whose construction this is, which prior work wasn't consulted, and that the model that wrote the proof also reviewed it.",
      ],
      architecture: [
        "Challenge.lean holds the statement, with its proof left as sorry on purpose. Solution.lean holds the real proof, 26 lemmas over about 470 lines.",
        "The proof starts from the n-th roots of unity and slides the opposite pair 1 and −1 sideways by the same small amount t.",
        "Step 1: for small enough t every distance is still at most 2, so the new points are still allowed.",
        "Step 2: with h(x) = 1 + x² + … + x^(n−2), the move multiplies the product by (h(1+t) h(1−t) / (n/2)²)². That's a polynomial identity, so it's exact, not an estimate.",
        "Step 3: that factor is greater than 1, which follows from a lower bound on (1+t)^n + (1−t)^n, a strict upper bound on (1−t²)^n, and n²(n−2)(n−4)/12 ≥ 0.",
        "lake comparator --paranoid checks the proved theorem against the statement in Challenge.lean, so the proof can't answer an easier question than the one asked.",
      ],
      decisions: [
        {
          title: "Copy the statement, don't write it",
          text: "The statement comes from google-deepmind/formal-conjectures at commit d4399c9, unchanged. A formalization is only worth as much as its statement, and the easiest way to get one wrong is to write it yourself while proving it.",
        },
        {
          title: "Check the axioms, not just the build",
          text: "Lean will happily accept a proof that leans on something exotic. The comparator config lists the three axioms allowed (propext, Classical.choice, Quot.sound), and the proof uses only those.",
        },
      ],
      challenges: [
        {
          problem: "A proof can build fine and still prove the wrong theorem, or quietly leave a gap.",
          approach: "Two separate CI jobs: lake check rejects sorry anywhere in the default target, and lake comparator --paranoid matches the proved theorem against the untouched statement. They run as separate jobs so a slow one can't hide a failing one.",
        },
      ],
      learned:
        "What I did here wasn't proving, it was deciding what counts as proved: which statement, which axioms, which checks run on every push. It's the same job I do when AI writes the code.",
      stack: [
        { name: "Lean 4.35.0", use: "The proof language and its checker" },
        { name: "Mathlib", use: "Roots of unity, cyclotomic polynomials, the analysis groundwork" },
        { name: "Lake", use: "Builds, plus the check and comparator tools" },
        { name: "GitHub Actions", use: "Both checkers on Linux, on every push" },
        { name: "Palomar registry", use: "A public record of the verified result" },
      ],
    },
    {
      id: "site",
      row: { what: "My desk, modeled in code", role: "Solo", status: "Open to visitors" },
      kind: "software",
      small: true,
      title: "My desk in 3D",
      subtitle: "The other half of this site, with no framework",
      when: "2026",
      short: "3D, no framework",
      pitch: "My desk, modeled in code. Everything on it opens something I made or did. The front page never downloads the 3D part.",
      part: "Solo. I chose what belongs on the desk, rejected the first 2D version, and reviewed the result.",
      built: "JavaScript, Three.js",
      links: [{ label: "Code on GitHub", url: "https://github.com/SeanYooo/portfolio" }],
      motivation:
        "I wanted a portfolio that feels like my desk. The first version was a flat illustration. I dropped it because it felt weak and had it rebuilt in 3D.",
      contributions: [
        "Set the concept: which objects belong on the desk and what each one opens.",
        "Rejected the first 2D version and moved the project to Three.js. AI coding tools wrote most of the code.",
        "Had every research claim checked against my manuscript and signed forms, and toned down the ones that said too much.",
      ],
      architecture: [
        "One file (content.js) holds the write-ups. The pages and the 3D popups are both built from it, so they can't disagree.",
        "A raycaster finds the object under the pointer. A list of real buttons mirrors the objects for keyboard and screen reader users.",
        "The site picks one of three quality levels from the graphics chip, then lowers the resolution if frames run slow.",
        "Parts that never move are merged into one mesh when the page loads, and shadows are redrawn only when something moves. That keeps the lowest quality level in the low hundreds of draw calls a frame.",
      ],
      decisions: [
        { title: "Plain pages first, the room second", text: "A 3D room is a bad way to screen forty applicants. The ordinary pages have the same content and don't download the 3D code." },
        { title: "Demos you can touch", text: "Each project has something to try, because a route that changes when you block it explains Dijkstra faster than a paragraph." },
      ],
      stack: [
        { name: "Three.js", use: "Rendering, lights, shadows, and effects" },
        { name: "Canvas 2D", use: "Every texture: wood, paper, fabric, the view outside" },
        { name: "Web Audio API", use: "Guitar chords and key clicks, no audio files" },
      ],
    },
    {
      id: "quakescape",
      row: { what: "Estimates how long an evacuation takes", role: "Led a team of 5", status: "Finished, 2024" },
      kind: "software",
      title: "QuakEscape",
      subtitle: "Evacuation time estimator",
      when: "2024",
      small: true,   // one short entry on the front page
      short: "Evacuation times, with smoke",
      // Only claims what the 2024 upload (github.com/SeanYooo/QUAKESCAPE) does.
      pitch: "A 2024 team project that estimates how long an evacuation takes, with more time added for smoke.",
      part: "Team leader and lead programmer on a team of 5.",
      built: "HTML, JavaScript",
      note: "The route demo here is new, made for this site. It isn't the 2024 code.",
      links: [{ label: "2024 code on GitHub", url: "https://github.com/SeanYooo/QUAKESCAPE" }],
      why: "Disaster response matters beyond earthquakes alone. We wanted to see how software could help people get out safely.",

      motivation:
        "Disaster response matters beyond earthquakes alone. We wanted to see how software could help people get out safely.",
      contributions: ["Led the team of 5 as team leader and lead programmer, with help from AI tools."],
      architecture: [
        "You enter the number of people, the exits and how many people each can take, the distance, and the walking speed. The page adds the walking time to the time people spend getting through the exits.",
        "If there is smoke, the total goes up with the smoke level you enter.",
        "The demo on this site goes a step further: it finds a route with Dijkstra's algorithm, where smoke and crowds make a path cost more.",
      ],
      stack: [
        { name: "HTML and JavaScript", use: "The 2024 page" },
        { name: "Dijkstra's algorithm", use: "The new route demo on this site" },
      ],
    },
    {
      id: "quercetin",
      file: "shallot_study",
      row: { what: "Shallot skins, tested in a lab and on a laptop", role: "Led a team of 5", status: "1st in Life Science, division fair" },
      kind: "research",
      title: "Is shallot skin worth studying for lupus?",
      subtitle: "Senior high study, on a computer and in a lab",
      when: "Jan 2025 to Oct 2025",
      pitch: "My team paired computer docking of quercetin, a compound in the skin, with lab tests of extracts from four parts of the plant.",
      part: "I led the team of 5. I did the docking, predictions, and statistics, ran the microplate spectrophotometer, assisted with extraction, and interpreted the HPLC data.",
      outcome: "1st Place, Division Science and Technology Fair 2025, Life Science (Cavite Province). Fresh skin did best in our assay, at 92.78% against 89.00% for diclofenac sodium.",
      note: "The docking and drug-likeness results are predictions, and the lab result is one test-tube assay. Nothing was tested in cells, animals, or people.",
      built: "AutoDock Vina, PyMOL, SwissADME, Jamovi",
      links: [],

      motivation:
        "SLE has no cure, and the drugs that manage it are expensive and have long-term side effects. Shallots (Allium ascalonicum) are grown here in volume and their skins are thrown away, even though that is where the flavonoids concentrate. We wanted to pair two kinds of evidence: computer predictions of how quercetin behaves as a drug, and lab measurements of what the shallot extracts actually do.",
      contributions: [
        "Ran the molecular docking: prepared ligands from PubChem, converted them to PDBQT in PyMOL, and docked them in AutoDock Vina against seven SLE-related proteins.",
        "Ran the ADME, drug-likeness, toxicity, and activity predictions (SwissADME, Osiris, PASS) and organized the outputs.",
        "Shaped the research question from the literature review and argued for pairing computational prediction with wet-lab validation.",
        "Assisted with sample preparation and ethanolic extraction at the CvSU lab, observed the HPLC runs (operated by facility staff), and interpreted the HPLC data.",
        "Ran the microplate spectrophotometer for the protein-denaturation assay.",
        "Did the data entry and statistical analysis in Jamovi.",
      ],
      architecture: [
        "Screening: quercetin and three comparison flavonoids were compared against prednisone, a drug used for SLE, on physicochemical properties, drug-likeness, ADME (SwissADME), toxicity risk (Osiris), and predicted activity (PASS).",
        "Docking: AutoDock Vina against S100A8, KEAP1, NRF2, BCL6, MCL-1, IL-21, and IL-22, proteins in the inflammatory and oxidative-stress pathways of SLE.",
        "Extraction: ethanolic extracts from shallot skin, flesh, shoots, and roots, fresh and dried. An alkaline reagent test confirmed flavonoids in every part.",
        "HPLC: quercetin glucosides and aglycone measured across all eight tissue samples.",
        "Assay: egg albumin protein-denaturation assay, read at 660 nm on a microplate spectrophotometer in triplicate, against a diclofenac sodium control.",
        "Statistics (Jamovi): one-way ANOVA with Tukey post-hoc tests for docking, HPLC, and assay results; an independent-samples t-test for the PASS comparison with prednisone.",
      ],
      decisions: [
        {
          title: "Predictions and lab tests, side by side",
          text: "Docking and ADME predictions can't show that an extract does anything, and one assay can't explain why. The docking looked at the compound, and the lab work looked at which part of the plant to get it from. The HPLC data and the assay both pointed to fresh shallot skin.",
        },
        {
          title: "Compare against a real drug",
          text: "The drug-likeness, toxicity, and activity predictions were compared with prednisone, and the assay with diclofenac sodium. Prednisone was not docked.",
        },
      ],
      outcomes: [
        "Docking, as reported in 2025: strongest predicted binding to S100A8 (−10.1 kcal/mol), an inflammatory marker linked to lupus activity, and to KEAP1 and NRF2 (−9.5 kcal/mol each), which regulate the oxidative-stress response. None of those three came back when I reran the docking a year later, for the reasons in the rerun below.",
        "Predicted pharmacokinetics suited an oral drug: high GI absorption, no blood-brain barrier penetration, no P-gp efflux, zero Lipinski violations, and passes on the Ghose, Veber, Egan, and Muegge filters.",
        "PASS predicted higher antioxidant activity for quercetin than prednisone (t(16) = 6.38, p < .001). This compares predicted scores, not measured activity.",
        "Lab: fresh shallot skin extract inhibited protein denaturation by 92.78%, above the 89.00% of diclofenac sodium. HPLC found the most isolated quercetin in the same tissue.",
      ],
      // Competition poster (Canva, Oct 2025), compressed for the web.
      poster: {
        thumb: "assets/research/poster-front.webp",
        full: "assets/research/poster.webp",
        pdf: "assets/research/poster.pdf",
        alt: "Digital poster for the shallot quercetin study: abstract, objectives, in silico and in vitro results, methodology, and conclusions.",
        caption: "Poster we presented at the 2025 science fair. It was written for the competition, so some wording is stronger than what the data supports. Docking and PASS results are predictions, not clinical evidence.",
      },
      // Every docking target, best pose, AutoDock Vina (manuscript Tables 7 to 14).
      // Predicted affinities, not measured binding. Prednisone was not docked.
      docking: [
        { target: "S100A8", value: -10.1, why: "Inflammatory marker that tracks lupus activity" },
        { target: "KEAP1", value: -9.5, why: "Gatekeeper of the antioxidant stress response" },
        { target: "NRF2*", value: -9.5, why: "Reported as NRF2, but the structure is a second piece of KEAP1" },
        { target: "IL-22", value: -8.4, why: "Cytokine linked to tissue damage in lupus nephritis" },
        { target: "BCL-6", value: -8.2, why: "Drives germinal-center and autoantibody production" },
        { target: "MCL-1", value: -8.2, why: "Keeps autoreactive immune cells alive" },
        { target: "IL-21", value: -8.1, why: "Cytokine driving autoantibody output" },
      ],
      // Protein-denaturation assay, % inhibition, mean of three readings
      // (manuscript Table 18). Used by the peel and by the shallot demo.
      assay: {
        parts: [
          { id: "skin", name: "Skin", fresh: 92.78, dried: 89.5 },
          { id: "flesh", name: "Flesh", fresh: 83.95, dried: 87.15 },
          { id: "roots", name: "Roots", fresh: 78.84, dried: 80.1 },
          { id: "shoots", name: "Shoots", fresh: 75.89, dried: 81.19 },
        ],
        control: { name: "Diclofenac sodium", value: 89.0 },
      },
      recognition: [
        "1st Place, Division Science and Technology Fair 2025, Life Science (Cavite Province)",
        "Qualifier, Regional Science and Technology Fair CALABARZON, Life Science",
        "Finalist, 3rd Dasmariñas Research Congress 2026",
      ],
      limits: [
        "Binding energies, pharmacokinetics, toxicity risks, and antioxidant scores are computer predictions, not measurements.",
        "The anti-inflammatory result comes from one in vitro protein-denaturation assay, not tests in cells, animals, or people.",
        "The screening flagged risks to check later: Osiris predicted mutagenic and tumorigenic risk for quercetin (prednisone was flagged for tumorigenic and reproductive risk), and SwissADME predicted CYP1A2, CYP2D6, and CYP3A4 inhibition (possible drug interactions). Early flags like these are common, and in a real formulation quercetin would be one component among others.",
        "Quercetin is not an approved or proven treatment for lupus. The study supports something narrower: a cheap farm by-product contains a compound worth testing further.",
        "The docking numbers are the ones the manuscript reported. When I rebuilt that half of the study from public sources a year later, only MCL-1 came back. The manuscript never recorded where it put its search boxes, the thing that moves a docking score most, so for most of the others there is no way to tell why. That is a gap in what we wrote down rather than a finding that the conclusions are wrong, and the lab half of the study is untouched by it. The rerun is below.",
      ],
      stack: [
        { name: "AutoDock Vina", use: "Docking quercetin against seven SLE-related proteins" },
        { name: "PyMOL", use: "Converting PubChem ligands to PDBQT for docking" },
        { name: "SwissADME", use: "Drug-likeness, physicochemical properties, and ADME prediction" },
        { name: "Osiris", use: "Toxicity-risk screening" },
        { name: "PASS", use: "Predicted activity spectra, compared with prednisone" },
        { name: "HPLC (data)", use: "Interpreting quercetin levels across eight tissue samples" },
        { name: "Jamovi", use: "ANOVA with Tukey post-hoc tests, and a t-test" },
      ],
      learned:
        "Docking is chemistry, physics, and biology at once. Working on predictions from a laptop next to readings from a spectrophotometer is what moved me from wanting a wet lab to wanting to build the models.",
      people:
        "Laboratory support from Dr. Hosea DL. Matel, PhD, Director of the Makapuno Research and Development, Innovation and Resource Center, Cavite State University. Research adviser: Ceejay P. Isaac.",
    },
    {
      id: "rerun",
      post: "the-box-we-never-wrote-down",   // the piece in posts/ about it
      file: "the_rerun",
      row: { what: "My own study, repeated from public files", role: "Solo", status: "1 of 7 came back" },
      kind: "research-code",
      title: "I reran my own docking a year later",
      subtitle: "A reproducibility check on that study",
      when: "Dec 2026",
      short: "A study rebuilt from scratch",
      pitch: "Our manuscript never recorded where we placed the search boxes. I rebuilt the docking from public files to see whether anyone could repeat it.",
      part: "Solo. AI coding tools wrote most of the pipeline. I set the rules, checked each parameter against the manuscript and the structure files, and own what the results say.",
      outcome: "MCL-1 came within 0.07 kcal/mol, the one target with a drug-like ligand in a known pocket. The other six didn't, and the rerun points at the box coordinates we never recorded. One was also the wrong protein: what we reported as NRF2 is a second piece of KEAP1. All 120 runs have a public log.",
      built: "Python, AutoDock Vina 1.2.7, Open Babel, Meeko, pandas, Matplotlib, LaTeX",
      flow: ["Fetch 7 public structures", "Prepare the files", "Place each box by a stated rule", "120 seeded runs", "One log per run", "Rebuild the table"],
      // Mean of ten runs per target: the "primary" rows of
      // analysis/results_summary.csv in the quercetin-sle repository.
      redock: [
        { target: "MCL-1", reported: -8.2, rerun: -8.13, match: true },
        { target: "IL-22", reported: -8.4, rerun: -6.77 },
        { target: "KEAP1", reported: -9.5, rerun: -7.8 },
        { target: "BCL-6", reported: -8.2, rerun: -5.3 },
        { target: "IL-21", reported: -8.1, rerun: -4.97 },
        { target: "S100A8", reported: -10.1, rerun: -6.49 },
        { target: "NRF2*", reported: -9.5, rerun: -4.6 },
      ],
      note: "This tests whether the docking can be repeated, not whether our conclusions are wrong. Only the computational half was rerun, and two of the six gaps sit inside AutoDock Vina's own margin of error.",
      links: [
        { label: "Code and every run log", url: "https://github.com/SeanYooo/quercetin-sle" },
        { label: "Three-page write-up (PDF)", url: "https://github.com/SeanYooo/quercetin-sle/blob/main/docs/portfolio_summary.pdf" },
      ],
      why: "Our manuscript said the grid box was \"centered at the origin\" with its dimensions left as X, Y and Z. Nobody filled them in. I wanted to know how much that mattered, and I'd rather be the one who finds out.",


      motivation:
        "Our manuscript's methods section says the docking used \"a grid box with specified dimensions (X Å × Y Å × Z Å), centered at the origin\". The placeholders were never filled in, and the research plan in the appendix has the same gap. A box is the piece of a protein the search is allowed to look at, and moving it moves the score. So the question wasn't whether our numbers were right. It was whether anyone, including us, could get them back from what we wrote down.",
      contributions: [
        "Built it with AI coding tools, which wrote most of the pipeline. The docking runs are real AutoDock Vina executions, not numbers a model produced: every replicate has its own log with the command line that made it. I set the rules, checked each parameter against the manuscript and the structure files, and own what the results say.",
        "Rebuilt the pipeline from public sources only: seven structures from the RCSB PDB, quercetin from PubChem, nothing from our old files.",
        "Pinned everything a score depends on: AutoDock Vina 1.2.7 checked against its SHA-256, Open Babel 3.2.1, Meeko 0.9.0, and a checksum for every structure downloaded.",
        "Ran 10 replicates per target with fixed seeds. The manuscript's tables are headed mean binding affinity but never say how many runs went into one, so its spread was never reported. Here it's 0.04 kcal/mol or under on nine of the twelve runs, and 0.31 at worst.",
        "Recovered the box size from the manuscript's own Figure 9, by rendering the AutoDockTools screenshot at 300 dpi and reading 40 × 40 × 40 points at 0.375 Å spacing: a 15 Å cube.",
        "Derived every box centre by one of four declared methods, and tagged every parameter by where it came from: stated in the manuscript, recovered from the figure, inferred, chosen here, or not recoverable at all.",
        "Found that 6FFM, which we reported as NRF2, is the KEAP1 BTB domain. Its own record maps it to KEAP1, so the study docked two KEAP1 constructs and never NRF2.",
        "Ran an adversarial check over the 216-page manuscript against the repository, which caught two defects in my own pipeline: a stale box file, and a parser that silently dropped the best pose.",
        "Wrote the whole thing up in LaTeX, with the limits of the rerun stated as plainly as the findings.",
      ],
      architecture: [
        "Shell and Python stages, run end to end by run_all.sh: fetch, prepare receptors, derive boxes, prepare the ligand, dock, aggregate, plot. About 22 minutes for all 120 runs on a laptop.",
        "Each replicate writes its own log holding the exact command line that produced it. Those logs are the record that's committed; the summary table is rebuilt from them, so a changed parser never means re-docking.",
        "Box centres come from one of four methods, chosen per target: the centroid of a co-crystal ligand, the centroid of a protein-protein interface, published binding-site residues, or a blind search over the whole protein.",
        "Blind whole-protein controls at four times the search depth, as a check on whether a weak score means the pocket was wrong or the search was too shallow.",
        "Fixed seeds, so the same platform reproduces the table exactly, and a different one differs only in the last decimal.",
      ],
      decisions: [
        {
          title: "Declare the boxes instead of tuning them",
          text: "I could have moved each box until the old numbers came back. Every centre is derived by a stated rule instead, and the rules are in the repository.",
        },
        {
          title: "Tag every parameter with where it came from",
          text: "Five labels: stated, recovered from a figure, inferred, chosen here, not recoverable. A reader can see which numbers are the team's and which are mine, which is the thing our manuscript didn't let anyone do.",
        },
      ],
      outcomes: [
        "The other six targets differ by 1.6 to 4.9 kcal/mol. Box placement moves a docking score more than anything else, and our box coordinates were never recorded. Two of those six gaps are inside Vina's own error against measured affinities, the 2.85 kcal/mol standard error its authors report (Trott and Olson 2010), and four are wider than it.",
        "6FFM is the KEAP1 BTB domain, not NRF2. Its DBREF record maps it to KEAP1 and its title says so, which means the study docked two KEAP1 constructs, reported them at −9.5 under different names, and never docked NRF2 at all. This is the one substantive error the rerun found, and it came out of reading the file headers rather than running anything.",
        "MCL-1 is the reference case: −8.13 ± 0.19 against −8.2, a gap of 0.07 kcal/mol. It's the one structure in the set with a drug-like ligand crystallised in a characterised pocket. That isn't proof our box rule was sound, though: 6FFM's box came from the same rule and gives the worst result in the set. A co-crystal ligand locates a site; it doesn't promise the site suits a flavonoid.",
        "Where both a pocket box and a whole-protein box were run, which is four of the targets, the blind box lands closer to the reported value every time. KEAP1's Kelch domain is the clean case: −7.80 in the pocket, −9.44 blind, against −9.5 reported. Across all targets the blind box closes about a quarter of the total gap. That's consistent with boxes that were large or loosely placed, without proving placement caused every difference.",
        "The reported S100A8 result doesn't reproduce under any box: −6.49 against −10.1. Four times the search depth moves it by 0.01, so it isn't undersampling, and a whole-protein box already contains every site, so placement isn't available as an explanation either.",
        "The replicate spread the original couldn't report: 0.04 kcal/mol or under on nine of the twelve runs, but KEAP1's Kelch domain ranges a full kcal/mol across ten. A single unreplicated run can be off by about that much by luck alone.",
      ],
      limits: [
        "This is about reproducibility, not correctness. Apart from the 6FFM assignment I found no error in the docking, and the four places where the manuscript's own tables and prose disagree are flagged in the repository rather than quietly fixed.",
        "The box centres here are reconstructed, not recovered. They're the most likely reason a rerun differs, and nothing in the manuscript can confirm or rule them out.",
        "Receptor preparation strips every non-protein atom, so S100A8 was docked as the calcium-free, closed-cleft form of 1MR8. That's a choice this rerun made, and the argument about that target owes it.",
        "AutoDock Vina's benchmarked error against measured affinities is about 2.85 kcal/mol. IL-22 and KEAP1 differ from the reported numbers by less than that, so those two gaps are inside the method's own noise. The other four are wider.",
        "Only the computational half was rerun. The HPLC files and the assay readings no longer exist, so the lab results stand as the manuscript printed them.",
      ],
      learned:
        "Writing down the box coordinates would have cost one line in the methods section, and without them a whole table can't be checked by anyone, including the people who made it. I now build this way first: pin the versions, fix the seeds, keep the logs, and say where every number came from. Auditing my own work was the fastest way to learn what that's worth.",
      stack: [
        { name: "AutoDock Vina 1.2.7", use: "The docking itself, pinned and checksum-verified" },
        { name: "Open Babel, Meeko", use: "Preparing receptors and the ligand" },
        { name: "Python 3.14", use: "The pipeline, the box derivations, the analysis" },
        { name: "pandas, Matplotlib", use: "The summary tables and the comparison figures" },
        { name: "LaTeX", use: "The three-page write-up in the repository" },
      ],
    },
  ],

  // Off-the-clock section. Facts only from Sean's interview.
  music: {
    intro: "Outside class, I play music.",
    items: [
      { label: "Instruments", text: "Electric guitar, acoustic guitar, and bass." },
      { label: "Church", text: "Electric guitar in the band since around June 2025. Before that, bass for about a year and a half." },
      { label: "On my own", text: "Rock, post-hardcore, emo, and OPM." },
    ],
  },

  // The desktop on the front page (js/desktop.js). The about_me window uses
  // `profile.about` above, wrong.log uses `corrections`, still_open.txt uses
  // `questions`, and the 5x5 comes from js/charts.js.
  desktop: {
    title: "about me",
    facts: [["from", "Cavite"], ["studies", "CS at Ateneo, 2026 to 2030"], ["plays", "guitar and bass"], ["looking for", "an internship or a lab"]],
    // shown under the strings when that instrument is picked
    strings: {
      Guitar: "I've played electric guitar in the church band since around June 2025, and I've loved it.",
      Bass: "I started in the church band on bass, for about a year and a half.",
    },
    // Dithered pictures that turn to full color. `project` is where they lead.
    pictures: [
      { src: "assets/img/strip-vintage.webp", alt: "Two smiling potted flowers in a sepia photobooth strip.", label: "booth", project: "photosynthesis", at: "50% 4%" },
      { src: "assets/img/room.webp", alt: "A desk modeled in 3D, with a laptop, notebooks and a guitar.", label: "desk", project: "site", at: "50% 60%" },
      { src: "assets/img/sean.webp", alt: "Sean smiling, in glasses.", label: "me", href: "about/", at: "50% 14%", fine: true },
    ],
    // Files a visitor can open. To add one, copy a block: `name` is the label,
    // `text` is one string per paragraph. `since` and `prune` are optional.
    files: [
      {
        name: "high_school.txt",
        text: [
          "High school in Cavite, the short version:",
          "Built robots that follow a line. We placed 4th at Robo Sports Carnival 2024.",
          "Made a photobooth to sell for an entrepreneurship class. ₱500 of materials became ₱2,500 in profit, and the next batch ran it at the school's Caravan.",
          "Led a team of 5 that tested shallot skins. We placed 1st in Life Science at our division's science fair.",
          "Helped run the research club, and got invited back to teach about 100 to 200 students research ethics.",
          "Wrote as a campus journalist.",
          "Finished first out of 981.",
        ],
      },
      {
        name: "ethics_talk.txt",
        text: [
          "My senior high's research club invited me back to give a talk, online, to about 100 to 200 students.",
          "It was about the temptations. Changing the data. Inventing it. Skipping the protocol because the deadline is close.",
          "I talked about study ideas that are too ambitious or too personal, and about using AI responsibly, in school and outside it.",
          "Nobody asked a question.",
          "That December I reran my own study, and found we never wrote down where the search box was.",
        ],
      },
      {
        name: "daddy_als.txt",
        text: [
          "If you'd visited me in Cavite, I would have taken you to Daddy Al's.",
          "It was a mom-and-pop shop. An elderly couple cooked homemade meals there, the best I've had. The place felt special because of them and the food.",
          "This is only how I remember it.",
        ],
      },
      {
        name: "rabbit_hole.txt",
        text: ["Right now it's Loki, mostly his own show. It has nothing to do with my degree, and I like having interests like that."],
        prune: "This timeline has been pruned.",
      },
    ],
  },

  // The message window in Contact. Each subject opens the visitor's own mail app.
  subjects: ["An internship you might like", "A lab you could learn in", "You got something wrong"],

  // The page of weekly 5x5s (music/). It appears with the first one.
  charts: {
    title: "What I've been playing",
    intro: "My weekly 5x5 music charts, newest first.",
  },

  // The writing page. The posts themselves are Markdown files in posts/
  // (see README.md); this is only the text around them.
  writing: {
    title: "Writing",
    intro: "Research, math, and things I build, written out in full, including the parts that didn't work.",
    bulb: "Each layer is one piece, with the oldest in the middle. Longer ones are thicker.",
  },

  // Things I had wrong. Newest first. The front page shows the ones marked
  // `front`, corrections/ shows them all (run tools/writing.mjs after a change here).
  //   had      what I believed or shipped
  //   is       what turned out to be true
  //   how      how I found out
  //   now      what changed because of it
  //   project  the id of the project it belongs to
  corrections: {
    title: "Things I had wrong",
    intro: "I was a campus journalist, and newspapers print corrections. These are mine: what I had, what it turned out to be, and what I changed.",
    items: [
      {
        front: true,
        had: "We docked quercetin against NRF2.",
        is: "It was a second piece of KEAP1. We never docked NRF2 at all.",
        how: "I read the header of the structure file, 6FFM, a year later. Its own record maps it to KEAP1.",
        now: "The score is marked with an asterisk everywhere it appears on this site, and the rerun reports it as KEAP1.",
        project: "rerun",
      },
      {
        had: "Anyone could repeat our docking from the methods section.",
        is: "One score out of seven came back.",
        how: "I rebuilt it from public files and got to the line about the search box. It still said X, Y and Z where the numbers should have been.",
        now: "I pin the versions, fix the seeds, keep every run log, and say where each number came from.",
        project: "rerun",
      },
      {
        had: "Grade settings can live on each device.",
        is: "An old copy on a phone could rewrite grades everywhere.",
        how: "That was v0.1. Each device kept its own copy of the settings, so two of them could disagree about the same grade.",
        now: "v0.2.0 keeps the settings in one note in the vault. If that note and the stored grades disagree, it stops and says why.",
        project: "tracker",
      },
      {
        had: "My script was reading every docking pose.",
        is: "It was silently dropping the best one, the only row that matters.",
        how: "I had the whole pipeline checked against the manuscript by something trying to break it. Vina prints the best pose's distances as 0, not 0.000, and my pattern only matched the second.",
        now: "The raw logs are the record, and the table is rebuilt from them. Fixing how they're read never means docking again.",
        project: "rerun",
      },
      {
        front: true,
        had: "An 83 in Launo is an 83.",
        is: "Sometimes it's 82.99999999999999, and that lands on the grade below.",
        how: "A projected percentage sat exactly on a cutoff.",
        now: "The comparison allows a sliver before deciding. Some grades went up after updating, and the changelog says so.",
        project: "tracker",
      },
      {
        front: true,
        had: "You can time a video by counting frames.",
        is: "On a fast display, that cut the photobooth's replay short.",
        how: "The recording runs in real time, but a fast screen gets through the frames sooner.",
        now: "The replay runs on the clock instead.",
        project: "photosynthesis",
      },
      {
        had: "A flat drawing of my desk would do.",
        is: "It felt weak.",
        how: "I wanted the site to feel like my desk, and the drawing didn't.",
        now: "I dropped it and had the desk rebuilt in 3D. It's still here, one click away.",
        project: "site",
      },
    ],
  },

  // Questions my own work left open, on the writing page under the posts.
  // When one gets an answer, write the post and take it off this list.
  questions: {
    title: "Still open",
    intro: "Questions my own work left behind. If you know the answer to one, I'd like to hear it.",
    items: [
      { q: "What happened with S100A8?", text: "We reported −10.1 kcal/mol. My rerun gives −6.49, searching four times as hard moves that by 0.01, and the box already covers the whole protein. One suspect is left that I know of: I docked it without its calcium.", project: "rerun" },
      { q: "How much better than a regular polygon can you do?", text: "The Lean proof shows that for even n of 4 or more the regular polygon can be beaten. It doesn't say by how much, and it leaves odd n alone.", project: "erdos1045" },
      { q: "Is \"Lunch (2)\" a copy or a second lunch?", text: "Sync tools leave duplicates of notes, and counting one twice doubles an expense. My tracker skips the obvious ones, but a copy named with just a number still gets through.", project: "tracker" },
      { q: "How do you test a photobooth without a crowd?", text: "I tested ours by hand on laptops and phones. It has no automated tests yet, and those are the next thing I'd add.", project: "photosynthesis" },
    ],
  },

  // Skills in five groups. The group names are also the book titles on the
  // shelf, so keep them short. `note` says where the skills come from.
  skills: [
    {
      group: "Software",
      note: "Used in my projects",
      items: ["JavaScript, HTML, CSS", "Canvas and browser media APIs", "Three.js", "Obsidian plugin API", "Node tests", "Git and GitHub", "GitHub Actions"],
      see: { href: "projects/", label: "See the projects" },
    },
    {
      group: "From class",
      note: "Coursework",
      items: ["Python (NumPy, Matplotlib)", "Java", "SQL (MySQL)", "Lisp", "Graph theory"],
    },
    {
      group: "Computational research",
      note: "From the shallot study and the rerun",
      items: ["Molecular docking in AutoDock Vina", "Reproducible pipelines (pinned versions, fixed seeds, committed logs)", "Python (Open Babel, Meeko, pandas, Matplotlib)", "PyMOL", "SwissADME, Osiris, PASS", "Jamovi (ANOVA, Tukey, t-test)", "LaTeX"],
      see: { href: "research/", label: "See the research" },
    },
    {
      group: "Lab and robotics",
      note: "From research studies and the robotics club",
      items: ["Microplate spectrophotometry", "Ethanolic extraction (assisted)", "HPLC data interpretation (observed the runs)", "Arduino and mBot2", "PID line-following"],
    },
    {
      group: "How I work with AI",
      text: "I decide what to build, review and test the output, and fix what breaks. The AI writes most of the code, including all of the Lean.",
    },
  ],

  // One line each: the role, where, and what I did there.
  experience: [
    { role: "Secretary, Executive Committee", org: "P-VALUE Research Club (senior high)", when: "Jun 2025 to Mar 2026", line: "Ran the club's QATAME program: quality assurance, technical assistance, monitoring and evaluation, including session feedback. Workshops our committee led trained about 1,000 students." },
    { role: "Resource speaker", org: "P-VALUE Research Club", when: "Online, awarded Sep 2026", line: "Invited back to talk to about 100 to 200 students about the temptations in research: changing data, inventing it, or skipping the protocol to make a deadline. I also covered responsible AI use and the new student research manual." },
    { role: "Auditor", org: "Tirona Robotics Club", when: "2023 to 2025", line: "Built mBot2 robots that follow a line with PID control. We placed 4th in mBot Line Racing at Robo Sports Carnival 2024." },
    { role: "Member", org: "Google Developer Groups on Campus, Loyola", when: "2026 to present", line: "Attend community events, including DevFest Manila 2026 After Hours." },
  ],

  awards: [
    { name: "QPI 3.63 out of 4.00", text: "Cumulative, BS Computer Science, Ateneo de Manila University" },
    { name: "DOST-SEI S&T Undergraduate Scholar", text: "National science scholarship, Department of Science and Technology" },
    { name: "Jose P. Rizal Academic Scholar" },
    { name: "Valedictorian, STEM", text: "Emiliano Tria Tirona Memorial National Integrated High School, Rank 1 of 981" },
    { name: "SDO Cavite Province Excellence Awardee" },
  ],
};
