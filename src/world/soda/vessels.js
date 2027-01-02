import * as THREE from 'three';

/**
 * The vessels every zone is dressed with. Each solid is a profile turned, swept
 * or inflated by a Builder created with `outward: true`.
 */

const _c = new THREE.Color();
export const shade = (color, m) => _c.copy(color).multiplyScalar(m).clone();
export const WHITE = new THREE.Color('#eef4ff');
export const FOAM = new THREE.Color('#dfeaff');

export const LAKE_Y = -1.15;

// ---------- tubes and joints -------------------------------------------------

/** A polished joint around a run of points, centred on point `i`. */
export function collar(b, pts, i, r, len, color = WHITE, seg = 8) {
  const p = pts[i], o = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)];
  const d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], n = Math.hypot(...d) || 1;
  const along = (k) => p.map((v, a) => v + (d[a] / n) * len * k);
  b.hose('chrome', [along(-0.5), along(-0.4), along(0.4), along(0.5)], (t) => (t > 0.1 && t < 0.9 ? r : r * 0.84), seg, color);
}

/**
 * A clear coloured pipe over a polished core, jointed in chrome.
 * @param {object} [o]
 * @param {string} [o.core] - `chrome`, or `emissive` for a lit pipe.
 */
export function tube(b, pts, r, seg, color, { joints = 5, core = 'chrome', closed = false } = {}) {
  b.hose('gel', pts, r, seg, color);
  b.hose(core, pts, r * (core === 'chrome' ? 0.5 : 0.3), 5, core === 'chrome' ? shade(color, 1).lerp(WHITE, 0.35) : color);
  const last = pts.length - 1;
  for (let j = 0; j < joints; j++) collar(b, pts, Math.round((j / (closed ? joints : Math.max(1, joints - 1))) * last), r * 1.15, r * 1.2);
}

// ---------- bottles, cans, straws -------------------------------------------

/**
 * Straight long-neck with two inflated rings at the foot, `[radius, height]` as
 * fractions of its height. Kept away from any waisted "contour" profile: that
 * shape is a registered trademark.
 */
const BOTTLE = [
  [0, 0.012], [0.09, 0], [0.128, 0.008], [0.142, 0.04], [0.141, 0.075], [0.126, 0.1],
  [0.141, 0.125], [0.142, 0.16], [0.141, 0.195], [0.126, 0.22], [0.139, 0.245], [0.14, 0.3],
  [0.14, 0.52], [0.138, 0.58], [0.122, 0.645], [0.088, 0.7], [0.058, 0.755], [0.047, 0.82],
  [0.046, 0.945],
];

/** Radius of the bottle at a height, both as fractions. */
function bottleRadius(h) {
  for (let i = 2; i < BOTTLE.length; i++) {
    if (h <= BOTTLE[i][1]) {
      const [r0, h0] = BOTTLE[i - 1], [r1, h1] = BOTTLE[i];
      return r0 + (r1 - r0) * ((h - h0) / ((h1 - h0) || 1));
    }
  }
  return BOTTLE[BOTTLE.length - 1][0];
}

const CAP_TEETH = 21;
const crimp = (from, to, depth) => (h, a) => {
  const k = THREE.MathUtils.clamp((h - to) / (from - to), 0, 1);
  return 1 + Math.cos(a * CAP_TEETH) * depth * k;
};

/** An anodised crown cap, teeth down, its lowest point at `y`. */
export function crownCap(b, x, y, z, r, color, seg = CAP_TEETH * 4) {
  const h = r * 0.42;
  b.lathe('chrome', x, y, z, [
    [r * 1.04, 0], [r * 1.0, h * 0.25], [r * 0.93, h * 0.62], [r * 0.86, h * 0.86],
    [r * 0.74, h * 0.98], [r * 0.4, h * 1.04], [0, h * 1.05],
  ], seg, color, { flute: crimp(0, h * 0.8, 0.055) });
  b.lathe('chrome', x, y, z, [[0, h * 0.5], [r * 0.9, h * 0.45], [r * 1.0, 0.01]], CAP_TEETH, shade(color, 0.6));
}

/**
 * A bottle of `flavour`, filled to `fill` of its height.
 * @param {number} seg - sides; far ones need fewer.
 */
