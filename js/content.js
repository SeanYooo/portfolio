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
 *  - Never put your address, phone number, student ID, grades, or finances here.
 */

window.CONTENT = {
  profile: {
    name: "Sean Michael S. Caguiwa",
    shortName: "Sean Caguiwa",
    headline: "Computer Science student at Ateneo de Manila University",
    intro:
      "I'm working toward bioinformatics, data science, and quantitative analysis. I like using code to model problems from biology and chemistry.",
    about: [
      "I'm a first-year Computer Science student at Ateneo, from Cavite. I picked CS because my interests in biology, chemistry, and math seemed to meet there.",
      "In senior high I wanted to work in a lab. Leading the computational side of a research project changed that. Running molecular docking showed me I could model chemistry and biology with code, and that's the work I want to keep doing.",
      "Outside class I play guitar and bass. I play in a band at church, and on my own I play rock, post-hardcore, emo, and OPM.",
    ],
    // Three things worth opening first. `route` opens the popup on the desk,
    // `project` is the matching card in the quick read.
    proof: [
      { big: "1st place", text: "division science fair, for a lupus drug-candidate study I did the docking and statistics on", route: "research", project: "quercetin" },
      { big: "₱2,500 profit", text: "from ₱500 of materials, with a browser photobooth used at school events for two years", route: "project/photosynthesis", project: "photosynthesis" },
      { big: "63 tests", text: "behind the grade engine in my open-source student tracker", route: "project/tracker", project: "tracker" },
    ],
    // Each strength points to something on this site that backs it up.
    strengths: [
      {
        title: "Shipping things people use",
        evidence: "PHOTOSYNTHESIS turned ₱500 of materials into ₱2,500 in profit and was used at school events for two years, then a school club adopted it.",
      },
      {
        title: "Computational modeling",
        evidence: "Docked quercetin against seven lupus-related proteins in AutoDock Vina; the strongest predicted binding was S100A8 at −10.1 kcal/mol.",
      },
      {
        title: "Leading the technical work on a team",
        evidence: "Team leader on QuakEscape, and did the computational work and statistics on a 5-person research study.",
      },
      {
        title: "Explaining research to others",
        evidence: "Ran statistical support sessions for student researchers, and was invited back to lead a research ethics workshop.",
      },
    ],
  },

  contact: {
    email: "sean.michael.caguiwa@student.ateneo.edu",
    linkedin: "https://www.linkedin.com/in/sean-caguiwa",
    github: "https://github.com/SeanYooo",
    cv: "assets/Caguiwa_CV.pdf",
    cvPreview: "assets/img/cv-preview.webp", // image of page 1, shown before download
  },

  // Shown once at the top of the Projects section.
  projectsNote: "I build my projects with the help of AI coding tools.",

  // kind: "software" shows under Projects, "research" under Research.
  projects: [
    {
      id: "photosynthesis",
      kind: "software",
      title: "PHOTOSYNTHESIS",
      subtitle: "Browser photobooth for school events",
      when: "2025, rebuilt 2026",
      summary:
        "A photobooth that runs in a browser. Guests take six shots, keep four, pick a frame, and get a print-ready strip, plus a moving version on their phone through a QR code.",
      role: "Lead developer on a team of 5. A groupmate designed the frames. I built it with AI coding tools: I decided what it needed to do, prompted the changes, read and tested the output, and fixed what broke.",
      details: [
        "Made for an entrepreneurship class, then adopted by P-VALUE Club.",
        "The next batch at my school ran it at the school's Caravan.",
      ],
      results: ["Turned ₱500 of materials into ₱2,500 in profit, a 500% return", "Used at school events for two years"],
      tools: ["JavaScript", "HTML Canvas", "getUserMedia", "MediaRecorder"],
      links: [
        { label: "Try the live booth", url: "https://seanyooo.github.io/photosynthesisbooth/" },
        { label: "Code on GitHub", url: "https://github.com/SeanYooo/photosynthesisbooth" },
      ],

      // Deeper fields, shown in the popup and the simple view.
      // Architecture details below come from the live site's app.js.
      overview:
        "A photobooth that needs only a laptop, a webcam, and a browser. Guests take a burst of photos, pick their favorites, choose a frame, and leave with a printable photo strip.",
      motivation:
        "We'd used commercial photobooths and wanted one with our own frames and customization. A browser app meant all we needed was a laptop and a webcam. We first built it for an entrepreneurship class as something we could sell.",
      contributions: [
        "Defined the features and the guest flow, from countdown to print, based on how people use booths at events.",
        "Directed the implementation with AI coding tools (Claude Code) and reviewed each change before keeping it. I didn't write most of the code by hand.",
        "Tested the booth by hand on laptops and phones, found bugs (a 1.5-second freeze in the moving strip, mirrored replays, broken QR links), and iterated until they were fixed.",
        "Had the frame picker load small previews instead of about 75 MB of full-size frames, so it opens quickly on event Wi-Fi.",
        "Worked with a groupmate who added the event features: printing, consent before upload, and the idle reset.",
      ],
      architecture: [
        "Single-page app in plain JavaScript, hosted on GitHub Pages. Screens (start, booth, pick photos, pick frame, result) are panels shown one at a time.",
        "The camera opens with getUserMedia, asking for 1920x1080 at 30 fps from the front camera.",
        "Each session takes a burst of 6 shots on a 3, 5, or 10 second countdown. The guest keeps 4.",
        "The strip is drawn on a 1600x4800 canvas: frame base, then each photo cover-cropped into its slot, then the frame overlay on top.",
        "MediaRecorder records a short clip before each shot. The app combines the clips into a 4-second animated strip using canvas.captureStream.",
        "If the guest agrees, the strip and video upload to Cloudinary and a QR code (qrcodejs) links to a page where they can save them on their phone.",
        "Guests can also download or print the strip right away. Countdown ticks and the shutter sound are generated with the Web Audio API.",
      ],
      decisions: [
        {
          title: "Upload only with consent",
          text: "Nothing leaves the laptop until the guest taps to get a QR code. The page tells them anyone with the link can view it.",
        },
        {
          title: "Save the freeze-frame, not a new capture",
          text: "The saved photo comes from the same mirrored frame the guest saw on screen, so it matches the preview exactly.",
        },
        {
          title: "MP4 first, WebM as fallback",
          text: "The recorder prefers H.264 MP4 so the video plays on iPhones, and falls back to WebM elsewhere. Browsers without MediaRecorder still get the photo booth.",
        },
        {
          title: "Built for an unattended booth",
          text: "The result screen resets itself after 60 seconds of no input, with a warning first, and pauses while an upload runs. A clicker or the space bar can trigger the shutter.",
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
      outcomes: [
        "Turned ₱500 of materials into ₱2,500 in profit, a 500% return",
        "Used at school events for two years",
        "Adopted by P-VALUE Club and run by the next batch at the school's Caravan",
      ],
      learned:
        "My job was knowing what it should do, catching what the AI got wrong, and testing it until it held up at a real event. No automated tests yet; that's the next thing I'd add.",
      stack: [
        { name: "JavaScript", use: "The whole app, no framework" },
        { name: "HTML Canvas", use: "Compositing photos into frames, vintage color grading, the replay video" },
        { name: "getUserMedia", use: "Webcam access" },
        { name: "MediaRecorder", use: "Recording clips for the animated strip" },
        { name: "Web Audio API", use: "Countdown and shutter sounds, no audio files" },
        { name: "Cloudinary", use: "Hosting uploaded strips and videos for the QR link" },
        { name: "qrcodejs", use: "Drawing the QR code" },
        { name: "GitHub Pages", use: "Hosting" },
      ],
      facts: [
        { label: "Role", value: "Lead developer (AI-directed)" },
        { label: "Team", value: "5" },
        { label: "Platform", value: "Web browser" },
        { label: "Status", value: "Live" },
      ],
    },
    {
      id: "quakescape",
      kind: "software",
      title: "QuakEscape",
      subtitle: "Disaster evacuation route planner",
      when: "2024",
      summary:
        "An HTML-based app that suggests safer evacuation routes during a disaster, not just the shortest ones.",
      role: "Team leader and lead programmer, on a team of 5.",
      details: [
        "Routes with a modified Dijkstra's algorithm that weighs disaster conditions instead of distance alone.",
        "Another student later borrowed it for the Cavite division science and technology fair, where it placed 2nd. My team didn't enter it ourselves.",
      ],
      results: [],
      tools: ["HTML", "Dijkstra's algorithm"],
      links: [],

      overview:
        "In a disaster, the shortest way out is not always the safest. QuakEscape treats an area as a graph and picks routes that avoid dangerous or crowded paths.",
      motivation:
        "Disaster response matters beyond earthquakes alone. We wanted to see how software could help people find safer evacuation routes.",
      contributions: [
        "Led the team of 5 as team leader and lead programmer.",
        "Worked on the routing logic: a modified Dijkstra's algorithm with disaster-specific costs.",
      ],
      architecture: [
        "The area is modeled as a graph of paths. Map and path data are entered by the user, with the option of using prebuilt evacuation paths from local government units (LGUs).",
        "Dijkstra's algorithm finds the lowest-cost route, where a path's cost includes conditions such as smoke and how many people are in an area, not only its length.",
        // TODO(Sean): exact weighting of the smoke and crowd factors, if the project documents turn up
      ],
      decisions: [
        { title: "Safest path over shortest path", text: "Plain Dijkstra minimizes distance. We changed the edge costs so the algorithm avoids smoke-filled or crowded routes even when they are shorter." },
      ],
      challenges: [],
      outcomes: [
        "Another student later borrowed it for the Cavite division science and technology fair, where it placed 2nd. My team didn't enter it ourselves.",
      ],
      stack: [
        { name: "HTML (web-based)", use: "The app itself" },
        { name: "Dijkstra's algorithm (modified)", use: "Finding the lowest-cost evacuation route with disaster-specific edge costs" },
      ],
      facts: [
        { label: "Role", value: "Team leader, lead programmer" },
        { label: "Team", value: "5" },
        { label: "When", value: "2024" },
        { label: "Platform", value: "Web (HTML)" },
      ],
    },
    {
      id: "tracker",
      kind: "software",
      title: "Student tracker",
      subtitle: "Obsidian plugin for grades, deadlines, and money",
      when: "2026",
      status: "Early release (v0.1.0)",
      summary:
        "A plugin and vault I built for my own semester. It works out my grades, tells me what I need on the final, puts every deadline on one calendar, and shows how much of my allowance I can still spend.",
      role: "Solo project, built with AI coding tools (Claude Code).",
      details: [],
      results: [],
      tools: ["JavaScript", "Obsidian plugin API", "Obsidian Bases", "Node (tests)"],
      links: [{ label: "Code on GitHub", url: "https://github.com/SeanYooo/student-tracker" }],

      overview:
        "A tool for my own academic workflow: grades, deadlines, and money in one place, stored as plain Markdown notes on my own device.",
      motivation:
        "For a while I stopped keeping up. Deadlines slipped, I found out my grades when they were already final, and my allowance disappeared. A Google Sheet helped until it didn't, so I rebuilt it as an Obsidian vault with a plugin that does the math for me.",
      contributions: [
        "Designed the data model: every course, assessment, account, and transaction is a Markdown note with properties, so the data stays readable without the plugin.",
        "Specified the grade rules real syllabi need: earned, projected, and official grades kept apart, and a blank score never counted as zero.",
        "Made it work for other schools: GPA, GWA, QPI, percentages, or a custom scale, with per-course cutoffs.",
        "Kept the calculation engine separate from Obsidian so it could be unit-tested in Node, and checked it with 63 calculation tests and a smoke test that renders every page.",
        "Removed my own data and released it as open source (MIT).",
      ],
      architecture: [
        "Dependency-free Obsidian plugin in plain JavaScript, about 4,200 lines across 8 files. A shell script bundles them into main.js.",
        "Records are Markdown notes with YAML properties. Obsidian Bases show them as tables, and the plugin writes calculated fields (grades, balances) back to the notes.",
        "core.js holds all the formulas and doesn't touch Obsidian APIs, which is why it can run in plain Node for tests.",
        "A what-if calculator simulates estimated scores on a copy of the data, saved in a separate JSON file so it never changes real records.",
        "Also: a deadline calendar, budgets and recurring bills, a review queue for things that need a decision, CSV export, and a setup wizard with sample data.",
      ],
      decisions: [
        { title: "Plain notes as the database", text: "Storing records as Markdown with properties means nothing is locked inside the plugin. If it breaks, the data is still readable." },
        { title: "Engine separate from the UI", text: "Keeping the formulas out of Obsidian code made them testable on their own, which matters when the output is someone's grade." },
      ],
      outcomes: ["63 calculation tests and a 316-check smoke test, all passing", "Public on GitHub under the MIT license"],
      stack: [
        { name: "JavaScript", use: "The whole plugin, no dependencies" },
        { name: "Obsidian plugin API", use: "Pages, commands, and modals" },
        { name: "Obsidian Bases", use: "Tables over the Markdown records" },
        { name: "Node", use: "Running the unit and smoke tests" },
      ],
      facts: [
        { label: "Role", value: "Solo" },
        { label: "Status", value: "v0.1.0, public" },
        { label: "Language", value: "JavaScript" },
        { label: "Tests", value: "63 + smoke test" },
      ],
    },
    {
      id: "site",
      kind: "software",
      title: "This room",
      subtitle: "A 3D portfolio with no framework and no build step",
      when: "2026",
      summary:
        "The desk you came in through. Every object is modeled in code, and the site adjusts its rendering to the device it runs on.",
      role: "I set the direction, picked what to keep or throw out, and reviewed the result. AI coding tools (Claude Code) wrote most of the code.",
      tools: ["JavaScript", "Three.js", "WebGL", "HTML", "CSS"],
      links: [{ label: "Code on GitHub", url: "https://github.com/SeanYooo/portfolio" }],
      overview:
        "The desk you came in through. Every object is modeled in code instead of downloaded, and each one opens a part of my work.",
      motivation:
        "I wanted a portfolio that feels like my desk. The first version was a flat illustration. I dropped it because it felt weak and had it rebuilt in 3D.",
      contributions: [
        "Set the concept: which objects belong on the desk and what each one opens.",
        "Rejected the first 2D version and moved the project to Three.js.",
        "Had every research claim checked against my manuscript and signed forms, and toned down the ones that said too much.",
      ],
      architecture: [
        "One file (content.js) holds the write-ups. The quick read and the 3D popups are both built from it, so they can't disagree.",
        "A raycaster finds the object under the pointer. A list of real buttons mirrors the objects for keyboard and screen reader users.",
        "The site picks one of three quality levels from the graphics chip, then lowers the resolution if frames run slow.",
        "Parts that never move are merged into one mesh when the page loads, and shadows are redrawn only when something moves.",
      ],
      decisions: [
        { title: "A quick read for people in a hurry", text: "A 3D room is a bad way to screen forty applicants. The quick read has the same content on one page and doesn't download the 3D code." },
        { title: "Demos you can touch", text: "Each project has something to try, because a route that changes when you block it explains Dijkstra faster than a paragraph." },
      ],
      outcomes: [
        "Draw calls per frame went from 1,658 to 392 on the lowest quality level after merging parts",
        "Works without the 3D room, by keyboard, and with reduced motion",
      ],
      stack: [
        { name: "Three.js", use: "Rendering, lights, shadows, and effects" },
        { name: "Canvas 2D", use: "Every texture: wood, paper, fabric, the view outside" },
        { name: "Web Audio API", use: "Guitar chords and key clicks, no audio files" },
      ],
      facts: [
        { label: "Role", value: "Solo (AI-directed)" },
        { label: "Platform", value: "Web browser" },
        { label: "Status", value: "Live" },
      ],
    },
    {
      id: "quercetin",
      kind: "research",
      title: "Shallot-derived quercetin as a research candidate for lupus",
      subtitle: "In silico and in vitro study",
      when: "Jan 2025 to Oct 2025",
      summary:
        "A senior high research study on whether quercetin from discarded shallot skin is worth studying for systemic lupus erythematosus (SLE), judged by predicted binding, predicted pharmacokinetics, and lab activity.",
      role: "Five of us worked on it (the competition allows three registered researchers). I did the computational work and the statistics.",
      details: [
        "Docked quercetin against seven SLE-related proteins in AutoDock Vina.",
        "Predicted drug-likeness, ADME, toxicity risk, and activity with SwissADME, Osiris, and PASS.",
        "Ran the statistics in Jamovi.",
      ],
      results: [
        "Strongest predicted binding: S100A8 at −10.1 kcal/mol; KEAP1 and NRF2 at −9.5 kcal/mol each",
        "Fresh shallot skin extract: 92.78% inhibition of protein denaturation, vs 89.00% for diclofenac sodium",
        "1st Place, Division Science and Technology Fair 2025, Life Science (Cavite Province)",
      ],
      // Big numbers shown in the research popup's "Table 1".
      highlights: [
        { value: "−10.1", unit: "kcal/mol", label: "Predicted binding energy with S100A8 (docking)" },
        { value: "−9.5", unit: "kcal/mol", label: "Predicted binding energy with KEAP1 and NRF2" },
        { value: "92.78%", unit: "", label: "Protein-denaturation inhibition, fresh skin extract (diclofenac sodium: 89.00%)" },
        { value: "1st", unit: "", label: "Division Science and Technology Fair 2025, Life Science" },
      ],
      tools: ["AutoDock Vina", "PyMOL", "SwissADME", "Osiris", "PASS", "HPLC data", "Jamovi"],
      links: [], // TODO(Sean): host the poster or abstract if you're willing (RESEARCH-VERIFIED.md Q8)

      question:
        "Could quercetin from shallots be a research candidate for SLE, judged by its predicted binding, predicted pharmacokinetics, and laboratory activity?",
      overview:
        "SLE has no cure, and the drugs that manage it are expensive and have long-term side effects. Shallots (Allium ascalonicum) are grown here in volume and their skins are thrown away, even though that is where the flavonoids concentrate. We asked whether quercetin from that discarded tissue is worth studying further.",
      motivation:
        "We wanted to pair two kinds of evidence: computer predictions of how quercetin behaves as a drug, and lab measurements of what the shallot extracts actually do.",
      contributions: [
        "Ran the molecular docking: prepared ligands from PubChem, converted them to PDBQT in PyMOL, and docked them in AutoDock Vina against seven SLE-related proteins.",
        "Ran the ADME, drug-likeness, toxicity, and activity predictions (SwissADME, Osiris, PASS) and organized the outputs.",
        "Shaped the research question from the literature review and argued for pairing computational prediction with wet-lab validation.",
        "Assisted with sample preparation and ethanolic extraction at the CvSU lab, observed the HPLC runs (operated by facility staff), and interpreted the HPLC data.",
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
          text: "Every prediction was benchmarked against prednisone, and the assay against diclofenac sodium, so the numbers mean something relative to drugs already in use.",
        },
      ],
      // TODO(Sean): a real challenge (docking setup, stats, lab), see RESEARCH-VERIFIED.md Q5 and Q6
      outcomes: [
        "Docking: strongest predicted binding to S100A8 (−10.1 kcal/mol), an inflammatory marker linked to lupus activity, and to KEAP1 and NRF2 (−9.5 kcal/mol each), which regulate the oxidative-stress response.",
        "Predicted pharmacokinetics suited an oral drug: high GI absorption, no blood-brain barrier penetration, no P-gp efflux, zero Lipinski violations, and passes on the Ghose, Veber, Egan, and Muegge filters.",
        "PASS predicted higher antioxidant activity for quercetin than prednisone (t(16) = 6.38, p < .001). This compares predicted scores, not measured activity.",
        "Lab: fresh shallot skin extract inhibited protein denaturation by 92.78%, above the 89.00% of diclofenac sodium. HPLC found the highest quercetin concentration in the same tissue.",
      ],
      // Competition poster (Canva, Oct 2025), compressed for the web.
      poster: {
        thumb: "assets/research/poster-small.webp",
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
        { target: "NRF2", value: -9.5, why: "Master regulator of antioxidant genes" },
        { target: "IL-22", value: -8.4, why: "Cytokine linked to tissue damage in lupus nephritis" },
        { target: "BCL-6", value: -8.2, why: "Drives germinal-center and autoantibody production" },
        { target: "MCL-1", value: -8.2, why: "Keeps autoreactive immune cells alive" },
        { target: "IL-21", value: -8.1, why: "Cytokine driving autoantibody output" },
      ],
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
        "Mentored by Dr. Hosea DL. Matel, PhD, Head and Director of the Makapuno Research and Development, Innovation and Resource Center, Cavite State University. Research adviser: Ceejay P. Isaac.",
      facts: [
        { label: "My part", value: "Docking, predictions, statistics" },
        { label: "Team", value: "5 (3 registered)" },
        { label: "When", value: "Jan to Oct 2025" },
        { label: "Lab", value: "CvSU Makapuno RDIRC" },
      ],
    },
  ],

  // Off-the-clock section. Facts only from Sean's interview.
  music: {
    title: "Off the clock",
    intro: "Outside class, I play music.",
    items: [
      { label: "Instruments", text: "Electric guitar, acoustic guitar, and bass." },
      { label: "Church", text: "I play in a band at church." },
      { label: "On my own", text: "Rock, post-hardcore, emo, and OPM." },
    ],
  },

  // Skills, grouped by area. Every item has a level, and every level is
  // backed by something on this site or in Sean's documents:
  //   deep    = did it hands-on on real work, more than once, and can explain it
  //   applied = used it in a real project or study
  //   course  = learned it in class; no project to show yet
  // Items can also be plain strings (treated as "applied").
  skillLevels: [
    { key: "deep", label: "Strongest", text: "Did it hands-on on real work and can explain it in depth" },
    { key: "applied", label: "Used in a project", text: "Applied in a project or study on this site" },
    { key: "course", label: "Coursework", text: "Learned in class, no project to show yet" },
  ],
  skills: [
    {
      group: "Computational drug discovery",
      from: "Quercetin study, 2025",
      items: [
        { name: "Molecular docking in AutoDock Vina", level: "deep", note: "7 protein targets" },
        { name: "ADME and drug-likeness prediction in SwissADME", level: "deep", note: "Lipinski, Veber, Egan and others" },
        { name: "Ligand prep and pose inspection in PyMOL", level: "applied" },
        { name: "Toxicity and activity prediction (Osiris, PASS)", level: "applied" },
        { name: "Pulling compound structures from PubChem", level: "applied" },
      ],
    },
    {
      group: "Statistics and data analysis",
      from: "Both research studies, P-VALUE club",
      items: [
        { name: "Jamovi", level: "deep", note: "one-way ANOVA, Tukey post-hoc, t-tests" },
        { name: "Excel Analysis ToolPak", level: "applied", note: "one-way ANOVA" },
        { name: "Image-based color analysis in ImageJ", level: "applied" },
        { name: "Teaching statistics to student researchers", level: "applied" },
      ],
    },
    {
      group: "AI-assisted development",
      from: "Every project on this site",
      note: "I make the technical calls and check the result. The AI writes most of the code.",
      items: [
        { name: "Directing builds with Claude Code, from spec to shipped app", level: "deep" },
        { name: "Reviewing, testing and debugging AI-written code", level: "deep" },
        { name: "Prompting and iterating until a feature holds up in use", level: "deep" },
        { name: "Splitting big tasks across agents and subagents", level: "applied", note: "this site" },
        { name: "Context management and handoff notes across parallel threads", level: "applied", note: "this site" },
      ],
    },
    {
      group: "Software and web",
      from: "PHOTOSYNTHESIS, Student Tracker, this site",
      items: [
        { name: "JavaScript, HTML, CSS", level: "applied" },
        { name: "Browser media APIs (Canvas, getUserMedia, MediaRecorder)", level: "applied" },
        { name: "Obsidian plugin API", level: "applied" },
        { name: "Unit and smoke tests in Node", level: "applied" },
        { name: "Three.js and WebGL", level: "applied", note: "this site" },
        { name: "Git, GitHub, GitHub Pages", level: "applied" },
      ],
    },
    {
      group: "Programming and databases",
      from: "Ateneo coursework",
      items: [
        { name: "Python", level: "course" },
        { name: "NumPy and Matplotlib", level: "course", note: "Math 10" },
        { name: "Java", level: "course" },
        { name: "SQL and MySQL", level: "course" },
        { name: "Lisp", level: "course" },
      ],
    },
    {
      group: "Algorithms and math",
      from: "QuakEscape, coursework",
      items: [
        { name: "Dijkstra's shortest path with custom edge costs", level: "applied" },
        { name: "Graph theory", level: "course" },
      ],
    },
    {
      group: "Lab methods",
      from: "Quercetin study (2025), Piñafilm study (2023)",
      items: [
        { name: "Acid-base titration", level: "applied", note: "titratable acidity" },
        { name: "pH meter and Brix refractometer", level: "applied" },
        { name: "Pectin extraction and edible film casting", level: "applied" },
        { name: "Sample prep and ethanolic extraction", level: "applied", note: "assisted" },
        { name: "Spectrophotometry on a microplate reader", level: "applied", note: "protein denaturation assay, 660 nm" },
        { name: "HPLC data interpretation", level: "applied", note: "observed the runs, analyzed the peaks" },
      ],
    },
    {
      group: "Robotics",
      from: "Tirona Robotics Club",
      items: [
        { name: "Arduino, mBlock and mBot2", level: "applied" },
        { name: "PID line-following", level: "applied" },
        { name: "Sensor-driven control", level: "applied" },
      ],
    },
  ],

  experience: [
    {
      role: "Member",
      org: "Google Developer Groups on Campus, Loyola",
      when: "2026 to present",
      details: ["Attend community events, including DevFest Manila 2026 After Hours."],
    },
    {
      role: "Secretary, Executive Committee",
      org: "P-VALUE Research Club (senior high)",
      when: "Jun 2025 to Mar 2026",
      details: [
        "Was in charge of QATAME (Quality Assurance, Technical Assistance, Monitoring, and Evaluation): ran the statistical support and research guidance sessions and handled participant feedback.",
        "The club's QATAME sessions and other workshops, which our committee led and facilitated, trained about 1,000 students.",
      ],
      skills: ["Statistical support", "Research guidance", "Program coordination", "Feedback evaluation"],
    },
    {
      role: "Resource speaker",
      org: "P-VALUE Research Club",
      when: null,
      details: ["Invited back to lead a workshop for student researchers on research ethics compliance and the new student research manual."],
      skills: ["Workshop facilitation", "Research ethics"],
    },
    {
      role: "Auditor",
      org: "Tirona Robotics Club",
      when: "2023 to 2025",
      details: ["Worked on mBot2 projects with sensor-driven control and PID line-following."],
      skills: ["mBot2", "mBlock", "Arduino", "PID control", "Sensors"],
    },
  ],

  awards: [
    "DOST-SEI S&T Undergraduate Scholar (national science scholarship, Department of Science and Technology)",
    "Jose P. Rizal Academic Scholar",
    "Valedictorian, STEM, Emiliano Tria Tirona Memorial National Integrated High School (Rank 1 of 981)",
    "SDO Cavite Province Excellence Awardee",
  ],
};
