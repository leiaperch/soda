import * as THREE from 'three';
import { Builder } from '../core/builder.js';

/**
 * The rigid half of the courier: headphones, hair ties, wheels, and the clear
 * tank on her back whose level is her charge. Each piece is modelled on the
 * bind pose and parented to one bone.
 */

const INK = new THREE.Color('#17113a');
const WHITE = new THREE.Color('#ffffff');
const ACID = new THREE.Color('#c6ff1f');
const DRINK = new THREE.Color('#00d0b0');

const TANK = { r: 0.088, h: 0.3, tilt: -0.1 };
/** The drink is modelled large and scaled down, so its bubbles fit the tank. */
const DRINK_SCALE = 1 / 7;

function headphones(b, [, y, z]) {
  const R = 0.19;
  const band = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI * (0.03 + 0.94 * i / 18);
    return [Math.cos(a) * R, y + Math.sin(a) * (R + 0.008), z - 0.012];
  });
  b.hose('chrome', band, 0.0155, 8, WHITE);
  for (const s of [-1, 1]) {
    // Turned on x, from the ear outwards.
    const cup = [[0, 0.142], [0.066, 0.142], [0.08, 0.152], [0.08, 0.178], [0.068, 0.194]].map(([r, h]) => [r, h * s]);
    b.lathe('gloss', 0, y - 0.012, z - 0.012, cup, 20, INK, { axis: 'x' });
    b.lathe('emissive', 0, y - 0.012, z - 0.012, [[0.068, 0.194 * s], [0.05, 0.2 * s]], 20, ACID, { axis: 'x' });
    b.lathe('chrome', 0, y - 0.012, z - 0.012, [[0.05, 0.2 * s], [0.03, 0.206 * s], [0, 0.206 * s]], 20, WHITE, { axis: 'x' });
  }
}

function hairTies(b, [x, y, z]) {
  for (const s of [-1, 1]) {
    const ring = Array.from({ length: 13 }, (_, i) => {
      const a = i / 12 * Math.PI * 2;
      const u = Math.cos(a) * 0.036, v = Math.sin(a) * 0.036;
      return [s * (x + 0.02 - u * 0.6), y + 0.016 + u * 0.8, z - 0.007 + v];
    });
    b.hose('chrome', ring, 0.013, 7, WHITE);
  }
}

/** Two tanks' worth of hardware on one plate, drink in the middle. */
function pack(b) {
  const { r, h } = TANK;
  b.puff('gloss', 0, h / 2, 0.06, 0.27, h * 0.86, 0.09, INK, { square: 0.42, nu: 18, nv: 8 });
  b.lathe('chrome', 0, 0, 0, [[0, -0.032], [r * 0.7, -0.032], [r * 1.12, 0], [r * 1.12, 0.03], [r * 1.12, 0.03], [r, 0.036]], 22, WHITE);
  b.lathe('bubble', 0, 0, 0, [[r, 0.03], [r, h - 0.03]], 22, WHITE);
  b.lathe('chrome', 0, 0, 0, [[r, h - 0.036], [r * 1.12, h - 0.03], [r * 1.12, h - 0.03], [r * 1.12, h], [r * 0.7, h + 0.032], [0.026, h + 0.036],
    [0.026, h + 0.07], [0, h + 0.07]], 22, WHITE);
  for (const s of [-1, 1]) {
    b.hose('gloss', [[s * 0.115, h * 0.16, 0.012], [s * 0.115, h * 0.84, 0.012]], 0.0085, 7, INK);
  }
}

/** The two lit gauges beside the tank, from their lower end up. */
function gauges(b) {
  for (const s of [-1, 1]) b.hose('emissive', [[s * 0.115, 0, 0.014], [s * 0.115, TANK.h * 0.68, 0.014]], 0.0115, 7, ACID);
}

/** Foam at the cap, once the can is ready to open. */
function foam(b) {
  for (const [x, y, z, w] of [[0, 0, 0, 0.15], [0.055, -0.02, -0.03, 0.09], [-0.06, -0.015, -0.01, 0.1], [0.01, 0.05, -0.02, 0.09]]) {
    b.puff('emissive', x, y, z, w, w * 0.8, w, WHITE, { square: 0.95, nu: 9, nv: 6 });
  }
}

function drink(b) {
  const k = 1 / DRINK_SCALE, r = TANK.r * 0.88 * k, h = (TANK.h - 0.05) * k;
  b.at(0, 0, 0, 0, DRINK_SCALE, DRINK_SCALE, DRINK_SCALE);
  b.lathe('soda', 0, 0, 0, [[0, 0], [r, 0], [r, 0], [r, h * 0.5], [r, h], [r, h], [0, h]], 18, DRINK, { level: h });
  b.pop();
}

/** Three lit wheels in line under one sole. */
function wheels(b, x, z) {
  for (const dz of [-0.125, 0, 0.125]) {
    const r = 0.047, y = r, w = 0.021;
    b.lathe('gloss', x, y, z + dz, [[0.03, -w], [r - 0.006, -w], [r, -w * 0.5], [r, w * 0.5], [r - 0.006, w], [0.03, w]], 16, WHITE, { axis: 'x' });
    for (const s of [-1, 1]) b.lathe('emissive', x, y, z + dz, [[0.032, w * 0.9 * s], [0, w * 1.05 * s]], 12, ACID, { axis: 'x' });
  }
  b.box('chrome', x, 0.066, z, 0.026, 0.026, 0.31, WHITE);
}

/**
 * @param {THREE.Object3D} rig - the courier, still in her bind pose.
 * @param {{skull: number[], joints: object}} body - landmarks of the baked body.
 * @returns {{setLevel: (level: number) => void, setPressure: (level: number, time: number) => void}}
 */
export function buildKit(rig, { skull, joints }, materials) {
  rig.updateMatrixWorld(true);
  const wear = (name, build, place = new THREE.Matrix4()) => {
    const bone = rig.getObjectByName(`mixamorig${name}`);
    const b = new Builder({ outward: true });
    build(b);
    const holder = b.toGroup(materials);
    holder.matrixAutoUpdate = false;
    holder.matrix.copy(bone.matrixWorld).invert().multiply(rig.matrixWorld).multiply(place);
    holder.traverse((o) => { o.frustumCulled = false; });
    bone.add(holder);
    return holder;
  };

  wear('Head', (b) => { headphones(b, skull); hairTies(b, joints.tail); });
  wear('LeftFoot', (b) => wheels(b, joints.sole[0], joints.sole[2]));
  wear('RightFoot', (b) => wheels(b, -joints.sole[0], joints.sole[2]));

  const [, spineY, spineZ] = joints.spine;
  const back = new THREE.Matrix4().makeRotationX(TANK.tilt).setPosition(0, spineY - 0.17, spineZ - 0.225);
  const tank = wear('Spine2', pack, back);
  const mount = (build, y) => {
    const b = new Builder({ outward: true });
    build(b);
    const part = b.toGroup(materials);
    part.position.y = y;
    part.traverse((o) => { o.frustumCulled = false; });
    tank.add(part);
    return part;
  };
  const liquid = mount(drink, 0.025);
  const pressure = mount(gauges, TANK.h * 0.16);
  const head = mount(foam, TANK.h + 0.09);

  return {
    setLevel(level) { liquid.scale.y = THREE.MathUtils.clamp(level, 0.03, 1); },
    setPressure(level, time) {
      pressure.visible = level > 0.02;
      pressure.scale.y = Math.max(0.02, level);
      head.visible = level >= 1;
      head.scale.setScalar(1 + Math.sin(time * 9) * 0.14);
    },
  };
}