export function bottle(b, x, y, z, H, flavour, { fill = 0.72, cap, label = WHITE, seg = 18, shell = true } = {}) {
  const wall = 0.93;
  const wet = [[0, 0.02]];
  for (const [r, h] of BOTTLE.slice(1)) if (h < fill) wet.push([r * wall, Math.max(h, 0.02)]);
  const top = bottleRadius(fill) * wall;
  wet.push([top, fill], [top, fill], [0, fill]);
  const metres = ([r, h]) => [r * H, h * H];
  b.lathe('soda', x, y, z, wet.map(metres), seg, flavour, { level: fill * H });
  const glass = shade(flavour, 1.0).lerp(WHITE, 0.45);
  if (shell) b.lathe('gel', x, y, z, BOTTLE.map(metres), seg, glass);
  // Too far for transparency to read: the empty neck is simply pale.
  else b.lathe('gloss', x, y, z, [[top, fill], ...BOTTLE.filter(([, h]) => h > fill)].map(metres), seg, glass);

  // The label sits on the waist, a hair proud of the glass.
  const band = [0.33, 0.35, 0.39, 0.43, 0.47, 0.49].map((h) => [bottleRadius(h) * 1.012 * H, h * H]);
  b.lathe('chrome', x, y, z, band, seg, label, {
    paint: (h) => (h < 0.35 * H || h > 0.47 * H ? shade(flavour, 1.1) : label),
  });
  if (cap) crownCap(b, x, y + H * 0.93, z, H * 0.064, cap, seg);
}

/** Sides of a can's painted wall. */
const CAN_SEG = 24;

/** A drinks can, standing. `h` is its height; the radius follows from it. */
export function can(b, x, y, z, h, color, { stripe = WHITE, seg = 16, axis = 'y', r = h * 0.27, skin = 'chrome' } = {}) {
  // The livery is one tilted orbit: a plane cut through the wall, no wave.
  const orbit = (at) => (a) => h * (at + 0.13 * Math.sin(a + 0.6));
  const bottom = () => h * 0.09, top = () => h * 0.89;
  for (const [key, from, to, tone] of [[skin, bottom, orbit(0.42), color], [skin, orbit(0.42), orbit(0.56), stripe],
    [skin, orbit(0.56), top, color]]) {
    b.sheet(key, [from, to].map((edge) => Array.from({ length: CAN_SEG + 1 }, (_, i) => {
      const a = (i / CAN_SEG) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), v = edge(a);
      return axis === 'x'
        ? [[x + v, y - ca * r, z + sa * r], [0, -ca, sa], tone]
        : [[x + ca * r, y + v, z + sa * r], [ca, 0, sa], tone];
    })));
  }
  b.lathe('gloss', x, y, z, [[0, h * 0.03], [r * 0.7, 0], [r * 0.78, 0], [r, h * 0.09]], seg, WHITE, { axis });
  b.lathe('chrome', x, y, z, [
    [r, h * 0.89], [r * 0.84, h * 0.97], [r * 0.84, h], [r * 0.76, h], [r * 0.74, h * 0.965], [0, h * 0.965],
  ], seg, WHITE, { axis });
}

/** A bendy straw with a film of colour on it; `c` is its bellows. */
export function straw(b, x, y, z, reach, r, lean, a, c) {
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([x + lean * 0.12 * reach * (i / 10), y + reach * 0.7 * (i / 10), z]);
  const [ex, ey] = pts[10];
  for (let i = 1; i <= 7; i++) {
    const t = (i / 7) * 1.15;
    pts.push([ex + lean * (1 - Math.cos(t)) * reach * 0.16, ey + Math.sin(t) * reach * 0.16, z]);
  }
  const [fx, fy] = pts[17];
  for (let i = 1; i <= 4; i++) pts.push([fx + lean * reach * 0.055 * i, fy + reach * 0.025 * i, z]);
  b.hose('pearl', pts, r, 9, a);
  for (const i of [11, 13, 15]) collar(b, pts, i, r * 1.25, r * 0.7, c, 8);
}

// ---------- afloat ----------------------------------------------------------

/** Beads of quicksilver on the drink: one large, its neighbours smaller. */
export function foamRaft(b, rng, x, z, size) {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(0, 1);
    const d = i === 0 ? 0 : size * 0.72;
    const s = size * (i === 0 ? 1.25 : rng.range(0.6, 0.95));
    b.puff('chrome', x + Math.cos(a) * d, LAKE_Y, z + Math.sin(a) * d, s * 1.4, s * 0.62, s * 1.4, FOAM,
      { square: 1, nu: 12, nv: 6 });
  }
}

