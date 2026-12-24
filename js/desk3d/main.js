/*
 * main.js: the 3D desk
 * --------------------
 * 1. Quality tier: pick how much rendering work this device can afford.
 * 2. Renderer + post-processing: ambient occlusion (GTAO), color grade, bloom.
 * 3. Scene: room, lights, and every model from models.js.
 * 4. Picking: a Raycaster finds which object is under the mouse or finger.
 * 5. Inspect: clicking an object moves the camera toward it and opens a
 *    centered popup whose look depends on the object (inspect.js).
 * 6. Navigation: openRoute() opens what a #/ link names (boot.js calls it
 *    for header links, number keys and Back/Forward). A popup adds exactly
 *    one history entry, and closing it takes that entry away again.
 * 7. Accessibility: a list of real buttons mirrors the 3D objects, so
 *    keyboard and screen reader users get the same actions.
 *
 * boot.js imports this file and calls start(). Opened straight from disk the
 * browser blocks modules, and boot.js shows the quick read instead.
 */
import * as THREE from "../vendor/three.bundle.min.js";
import { GTAOPass, UnrealBloomPass, ShaderPass } from "../vendor/three.bundle.min.js";
import * as M from "./models.js";
import * as T from "./textures.js";
import * as I from "./inspect.js";
import * as A from "./audio.js";
import * as P from "./perf.js";

const C = window.CONTENT;
const h = window.Render.h;
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const deg = THREE.MathUtils.degToRad;

/* ---------------- what each object does ----------------
 * key:   which popup to open (see inspect.build)
 * place: [x, y, z, turn in degrees]. The desk top is y = 0 and the mat is a
 *        little higher, so things lying on the mat start at MAT.
 * react: a small reaction when clicked (sound, animation)
 * tag:   the paper label it wears until the visitor's first click
 *
 * The desk has three groups. On the mat, "start here": laptop, CV, phone and
 * name card. Left: the research and its award. Right: the project notebooks. */
const MAT = M.MAT_H, SHELF = M.WINDOW.z + 0.85;
const notebook = (id, title, sub) => () => M.notebook({ title, sub, color: T.PROJECT_COLORS[id] });
const OBJECTS = [
  { id: "laptop", key: "projects", label: "Projects", aria: "MacBook: projects", make: M.laptop, place: [0.4, MAT, -1.25, 0], scale: 1.2, react: () => A.typing(8) },
  { id: "ipad", key: "research", label: "Research", tag: "Research", aria: "iPad: research", make: M.ipad, place: [-4.1, 0, -1.8, 14], react: A.tap },
  { id: "shallot", key: "research", label: "Research: the shallot study", aria: "Shallots and petri dish: research", make: M.shallotResearch, place: [-4.2, 0, 1.4, 30], scale: 0.92, react: A.tap },
  { id: "nb-photo", key: "project:photosynthesis", label: "PHOTOSYNTHESIS", aria: "Notebook: PHOTOSYNTHESIS project", make: notebook("photosynthesis", "PHOTOSYNTHESIS", "photobooth"), place: [4.75, 0, 1.6, -4], scale: 0.9, react: A.page },
  { id: "nb-quake", key: "project:quakescape", label: "QuakEscape", aria: "Notebook: QuakEscape project", make: notebook("quakescape", "QuakEscape", "evacuation times"), place: [7.15, 0, -1.65, 5], scale: 0.9, react: () => { A.page(); tremor(0.6); } },
  { id: "nb-tracker", key: "project:tracker", label: "Student tracker", aria: "Notebook: student tracker project", make: notebook("tracker", "Student Tracker", "Obsidian plugin"), place: [7.15, 0, 1.65, 4], scale: 0.9, react: A.page },
  { id: "cork", key: "project:quakescape", label: "QuakEscape: the route demo", aria: "Corkboard: QuakEscape route map", make: M.corkboard, place: [6.3, 1.27, -4.12, 0], react: A.paper },
  { id: "strip", key: "project:photosynthesis", photo: true, label: "Photo strip", aria: "Photo strip: PHOTOSYNTHESIS photobooth", make: M.photoStrip, place: [4.75, 0, -1.35, 10], scale: 0.9, react: () => { flash(); A.click(); } },
  { id: "cv", key: "cv", label: "CV", tag: "CV", aria: "Printed CV: preview and download", make: () => M.paperStack(T.cvPaper(C.profile.name)), place: [1.4, MAT, 1.8, -4], scale: 0.85, react: A.paper },
  { id: "phone", key: "contact", label: "Contact", tag: "Contact", aria: "Phone: contact me", make: M.phone, place: [-1.5, MAT, 1.4, 8], scale: 1.15, react: A.tap },
  { id: "cert", key: "awards", label: "Awards", aria: "Certificate and medal: awards and organizations", make: M.certificateWithMedal, place: [-7.05, 0, 1.2, 6], scale: 0.9, react: A.paper },
  { id: "namecard", key: "about", label: "About me", aria: "Name card: about me", make: M.nameCard, place: [-0.6, 0, 3.57, -2], scale: 0.9, react: A.paper },
  { id: "guitar", key: "music", label: "Music", aria: "Acoustic guitar: music", make: M.guitar, place: [10.9, M.FLOOR_Y, 0.2, -24], react: strum },
  { id: "books", key: "skills", label: "Skills", aria: "Books on the shelf: skills", make: () => M.skillBooks(C.skills.map((s) => s.group)), place: [0.6, 4.66, SHELF, 0], scale: 0.74, react: A.page },
  { id: "strat", key: "music", label: "Music", aria: "Electric guitar: music", make: M.strat, place: [-10.6, M.FLOOR_Y, -1.8, 4], react: strum },
];
function strum(o) { A.chord(); o.obj.userData.strum(time); }
/** One short fact for the hover label. Only projects have one (content.js). */
const factOf = (o) => (C.projects.find((p) => "project:" + p.id === o.key) || {}).short || "";
// Which object the camera flies to for each section.
const SECTION_OBJECT = { about: "namecard", projects: "laptop", research: "ipad", skills: "books", awards: "cert", cv: "cv", contact: "phone", music: "guitar" };
const firstWith = (key) => OBJECTS.find((o) => o.key === key);
const sectionOf = (key) => (key.startsWith("project:") ? "projects" : key);

