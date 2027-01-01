import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, FOAM, lake, ribbon, pipeline, ball, circle, tube, balloon } from './vessels.js';
import { spansOf } from './docks.js';
import { gapLip } from './mechanics.js';

/** THE GUMBALL. Bubblegum soda; its container is the coin machine. */

const DEEP = -12;

/** A gumball machine: foot, crank, clear globe full of gum. */
function machine(b, x, y, z, h, body, F, { seg = 20, gums = 22 } = {}) {
  const r = h * 0.29, cy = y + h * 0.66;
  b.lathe('gloss', x, y, z, [[0, 0], [r * 0.95, 0], [r, h * 0.03], [r * 0.72, h * 0.1], [r * 0.62, h * 0.3], [r * 0.86, h * 0.39], [r * 0.86, h * 0.42], [0, h * 0.42]], seg, body);
  b.puff('chrome', x, y + h * 0.22, z + r * 0.62, r * 0.5, r * 0.5, r * 0.26, WHITE, { square: 0.8, nu: 12, nv: 6 });
  b.box('gloss', x, y + h * 0.21, z + r * 0.74, r * 0.5, r * 0.12, r * 0.1, F[5]);
  b.puff('gloss', x, y + h * 0.07, z + r * 0.8, r * 0.6, r * 0.34, r * 0.3, shade(body, 0.35), { square: 0.5, nu: 10, nv: 5 });
  for (let i = 0; i < gums; i++) {
    const v = -1 + (i / gums) * 1.35, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - v * v)) * 0.76, s = r * 0.42;
    b.puff('gloss', x + Math.cos(a) * r * q, cy + v * r * 0.78, z + Math.sin(a) * r * q, s, s, s, F[i % 4], { square: 1, nu: 7, nv: 5 });
  }
  b.lathe('gel', x, cy, z, Array.from({ length: 11 }, (_, i) => {
    const t = -1.25 + (i / 10) * 2.5;
    return [Math.cos(t) * r, Math.sin(t) * r];
  }), seg, WHITE);
  b.lathe('gloss', x, cy + r * 0.86, z, [[r * 0.56, 0], [r * 0.5, h * 0.05], [r * 0.16, h * 0.08], [r * 0.14, h * 0.11], [0, h * 0.12]], seg, body);
}

/** A swirled lollipop facing her. */
function lolly(b, x, y, z, h, r, a, c) {
  b.hose('gloss', [[x, y, z], [x, y + h, z]], r * 0.08, 7, WHITE);
  b.puff('gloss', x, y + h, z, r * 2, r * 2, r * 0.5, a, { square: 1, nu: 18, nv: 8 });
  b.hose('gloss', Array.from({ length: 30 }, (_, i) => {
    const t = i / 29, q = t * Math.PI * 5;
    return [x + Math.cos(q) * r * 0.85 * t, y + h + Math.sin(q) * r * 0.85 * t, z + r * 0.27 * Math.sqrt(1 - t * t * 0.7)];
  }), r * 0.09, 6, c);
}

