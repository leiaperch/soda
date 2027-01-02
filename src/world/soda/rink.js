import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, FOAM, LAKE_Y, lake, pipeline, ribbon, cup, ball, tube, iceCube, foamRaft } from './vessels.js';

/** THE RINK. Blue raspberry slush; its container is the snow globe. */

const ICE = WHITE.clone().set('#c8f4ff');
const PINE = WHITE.clone().set('#1fd6a0');

/** A fir: three cones, a light on top. */
function fir(b, x, y, z, h, color, star, seg = 12) {
  for (let i = 0; i < 3; i++) {
    const r = h * (0.34 - i * 0.08), y0 = y + h * (0.08 + i * 0.26);
    b.lathe('gloss', x, y0, z, [[r * 0.3, 0], [r, h * 0.02], [r * 0.5, h * 0.2], [0, h * 0.4]], seg, i % 2 ? shade(color, 1.2) : color);
  }
  b.puff('emissive', x, y + h * 1.02, z, h * 0.1, h * 0.1, h * 0.1, star, { square: 1, nu: 8, nv: 5 });
}

/** A snow globe: clear dome on a coloured foot, a fir and its snow inside. */
function globe(b, x, y, z, h, foot, pal, seg = 20) {
  const r = h * 0.38, cy = y + h * 0.6;
  b.lathe('gloss', x, y, z, [[0, 0], [r * 1.05, 0], [r * 1.1, h * 0.04], [r * 0.92, h * 0.2], [r * 0.8, h * 0.26], [0, h * 0.26]], seg, foot);
  b.lathe('chrome', x, y, z, [[r * 0.86, h * 0.22], [r * 0.88, h * 0.25], [r * 0.8, h * 0.28]], seg, WHITE);
  b.puff('gloss', x, y + h * 0.3, z, r * 1.5, h * 0.12, r * 1.5, FOAM, { square: 1, nu: 12, nv: 5 });
  fir(b, x, y + h * 0.3, z, h * 0.42, PINE, pal.accent, 10);
  b.lathe('gel', x, cy, z, Array.from({ length: 10 }, (_, i) => {
    const v = -1.05 + (i / 9) * (Math.PI / 2 + 1.05);
    return [Math.max(0, Math.cos(v) * r), Math.sin(v) * r];
  }), seg, ICE);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, k = 0.35 + (i % 3) * 0.2, s = h * 0.03;
    b.puff('gloss', x + Math.cos(a) * r * k, cy + Math.sin(i * 1.7) * r * 0.55, z + Math.sin(a) * r * k, s, s, s, WHITE, { square: 1, nu: 6, nv: 4 });
  }
}

