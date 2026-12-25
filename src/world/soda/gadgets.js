import { shade, WHITE, disc, monitor, tube, circle } from './vessels.js';

/**
 * Obstacles any zone can borrow, painted with its flavours: the objects of the
 * year 2000 at road size. Four per verb, same contracts as the zones' own.
 */

/** A round face turned to her: rings of `[radius, z offset]`, outside in. */
export function dial(b, key, x, y, z, rings, color, seg = 18) {
  b.sheet(key, rings.map(([r, dz]) => Array.from({ length: seg + 1 }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return [[x + Math.cos(a) * r, y + Math.sin(a) * r, z + dz], [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 1], color];
  })));
}

/** A loudspeaker: chrome rim, dark cone, polished cap, a lit ring. */
export function speaker(b, x, y, z, r, light, seg = 18) {
  dial(b, 'chrome', x, y, z, [[r, 0], [r * 0.96, 0.05], [r * 0.82, 0.05], [r * 0.8, 0]], WHITE, seg);
  dial(b, 'emissive', x, y, z, [[r * 0.8, 0.02], [r * 0.73, 0.015]], light, seg);
  dial(b, 'gloss', x, y, z, [[r * 0.73, 0.015], [r * 0.3, -0.05]], shade(light, 0.16), seg);
  dial(b, 'chrome', x, y, z, [[r * 0.32, 0], [r * 0.2, 0.06], [0, 0.08]], light, seg);
}

const barriers = {
  /** A boombox. */
  boombox(b, pal, x, z, s) {
    const F = pal.facades, front = z + 0.26;
    b.puff('gloss', x, 0.45, z, 2.2, 0.84, 0.52, F[0], { square: 0.24, nu: 20, nv: 8 });
    b.puff('chrome', x, 0.45, z + 0.03, 0.72, 0.64, 0.52, WHITE, { square: 0.24, nu: 16, nv: 6 });
    for (const side of [-1, 1]) speaker(b, x + side * 0.72, 0.45, front, 0.32, F[1]);
    b.box('emissive', x, 0.52, front + 0.035, 0.5, 0.14, 0.03, F[1]);
    for (let i = 0; i < 4; i++) b.box('gloss', x - 0.2 + i * 0.133, 0.27, front + 0.03, 0.09, 0.1, 0.06, F[2]);
    b.hose('chrome', [[x - 0.8, 0.72, z], [x - 0.76, 0.96, z], [x, s.h - 0.06, z], [x + 0.76, 0.96, z], [x + 0.8, 0.72, z]], 0.045, 7, WHITE);
  },
  /** A cassette on its edge. */
  cassette(b, pal, x, z, s) {
    const F = pal.facades, front = z + 0.17;
    b.puff('gel', x, 0.5, z, 2.1, 0.98, 0.34, F[2], { square: 0.16, nu: 20, nv: 8 });
    b.puff('gloss', x, 0.56, z + 0.02, 1.8, 0.62, 0.34, F[1], { square: 0.2, nu: 16, nv: 6 });
    b.box('gloss', x, 0.7, front + 0.02, 1.6, 0.1, 0.03, WHITE);
    b.puff('gloss', x, 0.5, z + 0.05, 1.2, 0.34, 0.34, shade(F[2], 0.16), { square: 0.5, nu: 16, nv: 6 });
    for (const side of [-1, 1]) {
      dial(b, 'chrome', x + side * 0.38, 0.5, front + 0.07, [[0.15, 0], [0.13, 0.04], [0.06, 0.04]], WHITE, 14);
      dial(b, 'emissive', x + side * 0.38, 0.5, front + 0.1, [[0.055, 0], [0, 0.01]], F[0], 10);
    }
  },
  /** A game pad stood on its grips. */
  joypad(b, pal, x, z) {
    const F = pal.facades, front = z + 0.24;
    for (const side of [-1, 1]) {
      b.puff('gloss', x + side * 0.74, 0.46, z, 0.7, 0.92, 0.5, F[2], { square: 0.8, nu: 14, nv: 8 });
      b.puff('chrome', x + side * 0.36, 0.38, z + 0.2, 0.3, 0.3, 0.34, WHITE, { square: 1, nu: 12, nv: 6 });
      b.puff('gloss', x + side * 0.72, 0.93, z - 0.1, 0.5, 0.16, 0.26, F[1], { square: 0.5, nu: 10, nv: 5 });
    }
    b.puff('gloss', x, 0.58, z, 1.7, 0.6, 0.46, F[0], { square: 0.45, nu: 18, nv: 8 });
    b.box('gloss', x - 0.72, 0.57, front + 0.02, 0.36, 0.12, 0.08, F[3]);
    b.box('gloss', x - 0.72, 0.45, front + 0.02, 0.12, 0.36, 0.085, F[3]);
    for (const [i, [dx, dy]] of [[0, 0.14], [0.14, 0], [0, -0.14], [-0.14, 0]].entries()) {
      b.puff('emissive', x + 0.72 + dx, 0.63 + dy, front + 0.02, 0.12, 0.12, 0.08, F[i], { square: 1, nu: 8, nv: 4 });
    }
    b.box('emissive', x, 0.68, front, 0.3, 0.06, 0.03, F[1]);
  },
  /** Three discs in a rack. */
  discs(b, pal, x, z, s) {
    const F = pal.facades, R = s.h / 2 - 0.05;
    b.puff('gloss', x, 0.1, z, 2.2, 0.2, 0.6, shade(F[2], 0.4), { square: 0.3, nu: 14, nv: 5 });
    for (const [i, dx] of [-0.62, 0, 0.62].entries()) disc(b, x + dx, R + 0.06, z + 0.16 - i * 0.14, R, F[i], { seg: 26 });
  },
};

