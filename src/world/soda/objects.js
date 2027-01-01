import * as THREE from 'three';
import { can, heart, shade, WHITE } from './vessels.js';

/**
 * Everyday objects at road size, one per zone and per verb. Each has to be named
 * at 14 m by its outline alone, so the colours are the object's own rather than
 * the zone's, and large surfaces stay opaque.
 */

const hex = (h) => new THREE.Color(h);
const INK = hex('#140f33'), RED = hex('#f5133f'), ORANGE = hex('#ff6a00'), AMBER = hex('#ffc400'), YELLOW = hex('#ffe11a');
const LIME = hex('#8dff1c'), GREEN = hex('#0fae4b'), CYAN = hex('#19dcff'), BLUE = hex('#1746ff'), NAVY = hex('#10207e');
const PINK = hex('#ff2e9a'), VIOLET = hex('#7a2bff'), COPPER = hex('#e07b2c'), SILVER = hex('#c9d2e6');

// ---------- drawing tools -----------------------------------------------------

/** A closed curve through `points`, resampled to `n`. */
export function smooth(points, n = 60) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
  return curve.getPoints(n).slice(0, -1).map((p) => [p.x, p.y]);
}

/** An outline cut out of a thick sheet, its front edge rounded over. */
export function cut(b, key, x, y, z, outline, depth, color, { bevel = 0.06, face = key } = {}) {
  const area = outline.reduce((s, [px, py], i) => {
    const [qx, qy] = outline[(i + 1) % outline.length];
    return s + px * qy - qx * py;
  }, 0);
  const pts = area > 0 ? outline : outline.slice().reverse();
  const n = pts.length;
  const out = pts.map((_, i) => {
    const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    return [(by - ay) / len, -(bx - ax) / len];
  });
  const at = (i, inset, dz) => [x + pts[i][0] - out[i][0] * inset, y + pts[i][1] - out[i][1] * inset, z + dz];
  const front = depth / 2;
  const rows = [[bevel, front, 1], [bevel * 0.3, front - bevel * 0.3, 0.8], [0, front - bevel, 0], [0, -front, 0]]
    .map(([inset, dz, nz]) => Array.from({ length: n + 1 }, (_, k) => {
      const i = k % n;
      return [at(i, inset, dz), [out[i][0] * (1 - nz * 0.6), out[i][1] * (1 - nz * 0.6), nz], color];
    }));
  b.sheet(key, rows);
  const flat = pts.map((_, i) => at(i, bevel, front));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat.map(([px, py]) => new THREE.Vector2(px, py)), [])) {
    b.tri(face, flat[i], flat[j], flat[k], color);
  }
}

/** A flat patch facing her. */
export function patch(b, key, x, y, z, w, h, color, skew = 0) {
  b.quad(key, [x - w / 2 - skew, y - h / 2, z], [x + w / 2 - skew, y - h / 2, z], [x + w / 2 + skew, y + h / 2, z], [x - w / 2 + skew, y + h / 2, z], color);
}

/** A flat round patch facing her. */
export function spot(b, key, x, y, z, r, color, seg = 18) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = ((i + 1) / seg) * Math.PI * 2;
    b.tri(key, [x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(c) * r, y + Math.sin(c) * r, z], color);
  }
}

const FONT = {
  A: ['.##.', '#..#', '####', '#..#', '#..#'], D: ['###.', '#..#', '#..#', '#..#', '###.'], E: ['####', '#...', '###.', '#...', '####'],
  H: ['#..#', '#..#', '####', '#..#', '#..#'], N: ['#..#', '##.#', '####', '#.##', '#..#'], O: ['####', '#..#', '#..#', '#..#', '####'],
  P: ['####', '#..#', '####', '#...', '#...'], S: ['####', '#...', '####', '...#', '####'],
};

/** Lit block letters centred on x/y. `bulge(px)` pushes each dot forward. */
export function letters(b, text, x, y, z, w, h, color, bulge = () => 0) {
  const cols = text.length * 5 - 1, cw = w / cols, ch = h / 5;
  [...text].forEach((letter, k) => FONT[letter].forEach((line, row) => [...line].forEach((dot, col) => {
    if (dot !== '#') return;
    const px = x - w / 2 + (k * 5 + col + 0.5) * cw;
    patch(b, 'emissive', px, y + h / 2 - (row + 0.5) * ch, z + bulge(px - x), cw * 1.02, ch * 1.02, color);
  })));
}