export function iceCube(b, rng, x, z, s) {
  b.at(x, LAKE_Y + s * 0.12, z, rng.range(0, 1.5));
  b.puff('gel', 0, 0, 0, s, s, s, new THREE.Color('#bfe9ff'), { square: 0.28, nu: 12, nv: 6 });
  b.puff('chrome', 0, 0, 0, s * 0.44, s * 0.44, s * 0.44, WHITE, { square: 1, nu: 9, nv: 6 });
  b.pop();
}

/** A clear arch over the road, lit from inside. */
export function neonArch(b, z, half, color, { rise = 1.12, r = 0.6, joints = 7, pow = 1 } = {}) {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * Math.PI;
    return [Math.cos(t) * half, LAKE_Y + Math.sin(t) ** pow * half * rise, z];
  });
  tube(b, pts, r, 11, color, { joints, core: 'emissive' });
  return pts;
}

// ---------- any vessel ------------------------------------------------------

const lerpAt = (profile, h) => {
  for (let i = 1; i < profile.length; i++) {
    const [r0, h0] = profile[i - 1], [r1, h1] = profile[i];
    if (h <= h1) return r0 + (r1 - r0) * ((h - h0) / ((h1 - h0) || 1));
  }
  return profile[profile.length - 1][0];
};

/**
 * Clear vessels as `[radius, height]`, in fractions of their height.
 * @type {Record<string, number[][]>}
 */
export const PROFILES = {
  tumbler: [[0, 0.03], [0.15, 0], [0.19, 0.01], [0.2, 0.05], [0.205, 0.12], [0.235, 0.5], [0.27, 0.97], [0.262, 1]],
  jar: [[0, 0.02], [0.34, 0.02], [0.36, 0.05], [0.36, 0.84], [0.34, 0.88]],
  siphon: [[0, 0.02], [0.17, 0], [0.2, 0.02], [0.21, 0.08], [0.205, 0.45], [0.18, 0.58], [0.12, 0.68], [0.075, 0.74],
    [0.07, 0.8]],
  flask: [[0, 0.01], [0.12, 0.01], [0.24, 0.06], [0.33, 0.17], [0.36, 0.3], [0.33, 0.44], [0.23, 0.56], [0.12, 0.64],
    [0.085, 0.7], [0.08, 0.92], [0.1, 0.95]],
  pitcher: [[0, 0.03], [0.22, 0], [0.27, 0.03], [0.3, 0.14], [0.3, 0.36], [0.25, 0.6], [0.2, 0.78], [0.21, 0.92],
    [0.24, 1]],
  tube: [[0, 0], [0.09, 0.02], [0.12, 0.09], [0.12, 0.93], [0.14, 0.96]],
  coupe: [[0, 0], [0.2, 0.005], [0.2, 0.025], [0.04, 0.05], [0.032, 0.1], [0.032, 0.36], [0.07, 0.42], [0.2, 0.5],
    [0.27, 0.62], [0.29, 0.8], [0.27, 1]],
};

/**
 * A clear vessel of `flavour`. `far` drops the transparency, for the skyline.
 * @param {number[][]} profile - one of PROFILES.
 */
export function vessel(b, x, y, z, H, profile, flavour, { fill = 0.7, seg = 18, far = false, glass } = {}) {
  const metres = ([r, h]) => [r * H, h * H];
  const top = lerpAt(profile, fill) * 0.93;
  const wet = [[0, 0.03]];
  for (const [r, h] of profile.slice(1)) if (h < fill) wet.push([r * 0.93, Math.max(h, 0.03)]);
  wet.push([top, fill], [top, fill], [0, fill]);
  b.lathe('soda', x, y, z, wet.map(metres), seg, flavour, { level: fill * H });
  const tone = glass || shade(flavour, 1).lerp(WHITE, 0.5);
  if (far) b.lathe('gloss', x, y, z, [[top, fill], ...profile.filter(([, h]) => h > fill)].map(metres), seg, tone);
  else b.lathe('gel', x, y, z, profile.map(metres), seg, tone);
}

const ballProfile = (r, n, from = -1, to = 1) => Array.from({ length: n + 1 }, (_, i) => {
  const v = (from + (to - from) * (i / n)) * Math.PI / 2;
  return [Math.max(0, Math.cos(v) * r), Math.sin(v) * r];
});