const gates = {
  /** A dot-matrix board. */
  marquee(b, pal, x, z, s) {
    const F = pal.facades, y = s.base + 1.12;
    b.puff('gloss', x, y, z, s.w * 0.98, 1.15, 0.5, shade(F[0], 0.2), { square: 0.2, nu: 16, nv: 6 });
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 13; col++) {
        const lit = Math.abs(((col + 13) % 6) - 2.5) < 2.8 - row * 0.62;
        if (lit) b.box('emissive', x - 0.9 + col * 0.15, y + 0.26 - row * 0.14, z + 0.27, 0.09, 0.09, 0.02, F[1]);
      }
    }
    for (const dy of [-0.6, 0.6]) b.hose('chrome', [[x - 1.1, y + dy, z], [x + 1.1, y + dy, z]], 0.08, 8, WHITE);
  },
  /** Wraparound shades, lenses down. */
  shades(b, pal, x, z, s) {
    const F = pal.facades, y = s.base + 0.98;
    for (const side of [-1, 1]) {
      b.puff('gel', x + side * 0.56, y, z + 0.06, 1.1, 0.82, 0.34, F[0], { square: 0.62, nu: 18, nv: 8 });
      b.puff('chrome', x + side * 0.56, y, z - 0.02, 0.94, 0.66, 0.3, F[2], { square: 0.66, nu: 16, nv: 6 });
      b.hose('gloss', [[x + side * 1.08, y + 0.2, z], [x + side * 1.16, y + 0.26, z - 0.4], [x + side * 1.1, y + 0.2, z - 1.0], [x + side * 1.04, y - 0.1, z - 1.3]],
        0.08, 8, F[1]);
    }
    b.hose('chrome', [[x - 1.12, y + 0.36, z + 0.05], [x - 0.5, y + 0.48, z + 0.12], [x, y + 0.36, z + 0.14], [x + 0.5, y + 0.48, z + 0.12], [x + 1.12, y + 0.36, z + 0.05]], 0.09, 8, WHITE);
  },
  /** A hanging line of loudspeakers. */
  array(b, pal, x, z, s) {
    const F = pal.facades, y = s.base + 1.06;
    for (const [i, dx] of [-0.76, 0, 0.76].entries()) {
      b.puff(i % 2 ? 'chrome' : 'gloss', x + dx, y, z, 0.76, 1.0, 0.56, i % 2 ? WHITE : F[0], { square: 0.26, nu: 14, nv: 6 });
      speaker(b, x + dx, y - 0.02, z + 0.29, 0.29, F[1]);
    }
    b.hose('chrome', [[x - 1.1, y + 0.6, z], [x + 1.1, y + 0.6, z]], 0.07, 8, F[2]);
  },
  /** A flip phone opened flat across the lane. */
  clamshell(b, pal, x, z, s) {
    const F = pal.facades, y = s.base + 0.98, front = z + 0.22;
    for (const side of [-1, 1]) b.puff('gloss', x + side * 0.6, y, z, 1.14, 0.86, 0.42, side < 0 ? F[0] : F[2], { square: 0.34, nu: 16, nv: 7 });
    b.lathe('chrome', x, y - 0.44, z + 0.04, [[0, 0], [0.12, 0], [0.12, 0], [0.12, 0.88], [0.12, 0.88], [0, 0.88]], 12, WHITE);
    b.puff('chrome', x - 0.62, y, z + 0.06, 0.88, 0.66, 0.38, WHITE, { square: 0.24, nu: 14, nv: 5 });
    b.box('emissive', x - 0.62, y - 0.24, front + 0.035, 0.68, 0.48, 0.02, F[1]);
    for (let i = 0; i < 12; i++) {
      b.box('emissive', x + 0.36 + (i % 4) * 0.17, y - 0.24 + Math.floor(i / 4) * 0.18, front, 0.11, 0.1, 0.05, F[1]);
    }
  },
};

