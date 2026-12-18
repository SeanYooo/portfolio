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

/* ============================== ROOM ============================== */

export const WINDOW = { x0: -8.5, x1: -2.5, y0: 2.6, y1: 9.6, z: -4.3 };
export const FLOOR_Y = -7.5;

export function room() {
  const g = new THREE.Group();
  const wallMat = std({ map: T.wallTexture(), roughness: 0.95, normalMap: maps().plaster, normalScale: new THREE.Vector2(0.35, 0.35) });

  // The back wall is four boxes around a hole. Sunlight can only reach the
  // desk through that hole, which draws the window-shaped patch of light.
  const W = WINDOW, t = 0.4;
  const piece = (x0, x1, y0, y1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, t), wallMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, W.z - t / 2);
    return shadows(m);
  };
  g.add(piece(-30, W.x0, -7.5, 20), piece(W.x1, 30, -7.5, 20), piece(W.x0, W.x1, -7.5, W.y0), piece(W.x0, W.x1, W.y1, 20));

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(60, 0.8, 0.15), std({ color: "#F4E6CF", roughness: 0.6 }));
  skirt.position.set(0, -7.1, W.z + 0.07); g.add(shadows(skirt));

  // Window frame: painted wood with rounded edges, plus cross bars.
  const frameMat = phys({ color: "#FBF1DF", roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4 });
  const cx = (W.x0 + W.x1) / 2, cy = (W.y0 + W.y1) / 2, fw = W.x1 - W.x0, fh = W.y1 - W.y0;
  const bar = (w, h, d, x, y, z = W.z - 0.1) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.05), frameMat); m.position.set(x, y, z); return shadows(m); };
  g.add(bar(fw + 0.7, 0.35, 0.55, cx, W.y0), bar(fw + 0.7, 0.35, 0.55, cx, W.y1), bar(0.35, fh, 0.55, W.x0, cy), bar(0.35, fh, 0.55, W.x1, cy));
  g.add(bar(0.16, fh, 0.3, cx, cy, W.z - 0.25), bar(fw, 0.16, 0.3, cx, cy, W.z - 0.25));
  g.add(bar(fw + 1.4, 0.22, 1.0, cx, W.y0 - 0.12, W.z + 0.38)); // sill

  // Glass pane: barely visible, catches a faint reflection.
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), phys({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.08, envMapIntensity: 1.5 }));
  pane.position.set(cx, cy, W.z - 0.26); g.add(pane);

  // The view outside: a painted golden-hour sky, low sun, rooftops, a tree.
  const sky = T.canvasTexture(1024, 1024, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#FFE7B5"); grd.addColorStop(0.55, "#FBC676"); grd.addColorStop(1, "#EE8A4C");
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    const sun = c.createRadialGradient(300, 640, 10, 300, 640, 460);
    sun.addColorStop(0, "rgba(255,253,240,1)"); sun.addColorStop(0.18, "rgba(255,243,205,.9)"); sun.addColorStop(1, "rgba(255,230,180,0)");
    c.fillStyle = sun; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(170,100,95,.40)";
    [[0, 760, 150, 264], [140, 820, 120, 204], [260, 720, 170, 304], [420, 790, 140, 234], [560, 680, 120, 344], [680, 770, 190, 254], [860, 740, 164, 284]].forEach(([x, y, ww, hh]) => c.fillRect(x, y, ww, hh));
    c.fillStyle = "rgba(140,80,80,.35)";
    [[40, 860, 200, 164], [300, 880, 260, 144], [620, 850, 220, 174], [840, 900, 184, 124]].forEach(([x, y, ww, hh]) => c.fillRect(x, y, ww, hh));
    c.fillStyle = "rgba(96,120,62,.9)";
    [[880, 120, 140], [780, 70, 100], [960, 280, 120], [840, 250, 90]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    c.strokeStyle = "rgba(70,50,40,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 520); c.quadraticCurveTo(500, 560, 1024, 500); c.stroke();
  });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(fw + 6, fh + 6), new THREE.MeshBasicMaterial({ map: sky }));
  skyMesh.position.set(cx, cy, W.z - 3.5);
  g.add(skyMesh);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), std({ map: T.plankTexture(), roughness: 0.65 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -7.5, 8); floor.receiveShadow = true;
  g.add(floor);

  // Wall shelf with metal brackets
  const shelfWood = T.woodSet({ base: "#A9693A", seed: 21, w: 512, h: 128, rings: 40 });
  const shelf = new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.32, 1.7, 2, 0.06), phys({ ...shelfWood, roughness: 0.55, clearcoat: 0.25 }));
  shelf.position.set(3.6, 4.5, W.z + 0.85); g.add(shadows(shelf));
  for (const x of [0.6, 6.6]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 1.2), std({ color: "#3A2A22", metalness: 0.6, roughness: 0.4 }));
    br.position.set(x, 4.0, W.z + 0.6); g.add(shadows(br));
  }
  const pl = plant(); pl.position.set(6.2, 4.66, W.z + 0.85); pl.scale.setScalar(0.85); g.add(pl);
  g.add(poppyPrint());
  return g;
}