/* ---------------- quality tier ----------------
 * high: ambient occlusion (AO) at half resolution, bloom, both shadow maps.
 * mid: the same without bloom, at a lower resolution.
 * low: no AO (fake blob shadows instead), smaller buffers, sun shadow only,
 *      frame rate capped at 30 when nothing is moving.
 * The starting tier comes from the graphics chip the browser reports, the
 * screen and the memory. While running, the resolution scales down (and back
 * up) with the measured frame time, and the tier drops if that isn't enough.
 * The look (room, lighting, animations) is the same on every tier. */
// ?q=high|mid|low forces a tier (handy for testing) and turns off adapting.
const forcedTier = new URLSearchParams(location.search).get("q") || "";
const GPU = P.gpuInfo();
const gpuKind = P.gpuClass(GPU.renderer);
function pickTier() {
  if (Object.hasOwn(TIERS_KEYS, forcedTier)) return forcedTier;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 4;
  if (gpuKind === "soft" || gpuKind === "weak" || mem <= 2 || cores <= 2) return "low";
  // Phones and tablets: recent ones (Apple GPU, Adreno 7xx, Mali-G7x) get
  // mid, so they keep ambient occlusion; everything else starts on low.
  if (coarse) return gpuKind === "strong" && mem >= 4 ? "mid" : "low";
  if (mem <= 4 || gpuKind === "modest") return "mid";
  return gpuKind === "ok" && Math.min(screen.width, screen.height) < 700 ? "mid" : "high";
}
const TIERS_KEYS = { high: 1, mid: 1, low: 1 };
// dpr: the sharpest it renders; minDpr: how far adaptive resolution may go.
// shadowHz: how often shadows of idly swaying things (curtain, leaves, the
// drifting sun) are redrawn. Anything the visitor moves redraws them at once.
const TIERS = {
  high: { dpr: 1.75, minDpr: 1.2, ao: true, bloom: true, shadow: 2048, lampShadow: true, shadowHz: 30, fpsCap: 0 },
  mid: { dpr: 1.5, minDpr: 1, ao: true, bloom: false, shadow: 2048, lampShadow: true, shadowHz: 20, fpsCap: 0 },
  low: { dpr: 1.25, minDpr: 0.85, ao: false, bloom: false, shadow: 1024, lampShadow: false, shadowHz: 10, fpsCap: 30 },
};

