import * as THREE from 'three';

/**
 * Prop generators. Everything is emitted straight into the shared Builder
 * buckets, so an entire city block still costs four draw calls.
 *
 * Every generator takes a resolved zone palette (`pal`) rather than reaching
 * for a global one: that indirection is the whole reason The Shore and The
 * Market can reuse the same code and not look like the same place.
 * `side` is -1 for the left kerb, +1 for the right, so the road-facing
 * direction is always `-side`.
 */

const WHITE = new THREE.Color('#fff6ea');
const _c = new THREE.Color();
const shade = (color, mul) => _c.copy(color).multiplyScalar(mul).clone();

export function resolvePalette(zone) {
  const c = zone.colors;
  return {
    road: new THREE.Color(c.road),
    kerb: new THREE.Color(c.kerb),
    deck: new THREE.Color(c.deck),
    edge: new THREE.Color(c.edge),
    lane: new THREE.Color(c.lane),
    accent: new THREE.Color(c.accent),
    accentGlow: new THREE.Color(c.accentGlow),
    chrome: WHITE.clone(),
    facades: zone.facades.map((h) => new THREE.Color(h)),
    archTints: zone.props.archTint.map((h) => new THREE.Color(h)),
  };
}

/**
 * Conveyor belt for The Foundry. Colour and chevron direction carry the whole
 * message: green pointing forward pushes you, red pointing back drags you.
 * There is no other cue, so the two must never look alike.
 */
export function conveyor(b, pal, x, from, to, dir) {
  const len = to - from;
  const mid = -(from + len / 2);
  const tint = dir > 0 ? new THREE.Color('#6fe08a') : new THREE.Color('#ff4a3a');

  b.box('toon', x, 0.02, mid, 2.5, 0.16, len, shade(pal.road, 1.6));
  for (const s of [-1, 1]) {
    b.box('chrome', x + s * 1.28, 0.02, mid, 0.24, 0.3, len, shade(pal.chrome, 0.8));
  }
  // Drive rollers at each end.
  //
  // Boxes, not cylinders. `Builder.at()` only rotates around Y, so the cyl()
  // this used to use stood on end: every belt had a 2.4 m chrome post planted
  // at each end, right in the lane, that you walked straight through.
  for (const z of [from + 0.5, to - 0.5]) {
    b.box('chrome', x, 0.06, -z, 2.4, 0.34, 0.44, shade(pal.chrome, 0.9));
    b.box('chrome', x, 0.06, -z, 2.5, 0.2, 0.28, shade(pal.chrome, 1.0));
  }
  for (let z = from + 1.5; z < to - 0.5; z += 2.2) {
    // a chevron: two bars meeting at a point, apex in the direction of travel
    for (const s of [-1, 1]) {
      b.at(x + s * 0.62, 0.19, -z, -s * 0.72 * dir);
      b.box('emissive', 0, 0, 0, 0.34, 0.03, 1.7, shade(tint, 0.85));
      b.pop();
    }
  }
}
