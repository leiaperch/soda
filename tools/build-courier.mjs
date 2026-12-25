/**
 * Bakes the courier: distance fields around the Mixamo skeleton, meshed, painted
 * and skinned, then written to `public/models/courier.bin`.
 *
 * The clips only rotate bones, so bone LENGTHS are free: `LENGTH` restyles her.
 * Units are metres, y up, facing +Z, soles on y = 0.
 *
 * Usage: node tools/build-courier.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(HERE, 'assets/courier-b.fbx');
const TARGET = path.join(HERE, '../public/models/courier.bin');

/* ---------------------------------------------------------------- skeleton */

const SOURCE_SCALE = 3;
/** Multiplier on each bone's distance to its parent, sides folded together. */
const LENGTH = {
  Spine: 1.0, Spine1: 1.0, Spine2: 0.95, Neck: 0.95, Head: 0.72, HeadTop_End: 1.3,
  Shoulder: 0.85, Arm: 0.72, ForeArm: 1.42, Hand: 1.14, UpLeg: 0.86, Leg: 0.89, Foot: 0.84, ToeBase: 0.62,
};
const ANKLE = 0.27;

function readSkeleton() {
  const raw = fs.readFileSync(SOURCE);
  const model = new FBXLoader().parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '');
  model.updateMatrixWorld(true);
  const bones = [];
  model.traverse((o) => {
    if (!o.isBone || /Index|End$/.test(o.name)) return;
    const world = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    bones.push({
      name: o.name, short: o.name.replace(/^mixamorig/, ''), parent: bones.findIndex((b) => b.name === o.parent.name),
      source: world, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)),
    });
  });
  for (const b of bones) {
    if (b.parent < 0) { b.at = new THREE.Vector3(0, 0, 0); continue; }
    const parent = bones[b.parent];
    const k = LENGTH[b.short.replace(/^(Left|Right)/, '')] ?? 1;
    b.at = b.source.clone().sub(parent.source).multiplyScalar(SOURCE_SCALE * k).add(parent.at);
  }
  const lift = ANKLE - bones.find((b) => b.short === 'LeftFoot').at.y;
  for (const b of bones) b.at.y += lift;
  return bones;
}

const bones = readSkeleton();
const J = Object.fromEntries(bones.map((b) => [b.short, b.at]));

/** Centre of the skull. */
const SKULL = { y: J.Head.y + 0.16, z: J.Head.z + 0.045 };
/** Pigtails: curve in head space for the +X side, with a radius at each point. */
const TAIL = [
  [0.13, 0.1, -0.045, 0.028], [0.205, 0.15, -0.075, 0.046], [0.285, 0.105, -0.1, 0.062],
  [0.335, -0.02, -0.115, 0.067], [0.352, -0.18, -0.12, 0.059], [0.345, -0.34, -0.115, 0.036], [0.31, -0.47, -0.1, 0.005],
];
const TAIL_BONES = [0, 2, 3, 4];

const tailPoint = (side, [x, y, z]) => new THREE.Vector3(side * x, SKULL.y + y, SKULL.z + z);
for (const [name, side] of [['Left', 1], ['Right', -1]]) {
  let parent = bones.findIndex((b) => b.short === 'Head');
  TAIL_BONES.forEach((k, i) => {
    bones.push({ name: `tail${name}${i}`, short: `tail${name}${i}`, parent, at: tailPoint(side, TAIL[k]), turn: new THREE.Quaternion() });
    parent = bones.length - 1;
  });
}
const indexOf = Object.fromEntries(bones.map((b, i) => [b.short, i]));

/* --------------------------------------------------------- distance fields */

const { clamp, smoothstep } = THREE.MathUtils;
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const ellipsoid = (x, y, z, rx, ry, rz) => {
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / rx ** 2, y / ry ** 2, z / rz ** 2);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
const roundBox = (x, y, z, hx, hy, hz, r) => {
  const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
/** Position along a→b, 0 to 1, and distance to that axis. */
const axis = (x, y, z, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const t = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return [t, Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t)];
};
const limb = (x, y, z, a, b, ra, rb) => { const [t, d] = axis(x, y, z, a, b); return d - mix(ra, rb, t); };
/** Cushions between seams, 0 on a seam, 1 at the crown. */
const quilt = (s, pitch) => Math.abs(Math.sin(Math.PI * s / pitch)) ** 0.55;