function poppyPrint() {
  const g = new THREE.Group();
  const art = T.canvasTexture(400, 500, (c, w, h) => {
    c.fillStyle = "#F7EAD2"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(160,120,80,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    c.strokeStyle = "#4E6B35"; c.lineWidth = 6; c.beginPath(); c.moveTo(210, 470); c.bezierCurveTo(200, 380, 230, 300, 220, 220); c.stroke();
    const petal = (x, y, r, col, a) => { c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, y, r, r * 0.8, a, 0, 7); c.fill(); c.globalAlpha = 1; };
    petal(190, 180, 80, "#D2392E", 0.3); petal(260, 170, 70, "#B82A22", 1.2); petal(225, 215, 72, "#E0483A", 2.1); petal(215, 150, 55, "#C93229", 0.8);
    c.fillStyle = "#2A1A14"; c.beginPath(); c.arc(222, 182, 20, 0, 7); c.fill();
    c.strokeStyle = "#4E6B35"; c.lineWidth = 4; c.beginPath(); c.moveTo(212, 380); c.quadraticCurveTo(140, 330, 120, 360); c.stroke();
  });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(2.3, 2.8, 0.14, 2, 0.04), std({ color: "#3A2A22", roughness: 0.5 }));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.4), std({ map: art, roughness: 0.85 }));
  pic.position.z = 0.075;
  g.add(shadows(frame), pic);
  g.position.set(0.2, 7.6, WINDOW.z + 0.08); g.rotation.z = deg(-1.5);
  return g;
}

