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
    // The first lines a visitor reads, in the room and in the quick read.
    hero: "I'm a first-year CS student at Ateneo working toward bioinformatics, looking for an internship or a lab to learn in.",
    heroSmall: ["DOST-SEI Scholar", "Valedictorian, Rank 1 of 981"],
    about: [
      "I'm a first-year Computer Science student at Ateneo, from Cavite. I picked CS because my interests in biology, chemistry, and math seemed to meet there.",
      "In senior high I wanted to work in a lab. Then I ran molecular docking for a research project and saw that chemistry and biology could be modeled on a computer. That's the work I want to keep doing.",
      "Outside class I play guitar and bass. I play in a band at church, and on my own I play rock, post-hardcore, emo, and OPM.",
    ],
    // Three things worth opening first. `route` opens the popup on the desk,
    // `project` is the matching card in the quick read, `short` is the
    // one-line version for phones.
    proof: [
      { big: "1st place", text: "at the division science fair, for a lupus study where I did the docking and statistics", short: "at the division science fair", route: "research", project: "quercetin" },
      { big: "2 years", text: "of school events with a photobooth my team built", short: "of events with our photobooth", route: "project/photosynthesis", project: "photosynthesis" },
      { big: "63 tests", text: "on the calculations in my open-source student tracker", short: "on my open-source student tracker", route: "project/tracker", project: "tracker" },
    ],
  },

  contact: {
    email: "sean.michael.caguiwa@student.ateneo.edu",
    linkedin: "https://www.linkedin.com/in/sean-caguiwa",
    github: "https://github.com/SeanYooo",
    cv: "assets/Caguiwa_CV.pdf",
    cvPreview: "assets/img/cv-preview.webp", // image of page 1, shown before download
  },

  // The opening of the front page. `before` shows until the shallot is peeled,
  // `after` once it is. The numbers come from `assay` in the shallot study.
  peel: {
    before: { title: "This is the part people throw away.", text: "Shallot skin. In senior high, my team tested whether it was worth keeping." },
    after: { title: "The skin scored highest.", text: "In one lab assay, fresh skin extract prevented 92.78% of protein denaturation. Diclofenac sodium, the drug we compared against, prevented 89.00%. That makes it worth studying further. It doesn't make it a treatment." },
  },

  // How I use AI, said once: at the top of Projects on the front page, and in
  // the laptop's and the notebooks' popups in the room.
  projectsNote: "I build with AI coding tools, and they write most of the code. I decide what to make, set the rules, test it, and fix what breaks.",

  // kind: "software" shows under Projects, "research" under Research.
  // Every project starts with the short version, the same in both views:
  //   pitch    what it is, in a sentence or two
  //   part     what I did
  //   outcome  what came of it (leave out if there is nothing to claim)
  //   built    the main tools
  //   note     something a reader should know, set apart from the outcome
  //   short    one fact for the label on the desk
  //   why      a line or two from `motivation`, for the notebook's left page
  // The fields after `links` fill "How I built it".
  projects: [
    {
      id: "photosynthesis",
      kind: "software",
      title: "PHOTOSYNTHESIS",
      subtitle: "Browser photobooth for school events",
      when: "2025, rebuilt 2026",
      short: "Two years of school events",
      pitch: "A photobooth that only needs a laptop and a webcam. Take six shots, keep four, pick a frame, and print the strip or save it by QR code.",
      part: "I led development on a team of 5: I set the features and tested it by hand on laptops and phones. A groupmate designed the frames, and another added printing, upload consent, and the idle reset.",
      outcome: "Used at school events for two years and adopted by P-VALUE Club. It also turned ₱500 of materials into ₱2,500 in profit.",
      built: "JavaScript, Canvas, getUserMedia, MediaRecorder",
      links: [
        { label: "Try the live booth", url: "https://seanyooo.github.io/photosynthesisbooth/" },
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
        { name: "Cloudinary", use: "Hosting uploaded strips and videos for the QR link" },
        { name: "qrcodejs", use: "Drawing the QR code" },
        { name: "GitHub Pages", use: "Hosting" },
      ],
    },
    {
      id: "tracker",
      kind: "software",
      title: "Student tracker",
      subtitle: "Obsidian plugin for grades, deadlines, and money",
      when: "2026",
      short: "63 calculation tests",
      pitch: "I kept finding out my grades when they were already final. This Obsidian plugin tells me what I need on the final exam while I can still do something about it.",
      part: "Solo. I designed the data model, set the grade rules, and kept the formulas separate so they could be tested.",
      outcome: "v0.1.0, open source (MIT), with 63 passing tests on the calculations",
      built: "JavaScript, Obsidian API, Node",
      links: [{ label: "Code on GitHub", url: "https://github.com/SeanYooo/student-tracker" }],
      why: "A Google Sheet helped until it didn't, so I rebuilt it as an Obsidian vault with a plugin that does the math for me.",

      motivation:
        "For a while I stopped keeping up. Deadlines slipped, I found out my grades when they were already final, and my allowance disappeared. A Google Sheet helped until it didn't, so I rebuilt it as an Obsidian vault with a plugin that does the math for me.",
      contributions: [
        "Built it with AI coding tools, which wrote most of the code. I made the design decisions below and tested the result.",
        "Designed the data model: every course, assessment, account, and transaction is a Markdown note with properties, so the data stays readable without the plugin.",
        "Specified the grade rules real syllabi need: earned, projected, and official grades kept apart, and a blank score never counted as zero.",
        "Made it work for other schools: GPA, GWA, QPI, percentages, or a custom scale, with per-course cutoffs.",
        "Kept the calculation engine separate from Obsidian so it could be unit-tested in Node, and checked it with 63 calculation tests and a 316-check smoke test that renders every page.",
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
      stack: [
        { name: "JavaScript", use: "The whole plugin, no dependencies" },
        { name: "Obsidian plugin API", use: "Pages, commands, and modals" },
        { name: "Obsidian Bases", use: "Tables over the Markdown records" },
        { name: "Node", use: "Running the unit and smoke tests" },
      ],
    },
    {
      id: "site",
      kind: "software",
      title: "This room",
      subtitle: "A 3D portfolio with no framework and no build step",
      when: "2026",
      short: "3D, no framework",
      pitch: "My desk, modeled in code. Everything on it opens something I made or did.",
      part: "Solo. I chose what belongs on the desk, set the direction, and reviewed the result.",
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
        "One file (content.js) holds the write-ups. The front page and the 3D popups are both built from it, so they can't disagree.",
        "A raycaster finds the object under the pointer. A list of real buttons mirrors the objects for keyboard and screen reader users.",
        "The site picks one of three quality levels from the graphics chip, then lowers the resolution if frames run slow.",
        "Parts that never move are merged into one mesh when the page loads, and shadows are redrawn only when something moves. That cut draw calls per frame from 1,658 to 392 on the lowest quality level.",
      ],
      decisions: [
        { title: "One page first, the room second", text: "A 3D room is a bad way to screen forty applicants. The front page has the same content and doesn't download the 3D code." },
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
      kind: "research",
      title: "Shallot-derived quercetin as a research candidate for lupus",
      subtitle: "In silico and in vitro study",
      when: "Jan 2025 to Oct 2025",
      pitch: "People throw shallot skin away. We asked whether the quercetin in it is worth studying further for lupus.",
      part: "Docking, predictions, and statistics on a team of 5. I also ran the microplate spectrophotometer, assisted with extraction, and interpreted the HPLC data.",
      outcome: "1st Place, Division Science and Technology Fair 2025, Life Science (Cavite Province). Strongest predicted binding: S100A8, −10.1 kcal/mol. In one test-tube assay, fresh skin extract inhibited protein denaturation by 92.78%, against 89.00% for diclofenac sodium.",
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
        "Docking: strongest predicted binding to S100A8 (−10.1 kcal/mol), an inflammatory marker linked to lupus activity, and to KEAP1 and NRF2 (−9.5 kcal/mol each), which regulate the oxidative-stress response.",
        "Predicted pharmacokinetics suited an oral drug: high GI absorption, no blood-brain barrier penetration, no P-gp efflux, zero Lipinski violations, and passes on the Ghose, Veber, Egan, and Muegge filters.",
        "PASS predicted higher antioxidant activity for quercetin than prednisone (t(16) = 6.38, p < .001). This compares predicted scores, not measured activity.",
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
    },
  ],

  // Off-the-clock section. Facts only from Sean's interview.
  music: {
    intro: "Outside class, I play music.",
    items: [
      { label: "Instruments", text: "Electric guitar, acoustic guitar, and bass." },
      { label: "Church", text: "I play in a band at church." },
      { label: "On my own", text: "Rock, post-hardcore, emo, and OPM." },
    ],
  },

  // Skills in five groups. The group names are also the book titles on the
  // shelf, so keep them short. `note` says where the skills come from.
  skills: [
    {
      group: "Software",
      note: "Used in my projects",
      items: ["JavaScript, HTML, CSS", "Canvas and browser media APIs", "Three.js", "Obsidian plugin API", "Node tests", "Git and GitHub"],
    },
    {
      group: "From class",
      note: "Coursework",
      items: ["Python (NumPy, Matplotlib)", "Java", "SQL (MySQL)", "Lisp", "Graph theory"],
    },
    {
      group: "Computational research",
      note: "Used in the shallot study",
      items: ["Molecular docking in AutoDock Vina", "PyMOL", "SwissADME, Osiris, PASS", "Jamovi (ANOVA, Tukey, t-test)"],
    },
    {
      group: "Lab and robotics",
      note: "From research studies and the robotics club",
      items: ["Microplate spectrophotometry", "Ethanolic extraction (assisted)", "HPLC data interpretation (observed the runs)", "Acid-base titration", "pH and Brix readings", "Film casting", "Arduino, mBlock, mBot2", "PID line-following"],
    },
    {
      group: "How I work with AI",
      text: "I decide what to build, review and test the output, and fix what breaks. The AI writes most of the code.",
    },
  ],

  // One line each: the role, where, and what I did there.
  experience: [
    { role: "Secretary, Executive Committee", org: "P-VALUE Research Club (senior high)", when: "Jun 2025 to Mar 2026", line: "Ran the statistical support and research guidance sessions. Workshops our committee led trained about 1,000 students." },
    { role: "Resource speaker", org: "P-VALUE Research Club", line: "Invited back to lead a workshop on research ethics compliance and the new student research manual." },
    { role: "Auditor", org: "Tirona Robotics Club", when: "2023 to 2025", line: "Worked on mBot2 projects with sensor-driven control and PID line-following." },
    { role: "Member", org: "Google Developer Groups on Campus, Loyola", when: "2026 to present", line: "Attend community events, including DevFest Manila 2026 After Hours." },
  ],

  awards: [
    { name: "DOST-SEI S&T Undergraduate Scholar", text: "National science scholarship, Department of Science and Technology" },
    { name: "Jose P. Rizal Academic Scholar" },
    { name: "Valedictorian, STEM", text: "Emiliano Tria Tirona Memorial National Integrated High School, Rank 1 of 981" },
    { name: "SDO Cavite Province Excellence Awardee" },
  ],
};
