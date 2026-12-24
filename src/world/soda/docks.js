import { LANE_X, ROAD_HALF } from '../layout.js';
import { WHITE, LAKE_Y, lake, ribbon, pipeline, tube, ball, bottle, foamRaft, crownCap, keg } from './vessels.js';
import { gapLip } from './mechanics.js';

/** THE DOCKS. Ginger beer over midnight curacao; its container is the keg. */

const DEEP = -13;

/** Stretches of road left once the gaps are taken out. */
export function spansOf(features, kind, L, lane = null) {
  const holes = features.filter((f) => f.kind === kind && (lane === null || f.lane === lane)).sort((p, q) => p.from - q.from);
  const spans = [];
  let cursor = 0;
  for (const h of holes) {
    if (h.from > cursor) spans.push([cursor, h.from]);
    cursor = Math.max(cursor, h.to);
  }
  if (cursor < L) spans.push([cursor, L]);
  return spans;
}

/** Kegs stacked three, two, one. */
function pyramid(b, x, y, z, h, pal, k, seg = 12) {
  const F = pal.facades, r = h * 0.36;
  const spots = [[-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [0, 2]];
  for (const [i, [dx, row]] of spots.entries()) {
    keg(b, x + dx * r, y + row * h, z + (row % 2) * 0.2, h, F[(k + i) % 4], F[5], { seg });
  }
}

/** A crane that pours: a jib with a tap at its end. */
function tapCrane(b, x, y, z, h, side, pal) {
  const F = pal.facades, pts = [];
  for (let i = 0; i <= 8; i++) pts.push([x, y + h * (i / 8), z]);
  for (let i = 1; i <= 8; i++) {
    const t = (i / 8) * Math.PI * 0.5;
    pts.push([x - side * (1 - Math.cos(t)) * 3, y + h + Math.sin(t) * 3, z]);
  }
  pts.push([x - side * 6.5, y + h + 3, z]);
  tube(b, pts, 0.55, 12, F[5]);
  const tx = x - side * 6.5, ty = y + h + 3;
  b.puff('gloss', tx, ty, z, 1.7, 1.7, 1.7, F[3], { square: 1, nu: 14, nv: 8 });
  b.lathe('chrome', tx, ty - 2.2, z, [[0.34, 0], [0.42, 0.1], [0.36, 1.6]], 12, WHITE);
  b.lathe('chrome', tx, ty + 0.7, z, [[0.14, 0], [0.14, 1.3], [0.44, 1.5], [0.44, 2.3], [0, 2.5]], 12, F[3]);
  b.hose('soda', [[tx, ty - 2.2, z], [tx, ty - 6, z], [tx, DEEP, z]], 0.26, 8, F[5]);
}

export const docks = {
  build(b, pal, rng, { L, features }) {
    const F = pal.facades;
    lake(b, pal.road, L, { y: DEEP, half: 200 });
    const spans = spansOf(features, 'gap', L);
    for (const [from, to] of spans) {
      for (const [i, x] of LANE_X.entries()) {
        ribbon(b, x, from, to, { cell: 2.4, half: 1.24, under: true, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
      }
      for (const s of [-1, 1]) {
        pipeline(b, s * (ROAD_HALF - 0.6), -0.02, from, to, 0.42, pal.edge, { every: 6 });
        for (let z = from + 3; z < to; z += 8) {
          keg(b, s * (ROAD_HALF - 0.5), -3.4, -z, 2.9, z % 16 < 8 ? F[1] : F[3], F[5], { seg: 10 });
        }
      }
      if (from > 0.01) gapLip(b, pal, 0, from, -1, 7.8);
      if (to < L - 0.01) gapLip(b, pal, 0, to, 1, 7.8);
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [4, 20, 38] : [12, 29, 44];
      pyramid(b, at(9), -5, -zs[0], 4.2, pal, k);
      tapCrane(b, at(6), DEEP, -zs[1], 20, s, pal);
      keg(b, at(rng.range(6.5, 7.5)), -4.2 + rng.range(-1, 1.5), -zs[2], 8, F[(k + 1) % 4], F[5], { seg: 24 });
      bottle(b, at(rng.range(12, 14)), DEEP - 1, -zs[2] + 8, 21, F[(k + 2) % 4], { fill: 0.7, cap: F[5], label: F[4], seg: 16 });
      for (const z of [6, 16, 27, 41]) crownCap(b, at(rng.range(2.4, 4.4)), rng.range(-5, 5.5), -z, 0.55, F[(z + k) % 4], 21);
      ball(b, at(3.4), rng.range(1, 5), -rng.range(20, 34), 0.7, [F[5], F[4]]);
      b.at(0, DEEP - LAKE_Y, 0);
      foamRaft(b, rng, at(9), -rng.range(8, 40), 2.6);
      b.pop();

      keg(b, s * rng.range(36, 42), DEEP - 2, -rng.range(6, 16), 30, F[(k + 3) % 4], F[5], { seg: 22 });
      pyramid(b, s * rng.range(32, 36), DEEP - 1, -rng.range(30, 38), 8, pal, k + 2);
      bottle(b, s * rng.range(58, 66), DEEP - 2, -rng.range(20, 40), rng.range(46, 56), F[(k + 2) % 4], { fill: 0.7, cap: F[4], label: F[4], seg: 12, shell: false });
    }
  },
  barriers: {
    /** A small keg rolled onto its side. Jump it. */
    rolled(b, pal, x, z, s) {
      const F = pal.facades, r = s.h * 0.44, w = s.w * 0.98;
      b.lathe('chrome', x - w / 2, s.h * 0.48, z, [[0, 0.02], [r * 0.8, 0], [r * 0.94, 0.08], [r, 0.2], [r, 0.62], [r * 1.08, 0.66],
        [r * 1.08, 0.76], [r, 0.8], [r, w - 0.8], [r * 1.08, w - 0.76], [r * 1.08, w - 0.66], [r, w - 0.62], [r, w - 0.2],
        [r * 0.94, w - 0.08], [r * 0.8, w], [0, w - 0.02]], 26, F[0],
      { axis: 'x', paint: (h) => ((h > 0.64 && h < 0.78) || (h > w - 0.78 && h < w - 0.64) ? F[4] : F[0]) });
      b.lathe('chrome', x - 0.2, s.h * 0.48, z, [[r * 1.02, 0], [r * 1.03, 0.4]], 26, F[5], { axis: 'x' });
      for (const side of [-1, 1]) b.puff('gloss', x + side * 0.8, 0.12, z + 0.44, 0.36, 0.26, 0.36, F[3], { square: 0.5, nu: 10, nv: 6 });
    },
  },
  gates: {
    /** A tap rail: three handles up, nothing poured below the bar. */
    taps(b, pal, x, z, s) {
      const F = pal.facades, r = 0.32, y = s.base + r + 0.3;
      const pts = Array.from({ length: 9 }, (_, i) => [x - s.w * 0.52 + (s.w * 1.04 * i) / 8, y, z]);
      b.hose('gel', pts, r * 1.25, 14, WHITE);
      b.hose('soda', pts, r * 0.92, 10, F[5]);
      for (const side of [-1, 1]) b.puff('gloss', x + side * s.w * 0.53, y, z, 0.7, 0.96, 0.96, F[3], { square: 0.7, nu: 14, nv: 8 });
      for (let i = -1; i <= 1; i++) {
        b.lathe('chrome', x + i * 0.68, s.base + 0.02, z + 0.3, [[0.09, 0], [0.12, 0.05], [0.1, 0.45]], 10, WHITE);
        b.lathe('gloss', x + i * 0.68, y + 0.3, z, [[0.09, 0], [0.08, 0.4], [0.2, 0.52], [0.23, 1.0], [0.14, 1.22], [0, 1.26]], 14, F[[1, 0, 3][i + 1]]);
      }
    },
  },
  blocks: {
    /** A keg standing in the lane. */
    keg(b, pal, x, z, s) {
      const h = s.w / 0.735;
      keg(b, x, 0, z, h, pal.facades[1], pal.facades[5], { seg: 24 });
      crownCap(b, x, h, z, 0.62, pal.facades[3], 42);
    },
  },
};
