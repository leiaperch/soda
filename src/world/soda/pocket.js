import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, heart, ball, circle, hoop, foamRaft } from './vessels.js';
import { sprite } from './objects.js';

/** THE POCKET. Lemonade in a toy; its container is the egg on a key ring. */

const INK = WHITE.clone().set('#1a1440'), LCD = WHITE.clone().set('#c4f0a0');
const PETS = [
  ['..####..', '.######.', '##.##.##', '########', '##....##', '.######.', '..#..#..'],
  ['#......#', '##....##', '.######.', '.#.##.#.', '.######.', '..####..', '.##..##.'],
  ['...##...', '..####..', '.######.', '##.##.##', '########', '#.#..#.#', '........'],
];
const PIXEL_HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

/** A virtual pet facing +z: a clear egg, a grey screen, three buttons. */
function egg(b, h, shell, rim, F, pet, { nu = 20, chain = true } = {}) {
  const w = h * 0.84, d = h * 0.34;
  b.puff('gloss', 0, h * 0.46, 0, w, h * 0.92, d, shell, { square: 0.94, nu, nv: 10 });
  b.puff('gloss', 0, h * 0.5, d * 0.34, w * 0.72, h * 0.56, d * 0.42, rim, { square: 0.5, nu, nv: 7 });
  b.box('gloss', 0, h * 0.33, d * 0.52, w * 0.5, h * 0.36, d * 0.1, LCD);
  sprite(b, 'gloss', 0, h * 0.37, d * 0.59, PETS[pet % PETS.length], h * 0.04, d * 0.03, INK);
  for (let i = -1; i <= 1; i++) {
    b.puff('gloss', i * w * 0.2, h * (0.16 - (i ? 0 : 0.03)), d * 0.42, h * 0.1, h * 0.1, d * 0.3, F[5], { square: 1, nu: 10, nv: 6 });
  }
  if (!chain) return;
  for (let i = 0; i < 4; i++) {
    b.hose('chrome', circle((i % 2) * h * 0.02, h * (0.96 + i * 0.085), 0, h * 0.055, { up: true, n: 12 }), h * 0.014, 5, WHITE);
  }
}

export const pocket = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    // The road is a strip of the toy's own screen: square pixels, some on.
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 1.6, dip: 0.03, half: 1.26, seam: pal.lane, paint: (k) => ((k * 5 + i * 3) % 7 === 0 ? pal.edge : (k + i) % 2 ? pal.kerb : pal.deck) });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      pipeline(b, at(-0.65), 0, 0, L, 0.42, pal.accentGlow);
      const zs = s < 0 ? [5, 22, 39] : [13, 31, 46];
      b.at(at(6.6), LAKE_Y - 0.2, -zs[0], -s * 0.55);
      egg(b, 8.6, F[k], F[4], F, k, { nu: 24 });
      b.pop();
      b.at(at(5.6), LAKE_Y, -zs[1], -s * 0.5);
      sprite(b, 'emissive', 0, 1.6, 0, PIXEL_HEART, 0.62, 0.6, F[0]);
      b.pop();
      // A charm bracelet: star beads and hearts on a chain.
      heart(b, 'chrome', at(6), LAKE_Y + 0.4, -zs[2], 4, 1.8, F[(k + 1) % 4], { nu: 24, nv: 7 });
      hoop(b, at(6), LAKE_Y + 5.4, -zs[2], 1.1, 0.2, F[5], { up: true, n: 20 });
      for (const [i, z] of [3, 9, 17, 26, 35, 43].entries()) {
        const c = F[(i + k) % 4];
        if (i % 2) ball(b, at(2.8), LAKE_Y + 0.5, -z, 0.75, [c, F[4]]);
        else { b.at(at(3), LAKE_Y + 0.1, -z, i); b.puff('gloss', 0, 0.6, 0, 1.3, 1.3, 1.3, c, { square: 0.2, nu: 12, nv: 7 }); b.pop(); }
      }
      foamRaft(b, rng, at(4.4), -rng.range(8, 40), 1.1);
      b.at(s * rng.range(28, 32), LAKE_Y - 1, -rng.range(8, 16), -s * 0.4);
      egg(b, 24, F[(k + 2) % 4], F[5], F, k + 1, { chain: false });
      b.pop();
      b.at(s * rng.range(26, 29), 8, -rng.range(32, 40), -s * 0.3);
      sprite(b, 'emissive', 0, 0, 0, PETS[(k + 2) % 3], 1.5, 1.2, F[(k + 1) % 4]);
      b.pop();
      b.at(s * rng.range(52, 60), LAKE_Y - 2, -rng.range(16, 36), -s * 0.4);
      egg(b, 44, F[(k + 3) % 4], F[4], F, k + 2, { chain: false });
      b.pop();
    }
    // Key rings over the road, big enough to run through.
    for (const [i, z] of [14, 38].entries()) {
      hoop(b, 0, 3.4, -z, 7.6, 0.42, pal.archTints[(i + k) % pal.archTints.length], { up: true, joints: 10, seg: 9, n: 36 });
      b.at(0, 11.2, -z, 0);
      egg(b, 3, F[(k + i) % 4], F[4], F, i + k, { nu: 16, chain: false });
      b.pop();
    }
  },
  barriers: {
    /** A bone for the pet. */
    bone(b, pal, x, z) {
      const c = pal.facades[4];
      b.hose('gloss', [[x - 0.7, 0.5, z], [x, 0.5, z], [x + 0.7, 0.5, z]], 0.24, 12, c);
      for (const s of [-1, 1]) for (const dy of [-0.22, 0.24]) b.puff('gloss', x + s * 0.82, 0.5 + dy, z, 0.56, 0.54, 0.54, c, { square: 1, nu: 14, nv: 8 });
      b.box('emissive', x, 0.52, z + 0.25, 0.8, 0.07, 0.03, pal.facades[0]);
    },
  },
  gates: {
    /** The pet's own warning: a pixel heart with one half gone, hung low. */
    lowheart(b, pal, x, z, s) {
      const cell = 0.3;
      sprite(b, 'gloss', x, s.base + 0.02, z, PIXEL_HEART, cell, 0.36, INK);
      sprite(b, 'emissive', x, s.base + 0.02, z + 0.12, PIXEL_HEART.map((r) => r.slice(0, 4).padEnd(7, '.')), cell, 0.36, pal.facades[0]);
      for (const side of [-1, 1]) b.hose('gloss', [[x + side * 0.6, s.base + 1.7, z], [x + side * 0.6, s.base + s.h, z]], 0.05, 6, INK);
    },
  },
  blocks: {
    /** The egg itself, planted in the lane. */
    virtualpet(b, pal, x, z) {
      b.at(x, 0, z, 0);
      egg(b, 2.75, pal.facades[2], pal.facades[4], pal.facades, 0, { nu: 26 });
      b.pop();
    },
  },
};
