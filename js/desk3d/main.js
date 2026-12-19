/*
 * main.js: the 3D desk
 * --------------------
 * 1. Quality tier: pick how much rendering work this device can afford.
 * 2. Renderer + post-processing: ambient occlusion (GTAO), color grade, bloom.
 * 3. Scene: room, lights, and every model from models.js.
 * 4. Picking: a Raycaster finds which object is under the mouse or finger.
 * 5. Inspect: clicking an object moves the camera toward it and opens a
 *    centered popup whose look depends on the object (inspect.js).
 * 6. Navigation: index menu, deep links (#/projects), number keys 1 to 7,
 *    prev/next arrows, and a chip row on phones.
 * 7. Accessibility: a list of real buttons mirrors the 3D objects, so
 *    keyboard and screen reader users get the same actions.
 *
 * This file is an ES module, so it needs to be served over http(s). Opened
 * straight from disk, the browser blocks it and the site shows Simple view.
 */
import * as THREE from "../vendor/three.bundle.min.js";
import { RoomEnvironment, GTAOPass, UnrealBloomPass, ShaderPass } from "../vendor/three.bundle.min.js";
import * as M from "./models.js";
import * as T from "./textures.js";
import * as I from "./inspect.js";
import * as A from "./audio.js";

const C = window.CONTENT;
const h = window.Render.h;
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const deg = THREE.MathUtils.degToRad;

/* ---------------- what each object does ----------------
 * key:   which popup to open (see inspect.build)
 * place: [x, z, rotationY degrees] on the desk top
 * react: a small reaction when clicked (sound, animation) */
const OBJECTS = [
  { id: "laptop", key: "projects", label: "Projects", aria: "MacBook: projects", make: M.laptop, place: [0.3, -1.3, 0], react: () => A.typing(8) },
  { id: "ipad", key: "research", label: "Research", aria: "iPad: research", make: M.ipad, place: [-3.9, -1.9, 14], react: A.tap },
  { id: "shallot", key: "research", label: "Shallot quercetin study", aria: "Shallots and petri dish: research", make: M.shallotResearch, place: [-3.7, 1.75, 30], react: A.tap },
  { id: "nb-photo", key: "project:photosynthesis", label: "PHOTOSYNTHESIS", aria: "Notebook: PHOTOSYNTHESIS project", make: () => M.notebook({ title: "PHOTOSYNTHESIS", sub: "photobooth", color: "#5E7A3E" }), place: [2.95, 1.6, -5], scale: 0.9, react: A.page },
  { id: "nb-quake", key: "project:quakescape", label: "QuakEscape", aria: "Notebook: QuakEscape project", make: () => M.notebook({ title: "QuakEscape", sub: "evacuation routes", color: "#B5452E" }), place: [5.3, 1.45, 6], scale: 0.9, react: () => { A.page(); tremor(); } },
  { id: "nb-tracker", key: "project:tracker", label: "Student tracker", aria: "Notebook: student tracker project", make: () => M.notebook({ title: "Student Tracker", sub: "Obsidian plugin", color: "#5E4A63" }), place: [4.5, -2.15, -4], scale: 0.9, react: A.page },
  { id: "strip", key: "project:photosynthesis", photo: true, label: "Photo strip", aria: "Photo strip: PHOTOSYNTHESIS photobooth", make: M.photoStrip, place: [0.95, 2.0, 18], react: () => { flash(); A.click(); } },
  { id: "cv", key: "cv", label: "CV", aria: "Printed CV: preview and download", make: () => M.paperStack(T.cvPaper(C.profile.name)), place: [-6.75, 1.2, 8], react: A.paper },
  { id: "phone", key: "contact", label: "Contact", aria: "Phone: contact me", make: M.phone, place: [7.55, 2.0, -14], react: A.tap },
  { id: "cert", key: "awards", label: "Awards & orgs", aria: "Certificate and medal: awards and organizations", make: M.certificateWithMedal, place: [7.1, -2.3, -5], react: A.paper },
  { id: "setlist", key: "about", label: "About me", aria: "Band setlist: about me", make: M.setlistWithPicks, place: [-1.0, 1.75, -6], react: A.paper },
  { id: "guitar", key: "about", label: "About me", aria: "Guitar: about me and music", make: M.guitar, react: (o) => { A.chord(); o.obj.userData.strum(clock.elapsedTime); } },
  { id: "books", key: "skills", label: "Skills", aria: "Books on the shelf: skills", make: () => M.skillBooks(C.skills.map((s) => s.group)), react: A.page },
  { id: "strat", key: "music", label: "Off the clock", aria: "Electric guitar: music and life outside CS", make: M.strat, react: (o) => { A.chord(); o.obj.userData.strum(clock.elapsedTime); } },
];
// Which object the camera flies to for each section (used by the index menu).
const SECTION_OBJECT = { about: "guitar", projects: "laptop", research: "ipad", skills: "books", awards: "cert", cv: "cv", contact: "phone", music: "strat" };
const sectionOf = (key) => (key.startsWith("project:") ? "projects" : key);

