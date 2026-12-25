import { shade, WHITE, hoop, ball, circle } from './vessels.js';
import { dial, speaker } from './gadgets.js';

/** THE VAULT. Blueberry, from inside the straw. The zone is flown, so nothing here is a floor. */

const R = 7.6, CY = 2.4;

export const vault = {
  build(b, pal, rng, { L }) {
    const F = pal.facades, N = 36, M = 32;
    // The straw's wall: polished helices, drink climbing two of them, clear between. A whole number of turns per chunk.
    const twist = (Math.PI * 2) / L;
    const on = (a, z, r = R) => [Math.cos(a) * r, CY + Math.sin(a) * r, z];
    for (const [k, c, w, key] of [[0, F[4], 0.42, 'chrome'], [1, F[0], 0.95, 'soda'], [2, F[4], 0.42, 'chrome'], [3, pal.accent, 0.95, 'soda']]) {
      const start = (k / 4) * Math.PI * 2;
      b.sheet(key, Array.from({ length: N + 1 }, (_, j) => {
        const z = -(j / N) * L;
        return Array.from({ length: 7 }, (__, i) => {
          const a = start - z * twist + (1 - i / 6) * w;
          return [on(a, z), [-Math.cos(a), -Math.sin(a), 0], c, [-z, -1.2 - (i / 6) * w * R]];
        });
      }));
    }
    b.sheet('gel', Array.from({ length: 13 }, (_, j) => Array.from({ length: M + 1 }, (__, i) => {
      const a = (i / M) * Math.PI * 2;
      return [on(a, -(j / 12) * L, R * 1.02), [-Math.cos(a), -Math.sin(a), 0], shade(pal.edge, 0.8)];
    })));
    // Light rings mark the pace; one in three is a collar.
    for (let i = 0; i < 6; i++) {
      const z = -(i + 0.5) * (L / 6);
      if (i % 3) b.hose('emissive', circle(0, CY, z, R * 0.985, { up: true, n: 36 }), 0.07, 5, i % 2 ? pal.edge : pal.accentGlow);
      else hoop(b, 0, CY, z, R * 1.0, 0.42, pal.archTints[(i / 3) % pal.archTints.length], { up: true, joints: 16, seg: 9, n: 48 });
    }
    // Orbs going the same way as her, against the wall.
    const k = rng.int(0, 3);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + k, z = -(i + 0.5) * (L / 9), r = rng.range(0.4, 0.75);
      const [x, y] = on(a, z, R - 1.1);
      ball(b, x, y, z, r, [F[(i + k) % 4]]);
      b.puff('bubble', x * 0.92, y + 1, z + 2, r, r, r, WHITE, { square: 1, nu: 10, nv: 6 });
    }
    for (const s of [-1, 1]) {
      ball(b, s * rng.range(22, 30), rng.range(-4, 12), -rng.range(4, 20), 6, [F[(k + 1) % 4]]);
      ball(b, s * rng.range(34, 46), rng.range(-6, 16), -rng.range(26, 44), 10, [F[(k + 2) % 4]]);
    }
  },

  // Each closes one cell of the grid, 2.4 by 1.5 m. The middle is left to the cross.
  panels: {
    /** A handheld console: pad on the left, four keys on the right. */
    handheld(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + s.h / 2, front = z + 0.32;
      b.puff('gloss', x, y, z, 2.26, 1.3, 0.62, F[2], { square: 0.42, nu: 22, nv: 10 });
      b.puff('chrome', x, y, z + 0.08, 1.16, 1.12, 0.56, WHITE, { square: 0.2, nu: 14, nv: 6 });
      b.box('gloss', x - 0.82, y - 0.02, front, 0.42, 0.14, 0.12, shade(F[0], 0.14));
      b.box('gloss', x - 0.82, y - 0.16, front, 0.14, 0.42, 0.125, shade(F[0], 0.14));
      for (const [i, [dx, dy]] of [[0, 0.17], [0.17, 0], [0, -0.17], [-0.17, 0]].entries()) {
        b.puff('emissive', x + 0.82 + dx, y + 0.05 + dy, front + 0.02, 0.15, 0.15, 0.12, F[i % 4], { square: 1, nu: 8, nv: 4 });
      }
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.box('gloss', x + k * 0.82, y - 0.5 + i * 0.07, front - 0.04, 0.3, 0.03, 0.08, shade(F[0], 0.14));
    },
    /** A portable television: speaker, two dials, handle. */
    telly(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + s.h / 2, front = z + 0.34;
      b.puff('gel', x, y - 0.04, z, 2.26, 1.24, 0.66, F[1], { square: 0.22, nu: 20, nv: 8 });
      b.puff('gloss', x, y - 0.04, z - 0.04, 2.0, 1.04, 0.56, shade(F[1], 0.4), { square: 0.26, nu: 14, nv: 6 });
      b.puff('chrome', x - 0.12, y - 0.04, z + 0.1, 1.42, 1.06, 0.52, WHITE, { square: 0.24, nu: 14, nv: 6 });
      speaker(b, x + 0.85, y - 0.32, front, 0.2, F[3]);
      for (const dy of [0.02, 0.32]) dial(b, 'chrome', x + 0.85, y + dy, front, [[0.13, 0], [0.12, 0.08], [0, 0.09]], F[5], 12);
      b.hose('chrome', [[x - 0.7, y + 0.52, z], [x - 0.62, y + 0.68, z], [x + 0.62, y + 0.68, z], [x + 0.7, y + 0.52, z]], 0.045, 7, WHITE);
    },
    /** A cassette, face on: two reels, a striped label. */
    tape(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + s.h / 2, front = z + 0.24;
      b.puff('gloss', x, y, z, 2.28, 1.36, 0.46, F[0], { square: 0.14, nu: 20, nv: 8 });
      b.puff('pearl', x, y + 0.1, z + 0.04, 2.0, 0.96, 0.46, WHITE, { square: 0.16, nu: 16, nv: 6 });
      b.box('gloss', x, y + 0.36, front + 0.035, 1.86, 0.1, 0.03, F[1]);
      for (const k of [-1, 1]) {
        dial(b, 'gloss', x + k * 0.72, y, front + 0.045, [[0.27, 0], [0.24, 0.03], [0.14, 0.03]], shade(F[0], 0.14), 18);
        dial(b, 'emissive', x + k * 0.72, y, front + 0.05, [[0.14, 0.03], [0, 0.03]], F[2], 6);
      }
      b.puff('gloss', x, y - 0.55, z + 0.08, 1.4, 0.22, 0.44, shade(F[0], 0.5), { square: 0.2, nu: 14, nv: 5 });
    },
  },
};