/** The nearer of the two sides, folded onto +X. */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const fold = (name) => { const l = J['Left' + name], r = J['Right' + name]; return V((l.x - r.x) / 2, (l.y + r.y) / 2, (l.z + r.z) / 2); };
const S = Object.fromEntries(['UpLeg', 'Leg', 'Foot', 'ToeBase', 'Arm', 'ForeArm', 'Hand'].map((n) => [n, fold(n)]));

const WAIST = J.Spine.y + 0.01;
const HEM = 0.185;

function pants(x, y, z) {
  const ax = Math.abs(x);
  let d = ellipsoid(x, y - (J.Hips.y - 0.005), z - J.Hips.z + 0.012, 0.166, 0.135, 0.13);
  d = smin(d, limb(ax, y, z, S.UpLeg, S.Leg, 0.102, 0.07), 0.05);
  const foot = V(S.Foot.x, HEM - 0.04, S.Foot.z);
  const [t, off] = axis(ax, y, z, S.Leg, foot);
  const a = Math.atan2(z - mix(S.Leg.z, foot.z, t), ax - mix(S.Leg.x, foot.x, t));
  const flare = 0.069 + 0.098 * t ** 1.7 + 0.008 * t * Math.cos(a * 5);
  d = smin(d, (off - flare) * 0.85, 0.03);
  d = smax(d, HEM - y, 0.012);
  return smax(d, y - WAIST, 0.02);
}

/** The tape down the outside of each leg, proud of the cloth. */
function tape(x, y, z) {
  const [, , cz] = y > S.Leg.y ? S.Leg.clone().lerp(S.UpLeg, clamp((y - S.Leg.y) / (S.UpLeg.y - S.Leg.y), 0, 1)).toArray()
    : S.Leg.clone().lerp(S.Foot, clamp((S.Leg.y - y) / (S.Leg.y - S.Foot.y), 0, 1)).toArray();
  const d = Math.max(pants(x, y, z) - 0.0045, Math.abs(z - cz) - 0.019, y - WAIST + 0.035);
  return Math.max(d, S.Leg.x - 0.01 - Math.abs(x));
}

function top(x, y, z) {
  const d = ellipsoid(x, y - 1.25, z - J.Spine1.z, 0.128, 0.24, 0.098);
  return smax(d, WAIST - 0.03 - y, 0.01);
}

const JACKET = { low: J.Spine1.y + 0.005, high: J.Spine2.y + 0.135 };
const CUFF = 0.9;
function jacket(x, y, z) {
  const ax = Math.abs(x), mid = (JACKET.low + JACKET.high) / 2, half = (JACKET.high - JACKET.low) / 2;
  const cz = J.Spine2.z + 0.012;
  const shrink = 1 - 0.2 * smoothstep(y, mid, JACKET.high + 0.02);
  let d = roundBox(x / shrink, y - mid, z - cz, 0.198, half, 0.142, 0.115) + 0.013 - 0.026 * quilt(y - JACKET.low, 0.088);
  const [u, du] = axis(ax, y, z, S.Arm, S.ForeArm);
  const [v, dv] = axis(ax, y, z, S.ForeArm, S.Hand);
  const lenU = S.Arm.distanceTo(S.ForeArm), lenV = S.ForeArm.distanceTo(S.Hand);
  d = smin(d, du - 0.078 + 0.012 - 0.024 * quilt(u * lenU, lenU / 3), 0.035);
  const lower = Math.max(dv - 0.074 + 0.012 - 0.022 * quilt(v * lenV, lenV / 3), (v - CUFF) * lenV);
  d = smin(d, lower, 0.02);
  // Neck opening, then a standing collar left open at the throat.
  d = smax(d, -(Math.hypot(x, z - J.Neck.z - 0.01) - 0.083), 0.02) ;
  const ring = Math.hypot(Math.hypot(x, z - J.Neck.z - 0.01) - 0.108, (y - J.Neck.y - 0.012) * 0.62) - 0.031;
  const gap = Math.max(0.045 - ax, 0) * (z > J.Neck.z ? 1 : 0);
  return smin(d, ring + gap * 1.4, 0.015);
}

