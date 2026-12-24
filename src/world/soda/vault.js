import { shade, WHITE, hoop, ball, circle } from './vessels.js';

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
};