/** An anodised sphere centred on x/y/z; a second colour belts it with an orbit. */
export function ball(b, x, y, z, r, colors, { n = 8, key = 'pearl', seg = 14 } = {}) {
  b.lathe(key, x, y, z, ballProfile(r, n), seg, colors[0]);
  if (colors.length > 1) {
    const pts = Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2;
      return [x + Math.cos(a) * r * 1.42, y + Math.sin(a + 0.5) * r * 0.42, z + Math.sin(a) * r * 1.42];
    });
    b.hose('chrome', pts, r * 0.07, 6, colors[1]);
  }
}

/** Closed ring of points, in the ground plane or standing across the road. */
export const circle = (x, y, z, R, { up = false, n = 32, sy = 1 } = {}) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return up ? [x + Math.cos(a) * R, y + Math.sin(a) * R * sy, z] : [x + Math.cos(a) * R, y, z + Math.sin(a) * R];
});

/** A clear ring over a polished core. `up` stands it across the road. */
export function hoop(b, x, y, z, R, r, color, { up = false, joints = 4, seg = 8, n = 24, core = 'chrome' } = {}) {
  tube(b, circle(x, y, z, R, { up, n }), r, seg, color, { joints, core, closed: true });
}

/** A mirrored disc facing the road, clear hub and tinted rim. `half` keeps the top. */
export function disc(b, x, y, z, R, rim, { half = false, d = R * 0.06, seg = 36 } = {}) {
  const sweep = half ? Math.PI : Math.PI * 2, n = half ? seg / 2 : seg;
  const arc = (r, dz, nr, nz, c) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * sweep, ca = Math.cos(a), sa = Math.sin(a);
    // Two opposed wedges lean out of flat, so the film fans across the grooves.
    const fan = nr ? 0 : 0.55 * Math.cos(2 * a + 0.9) ** 3;
    return [[x + ca * r, y + sa * r, z + dz], [ca * nr + fan, sa * nr + fan * 0.6, nz], c];
  });
  for (const f of [1, -1]) {
    b.sheet('pearl', [0.95, 0.4].map((k) => arc(R * k, d * 0.5 * f, 0, f, WHITE)));
    b.sheet('chrome', [arc(R * 0.4, d * 0.52 * f, 0, f, rim), arc(R * 0.31, d * 0.52 * f, 0, f, rim)]);
    b.sheet('gel', [arc(R * 0.3, d * 0.4 * f, 0, f, WHITE), arc(R * 0.14, d * 0.4 * f, 0, f, WHITE)]);
    b.sheet('gloss', [arc(R, 0, 1, 0, rim), arc(R * 0.985, d * 0.5 * f, 0.7, 0.7 * f, rim), arc(R * 0.94, d * 0.5 * f, 0, f, rim)]);
  }
}

/** A clear lamp on a chrome mast, its canopy tip at `y + h`. */
export function lamp(b, x, y, z, h, R, color) {
  const top = y + h, H = R * 0.5;
  b.lathe('chrome', x, y, z, [[0.05 * R + 0.02, 0], [0.04 * R + 0.02, h - H]], 8, WHITE);
  b.lathe('gel', x, top - H, z, [[R, 0], [R * 0.93, H * 0.36], [R * 0.7, H * 0.7], [R * 0.36, H * 0.93], [0, H]], 20, color);
  b.hose('chrome', circle(x, top - H, z, R, { n: 22 }), R * 0.05, 6, WHITE);
  b.puff('emissive', x, top - H * 0.55, z, R * 0.6, R * 0.34, R * 0.6, shade(color, 0.95), { square: 1, nu: 10, nv: 6 });
}

/** A mint leaf growing from x/y/z towards `a`, arched, with a raised midrib. */
export function leaf(b, x, y, z, len, a, lift, color) {
  const wide = len * 0.3, N = 6;
  const ca = Math.cos(a), sa = Math.sin(a);
  const rows = [];
  for (let j = 0; j <= N; j++) {
    const t = j / N;
    const out = Math.sin(Math.PI * t ** 0.75) * wide * (1 + (j % 2 ? 0.07 : -0.04));
    const run = len * t * Math.cos(lift * (1 - t * 0.5)), up = len * t * Math.sin(lift) * (1 - t * 0.45);
    rows.push([-1, 0, 1].map((s) => {
      const c = s === 0 ? shade(color, 1.35) : shade(color, 1 - 0.18 * Math.abs(s));
      return [[x + ca * run - sa * out * s, y + up + Math.abs(s) * out * 0.35 + (s === 0 ? 0.02 * len : 0),
        z + sa * run + ca * out * s], [sa * s * 0.4 - ca * 0.2, 1, -ca * s * 0.4 - sa * 0.2], c];
    }));
  }
  b.sheet('pearl', rows);
}

