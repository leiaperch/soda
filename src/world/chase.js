import * as THREE from 'three';
import { Builder, disposeGroup } from '../core/builder.js';
import { resolvePalette } from './props.js';
import { ROAD_HALF } from './layout.js';

/** Metres between her and the crash. */
const CHASE = {
  start: 40,
  max: 46,
  closing: 2.3,       // per second, whatever she does
  perPoint: 1 / 42,   // metres won back per point of a trick
  stumble: 11,        // metres lost to a hit
  near: 13,           // where it is announced
  after: 36,          // where it starts again once it has bitten
};
const ARM = 34;
const FRAMES = 3;

/**
 * A crash that runs after her. It closes at a constant rate, tricks push it
 * back and hits let it in. The camera looks ahead, so it is drawn as two arms
 * that creep up both sides of the road: the further they reach past her, the
 * less is left.
 */
export class Chase {
  constructor(scene, materials) {
    this.scene = scene;
    this.materials = materials;
    this.frames = [];
    this.on = false;
    this.reset();
  }

  reset() {
    this.gap = CHASE.start;
    this.warned = false;
  }

  setZone(zone) {
    for (const g of this.frames) { this.scene.remove(g); disposeGroup(g); }
    this.frames = [];
    this.on = !!zone.props.chase;
    if (!this.on) return;
    const pal = resolvePalette(zone);
    const tones = [pal.facades[0], pal.facades[1], pal.facades[2], pal.facades[4], new THREE.Color('#0a0630')];
    for (let f = 0; f < FRAMES; f++) {
      const b = new Builder({ outward: true });
      let n = f * 7.3;
      const rnd = () => { n += 1; return (Math.sin(n * 127.1) * 43758.5453) % 1 * 0.5 + 0.5; };
      for (const side of [-1, 1]) {
        for (let i = 0; i < 64; i++) {
          // Thick at the back, a few loose pixels at the tip.
          const t = rnd() ** 0.8, k = 1 - t, size = 0.35 + k * (0.5 + rnd() * 1.6);
          const x = side * (ROAD_HALF + 0.9 + size / 2 + rnd() * (1 + k * 5)), y = -1 + rnd() * (1.5 + k * 10);
          const color = tones[Math.floor(rnd() * tones.length) % tones.length];
          b.box(i % 3 ? 'gloss' : 'emissive', x, y, -t * ARM, size * (1 + rnd() * 1.4), size * 0.7, size * 1.3, color);
        }
      }
      const g = b.toGroup(this.materials);
      g.visible = false;
      for (const m of g.children) m.frustumCulled = false;
      this.scene.add(g);
      this.frames.push(g);
    }
  }

  push(points) { this.gap = Math.min(CHASE.max, this.gap + points * CHASE.perPoint); }

  stumble() { this.gap -= CHASE.stumble; }

  /** @returns {'near'|'bite'|null} what just happened. */
  advance(dt) {
    this.gap -= CHASE.closing * dt;
    if (this.gap <= 0) {
      this.gap = CHASE.after;
      this.warned = false;
      return 'bite';
    }
    if (this.gap > CHASE.near * 1.5) this.warned = false;
    if (this.gap > CHASE.near || this.warned) return null;
    this.warned = true;
    return 'near';
  }

  update(playerZ, time) {
    if (!this.on) return;
    const shown = Math.floor(time * 10) % FRAMES;
    this.drawn = (this.drawn ?? this.gap) + (this.gap - (this.drawn ?? this.gap)) * 0.12;
    this.frames.forEach((g, i) => {
      g.visible = i === shown;
      g.position.set(Math.sin(time * 61) * 0.12, 0, playerZ + this.drawn);
    });
  }
}
