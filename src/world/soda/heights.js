import { LANE_X } from '../layout.js';
import { shade, WHITE, FOAM, PROFILES, vessel, ribbon, pipeline, tube, cup, balloon, ball, circle } from './vessels.js';
import { spansOf } from './docks.js';
import { gapLip } from './mechanics.js';

/** THE HEIGHTS. Lychee fizz; its containers are the foil balloon and the soda siphon. */

/** A soda siphon: fluted flask, chrome head, spout towards `side`. */
export function siphon(b, x, y, z, H, flavour, trim, side = 1, { seg = 18, far = false } = {}) {
  vessel(b, x, y, z, H, PROFILES.siphon, flavour, { fill: 0.6, seg, far });
  b.lathe('gloss', x, y, z, [[H * 0.08, H * 0.76], [H * 0.095, H * 0.78], [H * 0.095, H * 0.86], [H * 0.06, H * 0.9], [H * 0.055, H * 0.97], [0, H]], 14, trim);
  b.hose('gloss', [[x, y + H * 0.88, z], [x + side * H * 0.12, y + H * 0.91, z], [x + side * H * 0.19, y + H * 0.88, z],
    [x + side * H * 0.21, y + H * 0.78, z]], H * 0.024, 8, trim);
  b.hose('chrome', [[x, y + H * 0.95, z], [x - side * H * 0.1, y + H * 0.99, z], [x - side * H * 0.19, y + H * 0.93, z]], H * 0.02, 7, WHITE);
}

/** A cloud of quicksilver. */
function cloud(b, x, y, z, s) {
  for (const [dx, dy, dz, k] of [[0, 0, 0, 1.3], [-1.1, -0.2, 0.2, 0.95], [1.15, -0.15, -0.2, 1.0], [0.5, 0.5, 0.1, 0.8], [-0.5, 0.35, -0.3, 0.7]]) {
    b.puff('pearl', x + dx * s, y + dy * s, z + dz * s, k * s * 1.7, k * s * 1.15, k * s * 1.5, FOAM, { square: 1, nu: 12, nv: 7 });
  }
}

/** A foil balloon carrying a tumbler. */
function airship(b, x, y, z, r, a, c, pal, k) {
  balloon(b, x, y, z, r, [a, c]);
  cup(b, x, y - r * 1.35, z, r * 0.72, pal.facades[k % 4], { lid: false, seg: 12 });
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1]]) {
    b.hose('chrome', [[x + dx * r * 0.22, y - r * 0.75, z + dz * r * 0.22], [x + dx * r * 0.36, y + r * 0.3, z + dz * r * 0.36]], r * 0.018, 5, WHITE);
  }
}

