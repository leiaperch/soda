import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, PROFILES, vessel, ribbon, tube, disc, crownCap } from './vessels.js';

/** THE SUGAR FLATS. Orange syrup under mirrored sand; its container is the capacitor jar. */

/** Sand with a film of colour on both sides, rising away from the road. Height repeats every chunk. */
function sugar(b, pal, L) {
  const xs = [5.5, 6.2, 8, 11, 15, 20, 27, 36, 48, 66, 90, 130];
  const W = (Math.PI * 2) / L;
  const h = (x, z) => {
    const away = Math.min(1, Math.max(0, (Math.abs(x) - 6) / 22));
    return -0.5 + 0.18 * Math.min(1, (Math.abs(x) - 5.5)) + away * (2.2 + 1.7 * Math.sin(z * W + x * 0.16) + 1.2 * Math.sin(z * W * 2 - x * 0.09))
      + 0.12 * Math.sin(z * W * 6 + x * 0.8) * Math.min(1, away * 6);
  };
  for (const s of [-1, 1]) {
    const rows = [];
    for (let j = 0; j <= 20; j++) {
      const z = -(j / 20) * L;
      rows.push(xs.map((ax) => {
        const x = s * ax, e = 0.2;
        const n = [-(h(x + e, z) - h(x - e, z)) / (2 * e), 1, -(h(x, z + e) - h(x, z - e)) / (2 * e)];
        return [[x, h(x, z), z], n, shade(pal.road, 1).lerp(WHITE, 0.12 + 0.3 * Math.min(1, Math.max(0, h(x, z) / 4)))];
      }));
    }
    b.sheet('pearl', rows);
  }
  return h;
}

/** A spire of the same sand, polished. */
function heap(b, x, y, z, r, h, color) {
  b.lathe('chrome', x, y, z, [[r, 0], [r * 0.8, h * 0.1], [r * 0.52, h * 0.36], [r * 0.26, h * 0.7], [r * 0.1, h * 0.93], [0, h]], 20, color,
    { flute: (v, a) => 1 + 0.04 * Math.sin(a * 5 + v) });
}

/** Clear cubes with a lit core, tumbled. */
function cubes(b, x, y, z, s, colors) {
  for (const [i, [dx, dy, dz, ry]] of [[-0.6, 0.5, 0, 0.2], [0.55, 0.5, 0.2, -0.3], [0, 1.45, 0.05, 0.5]].entries()) {
    b.at(x + dx * s, y + dy * s, z + dz * s, ry);
    b.puff('gel', 0, 0, 0, s, s, s, colors[i % colors.length], { square: 0.2, nu: 16, nv: 8 });
    b.puff('chrome', 0, 0, 0, s * 0.5, s * 0.5, s * 0.5, WHITE, { square: 1, nu: 12, nv: 7 });
    b.pop();
  }
}

/** A capacitor jar: syrup, a coil standing in it, an anodised lid. */
function capacitor(b, x, y, z, H, pal, k, { seg = 20, far = false } = {}) {
  const F = pal.facades;
  vessel(b, x, y, z, H, PROFILES.jar, F[k % 4], { fill: 0.42, seg, far });
  if (!far) {
    const coil = Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * Math.PI * 8;
      return [x + Math.cos(a) * H * 0.15, y + H * (0.44 + 0.4 * (i / 40)), z + Math.sin(a) * H * 0.15];
    });
    b.hose('emissive', coil, H * 0.012, 5, F[5]);
  }
  for (const at of [0, 0.86]) {
    b.lathe('chrome', x, y + H * at, z, [[H * 0.3, 0], [H * 0.38, H * 0.005], [H * 0.38, H * 0.06], [H * 0.3, H * 0.08], [0, H * 0.08]], seg, at ? F[(k + 1) % 4] : WHITE);
  }
  for (const s of [-1, 1]) b.lathe('chrome', x + s * H * 0.14, y + H * 0.94, z, [[H * 0.035, 0], [H * 0.035, H * 0.1], [0, H * 0.1]], 8, WHITE);
}

/** A street lamp that leans over the road. */
function mast(b, x, y, z, h, r, side, color) {
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push([x, y + h * 0.78 * (i / 8), z]);
  for (let i = 1; i <= 6; i++) {
    const t = (i / 6) * Math.PI * 0.6;
    pts.push([x - side * h * 0.2 * (1 - Math.cos(t)), y + h * 0.78 + Math.sin(t) * h * 0.18, z]);
  }
  b.hose('chrome', pts, (t) => r * (1.2 - 0.6 * t), 9, WHITE);
  b.puff('emissive', ...pts[14], r * 5, r * 2.6, r * 2.6, color, { square: 1, nu: 10, nv: 6 });
}