function neckline(x, y, z) {
  return limb(x, y, z, J.Neck.clone().add(V(0, -0.08, 0)), J.Head.clone().add(V(0, 0.06, 0.02)), 0.058, 0.05);
}
function head(x, y, z) {
  const v = y - SKULL.y, w = z - SKULL.z;
  let d = ellipsoid(x, v - 0.018, w, 0.15, 0.158, 0.158);
  d = smin(d, ellipsoid(x, v + 0.085, w - 0.052, 0.097, 0.082, 0.092), 0.06);
  d = smin(d, ellipsoid(x, v + 0.156, w - 0.093, 0.026, 0.02, 0.022), 0.04);
  d = smin(d, limb(x, v, w, V(0, -0.018, 0.146), V(0, -0.052, 0.163), 0.004, 0.0085), 0.018);
  return smin(d, neckline(x, y, z), 0.025);
}

/** Strands of the fringe: root, elbow and tip in skull space. */
const FRINGE = [
  [[-0.02, 0.165, 0.075], [-0.075, 0.115, 0.15], [-0.115, 0.035, 0.137], 0.034],
  [[0.0, 0.17, 0.075], [-0.028, 0.12, 0.166], [-0.052, 0.052, 0.169], 0.032],
  [[0.03, 0.165, 0.07], [0.035, 0.12, 0.166], [0.02, 0.058, 0.176], 0.03],
  [[0.05, 0.16, 0.065], [0.085, 0.11, 0.146], [0.088, 0.045, 0.153], 0.032],
  [[0.08, 0.14, 0.05], [0.135, 0.05, 0.095], [0.142, -0.085, 0.082], 0.026],
  [[-0.08, 0.14, 0.05], [-0.14, 0.05, 0.09], [-0.142, -0.085, 0.082], 0.026],
].map(([a, b, c, r]) => [V(...a), V(...b), V(...c), r]);

function hair(x, y, z) {
  const v = y - SKULL.y, w = z - SKULL.z;
  const a = Math.atan2(x, -w + 0.02);
  const comb = 0.0032 * Math.cos(a * 13 + v * 5);
  let d = ellipsoid(x, v - 0.03, w + 0.016, 0.171, 0.176, 0.178) + comb;
  d = smin(d, ellipsoid(x, v + 0.075, w + 0.085, 0.118, 0.105, 0.083) + comb, 0.05);
  const window = ellipsoid(x, v + 0.055, w - 0.2, 0.137, 0.165, 0.2);
  d = smax(d, -window, 0.012);
  for (const [p, q, r, rad] of FRINGE) {
    const [t, d0] = axis(x, v, w, p, q), [s, d1] = axis(x, v, w, q, r);
    d = smin(d, Math.min(d0 - rad * mix(0.75, 1, t), d1 - rad * mix(1, 0.12, s ** 1.4)), 0.008);
  }
  return d;
}

function tails(x, y, z) {
  const ax = Math.abs(x), v = y - SKULL.y, w = z - SKULL.z;
  let best = 9;
  for (let i = 0; i < TAIL.length - 1; i++) {
    const p = V(...TAIL[i]), q = V(...TAIL[i + 1]);
    const [t, d] = axis(ax, v, w, p, q);
    const a = Math.atan2(w - mix(p.z, q.z, t), (ax - mix(p.x, q.x, t)) + (v - mix(p.y, q.y, t)) * 0.7);
    const r = mix(TAIL[i][3], TAIL[i + 1][3], t);
    best = smin(best, d - r * (1 + 0.1 * Math.cos(a * 3 + (i + t) * 0.9)), 0.03);
  }
  return best;
}

const ALONG = S.Hand.clone().sub(S.ForeArm).normalize();
const PALM = S.Hand.clone().addScaledVector(ALONG, 0.055);
function gloves(x, y, z) {
  const ax = Math.abs(x);
  let d = limb(ax, y, z, S.Hand.clone().addScaledVector(ALONG, -0.05), S.Hand, 0.044, 0.036);
  d = smin(d, limb(ax, y, z, S.Hand, PALM, 0.034, 0.038), 0.02);
  for (let i = 0; i < 4; i++) {
    const root = PALM.clone().add(V(0, 0, (1.5 - i) * 0.019));
    const tip = root.clone().addScaledVector(ALONG, 0.082 - Math.abs(i - 1.3) * 0.011).add(V(-0.022, 0, 0));
    d = smin(d, limb(ax, y, z, root, tip, 0.0125, 0.01), 0.006);
  }
  const thumb = S.Hand.clone().addScaledVector(ALONG, 0.02).add(V(-0.005, 0, 0.03));
  return smin(d, limb(ax, y, z, thumb, thumb.clone().addScaledVector(ALONG, 0.045).add(V(-0.01, 0, 0.03)), 0.015, 0.011), 0.012);
}