/** Curtain beside the window: fabric with sheen, swaying in a light breeze. */
export function curtain() {
  const W = WINDOW;
  const geo = new THREE.PlaneGeometry(2.2, 8.4, 14, 28);
  const base = geo.attributes.position.array.slice();
  const fabric = T.canvasTexture(256, 512, (c, w, h) => {
    c.fillStyle = "#EAD9BD"; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(150,110,70,${Math.random() * 0.08})`; c.fillRect(x, 0, 1, h); }
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; c.fillRect(0, y, w, 1); }
  });
  const mat = phys({ map: fabric, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#FFF3DE"), side: THREE.DoubleSide, normalMap: maps().felt, normalScale: new THREE.Vector2(0.3, 0.3) });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(W.x1 + 1.25, (W.y0 + W.y1) / 2 + 0.2, W.z + 0.45);
  m.castShadow = true; m.receiveShadow = true;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 9, 12), std({ color: "#3A2A22", metalness: 0.7, roughness: 0.35 }));
  rod.rotation.z = Math.PI / 2; rod.position.set((W.x0 + W.x1) / 2 + 0.6, W.y1 + 0.6, W.z + 0.45);
  const g = new THREE.Group(); g.add(m, shadows(rod));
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
  const top = T.woodSet({ base: "#B9733C", seed: 7 });
  const wood = phys({ ...top, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.25, normalScale: new THREE.Vector2(0.35, 0.35) });
  const side = T.woodSet({ base: "#99592B", seed: 9, w: 512, h: 256, rings: 60 });
  const darker = phys({ ...side, roughness: 0.6, clearcoat: 0.2 });
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(17, 0.55, 8.2, 3, 0.14), wood);
  deskTop.position.set(0, -0.275, -0.1); g.add(shadows(deskTop));
  const unit = new THREE.Mesh(new RoundedBoxGeometry(5, 2.2, 7.6, 2, 0.06), darker); unit.position.set(5.6, -1.65, -0.1); g.add(shadows(unit));
  const brass = phys({ color: "#C89B4A", metalness: 1, roughness: 0.3, clearcoat: 0.3 });
  for (const y of [-1.1, -2.2]) {
    const face = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.95, 0.08, 2, 0.03), darker); face.position.set(5.6, y, 3.72); g.add(shadows(face));
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 12), brass); pull.rotation.z = Math.PI / 2; pull.position.set(5.6, y, 3.85); g.add(shadows(pull));
  }
  for (const [x, z] of [[-8, -3.7], [-8, 3.5], [8, -3.7], [8, 3.5]]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.6, 7, 0.6, 2, 0.08), darker); leg.position.set(x, -4, z); g.add(shadows(leg));
  }
  // Felt desk mat in navy (an Ateneo nod), with a stitched edge.
  const mat = new THREE.Mesh(new RoundedBoxGeometry(11.5, 0.06, 5.6, 2, 0.03), phys({
    map: T.matTexture(), roughness: 1, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color("#4A5C86"),
    normalMap: maps().felt, normalScale: new THREE.Vector2(0.45, 0.45),
  }));
  mat.position.set(-0.4, 0.03, 0.4); mat.receiveShadow = true; g.add(mat);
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

/** Hardcover notebook: covers, page block with visible page lines, elastic band. */
export function notebook(opts) {
  const g = new THREE.Group();
  const cover = phys({ map: T.notebookCover(opts), roughness: 0.75, sheen: 0.3, sheenColor: new THREE.Color("#ffffff"), normalMap: maps().felt, normalScale: new THREE.Vector2(0.15, 0.15) });
  const coverSide = std({ color: opts.color, roughness: 0.75 });
  const pagesTex = T.canvasTexture(256, 32, (c, w, h) => { c.fillStyle = "#F3EAD8"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(150,120,90,${0.1 + Math.random() * 0.15})`; c.fillRect(0, y, w, 1); } });
  const pages = std({ map: pagesTex, roughness: 0.95 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 2.7), [pages, coverSide, pages, pages, pages, pages]);
  block.position.set(0.03, 0.11, 0); g.add(shadows(block));
  const topBox = slab(2.1, 0.03, 2.8, cover, coverSide); topBox.position.y = 0.205; g.add(topBox);
  const bottom = slab(2.1, 0.03, 2.8, coverSide, coverSide); bottom.position.y = 0.015; g.add(bottom);
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.25, 2.8, 2, 0.04), coverSide); spine.position.set(-1.03, 0.11, 0); g.add(shadows(spine));
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 2.82), std({ color: "#1E1A18", roughness: 0.6 })); band.position.set(0.7, 0.11, 0); g.add(shadows(band));
  g.add(blob(2.6, 3.3));
  return g;
}

export function paperStack(tex, w = 2.1, d = 2.97, sheets = 3) {
  const g = new THREE.Group();
  const plain = paperMat(null, { color: "#F7F1E6" });
  for (let i = 0; i < sheets; i++) {
    const s = slab(w, 0.012, d, i === sheets - 1 ? paperMat(tex) : plain, plain);
    s.position.y = 0.008 + i * 0.014; s.rotation.y = deg((i - 1) * 2.5);
    g.add(s);
  }
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.1, 0.3, 2, 0.03), phys({ color: "#1F1F22", metalness: 0.5, roughness: 0.35 }));
  clip.position.set(-0.55, 0.08, -d / 2 + 0.1); g.add(shadows(clip));
  g.add(blob(2.6, 3.4));
  return g;
}

