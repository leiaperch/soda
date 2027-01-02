import { RAIL_H, DECK_Y, DIVE_Y, ROAD_HALF, LANE_X, CHUNK_LEN, FLOOR_Y, FLIGHT_CENTRE } from './../layout.js';
import {
  shade, WHITE, FOAM, PROFILES, vessel, ribbon, pipeline, tube, hoop, plasma, ball, bottle, crownCap, leaf,
  circle,
} from './vessels.js';

/**
 * The parts of a road that change how she runs, in clear tube and chrome. One set for
 * every zone, coloured by the zone's palette, so a pad or a rail keeps its shape
 * from one flavour to the next.
 */

/** A pad that no longer launches. */
const WILT = WHITE.clone().set('#8d8f9c');
const SIGN = WHITE.clone().set('#1b1430');
/** The flood's own drink: no road, sign or cell uses these two. */
const COLA = WHITE.clone().set('#7a1fd0');
const COLA_LIT = WHITE.clone().set('#a04bff');

/** A flat arrow on the road, pointing the way she runs. `z` is world z. */
export function chevron(b, x, y, z, w, color, dir = 1) {
  for (const s of [-1, 1]) {
    b.quad('emissive', [x, y, z - 0.45 * dir], [x + s * w, y, z + 0.35 * dir], [x + s * w, y, z + 0.8 * dir],
      [x, y, z], color);
  }
}

/** A grind rail: an anodised pipe on chrome feet. Its top is RAIL_H. */
export function rail(b, pal, x, from, to) {
  const r = 0.17, y = RAIL_H - r;
  const run = [];
  const n = Math.ceil((to - from) / 2.5);
  for (let i = 0; i <= n; i++) run.push([x, y, -(from + ((to - from) * i) / n)]);
  b.hose('chrome', run, r, 10, pal.accentGlow);
  for (const z of [from, to]) b.puff('chrome', x, y, -z, r * 3, r * 3, r * 3, WHITE, { square: 1, nu: 10, nv: 6 });
  for (let z = from + 1; z < to; z += 4) {
    b.lathe('gloss', x, 0, -z, [[0.42, 0], [0.4, 0.1], [0.16, 0.24], [0.1, 0.5], [0.09, y]], 10, pal.edge);
  }
  for (let i = 0; i < 3; i++) chevron(b, x, 0.05, -(from - 1.4 - i * 1.5), 0.8, shade(pal.accentGlow, 1 - i * 0.22));
}

/** An inflated wedge. She leaves it at 1.25 m. */
export function launchRamp(b, pal, x, z) {
  const w = 1.24, len = 6.2, top = 1.25, N = 7;
  const rows = [];
  for (let j = 0; j <= N * 4; j++) {
    const t = j / (N * 4), cell = Math.abs(Math.sin(t * N * Math.PI)) ** 0.5;
    const y = top * t - 0.1 * (1 - cell) + 0.02, zz = z + len / 2 - len * t;
    const c = Math.floor((j / 4) % 2) ? pal.accentGlow : pal.kerb;
    rows.push([[-w, 0, -1, 0], [-w, y - 0.06, -0.8, 0.5], [-w + 0.2, y, -0.1, 1], [w - 0.2, y, 0.1, 1],
      [w, y - 0.06, 0.8, 0.5], [w, 0, 1, 0]].map(([px, py, nx, ny]) => [[x + px, Math.max(0, py), zz], [nx, ny, 0.2], c]));
  }
  b._strips('gloss', rows, (j) => (Math.floor(j / 4) % 2 ? pal.accentGlow : pal.kerb));
  const back = z - len / 2;
  b.sheet('gloss', [[-w, w].map((px) => [[x + px, top, back], [0, 0, -1], pal.accent]),
    [-w, w].map((px) => [[x + px, 0, back], [0, 0, -1], pal.accent])]);
  b.hose('gloss', [[x - w, top - 0.06, back], [x, top - 0.02, back], [x + w, top - 0.06, back]], 0.13, 8, pal.edge);
}