const SOLE = { x: S.Foot.x, z: S.Foot.z + 0.055, y: 0.118 };
function boots(x, y, z) {
  const ax = Math.abs(x);
  let d = limb(ax, y, z, V(S.Foot.x, 0.36, S.Foot.z), V(S.Foot.x, 0.2, S.Foot.z), 0.068, 0.066);
  d = smin(d, ellipsoid(ax - SOLE.x, y - 0.185, z - SOLE.z - 0.085, 0.07, 0.066, 0.108), 0.05);
  d = smin(d, ellipsoid(ax - SOLE.x, y - 0.185, z - SOLE.z + 0.06, 0.062, 0.062, 0.075), 0.03);
  return smax(d, 0.135 - y, 0.008);
}
const soles = (x, y, z) => {
  const w = z - SOLE.z, ax = Math.abs(x) - SOLE.x;
  return roundBox(ax * (1 + 0.35 * smoothstep(-w, 0.02, 0.16)), y - SOLE.y - 0.012 * smoothstep(w, 0.08, 0.2), w, 0.077, 0.034, 0.185, 0.03);
};
const belt = (x, y, z) => Math.hypot((Math.hypot(x / 0.158, (z - J.Hips.z + 0.012) / 0.122) - 1) * 0.13, y - WAIST + 0.012) - 0.0185;

/* ------------------------------------------------------------------- paint */

const C = (hex) => new THREE.Color(hex);
const INK = C('#17113a'), INK_LIT = C('#2b2160'), ACID = C('#c6ff1f'), SILVER = C('#e9eefc'), HOT = C('#ff1467');
const DEEP = C('#a8005e'), WHITE = C('#ffffff'), SKIN = C('#f0a985');

/** Silver, with ink cuffs, hem and collar lining. */
const jacketPaint = (x, y, z) => {
  const ax = Math.abs(x);
  const [v] = axis(ax, y, z, S.ForeArm, S.Hand);
  return v > 0.74 || (y < JACKET.low + 0.03 && ax < 0.21) ? INK_LIT : SILVER;
};
const tailRow = (x, y) => clamp((SKULL.y + 0.02 - y) / 0.36, 0, 1);

