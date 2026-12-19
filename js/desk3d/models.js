/*
 * models.js
 * ---------
 * Every object in the room, modeled in code from simple shapes.
 * Units: 1 unit is about 10 cm. Desk top at y = 0, floor at y = -7.5,
 * back wall at z = -4.3.
 *
 * Building blocks:
 *  - Box / RoundedBoxGeometry for flat things (laptop, notebooks, paper)
 *  - LatheGeometry: spin a 2D outline around an axis (mug, glass, shallot)
 *  - ExtrudeGeometry: push a 2D shape into 3D (guitar body, picks, leaves)
 *
 * Materials are physically based: MeshPhysicalMaterial adds clearcoat
 * (varnish, glaze), sheen (fabric), and transmission (glass) on top of the
 * usual color / roughness / metalness. Detail comes from normal maps drawn
 * in textures.js, so surfaces catch light unevenly like real ones.
 *
 * Objects that animate put a function in `userData.update(t, dt)`;
 * main.js calls it every frame.
 */
import * as THREE from "../vendor/three.bundle.min.js";
import { RoundedBoxGeometry } from "../vendor/three.bundle.min.js";
import * as T from "./textures.js";

const deg = THREE.MathUtils.degToRad;
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

// Shared detail maps, created once on first use.
let N = null;
function maps() {
  if (N) return N;
  N = {
    paper: T.noiseNormal("paper", [3, 3]),
    felt: T.noiseNormal("felt", [6, 3]),
    brushed: T.noiseNormal("brushed", [2, 2]),
    plaster: T.noiseNormal("plaster", [8, 5]),
    ceramic: T.noiseNormal("ceramic", [2, 2]),
    blob: T.blobShadow(),
  };
  return N;
}
const paperMat = (map, extra = {}) => std({ map, roughness: 0.92, normalMap: maps().paper, normalScale: new THREE.Vector2(0.15, 0.15), ...extra });

function shadows(obj, cast = true, receive = true) {
  obj.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return obj;
}

/** Faint round shadow under small objects. Only shown on low-power devices
 *  that skip ambient occlusion, so things still look grounded. */
function blob(w, d, y = 0.002) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: maps().blob, transparent: true, depthWrite: false, opacity: 0.5 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.userData.isBlob = true; m.renderOrder = -1; m.visible = false;
  return m;
}

/** A box whose top face uses `topMat` and every other face `sideMat`. */
function slab(w, h, d, topMat, sideMat) {
  return shadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]));
}


/** Rounded plate lying flat: a rounded rectangle (plan view) pushed up by
 *  `h`, with beveled (rounded-over) edges, bottom at y = 0. This replaces
 *  plain boxes for desk tops, shelves, covers and boards: real furniture
 *  never has razor-sharp corners, and the bevel catches a thin highlight.
 *  UVs: top/bottom faces map 0..1 across the plate (so a texture covers it
 *  once); the edge band maps along its length, so wood grain wraps round it. */
function plateGeo(w, d, h, r = 0.1, b = 0.03, seg = 3) {
  b = Math.min(b, h / 2 - 0.001, r * 0.9);
  const geo = new THREE.ExtrudeGeometry(roundRectShape(w - 2 * b, d - 2 * b, Math.max(0.001, r - b)), { depth: Math.max(0.0005, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, b, 0);
  const P = geo.attributes.position, Nn = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (Math.abs(Nn.getY(i)) > 0.6) uv.setXY(i, x / w + 0.5, -z / d + 0.5);
    else if (Math.abs(Nn.getX(i)) > Math.abs(Nn.getZ(i))) uv.setXY(i, -z / d + 0.5, 0.5 + y / w);
    else uv.setXY(i, x / w + 0.5, 0.5 + y / w);
  }
  return geo;
}

/** A sheet of paper that doesn't lie perfectly flat: a finely divided plane
 *  whose corners and one edge lift a little (paper remembers being rolled,
 *  stacked or held). `mat` is used on top, `back` underneath. */
function paperSheet(w, d, mat, back, { curl = 0.05, corner = 0.06, seed = 1, wave = 0.006 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, 16, 20);
  geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, s = seed * 1.7;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), u = x / w + 0.5, v = z / d + 0.5;
    const edge = Math.pow(Math.max(0, v - 0.75) / 0.25, 2) * curl;                       // front edge lifts
    const c = Math.pow(Math.max(0, (u - 0.7) / 0.3) * Math.max(0, (0.3 - v) / 0.3), 1.5) * corner;   // one back corner curls
    const ripple = (1 + Math.sin(u * 7 + s) * Math.sin(v * 5 + s * 2)) * wave;   // never below 0: it must not dip into the desk mat
    P.setY(i, 0.006 + edge + c + ripple);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  // thin paper casts no visible shadow of its own, and self-shadowing a
  // gently curved sheet only produces acne, so it just receives
  const top = new THREE.Mesh(geo, mat); top.receiveShadow = true; g.add(top);
  if (back) { const bm = back.clone(); bm.side = THREE.BackSide; const under = new THREE.Mesh(geo, bm); under.position.y = -0.003; under.receiveShadow = true; g.add(under); }
  return g;
}

/** Leaf: a strip bent into a leaf shape. The outline comes from `width(t)`
 *  (t = 0 at the stem, 1 at the tip), the blade folds along the midrib
 *  (`fold`) and curves down along its length (`arch`). Much more natural
 *  than a flat cut-out, because light catches each half differently. */
function leafGeo(len, wid, { fold = 0.25, arch = 0.25, shape = "lance", twist = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1, 4, 12);
  const P = geo.attributes.position;
  const width = shape === "heart"
    ? (t) => (t < 0.02 ? 0.2 : Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.25 * t) * 1.05)
    : shape === "blade" ? (t) => Math.min(1, t * 6) * Math.pow(1 - t, 0.7)
    : (t) => Math.sin(Math.PI * Math.pow(t, 0.8));
  for (let i = 0; i < P.count; i++) {
    const s = P.getX(i) * 2, t = P.getY(i) + 0.5;           // s: -1..1 across, t: 0..1 along
    const half = (width(t) * wid) / 2;
    const x = s * half, y = t * len;
    const z = Math.abs(s) * half * fold - Math.pow(t, 2) * arch * len;   // V fold + droop toward the tip
    const a = twist * t;
    P.setXYZ(i, x * Math.cos(a) - z * Math.sin(a) * 0.3, y, z * Math.cos(a) + x * Math.sin(a) * 0.3);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Lathe from a list of [radius, height] pairs (mugs, pots, lamp parts). */
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

// Shared material sets from textures.js, created once on first use.
const SETS = {};
const set = (key, make) => SETS[key] || (SETS[key] = make());

/* ============================== ROOM ============================== */

export const WINDOW = { x0: -8.5, x1: -2.5, y0: 2.6, y1: 9.6, z: -4.3 };
export const FLOOR_Y = -7.5;

export function room() {
  const g = new THREE.Group();
  const plaster = set("plaster", () => T.plasterSet([3, 3]));
  const wallMat = std({ ...plaster, roughness: 1, normalScale: new THREE.Vector2(0.35, 0.35) });

  // The back wall is four boxes around a hole. Sunlight can only reach the
  // desk through that hole, which draws the window-shaped patch of light.
  const W = WINDOW, t = 0.4;
  const piece = (x0, x1, y0, y1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, t), wallMat);
    // world-scaled UVs so the plaster has the same grain size on every piece
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0) + x0) / 12, (uv.getY(i) * (y1 - y0) + y0) / 12);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, W.z - t / 2);
    return shadows(m);
  };
  g.add(piece(-30, W.x0, -7.5, 20), piece(W.x1, 30, -7.5, 20), piece(W.x0, W.x1, -7.5, W.y0), piece(W.x0, W.x1, W.y1, 20));

  // Painted baseboard with a rounded top (profile extruded along the wall).
  const trimMat = phys({ color: "#F4E6CF", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(0, 0); skirtShape.lineTo(0.16, 0); skirtShape.lineTo(0.16, 0.62); skirtShape.quadraticCurveTo(0.16, 0.8, 0.05, 0.86); skirtShape.lineTo(0, 0.88);
  const skirtGeo = new THREE.ExtrudeGeometry(skirtShape, { depth: 60, bevelEnabled: false }); skirtGeo.rotateY(-Math.PI / 2);
  const skirt = new THREE.Mesh(skirtGeo, trimMat); skirt.position.set(30, FLOOR_Y, W.z); g.add(shadows(skirt));

  // Window frame: painted wood with rounded edges, plus cross bars.
  const frameMat = phys({ color: "#FBF1DF", roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, normalMap: maps().paper, normalScale: new THREE.Vector2(0.08, 0.08) });
  const cx = (W.x0 + W.x1) / 2, cy = (W.y0 + W.y1) / 2, fw = W.x1 - W.x0, fh = W.y1 - W.y0;
  const bar = (w, h, d, x, y, z = W.z - 0.1, r = 0.06) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), frameMat); m.position.set(x, y, z); return shadows(m); };
  // outer casing (sits proud of the wall) + inner sash with a stepped profile
  g.add(bar(fw + 0.9, 0.42, 0.22, cx, W.y1 + 0.1, W.z + 0.06), bar(0.42, fh + 0.6, 0.22, W.x0 - 0.1, cy, W.z + 0.06), bar(0.42, fh + 0.6, 0.22, W.x1 + 0.1, cy, W.z + 0.06));
  g.add(bar(fw, 0.3, 0.5, cx, W.y1 - 0.12), bar(0.3, fh, 0.5, W.x0 + 0.12, cy), bar(0.3, fh, 0.5, W.x1 - 0.12, cy), bar(fw, 0.26, 0.5, cx, W.y0 + 0.12));
  g.add(bar(0.14, fh, 0.26, cx, cy, W.z - 0.25, 0.04), bar(fw, 0.14, 0.26, cx, cy + 0.6, W.z - 0.25, 0.04));
  // Sill: a profiled board with a rounded nose and a small apron under it.
  const sillShape = new THREE.Shape();
  sillShape.moveTo(-0.45, 0); sillShape.lineTo(0.62, 0); sillShape.quadraticCurveTo(0.74, 0, 0.74, 0.1); sillShape.quadraticCurveTo(0.74, 0.22, 0.62, 0.24); sillShape.lineTo(-0.45, 0.24);
  const sillGeo = new THREE.ExtrudeGeometry(sillShape, { depth: fw + 1.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  sillGeo.rotateY(-Math.PI / 2);
  const sill = new THREE.Mesh(sillGeo, frameMat); sill.position.set(W.x1 + 0.75, W.y0 - 0.27, W.z + 0.2); g.add(shadows(sill));
  g.add(bar(fw + 0.9, 0.28, 0.12, cx, W.y0 - 0.42, W.z + 0.06, 0.04));

  // Glass pane: barely visible, catches a faint reflection.
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), phys({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.08, envMapIntensity: 1.5 }));
  pane.position.set(cx, cy, W.z - 0.26); g.add(pane);

  // The view outside: a painted golden-hour town (textures.js skyView).
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(fw + 6, fh + 6), new THREE.MeshBasicMaterial({ map: T.skyView(), color: new THREE.Color(1.15, 1.08, 1.0) }));
  skyMesh.position.set(cx, cy, W.z - 3.5);
  g.add(skyMesh);

  const floorTex = T.floorSet();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), phys({ ...floorTex, roughness: 1, normalScale: new THREE.Vector2(0.7, 0.7), clearcoat: 0.25, clearcoatRoughness: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -7.5, 8); floor.receiveShadow = true;
  g.add(floor);
  g.add(rug());

  // Wall shelf: a thick rounded board on two cast-iron L brackets.
  const shelfWood = T.woodSet({ base: "#A9693A", seed: 21, w: 512, h: 128, rings: 40, wear: 0.2 });
  const shelf = new THREE.Mesh(plateGeo(7.6, 1.7, 0.32, 0.08, 0.05), phys({ ...shelfWood, roughness: 0.55, clearcoat: 0.25, normalScale: new THREE.Vector2(0.4, 0.4) }));
  shelf.position.set(3.6, 4.34, W.z + 0.85); g.add(shadows(shelf));
  const iron = phys({ color: "#2E2621", metalness: 0.7, roughness: 1, ...metal("cast"), normalScale: new THREE.Vector2(0.3, 0.3) });
  const brShape = new THREE.Shape();
  brShape.moveTo(0, 0); brShape.lineTo(1.25, 0); brShape.lineTo(1.25, -0.1); brShape.lineTo(0.35, -0.1);
  brShape.quadraticCurveTo(0.12, -0.18, 0.1, -0.5); brShape.lineTo(0.1, -1.0); brShape.lineTo(0, -1.0);
  const brGeo = new THREE.ExtrudeGeometry(brShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 12 });
  brGeo.rotateY(-Math.PI / 2);
  for (const x of [0.6, 6.6]) {
    const br = new THREE.Mesh(brGeo, iron); br.position.set(x + 0.06, 4.34, W.z); g.add(shadows(br));
  }
  // Trailing pothos on the shelf: vines spill over the front edge.
  const pl = pothos(); pl.position.set(6.25, 4.66, W.z + 0.95); g.add(pl);
  g.add(poppyPrint());
  return g;
}