export function photoStrip() {
  const g = new THREE.Group();
  const s = slab(0.7, 0.01, 2.25, phys({ map: T.photoStrip(), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }), std({ color: "#FFFDF7" }));
  s.position.y = 0.006; g.add(s);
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
  const cert = slab(2.6, 0.012, 1.9, paperMat(T.certificate()), paperMat(null, { color: "#FFF9EC" }));
  cert.position.y = 0.008; g.add(cert);
  const gold = phys({ color: "#E0AA3E", metalness: 1, roughness: 0.25, clearcoat: 0.5 });
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 48), gold);
  medal.position.set(0.95, 0.06, 0.95); g.add(shadows(medal));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 10, 48), gold); rim.rotation.x = Math.PI / 2; rim.position.set(0.95, 0.1, 0.95); g.add(rim);
  const ribbon = phys({ color: "#B8302A", roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color("#FF8070") });
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 1.2), ribbon);
    r.position.set(0.95 + s * 0.12, 0.03, 1.6); r.rotation.y = deg(s * 12); g.add(shadows(r));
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
  const sample = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 40), phys({ color: "#E7B85C", roughness: 0.15, clearcoat: 1 }));
  sample.position.set(-0.6, 0.03, 1.05); g.add(sample);
  g.add(blob(2.4, 2.4));
  return g;
}

export function setlistWithPicks() {
  const g = new THREE.Group();
  const page = slab(1.6, 0.01, 2.1, paperMat(T.setlist()), paperMat(null, { color: "#FFFBEF" }));
  page.position.y = 0.006; g.add(page);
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

/** Shelf books, one per skill group. Clicking any of them opens Skills. */
export function skillBooks(titles) {
  const g = new THREE.Group();
  const colors = ["#2B3A5C", "#B5452E", "#5E7A3E", "#5E4A63", "#B5832E", "#3E5A7A"];
  let x = 0.2, prevH = 0;
  titles.forEach((title, i) => {
    const h = 2.2 + ((i * 37) % 7) / 10, color = colors[i % colors.length], th = 0.5 + ((i * 13) % 3) / 10;
    const side = phys({ color, roughness: 0.65, sheen: 0.2 }), pages = std({ color: "#F1E7D4", roughness: 0.9 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(th, h, 1.4), [side, side, pages, pages, std({ map: T.bookSpine(title, color), roughness: 0.6 }), side]);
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
  const end = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 1.1), phys({ color: "#2F2F33", metalness: 0.8, roughness: 0.35 }));
  end.position.set(-0.05, 0.6, 0); g.add(shadows(end));
  return g;
}

/* ============================== DECOR ============================== */

export function mug() {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.4, 0], [0.45, 0.04], [0.46, 0.95], [0.42, 0.97], [0.4, 0.93], [0.4, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const glaze = phys({ color: "#C2352B", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, normalMap: maps().ceramic, normalScale: new THREE.Vector2(0.06, 0.06) });
  g.add(shadows(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glaze)));
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), phys({ color: "#2E170A", roughness: 0.08, clearcoat: 1 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.76; g.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 14, 28, Math.PI), glaze);
  handle.rotation.z = -Math.PI / 2; handle.position.set(0.45, 0.48, 0); g.add(shadows(handle));
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 40), std({ color: "#B88A5A", roughness: 0.95, normalMap: maps().felt, normalScale: new THREE.Vector2(0.6, 0.6) }));
  coaster.position.y = -0.025; g.add(shadows(coaster));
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
  const metal = phys({ color: "#2F3A33", metalness: 0.6, roughness: 0.35, clearcoat: 0.5 });
  const steel = phys({ color: "#B9B4AA", metalness: 1, roughness: 0.3 });
  // Joint positions (lamp-local units, before main.js scales by 0.8)
  const J0 = v3(0, 0.38), J1 = v3(0.5, 3.4), J2 = v3(2.7, 3.75);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.2, 40), metal); base.position.y = 0.1; g.add(shadows(base));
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
  const shadeProf = [[0, -0.17], [0.13, -0.2], [0.32, -0.26], [0.47, -0.55], [0.8, -1.02], [0.82, -1.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const shade = new THREE.Mesh(new THREE.LatheGeometry(shadeProf, 40), phys({ color: "#C2352B", roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide }));
  head.add(shadows(shade));
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#FFF2CC" });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bulbMat); bulb.position.y = -0.62; head.add(bulb);
  const light = new THREE.PointLight("#FFC98A", 7, 10, 1.8); light.position.y = -0.85; head.add(light);
  // Hidden detail: clicking the lamp switches it on and off.
  let on = true;
  g.userData.toggle = () => { on = !on; light.visible = on; bulbMat.color.set(on ? "#FFF2CC" : "#5A4A3A"); return on; };
  g.add(blob(1.8, 1.8));
  return g;
}

export function plant() {
  const g = new THREE.Group();
  const potMat = phys({ color: "#C96E43", roughness: 0.85, normalMap: maps().plaster, normalScale: new THREE.Vector2(0.6, 0.6) });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.8, 32), potMat);
  pot.position.y = 0.4; g.add(shadows(pot));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), potMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), std({ color: "#3B2A1E", roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.72; g.add(soil);
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.22, 0.45, 0, 1); leafShape.quadraticCurveTo(-0.22, 0.45, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.01, bevelEnabled: false, curveSegments: 10 });
  const leafMats = [phys({ color: "#4F6E34", roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color("#B8D890"), side: THREE.DoubleSide }), phys({ color: "#6E8B4E", roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color("#C8E0A0"), side: THREE.DoubleSide })];
  const leaves = new THREE.Group(); leaves.position.y = 0.72; g.add(leaves);
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMats[i % 2]);
    const pivot = new THREE.Group(); pivot.rotation.y = (i / 14) * Math.PI * 2 + (i % 3) * 0.3; leaves.add(pivot);
    leaf.rotation.x = -deg(25 + (i % 4) * 12); leaf.scale.setScalar(0.7 + (i % 5) * 0.12);
    pivot.add(shadows(leaf));
  }
  // Leans toward the window, like a plant that actually photosynthesizes.
  leaves.rotation.z = deg(12);
  let rustle = 0;
  g.userData.rustle = () => { rustle = 1; };
  g.userData.update = (t, dt) => {
    rustle = Math.max(0, rustle - dt * 1.5);
    leaves.rotation.x = Math.sin(t * 18) * 0.06 * rustle + Math.sin(t * 0.8) * 0.01;
  };
  g.add(blob(1.4, 1.4));
  return g;
}