/** The pad that throws her over a hedge: a crown cap, teeth down, under pressure. */
export function springPad(b, pal, x, z, wilted = false) {
  if (wilted) {
    // Same footprint, no light, no bubbles, and the ring has collapsed.
    hoop(b, x + 0.08, 0.08, z, 1.0, 0.13, WILT, { joints: 12, seg: 6, n: 20 });
    b.lathe('toon', x, 0.02, z, [[0.88, 0.03], [0.8, 0.12], [0.5, 0.1], [0, 0.05]], 18, shade(WILT, 0.75));
    for (const [dx, dz, w] of [[0.5, 0.3, 0.42], [-0.45, 0.35, 0.36], [0.05, -0.55, 0.4]]) {
      b.puff('toon', x + dx, 0.12, z + dz, w, 0.1, w * 0.7, shade(WILT, 0.88), { square: 0.7, nu: 8, nv: 5 });
    }
    return;
  }
  hoop(b, x, 0.16, z, 1.02, 0.2, pal.accentGlow, { joints: 12, seg: 8, n: 24 });
  b.lathe('gloss', x, 0.02, z, [[0.9, 0.04], [0.86, 0.22], [0.66, 0.34], [0.3, 0.4], [0, 0.41]], 22, pal.accent);
  b.lathe('emissive', x, 0.02, z, [[0.42, 0.385], [0.2, 0.42], [0, 0.43]], 16, pal.accentGlow);
  for (const [dx, y, s] of [[0.25, 1.1, 0.3], [-0.3, 1.7, 0.22], [0.1, 2.4, 0.16], [-0.12, 3.0, 0.1]]) {
    b.puff('bubble', x + dx, y, z, s, s, s, WHITE, { square: 1, nu: 10, nv: 6 });
  }
}

/** A ring to pass through. `altY` puts it on a flight cell. */
export function ringGate(b, pal, x, z, mode, altY = null) {
  const flying = altY !== null, high = mode === 'high';
  const cy = flying ? altY + FLIGHT_CENTRE : (high ? 2.5 : 0.95);
  const r = flying ? 1.05 : (high ? 1.15 : 0.85);
  const tint = flying || high ? pal.accentGlow : pal.edge;
  hoop(b, x, cy, z, r + 0.12, 0.17, tint, { up: true, joints: 10, seg: 8, n: 30 });
  b.hose('emissive', circle(x, cy, z, r - 0.06, { up: true, n: 26 }), 0.045, 5, shade(tint, 1.15));
  if (!flying) for (let i = 0; i < 3; i++) chevron(b, x, 0.05, z + 2.2 + i * 1.6, 0.7, shade(tint, 0.9 - i * 0.2));
}

/** The Shore's wave: one breaker across the whole sea, built at z. */
export function swell(b, pal, z) {
  const span = 46, cols = 30;
  // Section of the breaker, from her side to the back: face, lip, crest, shoulder.
  const section = [[1.9, 0], [1.2, 0.16], [0.7, 0.5], [0.55, 0.85], [0.8, 1.05], [0.62, 1.15], [0.1, 1.13], [-0.8, 0.86],
    [-2.0, 0.42], [-3.4, 0]];
  const tone = [0.95, 0.9, 0.85, 0.95, 1.5, 2, 2, 1.15, 1, 0.95];
  const rows = section.map(([dz, h], j) => Array.from({ length: cols + 1 }, (_, i) => {
    const t = i / cols;
    const k = Math.sin(t * Math.PI) ** 0.4 * (0.94 + 0.06 * Math.sin(i * 2.1));
    const [pz, ph] = section[Math.max(0, j - 1)], [qz, qh] = section[Math.min(section.length - 1, j + 1)];
    const crest = tone[j] > 1.4;
    return [[-span / 2 + span * t, 0.02 + h * k, z + dz + Math.sin(i * 1.3) * 0.12], [0, pz - qz, qh - ph],
      crest ? FOAM : shade(pal.road, 1).lerp(WHITE, 0.3).multiplyScalar(Math.min(1.1, tone[j]))];
  }));
  b.sheet('gloss', rows);
  for (let i = 0; i < 26; i++) {
    const t = (i + 0.5) / 26, k = Math.sin(t * Math.PI) ** 0.4, s = 0.42 + 0.16 * Math.sin(i * 2.7);
    b.puff('chrome', -span / 2 + span * t, 0.98 * k, z + 0.66, s * 2.6, s * 0.8, s, FOAM, { square: 1, nu: 9, nv: 5 });
  }
  b.box('emissive', 0, 0.05, z + 4.5, span * 0.7, 0.04, 0.35, pal.accentGlow);
}

