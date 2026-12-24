import { LANE_X, ROAD_HALF } from '../layout.js';
import {
  shade, WHITE, LAKE_Y, lake, ribbon, pipeline, tube, hoop, cup, monitor, ball, foamRaft, crownCap,
} from './vessels.js';

/** THE NIGHT MARKET. Cherry cola after dark; its containers are the clear tumbler and the machine that fills it. */

/** A small can, cheap enough to line a machine with. */
function canlet(b, x, y, z, h, color) {
  b.lathe('chrome', x, y, z, [[h * 0.24, 0], [h * 0.28, h * 0.36], [h * 0.28, h * 0.62], [h * 0.24, h]], 6, color,
    { paint: (v) => (v > h * 0.3 && v < h * 0.5 ? WHITE : color) });
}

/** A drinks machine, its window facing +z. */
function machine(b, w, h, d, body, pal, k, { rows = 3 } = {}) {
  const F = pal.facades;
  b.puff('gloss', 0, h / 2, 0, w, h, d, shade(body, 0.8), { square: 0.16, nu: 16, nv: 8 });
  b.puff('chrome', 0, h * 0.61, d * 0.42, w * 0.9, h * 0.58, d * 0.18, F[4], { square: 0.2, nu: 12, nv: 5 });
  b.box('emissive', 0, h * 0.36, d * 0.52, w * 0.8, h * 0.5, 0.05, shade(pal.accent, 0.5));
  for (let r = 0; r < rows; r++) {
    const y = h * (0.385 + r * (0.46 / rows));
    for (let c = 0; c < 4; c++) canlet(b, (c - 1.5) * w * 0.19, y, d * 0.5 + 0.12, h * 0.34 / rows, F[(k + r + c) % 4]);
  }
  b.puff('emissive', 0, h * 0.925, d * 0.47, w * 0.78, h * 0.08, 0.2, pal.accentGlow, { nu: 12, nv: 6 });
  b.puff('gloss', 0, h * 0.16, d * 0.5, w * 0.62, h * 0.13, 0.22, shade(body, 0.45), { square: 0.3, nu: 12, nv: 6 });
  b.puff('gloss', w * 0.36, h * 0.3, d * 0.5, w * 0.1, w * 0.1, 0.16, F[5], { square: 1, nu: 10, nv: 6 });
}

/** A kiosk: a wall of monitors over a counter of tumblers. */
function kiosk(b, pal, k) {
  const F = pal.facades, w = 5;
  b.puff('chrome', 0, 0.7, 0, w, 1.4, 1.8, F[4], { square: 0.25, nu: 18, nv: 8 });
  b.puff('emissive', 0, 0.9, 0.9, w * 0.84, 0.1, 0.12, pal.accentGlow, { nu: 10, nv: 4 });
  for (const [i, [x, y, turn]] of [[-1.35, 1.5, 0.22], [1.35, 1.5, -0.22], [0, 3.5, 0]].entries()) {
    b.at(x, y, -0.35, turn);
    monitor(b, 2.3, 2.0, 1.7, F[(k + i) % 4], i % 2 ? pal.accent : F[5], k + i, { rows: 4 });
    b.pop();
  }
  cup(b, 0, 1.4, 0.35, 1.1, F[(k + 1) % 4], { seg: 9, lid: false, pipe: F[5] });
}