export const rink = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    // One sheet of ice, no plates: nothing under her wheels to push against.
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 12, dip: 0.005, half: 1.3, seam: ICE, paint: () => (i === 1 ? pal.kerb : pal.deck) });
    }
    for (const x of [-1.3, 1.3]) b.box('gloss', x, 0.014, -L / 2, 0.1, 0.02, L, pal.lane);
    for (const [z, c] of [[8, pal.accentGlow], [32, pal.edge]]) b.box('gloss', 0, 0.016, -z, 7.7, 0.02, 0.5, c);
    for (let i = 0; i < 9; i++) {
      const z = 3 + i * 5, x = Math.sin(i * 2.1 + rng.range(0, 1)) * 2.6;
      b.hose('gloss', [[x - 1, 0.03, -z], [x, 0.03, -z - 1.6], [x + 1.2, 0.03, -z - 2.2]], 0.025, 4, WHITE);
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      // The boards: cushions, then a rail of slush.
      for (let z = 0; z < L; z += 6) {
        b.puff('gloss', at(-0.6), 0.2, -(z + 3), 0.8, 1.5, 5.95, z % 12 ? pal.kerb : F[(z / 6 + k) % 4], { square: 0.3, nu: 10, nv: 6 });
      }
      pipeline(b, at(-0.6), 1.02, 0, L, 0.2, pal.edge);
      const zs = s < 0 ? [5, 21, 38] : [13, 29, 46];
      globe(b, at(6.6), LAKE_Y - 0.3, -zs[0], 9, F[k], pal, 24);
      cup(b, at(5.4), LAKE_Y, -zs[1], 6, F[(k + 1) % 4], { pipe: F[5] });
      b.puff('pearl', at(5.4), LAKE_Y + 5.6, -zs[1], 3.4, 2.4, 3.4, shade(F[(k + 1) % 4], 1).lerp(WHITE, 0.35), { square: 1, nu: 12, nv: 7 });
      fir(b, at(7.5), LAKE_Y, -zs[2], 9, PINE, pal.accent);
      fir(b, at(11), LAKE_Y, -zs[2] - 3, 6.5, F[3], pal.accentGlow);
      for (const z of [4, 15, 27, 42]) iceCube(b, rng, at(rng.range(2, 4.4)), -z, rng.range(0.9, 1.8));
      foamRaft(b, rng, at(4), -rng.range(8, 40), 1.4);
      globe(b, s * rng.range(30, 35), LAKE_Y - 1, -rng.range(6, 16), 26, F[(k + 2) % 4], pal, 20);
      fir(b, s * rng.range(24, 28), LAKE_Y - 1, -rng.range(30, 40), 20, PINE, pal.accent);
      for (const [d, h] of [[52, 34], [70, 50]]) {
        b.lathe('pearl', s * d, LAKE_Y - 2, -24 + (d - 60), [[h * 0.62, 0], [h * 0.3, h * 0.52], [h * 0.12, h * 0.86], [0, h]], 9, d > 60 ? F[4] : ICE);
      }
    }
    // A string of lights between two poles.
    for (const [i, z] of [16, 40].entries()) {
      const pts = Array.from({ length: 17 }, (_, j) => {
        const t = j / 16;
        return [-8 + 16 * t, 8.4 - Math.sin(t * Math.PI) * 1.6, -z];
      });
      b.hose('gloss', pts, 0.06, 5, shade(pal.road, 0.4));
      for (const s of [-1, 1]) tube(b, [[s * 8, LAKE_Y, -z], [s * 8, 4, -z], [s * 8, 8.5, -z]], 0.24, 9, pal.archTints[i % pal.archTints.length], { joints: 3 });
      for (let j = 1; j < 16; j += 2) ball(b, pts[j][0], pts[j][1] - 0.35, -z, 0.3, [F[(j + k) % 4]], { key: 'emissive', n: 5, seg: 8 });
    }
  },
  barriers: {
    /** Three ice cubes in a row. */
    icecubes(b, pal, x, z) {
      for (const [i, dx] of [-0.74, 0, 0.74].entries()) {
        b.at(x + dx, 0.46, z, (i - 1) * 0.2);
        b.puff('gloss', 0, 0, 0, 0.72, 0.9, 0.7, i % 2 ? ICE : pal.facades[1], { square: 0.2, nu: 14, nv: 8 });
        b.box('emissive', -0.14, 0.08, 0.36, 0.12, 0.26, 0.02, WHITE);
        b.pop();
      }
    },
  },
  gates: {
    /** A fringe of icicles under a bar of snow. */
    icicles(b, pal, x, z, s) {
      const top = s.base + s.h;
      b.puff('gloss', x, top - 0.5, z, 2.5, 0.9, 0.7, FOAM, { square: 0.6, nu: 18, nv: 7 });
      for (let i = 0; i < 7; i++) {
        const len = 0.8 + (i % 2) * 0.38, r = 0.16;
        b.lathe('gloss', x - 1.02 + i * 0.34, top - 0.85 - len, z, [[0, 0], [r * 0.4, len * 0.3], [r, len]], 9, i % 2 ? pal.facades[1] : ICE);
      }
    },
  },
  blocks: {
    /** A snow globe in the lane. */
    snowglobe(b, pal, x, z) { globe(b, x, 0, z, 2.9, pal.facades[0], pal, 26); },
  },
};
