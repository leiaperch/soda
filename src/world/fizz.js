import * as THREE from 'three';
import { sodaUniforms } from '../render/soda.js';

const BUBBLES = 70;
/** Bubbles live in a box that travels with her. */
const BOX = { half: 13, clear: 4.6, ahead: 58, behind: 8, top: 11 };

/** Idle rate of the drink, and how much of her speed it takes up. */
const FIZZ_BASE = 0.55;
const FIZZ_PER_SPEED = 0.075;

const wantsStill = () => typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

function ball(segments, rings, color) {
  const g = new THREE.SphereGeometry(1, segments, rings).toNonIndexed();
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  g.setAttribute('color', new THREE.Float32BufferAttribute(
    Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]), 3));
  return g;
}

function pool(scene, geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

/**
 * The drink reacts to the run: bubbles climb faster the faster she goes. Shown only in zones flagged `soda`.
 */
export class Fizz {
  #m = new THREE.Matrix4();

  constructor(scene, materials) {
    this.bubbles = pool(scene, ball(12, 8, '#ffe3f4'), materials.bubble, BUBBLES);
    this.still = wantsStill();
    this.on = false;
    this.rise = Array.from({ length: BUBBLES }, (_, i) => this.#seed({}, i / BUBBLES));
  }

  setZone(zone) {
    this.on = !!zone.props.soda;
    this.bubbles.visible = this.on && !this.still;
  }

  /** `z` is stored as a distance ahead of her, `t` in 0..1 along that distance. */
  #seed(p, t = Math.random()) {
    const side = Math.random() < 0.5 ? -1 : 1;
    p.x = side * (BOX.clear + Math.random() * (BOX.half - BOX.clear));
    p.y = -1 + Math.random() * BOX.top;
    p.z = null;
    p.t = t;
    p.r = 0.07 + Math.random() ** 2 * 0.34;
    p.phase = Math.random() * 6.28;
    return p;
  }

  update(dt, player, speed) {
    if (!this.on) return;
    const rate = FIZZ_BASE + speed * FIZZ_PER_SPEED;
    sodaUniforms.uFizz.value = (sodaUniforms.uFizz.value + dt * (this.still ? FIZZ_BASE : rate)) % 1000;
    if (!this.still) this.#updateBubbles(dt, player, rate);
  }

  #updateBubbles(dt, player, rate) {
    const span = BOX.ahead + BOX.behind;
    this.rise.forEach((p, i) => {
      if (p.z === null || p.z > player.z + BOX.behind) p.z = player.z - (p.t === undefined ? 1 : p.t) * span;
      p.t = 1 - Math.random() * 0.15;
      p.y += dt * rate * (0.7 + p.r * 1.6);
      if (p.y > BOX.top) p.y = -1.1;
      p.phase += dt * 2;
      const wobble = Math.sin(p.phase) * 0.12;
      this.bubbles.setMatrixAt(i, this.#m.makeScale(p.r, p.r, p.r).setPosition(p.x + wobble, p.y, p.z));
    });
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
}
