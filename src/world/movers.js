import { Builder, disposeGroup } from '../core/builder.js';
import { resolvePalette } from './props.js';
import { FLOOR_Y, LANE_X } from './layout.js';
import { crate, floodWater } from './soda/mechanics.js';

/**
 * Length of a drifting crate, along the road. It is moored to the far lip: any
 * jump long enough to reach it is safe, however fast she is going.
 */
export const RAFT_LEN = 17;
const RAFT_SWAY = 0.45;
/** Metres of road a flood covers. */
export const FLOOD_LEN = 14;
/** Seconds the water takes to come up, and when it starts. */
const FLOOD_START = 2.1;
const FLOOD_RISE = 1.1;
const FLOOD_SUNK = -1.3;

/** Where a crate is across the road. The mesh and the footing both read it. */
export function raftX(f, lane, time) {
  return LANE_X[lane] + Math.sin(time * 1.1 + f.startZ + lane * 2) * RAFT_SWAY;
}

/** Copies of one model, handed out each frame to whatever is near. */
class Pool {
  constructor(scene, materials, max) {
    this.scene = scene;
    this.materials = materials;
    this.max = max;
    this.meshes = [];
  }

  build(zone, draw) {
    this.dispose();
    if (!draw) return;
    const b = new Builder({ outward: true });
    draw(b, resolvePalette(zone));
    const proto = b.toGroup(this.materials);
    for (let i = 0; i < this.max; i++) {
      const m = i === 0 ? proto : proto.clone();
      m.visible = false;
      this.scene.add(m);
      this.meshes.push(m);
    }
  }

  /** @param {{x: number, y: number, z: number}[]} spots */
  place(spots) {
    this.meshes.forEach((m, i) => {
      const spot = spots[i];
      m.visible = !!spot;
      if (spot) m.position.set(spot.x, spot.y, spot.z);
    });
  }

  dispose() {
    for (const m of this.meshes) this.scene.remove(m);
    if (this.meshes.length) disposeGroup(this.meshes[0]);
    this.meshes.length = 0;
  }
}

/** THE DOCKS: crates afloat in the wide gaps. */
export class RaftPool extends Pool {
  constructor(scene, materials) { super(scene, materials, 8); }

  setZone(zone) { this.build(zone, zone.props.feature === 'gap' || zone.props.medley ? (b, pal) => crate(b, pal, RAFT_LEN) : null); }

  update(features, time) {
    this.place(features.filter((f) => f.rafts).flatMap((f) => f.rafts.map((lane) => ({
      x: raftX(f, lane, time),
      y: Math.sin(time * 1.7 + lane + f.startZ) * 0.05,
      z: f.endZ + RAFT_LEN / 2,
    }))));
  }
}

/** THE STACK: the soda that fills one road out of three. */
export class FloodPool extends Pool {
  constructor(scene, materials) { super(scene, materials, 4); }

  setZone(zone) { this.build(zone, zone.props.floors ? (b, pal) => floodWater(b, pal, FLOOD_LEN) : null); }

  update(features, playerZ, speed) {
    this.place(features.filter((f) => f.kind === 'flood').map((f) => {
      const away = (playerZ - f.startZ) / Math.max(1, speed);
      const level = Math.max(0, Math.min(1, (FLOOD_START - away) / FLOOD_RISE));
      return { x: 0, y: FLOOR_Y[f.floor] + FLOOD_SUNK * (1 - level), z: f.startZ, level };
    }).filter((spot) => spot.level > 0));
  }
}
