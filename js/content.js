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
    // Each strength points to something on this site that backs it up.
    strengths: [
      {
        title: "Shipping things people use",
        evidence: "PHOTOSYNTHESIS sold around 50 and was used by more than 100 people over two years, then a school club adopted it.",
      },
      {
        title: "Computational modeling",
        evidence: "Docking in AutoDock Vina found quercetin binds S100A8 at −10.1 kcal/mol and KEAP1/NRF2 at −9.5 kcal/mol.",
      },
      {
        title: "Leading the technical work on a team",
        evidence: "Lead programmer on PHOTOSYNTHESIS and QuakEscape, and computational lead on a 5-person research team.",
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
    // TODO: confirm this is your GitHub username
    github: "https://github.com/seanyooo",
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
      subtitle: "Browser photobooth",
      when: null, // TODO(Sean): year it was first built and used
      summary:
        "A photobooth that runs in the browser. It takes photos with the webcam and places them into designed frames.",
      role: "Built the whole site as lead programmer, on a team of 5. A groupmate designed the frames.",
      details: [
        "Made for an entrepreneurship class, then adopted by P-VALUE Club.",
        "The next batch at my school ran it at the school's Caravan.",
      ],
      results: ["Around 50 sold", "More than 100 people used it over two years"],
      tools: ["JavaScript", "HTML Canvas", "getUserMedia"],
      links: [{ label: "Try the live booth", url: "https://seanyooo.github.io/photosynthesisbooth/" }],
      // TODO(Sean): add the GitHub repo link if it's public, and a screenshot (no faces without consent)

      // Deeper fields, shown in the popup and the simple view.
      // Architecture details below come from the live site's app.js.
      overview:
        "A photobooth that needs only a laptop, a webcam, and a browser. Guests take a burst of photos, pick their favorites, choose a frame, and leave with a printable photo strip.",
      motivation:
        "We built it for an entrepreneurship class as something we could sell. P-VALUE Club later adopted it and ran it at the school's Caravan.",
      // TODO(Sean): add a line on why a browser booth instead of renting one, if that was the reason
      contributions: [
        "Built the whole web app as lead programmer on a team of 5.",
        "Wrote the capture, photo selection, frame compositing, print, and share flow.",
        "Built the frame system: each frame has a base layer and an overlay, and photos are drawn between them. A groupmate designed the frames.",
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
        "Around 50 sold",
        "More than 100 people used it over two years",
        "Adopted by P-VALUE Club and run by the next batch at the school's Caravan",
      ],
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
        { label: "Role", value: "Lead programmer" },
        { label: "Team", value: "5" },
        { label: "Platform", value: "Web browser" },
        { label: "Status", value: "Live" },
      ],
    },
    {
      id: "quakescape",
      kind: "software",
      title: "QuakEscape",
      subtitle: "Earthquake evacuation route app",
      when: "2024",
      summary:
        "A mobile app for planning earthquake evacuation routes ahead of time and finding one in real time.",
      role: "Team leader and lead programmer.",
      details: [
        "Computes evacuation paths with a modified Dijkstra's algorithm using custom parameters.",
        "Another student later borrowed it for the Cavite division science and technology fair, where it placed 2nd. My team didn't enter it ourselves.",
      ],
      results: [],
      tools: ["Dijkstra's algorithm"], // TODO(Sean): add language and platform
      links: [], // TODO(Sean): repo link, demo video, or screenshots

      overview:
        "During an earthquake, people need a safe way out quickly. QuakEscape plans evacuation routes ahead of time and can find one in real time.",
      // TODO(Sean): motivation. Why did your team pick earthquakes and evacuation?
      contributions: [
        "Led the team as team leader and lead programmer.",
        "Implemented the routing with a modified Dijkstra's algorithm using custom parameters.",
      ],
      architecture: [
        "Mobile app with two modes: pre-planned routes and real-time routing.",
        "The area is treated as a graph, and a modified Dijkstra's algorithm computes the evacuation path.",
        // TODO(Sean): what the custom parameters are (e.g. what makes a path cost more), where the map data came from, and what the app ran on
      ],
      decisions: [
        // TODO(Sean): why Dijkstra, and what you changed about it
      ],
      challenges: [], // TODO(Sean): what was hard
      outcomes: [
        "Another student later borrowed it for the Cavite division science and technology fair, where it placed 2nd. My team didn't enter it ourselves.",
      ],
      stack: [
        { name: "Dijkstra's algorithm (modified)", use: "Computing evacuation routes" },
        // TODO(Sean): language, framework, map or data source
      ],
      facts: [
        { label: "Role", value: "Team leader, lead programmer" },
        { label: "When", value: "2024" },
        { label: "Platform", value: "Mobile app" },
        // TODO(Sean): team size
      ],
    },
    {
      id: "tracker",
      kind: "software",
      title: "Student tracker",
      subtitle: "Obsidian vault and plugin",
      when: null,
      status: "In progress",
      summary:
        "An Obsidian vault with a custom plugin for tracking courses, grades, a calendar, and finances. A public version is in progress.",
      role: "Solo project.",
      details: [],
      results: [],
      tools: ["Obsidian"], // TODO(Sean): plugin language
      links: [],

      overview:
        "One place to track my courses, grades, calendar, and finances, built inside Obsidian.",
      // TODO(Sean): motivation in your words (what wasn't working before)
      contributions: [
        "Solo project. I'm building the vault and a custom plugin, vibecoded with AI tools.",
        "Working on a public version others can use.",
      ],
      architecture: [
        "An Obsidian vault holds the notes. A custom plugin adds tracking for courses, grades, a calendar, and finances.",
        // TODO(Sean): plugin language, how data is stored (frontmatter? JSON?), main views
      ],
      outcomes: [],
      stack: [
        { name: "Obsidian", use: "Notes and the plugin host" },
        // TODO(Sean): plugin language (TypeScript or JavaScript?)
      ],
      facts: [
        { label: "Role", value: "Solo" },
        { label: "Status", value: "In progress" },
        { label: "Platform", value: "Obsidian plugin" },
      ],
    },
    {
      id: "quercetin",
      kind: "research",
      title: "Shallot-derived quercetin for lupus",
      subtitle: "In silico and in vitro study",
      when: "Jan 2025 to Oct 2025",
      summary:
        "A senior high research project on whether quercetin from shallots could help treat systemic lupus erythematosus (SLE). We combined lab extraction with computational modeling.",
      role: "Computational research lead on a team of 5. I also directed lab workflows, statistical analysis, and documentation.",
      details: [
        "Ran molecular docking against lupus-related protein targets.",
        "Predicted the ADMET profile (how a drug is absorbed, distributed, metabolized, excreted, and how toxic it is).",
        "Measured active compounds with HPLC.",
      ],
      results: [
        "Binding affinity of −10.1 kcal/mol with S100A8 and −9.5 kcal/mol with KEAP1/NRF2",
        "High predicted GI absorption, passed 5 oral drug-likeness filters, no predicted P-gp efflux",
        // TODO(Sean): name the assay
        "Fresh shallot skin extract showed 92.78% anti-inflammatory inhibition, vs 89.00% for an NSAID control",
        "Won at the division science fair and advanced to the Regional Science and Technology Fair",
      ],
      // Big numbers shown as tiles in the desk's research view. Same facts as `results`.
      highlights: [
        { value: "−10.1", unit: "kcal/mol", label: "Binding affinity with S100A8" },
        { value: "−9.5", unit: "kcal/mol", label: "Binding affinity with KEAP1/NRF2" },
        { value: "92.78%", unit: "", label: "Anti-inflammatory inhibition (NSAID control: 89.00%)" },
        { value: "Regionals", unit: "", label: "Advanced from the division science fair" },
      ],
      tools: ["AutoDock Vina", "PyMOL", "SwissADME", "HPLC", "Jamovi"],
      links: [], // TODO(Sean): paper, poster, or abstract link if one can be shared

      overview:
        "SLE is an autoimmune disease that causes chronic inflammation. We tested whether quercetin from shallots could work as a potential treatment, using both computer models and lab tests.",
      // TODO(Sean): motivation. Why lupus, and why shallots?
      contributions: [
        "Led the computational side of a 5-person team.",
        "Ran molecular docking in AutoDock Vina and inspected the results in PyMOL.",
        "Predicted the ADMET profile in SwissADME.",
        "Directed lab workflows, ran the statistical analysis in Jamovi, and handled documentation.",
      ],
      architecture: [
        "Lab: extracted quercetin from shallots and quantified active compounds with HPLC.",
        "Docking: AutoDock Vina scored how strongly quercetin binds to lupus-related targets (S100A8, KEAP1/NRF2). PyMOL was used to view the poses.",
        "ADMET: SwissADME predicted absorption, drug-likeness, and P-gp efflux.",
        "In vitro: shallot extracts were tested for anti-inflammatory inhibition against an NSAID control.",
        "Statistics: results were analyzed in Jamovi.",
        // TODO(Sean): name the assay, and the statistical tests used
      ],
      decisions: [
        {
          title: "Pair computer predictions with lab tests",
          text: "Docking and ADMET show whether quercetin could bind its targets and be absorbed as a drug. The lab extraction and assay check whether the shallot extract actually shows anti-inflammatory activity.",
        },
      ],
      // TODO(Sean): challenges. What was hard (docking setup, lab work, stats)?
      outcomes: [
        "Binding affinity of −10.1 kcal/mol with S100A8 and −9.5 kcal/mol with KEAP1/NRF2",
        "High predicted GI absorption, passed 5 oral drug-likeness filters, no predicted P-gp efflux",
        "Fresh shallot skin was the most potent extract: 92.78% anti-inflammatory inhibition, vs 89.00% for an NSAID control",
        "Won at the division science fair and advanced to the Regional Science and Technology Fair",
      ],
      stack: [
        { name: "AutoDock Vina", use: "Molecular docking and binding affinity scores" },
        { name: "PyMOL", use: "Viewing protein-ligand poses" },
        { name: "SwissADME", use: "ADMET and drug-likeness prediction" },
        { name: "HPLC", use: "Quantifying active compounds in the extracts" },
        { name: "Jamovi", use: "Statistical analysis" },
      ],
      learned:
        "Running docking showed me I could model chemistry and biology with code. That was the turning point that led me to Computer Science.",
      facts: [
        { label: "Role", value: "Computational research lead" },
        { label: "Team", value: "5" },
        { label: "When", value: "Jan to Oct 2025" },
        { label: "Level", value: "Senior high research" },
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

  // Only skills a project or activity backs up. `from` says where.
  skills: [
    { group: "Web", items: ["JavaScript", "HTML", "CSS", "Canvas API", "getUserMedia"], from: "PHOTOSYNTHESIS" },
    { group: "Computational research", items: ["Molecular docking (AutoDock Vina)", "PyMOL", "ADMET prediction (SwissADME)", "Statistics in Jamovi"], from: "Quercetin study" },
    { group: "Lab", items: ["HPLC"], from: "Quercetin study" },
    { group: "Algorithms", items: ["Dijkstra's shortest path"], from: "QuakEscape" },
    { group: "Robotics", items: ["Arduino", "mBlock", "PID line-following"], from: "Tirona Robotics Club" },
    { group: "Coursework", items: ["Python", "Java", "SQL"], from: "School classes" },
  ],

  experience: [
    { role: "Member", org: "Google Developer Groups on Campus, Loyola", when: "2026 to present", details: [] }, // TODO(Sean): any GDG events, study jams, or projects to list
    {
      role: "Secretary, Executive Committee",
      org: "P-VALUE Research Club (senior high)",
      when: "Jun 2025 to Mar 2026",
      details: [
        "Ran QATAME-based (Quality Assurance, Technical Assistance, Monitoring, and Evaluation) statistical support sessions and research guidance.",
        // TODO: add "reaching about 1,000 students" once confirmed
      ],
      skills: ["Statistical support", "Research guidance"],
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
    "DOST-SEI S&T Undergraduate Scholar",
    "Jose P. Rizal Academic Scholar",
    "Valedictorian, STEM, Emiliano Tria Tirona Memorial National Integrated High School (Rank 1 of 981)",
    "SDO Cavite Province Excellence Awardee",
  ],
};