export const market = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 4, dip: 0.09, half: 1.24, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    for (const s of [-1, 1]) {
      pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.42, pal.edge, { every: 12 });
      // The pavement both rows stand on.
      for (let z = 0; z < L; z += 6) {
        b.puff('gloss', s * (ROAD_HALF + 5.2), -0.7, -(z + 3), 7.4, 1.3, 5.9, z % 12 ? shade(pal.kerb, 0.5) : shade(pal.kerb, 0.35), { square: 0.22, nu: 10, nv: 4 });
      }
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const zs = s < 0 ? [5, 17, 29, 41] : [1, 13, 24, 36];
      const face = -s * 0.85;
      for (const [i, z] of zs.entries()) {
        b.at(s * (ROAD_HALF + 4.6), -0.1, -z, face);
        if ((i + k) % 2) kiosk(b, pal, k + i);
        else machine(b, 3.4, 5.6, 2.0, F[(k + i) % 4], pal, k + i);
        b.pop();
        cup(b, s * (ROAD_HALF + rng.range(9.5, 11.5)), -0.4, -z - 5.5, rng.range(8, 11), F[(k + i + 1) % 4], { pipe: F[5], seg: 12 });
      }
      cup(b, s * rng.range(27, 32), LAKE_Y - 1, -rng.range(6, 16), rng.range(20, 25), F[(k + 1) % 4], { pipe: F[3], seg: 12 });
      b.at(s * rng.range(25, 28), LAKE_Y, -rng.range(30, 38), -s * 0.5);
      machine(b, 9, 16, 5, F[(k + 2) % 4], pal, k + 1, { rows: 4 });
      b.pop();
      cup(b, s * rng.range(50, 58), LAKE_Y - 2, -rng.range(28, 40), rng.range(30, 38), F[(k + 3) % 4], { pipe: F[5], seg: 12 });
      foamRaft(b, rng, s * (ROAD_HALF + 0.7), -rng.range(8, 40), 0.5);
    }
    // A lit conduit over the street, an orb hung at its middle.
    for (const [i, z] of [8, 24, 40].entries()) {
      const tint = pal.archTints[(i + k) % pal.archTints.length];
      const pts = Array.from({ length: 21 }, (_, j) => {
        const t = j / 20 - 0.5;
        return [t * 20, 8.6 - t * t * 6, -z];
      });
      tube(b, pts, 0.3, 8, tint, { joints: 3, core: 'emissive' });
      ball(b, 0, 7.4, -z, 0.6, [WHITE, tint], { key: 'chrome' });
    }
  },

  barriers: {
    /** A tumbler on its side, ice and all. Jump it. */
    spill(b, pal, x, z, s) {
      const F = pal.facades, r = s.h * 0.36, R = s.h * 0.47;
      b.lathe('soda', x - 1.0, R * 1.04, z, [[0, 0.04], [r * 0.8, 0.04], [r * 0.95, 0.6], [r * 0.95, 0.6], [0, 0.6]], 18, F[1], { axis: 'x', level: 1.6 });
      b.lathe('gel', x - 1.0, R * 1.04, z, [[0, 0], [r, 0], [r, 0], [r * 1.08, 0.4], [r * 1.12, 0.55], [r * 1.2, 1.0], [R, 1.35]], 22, F[1], { axis: 'x' });
      b.lathe('chrome', x + 0.33, R * 1.04, z, [[R, 0], [R * 1.05, 0.02], [R * 1.05, 0.1], [R * 0.95, 0.12], [R * 0.9, 0.02], [0, -0.1]], 22, F[4], { axis: 'x' });
      for (const [dx, dz, c] of [[0.65, 0.05, 0.42], [0.98, -0.12, 0.36], [0.8, 0.34, 0.3]]) {
        b.puff('gel', x + dx, c * 0.55, z + dz, c * 1.2, c, c, WHITE, { square: 0.25, nu: 12, nv: 6 });
        b.puff('gloss', x + dx, c * 0.55, z + dz, c * 0.6, c * 0.5, c * 0.5, F[3], { square: 0.4, nu: 8, nv: 5 });
      }
      b.puff('gloss', x + 0.7, 0.03, z, 1.1, 0.14, 1.1, F[0], { square: 1, nu: 16, nv: 4 });
    },
  },
  gates: {
    /** A bent-tube sign, hung low. */
    neon(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.6;
      b.puff('gloss', x, y, z, s.w * 1.02, 1.12, 0.5, shade(F[2], 0.7), { square: 0.3, nu: 20, nv: 10 });
      const wave = Array.from({ length: 29 }, (_, i) => {
        const t = i / 28;
        return [x + (t - 0.5) * s.w * 0.78, y + Math.sin(t * Math.PI * 5) * 0.24, z + 0.32];
      });
      b.hose('emissive', wave, 0.07, 6, shade(pal.accentGlow, 1.15));
      hoop(b, x, s.base + 1.75, z, 0.44, 0.13, F[5], { up: true, seg: 8, n: 22 });
      for (const side of [-1, 1]) {
        b.hose('chrome', [[x + side * 0.85, y + 0.5, z], [x + side * 0.85, y + 1.6, z]], 0.07, 7, F[4]);
        crownCap(b, x + side * s.w * 0.46, y - 0.2, z + 0.28, 0.16, F[5], 21);
      }
    },
  },
  blocks: {
    /** A machine wheeled into the lane. */
    machine(b, pal, x, z, s) {
      b.at(x, 0, z);
      machine(b, s.w * 0.98, s.h, s.d * 1.1, pal.facades[1], pal, 0);
      b.pop();
    },
  },
};