/** Material maps for metal (cached). */
const metal_ = (kind) => metal(kind);
function metal(kind) { return set("metal-" + kind, () => { const m = T.metalSet({ kind }); return { normalMap: m.normalMap, roughnessMap: m.roughnessMap }; }); }

/** Woven cotton rug under the desk: cream with terracotta and navy bands,
 *  slightly rounded corners, and a tassel fringe on the short ends. */
function rug() {
  const g = new THREE.Group(), RW = 20, RD = 9;
  const weave = set("canvas", () => T.fabricSet({ kind: "canvas", color: "#FFFFFF", repeat: [14, 8] }));
  const art = T.canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = "#E9D9BC"; c.fillRect(0, 0, w, h);
    const band = (x, ww, col) => { c.fillStyle = col; c.fillRect(x, 0, ww, h); };
    band(18, 10, "#B5452E"); band(34, 4, "#2C3B5E"); band(w - 28, 10, "#B5452E"); band(w - 38, 4, "#2C3B5E");
    c.strokeStyle = "rgba(181,69,46,.55)"; c.lineWidth = 3;
    for (let y = 20; y < h; y += 36) { c.beginPath(); for (let x = 70; x < w - 70; x += 18) c.lineTo(x, y + (((x / 18) | 0) % 2 ? 8 : -8)); c.stroke(); }
    for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(90,60,30,${((i * 7919) % 100) / 2500})`; c.fillRect((i * 104729) % w, (i * 1299709) % h, 2, 1); }
  });
  const m = new THREE.Mesh(plateGeo(RW, RD, 0.06, 0.2, 0.025), phys({ map: art, normalMap: weave.normalMap, roughness: 1, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color("#FFF1D8"), normalScale: new THREE.Vector2(0.8, 0.8) }));
  m.material.normalMap = weave.normalMap.clone(); m.material.normalMap.repeat.set(14, 8); m.material.normalMap.needsUpdate = true;
  m.receiveShadow = true; g.add(m);
  const fringe = std({ color: "#EADCC2", roughness: 1 });
  const strand = new THREE.CylinderGeometry(0.02, 0.025, 0.5, 4);
  const strands = new THREE.InstancedMesh(strand, fringe, 120), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 120; i++) {
    const side = i < 60 ? -1 : 1, k = i % 60, z = -RD / 2 + 0.2 + k * ((RD - 0.4) / 59);
    e.set(0, 0, side * (Math.PI / 2 - 0.05) + Math.sin(i * 3.1) * 0.15); q.setFromEuler(e);
    M4.compose(v3(side * (RW / 2 + 0.22), 0.02, z + Math.sin(i * 1.7) * 0.03), q, v3(1, 1, 1)); strands.setMatrixAt(i, M4);
  }
  strands.receiveShadow = true; g.add(strands);
  g.position.set(0.3, FLOOR_Y + 0.001, 1.6);
  return g;
}

function poppyPrint() {
  const g = new THREE.Group();
  const art = T.canvasTexture(400, 500, (c, w, h) => {
    c.fillStyle = "#F7EAD2"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(160,120,80,${((i * 37) % 50) / 1000})`; c.fillRect((i * 7919) % w, (i * 104729) % h, 3, 3); }
    c.strokeStyle = "#4E6B35"; c.lineWidth = 6; c.beginPath(); c.moveTo(210, 470); c.bezierCurveTo(200, 380, 230, 300, 220, 220); c.stroke();
    const petal = (x, y, r, col, a) => { c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, y, r, r * 0.8, a, 0, 7); c.fill(); c.globalAlpha = 1; };
    petal(190, 180, 80, "#D2392E", 0.3); petal(260, 170, 70, "#B82A22", 1.2); petal(225, 215, 72, "#E0483A", 2.1); petal(215, 150, 55, "#C93229", 0.8);
    c.fillStyle = "#2A1A14"; c.beginPath(); c.arc(222, 182, 20, 0, 7); c.fill();
    c.strokeStyle = "#4E6B35"; c.lineWidth = 4; c.beginPath(); c.moveTo(212, 380); c.quadraticCurveTo(140, 330, 120, 360); c.stroke();
  });
  // Thin walnut frame, a cream mat board with a bevelled window, then glass.
  const walnut = phys({ ...T.woodSet({ base: "#4A2E1E", seed: 41, w: 256, h: 64, rings: 18 }), roughness: 0.5, clearcoat: 0.4 });
  const frame = new THREE.Mesh(plateGeo(2.3, 2.8, 0.14, 0.03, 0.03), walnut); frame.rotation.x = Math.PI / 2;
  const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 2.56), std({ color: "#F6EEDF", roughness: 0.95, normalMap: maps().paper, normalScale: new THREE.Vector2(0.2, 0.2) }));
  matBoard.position.z = 0.141;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), std({ map: art, roughness: 0.85 }));
  pic.position.z = 0.142;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 2.56), phys({ color: "#ffffff", roughness: 0.04, transparent: true, opacity: 0.1, envMapIntensity: 2 }));
  glass.position.z = 0.15; glass.userData.isGlass = true;
  g.add(shadows(frame), matBoard, pic, glass);
  g.position.set(9.15, 3.35, WINDOW.z + 0.02); g.scale.setScalar(0.72); g.rotation.z = deg(-1.5);
  return g;
}

/** Curtain beside the window: fabric with sheen, swaying in a light breeze. */
export function curtain() {
  const W = WINDOW;
  const geo = new THREE.PlaneGeometry(2.2, 8.4, 14, 28);
  const base = geo.attributes.position.array.slice();
  // Linen: a visible plain weave with uneven (slub) threads, lit with sheen.
  const linen = T.fabricSet({ kind: "linen", color: "#EAD9BD", repeat: [3, 10] });
  const mat = phys({ ...linen, roughness: 1, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color("#FFF3DE"), side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.6, 0.6), transmission: 0 });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(W.x1 + 1.25, (W.y0 + W.y1) / 2 + 0.2, W.z + 0.45);
  m.castShadow = true; m.receiveShadow = true;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 9, 12), std({ color: "#3A2A22", metalness: 0.7, roughness: 0.35 }));
  rod.rotation.z = Math.PI / 2; rod.position.set((W.x0 + W.x1) / 2 + 0.6, W.y1 + 0.6, W.z + 0.45);
  const g = new THREE.Group(); g.add(m, shadows(rod));
  const brass = phys({ color: "#B88A44", metalness: 1, roughness: 1, ...metal("aged") });
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), brass); fin.position.set(rod.position.x + sx * 4.55, rod.position.y, rod.position.z); g.add(shadows(fin));
  }
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 20), brass); ring.rotation.y = Math.PI / 2;
    ring.position.set(W.x1 + 0.3 + i * 0.38, rod.position.y - 0.02, rod.position.z); g.add(ring);
  }
  const pos = geo.attributes.position;
  g.userData.update = (t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const fold = Math.sin(x * 4.2) * 0.18;                          // permanent folds
      const hang = (4.2 - y) / 8.4;                                    // 0 at the rod, 1 at the hem
      const sway = Math.sin(t * 0.7 + y * 0.35) * 0.12 * hang * hang;  // breeze moves the bottom most
      pos.setZ(i, fold + sway);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}

/** A soft visible beam of light from the window, with dust drifting in it. */
export function sunbeam() {
  const g = new THREE.Group();
  const W = WINDOW;
  const beamMat = new THREE.MeshBasicMaterial({ map: T.beamTexture(), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.6 - i * 1.1, 12), beamMat);
    beam.position.set((W.x0 + W.x1) / 2 + 3.2 + i * 0.4, 3.6, -1.0 + i * 0.5);
    beam.rotation.set(deg(-40), deg(30 + i * 6), 0);
    g.add(beam);
  }
  // Dust motes: points drifting slowly. Additive blending makes them glow.
  const count = 220, pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = -6.5 + Math.random() * 9; pos[i * 3 + 1] = 0.6 + Math.random() * 8; pos[i * 3 + 2] = -3.5 + Math.random() * 5;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dot = T.canvasTexture(32, 32, (c, w, h) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,240,210,1)"); gr.addColorStop(1, "rgba(255,240,210,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(pts);
  const base = pos.slice();
  g.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      const s = seed[i];
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.13 + s) * 0.5;
      pos[i * 3 + 1] = base[i * 3 + 1] + ((t * 0.05 + s) % 1) * 0.6 + Math.sin(t * 0.2 + s * 2) * 0.2;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.4;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return g;
}

/* ============================== DESK ============================== */

export function desk() {
  const g = new THREE.Group();
  // Top: three glued boards with cathedral grain and softly worn spots,
  // a thick rounded-over edge and rounded corners in plan view.
  const top = T.woodSet({ base: "#B9733C", seed: 7, boards: 3, figure: "cathedral", wear: 0.35 });
  const wood = phys({ ...top, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.25, normalScale: new THREE.Vector2(0.45, 0.45) });
  const side = T.woodSet({ base: "#99592B", seed: 9, w: 512, h: 256, rings: 60, wear: 0.15 });
  const darker = phys({ ...side, roughness: 0.6, clearcoat: 0.2, normalScale: new THREE.Vector2(0.4, 0.4) });
  const deskTop = new THREE.Mesh(plateGeo(17, 8.2, 0.55, 0.32, 0.12, 4), wood);
  deskTop.position.set(0, -0.55, -0.1); g.add(shadows(deskTop));
  // Apron boards under the top, set back from the edge: they give the desk
  // a shadow line and real depth instead of a slab on sticks.
  const apron = (w, d, x, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, 0.75, d, 2, 0.04), darker); m.position.set(x, -0.95, z); return shadows(m); };
  g.add(apron(10.6, 0.14, -2.4, 3.5), apron(0.14, 7.0, -7.75, -0.1), apron(10.6, 0.14, -2.4, -3.6));
  // Drawer unit: carcass plus two drawers with raised fronts and brass bar pulls.
  const unit = new THREE.Mesh(new RoundedBoxGeometry(5, 2.2, 7.4, 3, 0.07), darker); unit.position.set(5.6, -1.65, -0.1); g.add(shadows(unit));
  const brass = phys({ color: "#C89B4A", metalness: 1, roughness: 1, ...metal("aged"), clearcoat: 0.2 });
  for (const y of [-1.12, -2.18]) {
    const face = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.96, 0.1, 3, 0.04), darker); face.position.set(5.6, y, 3.68); g.add(shadows(face));
    const panel = new THREE.Mesh(new RoundedBoxGeometry(4.1, 0.62, 0.06, 3, 0.03), darker); panel.position.set(5.6, y, 3.74); g.add(shadows(panel));
    g.add(rod(v3(5.05, y + 0.02, 3.97), v3(6.15, y + 0.02, 3.97), 0.035, brass, 16));
    for (const px of [5.1, 6.1]) g.add(rod(v3(px, y + 0.02, 3.76), v3(px, y + 0.02, 3.98), 0.028, brass, 12));
  }
  // Tapered round legs (mid-century style) with brass feet.
  const legGeo = lathe([[0, 0], [0.16, 0], [0.17, 0.35], [0.19, 0.4], [0.3, 6.6], [0.31, 6.95], [0, 6.95]], 28);
  const ferrule = lathe([[0, 0], [0.165, 0], [0.17, 0.02], [0.17, 0.33], [0.155, 0.36], [0, 0.36]], 28);
  for (const [x, z] of [[-7.9, -3.6], [-7.9, 3.4], [7.9, -3.6], [7.9, 3.4]]) {
    const leg = new THREE.Mesh(legGeo, darker); leg.position.set(x, -7.5, z); g.add(shadows(leg));
    const f = new THREE.Mesh(ferrule, brass); f.position.set(x, -7.5, z); g.add(shadows(f));
  }
  // Felt desk mat in navy (an Ateneo nod), with a stitched edge.
  const felt = T.matSet();
  const mat = new THREE.Mesh(plateGeo(11.5, 5.6, 0.06, 0.18, 0.025, 2), phys({
    ...felt, roughness: 1, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color("#4A5C86"), normalScale: new THREE.Vector2(0.45, 0.45),
  }));
  mat.position.set(-0.4, 0, 0.4); mat.receiveShadow = true; g.add(mat);
  return g;
}

/* ======================= clickable objects ======================= */

const alu = () => phys({ color: "#C3C7CE", metalness: 0.95, roughness: 0.32, normalMap: maps().brushed, normalScale: new THREE.Vector2(0.08, 0.08) });

/** Apple "Midnight" finish: anodized aluminum dyed a deep blue-black. Still a
 *  metal (it reflects the room), just with a dark, slightly blue base color. */
// Tuned by eye under this scene's warm light: a darker or more metallic
// version reads as plain black, because the warm sun cancels the blue.
const midnight = () => phys({ color: "#3C485C", metalness: 0.55, roughness: 0.36, clearcoat: 0.15, clearcoatRoughness: 0.4, normalMap: maps().brushed, normalScale: new THREE.Vector2(0.05, 0.05) });