export function pencilCup() {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.0, 32, 1, true), phys({ color: "#4A5C86", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide, normalMap: maps().ceramic, normalScale: new THREE.Vector2(0.05, 0.05) }));
  cup.position.y = 0.5; g.add(shadows(cup));
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), cup.material); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.02; g.add(bottom);
  ["#F6B655", "#2B3A5C", "#C2352B", "#F6B655", "#5E7A3E"].forEach((c, i) => {
    const p = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), std({ color: c, roughness: 0.45 }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), std({ color: "#E8C9A0", roughness: 0.8 })); tip.position.y = 0.88;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 6), std({ color: "#2A2A2A" })); lead.position.y = 0.97;
    p.add(shaft, tip, lead);
    p.position.set(Math.cos(i * 1.3) * 0.15, 1.0, Math.sin(i * 1.3) * 0.15); p.rotation.set(Math.sin(i) * 0.25, 0, Math.cos(i * 2) * 0.25);
    g.add(shadows(p));
  });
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
  const cork = T.canvasTexture(512, 360, (c, w, h) => {
    c.fillStyle = "#B98A5A"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = Math.random() < 0.5 ? `rgba(90,55,25,${Math.random() * 0.35})` : `rgba(235,200,150,${Math.random() * 0.3})`;
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.08), [std({ color: "#8E6440" }), std({ color: "#8E6440" }), std({ color: "#8E6440" }), std({ color: "#8E6440" }), std({ map: cork, roughness: 1, normalMap: maps().plaster, normalScale: new THREE.Vector2(0.8, 0.8) }), std({ color: "#8E6440" })]);
  g.add(shadows(board));
  const frameMat = phys({ ...T.woodSet({ base: "#8A5530", seed: 31, w: 256, h: 64, rings: 20 }), roughness: 0.6, clearcoat: 0.2 });
  for (const [w, h, x, y] of [[W + 0.24, 0.12, 0, H / 2 + 0.06], [W + 0.24, 0.12, 0, -H / 2 - 0.06], [0.12, H, -W / 2 - 0.06, 0], [0.12, H, W / 2 + 0.06, 0]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), frameMat); f.position.set(x, y, 0.02); g.add(shadows(f));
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