// ---------- obstacles that belong to a mechanic -----------------------------

/** The wall of a fork: a bolster with a low nose, then upright bottles' worth of cushion. */
export function divider(b, pal, x, z, s) {
  const half = s.d / 2, w = s.w * 0.66, nose = Math.min(6.5, s.d * 0.34);
  const [left, right] = pal.archTints;
  const zNose = z + half, runZ = zNose - nose;
  for (let i = 0; i < 4; i++) {
    const h = 0.35 + i * 0.3, d = nose / 4;
    b.puff(i % 2 ? 'chrome' : 'gloss', x, h / 2, zNose - d * (i + 0.5), w * (0.55 + i * 0.15), h, d * 1.1, i % 2 ? WHITE : pal.accentGlow,
      { square: 0.5, nu: 14, nv: 7 });
  }
  const n = Math.max(3, Math.round((s.d - nose) / 2.2)), len = (s.d - nose) / n;
  for (let i = 0; i < n; i++) {
    const cz = runZ - len * (i + 0.5);
    for (const side of [-1, 1]) {
      const tint = side < 0 ? left : right || left;
      b.puff(i % 2 ? 'gloss' : 'chrome', x + side * w * 0.25, s.h * 0.48, cz, w * 0.52, s.h * 0.94, len * 1.02, tint,
        { square: 0.42, nu: 14, nv: 9 });
    }
  }
}

/** A hedge only a pad clears: mint leaves over an inflated bolster. */
export function hedge(b, pal, x, z, s) {
  const [lime, mint] = pal.facades;
  for (let i = 0; i < 3; i++) {
    const h = s.h * (0.42 - i * 0.03);
    b.puff(i % 2 ? 'chrome' : 'pearl', x, h * 0.5 + i * s.h * 0.29, z, s.w * (1 - i * 0.04), h, s.d * (0.86 - i * 0.12), i % 2 ? lime : mint,
      { square: 0.5, nu: 16, nv: 8 });
  }
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3), px = x + (((i % 3) - 1) * 0.36 + (row % 2) * 0.1) * s.w;
    leaf(b, px, s.h * (0.2 + row * 0.27), z + s.d * (0.42 - row * 0.05), 0.95, Math.PI * (0.3 + (i % 3) * 0.2), 0.75, i % 2 ? mint : lime);
  }
}

/** A tile that closes one cell of the flight grid: a clear block. */
export function panel(b, pal, x, z, s) {
  const y = s.base + s.h / 2;
  b.puff('gel', x, y, z, s.w, s.h, s.d, shade(pal.accent, 1).lerp(WHITE, 0.3), { square: 0.2, nu: 20, nv: 10 });
  b.puff('gloss', x, y, z, s.w * 0.88, s.h * 0.84, s.d * 0.7, pal.accentGlow, { square: 0.24, nu: 18, nv: 8 });
}

/** The pinball bumper: a plasma globe on a sprung ring. */
export function bumper(b, pal, x, z, s) {
  const r = s.w * 0.5;
  hoop(b, x, 0.3, z, r * 0.92, 0.27, pal.edge, { joints: 10, seg: 9, n: 28 });
  plasma(b, x, 0, z, s.h, pal.accentGlow, pal.edge, x);
  b.lathe('emissive', x, 0.03, z, [[r * 1.42, 0.01], [r * 1.24, 0.01]], 26, pal.accent);
}

/** Wreckage in the air: a burst crate of cans, tumbling. Nothing under `base`. */
export function drift(b, pal, x, z, s) {
  const y = s.base;
  b.at(x, y + s.h * 0.5, z, 0.34);
  b.puff('gloss', 0, -s.h * 0.24, 0, s.w * 0.96, s.h * 0.34, s.d * 0.96, pal.facades[1], { square: 0.35 });
  b.hose('gloss', [[-s.w * 0.44, 0, 0], [-s.w * 0.36, s.h * 0.34, 0], [0, s.h * 0.44, 0], [s.w * 0.36, s.h * 0.34, 0],
    [s.w * 0.44, 0, 0]], 0.1, 8, pal.accent);
  for (let i = 0; i < 3; i++) {
    b.lathe('chrome', (i - 1) * s.w * 0.27, -s.h * 0.12, (i % 2) * 0.2 - 0.1, [[0, 0], [0.27, 0], [0.31, 0.1], [0.31, 0.62],
      [0.26, 0.74], [0, 0.74]], 14, pal.facades[(i * 2) % 4], { paint: (h) => (h > 0.24 && h < 0.5 ? WHITE : pal.facades[(i * 2) % 4]) });
  }
  b.pop();
  b.lathe('emissive', x, 0.03, z, [[s.w * 0.36, 0.01], [s.w * 0.28, 0.01]], 22, pal.accentGlow);
}