/** A pixel sprite, one box per run of lit cells. */
export function sprite(b, key, x, y, z, lines, cell, depth, color) {
  lines.forEach((line, row) => {
    for (const run of line.matchAll(/#+/g)) {
      const w = run[0].length * cell;
      b.box(key, x + (run.index - line.length / 2) * cell + w / 2, y + (lines.length - 1 - row) * cell, z, w, cell, depth, color);
    }
  });
}

const CRITTER = ['.#....#.', '..#..#..', '.######.', '##.##.##', '########', '#.####.#', '#.#..#.#', '...##...'];

// ---------- low: jumped -------------------------------------------------------

export const LOW = {
  /** A road works barrier: striped plank, two feet, two lamps. */
  roadblock(b, pal, x, z) {
    for (const side of [-1, 1]) {
      b.box('gloss', x + side * 0.8, 0, z, 0.14, 0.86, 0.14, INK);
      b.box('gloss', x + side * 0.8, 0, z, 0.2, 0.12, 0.7, INK);
      b.puff('emissive', x + side * 0.8, 0.93, z, 0.26, 0.22, 0.22, AMBER, { square: 0.9, nu: 12, nv: 6 });
    }
    for (const [y, h] of [[0.62, 0.36], [0.24, 0.18]]) {
      b.box('gloss', x, y - h / 2, z + 0.1, 2.24, h, 0.12, WHITE);
      for (let i = 0; i < 5; i++) patch(b, 'gloss', x - 0.88 + i * 0.44, y, z + 0.17, 0.22, h, RED, h * 0.28);
    }
  },
  /** A leaping dolphin. */
  dolphin(b, pal, x, z) {
    cut(b, 'gloss', x, 0, z, smooth([[1.1, 0.27], [0.94, 0.42], [0.8, 0.48], [0.66, 0.66], [0.42, 0.79], [0.16, 0.84], [-0.02, 0.9], [-0.26, 1.03], [-0.2, 0.8],
      [-0.5, 0.66], [-0.74, 0.44], [-0.86, 0.3], [-1.12, 0.36], [-0.98, 0.16], [-0.98, 0.0], [-0.78, 0.1], [-0.6, 0.27], [-0.32, 0.41], [0.02, 0.45],
      [0.2, 0.4], [0.08, 0.1], [0.34, 0.2], [0.46, 0.34], [0.72, 0.28], [0.94, 0.2]], 88), 0.42, PINK, { bevel: 0.05 });
    cut(b, 'gloss', x, 0, z + 0.05, smooth([[0.96, 0.25], [0.76, 0.42], [0.42, 0.55], [0.02, 0.57], [-0.34, 0.49], [-0.6, 0.32], [-0.3, 0.44], [0.02, 0.48], [0.46, 0.38], [0.74, 0.31]], 40),
      0.42, WHITE, { bevel: 0.015 });
    spot(b, 'gloss', x + 0.7, 0.5, z + 0.29, 0.05, INK, 10);
    for (const [dx, w] of [[-0.95, 0.6], [-0.6, 0.4], [0.95, 0.5]]) b.puff('chrome', x + dx, 0.04, z, w, 0.2, 0.6, WHITE, { square: 1, nu: 10, nv: 5 });
  },
  /** A platform trainer, seen from the side. */
  sneaker(b, pal, x, z) {
    cut(b, 'gloss', x, 0, z, smooth([[1.0, 0.3], [1.05, 0.46], [0.86, 0.6], [0.46, 0.68], [0.14, 0.84], [-0.1, 1.03], [-0.34, 0.93], [-0.68, 0.92], [-0.98, 1.04],
      [-1.0, 0.7], [-1.03, 0.3], [-0.4, 0.26], [0.4, 0.26]], 60), 0.62, BLUE);
    cut(b, 'gloss', x, 0, z + 0.03, smooth([[1.02, 0.3], [1.07, 0.45], [0.88, 0.58], [0.62, 0.6], [0.56, 0.44], [0.62, 0.28]], 26), 0.62, WHITE, { bevel: 0.03 });
    b.puff('gloss', x, 0.18, z, 2.26, 0.34, 0.76, WHITE, { square: 0.3, nu: 22, nv: 7 });
    patch(b, 'emissive', x, 0.16, z + 0.39, 1.9, 0.07, PINK);
    for (let i = 0; i < 4; i++) {
      const lx = x + 0.5 - i * 0.15, ly = 0.68 + i * 0.075;
      b.hose('gloss', [[lx, ly, z + 0.3], [lx - 0.13, ly - 0.17, z + 0.35]], 0.035, 6, WHITE);
    }
    for (const dx of [0, 0.2]) patch(b, 'emissive', x - 0.42 + dx, 0.52, z + 0.325, 0.1, 0.34, YELLOW, 0.09);
  },
  /** A shopping basket with the shopping in it. */
  basket(b, pal, x, z) {
    cut(b, 'gloss', x, 0, z, [[-0.86, 0.04], [0.86, 0.04], [1.08, 0.62], [-1.08, 0.62]], 0.7, shade(RED, 0.45));
    for (const y of [0.1, 0.27, 0.44]) b.box('gloss', x, y, z + 0.36, 1.84 + y * 0.6, 0.07, 0.05, RED);
    for (let i = 0; i < 9; i++) {
      const k = (i - 4) / 4;
      b.quad('gloss', [x + k * 0.84 - 0.035, 0.05, z + 0.4], [x + k * 0.84 + 0.035, 0.05, z + 0.4], [x + k * 1.04 + 0.035, 0.6, z + 0.4], [x + k * 1.04 - 0.035, 0.6, z + 0.4], RED);
    }
    b.puff('gloss', x, 0.62, z, 2.24, 0.12, 0.84, RED, { square: 0.3, nu: 18, nv: 5 });
    b.hose('gloss', Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return [x + Math.cos(a) * 0.86, 0.62 + Math.sin(a) * 0.36, z + 0.32];
    }), 0.05, 7, INK);
    can(b, x - 0.62, 0.5, z - 0.05, 0.42, CYAN, { seg: 14, r: 0.17 });
    b.puff('gloss', x - 0.12, 0.72, z - 0.06, 0.42, 0.42, 0.42, LIME, { square: 1, nu: 14, nv: 8 });
    b.box('gloss', x + 0.48, 0.5, z - 0.06, 0.44, 0.42, 0.3, YELLOW);
    patch(b, 'gloss', x + 0.48, 0.76, z + 0.1, 0.3, 0.16, PINK);
  },
  /** A watering can, spout to the right. */
  wateringcan(b, pal, x, z) {
    b.lathe('gloss', x - 0.18, 0.02, z, [[0, 0], [0.5, 0], [0.5, 0], [0.52, 0.06], [0.46, 0.7], [0.4, 0.74], [0.4, 0.74], [0, 0.74]], 24, ORANGE);
    b.lathe('gloss', x - 0.18, 0.02, z, [[0.53, 0.24], [0.53, 0.32]], 24, WHITE);
    b.hose('gloss', [[x + 0.2, 0.16, z], [x + 0.55, 0.36, z], [x + 0.86, 0.74, z]], (t) => 0.13 - t * 0.05, 10, ORANGE);
    b.push(new THREE.Matrix4().makeTranslation(x + 0.84, 0.72, z).multiply(new THREE.Matrix4().makeRotationZ(-0.75)));
    b.lathe('gloss', 0, 0, 0, [[0.08, 0], [0.24, 0.2], [0.24, 0.2], [0, 0.23]], 16, YELLOW);
    b.pop();
    b.hose('gloss', [[x - 0.6, 0.18, z], [x - 0.98, 0.34, z], [x - 1.0, 0.7, z], [x - 0.7, 0.9, z], [x - 0.3, 0.94, z], [x + 0.1, 0.74, z]], 0.06, 8, YELLOW);
  },
  /** Two pixel critters. */
  critters(b, pal, x, z) {
    for (const [side, c] of [[-1, LIME], [1, PINK]]) sprite(b, 'emissive', x + side * 0.57, 0.02, z + (side + 1) * 0.02, CRITTER, 0.127, 0.3, c);
  },
  /** A travelling case on its side, stickers on. */
  suitcase(b, pal, x, z) {
    b.puff('gloss', x, 0.46, z, 2.14, 0.86, 0.6, AMBER, { square: 0.2, nu: 24, nv: 9 });
    for (const dx of [-0.74, 0.74]) b.puff('gloss', x + dx, 0.46, z, 0.16, 0.89, 0.64, shade(ORANGE, 0.75), { square: 0.2, nu: 14, nv: 7 });
    b.hose('gloss', [[x - 0.34, 0.84, z], [x - 0.3, 0.99, z], [x + 0.3, 0.99, z], [x + 0.34, 0.84, z]], 0.055, 8, INK);
    for (const dx of [-0.42, 0.42]) b.box('chrome', x + dx, 0.72, z + 0.3, 0.18, 0.14, 0.05, WHITE);
    spot(b, 'gloss', x - 0.32, 0.4, z + 0.32, 0.2, PINK);
    spot(b, 'gloss', x - 0.32, 0.4, z + 0.325, 0.12, WHITE);
    patch(b, 'gloss', x + 0.24, 0.36, z + 0.32, 0.46, 0.28, BLUE, 0.03);
    patch(b, 'gloss', x + 0.24, 0.36, z + 0.325, 0.4, 0.08, WHITE);
    for (const dx of [-0.8, 0.8]) b.lathe('gloss', x + dx - 0.07, 0.08, z + 0.2, [[0, 0], [0.08, 0], [0.08, 0], [0.08, 0.14], [0.08, 0.14], [0, 0.14]], 10, INK, { axis: 'x' });
  },
  /** Three traffic cones. */
  cones(b, pal, x, z) {
    for (const [i, dx] of [-0.76, 0, 0.76].entries()) {
      const cz = z + (i % 2) * 0.12;
      b.box('gloss', x + dx, 0, cz, 0.7, 0.09, 0.6, INK);
      b.lathe('gloss', x + dx, 0.08, cz, [[0.29, 0], [0.225, 0.26], [0.17, 0.46], [0.125, 0.62], [0.08, 0.78], [0.05, 0.92], [0, 0.94]], 18, ORANGE,
        { paint: (h) => ((h > 0.26 && h < 0.46) || (h > 0.62 && h < 0.78) ? WHITE : ORANGE) });
    }
  },
  /** A battery on its side, plus end to the right. */
  battery(b, pal, x, z) {
    const r = 0.49, y = r + 0.02;
    b.lathe('gloss', x - 1.08, y, z, [[0, 0], [r * 0.9, 0], [r, 0.06], [r, 1.36]], 26, INK, { axis: 'x' });
    b.lathe('gloss', x - 1.08, y, z, [[r, 1.36], [r, 1.94], [r * 0.9, 2.0], [r * 0.9, 2.0], [0, 2.0]], 26, COPPER, { axis: 'x' });
    b.lathe('chrome', x + 0.92, y, z, [[r * 0.36, 0], [r * 0.36, 0.14], [r * 0.3, 0.18], [0, 0.18]], 16, WHITE, { axis: 'x' });
    b.lathe('emissive', x - 1.08, y, z, [[r * 1.012, 1.3], [r * 1.012, 1.36]], 26, YELLOW, { axis: 'x' });
    patch(b, 'emissive', x + 0.58, y, z + r + 0.02, 0.36, 0.11, WHITE);
    patch(b, 'emissive', x + 0.58, y, z + r + 0.025, 0.11, 0.36, WHITE);
    patch(b, 'emissive', x - 0.84, y, z + r + 0.02, 0.28, 0.1, WHITE);
    cut(b, 'emissive', x - 0.3, y, z + r - 0.02, [[0.1, 0.34], [-0.2, -0.04], [-0.02, -0.04], [-0.1, -0.34], [0.2, 0.06], [0.02, 0.06]], 0.12, YELLOW, { bevel: 0.01 });
  },
  /** Two floppy disks on edge. */
  floppies(b, pal, x, z) {
    for (const [side, c] of [[-1, BLUE], [1, PINK]]) {
      const cx = x + side * 0.56, cz = z + side * 0.05;
      cut(b, 'gloss', cx, 0.52, cz, [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.38], [0.38, 0.5], [-0.5, 0.5]], 0.2, c, { bevel: 0.03 });
      b.box('chrome', cx - 0.04, 0.68, cz + 0.1, 0.56, 0.34, 0.05, SILVER);
      patch(b, 'gloss', cx + 0.1, 0.85, cz + 0.13, 0.13, 0.24, INK);
      patch(b, 'gloss', cx, 0.32, cz + 0.105, 0.76, 0.52, WHITE);
      for (const dy of [0.2, 0.32, 0.44]) patch(b, 'gloss', cx, dy, cz + 0.11, 0.6, 0.035, c);
    }
  },
};

