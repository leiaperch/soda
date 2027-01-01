import * as THREE from 'three';
import { LANE_X, ROAD_HALF } from '../layout.js';
import { WHITE, FOAM, lake, ribbon, pipeline, ball, circle, hoop, straw, PROFILES, vessel, foamRaft, LAKE_Y } from './vessels.js';
import { spansOf } from './docks.js';

/** THE FLUME. Tropical punch; its container is the cocktail coupe with a parasol. */

const DEEP = -8.5;
const BEAK = WHITE.clone().set('#ff7a00'), DUCK = WHITE.clone().set('#ffd800'), INK = WHITE.clone().set('#140f33');

/** A rubber duck facing her. */
function duck(b, x, y, z, s) {
  b.puff('gloss', x, y + s * 0.3, z, s * 1.25, s * 0.66, s * 1.0, DUCK, { square: 0.85, nu: 16, nv: 9 });
  b.puff('gloss', x, y + s * 0.78, z + s * 0.1, s * 0.64, s * 0.6, s * 0.6, DUCK, { square: 1, nu: 14, nv: 9 });
  b.puff('gloss', x, y + s * 0.72, z + s * 0.44, s * 0.34, s * 0.13, s * 0.26, BEAK, { square: 0.8, nu: 10, nv: 5 });
  for (const side of [-1, 1]) {
    b.puff('gloss', x + side * s * 0.16, y + s * 0.88, z + s * 0.36, s * 0.1, s * 0.12, s * 0.06, INK, { square: 1, nu: 8, nv: 5 });
    b.puff('gloss', x + side * s * 0.6, y + s * 0.36, z, s * 0.2, s * 0.4, s * 0.62, DUCK, { square: 0.9, nu: 10, nv: 6 });
  }
}

/** A paper parasol, open. */
function parasol(b, x, y, z, h, r, a, c) {
  b.hose('pearl', [[x, y, z], [x, y + h, z]], r * 0.04, 6, WHITE);
  const n = 12;
  for (let i = 0; i < n; i++) {
    b.sheet('gloss', [0, 0.55, 1].map((t) => [0, 1].map((k) => {
      const at = ((i + k) / n) * Math.PI * 2;
      return [[x + Math.cos(at) * r * t, y + h - t * t * r * 0.42, z + Math.sin(at) * r * t], [Math.cos(at) * 0.4, 1, Math.sin(at) * 0.4], i % 2 ? a : c];
    })));
  }
}

/** A closed slide winding down a mast. */
function spiral(b, x, y, z, h, R, color, mast, seg = 9) {
  const n = 44;
  b.lathe('chrome', x, y, z, [[R * 0.16, 0], [R * 0.12, h], [0, h * 1.02]], 10, mast);
  b.hose('gloss', Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * Math.PI * 5;
    return [x + Math.cos(a) * R, y + h * (0.96 - t * 0.9), z + Math.sin(a) * R];
  }), R * 0.24, seg, (t) => (Math.floor(t * 22) % 2 ? color : WHITE));
}

export const flume = {
  build(b, pal, rng, { L, features }) {
    const F = pal.facades;
    lake(b, pal.road, L, { y: DEEP, half: 200 });
    for (const [from, to] of spansOf(features, 'dive', L)) {
      for (const [i, x] of LANE_X.entries()) {
        ribbon(b, x, from, to, { cell: 2.4, half: 1.25, under: true, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
      }
      for (const s of [-1, 1]) pipeline(b, s * (ROAD_HALF - 0.6), 0, from, to, 0.42, pal.accent, { every: 6 });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [5, 22, 40] : [13, 31, 46];
      spiral(b, at(8.6), DEEP, -zs[0], 19, 3.6, F[k], F[5]);
      vessel(b, at(7.4), DEEP, -zs[1], 13, PROFILES.coupe, F[(k + 1) % 4], { fill: 0.86, seg: 22 });
      parasol(b, at(6.8), DEEP + 10, -zs[1], 6, 2.6, F[(k + 2) % 4], F[4]);
      straw(b, at(8.6), DEEP + 9, -zs[1], 6, 0.18, s, F[4], F[0]);
      duck(b, at(8), DEEP - 0.3, -zs[2], 4.6);
      for (const z of [9, 27, 36]) hoop(b, at(rng.range(4, 6)), DEEP + 0.2, -z, 1.5, 0.5, F[(z + k) % 4], { seg: 9, n: 20 });
      b.at(0, DEEP - LAKE_Y, 0);
      foamRaft(b, rng, at(5), -rng.range(6, 42), 2);
      b.pop();
      ball(b, at(4.6), rng.range(3, 6), -rng.range(16, 30), 0.9, [F[5], F[0]]);
      spiral(b, s * rng.range(32, 38), DEEP - 1, -rng.range(6, 18), 44, 9, F[(k + 2) % 4], F[4], 8);
      vessel(b, s * rng.range(52, 62), DEEP - 2, -rng.range(20, 40), 44, PROFILES.coupe, F[(k + 3) % 4], { fill: 0.86, seg: 14, far: true });
      parasol(b, s * rng.range(24, 28), DEEP, -rng.range(32, 42), 17, 8, F[(k + 1) % 4], F[4]);
    }
  },
  barriers: {
    /** A rubber duck. */
    duck(b, pal, x, z) {
      duck(b, x, 0, z, 0.94);
      for (const side of [-1, 1]) b.puff('gloss', x + side * 0.84, 0.14, z + 0.1, 0.5, 0.26, 0.6, FOAM, { square: 1, nu: 10, nv: 5 });
    },
  },
  blocks: {
    /** A stack of swim rings. */
    swimrings(b, pal, x, z) {
      const F = pal.facades;
      for (let i = 0; i < 6; i++) {
        const c = F[[0, 5, 1, 4, 2, 3][i]];
        b.hose('gloss', circle(x + Math.sin(i * 2) * 0.08, 0.3 + i * 0.54, z, 0.82, { n: 24 }), 0.29, 10, (t) => (Math.floor(t * 8) % 2 ? c : new THREE.Color(WHITE)));
      }
    },
  },
};