/* ---------------- quality tier ----------------
 * high: full AO + bloom, sharp shadows. mid: half-res AO, no bloom.
 * low (most phones): no AO (fake blob shadows instead), smaller buffers.
 * After the first couple of seconds, a frame-time check drops a tier if the
 * device can't keep up. */
// ?q=high|mid|low forces a tier (handy for testing) and turns off auto-downgrade.
const forcedTier = new URLSearchParams(location.search).get("q");
function pickTier() {
  if (forcedTier in TIERS_KEYS) return forcedTier;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const mem = navigator.deviceMemory || 8;
  if (coarse || mem <= 4) return "low";
  return Math.min(screen.width, screen.height) < 700 ? "mid" : "high";
}
const TIERS_KEYS = { high: 1, mid: 1, low: 1 };
const TIERS = {
  high: { dpr: 2, ao: true, aoHalf: false, bloom: true, shadow: 2048, lampShadow: true },
  mid: { dpr: 1.5, ao: true, aoHalf: true, bloom: false, shadow: 2048, lampShadow: true },
  low: { dpr: 1.25, ao: false, aoHalf: false, bloom: false, shadow: 1024, lampShadow: false },
};

/* ---------------- color grade (runs in linear light, before tone mapping) */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    lift: { value: new THREE.Vector3(0.01, 0.005, 0.0) },
    gamma: { value: new THREE.Vector3(1.0, 1.0, 1.02) },
    gain: { value: new THREE.Vector3(1.03, 1.0, 0.96) },
    sat: { value: 1.06 },
    vig: { value: 0.42 },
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
const toggleSlot = document.getElementById("view-toggle-slot");
const clock = new THREE.Clock();
let tremor = () => {}, flash = () => {};

function webglAvailable() {
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch (_) { return false; }
}

if (!webglAvailable()) {
  root.dataset.view = "simple";
  toggleSlot.remove();
  document.querySelectorAll("[data-desk-only]").forEach((e) => e.remove());
} else {
  // Canvas textures need the web fonts loaded first, or book titles would
  // draw in a fallback font. Wait at most 2.5 s, then go anyway.
  const fonts = Promise.all(["700 40px Fraunces", "500 20px Inter", "600 40px Caveat"].map((f) => document.fonts.load(f)));
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);
  init();
}