/**
 * A heart, blown full, standing on its point at `y`. `level` (0 to 1) fills it
 * with drink instead of painting it.
 */
export function heart(b, key, x, y, z, s, d, color, { nu = 28, nv = 8, level = null } = {}) {
  const outline = (u) => [16 * Math.sin(u) ** 3 / 32,
    (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u) + 17) / 29];
  const e = 1e-3;
  const rows = [];
  for (let j = 0; j <= nv; j++) {
    const v = -Math.PI / 2 + (j / nv) * Math.PI;
    const k = Math.cos(v) ** 0.62, dz = Math.sin(v);
    rows.push(Array.from({ length: nu + 1 }, (_, i) => {
      const u = -(i / nu) * Math.PI * 2;
      const [ox, oy] = outline(u), [px, py] = outline(u - e);
      const tx = px - ox, ty = py - oy, tl = Math.hypot(tx, ty) || 1;
      const hx = ox * k, hy = 0.56 + (oy - 0.56) * k;
      const cv = Math.cos(v);
      return [[x + hx * s, y + hy * s, z + dz * d / 2], [-ty / tl * cv, tx / tl * cv, dz * 1.1], color,
        level === null ? undefined : [hx * s, (hy - level) * s]];
    }));
  }
  b.sheet(key, rows);
}

/** A wax lamp: chrome foot and cap, wax rising through the drink. */
export function waxLamp(b, x, y, z, h, drink, wax, { seg = 18, foot = WHITE } = {}) {
  const r = h * 0.17;
  b.lathe('chrome', x, y, z, [[0, 0], [r * 1.02, 0], [r * 1.05, h * 0.02], [r * 0.62, h * 0.17], [r * 0.98, h * 0.32], [r * 0.98, h * 0.34]], seg, foot);
  const glass = [[r * 0.94, h * 0.33], [r * 0.98, h * 0.44], [r * 0.82, h * 0.66], [r * 0.56, h * 0.88]];
  b.lathe('gel', x, y, z, glass, seg, drink);
  for (const [dx, t, w, k] of [[0.1, 0.4, 0.62, 0.7], [-0.16, 0.53, 0.42, 1], [0.14, 0.64, 0.34, 1.2], [-0.05, 0.77, 0.26, 1.1]]) {
    b.puff('emissive', x + dx * r, y + h * t, z, r * w * 1.9, r * w * 1.9 * k, r * w * 1.9, shade(wax, 0.92), { square: 1, nu: 10, nv: 7 });
  }
  b.lathe('chrome', x, y, z, [[r * 0.58, h * 0.87], [r * 0.6, h * 0.89], [r * 0.4, h * 0.99], [0, h]], seg, foot);
}

/** A clear tumbler, optionally with its dome lid and straw. */
export function cup(b, x, y, z, h, drink, { lid = true, seg = 18, pipe } = {}) {
  const r = h * 0.24, R = h * 0.33;
  b.lathe('soda', x, y, z, [[0, 0.02], [r * 0.94, 0.02], [R * 0.9, h * 0.76], [R * 0.9, h * 0.76], [0, h * 0.76]], seg,
    drink, { level: h * 0.76 });
  b.lathe('gel', x, y, z, [[r, 0], [R, h * 0.84]], seg, WHITE);
  b.lathe('chrome', x, y, z, [[r * 1.02, 0], [r * 1.08, h * 0.02], [r * 1.1, h * 0.07], [r * 1.02, h * 0.09]], seg, WHITE);
  b.lathe('chrome', x, y, z, [[R, h * 0.83], [R * 1.07, h * 0.835], [R * 1.08, h * 0.87], [R * 0.98, h * 0.885]], seg, WHITE);
  if (lid) {
    b.lathe('gel', x, y, z, [[R * 0.98, h * 0.885], [R * 0.92, h * 0.98], [R * 0.68, h * 1.07], [R * 0.2, h * 1.1]], seg, WHITE);
  }
  if (pipe) {
    b.hose('pearl', [[x, y + h * 0.7, z], [x + h * 0.03, y + h * 1.15, z], [x + h * 0.06, y + h * 1.36, z],
      [x + h * 0.14, y + h * 1.42, z], [x + h * 0.26, y + h * 1.45, z]], h * 0.035, 8, pipe);
  }
}

