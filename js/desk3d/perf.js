/*
 * perf.js: helpers that make the desk cheaper to draw without changing it
 * -----------------------------------------------------------------------
 * 1. gpuInfo(): what graphics chip the browser reports, used to pick the
 *    starting quality tier.
 * 2. mergeStatic(root): the scene is built from ~570 small meshes, and every
 *    mesh costs a draw call in each pass (main view, sun shadow, lamp shadow,
 *    ambient occlusion). Meshes that never move relative to their object and
 *    share a material get baked into one mesh, so the picture is identical
 *    but the GPU gets far fewer, larger batches.
 *    What counts as "never moves" is measured, not guessed: the object's own
 *    animations (userData.update / strum / puff / rustle / toggle) are run a
 *    few times first, and any mesh whose transform, visibility or vertices
 *    changed is left alone.
 */
import * as THREE from "../vendor/three.bundle.min.js";

export function gpuInfo() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return { renderer: "", maxTex: 0 };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const info = { renderer: String(renderer || ""), maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    const lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    return info;
  } catch (_) { return { renderer: "", maxTex: 0 }; }
}

/** Rough GPU class from the renderer string: "soft" (no real GPU), "weak",
 *  "modest", "ok", "strong", or "" when the browser hides it. */
export function gpuClass(r) {
  r = r.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(r)) return "soft";
  if (/apple m\d|apple gpu|nvidia|geforce|rtx|radeon (rx|pro)|arc\b|adreno.*(7\d\d|8\d\d)|mali-g7[1-9]|mali-g[6-9]\d\d|immortalis/.test(r)) return "strong";
  if (/intel.*(hd graphics [2-5]\d\d|hd graphics$)|mali-[t4]|mali-g[35]\d|adreno.*([3-5]\d\d)|powervr|videocore/.test(r)) return "weak";
  // Everyday Intel laptop graphics (UHD 620 and similar): fine, not fast.
  if (/intel/.test(r) && !/iris|arc/.test(r)) return "modest";
  if (r) return "ok";
  return "";
}

/* ---------------- static mesh merging ---------------- */

const HOOKS = ["update", "strum", "puff", "rustle", "toggle"];

/** Run every animation hook under `root` with a few fake times and report
 *  which meshes changed. */
function findAnimated(root, hookRoot = root) {
  const meshes = [];
  root.traverse((m) => { if (m.isMesh) meshes.push(m); });
  hookRoot.updateMatrixWorld(true);
  // Transforms are compared relative to `root`: a mesh that only moves
  // together with its group can still be merged inside that group.
  const inv = new THREE.Matrix4();
  const snap = () => { inv.copy(root.matrixWorld).invert(); return meshes.map((m) => ({ m: inv.clone().multiply(m.matrixWorld), v: m.visible, g: m.geometry.attributes.position.version })); };
  const before = snap();
  const hooks = [];
  hookRoot.traverse((o) => { for (const k of HOOKS) if (typeof o.userData[k] === "function") hooks.push([k, o.userData[k]]); });
  const run = (k, ...a) => hooks.forEach(([n, f]) => { if (n === k) f(...a); });
  // Snapshot after every step: decaying effects (a strum) are back at rest
  // by the later times, so only checking the end would miss them.
  const snaps = [];
  const step = () => { hookRoot.updateMatrixWorld(true); snaps.push(snap()); };
  run("strum", 0.05); run("puff"); run("rustle"); run("toggle"); step();
  for (const t of [0.1, 0.33, 1.7, 3.1, 12.6]) { run("update", t, 0.016); step(); }
  run("toggle"); step();
  run("update", 60, 10); step();   // let decaying effects settle again
  const animated = new Set();
  meshes.forEach((m, i) => {
    for (const s of snaps) {
      const b = before[i], x = s[i];
      if (x.v !== b.v || x.g !== b.g || !nearly(x.m, b.m)) { animated.add(m); break; }
    }
  });
  // If a parent group moves, every mesh under it moves with it, which the
  // world-matrix test already caught.
  return animated;
}

function nearly(a, b) {
  for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-6) return false;
  return true;
}

function mergeable(m, animated) {
  if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || animated.has(m)) return false;
  if (m.children.length || Array.isArray(m.material)) return false;
  if (Object.keys(m.userData).length) return false;   // blobs, glass, owners... keep as is
  const g = m.geometry;
  if (!g.attributes.position || Object.keys(g.morphAttributes).length) return false;
  for (const k in g.attributes) if (g.attributes[k].isInterleavedBufferAttribute) return false;
  return true;
}

function signature(m) {
  const a = m.geometry.attributes;
  const attrs = Object.keys(a).sort().map((k) => k + a[k].itemSize + (a[k].normalized ? "n" : "")).join(",");
  return [m.material.uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.frustumCulled, m.layers.mask, attrs].join("|");
}

/** Bake the geometry of `list` (all sharing one signature) into `root`'s
 *  local space and join it into one BufferGeometry. */