// ---------- structures -------------------------------------------------------

/** The Storm's upper road: three clear-edged ribbons on bottle legs. */
export function upperDeck(b, pal, f) {
  const half = ROAD_HALF * 0.82;
  for (const [i, x] of LANE_X.entries()) {
    ribbon(b, x, f.from, f.to, {
      cell: 3, y: DECK_Y, half: 1.24, under: true, fine: false, seam: pal.lane,
      paint: (k) => ((k + i) % 2 ? pal.kerb : shade(pal.accent, 1).lerp(WHITE, 0.45)),
    });
  }
  for (const side of [-1, 1]) {
    pipeline(b, side * half, DECK_Y + 0.12, f.from, f.to, 0.3, pal.edge, { every: 6 });
    for (let z = f.from + 3; z < f.to; z += 11) {
      const x = side * (half + 0.15);
      b.lathe('chrome', x, -1.2, -z, [[0.6, 0], [0.42, 1.4], [0.34, 4], [0.4, DECK_Y + 0.5], [0.62, DECK_Y + 0.9]], 12,
        pal.facades[3]);
    }
  }
  for (const end of [f.from, f.to]) {
    b.hose('gloss', [[-half, DECK_Y - 0.12, -end], [0, DECK_Y - 0.12, -end], [half, DECK_Y - 0.12, -end]], 0.2, 9, pal.accentGlow);
  }
}

/** The two mouths of a fork, one flavour each. */
/** A crate afloat in a wide gap: its top is the road's level. */
export function crate(b, pal, len) {
  const h = 0.9;
  b.box('gloss', 0, -h, 0, 2.5, h, len, pal.accent);
  for (const s of [-1, 1]) {
    b.box('chrome', s * 1.22, -0.18, 0, 0.16, 0.2, len + 0.1, WHITE);
    b.box('chrome', 0, -0.18, s * (len / 2 - 0.05), 2.5, 0.2, 0.16, WHITE);
    tube(b, [[s * 1.42, -0.55, -len / 2], [s * 1.42, -0.55, len / 2]], 0.26, 8, pal.accentGlow);
  }
  for (let i = -1; i <= 1; i++) {
    b.box('toon', 0, 0.012, i * len / 3.4, 2.1, 0.03, len / 4.2, shade(pal.accent, 1.25));
    chevron(b, 0, 0.05, i * len / 3.4, 0.62, WHITE);
  }
}

/** Soda standing on a road: a foaming front, a rolling top, two streams filling it. */
export function floodWater(b, pal, len) {
  const w = ROAD_HALF * 2 - 0.3, rows = 9, cols = 8;
  const top = (i, j) => {
    const x = (j / cols - 0.5) * w, z = -(i / rows) * len;
    return [x, 1.0 + Math.sin(i * 1.7 + j * 0.9) * 0.16, z];
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    b.quad('gloss', top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), COLA);
  }
  for (let j = 0; j < cols; j++) {
    const [x0, y0] = top(0, j), [x1, y1] = top(0, j + 1);
    b.quad('gloss', [x0, 0, 0.25], [x1, 0, 0.25], [x1, y1, 0], [x0, y0, 0], COLA);
  }
  // Two rows of froth on the front edge: the line she must not cross.
  for (let i = 0; i < 15; i++) {
    const x = (i / 14 - 0.5) * w, s = 0.62 + (i % 3) * 0.16;
    b.puff('gloss', x, 0.98 + (i % 2) * 0.14, 0.05, s, s * 0.8, s, FOAM, { square: 1, nu: 8, nv: 6 });
    b.puff('gloss', x + 0.2, 0.12, 0.4, s * 0.8, s * 0.55, s * 0.8, FOAM, { square: 1, nu: 8, nv: 5 });
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.sin(i * 2.4) * (w / 2 - 0.6), z = -1 - (i / 14) * (len - 2), s = 0.3 + (i % 3) * 0.2;
    b.puff('gloss', x, 1.06, z, s * 1.5, s * 0.5, s, FOAM, { square: 1, nu: 8, nv: 5 });
  }
  for (const s of [-1, 1]) {
    const x = s * (ROAD_HALF - 0.7);
    b.hose('gloss', [[x, 6.8, -1.4], [x, 3.4, -1.4], [x * 0.96, 0.9, -1.4]], 0.5, 10, COLA_LIT);
    b.puff('gloss', x, 1.1, -1.4, 2.1, 1.1, 2.1, FOAM, { square: 0.9, nu: 10, nv: 6 });
  }
}