// ---------- raised: slid under --------------------------------------------------

/** Two straps going up from a hung object. */
export function straps(b, x, y, z, half, top, color = INK) {
  for (const side of [-1, 1]) b.hose('gloss', [[x + side * half, y, z], [x + side * half, top, z]], 0.045, 6, color);
}

/** A daisy facing her. */
function daisy(b, x, y, z, r, petal) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    b.puff('gloss', x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z, r * 0.8, r * 0.8, r * 0.3, petal, { square: 1, nu: 6, nv: 4 });
  }
  b.puff('emissive', x, y, z + r * 0.12, r * 0.7, r * 0.7, r * 0.4, YELLOW, { square: 1, nu: 8, nv: 4 });
}

export const RAISED = {
  /** A satellite: gold body, dish, two solar wings. */
  satellite(b, pal, x, z, s) {
    const y = s.base + 0.62;
    for (const side of [-1, 1]) {
      const cx = x + side * 0.84;
      b.hose('chrome', [[x + side * 0.3, y, z], [x + side * 0.44, y, z]], 0.06, 7, WHITE);
      b.box('gloss', cx, y - 0.44, z, 0.8, 0.88, 0.08, NAVY);
      for (const k of [-1, 0, 1]) patch(b, 'emissive', cx + k * 0.2, y, z + 0.045, 0.03, 0.88, CYAN);
      for (const k of [-1, 0, 1]) patch(b, 'emissive', cx, y + k * 0.22, z + 0.046, 0.8, 0.03, CYAN);
      for (const k of [-1, 1]) b.box('chrome', cx, y + k * 0.45 - 0.03, z, 0.84, 0.06, 0.12, WHITE);
    }
    b.puff('chrome', x, y, z, 0.7, 1.1, 0.7, AMBER, { square: 0.24, nu: 16, nv: 8 });
    b.push(new THREE.Matrix4().makeTranslation(x, y + 0.72, z + 0.1).multiply(new THREE.Matrix4().makeRotationX(0.95)));
    b.lathe('gloss', 0, 0, 0, [[0.05, 0], [0.34, 0.08], [0.56, 0.26], [0.56, 0.26], [0.5, 0.25], [0.3, 0.12], [0, 0.07]], 22, WHITE);
    b.hose('gloss', [[0, 0.06, 0], [0, 0.44, 0]], 0.03, 6, INK);
    b.puff('emissive', 0, 0.46, 0, 0.14, 0.14, 0.14, RED, { square: 1, nu: 8, nv: 5 });
    b.pop();
  },
  /** A surfboard racked across the lane, fins up. */
  surfboard(b, pal, x, z, s) {
    const y = s.base + 0.46;
    const shape = (k) => smooth([[1.28, 0], [0.98, 0.23 * k], [0.4, 0.37 * k], [-0.3, 0.38 * k], [-0.95, 0.26 * k], [-1.2, 0.12 * k], [-1.2, -0.12 * k], [-0.95, -0.26 * k],
      [-0.3, -0.38 * k], [0.4, -0.37 * k], [0.98, -0.23 * k]], 48);
    cut(b, 'gloss', x, y, z, shape(1.12), 0.22, YELLOW, { bevel: 0.07 });
    patch(b, 'gloss', x + 0.02, y, z + 0.115, 2.1, 0.05, INK);
    for (const [dx, w, c] of [[0.42, 0.2, PINK], [0.68, 0.12, PINK], [-0.62, 0.12, BLUE]]) patch(b, 'gloss', x + dx, y, z + 0.12, w, 0.62 - Math.abs(dx) * 0.14, c, 0.05);
    daisy(b, x - 0.16, y, z + 0.14, 0.27, WHITE);
    cut(b, 'gloss', x - 0.86, y + 0.28, z, [[-0.2, 0], [0.2, 0], [-0.06, 0.24], [-0.24, 0.34]], 0.08, PINK, { bevel: 0.02 });
    straps(b, x, y - 0.42, z + 0.14, 0.78, s.base + s.h);
  },
  /** A love letter on two lines, sealed with a heart. */
  loveletter(b, pal, x, z, s) {
    const w = 2.3, h = 1.3, y = s.base + 0.72, f = z + 0.12;
    b.box('gloss', x, y - h / 2, z, w, h, 0.2, WHITE);
    b.tri('gloss', [x - w / 2, y + h / 2, f], [x, y - 0.1, f + 0.05], [x + w / 2, y + h / 2, f], hex('#ffb3d4'));
    b.hose('gloss', [[x - w / 2 + 0.03, y + h / 2 - 0.03, f + 0.02], [x, y - 0.1, f + 0.07], [x + w / 2 - 0.03, y + h / 2 - 0.03, f + 0.02]], 0.035, 6, PINK);
    for (const side of [-1, 1]) b.hose('gloss', [[x + side * (w / 2 - 0.04), y - h / 2 + 0.04, f], [x + side * 0.3, y - 0.02, f]], 0.025, 5, PINK);
    heart(b, 'gloss', x, y - 0.42, f + 0.1, 0.66, 0.3, RED, { nu: 26, nv: 7 });
    straps(b, x, y + h / 2 - 0.05, z, 0.86, s.base + s.h);
  },
  /** Traffic lights hung sideways. */
  trafficlight(b, pal, x, z, s) {
    const y = s.base + 0.52;
    b.puff('gloss', x, y, z, 2.4, 0.96, 0.5, INK, { square: 0.24, nu: 22, nv: 9 });
    for (const [dx, c] of [[-0.74, RED], [0, AMBER], [0.74, hex('#17ff5c')]]) {
      b.puff('emissive', x + dx, y, z + 0.24, 0.6, 0.6, 0.16, c, { square: 1, nu: 18, nv: 8 });
      b.hose('gloss', Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI;
        return [x + dx + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, z + 0.36];
      }), 0.055, 6, shade(INK, 2));
    }
    b.hose('gloss', [[x, y + 0.4, z], [x, s.base + s.h, z]], 0.09, 8, YELLOW);
    b.hose('gloss', [[x - 1.3, s.base + s.h - 0.05, z], [x + 1.3, s.base + s.h - 0.05, z]], 0.09, 8, YELLOW);
  },
  /** The OPEN sign of a shop. */
  opensign(b, pal, x, z, s) {
    const y = s.base + 0.6, w = 2.4, h = 1.16;
    b.puff('gloss', x, y, z, w, h, 0.34, INK, { square: 0.14, nu: 20, nv: 8 });
    const f = z + 0.2, r = 0.05;
    for (const k of [-1, 1]) {
      b.box('emissive', x, y + k * (h / 2 - 0.13) - r / 2, f, w - 0.26, r, 0.04, PINK);
      b.box('emissive', x + k * (w / 2 - 0.13), y - h / 2 + 0.13, f, r, h - 0.26, 0.04, PINK);
    }
    letters(b, 'OPEN', x, y, f, 1.76, 0.6, CYAN);
    for (const side of [-1, 1]) b.hose('chrome', [[x + side * 0.9, y + h / 2, z], [x, s.base + s.h - 0.1, z]], 0.04, 6, WHITE);
  },
  /** A hanging window box in bloom. */
  flowerbox(b, pal, x, z, s) {
    b.puff('gloss', x, s.base + 0.28, z, 2.36, 0.5, 0.6, shade(ORANGE, 0.8), { square: 0.2, nu: 20, nv: 7 });
    b.puff('gloss', x, s.base + 0.52, z, 2.46, 0.14, 0.7, ORANGE, { square: 0.3, nu: 20, nv: 5 });
    for (let i = 0; i < 6; i++) b.puff('gloss', x - 0.95 + i * 0.38, s.base + 0.68, z, 0.46, 0.34, 0.46, GREEN, { square: 1, nu: 9, nv: 5 });
    for (const [i, dx] of [-0.86, -0.3, 0.28, 0.86].entries()) {
      const fy = s.base + 1.06 + (i % 2) * 0.22;
      b.hose('gloss', [[x + dx, s.base + 0.6, z], [x + dx, fy, z]], 0.04, 6, GREEN);
      daisy(b, x + dx, fy, z + 0.1, 0.34, [PINK, WHITE, VIOLET, PINK][i]);
    }
    straps(b, x, s.base + 0.5, z - 0.1, 1.14, s.base + s.h);
  },
  /** A shipping container on its crane chains. */
  container(b, pal, x, z, s) {
    const y = s.base + 0.03, h = 1.24, w = 2.4;
    b.box('gloss', x, y, z, w, h, 1.0, ORANGE);
    for (let i = 0; i < 11; i++) b.box('gloss', x - 1.0 + i * 0.2, y + 0.12, z + 0.52, 0.09, h - 0.24, 0.07, shade(ORANGE, 0.62));
    for (const side of [-1, 1]) {
      b.box('gloss', x + side * (w / 2 - 0.05), y, z + 0.5, 0.12, h, 0.12, INK);
      b.box('gloss', x, y + (side + 1) / 2 * (h - 0.1), z + 0.5, w, 0.1, 0.12, INK);
      b.hose('chrome', [[x + side * 1.08, y + h, z], [x, s.base + s.h - 0.24, z]], 0.05, 6, WHITE);
    }
    b.puff('gloss', x, s.base + s.h - 0.16, z, 0.4, 0.4, 0.3, YELLOW, { square: 0.5, nu: 12, nv: 6 });
  },
  /** An open-ended spanner. */
  wrench(b, pal, x, z, s) {
    const y = s.base + 0.58, half = [[0.62, 0.17], [0.72, 0.42], [0.98, 0.52], [1.28, 0.42], [1.3, 0.2], [0.98, 0.17], [0.9, 0], [0.98, -0.17], [1.3, -0.2], [1.28, -0.42],
      [0.98, -0.52], [0.72, -0.42], [0.62, -0.17]];
    const outline = [...half.slice().reverse(), ...half.map(([px, py]) => [-px, py])];
    cut(b, 'chrome', x, y, z, outline, 0.32, SILVER, { bevel: 0.06 });
    b.puff('gloss', x, y, z, 1.26, 0.42, 0.44, RED, { square: 0.3, nu: 18, nv: 8 });
    for (const dx of [-0.36, 0, 0.36]) patch(b, 'gloss', x + dx, y, z + 0.225, 0.1, 0.3, WHITE);
    straps(b, x, y + 0.2, z, 0.5, s.base + s.h);
  },
  /** A thundercloud and its bolt. */
  thundercloud(b, pal, x, z, s) {
    const y = s.base + 1.3, dark = hex('#3b3f8f');
    for (const [dx, dy, r, c] of [[-0.78, -0.08, 0.72, dark], [0.8, -0.06, 0.76, dark], [0, -0.1, 0.92, dark], [-0.4, 0.36, 0.92, SILVER], [0.36, 0.44, 1.06, WHITE]]) {
      b.puff('gloss', x + dx, y + dy, z - (c === dark ? 0 : 0.08), r, r * 0.94, 0.8, c, { square: 1, nu: 16, nv: 9 });
    }
    b.puff('gloss', x, y - 0.26, z, 2.3, 0.46, 0.72, dark, { square: 0.7, nu: 18, nv: 7 });
    cut(b, 'emissive', x, s.base + 0.03, z + 0.4, [[0.26, 1.0], [-0.34, 0.42], [-0.04, 0.42], [-0.22, 0], [0.36, 0.6], [0.06, 0.6]], 0.14, YELLOW, { bevel: 0.02 });
  },
  /** A horseshoe magnet, poles down. */
  magnet(b, pal, x, z, s) {
    const cy = s.base + 0.86, R = 1.14, r = 0.5;
    const half = (side) => {
      const arc = (rad, from, to) => Array.from({ length: 10 }, (_, i) => {
        const a = from + ((to - from) * i) / 9;
        return [side * Math.cos(a) * rad, Math.sin(a) * rad];
      });
      return [[side * R, -0.5], ...arc(R, 0, Math.PI / 2), ...arc(r, Math.PI / 2, 0), [side * r, -0.5]];
    };
    cut(b, 'gloss', x, cy, z, half(-1), 0.56, RED, { bevel: 0.05 });
    cut(b, 'gloss', x, cy, z, half(1), 0.56, BLUE, { bevel: 0.05 });
    for (const side of [-1, 1]) b.box('chrome', x + side * (R + r) / 2, s.base + 0.02, z, R - r + 0.02, 0.38, 0.58, WHITE);
  },
  /** A computer keyboard, face on. */
  keyboard(b, pal, x, z, s) {
    const y = s.base + 0.52, f = z + 0.17;
    b.puff('gloss', x, y, z, 2.5, 1.0, 0.34, WHITE, { square: 0.14, nu: 20, nv: 7 });
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 10; col++) {
        const c = row === 0 && col === 0 ? RED : col > 8 ? VIOLET : INK;
        b.box('gloss', x - 1.0 + col * 0.215 + row * 0.02, y + 0.17 - row * 0.21, f, 0.17, 0.16, 0.08, c);
      }
    }
    for (const [dx, w] of [[-0.86, 0.36], [0, 1.16], [0.86, 0.36]]) b.box('gloss', x + dx, y - 0.42, f, w, 0.15, 0.08, INK);
    b.hose('gloss', [[x, y + 0.48, z], [x + 0.1, y + 0.9, z], [x - 0.12, y + 1.3, z], [x, s.base + s.h, z]], 0.05, 7, INK);
  },
};