export function laptop() {
  const g = new THREE.Group();
  const body = midnight();
  const base = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.14, 2.35, 4, 0.06), body);
  base.position.y = 0.07; g.add(shadows(base));
  const keys = T.canvasTexture(1024, 400, (c, w, h) => {
    c.fillStyle = "#222A36"; c.fillRect(0, 0, w, h);          // keyboard well, same midnight tone
    const kw = 66, gap = 6;
    for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) {
      const x = 12 + k * (kw + gap), y = 12 + r * 64;
      if (r === 5 && k > 3 && k < 9) { if (k === 4) { c.fillStyle = "#0B0B0D"; c.fillRect(x, y, kw * 5 + gap * 4, 54); } continue; }
      c.fillStyle = "#0B0B0D"; c.fillRect(x, y, kw, 54);       // black keys
      c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(x, y, kw, 3);
    }
  });
  // Matte black keycaps. Low specularIntensity: the low sun sits right where
  // the keyboard reflects it toward the camera, and full-strength glare
  // made the black keys look orange.
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 1.12), phys({ map: keys, roughness: 0.75, specularIntensity: 0.2 }));
  kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.142, -0.32); g.add(kb);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.01, 0.8, 2, 0.004), phys({ color: "#334052", metalness: 0.5, roughness: 0.22, clearcoat: 0.6 }));
  pad.position.set(0, 0.142, 0.6); g.add(pad);

  // The lid pivots on its back edge: put it in a group whose origin is the
  // hinge, then rotate the group (same idea as a door on its hinges).
  const hinge = new THREE.Group(); hinge.position.set(0, 0.14, -1.16); g.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(3.4, 2.25, 0.07, 3, 0.03), body);
  lid.position.y = 1.12; hinge.add(shadows(lid));
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(3.3, 2.16, 0.01, 2, 0.004), std({ color: "#0D0D10", roughness: 0.4 }));
  bezel.position.set(0, 1.12, 0.036); hinge.add(bezel);
  const tex = T.laptopScreen();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 1.98), phys({ color: "#141414", map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.95, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }));
  screen.position.set(0, 1.14, 0.043); hinge.add(screen);
  hinge.rotation.x = deg(-14);

  // Charging cable curving off the back edge of the desk and hanging down
  // between the desk and the wall (laptop sits at z = -1.3, wall at -4.3).
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.7, 0.07, -0.6), new THREE.Vector3(-2.3, 0.03, -0.9), new THREE.Vector3(-2.45, -0.025, -2.2), new THREE.Vector3(-2.1, -0.025, -2.65), new THREE.Vector3(-2.12, -0.03, -2.9), new THREE.Vector3(-2.15, -0.5, -2.96), new THREE.Vector3(-2.15, -1.2, -2.96)]);   // off the mat the desk is 0.06 lower
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.035, 8), std({ color: "#F3F1EC", roughness: 0.5 }));
  g.add(shadows(cable));
  g.add(blob(4.2, 3.2));
  return g;
}

export function ipad() {
  const g = new THREE.Group();
  const metal = alu();
  const stand = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.08, 1.2, 2, 0.03), metal);
  stand.position.y = 0.04; g.add(shadows(stand));
  const arm = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.2, 0.08, 2, 0.03), metal);
  arm.position.set(0, 0.6, -0.2); arm.rotation.x = deg(-22); g.add(shadows(arm));
  const body = new THREE.Group(); body.position.set(0, 0.25, 0.15); body.rotation.x = deg(-22); g.add(body);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1.95, 2.6, 0.08, 3, 0.04), phys({ color: "#2B2B30", roughness: 0.35, metalness: 0.4 }));
  shell.position.y = 1.3; body.add(shadows(shell));
  const scr = T.ipadScreen();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.42), phys({ color: "#141414", map: scr, emissive: "#ffffff", emissiveMap: scr, emissiveIntensity: 0.8, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  screen.position.set(0, 1.3, 0.045); body.add(screen);
  g.add(blob(1.8, 1.8));
  return g;
}

/** Hardcover notebook: cloth-bound boards with rounded corners that overhang
 *  a page block (stacked page edges), a rounded spine, an elastic band and a
 *  ribbon bookmark hanging out of the pages. */
export function notebook(opts) {
  const g = new THREE.Group();
  const cloth = set("bookcloth", () => T.fabricSet({ kind: "bookcloth", color: "#FFFFFF", repeat: [5, 7] }));
  const cover = phys({ map: T.notebookCover(opts), roughness: 0.8, sheen: 0.3, sheenColor: new THREE.Color("#ffffff"), normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) });
  const coverSide = phys({ color: opts.color, roughness: 0.8, normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) });
  const edges = set("page-edges", () => T.pageEdges());
  const pages = std({ map: edges, roughness: 0.92 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 2.68), [pages, coverSide, pages, pages, pages, pages]);
  block.position.set(0.02, 0.115, 0); g.add(shadows(block));
  const topBoard = new THREE.Mesh(plateGeo(2.1, 2.8, 0.035, 0.09, 0.012, 2), [cover, coverSide]); topBoard.position.y = 0.195; g.add(shadows(topBoard));
  const bottom = new THREE.Mesh(plateGeo(2.1, 2.8, 0.035, 0.09, 0.012, 2), coverSide); g.add(shadows(bottom));
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.23, 2.8, 4, 0.065), coverSide); spine.position.set(-1.0, 0.115, 0); g.add(shadows(spine));
  const elastic = std({ color: "#1E1A18", roughness: 0.6, normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) });
  const band = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.255, 2.83, 2, 0.02), elastic); band.position.set(0.7, 0.115, 0); g.add(shadows(band));
  const ribbon = new THREE.Mesh(paperSheetGeo(0.07, 0.55, 0.12), phys({ color: "#C2352B", roughness: 0.5, sheen: 0.8, sheenColor: new THREE.Color("#FF9A8A"), side: THREE.DoubleSide }));
  ribbon.position.set(-0.35, 0, 1.48); ribbon.rotation.y = deg(8); g.add(shadows(ribbon));
  g.add(blob(2.6, 3.3));
  return g;
}

/** Ribbon/strap: a narrow strip that drops from height `h` at its back end to the desk. */
function paperSheetGeo(w, len, h) {
  const geo = new THREE.PlaneGeometry(w, len, 1, 10); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const v = P.getZ(i) / len + 0.5; P.setY(i, 0.004 + h * Math.pow(1 - Math.min(1, v * 1.6), 2)); }
  geo.computeVertexNormals();
  return geo;
}

export function paperStack(tex, w = 2.1, d = 2.97, sheets = 3) {
  const g = new THREE.Group();
  const plain = paperMat(null, { color: "#F7F1E6" });
  for (let i = 0; i < sheets; i++) {
    const last = i === sheets - 1;
    const s = paperSheet(w, d, last ? paperMat(tex) : plain, plain, { seed: i + 2, curl: last ? 0.05 : 0.03, corner: last ? 0.07 : 0.02 });
    s.position.y = i * 0.012; s.rotation.y = deg((i - 1) * 2.5);
    g.add(s);
  }
  // Binder clip: a folded black steel jaw with two silver wire handles.
  const clip = new THREE.Group();
  clip.add(shadows(new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.1, 0.3, 3, 0.04), phys({ color: "#1F1F22", metalness: 0.6, roughness: 0.3, clearcoat: 0.5 }))));
  const wire = phys({ color: "#D6D6DA", metalness: 1, roughness: 0.25 });
  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 20, Math.PI), wire);
    h.position.set(sx * 0.0, 0.05, -0.15); h.rotation.set(-deg(160) * (sx > 0 ? 1 : 0.92), 0, 0); clip.add(shadows(h));
  }
  clip.position.set(-0.55, 0.08, -d / 2 + 0.1); g.add(clip);
  g.add(blob(2.6, 3.4));
  return g;
}

export function photoStrip() {
  const g = new THREE.Group();
  g.add(paperSheet(0.7, 2.25, phys({ map: T.photoStrip(), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }), std({ color: "#FFFDF7" }), { curl: 0.04, corner: 0.02, seed: 5 }));
  return g;
}

/** Rounded rectangle centered on the origin, for phone outlines. */
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Modern smartphone lying face up: 71.5 x 147 x 7.8 mm (0.715 x 1.47 x 0.078
 *  units), rounded corners, thin black border, a 19.5:9 screen, side buttons
 *  and a camera bump on the back. The screen's top points away from the viewer. */
export function phone() {
  const g = new THREE.Group();
  const W = 0.715, L = 1.47, TH = 0.078, b = 0.02;
  // Body: an extruded rounded rectangle. The bevel rounds the edges; the
  // shape is shrunk by the bevel size so the outside ends up exactly W x L.
  const bodyGeo = new THREE.ExtrudeGeometry(roundRectShape(W - 2 * b, L - 2 * b, 0.1 - b), { depth: TH - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
  bodyGeo.rotateX(-Math.PI / 2); bodyGeo.translate(0, b, 0);   // lie flat: shape y -> -z, extrude depth -> up
  const glassBlack = phys({ color: "#08080A", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  const frame = phys({ color: "#3B3E44", metalness: 0.85, roughness: 0.3 });
  // tilt: the camera bump props the top end up a hair, like a real phone on a table
  const pivot = new THREE.Group(); pivot.position.z = L / 2; g.add(pivot);
  const body = new THREE.Group(); body.position.z = -L / 2; pivot.add(body);
  body.add(shadows(new THREE.Mesh(bodyGeo, [glassBlack, frame])));
  // Screen: rounded rectangle at 19.5:9, its UVs stretched to fill the texture.
  const SW = 0.66, SL = SW * 19.5 / 9;
  const scrGeo = new THREE.ShapeGeometry(roundRectShape(SW, SL, 0.085), 10);
  const uv = scrGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / SW + 0.5, uv.getY(i) / SL + 0.5);
  scrGeo.rotateX(-Math.PI / 2);
  const tex = T.phoneScreen();
  const scr = new THREE.Mesh(scrGeo, phys({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }));
  scr.position.y = TH + 0.001; body.add(scr);
  // Side buttons: power on the right, action + volume on the left.
  const btn = (x, z, len) => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.03, len, 2, 0.006), frame); m.position.set(x, TH / 2, z); body.add(m); };
  btn(W / 2, -0.28, 0.17); btn(-W / 2, -0.45, 0.07); btn(-W / 2, -0.31, 0.11); btn(-W / 2, -0.17, 0.11);
  // Camera bump on the back, top corner (top-right seen from the front).
  const bumpH = 0.016;
  const bump = new THREE.Mesh(new RoundedBoxGeometry(0.3, bumpH, 0.3, 2, 0.006), frame); bump.position.set(0.17, -bumpH / 2, -0.53); body.add(bump);
  const lensMat = phys({ color: "#050507", roughness: 0.05, clearcoat: 1 });
  for (const [x, z] of [[0.1, -0.6], [0.24, -0.46], [0.1, -0.46]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 20), lensMat); l.position.set(x, -bumpH - 0.003, z); body.add(l); }
  // Rest on the bottom edge and the lowest lens: tilt by atan(height / distance),
  // where the farthest lens sits 0.6 past the middle and 0.025 below the back.
  pivot.rotation.x = Math.atan2(0.025, L / 2 + 0.6);
  g.add(blob(1.1, 1.8));
  // Every so often the screen lights up, like a message came in.
  g.userData.update = (t) => {
    const k = (t % 14) / 14;
    const pulse = k > 0.9 ? Math.sin(((k - 0.9) / 0.1) * Math.PI) : 0;
    scr.material.emissiveIntensity = 0.35 + pulse * 0.9;
  };
  return g;
}

export function certificateWithMedal() {
  const g = new THREE.Group();
  g.add(paperSheet(2.6, 1.9, paperMat(T.certificate()), paperMat(null, { color: "#FFF9EC" }), { curl: 0.03, corner: 0.05, seed: 9 }));
  // Medal: a struck coin with a raised rim and a domed centre (lathe profile).
  const gold = phys({ color: "#E0AA3E", metalness: 1, roughness: 1, ...metal("aged"), clearcoat: 0.3 });
  const medal = new THREE.Mesh(lathe([[0, 0], [0.37, 0], [0.39, 0.02], [0.39, 0.06], [0.37, 0.085], [0.33, 0.085], [0.31, 0.07], [0.2, 0.075], [0, 0.085]], 56), gold);
  medal.position.set(0.95, 0.04, 0.95); medal.rotation.x = deg(-4); g.add(shadows(medal));
  // Ribbon tails with a V notch cut into the ends.
  const ribbon = phys({ color: "#B8302A", roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color("#FF8070"), side: THREE.DoubleSide });
  const tail = new THREE.Shape(); tail.moveTo(-0.11, 0); tail.lineTo(0.11, 0); tail.lineTo(0.11, 1.15); tail.lineTo(0, 1.02); tail.lineTo(-0.11, 1.15); tail.lineTo(-0.11, 0);
  const tailGeo = new THREE.ShapeGeometry(tail); tailGeo.rotateX(Math.PI / 2);
  for (const sgn of [-1, 1]) {
    const r = new THREE.Mesh(tailGeo, ribbon);
    r.position.set(0.95 + sgn * 0.1, 0.025 + (sgn > 0 ? 0.004 : 0), 1.05); r.rotation.y = deg(sgn * 14); g.add(shadows(r));
  }
  g.add(blob(3, 2.4));
  return g;
}