/** A windsock on each side, full of the gust that crosses the road between them. */
export function windsock(b, pal, z, dir, half) {
  for (const s of [-1, 1]) {
    const x = s * (half + 0.55);
    b.hose('chrome', [[x, 0, z], [x, 5.4, z]], 0.1, 8, WHITE);
    for (let i = 0; i < 5; i++) {
      const at = (k) => [0.85 - k * 0.09, dir * (0.1 + k * 0.72)];
      b.lathe('gloss', x, 4.9 - i * 0.05, z, [at(i), at(i + 1)], 14, i % 2 ? WHITE : pal.accentGlow, { axis: 'x' });
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = 0.35 + (i % 3) * 0.75, dz = z + 1.6 - i * 0.75, from = -dir * half, reach = 1.5 + (i % 2);
    b.hose('beam', [[from, y, dz], [from + dir * half, y + 0.22, dz], [from + dir * (half + reach), y, dz]], 0.05, 5, pal.accentGlow);
  }
  // The mark on the road starts well before the gust, so it is read in time.
  for (const dz of [0, 4.2, 8.4]) {
    const at = z + dz, y = 0.05, w = 0.95;
    b.box('toon', 0, 0.015, at, half * 2 - 0.4, 0.02, w * 2 + 0.5, SIGN);
    for (const x of LANE_X) for (const s of [-1, 1]) {
      const tail = x - dir * w * 0.5, tip = x + dir * w * 0.7, thick = dir * w * 0.62;
      b.quad('emissive', [tail, y, at + s * w], [tip, y, at], [tip - thick, y, at], [tail - thick, y, at + s * w], WHITE);
    }
  }
}

/** The current that joins the hoops of a line, through every hoop's middle. */
export function currentRibbon(b, pal, stops) {
  const pts = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, c] = [stops[i], stops[i + 1]];
    for (let k = 0; k < 8; k++) {
      const t = k / 8, e = t * t * (3 - 2 * t);
      pts.push([a[0] + (c[0] - a[0]) * e, a[1] + (c[1] - a[1]) * e, a[2] + (c[2] - a[2]) * t]);
    }
  }
  pts.push(stops[stops.length - 1]);
  for (const dy of [-0.55, 0.55]) b.hose('emissive', pts.map(([x, y, z]) => [x, y + dy, z]), 0.05, 6, FOAM);
}

export function forkGates(b, pal, f) {
  const [left, right] = pal.archTints;
  const z = -(f.from - 9);
  for (const [lane, tint] of [[0, left], [2, right || left]]) {
    const x = LANE_X[lane], pts = [];
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI;
      pts.push([x + Math.cos(a) * 1.55, Math.sin(a) ** 0.7 * 5.2, z]);
    }
    tube(b, pts, 0.3, 10, tint);
    // The board over each mouth: arrows for its pace, cans for its cells.
    const fast = lane === 0;
    for (let i = 0; i < (fast ? 6 : 1); i++) chevron(b, x, 0.05, z - 1.4 - i * 1.25, 0.85, shade(tint, 1 - i * 0.08));
    b.puff('gloss', x, 6.5, z, 3.1, 1.5, 0.24, SIGN, { square: 0.3, nu: 14, nv: 6 });
    const arrows = fast ? 3 : 1, cans = fast ? 3 : 1;
    for (let i = 0; i < arrows; i++) {
      const cx = x + (i - (arrows - 1) / 2) * 0.62 - 0.12;
      b.hose('emissive', [[cx - 0.12, 7.0, z + 0.16], [cx + 0.2, 6.78, z + 0.16], [cx - 0.12, 6.56, z + 0.16]], 0.065, 5, tint);
    }
    for (let i = 0; i < cans; i++) {
      b.lathe('emissive', x + (i - (cans - 1) / 2) * 0.62, 5.98, z + 0.2, [[0, 0], [0.15, 0], [0.15, 0.36], [0, 0.36]], 10, FOAM);
    }
  }
}