/** A mirrored disc hanging in the air, an orbit round it. */
function dish(b, x, y, z, h, R, rim) {
  disc(b, x, y + h, z, R, rim, { seg: 40 });
  const pts = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [x + Math.cos(a) * R * 1.35, y + h + Math.sin(a + 0.4) * R * 0.4, z + Math.sin(a) * R * 1.1];
  });
  b.hose('chrome', pts, R * 0.03, 5, WHITE);
}

export const dunes = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    const ground = sugar(b, pal, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 3, dip: 0.07, half: 1.26, seam: pal.lane, paint: () => (i === 1 ? pal.kerb : pal.deck) });
    }
    for (const s of [-1, 1]) {
      const x = s * (ROAD_HALF - 0.9), run = [];
      for (let z = 0; z <= L; z += 2) run.push([x, -0.12, -z]);
      b.hose('soda', run, 0.4, 9, pal.edge);
      for (let z = 6; z < L; z += 12) mast(b, s * (ROAD_HALF + 0.5), -0.6, -z, 4.4, 0.12, s, z % 24 === 6 ? F[1] : F[2]);
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const put = (d, z, fn) => { const x = s * (ROAD_HALF + d); fn(x, ground(x, -z) - 0.25, -z); };
      const zs = s < 0 ? [2, 15, 27, 39] : [8, 20, 33, 45];
      put(6.5, zs[0], (x, y, z) => capacitor(b, x, y, z, rng.range(6, 7.4), pal, k));
      put(4.6, zs[1], (x, y, z) => cubes(b, x, y, z, 1.5, [F[k % 4], F[(k + 1) % 4], F[(k + 2) % 4]]));
      put(6.8, zs[2], (x, y, z) => {
        dish(b, x, y, z, 7.2, 2.3, F[(k + 1) % 4]);
        dish(b, x - s * 2.6, y, z - 1.4, 4.4, 1.3, F[(k + 3) % 4]);
      });
      put(7.5, zs[3], (x, y, z) => heap(b, x, y, z, 4.2, 4.6, shade(F[4], 1).lerp(F[1], 0.18)));

      dish(b, s * rng.range(30, 36), 0, -rng.range(4, 14), 22, 8, F[(k + 2) % 4]);
      capacitor(b, s * rng.range(25, 28), 1, -rng.range(26, 34), rng.range(14, 18), pal, k + 1, { seg: 14, far: true });
      heap(b, s * rng.range(56, 66), 1, -rng.range(30, 40), 22, rng.range(20, 27), shade(F[4], 1).lerp(F[(k + 1) % 4], 0.3));
    }
  },

  barriers: {
    /** Three lit cubes in a row. Jump them. */
    cubes(b, pal, x, z, s) {
      const F = pal.facades;
      for (const [i, dx] of [-0.76, 0, 0.76].entries()) {
        const h = i === 1 ? s.h * 0.96 : s.h * 0.84;
        b.at(x + dx, h / 2, z, (i - 1) * 0.16);
        b.puff('gel', 0, 0, 0, 0.76, h, 0.74, i === 1 ? F[1] : F[2], { square: 0.2, nu: 16, nv: 8 });
        b.puff('chrome', 0, 0, 0, 0.44, h * 0.56, 0.44, i === 1 ? F[1] : F[2], { square: 1, nu: 14, nv: 8 });
        b.pop();
      }
    },
  },
  gates: {
    /** A lit tube laid across the lane, slung from a bow. */
    rock(b, pal, x, z, s) {
      const F = pal.facades, r = 0.42, y = s.base + r * 1.15 + 0.03;
      const pts = Array.from({ length: 21 }, (_, i) => [x - s.w * 0.54 + (s.w * 1.08 * i) / 20, y, z]);
      tube(b, pts, r, 16, F[1], { joints: 4, core: 'emissive' });
      for (const side of [-1, 1]) {
        b.hose('chrome', [[x + side * 0.9, y + r, z], [x + side * 0.9, y + 1.3, z], [x + side * 0.55, y + 1.85, z], [x, y + 2.0, z]], 0.1, 8, WHITE);
      }
      crownCap(b, x, y + 1.95, z, 0.4, F[5], 42);
    },
  },
  blocks: {
    /** The jar, in her lane. */
    jar(b, pal, x, z, s) {
      capacitor(b, x, 0, z, s.w / 0.76, pal, 1);
    },
  },
};