/** A keg on its end: two rolling hoops, dished ends, a lit porthole of drink.
 * Sixteen sides or fewer means it is seen from afar: one piece, no porthole. */
export function keg(b, x, y, z, h, color, drink, { seg = 20 } = {}) {
  const r = h * 0.34;
  if (seg <= 16) {
    b.lathe('chrome', x, y, z, [[r * 0.84, 0], [r, h * 0.12], [r, h * 0.3], [r * 1.08, h * 0.34], [r, h * 0.38], [r, h * 0.62],
      [r * 1.08, h * 0.66], [r, h * 0.7], [r, h * 0.88], [r * 0.84, h], [0, h * 0.96]], Math.min(seg, 12), color,
    { paint: (v) => ((v > h * 0.32 && v < h * 0.36) || (v > h * 0.64 && v < h * 0.68) ? WHITE : color) });
    return;
  }
  b.lathe('chrome', x, y, z, [[r * 0.84, h * 0.05], [r * 0.96, h * 0.09], [r, h * 0.16], [r, h * 0.3], [r * 1.07, h * 0.325],
    [r * 1.07, h * 0.355], [r, h * 0.38], [r, h * 0.62], [r * 1.07, h * 0.645], [r * 1.07, h * 0.675], [r, h * 0.7],
    [r, h * 0.84], [r * 0.96, h * 0.91], [r * 0.84, h * 0.95]], seg, color);
  for (const [a0, a1] of [[0, 0.08], [0.92, 1]]) {
    b.lathe('chrome', x, y, z, [[r * 0.8, h * a0], [r * 0.9, h * a0], [r * 0.9, h * a1], [r * 0.8, h * a1]], seg, WHITE);
  }
  b.lathe('chrome', x, y, z, [[r * 0.82, h * 0.94], [r * 0.3, h * 0.96], [r * 0.24, h * 1.0], [0, h * 1.0]], seg, WHITE);
  b.at(x, y + h * 0.5, z, -Math.PI / 2);
  b.lathe('soda', 0, 0, 0, [[r * 0.42, r * 0.92], [r * 0.4, r * 1.02], [0, r * 1.08]], 18, drink, { axis: 'x', level: r * 2.6 });
  b.lathe('chrome', 0, 0, 0, [[r * 0.42, r * 0.9], [r * 0.56, r * 0.92], [r * 0.54, r * 1.08], [r * 0.42, r * 1.08]], 18, WHITE,
    { axis: 'x' });
  b.pop();
}

/** A foil balloon, knot at `y`. A second colour belts it with a clear ring. */
export function balloon(b, x, y, z, r, colors, { tail = 0, seg = 16 } = {}) {
  const H = r * 2.35;
  b.lathe(colors.length > 1 ? 'pearl' : 'chrome', x, y, z, [[r * 0.07, 0], [r * 0.3, H * 0.09], [r * 0.66, H * 0.24], [r * 0.93, H * 0.44],
    [r, H * 0.6], [r * 0.9, H * 0.79], [r * 0.6, H * 0.93], [r * 0.28, H * 0.99], [0, H]], seg, colors[0]);
  if (colors.length > 1) b.hose('chrome', circle(x, y + H * 0.5, z, r * 1.02, { n: 20 }), r * 0.05, 6, colors[1]);
  if (tail) b.hose('chrome', [[x, y, z], [x + 0.1, y - tail * 0.4, z], [x - 0.08, y - tail * 0.75, z], [x, y - tail, z]], 0.035, 5, WHITE);
}

/** A cocktail shaker, cap on. */
export function shaker(b, x, y, z, h, color, band, { seg = 20 } = {}) {
  const r = h * 0.2;
  b.lathe('chrome', x, y, z, [[0, 0], [r * 0.78, 0], [r * 0.84, h * 0.02], [r, h * 0.5], [r * 1.03, h * 0.56],
    [r * 1.03, h * 0.56], [r * 1.06, h * 0.57], [r * 1.06, h * 0.62], [r * 1.0, h * 0.63], [r * 0.94, h * 0.7],
    [r * 0.7, h * 0.79], [r * 0.5, h * 0.83], [r * 0.5, h * 0.83], [r * 0.52, h * 0.84], [r * 0.5, h * 0.95],
    [r * 0.36, h * 0.99], [0, h]], seg, color,
  { paint: (v) => (v > h * 0.55 && v < h * 0.625 ? band : v > h * 0.83 ? band : color) });
}