/** Shelves, uprights and side pipes that hold the three roads of The Stack. */
export function stackFrame(b, pal) {
  const L = CHUNK_LEN, half = ROAD_HALF;
  const [lo, , hi] = FLOOR_Y;
  for (const fy of FLOOR_Y) {
    for (const side of [-1, 1]) {
      pipeline(b, side * (half - 0.35), fy + 0.02, 0, L, 0.32, fy === lo ? pal.accentGlow : pal.edge, { every: 12, step: 4 });
    }
    for (let z = 6; z < L; z += 12) {
      b.hose('gloss', [[-half - 0.7, fy - 0.72, -z], [0, fy - 0.72, -z], [half + 0.7, fy - 0.72, -z]], 0.22, 8, pal.kerb);
    }
  }
  for (let z = 6; z < L; z += 12) {
    for (const side of [-1, 1]) {
      const x = side * (half + 0.95), pts = [];
      for (let i = 0; i <= 14; i++) pts.push([x, lo - 2 + (hi - lo + 4.5) * (i / 14), -z]);
      tube(b, pts, 0.34, 10, pal.kerb);
    }
  }
}

/** Which way out of a blocked floor: a row of arrows blown in the zone's light. */
export function floorSign(b, pal, fy, z, dir) {
  const half = ROAD_HALF, tint = dir > 0 ? pal.edge : pal.accent;
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    pts.push([Math.cos(a) * (half - 0.3), fy + Math.sin(a) ** 0.6 * 4.6, -z]);
  }
  tube(b, pts, 0.24, 9, tint);
  for (let i = 0; i < 3; i++) {
    const cy = fy + 2.9 + i * dir * 0.62 + (dir > 0 ? 0 : 1.24), w = 1.35 - i * 0.16;
    b.hose('emissive', [[-w, cy - dir * 0.42, -z + 0.2], [0, cy + dir * 0.32, -z + 0.2], [w, cy - dir * 0.42, -z + 0.2]],
      0.13, 6, shade(tint, 1.15 - i * 0.15));
  }
  for (let i = 0; i < 4; i++) chevron(b, 0, fy + 0.05, -(z - 2.4 - i * 2.6), 1.5, shade(tint, 1 - i * 0.14));
}

/** The lip of a missing piece of road. */
export function gapLip(b, pal, x, edge, dir, w) {
  b.hose('gloss', [[x - w / 2, -0.1, -edge], [x, -0.1, -edge], [x + w / 2, -0.1, -edge]], 0.2, 9, pal.accentGlow);
  if (dir > 0) for (let i = 0; i < 2; i++) chevron(b, x, 0.05, -edge + 1.3 + i * 1.3, Math.min(1, w * 0.4), shade(pal.accentGlow, 1 - i * 0.2));
}

/** A relay: two siphons joined by a clear pipe. Her refill. */
export function relayGate(b, pal) {
  const half = ROAD_HALF + 1.5, top = 8.6;
  for (const s of [-1, 1]) {
    const x = s * half;
    vessel(b, x, -1.2, 0, 8.6, PROFILES.siphon, pal.edge, { fill: 0.66, seg: 20 });
    b.lathe('chrome', x, 5.6, 0, [[0.66, 0], [0.72, 0.2], [0.7, 0.8], [0.4, 1.2], [0.3, 1.4]], 16, WHITE);
    hoop(b, x, 0.1, 0, 2.0, 0.36, pal.accentGlow, { joints: 10, seg: 9, n: 28 });
  }
  const pts = [];
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * Math.PI;
    pts.push([Math.cos(a) * half, 6.8 + Math.sin(a) ** 0.6 * (top - 6.8), 0]);
  }
  tube(b, pts, 0.3, 10, pal.accentGlow);
  for (let i = 0; i < 3; i++) {
    b.box('beam', 0, 0.3 + i * 0.62, 0, ROAD_HALF * 2, 0.58, 0.06, shade(pal.edge, 0.9 * (1 - i / 3.4)));
  }
  for (let i = 0; i < 3; i++) chevron(b, 0, 0.05, 5.5 + i * 3, 2.2, shade(pal.accentGlow, 1.2 - i * 0.2));
}