export const heights = {
  build(b, pal, rng, { L, features, props }) {
    const F = pal.facades, half = props.deckHalf;
    for (const [lane, x] of LANE_X.entries()) {
      for (const [from, to] of spansOf(features, 'hole', L, lane)) {
        ribbon(b, x, from, to, { cell: 2.4, half: 1.24, under: true, seam: pal.lane, paint: (k) => ((k + lane) % 2 ? pal.kerb : pal.deck) });
        if (from > 0.01) gapLip(b, pal, x, from, -1, 2.4);
        if (to < L - 0.01) gapLip(b, pal, x, to, 1, 2.4);
      }
    }
    for (const s of [-1, 1]) {
      pipeline(b, s * (half + 0.42), 0, 0, L, 0.32, pal.edge, { every: 6 });
      for (let z = 4; z < L; z += 8) {
        balloon(b, s * (half + 1.0), -4.4, -z, 1.45, [F[(z / 4 + 1) % 4], shade(F[(z / 4 + 1) % 4], 1).lerp(WHITE, 0.5)]);
      }
    }
    const k = rng.int(0, 3);
    for (const [i, z] of [14, 38].entries()) {
      // Two clear arches, one inside the other, orbs riding the outer one.
      const pts = Array.from({ length: 33 }, (_, j) => {
        const a = (j / 32) * Math.PI;
        return [Math.cos(a) * 7.4, -0.6 + Math.sin(a) * 7.8, -z];
      });
      tube(b, pts, 0.4, 10, pal.archTints[i % 2], { joints: 7, core: 'emissive' });
      for (const j of [5, 11, 21, 27]) ball(b, pts[j][0] * 1.13, pts[j][1] * 1.12, -z, 0.62, [WHITE, F[(k + i) % 4]], { key: 'chrome' });
    }
    for (const s of [-1, 1]) {
      const zs = s < 0 ? [2, 20, 32] : [8, 26, 44];
      airship(b, s * rng.range(12, 14), rng.range(3, 5), -zs[0], 3.1, F[k], F[4], pal, k + 1);
      siphon(b, s * rng.range(10.5, 12), -7, -zs[1], 14, F[(k + 1) % 4], F[5], -s);
      balloon(b, s * rng.range(8.5, 9.5), rng.range(2, 5), -zs[2], 1.5, [F[(k + 2) % 4]], { tail: 3.4 });
      balloon(b, s * rng.range(9.5, 10.5), rng.range(0, 2), -zs[2] - 1.5, 1.2, [F[(k + 3) % 4]], { tail: 3 });
      for (const [d, y, z, r] of [[9, -5, 14, 2.6], [15, -7, 36, 3.6], [30, -12, 8, 8], [44, -14, 30, 11]]) cloud(b, s * d, y, -z, r);
      airship(b, s * rng.range(34, 40), rng.range(6, 12), -rng.range(20, 34), 9, F[(k + 2) % 4], F[4], pal, k + 3);
      siphon(b, s * rng.range(52, 60), -24, -rng.range(4, 14), 52, F[(k + 3) % 4], F[5], -s, { seg: 14, far: true });
    }
  },
  barriers: {
    /** Balloons pinned down in a row. Jump them. */
    balloons(b, pal, x, z, s) {
      const F = pal.facades, r = s.h * 0.4;
      for (const [i, dx] of [-0.78, 0, 0.78].entries()) {
        b.puff('chrome', x + dx, s.h * 0.55, z, r * 2.05, s.h * 0.86, r * 2.05, [F[1], F[0], F[3]][i], { square: 0.95, nu: 18, nv: 10 });
        b.lathe('chrome', x + dx, 0.05, z, [[0.13, 0], [0.05, 0.1]], 8, F[4]);
      }
      b.hose('gloss', [[x - s.w * 0.5, 0.08, z], [x, 0.08, z], [x + s.w * 0.5, 0.08, z]], 0.08, 7, F[5]);
    },
  },
  gates: {
    /** A cable car passing low over the lane. */
    cablecar(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 1.12, front = z + 0.42;
      b.puff('gloss', x, y, z, 2.0, 1.16, 0.86, F[1], { square: 0.34, nu: 20, nv: 10 });
      b.puff('chrome', x, y - 0.4, z, 2.08, 0.2, 0.92, WHITE, { square: 0.3, nu: 18, nv: 5 });
      b.puff('gloss', x, y + 0.56, z, 1.7, 0.2, 0.74, F[4], { square: 0.4, nu: 16, nv: 5 });
      for (const dx of [-0.6, 0, 0.6]) {
        b.puff('gloss', x + dx, y + 0.13, front - 0.04, 0.54, 0.56, 0.14, shade(F[0], 0.12), { square: 0.26, nu: 12, nv: 6 });
        b.box('emissive', x + dx, y - 0.02, front + 0.035, 0.4, 0.3, 0.02, F[2]);
      }
      // The arm, its two pulleys and the cable they ride.
      const top = s.base + s.h;
      b.hose('chrome', [[x, y + 0.6, z], [x, y + 0.8, z], [x + 0.16, top - 0.16, z]], 0.075, 8, WHITE);
      b.hose('gloss', [[x - 1.5, top - 0.02, z], [x, top - 0.06, z], [x + 1.5, top - 0.02, z]], 0.05, 6, shade(F[0], 0.3));
      for (const dx of [-0.14, 0.44]) b.lathe('chrome', x + dx, top - 0.2, z - 0.09, [[0, 0], [0.15, 0], [0.11, 0.09], [0.15, 0.18], [0, 0.18]], 12, F[5], { axis: 'x' });
    },
  },
  blocks: {
    /** A siphon standing in the lane. */
    siphon(b, pal, x, z, s) {
      const F = pal.facades;
      siphon(b, x, 0, z, s.h * 1.18, F[0], F[5], -1, { seg: 24 });
      b.hose('gloss', circle(x, 0.2, z, 0.96, { n: 26 }), 0.2, 9, F[1]);
      b.lathe('chrome', x, 0, z, [[0.92, 0.5], [0.93, 1.25]], 24, F[4]);
    },
  },
};
