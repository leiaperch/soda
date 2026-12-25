import * as THREE from 'three';

/**
 * What she has to do, said the same way in all fifteen zones: a dark frame that
 * cuts out of any road, a light whose place gives the answer, and one colour
 * per verb. The colour is never alone: a low bar is jumped, a high bar with
 * arrows pointing down is slid under, a crossed-out panel is gone round.
 */
export const SIGNAL = {
  ink: new THREE.Color('#0e0a26'),
  jump: new THREE.Color('#e4ff1a'),
  slide: new THREE.Color('#12e6ff'),
  dodge: new THREE.Color('#ff1236'),
};

/** A stroke between two points of a plane facing her. */
function stroke(b, x0, y0, x1, y1, z, w, color) {
  const n = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / n * w / 2, py = (x1 - x0) / n * w / 2;
  b.quad('emissive', [x0 + px, y0 + py, z], [x0 - px, y0 - py, z], [x1 - px, y1 - py, z], [x1 + px, y1 + py, z], color);
}

/** A hurdle: the lit bar is the height to clear. */
function jumpSignal(b, x, z, s) {
  const front = z + s.d / 2 + 0.12, half = s.w / 2 + 0.06, top = s.base + s.h;
  for (const side of [-1, 1]) b.box('gloss', x + side * half, s.base, front, 0.15, s.h - 0.02, 0.18, SIGNAL.ink);
  b.box('gloss', x, top - 0.24, front, half * 2, 0.22, 0.12, SIGNAL.ink);
  b.box('emissive', x, top - 0.18, front + 0.075, half * 2 - 0.1, 0.1, 0.03, SIGNAL.jump);
  b.box('emissive', x, s.base + 0.02, front + 0.02, half * 2 - 0.1, 0.05, 0.12, SIGNAL.jump);
}

/** A doorway: lit posts, a lit lip, arrows pointing under it. */
function slideSignal(b, x, z, s) {
  const front = z + s.d / 2 + 0.12, half = s.w / 2 + 0.03;
  for (const side of [-1, 1]) {
    b.box('gloss', x + side * half, 0, front, 0.14, s.base + 0.5, 0.18, SIGNAL.ink);
    b.box('emissive', x + side * half, 0.1, front + 0.1, 0.05, s.base - 0.2, 0.03, SIGNAL.slide);
  }
  b.box('gloss', x, s.base, front, half * 2, 0.56, 0.14, SIGNAL.ink);
  b.box('emissive', x, s.base + 0.02, front + 0.085, half * 2 - 0.1, 0.1, 0.03, SIGNAL.slide);
  for (const dx of [-0.66, 0, 0.66]) {
    const y = s.base + 0.2, f = front + 0.09;
    stroke(b, x + dx - 0.2, y + 0.27, x + dx, y + 0.05, f, 0.1, SIGNAL.slide);
    stroke(b, x + dx, y + 0.05, x + dx + 0.2, y + 0.27, f, 0.1, SIGNAL.slide);
  }
}

/** A closed lane: lit from the ground to the top, crossed out. */
function dodgeSignal(b, x, z, s) {
  const front = z + s.d / 2 + 0.12, half = s.w / 2 + 0.02, y = s.h * 0.8;
  for (const side of [-1, 1]) {
    b.box('gloss', x + side * half, 0, front, 0.16, s.h + 0.3, 0.2, SIGNAL.ink);
    b.box('emissive', x + side * half, 0.1, front + 0.11, 0.06, s.h + 0.1, 0.03, SIGNAL.dodge);
  }
  b.box('gloss', x, s.h - 0.02, front, half * 2, 0.32, 0.14, SIGNAL.ink);
  b.box('emissive', x, s.h + 0.09, front + 0.085, half * 2 - 0.3, 0.1, 0.03, SIGNAL.dodge);
  b.box('gloss', x, y - 0.62, front + 0.16, 1.24, 1.24, 0.08, SIGNAL.ink);
  for (const k of [-1, 1]) stroke(b, x - 0.42, y - 0.42 * k, x + 0.42, y + 0.42 * k, front + 0.215 + k * 0.004, 0.2, SIGNAL.dodge);
}

/** A closed flight cell: lit on its four sides, crossed out. */
function cellSignal(b, x, z, s) {
  const front = z + s.d / 2 + 0.1, half = s.w / 2 - 0.02, y = s.base + s.h / 2;
  for (const k of [-1, 1]) {
    b.box('gloss', x + k * half, s.base + 0.02, front, 0.14, s.h - 0.04, 0.16, SIGNAL.ink);
    b.box('emissive', x + k * half, s.base + 0.08, front + 0.09, 0.05, s.h - 0.16, 0.03, SIGNAL.dodge);
    const edge = k < 0 ? s.base + 0.02 : s.base + s.h - 0.16;
    b.box('gloss', x, edge, front, half * 2, 0.14, 0.12, SIGNAL.ink);
    b.box('emissive', x, edge + 0.045, front + 0.075, half * 2 - 0.1, 0.05, 0.03, SIGNAL.dodge);
  }
  b.box('gloss', x, y - 0.31, front + 0.06, 0.62, 0.62, 0.08, SIGNAL.ink);
  for (const k of [-1, 1]) stroke(b, x - 0.2, y - 0.2 * k, x + 0.2, y + 0.2 * k, front + 0.115 + k * 0.004, 0.13, SIGNAL.dodge);
}

/** A wall over the whole road: arrows up, in the colour of the pad that clears it. */
function wallSignal(b, x, z, s, pal) {
  const front = z + s.d / 2 + 0.12, half = s.w / 2, y = s.h - 0.62;
  b.box('gloss', x, y, front, s.w, 0.62, 0.14, SIGNAL.ink);
  b.box('emissive', x, s.h - 0.1, front + 0.085, s.w, 0.07, 0.03, pal.accentGlow);
  for (const dx of [-0.62, 0, 0.62]) {
    stroke(b, x + dx - 0.24, y + 0.12, x + dx, y + 0.4, front + 0.09, 0.12, pal.accentGlow);
    stroke(b, x + dx, y + 0.4, x + dx + 0.24, y + 0.12, front + 0.09, 0.12, pal.accentGlow);
  }
  for (const k of [-1, 1]) b.box('gloss', x + k * (half - 0.06), 0, front, 0.12, s.h, 0.12, SIGNAL.ink);
}

export const SIGNALS = { barrier: jumpSignal, gate: slideSignal, block: dodgeSignal, panel: cellSignal, hedge: wallSignal };