/** The finish: two full bottles, a chequered bolster and a golden curtain. */
export function finishLine(b, pal) {
  const half = ROAD_HALF + 2.2, top = 7.6, N = 16;
  const gold = shade(WHITE, 1).setStyle('#ffcf3a');
  for (const s of [-1, 1]) {
    bottle(b, s * half, -1.2, 0, 11.5, s < 0 ? pal.facades[0] : pal.facades[1], { fill: 0.74, cap: gold, seg: 20 });
  }
  for (let row = 0; row < 2; row++) {
    const pts = Array.from({ length: N + 1 }, (_, i) => [-half + (half * 2 * i) / N, top + row * 0.8 + Math.sin((i / N) * Math.PI) * 0.7, 0]);
    b.hose(row ? 'chrome' : 'emissive', pts, row ? 0.42 : 0.3, 10, row ? WHITE : pal.accentGlow);
  }
  for (const s of [-1, 1]) ball(b, s * 2.4, top + 2.5, 0, 0.75, [gold, WHITE]);
  crownCap(b, 0, top + 2.0, 0, 1.5, gold);
  for (let i = 0; i < 7; i++) b.box('beam', 0, 0.4 + i, 0, half * 2 - 1.6, 0.95, 0.06, shade(gold, 0.8 - i * 0.06));
}

// ---------- the trench, the fence of light, the window -----------------------

/** A water slide below the road: a clear half-pipe, its lip and its way out. */
export function flume(b, pal, f) {
  const [from, to] = [f.from, f.to], half = ROAD_HALF, F = pal.facades;
  for (const [i, x] of LANE_X.entries()) {
    ribbon(b, x, from, to, { cell: 3, y: DIVE_Y, half: 1.26, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.edge : shade(pal.edge, 1).lerp(WHITE, 0.45)) });
  }
  // The walls lean out as they rise, so the sky stays open from the bottom.
  const wall = [[0, 0], [0.35, 0.5], [0.75, 1.5], [1.05, 3], [1.25, 4.6], [1.35, -DIVE_Y + 0.1]];
  const steps = Math.ceil((to - from) / 3);
  for (const s of [-1, 1]) {
    for (let k = 0; k < steps; k++) {
      const z0 = -(from + ((to - from) * k) / steps), z1 = -(from + ((to - from) * (k + 1)) / steps);
      const tone = k % 2 ? F[0] : F[1];
      b.sheet('gloss', [z0, z1].map((z) => wall.map(([dx, dy]) => [[s * (half - 1.5 + dx), DIVE_Y + dy, z], [-s, 0.35, 0], tone])));
    }
    for (let z = from + 1; z < to; z += 7) {
      b.hose('chrome', wall.map(([dx, dy]) => [s * (half - 1.54 + dx), DIVE_Y + dy, -z]), 0.12, 6, WHITE);
    }
    b.hose('gloss', [[s * (half - 0.15), 0.06, -from], [s * (half - 0.15), 0.06, -(from + to) / 2], [s * (half - 0.15), 0.06, -to]], 0.26, 9, pal.accent);
    for (let i = 0; i < 6; i++) {
      const z = from + 4 + i * ((to - from - 6) / 6);
      b.puff('gloss', s * (half - 1.5), DIVE_Y + 0.15, -z, 1.1, 0.5, 2.2, FOAM, { square: 1, nu: 9, nv: 5 });
    }
  }
  // The end wall, and the edge she runs off.
  b.sheet('gloss', [DIVE_Y, 0].map((y) => [-half + 0.2, half - 0.2].map((x) => [[x, y, -to], [0, 0, 1], F[2]])));
  for (const [z, tone] of [[from, pal.accentGlow], [to, pal.accent]]) {
    b.hose('gloss', [[-half + 0.2, -0.04, -z], [0, -0.04, -z], [half - 0.2, -0.04, -z]], 0.24, 9, tone);
  }
  for (let i = 0; i < 3; i++) chevron(b, 0, 0.05, -(from - 1.6 - i * 2), 3 - i * 0.3, shade(pal.accentGlow, 1 - i * 0.2));
  b.at(0, DIVE_Y, 0, 0);
  for (const x of LANE_X) launchRamp(b, pal, x, -f.out);
  b.pop();
}