/* ---------------- color grade (runs in linear light, before tone mapping) */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    lift: { value: new THREE.Vector3(0.01, 0.005, 0.0) },
    gamma: { value: new THREE.Vector3(1.0, 1.0, 1.02) },
    gain: { value: new THREE.Vector3(1.03, 1.0, 0.96) },
    sat: { value: 1.06 },
    vig: { value: 0.34 },
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 lift, gamma, gain; uniform float sat, vig; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb;
      float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat);   // saturation
      x = gain * (x + lift * (1.0 - min(x, 1.0)));                             // warm lift / gain
      x = pow(max(x, 0.0), 1.0 / gamma);
      vec2 d = vUv - .5; x *= 1.0 - vig * dot(d, d) * 2.0;                     // soft vignette
      gl_FragColor = vec4(x, c.a);
    }`,
};

/** A miniature, very rough copy of the room, rendered once into an
 *  environment map: only its colors and bright spots matter. */
function warmEnvironment() {
  const env = new THREE.Scene();
  const basic = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 16, 30), new THREE.MeshBasicMaterial({ color: "#7A5A42", side: THREE.BackSide })));
  const panel = (w, hh, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), mat); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(30, 16, basic("#E3C59C", 0.9), 0, 0, -14.9);       // back wall
  panel(30, 30, basic("#F1E2C8", 0.8), 0, 7.9, 0);          // ceiling
  panel(30, 30, basic("#4A2E1E", 0.8), 0, -7.9, 0);         // floor
  panel(6, 7, basic("#FFD08A", 7), -8, 3, -14.5);           // the window, glowing
  panel(1.2, 1.2, basic("#FFC37E", 10), -6, 2, -6);         // the lamp
  panel(10, 6, basic("#FFF0DC", 1.4), 6, 4, 14.5);          // light from the room behind the camera
  return env;
}

/* ======================= setup ======================= */
const deskEl = document.getElementById("desk");
let time = 0;   // seconds of animation shown so far; stands still while the room is hidden
let tremor = () => {}, flash = () => {};

function webglAvailable() {
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch (_) { return false; }
}

/** Called by boot.js. Resolves with the few functions the rest of the page
 *  needs once the first frame is on screen, or rejects so boot.js can show
 *  the quick read instead. */
export async function start(boot) {
  if (!webglAvailable()) throw new Error("WebGL 2 is not available");
  // Canvas textures need the web fonts loaded first, or book titles would
  // draw in a fallback font. Wait at most 2.5 s, then go anyway. A font that
  // fails to download must not stop the room, hence allSettled.
  const fonts = Promise.allSettled(["700 40px Fraunces", "500 20px Inter", "600 40px Caveat"].map((f) => document.fonts.load(f)));
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);
  return new Promise((ready, failed) => {
    init(boot, ready, failed).catch(failed);
  });
}

async function init(boot, ready, failed) {
  const SECTIONS = boot.SECTIONS;
  let tierName = pickTier();
  let tier = TIERS[tierName];

  /* ----- DOM shell ----- */
  const canvasWrap = h("div", { class: "d3__canvas" });
  const label = h("div", { class: "d3__label", "aria-hidden": "true" });
  const loader = deskEl.querySelector(".d3__loader") || h("div", { class: "d3__loader", role: "status" }, h("span", { class: "d3__spinner" }), "Setting up the desk…");
  const list = h("ul", { class: "d3__a11y", "aria-label": "Objects on the desk" });
  const flashEl = h("div", { class: "d3__flash", "aria-hidden": "true" });
  deskEl.append(canvasWrap, label, loader, list, flashEl);

  /* ----- renderer ----- */
  // outputBufferType: render into a half-float buffer so the effects work on
  // real HDR light values. three.js then applies tone mapping + sRGB at the
  // end of the effect chain by itself.
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", outputBufferType: THREE.HalfFloatType });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Tone mapping squeezes bright light (the sun patch) into displayable range
  // the way a camera does, instead of clipping to flat white.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Shadows are redrawn only when something moved (see the render loop):
  // redrawing both shadow maps every frame was a third of all draw calls.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  canvasWrap.append(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  T.setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#E6C79C");
  // Reflections on metal, glass, and varnish come from a tiny stand-in of
  // this room (see warmEnvironment): a bright golden window on the left, a
  // warm lamp, cream walls, a dark wood floor. A neutral studio environment
  // made the laptop and brass reflect grey light that isn't in the scene.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(warmEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.42;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  /* ----- lights ----- */
  // Warm low sun from behind the window. The wall around the window casts
  // shadows, so only light through the opening reaches the desk.
  const sun = new THREE.DirectionalLight("#FFB061", 6.4);
  sun.position.set(-13, 13, -18);
  sun.target.position.set(1, 0, 1);
  sun.castShadow = true;
  // Wide enough for the floor at the far left and right: whatever lies outside
  // the shadow map counts as sunlit and would glow orange.
  sun.shadow.mapSize.set(tier.shadow * 1.5, tier.shadow);
  Object.assign(sun.shadow.camera, { left: -30, right: 26, top: 16, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  // Sky/ground light: a cool sky color keeps shadows blue-ish instead of
  // muddy brown, which is what real golden-hour shadows look like.
  // Kept fairly low so the sun patch and the lamp pool read as the key
  // lights, with real falloff into the corners (the warm still-life look).
  scene.add(new THREE.HemisphereLight("#BFC9DA", "#7A4A2E", 0.7));
  // Fill light from the room behind the camera. The sun is behind the laptop,
  // so this is what lights its front, and the right side of the desk.
  const fill = new THREE.DirectionalLight("#FFE2C0", 0.75); fill.position.set(3, 10, 14); scene.add(fill);

  /* ----- models ----- */
  // Building everything takes about half a second. After every 25 ms of it,
  // hand control back to the browser so the loading spinner keeps turning and
  // the page still reacts. If anything throws, start() rejects as usual.
  let sliceStart = performance.now();
  async function breathe() {
    if (performance.now() - sliceStart < 25) return;
    await new Promise((r) => setTimeout(r));
    sliceStart = performance.now();
  }
  for (const make of [M.room, M.floor, M.desk, M.curtain, M.dust]) { scene.add(make()); await breathe(); }
  const decor = {};
  const placeDecor = (name, obj, x, y, z, r = 0, s = 1) => { obj.position.set(x, y, z); obj.rotation.y = deg(r); obj.scale.setScalar(s); scene.add(obj); decor[name] = obj; return obj; };
  // Every item has its own footprint on the desk, so nothing clips into
  // anything else (checked with ?debug, mesh by mesh).
  placeDecor("mug", M.mug(), 3.4, 0.05, -3.35);
  // Lamp in the back-left corner. Its arm points along its local +x, so a
  // -40 degree turn aims it toward the front-right: the shade hangs over the
  // back-left of the desk, clear of the window sill, the wall and the iPad.
  placeDecor("lamp", M.lamp(), -7.75, 0, -3.3, -40, 0.8);
  const lampLight = decor.lamp.userData.light;
  placeDecor("pencils", M.pencilCup(), -7.6, 0, -1.1);
  // Off the desk: a plant on the sunny window sill.
  placeDecor("plant", M.plant(), -3.4, 2.59, -3.76, 0, 0.66);
  // Room details: fairy lights under the shelf, and a wall clock that shows
  // the visitor's real time.
  scene.add(M.stringLights(-0.1, 7.3, 4.28, M.WINDOW.z + 1.72));
  placeDecor("clock", M.wallClock(), 9.4, 6.0, -4.2);
  await breathe();
  // Bake static parts of the room and decor into fewer meshes (perf.js).
  let mergedAway = 0;
  for (const c of [...scene.children]) if (!c.isLight) { mergedAway += P.mergeStatic(c); await breathe(); }

  const pickables = [];
  const byId = {};
  const box = new THREE.Box3(), tmp = new THREE.Vector3();
  /** Where an object's label hangs: just above its far edge, so the label
   *  doesn't cover the object itself. */
  const labelSpot = (obj) => { box.setFromObject(obj); return new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.06, box.min.z); };
  for (const o of OBJECTS) {
    const obj = o.make();
    const [x, y, z, turn] = o.place;
    if (o.id === "guitar" || o.id === "strat") {
      // Both guitars sit on floor stands: the acoustic right of the desk, the
      // electric left of it, under the window. Each stand is built to fit its
      // guitar and reports where the guitar goes (mount.pos, in stand space)
      // and how far it leans back. "YXZ" order = lean back first, then turn
      // the whole guitar + stand to face the room.
      const stand = M.guitarStand(obj.userData.standFit);
      stand.position.set(x, y, z); stand.rotation.y = deg(turn);
      scene.add(stand);
      const { pos, lean } = stand.userData.mount;
      obj.position.copy(pos).applyAxisAngle(new THREE.Vector3(0, 1, 0), deg(turn)).add(stand.position);
      obj.rotation.order = "YXZ"; obj.rotation.set(-lean, deg(turn), 0);
    } else {
      obj.position.set(x, y, z);
      obj.rotation.y = deg(turn);
      if (o.id === "cork") obj.rotation.x = deg(-6);   // bottom edge on the desk, top on the wall
      if (o.scale) obj.scale.setScalar(o.scale);
    }
    mergedAway += P.mergeStatic(obj);
    o.obj = obj; o.home = { pos: obj.position.clone(), turn: obj.rotation.y }; o.spot = labelSpot(obj); o.hover = 0; o.mats = new Set();
    obj.traverse((m) => {
      if (!m.isMesh || m.userData.isBlob) return;
      m.userData.owner = o; pickables.push(m);
      [].concat(m.material).forEach((mat) => { if (mat.emissive) { o.mats.add(mat); mat.userData.baseEmissive = mat.emissive.clone(); } });
    });
    byId[o.id] = o;
    scene.add(obj);
    await breathe();
  }
  // Hidden toys: no popup, just a reaction.
  const TOYS = [
    { obj: decor.lamp, label: "Lamp", act: () => { decor.lamp.userData.toggle(); renderer.shadowMap.needsUpdate = true; A.click(); } },
    { obj: decor.mug, label: "Coffee", act: () => { decor.mug.userData.puff(); A.tap(); } },
    { obj: decor.plant, label: "Plant", act: () => { decor.plant.userData.rustle(); A.paper(); } },
    { obj: decor.pencils, label: "Pencils", act: A.tap },
  ];
  for (const t of TOYS) t.spot = labelSpot(t.obj);
  for (const t of TOYS) t.obj.traverse((m) => { if (m.isMesh && !m.userData.isBlob) { m.userData.toy = t; pickables.push(m); } });

  // Everything that animates by itself registers userData.update.
  const updaters = [];
  scene.traverse((o) => { if (o.userData.update) updaters.push(o.userData.update); });
  // Things the AO pass must not see: glass, glowing dust, steam.
  const aoHidden = [];
  scene.traverse((o) => {
    const mat = o.material;
    if (o.isSprite || o.userData.isGlass || (mat && !Array.isArray(mat) && mat.transparent && mat.blending === THREE.AdditiveBlending)) aoHidden.push(o);
  });
  const blobs = [];
  scene.traverse((o) => { if (o.userData.isBlob) blobs.push(o); });

  // ?debug exposes the scene for layout checks from the dev tools console.
  if (new URLSearchParams(location.search).has("debug")) window.__desk = { THREE, scene, OBJECTS, decor, camera, renderer, gpu: GPU, gpuKind, get tier() { return tierName; }, get dpr() { return renderer.getPixelRatio(); }, get mergedAway() { return mergedAway; }, get loop() { return { busy, ao: gtao.enabled, focusAmt, drag: !!drag, pan: panX - smPan, quake, sm: [smX, smY], shown: shownFocus === focusTarget, rendered: renders }; } };

  /* ----- post-processing ----- */
  // Plain objects work as passes: setEffects calls render() on each in order.
  const hideForAO = { needsSwap: false, cache: [], render() { this.cache.length = 0; for (const o of aoHidden) if (o.visible) { o.visible = false; this.cache.push(o); } } };
  const showAfterAO = { needsSwap: false, render() { for (const o of hideForAO.cache) o.visible = true; } };
  const gtao = new GTAOPass(scene, camera, 512, 512);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.9;
  gtao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 0.8, distanceFallOff: 1.0, scale: 1.2, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 16 });
  const grade = new ShaderPass(GradeShader);
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.16, 0.4, 1.6);

  let dprScale = 1;   // adaptive resolution, 1 = the tier's full sharpness
  const targetDpr = () => Math.max(Math.min(window.devicePixelRatio, tier.dpr) * dprScale, Math.min(window.devicePixelRatio, tier.minDpr));
  function applyTier() {
    tier = TIERS[tierName];
    dprScale = 1;
    renderer.setPixelRatio(targetDpr());
    renderer.shadowMap.needsUpdate = true;
    // During X-ray the ambient occlusion stays off, whatever the new tier is.
    gtao.enabled = hideForAO.enabled = showAfterAO.enabled = tier.ao && !scene.overrideMaterial;
    bloom.enabled = tier.bloom;
    for (const b of blobs) b.visible = !tier.ao;
    // The lamp's soft shadows cost a second shadow map: mid and high only.
    lampLight.castShadow = tier.lampShadow;
    renderer.setEffects([hideForAO, gtao, showAfterAO, grade, bloom]);
    resize();
  }
  function setDprScale(k) {
    dprScale = k;
    renderer.setPixelRatio(targetDpr());
    resize();
  }

  /* ----- camera framing ----- */
  // Look at the desk from the front and above. Distance comes from the
  // screen's aspect ratio so the desk always fits. Phones and tablets held
  // upright come closer, to the laptop and the tablet with the window and the
  // shelf behind them, and can drag sideways to look around.
  const VIEWS = {
    wide: { lookAt: new THREE.Vector3(0.4, 1.4, -0.8), dir: new THREE.Vector3(0, 0.6, 0.8).normalize() },
    tall: { lookAt: new THREE.Vector3(-0.1, 1.45, -0.8), dir: new THREE.Vector3(0, 0.64, 0.77).normalize() },
  };
  // Asked of the window, not the canvas: with the header and the intro taking
  // their share, a phone's canvas is often wider than it is tall. The same
  // question as in desk.css, where such screens leave dragging to us.
  const upright = window.matchMedia("(max-width: 900px) and (orientation: portrait)");
  let lookAt = VIEWS.wide.lookAt, viewDir = VIEWS.wide.dir;
  let baseDist = 20, panX = 0, panLimit = 0, portrait = false;

  function resize() {
    const w = deskEl.clientWidth, hh = deskEl.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    const pr = renderer.getPixelRatio();
    gtao.setSize((w * pr) / 2, (hh * pr) / 2);   // half resolution looks the same and costs a third
    camera.aspect = w / hh;
    portrait = upright.matches || camera.aspect < 0.9;
    ({ lookAt, dir: viewDir } = portrait ? VIEWS.tall : VIEWS.wide);
    camera.fov = portrait ? 44 : 30;
    const halfWidth = portrait ? 5.3 : 11.6;
    const tanHalf = Math.tan(deg(camera.fov / 2));
    // Wide, short windows are limited by height: the shelf and clock must fit.
    baseDist = Math.max(halfWidth / (tanHalf * camera.aspect), portrait ? 7.2 : 6.75 / tanHalf);
    panLimit = portrait ? 6.2 : 0;
    panX = THREE.MathUtils.clamp(panX, -panLimit, panLimit);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(deskEl);
  applyTier();

  /* ----- pointer: hover, click, drag ----- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null, focused = null, drag = null;
  const mouse = { x: 0, y: 0 };
  const el = renderer.domElement;

  function pick(clientX, clientY) {
    const r = el.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (!hit) return null;
    return hit.object.userData.owner || hit.object.userData.toy || null;
  }
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width - 0.5;
    mouse.y = (e.clientY - r.top) / r.height - 0.5;
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      panX = THREE.MathUtils.clamp(drag.pan - (dx / r.width) * 11, -panLimit, panLimit);
      return;
    }
    if (e.pointerType === "mouse") setHovered(pick(e.clientX, e.clientY));
  });
  el.addEventListener("pointerleave", () => setHovered(null));
  el.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, pan: panX, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (_) {}   // so letting go outside the canvas still ends the drag
  });
  el.addEventListener("lostpointercapture", () => { drag = null; });
  let dragged = false;
  el.addEventListener("pointerup", () => { dragged = !!(drag && drag.moved); drag = null; });
  // Open on "click", not "pointerup": on touch screens the browser sends a
  // click right after the finger lifts, aimed at whatever is under it then.
  // Opening the popup on pointerup put the popup's backdrop under the finger,
  // and that click closed it again straight away.
  el.addEventListener("click", (e) => {
    if (dragged) { dragged = false; e.stopPropagation(); return; }   // looking around isn't a click
    const o = pick(e.clientX, e.clientY);
    if (!o) return;
    if (o.act) o.act(); else activate(o);
  });
  el.addEventListener("pointercancel", () => { drag = null; });
  function setHovered(o) {
    if (o === hovered) return;
    hovered = o;
    el.style.cursor = o ? "pointer" : "";
  }

  /* ----- hidden details ----- */
  // Picking up the QuakEscape notebook shakes the desk a little.
  let quake = 0;
  tremor = (amount = 1) => { if (!reduceMotion.matches) quake = Math.max(quake, amount); };
  flash = () => {
    if (reduceMotion.matches) return;
    flashEl.classList.remove("is-on"); void flashEl.offsetWidth; flashEl.classList.add("is-on");
  };

  /* ======================= inspect popup ======================= */
  const dialog = document.getElementById("panel");
  const dTitle = document.getElementById("panel-title");
  const dBar = dialog.querySelector(".inspect__bar");
  const dBody = dialog.querySelector(".inspect__body");
  const dCard = dialog.querySelector(".inspect__card");
  const dFoot = dialog.querySelector(".inspect__foot");
  const dLive = document.getElementById("panel-live");
  // Previous/next goes round these. Music is an aside (see boot.js).
  const ORDER = SECTIONS.filter((s) => !s.aside);
  let current = null, returnFocus = null, focusTarget = null, closing = false, closeTimer = 0;

  function activate(o, opts) {
    o.react && o.react(o);
    openKey(o.key, o, opts);
  }

  /** "research" or "project:quakescape", from a link. False if there's no such thing. */
  function openRoute(key, opts = {}) {
    const p = key.startsWith("project:") && C.projects.find((x) => "project:" + x.id === key);
    if (p && p.kind === "research-code") opts = { ...opts, at: ".lab__after" };   // the follow-up sits further down the same page
    if (p && (p.kind === "research" || p.kind === "research-code")) key = "research";
    const o = Object.hasOwn(SECTION_OBJECT, key) ? byId[SECTION_OBJECT[key]] : p && firstWith(key);
    if (o) activate(o, opts);
    // A project without its own object on the desk opens in the laptop.
    else if (p) activate(byId.laptop, { ...opts, select: p.id });
    return !!(o || p);
  }

  /* ----- history -----
   * `entries` is how many history entries the open popup stands on. Opening
   * adds one, so Back closes the popup and stays on the site. Closing with the
   * button goes back over it, so it never lies around as a dead step. Each
   * entry remembers its own number, which is how Forward and a reload find
   * their way. */
  let entries = 0;
  const bareUrl = () => location.pathname + location.search;
  function enterHistory(url, added) {
    const known = history.state && history.state.popup;
    if (known) entries = known;                  // stepping between popups, Forward, or a reload
    else if (added) entries += 1;                // the browser made the entry: a typed address
    else {
      // A deep link sits on the visitor's first entry. Make that one the room.
      if (location.hash.startsWith("#/")) history.replaceState(null, "", bareUrl());
      history.pushState({ popup: 1 }, "", url);
      entries = 1;
      return;
    }
    history.replaceState({ popup: entries }, "", url);
  }
  function leaveHistory() {
    const n = entries;
    entries = 0;
    if (n && location.hash.startsWith("#/")) history.go(-n);
  }

  /** Show a popup. opts: opener (gets the focus back), added (see above),
   *  select (which project the laptop shows), at (what to scroll to). */
  function openKey(key, o, opts = {}) {
    hideTags();
    clearTimeout(closeTimer); closing = false; dialog.classList.remove("is-closing");
    enterHistory("#/" + (opts.select ? "project/" + opts.select : key.replace("project:", "project/")), opts.added);
    const built = I.build(key, {
      strip: o.photo ? o.obj.userData.stripCanvas : null,   // the strip on the desk, maybe the visitor's own
      select: opts.select,
      onSelect: (id) => history.replaceState(history.state, "", "#/project/" + id),
      xray,
    });
    const wasOpen = dialog.open;
    const hadFocus = wasOpen && (dBody.contains(document.activeElement) || dBar.contains(document.activeElement));
    dialog.dataset.skin = built.skin;
    dTitle.textContent = built.title;
    dBar.replaceChildren(...[built.bar].filter(Boolean));
    dBody.replaceChildren(built.node);
    current = { key, idx: ORDER.findIndex((s) => s.key === sectionOf(key)), o };
    dFoot.hidden = current.idx < 0;
    if (!dFoot.hidden) {
      dPrev.textContent = "Previous: " + beside(-1).label;
      dNext.textContent = "Next: " + beside(1).label;
    }
    focusTarget = o;
    // The card flies out of (and later back into) the object on screen.
    setOrigin(o);
    if (wasOpen) {
      // Switching sections inside the popup: a quick swap animation.
      dCard.classList.remove("is-swap"); void dCard.offsetWidth; dCard.classList.add("is-swap");
      // What had the focus may just have been replaced: hand it to the title.
      if (hadFocus || document.activeElement === document.body) dTitle.focus({ preventScroll: true });
      else dLive.textContent = built.title;
    } else {
      returnFocus = opts.opener || document.activeElement;
      dCard.classList.remove("is-swap");
      dialog.showModal();
      dTitle.focus({ preventScroll: true });
      A.open();
    }
    // Start at the top. Only now: a closed dialog ignores this, and gets its
    // old scroll position back when it opens.
    const at = opts.at && dBody.querySelector(opts.at);
    // Added up along the offset chain, not measured from the two boxes: the
    // card is scaled by its opening animation while this runs, which would
    // shrink any distance read off the screen.
    const chain = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    const align = () => { dBody.scrollTop = chain(at) - chain(dBody) - 14; };
    if (!at) dBody.scrollTop = 0;
    else {
      align();
      // A demo above it lands later and is taller than the space held for it,
      // so line it up again then (render.js says when), unless the visitor has
      // already started scrolling.
      let mine = true;
      const stop = () => { mine = false; };
      dBody.addEventListener("wheel", stop, { once: true, passive: true });
      dBody.addEventListener("touchstart", stop, { once: true, passive: true });
      const again = () => { if (mine && dialog.open) align(); };
      document.addEventListener("demo:mounted", again);
      setTimeout(() => { again(); document.removeEventListener("demo:mounted", again); }, 2500);
    }
  }

  const dPrev = dialog.querySelector("[data-prev]"), dNext = dialog.querySelector("[data-next]");
  /** The popup before (-1) or after (1) this one, as { label, o }. Notebooks go
   *  to the next notebook first, and past the last one to the next section. */
  const NOTEBOOKS = C.projects.map((p) => ({ label: p.title, o: firstWith("project:" + p.id) })).filter((n) => n.o);
  function beside(dir) {
    const at = NOTEBOOKS.findIndex((n) => n.o.key === current.key);
    if (at >= 0 && NOTEBOOKS[at + dir]) return NOTEBOOKS[at + dir];
    const s = ORDER[(current.idx + dir + ORDER.length) % ORDER.length];
    return { label: s.label, o: byId[SECTION_OBJECT[s.key]] };
  }
  function step(dir) {
    if (closing || !current || current.idx < 0) return;
    const { o } = beside(dir);
    A.page();
    openKey(o.key, o);
  }
  dPrev.addEventListener("click", () => step(-1));
  dNext.addEventListener("click", () => step(1));

  // Where the object is on screen, as an offset from the screen center.
  // CSS uses it so the card grows out of the object and shrinks back into it.
  function setOrigin(o) {
    box.setFromObject(o.obj); box.getCenter(tmp).project(camera);
    const r = el.getBoundingClientRect();
    const x = r.left + ((tmp.x + 1) / 2) * r.width - window.innerWidth / 2;
    const y = r.top + ((1 - tmp.y) / 2) * r.height - window.innerHeight / 2;
    dialog.style.setProperty("--fx", Math.round(x) + "px");
    dialog.style.setProperty("--fy", Math.round(y) + "px");
  }

  // Animated close: play the CSS exit animation, then really close.
  function closeDialog() {
    if (!dialog.open || closing) return;
    closing = true;
    leaveHistory();
    if (current) setOrigin(current.o);
    dialog.classList.add("is-closing");
    closeTimer = setTimeout(() => { dialog.close(); dialog.classList.remove("is-closing"); closing = false; }, reduceMotion.matches ? 0 : 230);
  }
  dialog.querySelector(".inspect__close").addEventListener("click", closeDialog);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeDialog(); });   // Esc
  // A click on the backdrop lands on the <dialog> itself, outside its card. It
  // has to start there too: selecting text and letting go outside isn't one.
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => { pressedOutside = e.target === dialog; });
  dialog.addEventListener("click", (e) => { if (e.target === dialog && pressedOutside) closeDialog(); });
  // On the document, because a click on plain text leaves the focus on the page
  // itself. Alt or Cmd with an arrow is the browser's own Back and Forward.
  document.addEventListener("keydown", (e) => {
    if (!dialog.open || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [role=tablist]")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    // The focus starts on the title, which doesn't scroll, so pass these on.
    const page = dBody.clientHeight * 0.85;
    const by = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, " ": page }[e.key];
    if (by && (e.target === dTitle || e.target === document.body)) {
      e.preventDefault();
      const box = [dBody.querySelector(".os__pane"), dBody].find((x) => x && x.scrollHeight > x.clientHeight + 1);
      if (box) box.scrollBy({ top: by });
    }
  });
  dialog.addEventListener("close", () => {
    leaveHistory();
    focusTarget = null; current = null;
    dBody.replaceChildren(); dBar.replaceChildren();
    if (returnFocus && returnFocus !== document.body && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
  });

  // Browser Back while a popup is open: put the object back.
  window.addEventListener("popstate", () => { if (dialog.open && !location.hash.startsWith("#/")) closeDialog(); });

  /* ----- what you make in a demo shows up on the desk ----- */
  document.addEventListener("demo:route", (e) => { byId.cork.obj.userData.setRoute(e.detail); wake(); });
  document.addEventListener("demo:booth", (e) => {
    byId.strip.obj.userData.setStrip(e.detail.canvas);
    const clipped = dBody.querySelector(".nb__strip canvas");   // the copy in the open notebook
    if (clipped) clipped.getContext("2d").drawImage(e.detail.canvas, 0, 0, clipped.width, clipped.height);
    wake();
  });

  /* ----- X-ray: the room as the graphics card sees it ----- */
  const wires = new THREE.MeshBasicMaterial({ color: "#F6B655", wireframe: true, transparent: true, opacity: 0.35 });
  const xrayNote = h("div", { class: "d3__xray", role: "status", hidden: "" });
  deskEl.append(xrayNote);
  function xray(on = true) {
    if (on && dialog.open) dialog.close();
    scene.overrideMaterial = on ? wires : null;
    scene.background.set(on ? "#1B1410" : "#E6C79C");
    for (const o of aoHidden) o.visible = !on;
    const fx = !on && tier.ao;
    gtao.enabled = hideForAO.enabled = showAfterAO.enabled = fx;
    xrayNote.hidden = !on;
    if (on) {
      let tris = 0, meshes = 0;
      scene.traverse((m) => { if (m.isMesh && m.visible) { meshes++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      const back = h("button", { type: "button", class: "btn btn--small btn--primary" }, "Put the paint back");
      back.addEventListener("click", () => xray(false));
      xrayNote.replaceChildren(h("p", null, h("strong", null, Math.round(tris).toLocaleString("en") + " triangles"), ` in ${meshes} meshes, all built in code. Your device is on the ${tierName} quality level.`), back);
      setTimeout(() => back.focus());   // after the popup has handed focus back
    }
    wake();
  }

  /* ----- paper tags: what the main things are -----
   * They show until the first click, tap or key press, then leave for good.
   * Decoration only: the buttons below say the same to screen readers. */
  const tags = OBJECTS.filter((o) => o.tag).map((o) => ({ o, el: h("div", { class: "d3__tag", "aria-hidden": "true" }, h("span", null, o.tag)) }));
  deskEl.append(...tags.map((t) => t.el));
  function hideTags() {
    for (const { el: tag } of tags) tag.classList.remove("is-on");
    tags.length = 0;
  }
  document.addEventListener("click", hideTags, { once: true });
  document.addEventListener("keydown", hideTags, { once: true });

  /* ----- keyboard / screen reader mirror ----- */
  // One button per popup: the shallot opens the same one as the iPad, so it
  // would only be a second stop for the Tab key.
  for (const o of OBJECTS.filter((x) => x === firstWith(x.key))) {
    const b = h("button", { type: "button", class: "d3__btn" }, o.aria);
    b.addEventListener("focus", () => { focused = o; });
    b.addEventListener("blur", () => { if (focused === o) focused = null; });
    b.addEventListener("click", () => activate(o));
    list.append(h("li", null, b));
  }
  const soundBtn = document.getElementById("sound-btn");
  function paintSound() {
    soundBtn.setAttribute("aria-pressed", String(A.isOn()));
    soundBtn.title = A.isOn() ? "Sound is on" : "Sound is off";
  }
  soundBtn.addEventListener("click", () => { A.setOn(!A.isOn()); if (A.isOn()) A.chord(); paintSound(); });
  // Browsers only allow audio after a click, so a saved "on" waits for one.
  // A first click on the sound button itself is left to the button.
  if (A.savedPreference()) document.addEventListener("pointerdown", (e) => { if (!A.isOn() && !e.target.closest("#sound-btn")) { A.setOn(true); paintSound(); } }, { once: true });
  paintSound();

  /* ----- a lost graphics context (driver reset, too many tabs) ----- */
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    entries = 0;   // keep the #/ address, so the quick read opens at the same section
    if (dialog.open) dialog.close();
    A.pause();
    boot.fallback(new Error("WebGL context lost"));
  });

  /* ======================= render loop ======================= */
  const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
  const focusPos = new THREE.Vector3(), focusLook = new THREE.Vector3();
  const hoverColor = new THREE.Color("#FFB070");
  let smX = 0, smY = 0, smPan = 0, focusAmt = 0, first = true, nextStill = 0;
  const adapt = !Object.hasOwn(TIERS_KEYS, forcedTier);
  let renders = 0, awake = false;
  function wake() { awake = true; }   // something changed: draw at least one more frame
  let busy = true, lastRender = 0, lastShadow = 0, shownFocus = null, prevDrawn = 0;
  let winTime = 0, winFrames = 0, lastAdapt = 0, downSteps = 0;

  /** Adaptive quality: every ~2 s of rendering, compare the average frame
   *  interval with what this tier should reach: 60 fps, or the screen's own
   *  rate if that is slower. Too slow: render fewer pixels, then drop a tier.
   *  Steady again: win the pixels back. A frame can never be shorter than the
   *  screen's interval, so "steady" is the best sign of spare power there is.
   *  If winning back turns out too slow it steps down again, and after four
   *  steps down it stays put instead of going back and forth. */
  function adaptQuality(now) {
    // Gaps over a second are pauses (tab switch, popup), not slow frames. A
    // shorter hitch counts for 100 ms at most, so one of them can't make the
    // whole average look slow and cost sharpness.
    if (prevDrawn && now - prevDrawn < 1000) { winTime += Math.min(now - prevDrawn, 100); winFrames++; }
    prevDrawn = now;
    if (!adapt || winFrames < 8 || winTime < 2500) return;
    const avg = winTime / winFrames;
    winTime = 0; winFrames = 0;
    const goal = Math.max(1000 / (tier.fpsCap || 60), Math.min(screenInterval, 34));
    if (avg > goal * (tier.fpsCap ? 1.3 : 1.11)) {
      downSteps++;
      const minScale = tier.minDpr / Math.min(window.devicePixelRatio, tier.dpr);
      if (dprScale - 0.15 >= minScale - 0.001) setDprScale(dprScale - 0.15);
      else if (tierName !== "low") { tierName = tierName === "high" ? "mid" : "low"; applyTier(); }
      deskEl.dataset.tier = tierName;
      lastAdapt = now;
    } else if (avg < goal * 1.05 && dprScale < 1 && downSteps < 4 && now - lastAdapt > 4000) {
      setDprScale(Math.min(1, dprScale + 0.1));
      lastAdapt = now;
    }
  }

  let lastTime = 0, lastFrame = 0, restFrames = 0, screenInterval = Infinity;
  /** Seconds since the previous call, at most 0.1 so nothing jumps after a pause. */
  function secondsPassed(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    return dt;
  }

  /** Put a label's bottom edge at a point in the room. True if it's in frame. */
  function hang(node, spot) {
    tmp.copy(spot).project(camera);
    const y = Math.max(34, ((1 - tmp.y) / 2) * deskEl.clientHeight);   // stay below the top bar
    node.style.transform = `translate(${((tmp.x + 1) / 2) * deskEl.clientWidth}px, ${y}px) translate(-50%, -100%)`;
    return Math.abs(tmp.x) < 0.95 && Math.abs(tmp.y) < 0.95;
  }

  let asleep = false;
  function frame(now) {
    if (!deskEl.isConnected) return;   // boot.js gave up on the room
    if (document.documentElement.dataset.view !== "desk") { asleep = true; return; }   // on the front page; enter() starts it again
    requestAnimationFrame(frame);
    // Right after the first picture, let six frames pass undrawn and only watch
    // the clock. The shortest gap is the screen's own rhythm: 16.7 ms at 60 Hz,
    // 33 ms on a laptop saving battery. adaptQuality() can't ask for more.
    if (!first && restFrames < 6) { screenInterval = Math.min(screenInterval, now - lastFrame); lastFrame = now; restFrames++; return; }
    lastFrame = now;
    try { draw(now); } catch (err) { if (first) { deskEl.remove(); failed(err); } else throw err; }
  }
  function draw(now) {
    if (document.hidden || root.dataset.view !== "desk") { lastTime = now; prevDrawn = 0; return; }
    // Behind an open popup the desk is dimmed. Once the camera
    // has settled there, stop drawing it: the frozen frame looks the same and
    // the GPU gets to rest.
    if (!first && !awake && dialog.open && !busy && focusAmt > 0.995 && shownFocus === focusTarget) { lastTime = now; prevDrawn = 0; return; }
    // Low tier: when nothing is moving under the visitor's hand, 30 fps is
    // plenty for the idle animations (curtain, dust, steam) and halves the work.
    if (!first && tier.fpsCap && !busy && now - lastRender < 1000 / tier.fpsCap - 2) return;
    lastRender = now;
    if (awake) { awake = false; renderer.shadowMap.needsUpdate = true; }
    const dt = secondsPassed(now), t = (time += dt);
    const still = reduceMotion.matches;
    const ease = (rate) => (still ? 1 : 1 - Math.exp(-rate * dt));   // frame-rate independent lerp

    const tx = still || dialog.open ? 0 : mouse.x, ty = still || dialog.open ? 0 : mouse.y;
    smX += (tx - smX) * ease(4);
    smY += (ty - smY) * ease(4);
    smPan += (panX - smPan) * ease(9);

    // Base camera: front view plus a small parallax with the mouse.
    camTarget.copy(lookAt); camTarget.x += smPan;
    camPos.copy(viewDir).multiplyScalar(baseDist).add(camTarget);
    camPos.x += -smX * 1.6; camPos.y += smY * 0.9;

    // Inspect: glide toward the object being inspected, stop partway so the
    // desk around it stays visible behind the popup.
    focusAmt += ((focusTarget ? 1 : 0) - focusAmt) * ease(3.2);
    if (focusTarget || focusAmt > 0.001) {
      if (focusTarget) {
        box.setFromObject(focusTarget.obj); box.getCenter(focusLook);
        const size = box.getSize(tmp).length();
        focusPos.copy(viewDir).multiplyScalar(Math.max(size * 2.6, portrait ? 7 : 9)).add(focusLook);
      }
      const k = focusAmt * (portrait ? 0.45 : 0.55);
      camTarget.lerp(focusLook, k);
      camPos.lerp(focusPos, k);
    }
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    // Is anything moving because of the visitor? (Decides frame cap, frozen
    // popup backdrop and immediate shadow redraws.)
    let moved = !!drag || Math.abs(panX - smPan) > 0.005 || Math.abs(focusAmt - (focusTarget ? 1 : 0)) > 0.002 || quake > 0
      || Math.abs(tx - smX) > 0.002 || Math.abs(ty - smY) > 0.002;
    // Hover / focus: lift a little and glow warm.
    const active = hovered && hovered.obj && !hovered.act ? hovered : focused;
    for (const o of OBJECTS) {
      const target = o === active || o === focusTarget ? 1 : 0;
      const prev = o.hover;
      o.hover += (target - o.hover) * ease(12);
      o.obj.position.y = o.home.pos.y + o.hover * (o.id === "guitar" ? 0.15 : 0.22);
      if (Math.abs(prev - o.hover) > 0.0005) { moved = true; for (const m of o.mats) m.emissive.copy(m.userData.baseEmissive).lerp(hoverColor, o.hover * 0.12); }
    }

    // Idle life: curtain, dust, steam, guitar strings, phone glow. With
    // "reduce motion" on they run every 20 s, always for the same moment (long
    // after any strum or puff of steam), so only the wall clock changes.
    if (!still) { nextStill = 0; for (const u of updaters) u(t, dt); }
    else if (now >= nextStill) { nextStill = now + 20000; for (const u of updaters) u(1e5, 10); }
    if (!still) {
      if (quake > 0) {
        quake = Math.max(0, quake - dt * 1.2);
        const q = quake * quake * 0.035, { obj, home } = byId["nb-quake"];
        obj.rotation.y = home.turn + Math.sin(t * 50) * q;
        obj.position.x = home.pos.x + Math.sin(t * 43) * q;
        decor.pencils.rotation.z = Math.sin(t * 38) * q * 1.5;
      }
      // the sun drifts very slowly, so shadows breathe
      sun.position.x = -13 + Math.sin(t * 0.05) * 0.8;
    }

    // Floating label above the hovered object, and the paper tags
    const lab = hovered || focused;
    if (lab && !dialog.open) {
      if (label.dataset.for !== lab.label) {
        label.dataset.for = lab.label;
        const fact = lab.act ? "" : factOf(lab);
        label.replaceChildren(h("span", null, lab.label), fact ? h("small", null, fact) : "");
      }
      hang(label, lab.spot);
      label.classList.toggle("is-focus", lab === focused);
    }
    label.classList.toggle("is-on", !!lab && !dialog.open);
    for (const { o, el: tag } of tags) tag.classList.toggle("is-on", hang(tag, o.spot) && o !== lab);

    busy = moved || shownFocus !== focusTarget;
    shownFocus = focusTarget;
    // Shadows: right away when something was moved, otherwise at the tier's
    // idle rate (only while idle animations run at all).
    if (moved || now - lastShadow > 1000 / tier.shadowHz) { renderer.shadowMap.needsUpdate = true; lastShadow = now; }

    renderer.render(scene, camera); renders++;
    if (!first) adaptQuality(now);
    if (first) {
      first = false; loader.remove(); deskEl.classList.add("is-ready");
      deskEl.dataset.tier = tierName;
      ready({ openRoute, leave() { A.pause(); if (scene.overrideMaterial) xray(false); if (dialog.open) dialog.close(); }, enter() { A.resume(); requestAnimationFrame(resize); if (asleep) { asleep = false; requestAnimationFrame(frame); } } });
    }
  }
  // Compile every shader before the first frame. Browsers that support
  // parallel compilation do this off the main thread, so the loading spinner
  // keeps turning instead of the page freezing for a moment.
  resize();
  camera.position.copy(VIEWS.wide.dir).multiplyScalar(baseDist).add(lookAt); camera.lookAt(lookAt);
  // The scene is drawn into a half-float buffer (tone mapping happens later,
  // in the effect chain), so compile with such a target bound: otherwise the
  // shaders compiled here are variants that never get used.
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  renderer.setRenderTarget(rt);
  const compiled = renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve();
  renderer.setRenderTarget(null);
  compiled.then(() => rt.dispose());
  // Send the work to the graphics card now. Without this, the browser can sit
  // on it for almost a second, because nothing is being drawn yet.
  renderer.getContext().flush();
  Promise.race([compiled, new Promise((r) => setTimeout(r, 8000))]).then(() => requestAnimationFrame(frame));
}