function init() {
  let tierName = pickTier();
  let tier = TIERS[tierName];

  /* ----- DOM shell ----- */
  const canvasWrap = h("div", { class: "d3__canvas" });
  const label = h("div", { class: "d3__label", "aria-hidden": "true" });
  const loader = h("div", { class: "d3__loader" }, h("span", { class: "d3__spinner" }), "Setting up the desk…");
  const hint = h("p", { class: "desk__hint" },
    h("span", { class: "hint--fine" }, "Hi, I'm Sean. Click anything on my desk."),
    h("span", { class: "hint--coarse" }, "Drag to look around. Tap anything on my desk."));
  const list = h("ul", { class: "d3__a11y", "aria-label": "Objects on the desk" });
  const flashEl = h("div", { class: "d3__flash", "aria-hidden": "true" });
  const chips = h("nav", { class: "d3__chips", "aria-label": "Sections" },
    ...I.SECTIONS.map((s) => {
      const b = h("button", { type: "button", class: "chip" }, s.label);
      b.addEventListener("click", () => openSection(s.key));
      return b;
    }));
  deskEl.append(canvasWrap, label, loader, hint, chips, list, flashEl);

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
  if (tierName === "low") renderer.transmissionResolutionScale = 0.5;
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
  sun.shadow.mapSize.set(tier.shadow, tier.shadow);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  // Sky/ground light: a cool sky color keeps shadows blue-ish instead of
  // muddy brown, which is what real golden-hour shadows look like.
  // Kept fairly low so the sun patch and the lamp pool read as the key
  // lights, with real falloff into the corners (the warm still-life look).
  scene.add(new THREE.HemisphereLight("#BFC9DA", "#7A4A2E", 0.68));
  const fill = new THREE.DirectionalLight("#FFE2C0", 0.35); fill.position.set(6, 10, 14); scene.add(fill);
  // Faint bounce light off the warm desk onto the wall (cheap stand-in for
  // global illumination).
  const bounce = new THREE.PointLight("#FFB27A", 3, 18, 2); bounce.position.set(-3, 1.2, 1.5); scene.add(bounce);

  /* ----- models ----- */
  scene.add(M.room(), M.desk(), M.curtain(), M.sunbeam());
  const decor = {};
  const placeDecor = (name, obj, x, y, z, r = 0, s = 1) => { obj.position.set(x, y, z); obj.rotation.y = deg(r); obj.scale.setScalar(s); scene.add(obj); decor[name] = obj; return obj; };
  // Every item has its own footprint on the desk; checked with ?debug
  // (bounding boxes) so nothing clips into anything else.
  placeDecor("mug", M.mug(), 2.62, 0.06, -3.15);
  // Lamp in the back-left corner. Its arm points along its local +x, so a
  // -40 degree turn aims it toward the front-right: the shade hangs over the
  // back-left of the desk, clear of the window sill, the wall and the iPad.
  placeDecor("lamp", M.lamp(), -7.75, 0, -3.45, -40, 0.8);
  const lampLight = decor.lamp.userData.light;
  placeDecor("pencils", M.pencilCup(), -7.5, 0, -1.25);
  placeDecor("glass", M.waterGlass(), -4.5, 0.06, -0.3);
  placeDecor("sticky2", M.sticky("practice\nG–D–Em–C", "#F7B7A3"), -1.2, 0.07, 3.5, 6);
  // Off the desk: calendar on the shelf, plant on the sunny window sill.
  placeDecor("calendar", M.calendar(), 4.95, 4.66, M.WINDOW.z + 0.85, -10, 0.85);
  placeDecor("plant", M.plant(), -3.4, 2.59, -3.8, 0, 0.7);
  // Room details: corkboard propped against the wall, fairy lights under
  // the shelf, and a wall clock that shows the visitor's real time.
  const cb = placeDecor("cork", M.corkboard(), 6.3, 1.27, -4.12); cb.rotation.x = deg(-6);   // bottom edge on the desk, top on the wall
  scene.add(M.stringLights(-0.1, 7.3, 4.28, M.WINDOW.z + 1.72));
  placeDecor("clock", M.wallClock(), 9.4, 6.0, -4.2);

  const pickables = [];
  const byId = {};
  for (const o of OBJECTS) {
    const obj = o.make();
    if (o.id === "guitar" || o.id === "strat") {
      // Both guitars sit on floor stands: the acoustic right of the desk, the
      // electric left of it, under the window. Each stand is built to fit its
      // guitar and reports where the guitar goes (mount.pos, in stand space)
      // and how far it leans back. "YXZ" order = lean back first, then turn
      // the whole guitar + stand to face the room.
      const [x, z, turn] = o.id === "guitar" ? [10.9, 0.2, -24] : [-10.6, -2.0, 4];
      const stand = M.guitarStand(obj.userData.standFit);
      stand.position.set(x, M.FLOOR_Y, z); stand.rotation.y = deg(turn);
      scene.add(stand); decor[o.id + "Stand"] = stand;
      const { pos, lean } = stand.userData.mount;
      obj.position.copy(pos).applyAxisAngle(new THREE.Vector3(0, 1, 0), deg(turn)).add(stand.position);
      obj.rotation.order = "YXZ"; obj.rotation.set(-lean, deg(turn), 0);
    } else if (o.id === "books") {
      // on the wall shelf, left of the shelf plant
      obj.position.set(0.6, 4.66, M.WINDOW.z + 0.85); obj.scale.setScalar(0.74);
    } else {
      // 0.06 = the desk mat's thickness, so paper doesn't sink into it
      obj.position.set(o.place[0], 0.06, o.place[1]);
      obj.rotation.y = deg(o.place[2]);
      if (o.scale) obj.scale.setScalar(o.scale);
    }
    o.obj = obj; o.baseY = obj.position.y; o.hover = 0; o.mats = new Set();
    obj.traverse((m) => {
      if (!m.isMesh || m.userData.isBlob) return;
      m.userData.owner = o; pickables.push(m);
      [].concat(m.material).forEach((mat) => { if (mat.emissive) { o.mats.add(mat); mat.userData.baseEmissive = mat.emissive.clone(); } });
    });
    byId[o.id] = o;
    scene.add(obj);
  }
  // Hidden toys: no popup, just a reaction.
  const TOYS = [
    { obj: decor.lamp, label: "Lamp", act: () => { decor.lamp.userData.toggle(); A.click(); } },
    { obj: decor.mug, label: "Coffee", act: () => { decor.mug.userData.puff(); A.tap(); } },
    { obj: decor.plant, label: "Plant", act: () => { decor.plant.userData.rustle(); A.paper(); } },
    { obj: decor.pencils, label: "Pencils", act: () => tremor(0.5) },
  ];
  for (const t of TOYS) t.obj.traverse((m) => { if (m.isMesh && !m.userData.isBlob) { m.userData.toy = t; pickables.push(m); } });

  // Everything that animates by itself registers userData.update.
  const updaters = [];
  scene.traverse((o) => { if (o.userData.update) updaters.push(o.userData.update); });
  // Things the AO pass must not see: glass, additive beams, steam.
  const aoHidden = [];
  scene.traverse((o) => {
    const mat = o.material;
    if (o.isSprite || o.userData.isGlass || (mat && !Array.isArray(mat) && mat.transparent && mat.blending === THREE.AdditiveBlending)) aoHidden.push(o);
  });
  const blobs = [];
  scene.traverse((o) => { if (o.userData.isBlob) blobs.push(o); });

  // ?debug exposes the scene for layout checks from the dev tools console.
  if (new URLSearchParams(location.search).has("debug")) window.__desk = { THREE, scene, OBJECTS, decor, camera };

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

  function applyTier() {
    tier = TIERS[tierName];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.dpr));
    gtao.enabled = hideForAO.enabled = showAfterAO.enabled = tier.ao;
    bloom.enabled = tier.bloom;
    for (const b of blobs) b.visible = !tier.ao;
    // The lamp's soft shadows cost a second shadow map: mid and high only.
    lampLight.castShadow = tier.lampShadow;
    renderer.setEffects([hideForAO, gtao, showAfterAO, grade, bloom]);
    resize();
  }

  /* ----- camera framing ----- */
  // Look at the desk from the front and above. Distance comes from the
  // screen's aspect ratio so the desk always fits. Portrait phones get a
  // steeper angle and can drag sideways to look around.
  const VIEWS = {
    wide: { lookAt: new THREE.Vector3(0.4, 1.4, -0.8), dir: new THREE.Vector3(0, 0.6, 0.8).normalize() },
    tall: { lookAt: new THREE.Vector3(0.4, 0, 0.2), dir: new THREE.Vector3(0, 0.88, 0.48).normalize() },
  };
  let lookAt = VIEWS.wide.lookAt, viewDir = VIEWS.wide.dir;
  let baseDist = 20, panX = 0, panLimit = 0, portrait = false;

  function resize() {
    const w = deskEl.clientWidth, hh = deskEl.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    const pr = renderer.getPixelRatio();
    if (tier.aoHalf) gtao.setSize((w * pr) / 2, (hh * pr) / 2);
    camera.aspect = w / hh;
    portrait = camera.aspect < 0.9;
    ({ lookAt, dir: viewDir } = portrait ? VIEWS.tall : VIEWS.wide);
    camera.fov = portrait ? 44 : 30;
    const halfWidth = portrait ? 4.2 : 11.6;
    const tanHalf = Math.tan(deg(camera.fov / 2));
    baseDist = Math.max(halfWidth / (tanHalf * camera.aspect), portrait ? 10 : 17);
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
      panX = THREE.MathUtils.clamp(drag.pan - (dx / r.width) * 9, -panLimit, panLimit);
      return;
    }
    if (e.pointerType === "mouse") setHovered(pick(e.clientX, e.clientY));
  });
  el.addEventListener("pointerleave", () => setHovered(null));
  el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, pan: panX, moved: false }; });
  el.addEventListener("pointerup", (e) => {
    const wasDrag = drag && drag.moved; drag = null;
    if (wasDrag) return;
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
  // QuakEscape notebook: every so often the desk "shakes" a little.
  let quake = 0;
  tremor = (amount = 1) => { if (!reduceMotion.matches) quake = Math.max(quake, amount); };
  flash = () => {
    if (reduceMotion.matches) return;
    flashEl.classList.remove("is-on"); void flashEl.offsetWidth; flashEl.classList.add("is-on");
  };

  const box = new THREE.Box3(), tmp = new THREE.Vector3();

  /* ======================= inspect popup ======================= */
  const dialog = document.getElementById("panel");
  const dTitle = document.getElementById("panel-title");
  const dKicker = dialog.querySelector(".inspect__kicker");
  const dBody = dialog.querySelector(".inspect__body");
  const dCount = dialog.querySelector(".hud__count");
  const dCard = dialog.querySelector(".inspect__card");
  const dPrev = dialog.querySelector("[data-prev]");
  const dNext = dialog.querySelector("[data-next]");
  let current = null, returnFocus = null, focusTarget = null, closing = false;
  let stripImage = null;

  function activate(o, opts = {}) {
    o.react && o.react(o);
    openKey(o.key, o, opts);
  }

  function openSection(sectionKey) {
    const o = byId[SECTION_OBJECT[sectionKey]];
    if (o) activate(o);
  }

  function openKey(key, o, opts = {}) {
    if (o.photo && !stripImage) stripImage = T.photoStrip().image.toDataURL("image/png");
    const built = I.build(key, { photo: !!o.photo, stripImage, select: opts.select });
    dialog.dataset.skin = built.skin;
    dTitle.textContent = built.title;
    const idx = I.SECTIONS.findIndex((s) => s.key === sectionOf(key));
    // "02 · MacBook": section number plus the object you picked up.
    dKicker.textContent = `${String(idx + 1).padStart(2, "0")} · ${o.aria.split(":")[0]}`;
    dBody.replaceChildren(built.node);
    dCount.textContent = `${idx + 1} / ${I.SECTIONS.length}`;
    const wasOpen = dialog.open;
    current = { key, o, idx };
    focusTarget = o;
    // The card flies out of (and later back into) the object on screen.
    setOrigin(o);
    if (wasOpen) {
      // Switching sections inside the popup: a quick swap animation.
      dCard.classList.remove("is-swap"); void dCard.offsetWidth; dCard.classList.add("is-swap");
    } else {
      returnFocus = document.activeElement;
      closing = false;
      dialog.classList.remove("is-closing");
      dialog.showModal();
      A.open();
    }
    dBody.scrollTop = 0;
    history.replaceState(null, "", "#/" + key.replace("project:", "project/"));
    document.dispatchEvent(new CustomEvent("desk:open", { detail: { id: o.id, key } }));
  }

  function step(dir) {
    if (!current) return;
    const n = I.SECTIONS.length;
    const s = I.SECTIONS[(current.idx + dir + n) % n];
    const o = byId[SECTION_OBJECT[s.key]];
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
    if (current) setOrigin(current.o);
    dialog.classList.add("is-closing");
    setTimeout(() => { dialog.close(); dialog.classList.remove("is-closing"); closing = false; }, reduceMotion.matches ? 0 : 230);
  }
  dialog.querySelector("[data-back]").addEventListener("click", closeDialog);
  dialog.querySelector(".inspect__close").addEventListener("click", closeDialog);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeDialog(); });   // Esc
  // A click on the backdrop lands on the <dialog> itself, outside its card.
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeDialog(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  dialog.addEventListener("close", () => {
    focusTarget = null; current = null;
    history.replaceState(null, "", location.pathname + location.search);
    if (returnFocus && returnFocus !== document.body && document.contains(returnFocus)) returnFocus.focus();
  });

  /* ----- keyboard / screen reader mirror ----- */
  for (const o of OBJECTS) {
    const b = h("button", { type: "button", class: "d3__btn" }, o.aria);
    b.addEventListener("focus", () => { focused = o; });
    b.addEventListener("blur", () => { if (focused === o) focused = null; });
    b.addEventListener("click", () => activate(o));
    list.append(h("li", null, b));
  }
  // Number keys 1 to 7 jump to a section (when nothing else has focus).
  document.addEventListener("keydown", (e) => {
    if (root.dataset.view !== "desk" || dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= I.SECTIONS.length) openSection(I.SECTIONS[n - 1].key);
  });

  /* ----- top bar: index menu, sound, view toggle ----- */
  const indexBtn = document.getElementById("index-btn");
  const indexMenu = document.getElementById("index-menu");
  I.SECTIONS.forEach((s, i) => {
    const b = h("button", { type: "button", role: "menuitem", class: "index__item" }, h("span", { class: "index__num" }, String(i + 1)), s.label);
    b.addEventListener("click", () => {
      closeMenu();
      if (root.dataset.view === "desk") openSection(s.key);
      else { const t = document.getElementById(s.key === "cv" ? "contact" : s.key); if (t) t.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" }); }
    });
    indexMenu.append(b);
  });
  function closeMenu() { indexMenu.hidden = true; indexBtn.setAttribute("aria-expanded", "false"); }
  indexBtn.addEventListener("click", () => {
    const open = indexMenu.hidden;
    indexMenu.hidden = !open;
    indexBtn.setAttribute("aria-expanded", String(open));
    if (open) indexMenu.querySelector("button").focus();
  });
  indexMenu.addEventListener("keydown", (e) => {
    const items = [...indexMenu.querySelectorAll("button")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { closeMenu(); indexBtn.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener("click", (e) => { if (!indexMenu.hidden && !e.target.closest("#index-menu, #index-btn")) closeMenu(); });

  const soundBtn = document.getElementById("sound-btn");
  function paintSound() {
    soundBtn.setAttribute("aria-pressed", String(A.isOn()));
    soundBtn.title = A.isOn() ? "Sound is on" : "Sound is off";
  }
  soundBtn.addEventListener("click", () => { A.setOn(!A.isOn()); if (A.isOn()) A.chord(); paintSound(); });
  // Browsers only allow audio after a click, so a saved "on" waits for one.
  if (A.savedPreference()) document.addEventListener("pointerdown", () => { if (!A.isOn()) { A.setOn(true); paintSound(); } }, { once: true });
  paintSound();

  const toggle = h("button", { type: "button", class: "btn btn--small view-toggle" });
  toggleSlot.replaceWith(toggle);
  function applyView(v) {
    root.dataset.view = v;
    // Short label on phones ("Simple" / "3D"), full label on wider screens.
    toggle.replaceChildren(h("span", null, v === "desk" ? "Simple" : "3D", h("span", { class: "wide-only" }, v === "desk" ? " view" : " desk")));
    toggle.setAttribute("aria-label", v === "desk" ? "Switch to simple view" : "Switch to 3D desk view");
    try { localStorage.setItem("view", v); } catch (_) {}
    if (v === "desk") requestAnimationFrame(resize);
  }
  toggle.addEventListener("click", () => { if (dialog.open) dialog.close(); applyView(root.dataset.view === "desk" ? "simple" : "desk"); window.scrollTo(0, 0); });
  applyView(root.dataset.view === "simple" ? "simple" : "desk");

  /* ----- deep links: #/projects, #/project/quakescape, ... ----- */
  function fromHash() {
    const m = location.hash.match(/^#\/(project\/)?([\w-]+)$/);
    if (!m || root.dataset.view !== "desk") return;
    if (m[1]) {
      const o = OBJECTS.find((x) => x.key === "project:" + m[2]);
      if (o) openKey(o.key, o);
    } else if (SECTION_OBJECT[m[2]]) {
      const o = byId[SECTION_OBJECT[m[2]]];
      openKey(o.key, o);
    }
  }
  window.addEventListener("hashchange", fromHash);

  /* ======================= render loop ======================= */
  const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
  const focusPos = new THREE.Vector3(), focusLook = new THREE.Vector3();
  const hoverColor = new THREE.Color("#FFB070");
  let smX = 0, smY = 0, smPan = 0, focusAmt = 0, first = true;
  let frames = 0, slowTime = 0, checked = forcedTier in TIERS_KEYS;

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden || root.dataset.view !== "desk") { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    const still = reduceMotion.matches;
    const ease = (rate) => (still ? 1 : 1 - Math.exp(-rate * dt));   // frame-rate independent lerp

    smX += ((still || dialog.open ? 0 : mouse.x) - smX) * ease(4);
    smY += ((still || dialog.open ? 0 : mouse.y) - smY) * ease(4);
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

    // Hover / focus: lift a little and glow warm.
    const active = hovered && hovered.obj && !hovered.act ? hovered : focused;
    for (const o of OBJECTS) {
      const target = o === active || o === focusTarget ? 1 : 0;
      const prev = o.hover;
      o.hover += (target - o.hover) * ease(12);
      o.obj.position.y = o.baseY + o.hover * (o.id === "guitar" ? 0.15 : 0.22);
      if (Math.abs(prev - o.hover) > 0.0005) for (const m of o.mats) m.emissive.copy(m.userData.baseEmissive).lerp(hoverColor, o.hover * 0.12);
    }

    // Idle life: curtain, dust, steam, guitar strings, phone glow.
    if (!still) {
      for (const u of updaters) u(t, dt);
      // A small "earthquake" now and then, a nod to QuakEscape.
      if (Math.random() < dt / 40) tremor(0.6);
      if (quake > 0) {
        quake = Math.max(0, quake - dt * 1.2);
        const q = quake * quake * 0.035;
        const nb = byId["nb-quake"].obj, pc = decor.pencils;
        nb.rotation.y = deg(6) + Math.sin(t * 50) * q;
        nb.position.x = 5.3 + Math.sin(t * 43) * q;
        pc.rotation.z = Math.sin(t * 38) * q * 1.5;
        decor.glass.position.x = -4.5 + Math.sin(t * 47) * q * 0.5;
      }
      // the sun drifts very slowly, so shadows breathe
      sun.position.x = -13 + Math.sin(t * 0.05) * 0.8;
    }

    // Floating label above the hovered object
    const lab = hovered || focused;
    if (lab && !dialog.open) {
      box.setFromObject(lab.obj);
      tmp.set((box.min.x + box.max.x) / 2, box.max.y + 0.2, (box.min.z + box.max.z) / 2).project(camera);
      const r = el.getBoundingClientRect();
      if (label.dataset.for !== lab.label) {
        label.dataset.for = lab.label;
        const verb = lab.act ? "click it" : "click to inspect";
        label.replaceChildren(h("span", null, lab.label), h("small", null, verb));
      }
      label.style.transform = `translate(${((tmp.x + 1) / 2) * r.width}px, ${((1 - tmp.y) / 2) * r.height}px) translate(-50%, -120%)`;
      label.classList.add("is-on");
      label.classList.toggle("is-focus", lab === focused);
    } else {
      label.classList.remove("is-on");
    }

    renderer.render(scene, camera);

    // Frame-time check: after warm-up, if frames average over 24 ms, drop a tier.
    frames++;
    if (!checked && frames > 30) {
      slowTime += dt;
      if (frames === 120) {
        checked = true;
        if (slowTime / 90 > 0.024 && tierName !== "low") {
          tierName = tierName === "high" ? "mid" : "low";
          applyTier();
          frames = 0; slowTime = 0; checked = tierName === "low";
        }
      }
    }
    if (first) {
      first = false; loader.remove(); deskEl.classList.add("is-ready");
      deskEl.dataset.tier = tierName;
      fromHash();
    }
  }
  requestAnimationFrame(frame);
}
