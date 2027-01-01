import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, cup, ball, tube, disc, lamp } from './vessels.js';
import { straps } from './objects.js';

/** THE MALL. Milk tea; its container is the sealed cup, pearls at the bottom. */

const PEARL = WHITE.clone().set('#3a1626');

/** A cup of bubble tea, its pearls settled and its wide straw in. */
function boba(b, x, y, z, h, drink, pipe, { seg = 18, pearls = 11 } = {}) {
  cup(b, x, y, z, h, drink, { seg });
  for (let i = 0; i < pearls; i++) {
    const a = i * 2.4, r = h * 0.2 * Math.sqrt((i + 0.5) / pearls) * 1.15, s = h * 0.085;
    b.puff('gloss', x + Math.cos(a) * r, y + h * (0.07 + (i % 3) * 0.05), z + Math.sin(a) * r, s, s, s, PEARL, { square: 1, nu: 8, nv: 5 });
  }
  b.hose('pearl', [[x - h * 0.05, y + h * 0.2, z], [x + h * 0.05, y + h * 0.9, z], [x + h * 0.13, y + h * 1.5, z]], h * 0.05, 9, pipe);
}

/** A paper bag with rope handles. */
function bag(b, x, y, z, w, h, color, trim) {
  b.puff('gloss', x, y + h * 0.42, z, w, h * 0.84, w * 0.5, color, { square: 0.14, nu: 16, nv: 7 });
  b.box('gloss', x, y + h * 0.3, z + w * 0.25, w * 0.5, h * 0.24, 0.05, trim);
  b.hose('gloss', Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI;
    return [x + Math.cos(a) * w * 0.26, y + h * 0.82 + Math.sin(a) * h * 0.22, z];
  }), w * 0.03, 6, trim);
}

/** An escalator climbing away from the road. */
function escalator(b, x, z, side, pal, tone) {
  const steps = 9, run = 0.95, rise = 0.78;
  for (let i = 0; i < steps; i++) {
    b.box(i % 2 ? 'chrome' : 'gloss', x + side * i * run, LAKE_Y + i * rise, z, run, 0.7, 2.6, i % 2 ? WHITE : tone);
  }
  for (const dz of [-1.5, 1.5]) {
    const rail = [[x - side * 0.8, LAKE_Y + 0.9, z + dz], [x, LAKE_Y + 1.7, z + dz], [x + side * steps * run, LAKE_Y + steps * rise + 1.7, z + dz]];
    b.hose('gloss', rail, 0.2, 8, pal.accentGlow);
  }
}

export const mall = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 2.4, dip: 0.02, half: 1.27, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      pipeline(b, s * (ROAD_HALF - 0.7), 0.05, 0, L, 0.4, pal.edge);
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [5, 22, 39] : [13, 30, 46];
      boba(b, at(6.4), LAKE_Y - 0.4, -zs[0], 8.4, F[k], F[(k + 2) % 4], { seg: 22 });
      escalator(b, at(3.4), -zs[1], s, pal, F[(k + 1) % 4]);
      bag(b, at(5.6), LAKE_Y, -zs[2], 4.2, 5.4, F[(k + 3) % 4], F[5]);
      bag(b, at(9.4), LAKE_Y, -zs[2] + 3, 3, 4, F[(k + 1) % 4], F[4]);
      for (const z of [9, 26, 43]) lamp(b, at(2.2), LAKE_Y, -z, 5.6, 0.8, F[(z + k) % 4]);
      disc(b, s * rng.range(28, 33), 9, -rng.range(10, 18), 8, F[(k + 2) % 4], { seg: 32 });
      boba(b, s * rng.range(27, 31), LAKE_Y - 1, -rng.range(30, 38), 21, F[(k + 1) % 4], F[5], { seg: 14, pearls: 8 });
      boba(b, s * rng.range(50, 58), LAKE_Y - 2, -rng.range(14, 40), 40, F[(k + 3) % 4], F[4], { seg: 12, pearls: 7 });
    }
    // The glass roof: flat ribs, a globe hung from each.
    for (const [i, z] of [12, 36].entries()) {
      const pts = [[-9, LAKE_Y, -z], [-8.6, 7, -z], [-5.5, 10.4, -z], [0, 11.6, -z], [5.5, 10.4, -z], [8.6, 7, -z], [9, LAKE_Y, -z]];
      tube(b, pts, 0.42, 10, pal.archTints[(i + k) % pal.archTints.length], { joints: 5, core: 'emissive' });
      b.hose('chrome', [[0, 11.4, -z], [0, 9.6, -z]], 0.05, 5, WHITE);
      ball(b, 0, 9, -z, 0.8, [F[5], F[4]], { key: 'chrome' });
    }
  },
  barriers: {
    /** A tube of lip gloss on its side, wand half out. */
    lipgloss(b, pal, x, z) {
      const F = pal.facades, y = 0.48;
      b.lathe('gloss', x - 1.1, y, z, [[0, 0], [0.36, 0], [0.44, 0.07], [0.44, 1.2], [0.36, 1.26], [0, 1.26]], 22, F[0], { axis: 'x' });
      b.lathe('chrome', x + 0.12, y, z, [[0.3, 0], [0.3, 0.12]], 18, WHITE, { axis: 'x' });
      b.lathe('gloss', x + 0.24, y, z, [[0.3, 0], [0.38, 0.05], [0.38, 0.78], [0.3, 0.86], [0, 0.88]], 20, F[5], { axis: 'x' });
      b.box('emissive', x - 0.5, y + 0.06, z + 0.43, 0.7, 0.1, 0.04, WHITE);
      for (const dx of [-0.8, 0.7]) b.puff('gloss', x + dx, 0.1, z, 0.3, 0.2, 0.7, shade(F[1], 0.8), { square: 0.4, nu: 10, nv: 5 });
    },
  },
  gates: {
    /** Two shopping bags on a rail. */
    bagrack(b, pal, x, z, s) {
      const F = pal.facades, top = s.base + s.h;
      b.hose('chrome', [[x - 1.2, top - 0.12, z], [x, top - 0.12, z], [x + 1.2, top - 0.12, z]], 0.09, 8, WHITE);
      for (const [side, c, t] of [[-1, F[0], F[5]], [1, F[2], F[4]]]) bag(b, x + side * 0.58, s.base + 0.02, z, 1.08, 1.55, c, t);
      straps(b, x, top - 0.5, z, 1.1, top - 0.12);
    },
  },
  blocks: {
    /** A cup of bubble tea in the lane. */
    bubbletea(b, pal, x, z) { boba(b, x, 0, z, 2.95, pal.facades[1], pal.facades[0], { seg: 24, pearls: 14 }); },
  },
};