/** The two posts of a fence of light, and its line on the floor. */
export function laserPosts(b, pal, f) {
  for (const s of [-1, 1]) {
    const x = s * (ROAD_HALF - 1.05);
    b.lathe('chrome', x, -0.1, -f.z, [[0.5, 0], [0.46, 0.2], [0.2, 0.34], [0.2, 4.0], [0.34, 4.1], [0.34, 4.4], [0, 4.5]], 14, WHITE);
    for (const y of [0.3, 0.68, 1.5, 2.1, 2.7, 3.3]) b.puff('gloss', x - s * 0.22, y, -f.z, 0.34, 0.3, 0.44, pal.facades[1], { square: 0.6, nu: 10, nv: 6 });
  }
  b.box('gloss', 0, 0.012, -f.z, ROAD_HALF * 2 - 2.4, 0.03, 0.5, SIGN);
}

/** The light itself, built at the origin. Low: jump it. High: slide under it. */
export function laserBeams(b, pal, high) {
  const half = ROAD_HALF - 1.1, tint = high ? pal.accentGlow : pal.edge;
  for (const y of high ? [1.5, 2.1, 2.7, 3.3] : [0.3, 0.68]) {
    b.hose('emissive', [[-half, y, 0], [0, y, 0], [half, y, 0]], 0.1, 7, tint);
    b.hose('beam', [[-half, y, 0], [0, y, 0], [half, y, 0]], 0.24, 7, tint);
  }
  // Said again on the floor, for whoever looks at the road.
  for (const x of LANE_X) {
    if (high) b.box('emissive', x, 0.03, 2.2, 1.5, 0.03, 0.3, tint);
    else chevron(b, x, 0.05, 2.4, 0.8, tint);
  }
}

/** A window of an old desktop, standing in one lane. Built at the origin. */
export function popupWindow(b, pal) {
  const F = pal.facades, w = 2.3, h = 3.3;
  b.box('gloss', 0, 0.12, 0, w, h, 0.3, F[4]);
  b.box('gloss', 0, 0.24, 0.13, w - 0.24, h - 0.84, 0.08, WHITE);
  b.box('emissive', 0, h - 0.5, 0.13, w - 0.14, 0.52, 0.08, F[0]);
  for (const [i, c] of [F[5], F[3], F[2]].entries()) b.box('gloss', 0.88 - i * 0.36, h - 0.4, 0.2, 0.28, 0.3, 0.08, c);
  // A face, so it is a pop-up and not a door.
  for (const s of [-1, 1]) b.box('gloss', s * 0.42, 1.75, 0.2, 0.26, 0.44, 0.06, SIGN);
  b.hose('gloss', Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI + (i / 10) * Math.PI;
    return [Math.cos(a) * 0.62, 1.34 + Math.sin(a) * 0.4, 0.24];
  }), 0.08, 7, SIGN);
  b.box('gloss', 0, 0.36, 0.2, 1.1, 0.36, 0.1, F[2]);
  b.box('emissive', 0, 0.03, 0, w, 0.03, 0.9, F[2]);
}

/** What she falls through on a road that only goes down: two coils and a ring, joined from chunk to chunk. */
export function shaft(b, pal, rank) {
  const R = 15, F = pal.facades, n = 24;
  for (const turn of [0, Math.PI]) {
    b.hose('gloss', Array.from({ length: n + 1 }, (_, i) => {
      const a = turn + (i / n) * Math.PI * 2;
      return [Math.cos(a) * R, 3 + Math.sin(a) * R, -(i / n) * CHUNK_LEN];
    }), 0.5, 7, turn ? F[0] : F[3]);
  }
  hoop(b, 0, 3, -24, R * 1.15, 0.6, F[rank % 4], { up: true, joints: 8, seg: 7, n: 32, core: 'emissive' });
}