/** Shallots, one cut in half to show its rings, next to a glass petri dish. */
export function shallotResearch() {
  const g = new THREE.Group();
  const skin = phys({ map: T.shallotSkin(), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, normalMap: maps().paper, normalScale: new THREE.Vector2(0.4, 0.4) });
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.42 * (1 - 0.15 * t) + 0.02, t * 1.25));
  }
  pts.push(new THREE.Vector2(0.025, 1.5));
  const bulb = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), skin);
  bulb.rotation.z = deg(72); bulb.position.y = 0.4; g.add(shadows(bulb));
  const rootMat = std({ color: "#E6D2B5", roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.32, 4), rootMat);
    root.position.set(0.12, 0.38 + (i - 2.5) * 0.04, (i - 2.5) * 0.04); root.rotation.z = deg(80 + i * 4); g.add(root);
  }
  // half a shallot, cut face up, showing its rings
  const half = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  shell.scale.set(1, 1, 1.35); shell.rotation.x = Math.PI; shell.position.y = 0.36; half.add(shadows(shell));
  const rings = T.canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = "#F3E3EC"; c.fillRect(0, 0, w, h);
    for (let r = 120, i = 0; r > 6; r -= 14, i++) { c.strokeStyle = i % 2 ? "#E7C6D8" : "#B77D9B"; c.lineWidth = 5; c.beginPath(); c.ellipse(w / 2, h / 2, r, r * 0.74, 0, 0, 7); c.stroke(); }
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), phys({ map: rings, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 }));
  face.scale.set(1, 1.35, 1); face.rotation.x = -Math.PI / 2; face.position.y = 0.361; half.add(face);
  half.position.set(0.9, 0, 0.6); half.rotation.y = deg(30); g.add(half);

  // Petri dish: real glass via transmission (it refracts what's behind it).
  const glass = phys({ color: "#ffffff", transmission: 1, roughness: 0.04, ior: 1.5, thickness: 0.05, side: THREE.DoubleSide });
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 48, 1, true), glass);
  dish.position.set(-0.6, 0.06, 1.05); dish.userData.isGlass = true; g.add(dish);
  const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.015, 48), glass); floorDisc.position.set(-0.6, 0.008, 1.05); floorDisc.userData.isGlass = true; g.add(floorDisc);
  // The sample: amber shallot extract on filter paper, darker where it pooled.
  const extract = T.canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = "#F3E9D2"; c.fillRect(0, 0, w, h);
    const gr = c.createRadialGradient(118, 132, 10, 128, 128, 120);
    gr.addColorStop(0, "rgba(196,120,30,.95)"); gr.addColorStop(0.55, "rgba(226,170,70,.75)"); gr.addColorStop(0.85, "rgba(200,130,40,.85)"); gr.addColorStop(1, "rgba(243,233,210,0)");
    c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { c.fillStyle = "rgba(150,80,20,.35)"; c.beginPath(); c.arc(70 + ((i * 53) % 120), 70 + ((i * 97) % 120), 4 + (i % 4) * 3, 0, 7); c.fill(); }
  });
  const sample = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.012, 40), phys({ map: extract, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
  sample.position.set(-0.6, 0.022, 1.05); g.add(sample);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 6, 48), glass); lip.rotation.x = Math.PI / 2; lip.position.set(-0.6, 0.12, 1.05); lip.userData.isGlass = true; g.add(lip);
  // The lid, set aside and propped against the shallot.
  const lid = new THREE.Group();
  const lidWall = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 48, 1, true), glass); lidWall.position.y = 0.04; lidWall.userData.isGlass = true; lid.add(lidWall);
  const lidTop = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.012, 48), glass); lidTop.position.y = 0.08; lidTop.userData.isGlass = true; lid.add(lidTop);
  lid.position.set(-1.25, 0.12, -0.1); lid.rotation.z = deg(12); g.add(lid);
  g.add(blob(2.4, 2.4));
  return g;
}

export function setlistWithPicks() {
  const g = new THREE.Group();
  g.add(paperSheet(1.6, 2.1, paperMat(T.setlist()), paperMat(null, { color: "#FFFBEF" }), { curl: 0.06, corner: 0.04, seed: 4 }));
  const pickShape = new THREE.Shape();
  pickShape.moveTo(0, -0.17); pickShape.quadraticCurveTo(0.2, 0.0, 0.14, 0.12); pickShape.quadraticCurveTo(0, 0.2, -0.14, 0.12); pickShape.quadraticCurveTo(-0.2, 0.0, 0, -0.17);
  const pickGeo = new THREE.ExtrudeGeometry(pickShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
  [["#C2352B", 0.5, 0.75, 20], ["#2E2018", 0.85, 0.5, -35]].forEach(([c, x, z, r]) => {
    const p = new THREE.Mesh(pickGeo, phys({ color: c, roughness: 0.25, clearcoat: 1 }));
    p.rotation.set(-Math.PI / 2, 0, deg(r)); p.position.set(x, 0.02, z); g.add(shadows(p));
  });
  const capo = new THREE.Group();
  const capoMat = phys({ color: "#1E1E22", metalness: 0.7, roughness: 0.3 });
  capo.add(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.08, 0.14, 2, 0.03), capoMat));
  const arm = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20, Math.PI), capoMat); arm.position.x = 0.45; arm.rotation.y = Math.PI / 2; capo.add(arm);
  capo.position.set(-0.2, 0.06, 0.85); capo.rotation.y = deg(-25); g.add(shadows(capo));
  return g;
}