// ---------- tall: gone round ------------------------------------------------------

export const TALL = {
  /** A soda can, tab up. */
  sodacan(b, pal, x, z) {
    const r = 1.04, h = 3.3;
    can(b, x, 0, z, h, RED, { seg: 30, r, skin: 'gloss', stripe: RED });
    const bulge = (dx) => Math.sqrt(Math.max(0, r * r - dx * dx)) + 0.05;
    letters(b, 'SODA', x, h * 0.52, z, 1.5, 0.66, WHITE, bulge);
    b.hose('chrome', Array.from({ length: 15 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return [x + Math.cos(a) * 0.26, h + 0.1 + Math.sin(a) * 0.05, z + 0.2 + Math.sin(a) * 0.36];
    }), 0.06, 6, SILVER);
  },
  /** A filling-station pump. */
  gaspump(b, pal, x, z) {
    b.box('gloss', x, 0, z, 2.0, 0.2, 1.1, SILVER);
    b.puff('gloss', x - 0.1, 1.45, z, 1.56, 2.6, 0.86, RED, { square: 0.18, nu: 20, nv: 9 });
    b.puff('gloss', x - 0.1, 0.62, z + 0.02, 1.58, 0.7, 0.87, WHITE, { square: 0.16, nu: 18, nv: 6 });
    b.box('gloss', x - 0.1, 1.62, z + 0.42, 1.16, 0.82, 0.06, INK);
    for (const [y, n] of [[2.16, 5], [1.84, 4]]) for (let i = 0; i < n; i++) patch(b, 'emissive', x + 0.32 - i * 0.2, y, z + 0.46, 0.13, 0.2, AMBER);
    b.lathe('gloss', x - 0.1, 2.7, z, [[0.14, 0], [0.14, 0.2]], 10, INK);
    b.puff('emissive', x - 0.1, 3.2, z, 0.96, 0.8, 0.36, WHITE, { square: 1, nu: 20, nv: 10 });
    cut(b, 'gloss', x - 0.1, 3.18, z + 0.14, smooth([[0, 0.3], [0.17, -0.02], [0.12, -0.2], [0, -0.25], [-0.12, -0.2], [-0.17, -0.02]], 20), 0.12, BLUE, { bevel: 0.02 });
    b.hose('gloss', [[x + 0.64, 2.3, z], [x + 1.02, 2.2, z + 0.1], [x + 1.06, 1.2, z + 0.16], [x + 0.98, 0.62, z + 0.2], [x + 0.84, 0.9, z + 0.3], [x + 0.84, 1.42, z + 0.3]], 0.065, 8, INK);
    b.box('gloss', x + 0.8, 1.36, z + 0.3, 0.2, 0.5, 0.2, YELLOW);
    b.hose('chrome', [[x + 0.8, 1.84, z + 0.3], [x + 0.72, 2.02, z + 0.32], [x + 0.52, 2.0, z + 0.36]], 0.05, 7, WHITE);
  },
  /** An arcade cabinet, face on. */
  cabinet(b, pal, x, z) {
    for (const side of [-1, 1]) b.box('gloss', x + side * 0.98, 0, z, 0.12, 3.5, 1.1, PINK);
    b.box('gloss', x, 0, z - 0.06, 1.86, 1.3, 0.9, VIOLET);
    b.box('gloss', x, 1.3, z - 0.2, 1.86, 2.16, 0.62, INK);
    b.box('emissive', x, 2.94, z + 0.2, 1.8, 0.5, 0.12, YELLOW);
    letters(b, 'SODA', x, 3.19, z + 0.28, 1.2, 0.3, RED);
    b.box('emissive', x, 1.68, z + 0.12, 1.5, 1.1, 0.04, shade(BLUE, 0.7));
    sprite(b, 'emissive', x, 1.86, z + 0.16, CRITTER, 0.095, 0.02, LIME);
    b.puff('gloss', x, 1.36, z + 0.46, 1.86, 0.24, 0.66, SILVER, { square: 0.2, nu: 16, nv: 5 });
    b.hose('chrome', [[x - 0.5, 1.44, z + 0.56], [x - 0.5, 1.72, z + 0.56]], 0.045, 7, WHITE);
    b.puff('gloss', x - 0.5, 1.8, z + 0.56, 0.24, 0.24, 0.24, RED, { square: 1, nu: 12, nv: 7 });
    for (const [i, c] of [CYAN, YELLOW, LIME].entries()) b.puff('emissive', x + 0.1 + i * 0.27, 1.5, z + 0.58, 0.2, 0.12, 0.2, c, { square: 1, nu: 10, nv: 5 });
    b.box('gloss', x, 0.3, z + 0.4, 0.9, 0.7, 0.04, INK);
    for (const dx of [-0.2, 0.2]) b.box('emissive', x + dx, 0.6, z + 0.42, 0.18, 0.26, 0.03, AMBER);
  },
  /** A hot-air balloon that has touched down. */
  airballoon(b, pal, x, z) {
    const cy = 2.5, r = 1.12;
    const gores = 12, bands = 10;
    for (let i = 0; i < gores; i++) {
      const c = i % 2 ? WHITE : RED;
      b.sheet('gloss', Array.from({ length: bands + 1 }, (_, j) => {
        const v = -1.1 + ((Math.PI / 2 + 1.1) * j) / bands;
        return [0, 1, 2].map((k) => {
          const a = ((i + k / 2) / gores) * Math.PI * 2, n = [Math.cos(a) * Math.cos(v), Math.sin(v), Math.sin(a) * Math.cos(v)];
          return [[x + n[0] * r, cy + n[1] * r, z + n[2] * r], n, c];
        });
      }));
    }
    b.lathe('gloss', x, 1.06, z, [[0.3, 0], [0.36, 0.1], [0.74, 0.62]], 20, RED);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.hose('gloss', [[x + sx * 0.36, 0.66, z + sz * 0.26], [x + sx * 0.28, 1.12, z + sz * 0.2]], 0.03, 5, INK);
    b.taper('gloss', x, 0.02, z, 0.86, 0.6, 0.72, -0.06, hex('#a8622a'));
    for (const y of [0.16, 0.34]) b.box('gloss', x, y, z, 0.96, 0.06, 0.82, hex('#6e3a14'));
    b.puff('gloss', x, 0.64, z, 1.08, 0.14, 0.94, hex('#6e3a14'), { square: 0.4, nu: 14, nv: 5 });
    b.puff('emissive', x, 0.98, z, 0.18, 0.34, 0.18, AMBER, { square: 1, nu: 8, nv: 5 });
  },
  /** A telephone box. */
  phonebooth(b, pal, x, z) {
    const w = 1.9, d = 1.1, f = z + d / 2;
    b.box('gloss', x, 0, z, w + 0.12, 0.24, d + 0.12, INK);
    b.box('gloss', x, 0.24, z, w, 3.0, d, RED);
    b.puff('gloss', x, 3.24, z, w + 0.1, 0.62, d + 0.1, RED, { square: 0.4, nu: 18, nv: 8 });
    b.box('emissive', x, 2.8, f, w - 0.3, 0.36, 0.06, WHITE);
    letters(b, 'PHONE', x, 2.98, f + 0.04, 1.2, 0.22, INK);
    b.box('emissive', x, 0.66, f, w - 0.42, 2.0, 0.03, shade(CYAN, 0.8));
    for (const dx of [-0.25, 0.25]) b.box('gloss', x + dx, 0.66, f + 0.03, 0.07, 2.0, 0.05, RED);
    for (let i = 1; i < 5; i++) b.box('gloss', x, 0.62 + i * 0.4, f + 0.03, w - 0.42, 0.07, 0.05, RED);
    b.box('chrome', x + 0.66, 1.4, f + 0.06, 0.07, 0.5, 0.08, WHITE);
  },
  /** A microscope, seen from the side. */
  microscope(b, pal, x, z) {
    b.puff('gloss', x, 0.17, z, 2.1, 0.34, 1.0, VIOLET, { square: 0.24, nu: 20, nv: 7 });
    b.hose('gloss', smoothArm(x, z), 0.2, 12, VIOLET);
    b.box('gloss', x - 0.12, 1.16, z, 1.3, 0.14, 0.9, INK);
    b.box('emissive', x - 0.3, 1.31, z + 0.1, 0.5, 0.04, 0.3, CYAN);
    b.puff('emissive', x - 0.3, 0.5, z, 0.44, 0.34, 0.44, YELLOW, { square: 0.8, nu: 12, nv: 6 });
    b.push(new THREE.Matrix4().makeTranslation(x - 0.3, 1.44, z).multiply(new THREE.Matrix4().makeRotationZ(-0.16)));
    b.lathe('chrome', 0, 0, 0, [[0.09, 0], [0.12, 0.24], [0.2, 0.3], [0.2, 0.42]], 16, WHITE);
    b.lathe('gloss', 0, 0, 0, [[0.27, 0.42], [0.27, 1.5]], 18, WHITE);
    b.lathe('gloss', 0, 0, 0, [[0.2, 1.5], [0.2, 1.86], [0.29, 1.9], [0.29, 2.08], [0.29, 2.08], [0, 2.06]], 18, INK);
    b.lathe('gloss', 0, 0, 0, [[0.285, 0.9], [0.285, 1.06]], 18, PINK);
    b.pop();
    b.lathe('gloss', x + 0.6, 0.98, z + 0.18, [[0, 0], [0.24, 0], [0.24, 0], [0.24, 0.16], [0.24, 0.16], [0, 0.16]], 14, PINK, { axis: 'x' });
  },
};

