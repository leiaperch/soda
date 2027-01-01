import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, can, ball, tube, shaker } from './vessels.js';
import { speaker } from './gadgets.js';

/** THE CLUB. Energy drink; its container is the slim can, its light is the mirror ball. */

const INK = WHITE.clone().set('#0c0826');

/** A mirror ball: flat facets, each at its own angle to the light. */
function mirrorball(b, x, y, z, r, tints, { nu = 16, nv = 10, hung = 0 } = {}) {
  for (let j = 0; j < nv; j++) {
    const v0 = -Math.PI / 2 + (j / nv) * Math.PI, v1 = -Math.PI / 2 + ((j + 1) / nv) * Math.PI;
    for (let i = 0; i < nu; i++) {
      const a0 = (i / nu) * Math.PI * 2, a1 = ((i + 1) / nu) * Math.PI * 2, am = (a0 + a1) / 2, vm = (v0 + v1) / 2;
      const n = [Math.cos(am) * Math.cos(vm), Math.sin(vm), Math.sin(am) * Math.cos(vm)];
      const at = (a, v) => [[x + Math.cos(a) * Math.cos(v) * r, y + Math.sin(v) * r, z + Math.sin(a) * Math.cos(v) * r], n, (i * 7 + j * 5) % 11 ? WHITE : tints[(i + j) % tints.length]];
      b.sheet((i * 5 + j * 3) % 13 ? 'chrome' : 'emissive', [[at(a0, v0), at(a1, v0)], [at(a0, v1), at(a1, v1)]]);
    }
  }
  if (hung) b.hose('gloss', [[x, y + r, z], [x, y + r + hung, z]], r * 0.05, 5, INK);
}

/** A wall of loudspeakers facing the road. */
function stack(b, x, y, z, w, h, side, lights, n) {
  b.at(x, y, z, -side * 0.7);
  b.puff('gloss', 0, h / 2, 0, w, h, w * 0.7, INK, { square: 0.14, nu: 14, nv: 7 });
  for (let i = 0; i < n; i++) speaker(b, 0, (h / n) * (i + 0.5), w * 0.36, Math.min(w, h / n) * 0.42, lights[i % lights.length], 16);
  b.pop();
}

export const club = {
  build(b, pal, rng, { L }) {
    const F = pal.facades, k = rng.int(0, 3);
    lake(b, pal.road, L);
    // A lit dance floor: one tile in three is on.
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 2.4, dip: 0.03, half: 1.26, seam: INK, paint: (c) => {
        const on = (c * 7 + i * 5 + k) % 3;
        return on ? (on === 1 ? pal.deck : pal.kerb) : F[(c + i) % 4];
      } });
    }
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      pipeline(b, at(-0.6), 0, 0, L, 0.42, pal.edge);
      const zs = s < 0 ? [4, 21, 38] : [12, 30, 46];
      stack(b, at(5.6), LAKE_Y, -zs[0], 4.2, 8.6, s, [F[k], F[5]], 3);
      can(b, at(6.2), LAKE_Y - 0.3, -zs[1], 8.6, F[(k + 1) % 4], { r: 1.7, stripe: F[5], seg: 22 });
      shaker(b, at(5.6), LAKE_Y, -zs[2], 7, F[(k + 2) % 4], F[4]);
      for (const [i, z] of [8, 16, 26, 34, 43].entries()) {
        // Glow sticks, planted at every angle.
        const c = F[(i + k) % 4], x = at(2.6 + (i % 2) * 0.9);
        b.hose('emissive', [[x, LAKE_Y, -z], [x + s * (0.4 + (i % 3) * 0.5), 2.6, -z - 0.5]], 0.13, 7, c);
      }
      // Searchlights from the floor.
      const lx = s * rng.range(13, 16), lz = -rng.range(18, 30);
      b.hose('beam', [[lx, LAKE_Y, lz], [lx - s * 5, 16, lz - 4], [lx - s * 11, 34, lz - 9]], (t) => 0.25 + t * 2.2, 10, shade(F[(k + 3) % 4], 0.5));
      stack(b, s * rng.range(27, 31), LAKE_Y - 1, -rng.range(6, 14), 11, 24, s, [F[(k + 2) % 4], F[5], F[k]], 3);
      can(b, s * rng.range(26, 30), LAKE_Y - 1, -rng.range(32, 40), 24, F[(k + 3) % 4], { r: 4.6, stripe: F[4], seg: 18 });
      mirrorball(b, s * rng.range(48, 56), 22, -rng.range(14, 34), 12, F, { nu: 18, nv: 12 });
    }
    for (const [i, z] of [14, 38].entries()) {
      const tint = pal.archTints[(i + k) % pal.archTints.length];
      // A square truss, lit from inside, and its mirror ball.
      tube(b, [[-7.6, LAKE_Y, -z], [-7.6, 9, -z], [-7.2, 9.8, -z], [0, 10, -z], [7.2, 9.8, -z], [7.6, 9, -z], [7.6, LAKE_Y, -z]], 0.4, 9, tint, { joints: 7, core: 'emissive' });
      mirrorball(b, 0, 8, -z, 1.1, F, { nu: 14, nv: 8, hung: 1 });
      for (const s of [-1, 1]) ball(b, s * 4.6, 9.3, -z, 0.45, [F[(i + 2) % 4]], { key: 'emissive', n: 6, seg: 10 });
    }
  },
  barriers: {
    /** A bundle of glow sticks, crossed. */
    glowsticks(b, pal, x, z) {
      const F = pal.facades;
      for (const [i, [y0, y1]] of [[0.16, 0.84], [0.84, 0.16], [0.5, 0.5]].entries()) {
        const dz = (i - 1) * 0.2;
        b.hose('emissive', [[x - 0.96, y0, z + dz], [x + 0.96, y1, z + dz]], 0.12, 9, F[[0, 2, 5][i]]);
        for (const [s, y] of [[-1, y0], [1, y1]]) b.puff('gloss', x + s * 1.0, y, z + dz, 0.26, 0.3, 0.3, INK, { square: 0.6, nu: 10, nv: 6 });
      }
    },
  },
  blocks: {
    /** A mirror ball come down, on its foot. */
    discoball(b, pal, x, z) {
      b.lathe('gloss', x, 0, z, [[0, 0], [0.9, 0], [0.95, 0.1], [0.4, 0.3], [0.28, 0.9], [0.5, 1.1], [0, 1.1]], 18, pal.facades[0]);
      mirrorball(b, x, 2.1, z, 1.1, pal.facades, { nu: 20, nv: 12 });
    },
  },
};