export const gumball = {
  build(b, pal, rng, { L, features }) {
    const F = pal.facades;
    lake(b, pal.road, L, { y: DEEP, half: 200 });
    const spans = spansOf(features, 'gap', L);
    for (const [from, to] of spans) {
      for (const [i, x] of LANE_X.entries()) {
        ribbon(b, x, from, to, { cell: 1.6, dip: 0.09, half: 1.24, under: true, seam: pal.lane, paint: (k) => ((k + i) % 3 ? ((k + i) % 3 === 1 ? pal.kerb : pal.deck) : pal.edge) });
      }
      for (const s of [-1, 1]) {
        pipeline(b, s * (ROAD_HALF - 0.6), -0.02, from, to, 0.42, pal.accentGlow, { every: 6 });
        for (let z = from + 3; z < to; z += 7) balloon(b, s * (ROAD_HALF - 0.4), -3.6, -z, 1.2, [F[Math.floor(z) % 4]]);
      }
      if (from > 0.01) gapLip(b, pal, 0, from, -1, 7.8);
      if (to < L - 0.01) gapLip(b, pal, 0, to, 1, 7.8);
    }
    // Over a wide hole, a ring of bubbles marks where the second jump goes.
    for (const f of features.filter((g) => g.kind === 'gap' && g.to - g.from > 15)) {
      const z = -(f.from + (f.to - f.from) * 0.42);
      for (const x of LANE_X) {
        b.hose('emissive', circle(x, 2.3, z, 1.0, { up: true, n: 24 }), 0.07, 6, pal.accent);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          b.puff('bubble', x + Math.cos(a) * 1.05, 2.3 + Math.sin(a) * 1.05, z, 0.5, 0.5, 0.5, WHITE, { square: 1, nu: 8, nv: 6 });
        }
      }
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [5, 22, 39] : [13, 30, 46];
      machine(b, at(7), -5, -zs[0], 13, F[k], F, { seg: 22 });
      lolly(b, at(6), DEEP, -zs[1], 16, 2.3, F[(k + 1) % 4], F[4]);
      lolly(b, at(9.4), DEEP, -zs[1] + 3, 12, 1.7, F[(k + 3) % 4], F[5]);
      for (const [dx, y, z, r] of [[5.2, 0.5, zs[2], 1.7], [7.6, 3.4, zs[2] + 2, 1.2], [4.4, 5.2, zs[2] - 2, 0.8]]) {
        b.puff('bubble', at(dx), y, -z, r * 2, r * 2, r * 2, shade(F[0], 1).lerp(WHITE, 0.4), { square: 1, nu: 16, nv: 10 });
      }
      for (const [d, z, r] of [[14, 8, 3.4], [19, 26, 4.6], [15, 42, 3]]) b.puff('pearl', s * (ROAD_HALF + d), -7, -z, r * 2.6, r * 1.5, r * 2.2, FOAM, { square: 1, nu: 12, nv: 7 });
      machine(b, s * rng.range(33, 38), DEEP - 1, -rng.range(8, 18), 40, F[(k + 2) % 4], F, { seg: 18, gums: 26 });
      lolly(b, s * rng.range(28, 32), DEEP - 2, -rng.range(32, 42), 34, 6, F[(k + 1) % 4], F[4]);
      ball(b, s * rng.range(56, 64), 16, -rng.range(14, 36), 13, [F[(k + 3) % 4], F[4]], { n: 10, seg: 20 });
    }
    for (const [i, z] of [3, 45].entries()) {
      const pts = Array.from({ length: 33 }, (_, j) => {
        const a = (j / 32) * Math.PI;
        return [Math.cos(a) * 7.8, -0.8 + Math.sin(a) * 9, -z];
      });
      tube(b, pts, 0.45, 10, pal.archTints[(i + k) % pal.archTints.length], { joints: 9 });
    }
  },
  barriers: {
    /** A wrapped sweet. */
    candy(b, pal, x, z) {
      const F = pal.facades;
      b.lathe('gloss', x - 0.56, 0.5, z, [[0, 0], [0.32, 0.04], [0.48, 0.24], [0.5, 0.56], [0.48, 0.88], [0.32, 1.08], [0, 1.12]], 22, F[0], { axis: 'x', paint: (h) => (Math.floor(h * 6) % 2 ? F[0] : WHITE) });
      for (const s of [-1, 1]) {
        b.lathe('gloss', x + s * 0.5 + (s < 0 ? -0.6 : 0), 0.5, z, s < 0 ? [[0.44, 0], [0.3, 0.3], [0.1, 0.6]] : [[0.1, 0], [0.3, 0.3], [0.44, 0.6]], 12, F[5], { axis: 'x', flute: (h, a) => 1 + Math.cos(a * 6) * 0.1 });
      }
    },
  },
  blocks: {
    /** A gumball machine in the lane. */
    gumballs(b, pal, x, z) { machine(b, x, 0, z, 3.5, pal.facades[1], pal.facades, { seg: 24, gums: 30 }); },
  },
};