/** The limb of the microscope: up from the foot, out, then back over the tube. */
function smoothArm(x, z) {
  const curve = new THREE.CatmullRomCurve3([[0.72, 0.25], [0.86, 0.9], [0.86, 1.6], [0.6, 2.2], [0.1, 2.45]].map(([px, py]) => new THREE.Vector3(x + px, py, z)));
  return curve.getPoints(16).map((p) => p.toArray());
}

// ---------- closed: hedges and flight cells --------------------------------------

export const WALLS = {
  /** A clipped box hedge in flower: one lane of a wall. */
  boxhedge(b, pal, x, z, s) {
    const leaf = hex('#0c7a34'), light = hex('#35c24a');
    b.puff('gloss', x, s.h / 2, z, s.w, s.h * 0.98, s.d * 0.7, leaf, { square: 0.12, nu: 14, nv: 7 });
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const px = x + (col - 1.5) * 0.62 + (row % 2) * 0.12 - 0.06, py = 0.42 + row * 0.78, r = 0.78 + ((row * 3 + col * 5) % 4) * 0.05;
        b.puff('toon', px, py, z + s.d * 0.32, r, r, 0.42, (row + col) % 2 ? light : leaf, { square: 1, nu: 7, nv: 4 });
      }
    }
    for (const [dx, y] of [[-0.8, 2.6], [0.1, 2.1], [0.85, 2.75], [-0.4, 1.2], [0.6, 0.9]]) daisy(b, x + dx, y, z + s.d * 0.44, 0.24, y > 2.2 ? PINK : WHITE);
  },
};

export const CELLS = {
  /** An envelope, flap sealed. */
  envelope(b, pal, x, z, s) {
    const y = s.base + s.h / 2, w = 2.24, h = 1.34, f = z + 0.15;
    b.box('gloss', x, y - h / 2, z, w, h, 0.28, WHITE);
    for (const side of [-1, 1]) b.hose('gloss', [[x + side * w * 0.48, y - h * 0.46, f], [x + side * 0.2, y + 0.02, f]], 0.03, 5, VIOLET);
    b.tri('gloss', [x - w / 2, y + h / 2, f + 0.02], [x, y - 0.12, f + 0.08], [x + w / 2, y + h / 2, f + 0.02], shade(CYAN, 0.9));
    b.hose('gloss', [[x - w / 2, y + h / 2 - 0.02, f + 0.03], [x, y - 0.12, f + 0.09], [x + w / 2, y + h / 2 - 0.02, f + 0.03]], 0.035, 6, VIOLET);
    b.puff('gloss', x, y - 0.06, f + 0.1, 0.36, 0.36, 0.14, RED, { square: 1, nu: 14, nv: 7 });
  },
};