const blocks = {
  /** A flip phone standing open. */
  flipphone(b, pal, x, z, s) {
    const F = pal.facades, half = s.h / 2, front = z + 0.26;
    for (const k of [0, 1]) b.puff('gloss', x, half * (k + 0.5), z, 1.76, half * 0.97, 0.52, k ? F[2] : F[0], { square: 0.32, nu: 18, nv: 8 });
    b.lathe('chrome', x - 0.88, half, z + 0.05, [[0, 0], [0.15, 0], [0.15, 0], [0.15, 1.76], [0.15, 1.76], [0, 1.76]], 12, WHITE, { axis: 'x' });
    b.puff('chrome', x, half * 1.52, z + 0.07, 1.4, half * 0.74, 0.46, WHITE, { square: 0.22, nu: 14, nv: 5 });
    b.box('emissive', x, half * 1.24, front + 0.04, 1.1, half * 0.56, 0.02, F[1]);
    for (let i = 0; i < 12; i++) {
      b.puff('emissive', x - 0.42 + (i % 3) * 0.42, half * 0.2 + Math.floor(i / 3) * 0.3, front, 0.28, 0.17, 0.09, i % 5 ? F[1] : WHITE, { square: 0.6, nu: 8, nv: 4 });
    }
    b.hose('chrome', [[x + 0.76, s.h * 0.9, z - 0.1], [x + 0.76, s.h + 0.5, z - 0.1]], 0.055, 7, WHITE);
  },
  /** Two clear-shelled monitors, one on the other. */
  monitors(b, pal, x, z, s) {
    const F = pal.facades, h = s.h * 0.52;
    for (const i of [0, 1]) {
      b.at(x, i * h * 0.93, z - 0.05, (i ? -1 : 1) * 0.12);
      monitor(b, 2.0, h, 1.25, F[i ? 2 : 0], F[1], i + 1, { rows: 3 });
      b.pop();
    }
  },
  /** A loudspeaker stack. */
  subwoofer(b, pal, x, z, s) {
    const F = pal.facades, front = z + 0.42;
    b.puff('gloss', x, s.h * 0.5, z, 1.96, s.h * 0.98, 0.84, F[0], { square: 0.2, nu: 18, nv: 10 });
    for (const [y, r] of [[0.23, 0.72], [0.62, 0.58], [0.87, 0.28]]) speaker(b, x, s.h * y, front, r, F[1]);
    for (const side of [-1, 1]) tube(b, [[x + side * 1.02, 0.1, z], [x + side * 1.02, s.h * 0.94, z]], 0.09, 8, F[2], { joints: 3, core: 'emissive' });
  },
  /** A pocket player: lit equaliser, four keys, an earphone lead. */
  player(b, pal, x, z, s) {
    const F = pal.facades, front = z + 0.25;
    b.puff('pearl', x, s.h * 0.5, z, 1.84, s.h * 0.98, 0.5, WHITE, { square: 0.36, nu: 18, nv: 10 });
    b.puff('gloss', x, s.h * 0.66, z + 0.06, 1.46, s.h * 0.48, 0.44, shade(F[0], 0.16), { square: 0.22, nu: 14, nv: 6 });
    for (let i = 0; i < 6; i++) {
      const h = s.h * 0.34 * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + 0.7)));
      b.box('emissive', x - 0.5 + i * 0.2, s.h * 0.48, front + 0.05, 0.13, h, 0.02, F[i % 2 ? 1 : 0]);
    }
    for (const [i, dx] of [-0.54, -0.18, 0.18, 0.54].entries()) {
      b.puff('chrome', x + dx, s.h * 0.27, front - 0.02, 0.28, 0.28, 0.16, F[i % 3], { square: 1, nu: 10, nv: 5 });
    }
    b.hose('gloss', circle(x, s.h * 0.99, z, 0.36, { up: true, n: 18, sy: 0.9 }).slice(0, 11), 0.05, 7, F[2]);
  },
};

export const GADGETS = { barriers, gates, blocks };