export function guitar() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, -2.1);
  s.bezierCurveTo(1.55, -2.1, 1.75, -0.6, 1.05, 0.05);
  s.bezierCurveTo(0.85, 0.25, 0.85, 0.45, 1.05, 0.65);
  s.bezierCurveTo(1.45, 1.1, 1.2, 2.0, 0, 2.0);
  s.bezierCurveTo(-1.2, 2.0, -1.45, 1.1, -1.05, 0.65);
  s.bezierCurveTo(-0.85, 0.45, -0.85, 0.25, -1.05, 0.05);
  s.bezierCurveTo(-1.75, -0.6, -1.55, -2.1, 0, -2.1);
  const bodyGeo = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4, curveSegments: 48 });
  // Spruce top with a sunburst. Extrude UVs are in shape units, so scale to fit.
  const top = T.canvasTexture(512, 512, (c, w, h) => {
    const grd = c.createRadialGradient(w / 2, h * 0.52, 30, w / 2, h * 0.52, w * 0.62);
    grd.addColorStop(0, "#F4C983"); grd.addColorStop(0.62, "#DE9645"); grd.addColorStop(0.9, "#8A4419"); grd.addColorStop(1, "#4A220C");
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) { c.strokeStyle = `rgba(110,60,20,${Math.random() * 0.1})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  });
  top.repeat.set(1 / 3.7, 1 / 4.3); top.offset.set(0.5, 0.49);
  const lacquer = { clearcoat: 1, clearcoatRoughness: 0.08 };
  const body = new THREE.Mesh(bodyGeo, [phys({ map: top, roughness: 0.35, ...lacquer }), phys({ color: "#5A2A12", roughness: 0.35, ...lacquer })]);
  g.add(shadows(body));
  const front = 0.97;
  const disc = (r, color, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), std({ color, roughness: 0.5 })); m.position.set(0, 0.6, z); return m; };
  g.add(disc(0.62, "#3A1D0C", front + 0.001), disc(0.54, "#EBCB94", front + 0.002), disc(0.47, "#5A2E12", front + 0.003), disc(0.44, "#0E0805", front + 0.004));
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.2, 0.1, 2, 0.03), std({ color: "#1C0E06", roughness: 0.4 }));
  bridge.position.set(0, -1.2, front + 0.05); g.add(shadows(bridge));
  const neck = new THREE.Mesh(new RoundedBoxGeometry(0.46, 4.6, 0.36, 2, 0.12), phys({ color: "#7E4A24", roughness: 0.4, clearcoat: 0.6 }));
  neck.position.set(0, 4.2, 0.62); g.add(shadows(neck));
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.44, 4.6, 0.06), std({ color: "#20110A", roughness: 0.65 }));
  board.position.set(0, 4.2, 0.83); g.add(board);
  const nickel = phys({ color: "#DAD6CF", metalness: 1, roughness: 0.22 });
  for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.03), nickel); f.position.set(0, 6.42 - i * 0.29 * Math.pow(0.965, i), 0.87); g.add(f); }
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.1, 0.16, 2, 0.05), phys({ color: "#2A160A", roughness: 0.3, ...lacquer }));
  head.position.set(0, 7.05, 0.6); g.add(shadows(head));
  const peg = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 12);
  for (let i = 0; i < 3; i++) for (const sgn of [-1, 1]) {
    const p = new THREE.Mesh(peg, nickel); p.rotation.z = Math.PI / 2; p.position.set(sgn * 0.42, 6.75 + i * 0.27, 0.6); g.add(p);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), nickel); knob.scale.set(0.5, 1, 1); knob.position.set(sgn * 0.6, 6.75 + i * 0.27, 0.6); g.add(knob);
  }
  const strMat = phys({ color: "#EDE6DA", metalness: 1, roughness: 0.2 });
  const strings = [];
  for (let i = 0; i < 6; i++) {
    const x = (-0.15 + i * 0.06) * 1.05, len = 7.9, r = 0.006 + (5 - i) * 0.0015;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), strMat);
    st.position.set(x, -1.2 + len / 2, 0.92); g.add(st); strings.push(st);
  }
  // After a strum, the strings blur sideways and settle (a decaying wobble).
  let strumAt = -10;
  g.userData.strum = (t) => { strumAt = t; };
  g.userData.update = (t) => {
    const e = t - strumAt;
    strings.forEach((st, i) => { st.scale.x = e < 1.5 ? 1 + Math.abs(Math.sin(e * 90 + i)) * 3 * Math.exp(-e * 3) : 1; });
  };
  // What the floor stand needs to know to hold this guitar (see guitarStand).
  g.userData.standFit = { bottomY: bottomAt(s, 0.75) - 0.07, cradleX: 0.75, midZ: 0.45, backZ: -0.07, topY: 2.07, yokeY: 5.9, neckBackZ: 0.44 };
  return g;
}

/* ========================= ELECTRIC GUITAR =========================
 * A black offset double-cutaway solid body ("S-style") with light relic wear.
 * Guitar-local units: x across the body (bass side is -x, treble side +x),
 * y along the neck (y = 0 at the bottom edge of the body), z out of the top
 * (body back at z = 0, top at z = 0.45). Real proportions, 1 unit = 10 cm:
 * 25.5 in scale (6.48), about 39 in long (9.9), body about 3.3 x 4.6 x 0.45.
 */
const STRAT = { saddleY: 1.6, scale: 6.48, top: 0.45, boardTop: 0.55 };
STRAT.nutY = STRAT.saddleY + STRAT.scale;
// Distance of fret n from the nut: each fret shortens the string by the
// twelfth root of 2 (equal temperament), so 12 frets = half the string.
const fretY = (n) => STRAT.nutY - STRAT.scale * (1 - Math.pow(2, -n / 12));

/** Body outline, traced counter-clockwise from the middle of the bottom edge. */
function stratBodyShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.95, -0.02, 1.6, 0.42, 1.6, 1.12);        // lower bout, treble side
  s.bezierCurveTo(1.6, 1.78, 1.17, 2.05, 1.19, 2.55);       // in to the waist
  s.bezierCurveTo(1.21, 2.92, 1.44, 3.05, 1.4, 3.45);       // upper bout
  s.bezierCurveTo(1.37, 3.82, 1.19, 4.2, 0.98, 4.2);        // treble horn (the short one)
  s.bezierCurveTo(0.8, 4.2, 0.74, 3.82, 0.58, 3.78);        // down into the cutaway
  s.bezierCurveTo(0.42, 3.75, 0.3, 3.86, 0.29, 4.02);       // up to the neck pocket
  s.lineTo(-0.29, 4.02);
  s.bezierCurveTo(-0.31, 3.9, -0.6, 3.86, -0.72, 4.15);     // bass cutaway
  s.bezierCurveTo(-0.8, 4.4, -0.86, 4.62, -1.03, 4.62);     // bass horn (the long one)
  s.bezierCurveTo(-1.26, 4.62, -1.36, 4.25, -1.41, 3.95);
  s.bezierCurveTo(-1.46, 3.62, -1.52, 3.35, -1.45, 3.08);   // upper bout, bass side
  s.bezierCurveTo(-1.38, 2.8, -1.26, 2.72, -1.29, 2.5);     // waist
  s.bezierCurveTo(-1.32, 2.06, -1.6, 1.82, -1.6, 1.12);     // lower bout, bass side
  s.bezierCurveTo(-1.6, 0.42, -0.95, -0.02, 0, 0);
  return s;
}

/** Pickguard outline: wraps round the neck pocket, with a cut-out for the bridge. */
function stratGuardShape() {
  const s = new THREE.Shape();
  s.moveTo(0.3, 3.45);                                       // right of the fretboard end
  s.lineTo(0.3, 3.66);
  s.bezierCurveTo(0.46, 3.62, 0.56, 3.6, 0.66, 3.53);       // under the treble cutaway
  s.bezierCurveTo(0.9, 3.36, 0.97, 3.05, 0.93, 2.75);
  s.bezierCurveTo(0.9, 2.5, 1.1, 2.35, 1.24, 2.05);         // treble side, out to the control lobe
  s.bezierCurveTo(1.38, 1.72, 1.34, 1.22, 1.12, 1.04);
  s.bezierCurveTo(0.9, 0.88, 0.66, 0.98, 0.48, 1.2);        // bottom of the control lobe
  s.lineTo(0.43, 1.8); s.lineTo(-0.43, 1.8); s.lineTo(-0.46, 1.2);   // bridge cut-out
  s.bezierCurveTo(-0.64, 1.02, -0.88, 1.1, -0.95, 1.38);    // bass side lobe
  s.bezierCurveTo(-1.01, 1.7, -0.92, 2.1, -0.93, 2.45);
  s.bezierCurveTo(-0.95, 2.8, -1.1, 3.0, -1.08, 3.35);      // up the bass side
  s.bezierCurveTo(-1.06, 3.7, -0.86, 3.93, -0.58, 3.88);
  s.bezierCurveTo(-0.43, 3.86, -0.33, 3.84, -0.3, 3.8);
  s.lineTo(-0.3, 3.45);
  s.lineTo(0.3, 3.45);
  return s;
}

/** Headstock outline (relative to the nut): six tuners in a line on the bass
 *  side, a rounded tip and a scooped treble side. Drawn for this project. */
function stratHeadShape() {
  const s = new THREE.Shape();
  s.moveTo(0.21, -0.02);
  s.bezierCurveTo(0.26, 0.3, 0.2, 0.62, 0.1, 0.9);          // treble side, narrowing
  s.bezierCurveTo(0.03, 1.12, 0.08, 1.38, 0.28, 1.5);       // the scoop
  s.bezierCurveTo(0.52, 1.63, 0.5, 1.84, 0.26, 1.86);       // round tip
  s.bezierCurveTo(-0.05, 1.88, -0.38, 1.86, -0.5, 1.7);     // across the top
  s.bezierCurveTo(-0.56, 1.5, -0.53, 0.9, -0.5, 0.45);      // straight bass edge (tuners)
  s.bezierCurveTo(-0.48, 0.2, -0.3, 0.05, -0.21, -0.02);    // back in to the nut
  s.lineTo(0.21, -0.02);
  return s;
}

/** Neck back: a "C" profile swept along the neck. Each ring is half an
 *  ellipse under the fretboard; width and depth change along the length. */
function neckGeometry(y0, y1, width, depth, topZ, rings = 30, seg = 14) {
  const pos = [], idx = [];
  for (let j = 0; j <= rings; j++) {
    const y = y0 + (y1 - y0) * (j / rings), w = width(y), d = depth(y);
    for (let k = 0; k <= seg; k++) {
      const a = Math.PI + Math.PI * (k / seg);               // from the left edge, under, to the right edge
      pos.push((w / 2) * Math.cos(a), y, topZ + d * Math.sin(a));
    }
  }
  for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) {
    const a = j * (seg + 1) + k, b = a + seg + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function strat() {
  const g = new THREE.Group();
  const S = STRAT;
  const chrome = phys({ color: "#E8E8EA", metalness: 1, roughness: 0.14 });
  const aged = phys({ color: "#EFE5C8", roughness: 0.42, clearcoat: 0.3 });  // aged white plastic
  const black = std({ color: "#111113", roughness: 0.5 });

  // ----- body: extruded outline with a rounded (beveled) edge -----
  const bevel = 0.06;
  const bodyShape = stratBodyShape();
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: S.top - 2 * bevel, steps: 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 40 });
  bodyGeo.translate(0, 0, bevel);
  // Flat front projection for UVs. ExtrudeGeometry is non-indexed (each
  // triangle has its own 3 vertices), so each triangle can choose the front
  // or the back half of the finish map by where its center is.
  const U = T.STRAT_UV, P = bodyGeo.attributes.position, uv = bodyGeo.attributes.uv;
  for (let i = 0; i < P.count; i += 3) {
    const back = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2) < 1.5 * S.top;
    for (let k = i; k < i + 3; k++) {
      const u = (P.getX(k) - U.x0) / (U.x1 - U.x0), v = (P.getY(k) - U.y0) / (U.y1 - U.y0);
      uv.setXY(k, back ? 1 - u * 0.5 : u * 0.5, v);
    }
  }
  const fin = T.stratFinish();
  const paint = phys({ ...fin, color: "#ffffff", roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, normalScale: new THREE.Vector2(0.5, 0.5) });
  const body = new THREE.Mesh(bodyGeo, paint); g.add(shadows(body));

  // ----- pickguard (3-ply: the bevel shows the black middle layer) -----
  const guard = new THREE.Mesh(new THREE.ExtrudeGeometry(stratGuardShape(), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1, curveSegments: 24 }),
    [phys({ color: "#EDE3C9", roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 }), std({ color: "#1A1A1A", roughness: 0.5 })]);
  guard.position.z = S.top + 0.006; g.add(shadows(guard));
  const gTop = S.top + 0.024;
  const screwGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8);
  for (const [x, y] of [[0.36, 3.6], [0.86, 3.1], [1.0, 2.3], [1.24, 1.6], [0.95, 1.0], [0.56, 1.25], [-0.55, 1.25], [-0.9, 1.6], [-0.9, 2.6], [-0.98, 3.4], [-0.5, 3.8]]) {
    const sc = new THREE.Mesh(screwGeo, chrome); sc.rotation.x = Math.PI / 2; sc.position.set(x, y, gTop); g.add(sc);
  }

  // ----- pickups: three single coils with six pole pieces each -----
  const pickupGeo = new RoundedBoxGeometry(0.7, 0.18, 0.07, 2, 0.03), poleGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8);
  for (const [dy, tilt] of [[0.41, -9], [0.97, 0], [1.6, 0]]) {
    const pu = new THREE.Group(); pu.position.set(0, S.saddleY + dy, gTop + 0.02); pu.rotation.z = deg(tilt);
    pu.add(shadows(new THREE.Mesh(pickupGeo, aged)));
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(poleGeo, chrome); p.rotation.x = Math.PI / 2; p.position.set(-0.24 + i * 0.096, 0, 0.036); pu.add(p); }
    g.add(pu);
  }

  // ----- bridge: tremolo plate, six saddles, and the whammy arm -----
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.6, 0.03, 2, 0.01), chrome); plate.position.set(0, 1.5, S.top + 0.015); g.add(shadows(plate));
  const saddleGeo = new RoundedBoxGeometry(0.09, 0.16, 0.09, 2, 0.02);
  const stringX = (i, y) => { const t = (y - S.saddleY) / S.scale; return (-0.28 + i * 0.112) * (1 - t) + (-0.18 + i * 0.072) * t; };
  // Saddles are staggered (intonation): thicker strings need a slightly longer length.
  const stagger = [-0.07, -0.05, -0.04, 0, -0.03, 0];
  for (let i = 0; i < 6; i++) { const sd = new THREE.Mesh(saddleGeo, chrome); sd.position.set(stringX(i, S.saddleY), S.saddleY - 0.04 + stagger[i], S.top + 0.075); g.add(sd); }
  const arm = new THREE.CatmullRomCurve3([v3(0.3, 1.3, S.top + 0.02), v3(0.32, 1.28, S.top + 0.16), v3(0.42, 1.12, S.top + 0.2), v3(0.8, 0.62, S.top + 0.22), v3(1.0, 0.36, S.top + 0.22)]);
  g.add(shadows(new THREE.Mesh(new THREE.TubeGeometry(arm, 30, 0.016, 6), chrome)));
  const armTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), aged); armTip.position.set(1.04, 0.3, S.top + 0.22); armTip.rotation.z = deg(36); g.add(armTip);

  // ----- controls: volume, two tones, the 5-way switch, and the output jack -----
  const knobGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.1, 24);
  for (const [x, y] of [[0.8, 1.95], [0.98, 1.6], [1.06, 1.25]]) {
    const k = new THREE.Mesh(knobGeo, aged); k.rotation.x = Math.PI / 2; k.position.set(x, y, gTop + 0.05); g.add(shadows(k));
  }
  const slot = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.3, 0.004, 1, 0.002), black); slot.position.set(0.7, 2.42, gTop + 0.001); slot.rotation.z = deg(-35); g.add(slot);
  const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.06, 4, 8), aged); tip.position.set(0.74, 2.37, gTop + 0.07); tip.rotation.set(Math.PI / 2, 0, deg(-35)); g.add(tip);
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24), chrome); jack.scale.set(1.6, 1, 1); jack.rotation.set(Math.PI / 2, 0, deg(38)); jack.position.set(1.05, 0.5, S.top + 0.002); g.add(jack);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 16), black); hole.rotation.x = Math.PI / 2; hole.position.set(1.05, 0.5, S.top + 0.004); g.add(hole);
  for (const [x, y, z] of [[0, -0.05, 0.22], [-1.05, 4.67, 0.22]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.06, 12), chrome); b.position.set(x, y, z); g.add(b); }   // strap buttons

  // ----- neck: maple back, rosewood fretboard, frets, dot inlays -----
  const heelY = fretY(21) - 0.1, maple = phys({ color: "#D8B47E", roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  const width = (y) => 0.56 - 0.14 * Math.min(1, (y - heelY) / (S.nutY - heelY));
  const depth = (y) => (y < S.nutY - 0.05 ? 0.2 : 0.2 - 0.06 * Math.min(1, (y - S.nutY + 0.05) / 0.3));   // thins into the headstock
  g.add(shadows(new THREE.Mesh(neckGeometry(heelY, S.nutY + 0.25, width, depth, S.boardTop - 0.06), maple)));
  const boardShape = new THREE.Shape([new THREE.Vector2(-0.28, heelY), new THREE.Vector2(0.28, heelY), new THREE.Vector2(0.21, S.nutY), new THREE.Vector2(-0.21, S.nutY)]);
  const board = new THREE.Mesh(new THREE.ExtrudeGeometry(boardShape, { depth: 0.06, bevelEnabled: false }), std({ color: "#3A2418", roughness: 0.62 }));
  board.position.z = S.boardTop - 0.06; g.add(shadows(board));
  const fretGeo = new THREE.BoxGeometry(1, 0.014, 0.016), nickel = phys({ color: "#D8D4CC", metalness: 1, roughness: 0.25 });
  for (let n = 1; n <= 21; n++) { const f = new THREE.Mesh(fretGeo, nickel); f.scale.x = width(fretY(n)); f.position.set(0, fretY(n), S.boardTop + 0.006); g.add(f); }
  const dotGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.004, 12), clay = std({ color: "#E6DCC4", roughness: 0.5 });
  const dot = (x, y) => { const d = new THREE.Mesh(dotGeo, clay); d.rotation.x = Math.PI / 2; d.position.set(x, y, S.boardTop + 0.001); g.add(d); };
  for (const n of [3, 5, 7, 9, 15, 17, 19, 21]) dot(0, (fretY(n) + fretY(n - 1)) / 2);
  dot(-0.09, (fretY(12) + fretY(11)) / 2); dot(0.09, (fretY(12) + fretY(11)) / 2);
  const nut = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.05), std({ color: "#F1E9D6", roughness: 0.4 })); nut.position.set(0, S.nutY, S.boardTop + 0.02); g.add(nut);

  // ----- headstock with six tuners in a line, and a string tree -----
  const head = new THREE.Mesh(new THREE.ExtrudeGeometry(stratHeadShape(), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 }), maple);
  head.position.set(0, S.nutY, S.boardTop - 0.06 - 0.12); g.add(shadows(head));
  const headFace = S.boardTop - 0.06;
  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), bushGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14);
  const keyGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), housingGeo = new RoundedBoxGeometry(0.18, 0.16, 0.1, 2, 0.02);
  const posts = [];
  for (let i = 0; i < 6; i++) {
    const p = v3(-0.33, S.nutY + 0.3 + (5 - i) * 0.255, headFace);   // low E string goes to the post nearest the nut
    posts[i] = p;
    const post = new THREE.Mesh(postGeo, chrome); post.rotation.x = Math.PI / 2; post.position.set(p.x, p.y, headFace + 0.07); g.add(post);
    const bush = new THREE.Mesh(bushGeo, chrome); bush.rotation.x = Math.PI / 2; bush.position.set(p.x, p.y, headFace + 0.01); g.add(bush);
    const box = new THREE.Mesh(housingGeo, chrome); box.position.set(p.x - 0.05, p.y, headFace - 0.2); g.add(box);   // gear housing on the back
    g.add(rod(v3(p.x - 0.12, p.y, headFace - 0.2), v3(-0.66, p.y, headFace - 0.2), 0.015, chrome));
    const key = new THREE.Mesh(keyGeo, chrome); key.scale.set(1, 1, 0.7); key.position.set(-0.72, p.y, headFace - 0.2); g.add(key);   // flat side faces along the neck
  }
  const tree = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), chrome); tree.rotation.x = Math.PI / 2; tree.position.set(-0.09, S.nutY + 0.72, headFace + 0.03); g.add(tree);

  // ----- strings: bridge saddle -> nut, then nut -> tuner post -----
  const strMat = phys({ color: "#E4E1DA", metalness: 1, roughness: 0.25 });
  const strings = [];
  for (let i = 0; i < 6; i++) {
    const r = 0.0045 + (5 - i) * 0.0011;
    const a = v3(stringX(i, S.saddleY), S.saddleY + stagger[i], S.top + 0.125), b = v3(stringX(i, S.nutY), S.nutY, S.boardTop + 0.045);
    const st = rod(a, b, r, strMat, 5); st.castShadow = false; g.add(st); strings.push(st);
    const post = posts[i];
    const end = rod(b, v3(post.x, post.y, headFace + 0.1 - i * 0.008), r, strMat, 5); end.castShadow = false; g.add(end);
    const back = rod(a, v3(a.x, 1.3, S.top + 0.03), r, strMat, 5); back.castShadow = false; g.add(back);   // into the trem block
  }
  // After a strum the strings blur sideways and settle (a decaying wobble).
  // Each string mesh is a cylinder whose local x is "sideways", so scaling x
  // makes it look like it is vibrating.
  let strumAt = -10;
  g.userData.strum = (t) => { strumAt = t; };
  g.userData.update = (t) => {
    const e = t - strumAt;
    strings.forEach((st, i) => { st.scale.x = e < 1.5 ? 1 + Math.abs(Math.sin(e * 80 + i)) * 3 * Math.exp(-e * 3) : 1; });
  };
  // What the stand needs to know to hold this guitar (see guitarStand).
  g.userData.standFit = { bottomY: bottomAt(bodyShape, 0.7) - bevel, cradleX: 0.7, midZ: S.top / 2, backZ: 0, topY: 4.02, yokeY: S.nutY - 0.55, neckBackZ: S.boardTop - 0.06 - 0.2 };
  return g;
}

/** Lowest point of a shape's outline near a given x (where a stand's cradle touches it). */
function bottomAt(shape, x) {
  let best = Infinity;
  for (const p of shape.getPoints(64)) if (Math.abs(Math.abs(p.x) - x) < 0.08) best = Math.min(best, p.y);
  return best;
}

/** Floor guitar stand: an A-frame of steel tube with a padded cradle for the
 *  body and a padded yoke for the neck. It is built to fit one guitar (`fit`,
 *  in that guitar's own units). Stand-local: floor at y = 0, the guitar faces
 *  +z and leans back by `lean`. userData.mount says where to put the guitar. */
export function guitarStand(fit, lean = deg(10)) {
  const g = new THREE.Group();
  const tube = std({ color: "#1B1B1D", metalness: 0.6, roughness: 0.4 });
  const foam = std({ color: "#2B2A29", roughness: 0.95 });
  const rubber = std({ color: "#121212", roughness: 0.8 });
  // u: along the guitar's neck, n: out of its top. Any guitar point (x, y, z)
  // ends up at  mount + x * (1,0,0) + y * u + z * n.
  const u = v3(0, Math.cos(lean), -Math.sin(lean)), n = v3(0, Math.sin(lean), Math.cos(lean));
  const at = (y, z) => mount.clone().addScaledVector(u, y).addScaledVector(n, z);
  const cradleH = 1.15, padR = 0.065;
  // Choose the mount so the body's bottom edge sits right on the cradle pads.
  const mount = v3(0, cradleH, 0).addScaledVector(u, -fit.bottomY).addScaledVector(n, -fit.midZ);

  // Yoke: a padded U the neck rests in, opening toward the front.
  const contact = at(fit.yokeY, fit.neckBackZ), R = 0.27;
  const yoke = new THREE.Group(); yoke.position.copy(contact).addScaledVector(n, R - 0.04);
  yoke.quaternion.setFromUnitVectors(UP, u);                    // the U's plane is square to the neck
  const U = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 8, 24, Math.PI), tube); U.rotation.x = -Math.PI / 2; yoke.add(shadows(U));
  const pad = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 8, 16, Math.PI * 0.6), foam); pad.rotation.set(-Math.PI / 2, 0, Math.PI * 0.2); yoke.add(pad);
  g.add(yoke);
  const top = yoke.position.clone().addScaledVector(n, -R - 0.02);

  // Mast: from the yoke down to a hub near the floor, behind the body.
  const behind = at(0, fit.backZ - 0.45);
  const hub = v3(0, 0.3, behind.z);
  g.add(rod(top, hub, 0.035, tube));
  // Front legs splay out to the sides; the cradle arms come forward from the hub.
  for (const sx of [-1, 1]) {
    const foot = v3(sx * 1.0, 0.04, hub.z + 0.75);
    g.add(rod(hub, foot, 0.03, tube));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), rubber); f.scale.y = 0.6; f.position.copy(foot); g.add(f);
    const k = v3(sx * fit.cradleX, cradleH - padR, 0.12);
    g.add(rod(hub.clone().lerp(foot, 0.25), k, 0.025, tube));
    // padded cradle bar under the body, with a lip at the front so it can't slide off
    const bar = rod(v3(k.x, k.y, -0.25), v3(k.x, k.y, 0.32), padR, foam, 12); g.add(bar);
    g.add(rod(v3(k.x, k.y, 0.32), v3(k.x, cradleH + 0.22, 0.4), 0.045, foam, 10));
  }
  // Rear leg hinged on the mast, ending in a T-shaped foot.
  const hinge = hub.clone().lerp(top, 0.45), rear = v3(0, 0.04, hinge.z - 1.1);
  g.add(rod(hinge, rear, 0.03, tube), rod(v3(-0.6, 0.04, rear.z), v3(0.6, 0.04, rear.z), 0.03, tube));
  for (const sx of [-0.6, 0.6]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), rubber); f.scale.y = 0.6; f.position.set(sx, 0.04, rear.z); g.add(f); }
  g.userData.mount = { pos: mount, lean };
  return g;
}

/** A hardcover book standing upright, spine toward +z: two cloth boards that
 *  overhang a page block, and a rounded spine carrying the title texture. */
function hardcover(th, h, D, color, spineTex, seed = 0) {
  const g = new THREE.Group();
  const cloth = set("bookcloth", () => T.fabricSet({ kind: "bookcloth", color: "#FFFFFF", repeat: [5, 7] }));
  const board = phys({ color, roughness: 0.75, sheen: 0.25, sheenColor: new THREE.Color("#ffffff"), normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) });
  const edges = set("page-edges-v", () => { const t = T.pageEdges(); t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t; });
  const pageMat = std({ map: edges, roughness: 0.92 });
  const bt = 0.045;
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new RoundedBoxGeometry(bt, h, D, 2, 0.018), board); c.position.x = sx * (th / 2 - bt / 2); g.add(c); }
  const block = new THREE.Mesh(new THREE.BoxGeometry(th - 2 * bt, h - 0.1, D - 0.08), pageMat); block.position.z = -0.04; g.add(block);
  const spine = new THREE.Mesh(new RoundedBoxGeometry(th, h, 0.1, 3, Math.min(0.045, th / 4)), [board, board, board, board, std({ map: spineTex, roughness: 0.6, normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.3, 0.3) }), board]);
  spine.position.z = D / 2 - 0.05; g.add(spine);
  return g;
}

/** Shelf books, one per skill group. Clicking any of them opens Skills. */
export function skillBooks(titles) {
  const g = new THREE.Group();
  const colors = ["#2B3A5C", "#B5452E", "#5E7A3E", "#5E4A63", "#B5832E", "#3E5A7A"];
  let x = 0.2, prevH = 0;
  titles.forEach((title, i) => {
    const h = 2.2 + ((i * 37) % 7) / 10, color = colors[i % colors.length], th = 0.5 + ((i * 13) % 3) / 10;
    const b = hardcover(th, h, 1.4, color, T.bookSpine(title, color), i);
    if (i === titles.length - 1) {
      // The last book leans back against its neighbour. It stands on its
      // bottom-left corner; its left side touches the neighbour's top corner
      // (or its own top corner touches the neighbour's side if it's shorter).
      // Rotating by +a about z tips the top toward -x (toward the neighbour).
      const a = deg(14), touchH = Math.min(prevH, h * Math.cos(a));
      const cornerX = x - 0.04 + touchH * Math.tan(a);
      b.rotation.z = a;
      // center = corner + (half width, half height) rotated by a
      b.position.set(cornerX + (th / 2) * Math.cos(a) - (h / 2) * Math.sin(a), (th / 2) * Math.sin(a) + (h / 2) * Math.cos(a), 0);
    } else b.position.set(x + th / 2, h / 2, 0);
    g.add(shadows(b)); x += th + 0.04; prevH = h;
  });
  // Bookend: a bent steel L (one plate under the books, one standing up).
  const steel = phys({ color: "#2F2F33", metalness: 0.8, roughness: 1, ...metal("cast"), normalScale: new THREE.Vector2(0.3, 0.3) });
  const up = new THREE.Mesh(new RoundedBoxGeometry(0.06, 1.3, 1.1, 2, 0.025), steel); up.position.set(-0.05, 0.65, 0); g.add(shadows(up));
  const foot = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.03, 1.1, 2, 0.012), steel); foot.position.set(0.4, 0.015, 0); g.add(shadows(foot));
  return g;
}

/* ============================== DECOR ============================== */

export function mug() {
  const g = new THREE.Group();
  // Thrown stoneware: a slightly bellied wall, a rolled lip, and a foot ring.
  const prof = [[0, 0.01], [0.36, 0.01], [0.4, 0.0], [0.43, 0.04], [0.45, 0.3], [0.455, 0.7], [0.445, 0.93], [0.43, 0.97], [0.41, 0.965], [0.405, 0.92], [0.41, 0.3], [0.38, 0.12], [0, 0.11]];
  const glazeSet = set("glaze-red", () => T.ceramicSet({ color: "#C2352B" }));
  const glaze = phys({ ...glazeSet, roughness: 1, clearcoat: 0.6, clearcoatRoughness: 0.12, normalScale: new THREE.Vector2(0.3, 0.3) });
  g.add(shadows(new THREE.Mesh(lathe(prof, 56), glaze)));
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.41, 40), phys({ color: "#2E170A", roughness: 0.08, clearcoat: 1 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.78; g.add(coffee);
  const crema = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.41, 40), phys({ color: "#6B3E1E", roughness: 0.3, transparent: true, opacity: 0.6 }));
  crema.rotation.x = -Math.PI / 2; crema.position.y = 0.781; g.add(crema);
  // Handle: an oval loop swept as a tube, thicker where it joins the body.
  const hc = new THREE.CatmullRomCurve3([v3(0.43, 0.8), v3(0.62, 0.82), v3(0.74, 0.66), v3(0.73, 0.4), v3(0.6, 0.24), v3(0.44, 0.22)]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(hc, 32, 0.055, 12), glaze); handle.scale.z = 0.8; g.add(shadows(handle));
  // Cork coaster with a rounded edge.
  const cork = set("cork", () => T.corkSet({ repeat: [1, 1] }));
  const coaster = new THREE.Mesh(lathe([[0, -0.05], [0.6, -0.05], [0.62, -0.03], [0.62, -0.01], [0.6, 0], [0, 0]], 48), std({ ...cork, roughness: 1, normalScale: new THREE.Vector2(0.7, 0.7) }));
  g.add(shadows(coaster));
  // Steam: soft sprites that rise, drift, and fade.
  const puff = T.canvasTexture(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,250,240,.55)"); gr.addColorStop(1, "rgba(255,250,240,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const sprites = [];
  for (let i = 0; i < 7; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 }));
    sp.userData.off = i / 7; g.add(sp); sprites.push(sp);
  }
  let boost = 0;
  g.userData.puff = () => { boost = 1; };
  g.userData.update = (t, dt) => {
    boost = Math.max(0, boost - dt * 0.5);
    for (const sp of sprites) {
      const k = (t * 0.18 + sp.userData.off) % 1;
      sp.position.set(Math.sin(k * 6 + sp.userData.off * 10) * 0.12, 0.9 + k * 1.6, Math.cos(k * 5) * 0.08);
      const sc = 0.25 + k * 0.6; sp.scale.set(sc, sc, sc);
      sp.material.opacity = Math.sin(k * Math.PI) * (0.35 + boost * 0.5);
    }
  };
  g.add(blob(1.3, 1.3));
  return g;
}

export function waterGlass() {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.34, 0], [0.36, 0.02], [0.4, 1.3], [0.37, 1.3], [0.33, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = phys({ color: "#ffffff", transmission: 1, roughness: 0.03, ior: 1.5, thickness: 0.15, attenuationColor: new THREE.Color("#EEF8F4"), attenuationDistance: 2, side: THREE.DoubleSide });
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glass); cup.userData.isGlass = true; g.add(cup);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.33, 0.8, 40), phys({ color: "#DDEFF2", transmission: 1, roughness: 0.02, ior: 1.33, thickness: 0.6 }));
  water.position.y = 0.46; water.userData.isGlass = true; g.add(water);
  g.add(blob(1.1, 1.1));
  return g;
}

/** A cylinder running from point a to point b (used for tubes, rods, arms).
 *  CylinderGeometry stands along +y, so we rotate +y onto the direction a->b
 *  with a quaternion and put the middle of the cylinder halfway between. */
const UP = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, mat, seg = 10) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return shadows(m);
}
const v3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** Architect-style desk lamp. Built in its own flat 2D plane (x = forward,
 *  y = up) from a few joint points, so every arm starts exactly where the
 *  previous one ends: base -> shoulder -> elbow -> head. main.js rotates the
 *  lamp so "forward" points across the desk, away from the wall. */
export function lamp() {
  const g = new THREE.Group();
  // Powder-coated steel (fine orange-peel texture) with brushed steel parts.
  const metal = phys({ color: "#2F3A33", metalness: 0.35, roughness: 1, ...metal_("cast"), clearcoat: 0.35, clearcoatRoughness: 0.35, normalScale: new THREE.Vector2(0.3, 0.3) });
  const steel = phys({ color: "#B9B4AA", metalness: 1, roughness: 1, ...metal_("brushed") });
  // Joint positions (lamp-local units, before main.js scales by 0.8)
  const J0 = v3(0, 0.38), J1 = v3(0.5, 3.4), J2 = v3(2.7, 3.75);

  // Weighted base: a stepped, domed casting instead of a plain disc.
  const base = new THREE.Mesh(lathe([[0, 0], [0.8, 0], [0.84, 0.03], [0.84, 0.08], [0.8, 0.12], [0.6, 0.18], [0.3, 0.24], [0.16, 0.26], [0.14, 0.3], [0, 0.3]], 48), metal); g.add(shadows(base));
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.01, 40), std({ color: "#3A2E26", roughness: 1 })); felt.position.y = 0.004; g.add(felt);
  const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), steel); sw.position.set(-0.4, 0.24, 0.25); g.add(sw);
  const post = rod(v3(0, 0.2), J0, 0.09, metal); g.add(post);
  // Hinges are short discs whose axis is along z, the axis the arms swing on.
  const hingeGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.26, 16);
  for (const p of [J0, J1, J2]) { const h = new THREE.Mesh(hingeGeo, metal); h.rotation.x = Math.PI / 2; h.position.copy(p); g.add(shadows(h)); }
  // Each arm is two parallel rods, one on each side of the hinge.
  for (const z of [-0.08, 0.08]) {
    g.add(rod(v3(J0.x, J0.y, z), v3(J1.x, J1.y, z), 0.045, metal));
    g.add(rod(v3(J1.x, J1.y, z), v3(J2.x, J2.y, z), 0.045, metal));
  }
  // Balance spring alongside the lower arm: a tube that follows a helix.
  const sa = J0.clone().lerp(J1, 0.08), sb = J0.clone().lerp(J1, 0.62);   // spring ends, measured along the arm
  const axis = new THREE.Vector3().subVectors(sb, sa);
  const n1 = v3(-axis.y, axis.x).normalize(), n2 = v3(0, 0, 1);   // two directions across the spring
  const side = n1.clone().multiplyScalar(0.2);                       // sits a little off the arm
  const coil = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160, a = t * Math.PI * 2 * 22;                       // 22 turns
    coil.push(sa.clone().addScaledVector(axis, t).add(side).addScaledVector(n1, Math.cos(a) * 0.05).addScaledVector(n2, Math.sin(a) * 0.05));
  }
  g.add(shadows(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 320, 0.012, 4), steel)));
  // small hooks tie both spring ends back to the arm
  g.add(rod(J0.clone().lerp(J1, 0.04), sa.clone().add(side), 0.02, steel), rod(sb.clone().add(side), J0.clone().lerp(J1, 0.68), 0.02, steel));

  // Head: hangs below the last hinge and tilts a little forward, so the
  // light falls on the desk in front of the lamp.
  const head = new THREE.Group(); head.position.copy(J2); head.rotation.z = deg(14); g.add(head);
  head.add(rod(v3(0, 0), v3(0, -0.28), 0.07, metal));
  // Shade: red enamel outside with a rolled bead at the rim, a matte white
  // reflector inside (so the inside glows when the bulb is on), and a ring
  // of vent holes round the neck.
  const shadeProf = [[0, -0.17], [0.13, -0.2], [0.3, -0.25], [0.36, -0.3], [0.46, -0.52], [0.78, -0.98], [0.83, -1.03], [0.85, -1.07], [0.83, -1.1], [0.8, -1.09]];
  const enamel = phys({ color: "#C2352B", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, normalMap: maps().ceramic, normalScale: new THREE.Vector2(0.08, 0.08) });
  const shade = new THREE.Mesh(lathe(shadeProf.slice().reverse(), 56), enamel);   // bottom-to-top order = normals face outward
  head.add(shadows(shade));
  const liner = new THREE.Mesh(lathe(shadeProf.slice(0, 7).map(([x, y]) => [x * 0.965, y - 0.01]).reverse(), 56), std({ color: "#FFF6E6", roughness: 0.6, side: THREE.BackSide, emissive: "#FFD9A0", emissiveIntensity: 0.35 }));
  head.add(liner);
  const vent = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 40), steel); vent.rotation.x = Math.PI / 2; vent.position.y = -0.28; head.add(vent);
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#FFF2CC" });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bulbMat); bulb.position.y = -0.62; head.add(bulb);
  // A spotlight shaped by the shade throws a warm pool onto the desk (with
  // soft shadows on the higher tiers, see main.js), plus a faint point light
  // for the glow that spills out of the shade onto the wall.
  const light = new THREE.SpotLight("#FFC37E", 38, 16, deg(48), 0.8, 1.6); light.position.y = -0.7; head.add(light);
  light.target.position.set(0.2, -5, 0); head.add(light.target);
  light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.0008; light.shadow.normalBias = 0.03; light.shadow.radius = 6;
  Object.assign(light.shadow.camera, { near: 0.3, far: 16 });
  const glow = new THREE.PointLight("#FFB870", 1.6, 5, 2); glow.position.y = -0.5; head.add(glow);
  g.userData.light = light;
  // Hidden detail: clicking the lamp switches it on and off.
  let on = true;
  g.userData.toggle = () => { on = !on; light.visible = glow.visible = on; bulbMat.color.set(on ? "#FFF2CC" : "#5A4A3A"); liner.material.emissiveIntensity = on ? 0.35 : 0; return on; };
  g.add(blob(1.8, 1.8));
  return g;
}

/** Terracotta pot with a rolled rim, a saucer and dark soil. Returns the
 *  group and the soil height so plants can sit in it. */
function terracottaPot(r = 0.5, h = 0.8) {
  const g = new THREE.Group();
  const clay = set("terracotta", () => T.ceramicSet({ kind: "terracotta" }));
  const potMat = phys({ ...clay, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) });
  const k = r / 0.5;
  const pot = new THREE.Mesh(lathe([[0, 0.02], [0.37 * k, 0.02], [0.39 * k, 0.05], [0.47 * k, h - 0.16], [0.47 * k, h - 0.15], [0.53 * k, h - 0.13], [0.545 * k, h - 0.04], [0.53 * k, h], [0.46 * k, h], [0.45 * k, h - 0.12], [0.36 * k, 0.12], [0, 0.12]], 40), potMat);
  g.add(shadows(pot));
  const saucer = new THREE.Mesh(lathe([[0, 0], [0.5 * k, 0], [0.56 * k, 0.03], [0.58 * k, 0.1], [0.55 * k, 0.11], [0.52 * k, 0.04], [0, 0.04]], 40), potMat);
  g.add(shadows(saucer));
  const soilTex = T.canvasTexture(128, 128, (c, w, hh) => { c.fillStyle = "#3B2A1E"; c.fillRect(0, 0, w, hh); for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? "rgba(20,12,6,.5)" : "rgba(140,110,80,.35)"; c.fillRect((i * 7919) % w, (i * 104729) % hh, 2 + (i % 3), 2); } });
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.45 * k, 24), std({ map: soilTex, roughness: 1, normalMap: maps().plaster, normalScale: new THREE.Vector2(1.2, 1.2) }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = h - 0.08; g.add(soil);
  return { g, soilY: h - 0.08 };
}

const leafMat = (color, sheen = "#C8E0A0") => phys({ color, roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color(sheen), side: THREE.DoubleSide, clearcoat: 0.25, clearcoatRoughness: 0.5, normalMap: maps().ceramic, normalScale: new THREE.Vector2(0.15, 0.15) });

/** Window-sill plant: an aloe-like rosette of thick curved blades, each
 *  folded along its midrib and drooping a little at the tip. */
export function plant() {
  const g = new THREE.Group();
  const { g: pot, soilY } = terracottaPot();
  g.add(pot);
  const mats = [leafMat("#4F6E34"), leafMat("#6E8B4E"), leafMat("#5D7B3F")];
  const leaves = new THREE.Group(); leaves.position.y = soilY; g.add(leaves);
  for (let i = 0; i < 16; i++) {
    const inner = i >= 9, len = inner ? 0.75 + (i % 3) * 0.12 : 1.05 + (i % 4) * 0.12;
    const geo = leafGeo(len, inner ? 0.2 : 0.26, { shape: "blade", fold: 0.55, arch: inner ? 0.08 : 0.22, twist: (i % 2 ? 1 : -1) * 0.4 });
    const leaf = new THREE.Mesh(geo, mats[i % 3]);
    const pivot = new THREE.Group(); pivot.rotation.y = i * 2.399; leaves.add(pivot);   // golden angle: no two leaves line up
    leaf.rotation.x = -deg(inner ? 12 + (i % 3) * 6 : 28 + (i % 4) * 10);
    pivot.add(shadows(leaf));
  }
  // Leans toward the window, like a plant that actually photosynthesizes.
  leaves.rotation.z = deg(8);
  let rustle = 0;
  g.userData.rustle = () => { rustle = 1; };
  g.userData.update = (t, dt) => {
    rustle = Math.max(0, rustle - dt * 1.5);
    leaves.rotation.x = Math.sin(t * 18) * 0.06 * rustle + Math.sin(t * 0.8) * 0.01;
  };
  g.add(blob(1.4, 1.4));
  return g;
}

/** Pothos on the shelf: a mound of heart-shaped leaves, with a few vines
 *  that trail over the front edge of the shelf and hang down the wall.
 *  Each vine is a curve; leaves sit along it on short stems, alternating sides. */
function pothos() {
  const g = new THREE.Group();
  const { g: pot, soilY } = terracottaPot(0.42, 0.7);
  g.add(pot);
  const mats = [leafMat("#4E7A36", "#D8F0A8"), leafMat("#6A9444", "#E0F4B0"), leafMat("#3F6A2E", "#C8E0A0")];
  const vineMat = std({ color: "#6B7F3A", roughness: 0.7 });
  const heart = leafGeo(0.34, 0.3, { shape: "heart", fold: 0.3, arch: 0.15 });
  const look = new THREE.Object3D();
  const addLeaf = (pos, dir, i, s = 1) => {
    const m = new THREE.Mesh(heart, mats[i % 3]);
    m.position.copy(pos); m.scale.setScalar(s);
    look.position.copy(pos).add(dir); m.lookAt(look.position); m.rotateX(-Math.PI / 2 + 0.5); m.rotateY((i % 2 ? 1 : -1) * 0.9);
    g.add(shadows(m));
  };
  // the mound on top of the pot
  for (let i = 0; i < 30; i++) {
    const a = i * 2.399, r = 0.05 + (i % 6) * 0.07, y = soilY + 0.05 + (i % 4) * 0.08;
    addLeaf(v3(Math.cos(a) * r, y, Math.sin(a) * r), v3(Math.cos(a), 0.7, Math.sin(a)), i, 1 + (i % 3) * 0.12);
  }
  // trailing vines: out of the pot, over the shelf edge (shelf front is about
  // z = +0.8 from here, 0.32 below the pot base is the underside), down the wall
  const vines = [
    [v3(0.1, soilY, 0.15), v3(0.14, 0.14, 0.62), v3(0.12, 0.05, 0.86), v3(0.06, -0.35, 0.92), v3(0.1, -0.9, 0.9), v3(-0.02, -1.35, 0.88)],
    [v3(-0.2, soilY, 0.1), v3(-0.45, 0.14, 0.6), v3(-0.55, 0.05, 0.86), v3(-0.62, -0.35, 0.92), v3(-0.8, -0.75, 0.9), v3(-0.98, -1.05, 0.88)],
    [v3(0.3, soilY, 0.0), v3(0.7, 0.14, 0.5), v3(0.85, 0.05, 0.86), v3(0.95, -0.3, 0.92), v3(1.05, -0.6, 0.9)],
  ];

  const sway = [];
  vines.forEach((pts, vi) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const vg = new THREE.Group(); g.add(vg);
    vg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.012, 5), vineMat));
    const n = Math.round(curve.getLength() / 0.2);
    for (let i = 1; i < n; i++) {
      const t = i / n, p = curve.getPoint(t), tan = curve.getTangent(t);
      const sideDir = v3(i % 2 ? 1 : -1, 0, 0.6).normalize();
      const m = new THREE.Mesh(heart, mats[(i + vi) % 3]);
      m.position.copy(p); m.scale.setScalar(0.85 - t * 0.35);
      look.position.copy(p).add(sideDir).addScaledVector(tan, 0.3).add(v3(0, 0.5, 0)); m.lookAt(look.position); m.rotateX(-Math.PI / 2 + 0.7);
      vg.add(shadows(m));
    }
    sway.push(vg);
  });
  g.userData.update = (t) => { sway.forEach((vg, i) => { vg.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.012; }); };
  return g;
}

export function pencilCup() {
  const g = new THREE.Group();
  const glazeSet = set("glaze-navy", () => T.ceramicSet({ color: "#4A5C86" }));
  const glaze = phys({ ...glazeSet, roughness: 1, clearcoat: 0.6, clearcoatRoughness: 0.15, normalScale: new THREE.Vector2(0.3, 0.3) });
  const cup = new THREE.Mesh(lathe([[0, 0.01], [0.32, 0.01], [0.35, 0.0], [0.36, 0.04], [0.39, 0.97], [0.385, 1.01], [0.36, 1.01], [0.355, 0.97], [0.32, 0.09], [0, 0.08]], 48), glaze);
  g.add(shadows(cup));
  const wood = std({ color: "#E8C9A0", roughness: 0.8 }), lead = std({ color: "#2A2A2A", roughness: 0.5 });
  const brass = phys({ color: "#C9A24E", metalness: 1, roughness: 0.35 }), eraser = std({ color: "#E7908A", roughness: 0.9 });
  ["#F6B655", "#2B3A5C", "#C2352B", "#F6B655", "#5E7A3E"].forEach((c, i) => {
    const p = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), phys({ color: c, roughness: 0.35, clearcoat: 0.6 }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), wood); tip.position.y = 0.88;
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 6), lead); point.position.y = 0.97;
    p.add(shaft, tip, point);
    if (i % 2 === 0) {   // some pencils go in point-down, so you see the ferrule and eraser
      const fe = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.12, 10), brass); fe.position.y = -0.86;
      const er = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.06, 3, 8), eraser); er.position.y = -0.96;
      p.add(fe, er); p.rotation.x = Math.PI;
    }
    const wrap = new THREE.Group(); wrap.add(p);
    wrap.position.set(Math.cos(i * 1.3) * 0.15, 1.0, Math.sin(i * 1.3) * 0.15); wrap.rotation.set(Math.sin(i) * 0.25, 0, Math.cos(i * 2) * 0.25);
    g.add(shadows(wrap));
  });
  // a steel ruler standing in the cup
  const ruler = new THREE.Mesh(new RoundedBoxGeometry(0.16, 1.7, 0.012, 1, 0.005), phys({ color: "#C8CCD2", metalness: 1, roughness: 1, ...metal("brushed") }));
  ruler.position.set(-0.12, 1.1, -0.1); ruler.rotation.set(0.12, 0.4, 0.15); g.add(shadows(ruler));
  g.add(blob(1.1, 1.1));
  return g;
}

export function calendar() {
  const g = new THREE.Group();
  const page = paperMat(T.calendarPage());
  const back = phys({ color: "#3A2A22", roughness: 0.6, clearcoat: 0.3 });
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.04), [back, back, back, back, page, back]);
  front.position.set(0, 0.6, 0.22); front.rotation.x = deg(-18); g.add(shadows(front));
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.04), back);
  stand.position.set(0, 0.6, -0.22); stand.rotation.x = deg(18); g.add(shadows(stand));
  const rings = phys({ color: "#C9C9CC", metalness: 1, roughness: 0.3 });
  for (const x of [-0.3, 0.3]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 16), rings); r.position.set(x, 1.24, 0); r.rotation.y = Math.PI / 2; g.add(r); }
  return g;
}

/** Sticky note with handwriting. */
export function sticky(text, color) {
  const side = paperMat(null, { color });
  return shadows(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.006, 0.8), [side, side, paperMat(T.stickyNote(text, color)), side, side, side]));
}

/* ============================== ROOM DETAILS ============================== */

const HANDF = "Caveat, 'Comic Sans MS', cursive";

/** A pinned paper item for the corkboard: a thin box with a drawn face and a pin. */
function pinned(w, h, draw, pinColor, rot = 0) {
  const g = new THREE.Group();
  const face = T.canvasTexture(Math.round(w * 160), Math.round(h * 160), draw);
  const edge = std({ color: "#F4EEE2", roughness: 0.9 });
  const paper = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), [edge, edge, edge, edge, paperMat(face), edge]);
  paper.castShadow = true; paper.receiveShadow = true;
  g.add(paper);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), phys({ color: pinColor, roughness: 0.25, clearcoat: 1 }));
  pin.position.set(0, h / 2 - 0.14, 0.06); pin.castShadow = true; g.add(pin);
  g.rotation.z = deg(rot);
  return g;
}

/** Corkboard propped on the back of the desk. Each note is a small piece of
 *  the story: the QuakEscape route sketch, a docking score, a to-do card. */
export function corkboard() {
  const g = new THREE.Group();
  const W = 3.3, H = 2.3;
  // Cork granules with real height detail, in a rounded oak frame.
  const cork = set("cork-board", () => T.corkSet({ repeat: [2, 1.4] }));
  const back = std({ color: "#8E6440", roughness: 0.9 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.08), [back, back, back, back, std({ ...cork, roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8) }), back]);
  g.add(shadows(board));
  const frameMat = phys({ ...T.woodSet({ base: "#8A5530", seed: 31, w: 256, h: 64, rings: 20 }), roughness: 0.6, clearcoat: 0.2 });
  for (const [w, h, x, y] of [[W + 0.24, 0.13, 0, H / 2 + 0.06], [W + 0.24, 0.13, 0, -H / 2 - 0.06], [0.13, H + 0.24, -W / 2 - 0.06, 0], [0.13, H + 0.24, W / 2 + 0.06, 0]]) {
    const f = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.15, 3, 0.05), frameMat); f.position.set(x, y, 0.02); g.add(shadows(f));
  }
  // QuakEscape: a hand-drawn street graph with the shortest route in red.
  const route = pinned(1.35, 1.0, (c, w, h) => {
    c.fillStyle = "#FBF7EE"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(80,110,160,.25)"; c.lineWidth = 1;
    for (let x = 0; x < w; x += 14) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const N = [[30, 120], [70, 50], [110, 115], [150, 60], [185, 125], [130, 145]].map(([x, y]) => [x * w / 216, y * h / 160]);
    c.strokeStyle = "#5A4A40"; c.lineWidth = 2.5;
    [[0, 1], [0, 2], [1, 3], [2, 3], [2, 5], [3, 4], [5, 4], [1, 2]].forEach(([a, b]) => { c.beginPath(); c.moveTo(...N[a]); c.lineTo(...N[b]); c.stroke(); });
    c.strokeStyle = "#C2352B"; c.lineWidth = 5; c.beginPath(); c.moveTo(...N[0]); c.lineTo(...N[2]); c.lineTo(...N[5]); c.lineTo(...N[4]); c.stroke();
    N.forEach(([x, y], i) => { c.fillStyle = i === 4 ? "#5E7A3E" : "#2E2018"; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); });
    c.fillStyle = "#2E2018"; c.font = `600 22px ${HANDF}`; c.fillText("exit", N[4][0] - 18, N[4][1] + 26);
    c.fillText("QuakEscape route", 10, 22);
  }, "#C2352B", -4);
  route.position.set(-0.85, 0.35, 0.06); g.add(route);
  const dg = pinned(0.75, 0.75, (c, w, h) => {
    c.fillStyle = "#FFE07A"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(0,0,0,.06)"; c.fillRect(0, 0, w, 16);
    c.fillStyle = "#2E2018"; c.textAlign = "center"; c.font = `600 30px ${HANDF}`;
    c.fillText("ΔG −10.1", w / 2, h / 2); c.font = `600 22px ${HANDF}`; c.fillText("S100A8!", w / 2, h / 2 + 30);
  }, "#3E5A7A", 6);
  dg.position.set(0.55, 0.5, 0.06); g.add(dg);
  const todo = pinned(1.05, 0.72, (c, w, h) => {
    c.fillStyle = "#FFFDF7"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#C2352B"; c.fillRect(0, 26, w, 2);
    c.strokeStyle = "rgba(80,110,160,.3)"; for (let y = 50; y < h; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = "#2E2018"; c.font = `600 20px ${HANDF}`;
    c.fillText("to do", 10, 20);
    ["✓ update CV", "☐ tracker plugin", "☐ new strings"].forEach((t, i) => c.fillText(t, 12, 46 + i * 22));
  }, "#5E7A3E", 3);
  todo.position.set(0.95, -0.5, 0.06); g.add(todo);
  const polaroid = pinned(0.7, 0.85, (c, w, h) => {
    c.fillStyle = "#FBFAF6"; c.fillRect(0, 0, w, h);
    const gr = c.createLinearGradient(0, 0, 0, h * 0.7); gr.addColorStop(0, "#F6B655"); gr.addColorStop(1, "#C8693A");
    c.fillStyle = gr; c.fillRect(8, 8, w - 16, h * 0.68);
    c.fillStyle = "#FFF1CF"; c.beginPath(); c.arc(w * 0.62, h * 0.42, 14, 0, 7); c.fill();
    c.fillStyle = "#6E8B4E"; c.beginPath(); c.moveTo(8, h * 0.68 + 8); c.quadraticCurveTo(w * 0.4, h * 0.45, w - 8, h * 0.6); c.lineTo(w - 8, h * 0.68 + 8); c.fill();
  }, "#F2A65A", -8);
  polaroid.position.set(-0.6, -0.65, 0.06); g.add(polaroid);
  return g;
}

let _halo = null;
function haloMat() {
  if (!_halo) _halo = new THREE.SpriteMaterial({
    map: T.canvasTexture(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,200,120,.9)"); gr.addColorStop(0.25, "rgba(255,170,80,.35)"); gr.addColorStop(1, "rgba(255,150,60,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); }),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  });
  return _halo;
}

/** Warm fairy lights strung under the shelf. Each bulb is a tiny unlit
 *  sphere; bloom makes them glow. */
export function stringLights(x0, x1, y, z, sag = 0.35) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, x = x0 + (x1 - x0) * u;
    const local = (u * 2) % 1;                     // two sags
    pts.push(new THREE.Vector3(x, y - Math.sin(local * Math.PI) * sag, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.012, 5), std({ color: "#3A3530", roughness: 0.6 })));
  const bulbs = [];
  for (let i = 1; i < 14; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.1, 0.45) });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), m);
    b.position.copy(curve.getPoint(i / 14)); b.position.y -= 0.06; g.add(b); bulbs.push(m);
    const halo = new THREE.Sprite(haloMat()); halo.scale.setScalar(0.95); halo.position.copy(b.position); g.add(halo);
  }
  g.userData.update = (t) => { bulbs.forEach((m, i) => m.color.setRGB(2.0, 1.1, 0.45).multiplyScalar(0.85 + Math.sin(t * 1.3 + i * 1.7) * 0.15)); };
  return g;
}

/** Wall clock that shows the visitor's real local time. */
export function wallClock() {
  const g = new THREE.Group();
  const face = T.canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = "#FFF8EA"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.fillStyle = "#2E2018";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-2, -8, 4, i % 3 ? 10 : 18); c.restore(); }
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 48), phys({ color: "#C2352B", roughness: 0.35, clearcoat: 0.8 }));
  rim.rotation.x = Math.PI / 2; g.add(shadows(rim));
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.86, 48), std({ map: face, roughness: 0.7 })); dial.position.z = 0.081; g.add(dial);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.87, 48), phys({ transmission: 1, roughness: 0.05, thickness: 0.05, ior: 1.5, transparent: true, opacity: 0.25 }));
  glass.position.z = 0.1; glass.userData.isGlass = true; g.add(glass);
  const hand = (len, wid, z, color) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wid, len, 0.015), std({ color })); m.position.y = len / 2 - 0.08; p.add(m); p.position.z = z; g.add(p); return p; };
  const hh = hand(0.5, 0.07, 0.09, "#2E2018"), mm = hand(0.72, 0.045, 0.092, "#2E2018"), ss = hand(0.75, 0.018, 0.094, "#C2352B");
  g.userData.update = () => {
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, hr = (d.getHours() % 12) + m / 60;
    ss.rotation.z = -(s / 60) * Math.PI * 2; mm.rotation.z = -(m / 60) * Math.PI * 2; hh.rotation.z = -(hr / 12) * Math.PI * 2;
  };
  g.userData.update();
  return g;
}