function bake(list, rootInv) {
  const names = Object.keys(list[0].geometry.attributes);
  const out = {}; let vTotal = 0, iTotal = 0;
  for (const m of list) { const g = m.geometry; vTotal += g.attributes.position.count; iTotal += g.index ? g.index.count : g.attributes.position.count; }
  for (const k of names) out[k] = new Float32Array(vTotal * list[0].geometry.attributes[k].itemSize);
  const index = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
  const mat = new THREE.Matrix4(), nmat = new THREE.Matrix3(), v = new THREE.Vector3();
  let vo = 0, io = 0;
  for (const m of list) {
    const g = m.geometry, n = g.attributes.position.count;
    mat.multiplyMatrices(rootInv, m.matrixWorld);
    nmat.getNormalMatrix(mat);
    const flip = mat.determinant() < 0;
    for (const k of names) {
      const src = g.attributes[k], size = src.itemSize, dst = out[k];
      for (let i = 0; i < n; i++) {
        if (k === "position") { v.fromBufferAttribute(src, i).applyMatrix4(mat); dst[(vo + i) * 3] = v.x; dst[(vo + i) * 3 + 1] = v.y; dst[(vo + i) * 3 + 2] = v.z; }
        else if (k === "normal") { v.fromBufferAttribute(src, i).applyMatrix3(nmat).normalize(); dst[(vo + i) * 3] = v.x; dst[(vo + i) * 3 + 1] = v.y; dst[(vo + i) * 3 + 2] = v.z; }
        else if (k === "tangent") { v.set(src.getX(i), src.getY(i), src.getZ(i)).transformDirection(mat); const o = (vo + i) * 4; dst[o] = v.x; dst[o + 1] = v.y; dst[o + 2] = v.z; dst[o + 3] = src.getW(i) * (flip ? -1 : 1); }
        else for (let c = 0; c < size; c++) dst[(vo + i) * size + c] = src.getComponent(i, c);
      }
    }
    const idx = g.index;
    const count = idx ? idx.count : n;
    // With one material, three.js draws the whole drawRange (groups only
    // matter for multi-material meshes, which are never merged).
    const start = Math.max(0, g.drawRange.start), end = Math.min(count, g.drawRange.start + g.drawRange.count);
    for (let i = start; i < end; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      index[io++] = vo + a;
      index[io++] = vo + (flip ? c : b);
      index[io++] = vo + (flip ? b : c);
    }
    vo += n;
  }
  const geo = new THREE.BufferGeometry();
  for (const k of names) geo.setAttribute(k, new THREE.BufferAttribute(out[k], list[0].geometry.attributes[k].itemSize, list[0].geometry.attributes[k].normalized));
  geo.setIndex(new THREE.BufferAttribute(io === index.length ? index : index.slice(0, io), 1));
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}

/** Merge the static meshes under `root`. Returns how many meshes it removed.
 *  Then does the same inside each sub-group, so parts that move together
 *  (one swaying vine, a plant's leaves) still become one mesh each. */
export function mergeStatic(root, hookRoot = root) {
  let removed = mergeLevel(root, hookRoot);
  for (const c of [...root.children]) if (!c.isMesh && !c.isLight && c.children.length) removed += mergeStatic(c, hookRoot);
  return removed;
}

function mergeLevel(root, hookRoot) {
  const animated = findAnimated(root, hookRoot);
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  root.traverse((m) => {
    if (!mergeable(m, animated)) return;
    // Meshes under different hidden/visible parents can't share a batch.
    let p = m.parent, hidden = false; while (p && p !== root) { if (!p.visible) hidden = true; p = p.parent; }
    if (hidden || !m.visible) return;
    const key = signature(m);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(m);
  });
  let removed = 0;
  const geoUsers = new Map();
  root.traverse((m) => { if (m.isMesh) geoUsers.set(m.geometry, (geoUsers.get(m.geometry) || 0) + 1); });
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const merged = new THREE.Mesh(bake(list, rootInv), list[0].material);
    const s = list[0];
    merged.castShadow = s.castShadow; merged.receiveShadow = s.receiveShadow;
    merged.renderOrder = s.renderOrder; merged.frustumCulled = s.frustumCulled; merged.layers.mask = s.layers.mask;
    merged.name = "merged:" + (s.material.name || s.material.type);
    for (const m of list) {
      m.removeFromParent();
      const left = geoUsers.get(m.geometry) - 1; geoUsers.set(m.geometry, left);
      if (left === 0) m.geometry.dispose();
    }
    root.add(merged);
    removed += list.length - 1;
  }
  return removed;
}

/** Debug helper (?debug): why meshes under `root` were not merged. */
export function explain(root) {
  const animated = findAnimated(root);
  const out = { animated: 0, kids: 0, userData: 0, other: 0, lonely: 0 };
  const sigs = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (animated.has(m)) out.animated++;
    else if (m.children.length) out.kids++;
    else if (Object.keys(m.userData).length) out.userData++;
    else if (!mergeable(m, animated)) out.other++;
    else { const k = signature(m); sigs.set(k, (sigs.get(k) || 0) + 1); }
  });
  for (const n of sigs.values()) if (n === 1) out.lonely++;
  return out;
}
