import * as THREE from 'three';
import { Builder } from '../core/builder.js';

/**
 * What the courier wears in the blown-plastic zones: a face, a puffer jacket,
 * and a clear can on her back whose level is her charge.
 *
 * Each piece is modelled in rig space, on the bind pose, then parented to one
 * bone, so it follows the clips without being skinned.
 */

const SKIN = new THREE.Color('#ffc9ae');
const INK = new THREE.Color('#3a1460');
const WHITE = new THREE.Color('#fff6fb');
const CHERRY = new THREE.Color('#ff2f6d');
const MINT = new THREE.Color('#00bf96');
const LEMON = new THREE.Color('#c8ff3a');
const CREAM = new THREE.Color('#dfe6f6');

const CAN = { y: 1.24, z: -0.3, r: 0.165, h: 0.56 };
/** The drink is modelled large and scaled down, so its bubbles fit a can. */
const DRINK_SCALE = 1 / 6;

/** Bind-pose centre of the face, just proud of the hollow in the mesh. */
const FACE = { y: 1.855, z: 0.1 };

function face(b) {
  const { y, z } = FACE;
  b.puff('gloss', 0, y, z, 0.245, 0.25, 0.19, SKIN, { square: 0.92, nu: 18, nv: 12 });
  for (const s of [-1, 1]) {
    b.puff('gloss', s * 0.062, y + 0.004, z + 0.083, 0.05, 0.078, 0.03, INK, { square: 1, nu: 12, nv: 8 });
    b.puff('emissive', s * 0.062 + 0.012, y + 0.024, z + 0.098, 0.017, 0.022, 0.01, WHITE, { square: 1, nu: 8, nv: 5 });
    b.hose('gloss', [[s * 0.036, y + 0.072, z + 0.08], [s * 0.062, y + 0.076, z + 0.076], [s * 0.086, y + 0.064, z + 0.066]],
      0.006, 6, INK);
    b.puff('gloss', s * 0.09, y - 0.044, z + 0.06, 0.04, 0.022, 0.02, CHERRY, { square: 1, nu: 8, nv: 5 });
  }
  const smile = Array.from({ length: 7 }, (_, i) => {
    const t = i / 3 - 1;
    return [t * 0.03, y - 0.062 + t * t * 0.014, z + 0.086 - t * t * 0.004];
  });
  b.hose('gloss', smile, 0.0055, 6, CHERRY);
}

function torso(b) {
  const rows = [[1.2, 0.4, 0.34], [1.33, 0.45, 0.38], [1.46, 0.48, 0.4], [1.585, 0.44, 0.36]];
  rows.forEach(([y, w, d], i) => {
    b.puff(i === 2 ? 'chrome' : 'gloss', 0, y, 0.0, w, 0.17, d, i === 2 ? CREAM : CHERRY, { square: 0.72, nu: 18, nv: 8 });
  });
  b.lathe('gloss', 0, 1.63, 0.02, [[0.11, 0], [0.15, 0.02], [0.155, 0.06], [0.12, 0.085]], 16, CREAM);
}

function canShell(b) {
  const { y, z, r, h } = CAN;
  b.lathe('chrome', 0, y, z, [[0, 0], [r * 0.8, 0], [r * 1.03, 0.03], [r * 1.03, 0.06]], 20, WHITE);
  b.lathe('bubble', 0, y, z, [[r, 0.05], [r, h - 0.05]], 20, WHITE);
  b.lathe('chrome', 0, y, z, [[r * 1.03, h - 0.06], [r * 1.03, h - 0.03], [r * 0.84, h], [r * 0.8, h],
    [r * 0.78, h - 0.02], [0, h - 0.02]], 20, WHITE);
  b.puff('gloss', 0, y + h - 0.01, z + 0.05, 0.07, 0.014, 0.1, LEMON, { nu: 10, nv: 4 });
  for (const s of [-1, 1]) {
    b.hose('gloss', [[s * 0.13, y + h - 0.12, z + 0.1], [s * 0.15, 1.72, -0.06], [s * 0.15, 1.66, 0.16],
      [s * 0.15, 1.42, 0.22]], 0.022, 7, LEMON);
  }
}

function drink(b) {
  const k = 1 / DRINK_SCALE, r = CAN.r * 0.9 * k, h = (CAN.h - 0.1) * k;
  b.at(0, 0, 0, 0, DRINK_SCALE, DRINK_SCALE, DRINK_SCALE);
  b.lathe('soda', 0, 0, 0, [[0, 0], [r, 0], [r, 0], [r, h * 0.5], [r, h], [r, h], [0, h]], 18, MINT, { level: h });
  b.pop();
}

/** Two cushions along a limb, from one bone to the next. */
function sleeve(b, from, to, color, thick) {
  const dir = to.clone().sub(from);
  const pts = [];
  for (let i = 0; i <= 12; i++) pts.push(from.clone().addScaledVector(dir, i / 12).toArray());
  b.hose('gloss', pts, (t) => thick * (0.72 + 0.34 * Math.abs(Math.sin(t * Math.PI * 2)) ** 0.6), 10, color);
}

/**
 * @param {THREE.Object3D} rig - the normalised courier, still in her bind pose.
 * @returns {{setVisible: (on: boolean) => void, setLevel: (level: number) => void}}
 */
export function buildKit(rig, materials) {
  rig.updateMatrixWorld(true);
  const bones = {};
  rig.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  const toRig = rig.matrixWorld.clone().invert();
  const at = (name) => new THREE.Vector3().setFromMatrixPosition(bones[name].matrixWorld).applyMatrix4(toRig);

  const pieces = [];
  const wear = (name, build) => {
    if (!bones[name]) return null;
    const b = new Builder({ outward: true });
    build(b);
    const holder = new THREE.Group();
    holder.matrixAutoUpdate = false;
    holder.matrix.copy(bones[name].matrixWorld).invert().multiply(rig.matrixWorld);
    holder.add(b.toGroup(materials));
    bones[name].add(holder);
    pieces.push(holder);
    return holder;
  };

  wear('Head', face);
  wear('Spine1', torso);
  const back = wear('Spine2', canShell);
  for (const side of ['Left', 'Right']) {
    const [arm, fore, hand] = ['Arm', 'ForeArm', 'Hand'].map((p) => side + p);
    if (!bones[arm] || !bones[fore] || !bones[hand]) continue;
    wear(arm, (b) => sleeve(b, at(arm), at(fore), CHERRY, 0.085));
    wear(fore, (b) => sleeve(b, at(fore), at(hand), CREAM, 0.072));
  }

  let liquid = null;
  if (back) {
    const b = new Builder({ outward: true });
    drink(b);
    liquid = b.toGroup(materials);
    liquid.position.set(0, CAN.y + 0.05, CAN.z);
    back.add(liquid);
  }

  return {
    setVisible(on) { for (const p of pieces) p.visible = on; },
    setLevel(level) { if (liquid) liquid.scale.y = THREE.MathUtils.clamp(level, 0.03, 1); },
  };
}