/** A plasma globe on a chrome foot: arcs from the core to the glass. */
export function plasma(b, x, y, z, h, base, arc, turn = 0, { seg = 18, arcs = 7 } = {}) {
  const r = h * 0.3, cy = y + h * 0.68;
  b.lathe('chrome', x, y, z, [[0, 0], [h * 0.26, 0], [h * 0.27, h * 0.03], [h * 0.2, h * 0.08], [h * 0.15, h * 0.2],
    [h * 0.2, h * 0.34], [h * 0.24, h * 0.41], [h * 0.2, h * 0.43]], seg, base);
  b.lathe('gel', x, cy, z, ballProfile(r, 10), seg, base);
  b.puff('emissive', x, cy, z, r * 0.36, r * 0.36, r * 0.36, WHITE, { square: 1, nu: 8, nv: 6 });
  for (let i = 0; i < arcs; i++) {
    const a = i * 2.4 + turn, v = Math.sin(i * 1.9) * 0.9, cv = Math.cos(v);
    const pts = Array.from({ length: 6 }, (_, j) => {
      const t = 0.12 + (j / 5) * 0.84, bend = a + Math.sin(j * 2.3 + i) * 0.22 * t, k = v + Math.cos(j * 1.7 + i) * 0.16 * t;
      return [x + Math.cos(bend) * cv * r * t, cy + Math.sin(k) * r * t, z + Math.sin(bend) * cv * r * t];
    });
    b.hose('emissive', pts, (t) => r * 0.035 * (1.3 - t * 0.7), 4, arc);
  }
}

/** A one-piece monitor facing +z, feet on y = 0: clear coloured shell, dark tube, lit screen. */
export function monitor(b, w, h, d, body, screen, k = 0, { rows = 5 } = {}) {
  b.puff('gloss', 0, h * 0.52, -d * 0.12, w * 0.8, h * 0.72, d * 0.66, shade(body, 0.42), { square: 0.5, nu: 8, nv: 5 });
  b.puff('gel', 0, h * 0.54, 0, w, h * 0.92, d, body, { square: 0.42, nu: 14, nv: 7 });
  b.puff('chrome', 0, h * 0.57, d * 0.4, w * 0.84, h * 0.66, d * 0.24, WHITE, { square: 0.3, nu: 12, nv: 5 });
  b.puff('gloss', 0, h * 0.57, d * 0.47, w * 0.72, h * 0.54, d * 0.18, shade(screen, 0.12), { square: 0.3, nu: 12, nv: 5 });
  const z = d * 0.565;
  for (let r = 0; r < rows; r++) {
    const y = h * (0.4 + (0.34 * r) / (rows - 1)), len = 0.2 + 0.34 * Math.abs(Math.sin(k * 1.7 + r * 2.1));
    b.box('emissive', -w * 0.27 + (w * len) / 2, y, z, w * len, h * 0.035, 0.03, screen);
  }
  b.lathe('chrome', 0, 0, 0, [[0, 0.01], [w * 0.34, 0], [w * 0.36, h * 0.03], [w * 0.16, h * 0.1]], 16, WHITE);
  b.puff('emissive', w * 0.3, h * 0.17, d * 0.42, w * 0.05, w * 0.05, 0.08, screen, { square: 1, nu: 8, nv: 5 });
}

/** Clear cells of drink stacked between chrome plates, an orb on top. */
export function cellTower(b, x, y, z, R, n, colors, first, { seg = 16, taper = 0.4 } = {}) {
  let h = y;
  const levels = Math.max(2, Math.ceil(n * 0.6));
  for (let i = 0; i < levels; i++) {
    const r = R * (1 - (i / levels) * taper), H = R * 1.05, tone = colors[(first + i) % 4];
    b.lathe('chrome', x, h, z, [[r * 0.8, 0], [r * 1.06, H * 0.02], [r * 1.06, H * 0.12], [r * 0.8, H * 0.15]], seg, WHITE);
    b.lathe('soda', x, h + H * 0.15, z, [[r * 0.7, 0], [r * 0.7, H * 0.62], [0, H * 0.62]], seg, tone, { level: H * 0.62 });
    b.lathe('gel', x, h + H * 0.15, z, [[r * 0.96, 0], [r * 0.96, H * 0.85]], seg, tone);
    h += H;
  }
  b.lathe('chrome', x, h, z, [[R * 0.7, 0], [R * 0.72, R * 0.08], [R * 0.3, R * 0.16], [0, R * 0.18]], seg, WHITE);
  ball(b, x, h + R * 0.5, z, R * 0.32, [WHITE, colors[5]], { key: 'chrome' });
  return h + R * 0.82;
}