const PARTS = [
  { mat: 'gloss', sdf: pants, step: 0.0165, box: [[-0.33, 0.14, -0.22], [0.33, 1.32, 0.24]],
    paint: () => INK, bones: ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'] },
  { mat: 'gloss', sdf: tape, step: 0.0125, box: [[-0.33, 0.16, -0.1], [0.33, 1.3, 0.1]],
    paint: () => ACID, bones: ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'] },
  { mat: 'gloss', sdf: top, step: 0.02, box: [[-0.17, 1.1, -0.18], [0.17, 1.52, 0.16]], paint: () => INK_LIT, bones: ['Hips', 'Spine', 'Spine1', 'Spine2'] },
  { mat: 'gloss', sdf: jacket, step: 0.0145, box: [[-0.52, 1.0, -0.28], [0.52, 1.78, 0.24]], paint: jacketPaint,
    bones: ['Spine1', 'Spine2', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'] },
  { mat: 'skin', sdf: head, step: 0.0125, box: [[-0.2, 1.5, -0.2], [0.2, 2.08, 0.27]], paint: () => SKIN, bones: ['Head', 'Neck'], face: true },
  { mat: 'hair', sdf: hair, step: 0.0125, box: [[-0.22, 1.6, -0.26], [0.22, 2.12, 0.27]],
    paint: (x, y) => DEEP.clone().lerp(HOT, smoothstep(y, SKULL.y - 0.16, SKULL.y + 0.02)), bones: ['Head'] },
  { mat: 'hair', sdf: tails, step: 0.0145, box: [[-0.52, 1.35, -0.27], [0.52, 2.12, 0.1]],
    paint: (x, y) => HOT.clone().lerp(DEEP, smoothstep(tailRow(x, y), 0.35, 1)), tail: true },
  { mat: 'gloss', sdf: gloves, step: 0.0085, box: [[-0.62, 0.85, -0.16], [0.62, 1.36, 0.16]], paint: () => INK_LIT, bones: ['LeftHand', 'RightHand'], rigid: true },
  { mat: 'gloss', sdf: boots, step: 0.0145, box: [[-0.32, 0.1, -0.24], [0.32, 0.46, 0.34]], paint: () => WHITE, bones: ['LeftFoot', 'RightFoot'], rigid: true },
  { mat: 'gloss', sdf: soles, step: 0.0135, box: [[-0.34, 0.06, -0.26], [0.34, 0.18, 0.34]], paint: () => INK, bones: ['LeftFoot', 'RightFoot'], rigid: true },
  { mat: 'chrome', sdf: belt, step: 0.0125, box: [[-0.22, WAIST - 0.06, -0.2], [0.22, WAIST + 0.05, 0.18]], paint: () => WHITE, bones: ['Hips'] },
];

/* ----------------------------------------------------------------- meshing */

/** Cell size multiplier for the whole body. Normals come from the fields, so
 *  the shading stays smooth when the mesh is thinned. */
const COARSE = 1.55;

/** Naive surface nets: one vertex per crossed cell, one quad per crossed edge. */
function surface({ sdf, step: fine, box: [lo, hi] }) {
  const step = fine * COARSE;
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    field[at(i, j, k)] = sdf(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  }
  const cell = new Int32Array(field.length).fill(-1), pos = [], index = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const corner = (q) => field[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const bit of [1, 2, 4]) {
      if (q & bit) continue;
      const a = corner(q), b = corner(q | bit);
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += (q & 1) + (bit === 1 ? t : 0); sy += ((q >> 1) & 1) + (bit === 2 ? t : 0); sz += (q >> 2) + (bit === 4 ? t : 0); c++;
    }
    if (!c) continue;
    cell[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / c) * step, lo[1] + (j + sy / c) * step, lo[2] + (k + sz / c) * step);
  }
  const quad = (a, b, c, d, flip) => (flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d));
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const inside = field[at(i, j, k)] < 0;
    if (inside !== field[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !inside);
    if (inside !== field[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !inside);
    if (inside !== field[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !inside);
  }
  return { pos, index };
}

function normalAt(sdf, x, y, z) {
  const e = 0.003;
  return V(sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)).normalize();
}

/* ---------------------------------------------------------------- skinning */

const END = { Hips: J.Spine, Spine: J.Spine1, Spine1: J.Spine2, Spine2: J.Neck, Neck: J.Head, Head: V(0, SKULL.y, SKULL.z) };
for (const s of ['Left', 'Right']) {
  END[s + 'UpLeg'] = J[s + 'Leg']; END[s + 'Leg'] = J[s + 'Foot']; END[s + 'Arm'] = J[s + 'ForeArm']; END[s + 'ForeArm'] = J[s + 'Hand'];
}
const sideOk = (name, x) => !(name.startsWith('Left') && x < -0.012) && !(name.startsWith('Right') && x > 0.012);

function weights(part, x, y, z) {
  let list;
  if (part.tail) {
    const chain = TAIL_BONES.map((_, i) => `tail${x > 0 ? 'Left' : 'Right'}${i}`);
    list = chain.map((n, i) => {
      const a = bones[indexOf[n]].at;
      const b = i + 1 < chain.length ? bones[indexOf[chain[i + 1]]].at : tailPoint(Math.sign(x), TAIL.at(-1));
      return [indexOf[n], 1 / (axis(x, y, z, a, b)[1] ** 4 + 1e-7)];
    });
  } else {
    const names = part.bones.filter((n) => sideOk(n, x));
    if (part.rigid || names.length === 1) return [[indexOf[names[0]], 1]];
    list = names.map((n) => [indexOf[n], 1 / (axis(x, y, z, J[n], END[n])[1] ** 6 + 1e-9)]);
  }
  list = list.sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = list.reduce((s, w) => s + w[1], 0);
  return list.map(([i, w]) => [i, w / sum]);
}

/* ------------------------------------------------------------------ output */

/** Metres covered by the face texture, centred on the skull. */
const FACE = { w: 0.36, h: 0.36, dy: -0.03 };
const groups = new Map();
for (const part of PARTS) {
  const mesh = surface(part);
  if (!groups.has(part.mat)) groups.set(part.mat, { pos: [], nor: [], col: [], uv: [], si: [], sw: [], index: [] });
  const g = groups.get(part.mat), base = g.pos.length / 3;
  for (let i = 0; i < mesh.pos.length; i += 3) {
    const [x, y, z] = mesh.pos.slice(i, i + 3);
    const n = normalAt(part.sdf, x, y, z), c = part.paint(x, y, z), w = weights(part, x, y, z);
    g.pos.push(x, y, z); g.nor.push(n.x, n.y, n.z); g.col.push(c.r, c.g, c.b);
    g.uv.push(part.face ? clamp(x / FACE.w + 0.5, 0, 1) : 0, part.face ? clamp((y - SKULL.y - FACE.dy) / FACE.h + 0.5, 0, 1) : 0);
    for (let k = 0; k < 4; k++) { g.si.push(w[k] ? w[k][0] : 0); g.sw.push(w[k] ? w[k][1] : 0); }
  }
  for (const v of mesh.index) g.index.push(v + base);
  console.log(part.sdf.name.padEnd(9), mesh.pos.length / 3, 'sommets', mesh.index.length / 3, 'triangles');
}

const chunks = [];
let offset = 0;
const store = (array) => {
  const at = offset, bytes = Buffer.from(array.buffer);
  const pad = (4 - (bytes.length % 4)) % 4;
  chunks.push(bytes, Buffer.alloc(pad));
  offset += bytes.length + pad;
  return [at, array.length];
};
const POS_RANGE = 2.5;
const header = {
  range: POS_RANGE, skull: [0, SKULL.y, SKULL.z],
  joints: Object.fromEntries(Object.entries({ hand: S.Hand, foot: S.Foot, spine: J.Spine2, neck: J.Neck, tail: tailPoint(1, TAIL[0]), sole: SOLE }).map(([k, v]) => [k, [v.x, v.y, v.z]])),
  bones: bones.map((b) => {
    const parent = bones[b.parent];
    const turn = parent ? parent.turn.clone().invert().multiply(b.turn) : b.turn;
    const at = parent ? b.at.clone().sub(parent.at).applyQuaternion(parent.turn.clone().invert()) : b.at;
    return { name: b.name, parent: b.parent, at: at.toArray().map((v) => +v.toFixed(5)), turn: turn.toArray().map((v) => +v.toFixed(6)) };
  }),
  groups: [...groups].map(([mat, g]) => ({
    mat,
    pos: store(Int16Array.from(g.pos, (v) => Math.round(v / POS_RANGE * 32767))),
    nor: store(Int8Array.from(g.nor, (v) => Math.round(v * 127))),
    // Square root, so the dark inks keep their steps in eight bits.
    col: store(Uint8Array.from(g.col, (v) => Math.round(Math.sqrt(v) * 255))),
    uv: store(Uint16Array.from(g.uv, (v) => Math.round(v * 65535))),
    si: store(Uint8Array.from(g.si)), sw: store(Uint8Array.from(g.sw, (v) => Math.round(v * 255))),
    index: store(Uint16Array.from(g.index)),
  })),
};
const json = Buffer.from(JSON.stringify(header));
const head4 = Buffer.alloc(4);
const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
head4.writeUInt32LE(padded.length);
fs.writeFileSync(TARGET, Buffer.concat([head4, padded, ...chunks]));
for (const [mat, g] of groups) {
  let out = 0;
  const p = (i) => V(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]), n = (i) => V(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]);
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = g.index.slice(i, i + 3);
    if (p(b).sub(p(a)).cross(p(c).sub(p(a))).dot(n(a)) > 0) out++;
  }
  console.log(mat, 'faces tournées vers l\'extérieur', Math.round(out / g.index.length * 300) + '%');
}
const tris = [...groups.values()].reduce((s, g) => s + g.index.length / 3, 0);
console.log('total', tris, 'triangles,', (fs.statSync(TARGET).size / 1024).toFixed(0), 'Ko');
console.log(Object.entries(J).map(([k, v]) => `${k} ${v.toArray().map((c) => c.toFixed(2)).join(',')}`).join(' | '));