// ---------- grounds ---------------------------------------------------------

/** An open surface of drink over the whole chunk, sliced so it can follow hills. */
export function lake(b, color, len, { y = LAKE_Y, half = 130, from = -half, slices = 1 } = {}) {
  // In a shaft there is nothing under the road.
  if (b.dry) return;
  const rows = Array.from({ length: slices + 1 }, (_, j) => {
    const z = -(j / slices) * len;
    return [[[from, y, z], [0, 1, 0], color], [[half, y, z], [0, 1, 0], color]];
  });
  b.sheet('lake', rows);
}

/**
 * One lane between two depths: tinted plates in a chrome frame. `cell` is the
 * length of a plate, `dip` how far its joint sinks, `paint(k)` its colour.
 */
export function ribbon(b, x, from, to, { cell = 2.4, dip = 0.05, half = 1.17, paint, seam, y = 0, under = false, fine = true }) {
  const across = [[-half, -0.4, -1, 0.05], [-half + 0.1, -0.09, -0.75, 0.66], [-half + 0.3, -0.01, -0.22, 0.97],
    [0, 0.015, 0, 1], [half - 0.3, -0.01, 0.22, 0.97], [half - 0.1, -0.09, 0.75, 0.66], [half, -0.4, 1, 0.05]];
  if (under) across.push([half, -0.4, 0, -1], [-half, -0.4, 0, -1]);
  const count = Math.max(1, Math.round((to - from) / cell));
  const len = (to - from) / count;
  const steps = fine ? [0, 0.06, 0.2, 0.8, 0.94, 1] : [0, 0.12, 0.88, 1];
  for (let k = 0; k < count; k++) {
    const color = paint(k);
    b.sheet('pearl', steps.map((t) => {
      const swell = Math.sin(Math.PI * t) ** 0.45;
      const slope = t === 0 || t === 1 ? 0 : Math.cos(Math.PI * t) * (1 - swell * 0.6);
      const c = t === 0 || t === 1 ? seam : color;
      return across.map(([px, py, nx, ny]) => [
        [x + px * (0.965 + 0.035 * swell), y + py - (py > -0.3 ? dip * (1 - swell) : 0), -(from + (k + t) * len)],
        [nx, ny, slope * 0.8], c,
      ]);
    }));
  }
  const runs = Math.max(1, Math.ceil((to - from) / 4));
  for (const side of [-1, 1]) {
    const edge = Array.from({ length: runs + 1 }, (_, i) => [x + side * (half - 0.02), y - 0.05, -(from + ((to - from) * i) / runs)]);
    b.hose('chrome', edge, 0.055, 6, WHITE);
  }
  for (const [end, nz] of [[from, 1], [to, -1]]) {
    b.sheet('chrome', [[-half, half].map((px) => [[x + px, y - 0.05 - dip, -end], [0, 0, nz], seam]),
      [-half, half].map((px) => [[x + px, y - 0.4, -end], [0, 0, nz], seam])]);
  }
}

/** A clear pipe of drink along the road, with collars every `every` metres. */
export function pipeline(b, x, y, from, to, r, drink, { every = 8, collar = WHITE, glass, step = 3 } = {}) {
  const run = [];
  const n = Math.max(2, Math.ceil((to - from) / step));
  for (let i = 0; i <= n; i++) run.push([x, y, -(from + ((to - from) * i) / n)]);
  b.hose('gel', run, r, 12, glass || shade(drink, 1).lerp(WHITE, 0.4));
  b.hose('soda', run, r * 0.72, 8, drink);
  for (let z = from + every / 2; z < to; z += every) {
    b.hose('chrome', [[x, y, -z + 0.22], [x, y, -z + 0.18], [x, y, -z - 0.18], [x, y, -z - 0.22]],
      (t) => (t > 0.1 && t < 0.9 ? r * 1.2 : r * 0.95), 12, collar);
  }
}
