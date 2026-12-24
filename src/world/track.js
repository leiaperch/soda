import * as THREE from 'three';
import { Builder, disposeGroup as disposeSwell } from '../core/builder.js';
import { swell as buildSwell, resolvePalette } from './props.js';
import { capperHead } from './plant.js';
import { CHUNK_LEN, LANE_X, buildChunk, pickPattern } from './chunks.js';
import { CellPool, RelayPool, FinishGate, PowerPool } from './pickups.js';
import { disposeGroup } from '../core/builder.js';
import { POWERUPS, POWER_KEYS } from '../game/powerups.js';
import { ZONES as ZONE_LIST } from './zones.js';

const VARIANTS = 10;      // pre-built chunk meshes, recycled forever
const ACTIVE = 8;         // slots alive at once (~380 units of visible road)
const RELAY_EVERY = 3;    // one checkpoint every three chunks (~144 m)
const POWER_EVERY = 4;    // one power-up every four chunks (~192 m)

/**
 * Checkpoint spacing is the real difficulty dial.
 *
 * A RELAY refills to full, so any drain-based mechanic is only as sharp as
 * the distance between them: at 144 m a doubled drain is something a player
 * can simply eat. A zone whose mechanic IS the charge economy has to push
 * them apart or the decision is decorative.
 */
function relayEvery(zone) {
  return (zone && zone.props.relayEvery) || RELAY_EVERY;
}

/**
 * Moving swell.
 *
 * A wave used to be baked into the chunk like a lamp post, which made it a
 * thing you drove at. A swell travels: it comes up behind you, overtakes and
 * passes under. That cannot be baked, so the geometry is built once and then
 * repositioned, and the wave carries its own z.
 *
 * The wave is deliberately only a little faster than the player. Too fast and
 * the moment of the jump is taken away from you entirely — the same failure as
 * a move that outranges its spacing, one axis over.
 */
/**
 * One step of a pastel rainbow, as a drop-in replacement for a zone's colours.
 *
 * Saturation is deliberately low and lightness high: at full saturation this
 * is a clown, and the brief has been bubblegum from the first line. The road
 * stays dark in every step, because the obstacles are read against it and a
 * pale road would swallow them.
 */
function pastelStep(i, n) {
  const hue = (i / n) * 360;
  // COMMAS. three.js parses `hsl(h, s%, l%)` and nothing else — the modern
  // comma-free CSS form silently fails to match its regex and leaves the colour
  // white. Every chunk in this zone was built from unparsed strings, which is
  // why the finale came out grey however hard the saturation was pushed.
  const h = (deg, sat, light) => `hsl(${Math.round((hue + deg) % 360)}, ${sat}%, ${light}%)`;
  // NEON, not pastel. The first version desaturated everything to avoid a
  // bloom blowout and produced grey — which is the failure it was trying to
  // avoid, arrived at from the other side. What blows out is LIGHTNESS, so
  // saturation goes to the ceiling and lightness is what stays in check: a
  // 95%-saturated colour at 52% lightness is vivid and bloom-safe, while the
  // same hue at 85% lightness is white however saturated you claim it is.
  return {
    colors: {
      road: h(0, 60, 10),
      kerb: h(24, 96, 62),
      deck: h(340, 78, 28),
      edge: h(160, 100, 52),
      lane: h(40, 96, 66),
      accent: h(0, 100, 60),
      accentGlow: h(200, 100, 54),
    },
    // Wide spread of lightness across the six, so a row of buildings has edges
    // against itself instead of merging into one mass.
    facades: [h(0, 92, 58), h(46, 88, 70), h(92, 90, 46), h(300, 94, 62), h(200, 90, 40), h(140, 86, 54)],
  };
}

/**
 * Capping heads. One cycle, every head on it, each offset by its own phase.
 *
 * `headY(phase, time)` is the single source of truth for where a head is, and
 * both the mesh and the collision read it. That is deliberate: a timing
 * mechanic where the drawn head and the lethal head can drift apart is not a
 * hard level, it is a broken one.
 */
export const PRESS_CYCLE = 1.85;   // seconds for a full up-down-up
export const PRESS_DOWN = 0.32;    // fraction of the cycle spent at the bottom
// 0.42 left 0.78 s of the 1.85 s cycle blocked. Passing needs a slide, and a
// slide is a commitment, so the open window has to be wide enough to choose
// when to spend it rather than mashing.
const PRESS_SLAM = 0.76;           // point of the open phase where the fall starts
const PRESS_WINDUP = 0.55;         // share of the fall spent rising first

export function headY(phase, time) {
  const t = (((time / PRESS_CYCLE) + phase) % 1 + 1) % 1;
  if (t < PRESS_DOWN) return 0.9;                       // down: the lane is shut
  const up = (t - PRESS_DOWN) / (1 - PRESS_DOWN);       // rises, hangs, slams
  if (up > PRESS_SLAM) {
    // Winds up a little, then drops: the wind-up is the tell.
    const k = (up - PRESS_SLAM) / (1 - PRESS_SLAM);
    return k < PRESS_WINDUP
      ? 4.1 + Math.sin((k / PRESS_WINDUP) * Math.PI * 0.5) * 0.35
      : 0.9 + 3.55 * (1 - ((k - PRESS_WINDUP) / (1 - PRESS_WINDUP)) ** 2);
  }
  return 0.9 + Math.sin(Math.min(1, up * 1.35) * Math.PI * 0.5) * 3.2;
}

class CapperPool {
  // Sized well above the most presses that can ever be in range at once. At 8
  // against a peak of 9, one press per chunk sometimes had NO head drawn while
  // its collision stayed live: an obstacle you cannot see and cannot learn.
  // The pool is cheap — a head is a handful of boxes — so it is oversized on
  // purpose rather than tuned to the observed maximum.
  constructor(scene, materials, max = 20) {
    this.scene = scene; this.materials = materials; this.max = max;
    this.meshes = []; this.proto = null;
  }

  setZone(zone) {
    this.dispose();
    if (zone.props.feature !== 'press') return;
    const b = new Builder({ outward: true });
    capperHead(b, resolvePalette(zone));
    this.proto = b.toGroup(this.materials);
    for (let i = 0; i < this.max; i++) {
      const m = i === 0 ? this.proto : this.proto.clone();
      m.visible = false;
      m.frustumCulled = false;
      this.scene.add(m);
      this.meshes.push(m);
    }
  }

  update(presses, playerZ, time) {
    // Nearest first, so that if the pool ever runs short again it is the far
    // ones that go undrawn — never the one she is about to reach.
    const sorted = presses.slice().sort((a, b) => Math.abs(a.z - playerZ) - Math.abs(b.z - playerZ));
    for (const [i, m] of this.meshes.entries()) {
      const f = sorted[i];
      m.visible = !!f;
      if (!f) continue;
      m.position.set(f.x, headY(f.phase, time), f.z);
    }
  }

  dispose() {
    for (const m of this.meshes) this.scene.remove(m);
    if (this.proto) disposeSwell(this.proto);
    this.meshes.length = 0; this.proto = null;
  }
}


/**
 * Nudge a pooled object away from whatever the chunk already has there.
 *
 * Relays and power-ups were dropped at a fixed fraction of the chunk with no
 * knowledge of its contents — fine when every chunk was the same zone, and a
 * pile-up in The Core, where each chunk is a different zone's road complete
 * with its own gantries, decks, trenches and capping frames. Tries the ideal
 * spot first, then walks outward until it finds air.
 */
const ON_THE_ROAD = new Set(['press', 'spring', 'ring', 'swell', 'dive']);

function clearZ(wanted, zStart, features, radius = 9) {
  // Only what actually stands on the road counts. A deck is six metres up and
  // a rail is one lane wide, so a relay sharing their z is not a pile-up —
  // counting those made every chunk look blocked and the guard gave up.
  const blocked = (z) => features.some((f) => {
    if (!ON_THE_ROAD.has(f.kind)) return false;
    if (f.z !== undefined) return Math.abs(z - f.z) < radius;
    const a = f.startZ, b = f.endZ;
    if (a === undefined) return false;
    return z <= a + radius && z >= b - radius;
  });
  if (!blocked(wanted)) return wanted;
  for (let step = 3; step <= CHUNK_LEN * 0.45; step += 3) {
    for (const cand of [wanted - step, wanted + step]) {
      // World z runs negative into the chunk, so a valid candidate is BELOW
      // zStart and above the far edge. Written the other way round it rejected
      // every legal position and the guard silently never moved anything.
      if (cand > zStart - 4 || cand < zStart - CHUNK_LEN + 4) continue;
      if (!blocked(cand)) return cand;
    }
  }
  return wanted;   // a chunk with no air in it: leave it where it was
}

const WAVE_GAP = 3.1;        // seconds between swells
const WAVE_OVERTAKE = 1.22;  // wave speed relative to the player's

class SwellPool {
  constructor(scene, materials, max = 5) {
    this.scene = scene;
    this.materials = materials;
    this.meshes = [];
    this.max = max;
    this.group = null;
  }

  setZone(zone) {
    this.dispose();
    if (!zone.props.movingSwell) return;
    // Built once at the origin, then cloned: every wave is the same water.
    const b = new Builder();
    buildSwell(b, resolvePalette(zone), 0);
    const proto = b.toGroup(this.materials);
    this.group = proto;
    for (let i = 0; i < this.max; i++) {
      const m = i === 0 ? proto : proto.clone();
      m.visible = false;
      m.frustumCulled = false;
      this.scene.add(m);
      this.meshes.push(m);
    }
  }

  update(waves) {
    for (const [i, m] of this.meshes.entries()) {
      const w = waves[i];
      m.visible = !!w;
      if (w) m.position.z = w.z;
    }
  }

  dispose() {
    for (const m of this.meshes) this.scene.remove(m);
    if (this.group) disposeSwell(this.group);
    this.meshes.length = 0;
    this.group = null;
  }
}

/**
 * Streams a zone. Chunk geometry is built once per zone and then recycled by
 * repositioning, so a run never allocates geometry mid-flight and never
 * hitches. Changing zone throws the geometry away and rebuilds, which only
 * ever happens on the select screen.
 */
export class Track {
  constructor(scene, materials, rng) {
    this.scene = scene;
    this.materials = materials;
    this.rng = rng;
    this.variants = [];
    this.zone = null;

    this.cellPool = new CellPool(scene, materials);
    this.relayPool = new RelayPool(scene, materials, 5);
    this.finishGate = new FinishGate(scene, materials);
    this.powerPool = new PowerPool(scene, materials);
    this.swellPool = new SwellPool(scene, materials);
    this.capperPool = new CapperPool(scene, materials);
    this.waves = [];
    this.waveT = 0;
    this.finishZ = null;

    this.slots = [];
    this.cells = [];
    this.relays = [];
    this.powers = [];
    this.chunkIndex = 0;
    this.frontZ = 0;
  }

  setZone(zone) {
    if (this.zone && this.zone.id === zone.id) return;
    this.zone = zone;
    this._disposeVariants();
    // A medley zone builds each of its ten variants from a DIFFERENT zone:
    // that zone's palette, road, obstacle family and mechanic, all of it. The
    // colours are baked per variant, so a run through recycled chunks cycles
    // through every zone in the game for no rendering cost at all — and each
    // chunk brings its own verb with it, which is the whole point of a finale.
    //
    // Flight donors are excluded on purpose: their obstacles are placed at
    // altitudes only a flying player can reach, and the medley host is not
    // flying, so they would be scenery you cannot interact with.
    const donors = zone.props.medley
      ? ZONE_LIST.filter((z) => z.built && z.id !== zone.id && !z.props.flight)
      : null;
    for (let i = 0; i < VARIANTS; i++) {
      // A medley chunk borrows the donor's ROAD and MECHANIC, but not its
      // colours. Played raw, the finale was eleven zones' palettes shown in a
      // row — a slideshow of other levels rather than a place of its own. Each
      // chunk is instead recoloured onto one step of a pastel rainbow, so the
      // zone reads as a single arc you descend through.
      // A forking zone splits its variants in half and builds each half from
      // one branch's overrides. It is the medley trick with two donors instead
      // of ten: the branch you take then decides which half of the pool the
      // road ahead is drawn from, so the two sides of a fork are as unlike each
      // other as two zones, for no extra draw calls and no rebuild mid-run.
      const half = VARIANTS / 2;
      const branchIndex = zone.props.fork ? (i < half ? 0 : 1) : null;
      const branch = branchIndex === null ? null : zone.props.fork.branches[branchIndex];
      const forked = branch
        ? { ...zone, colors: { ...zone.colors, ...branch.colors }, props: { ...zone.props, ...branch.props } }
        : zone;
      // Easy variants come first so the opening chunks are gentle. Under a
      // fork the count has to be per BRANCH, not over the whole pool: measured
      // across all ten it handed every easy variant to branch 0, and one side
      // of every fork was quietly the soft option.
      const rank = branchIndex === null ? i : i % half;
      const easy = branchIndex === null ? 4 : 2;
      const chunk = buildChunk(
        this.rng,
        pickPattern(this.rng, rank < easy ? 0 : 2, forked.props.flight, forked.props.storm),
        this.materials,
        donors ? { ...donors[i % donors.length], ...pastelStep(i, VARIANTS) } : forked,
      );
      chunk.branch = branchIndex;
      chunk.easy = rank < easy;
      chunk.group.visible = false;
      this.scene.add(chunk.group);
      this.variants.push(chunk);
    }
    this.relayPool.setZone(zone);
    this.swellPool.setZone(zone);
    this.capperPool.setZone(zone);
    this.finishGate.setZone(zone);
    this.reset();
  }

  _disposeVariants() {
    for (const v of this.variants) {
      this.scene.remove(v.group);
      disposeGroup(v.group);
    }
    this.variants.length = 0;
    this.slots.length = 0;
    this.cells.length = 0;
    this.relays.length = 0;
  }

  reset() {
    for (const s of this.slots) {
      s.variant.group.visible = false;
      s.variant.inUse = false;
    }
    this.slots.length = 0;
    this.cells.length = 0;
    this.relays.length = 0;
    this.powers.length = 0;
    this.waves.length = 0;
    this.waveT = 0;
    this.chunkIndex = 0;
    // Which branch of the last fork she is on. Null means she has not reached
    // one yet; the road runs on branch 0 until she does.
    this.branch = null;
    this.frontZ = CHUNK_LEN; // one chunk of runway behind the start line
    this.finishZ = this.zone && this.zone.length ? -this.zone.length : null;
    for (let i = 0; i < ACTIVE; i++) this._spawn(0);
  }

  _freeVariant(tier) {
    // On a forking zone the branch she committed to owns the road ahead, so
    // only that half of the pool is eligible. Before the first fork there is
    // no commitment yet and branch 0 is the main line.
    const branch = this.zone && this.zone.props.fork ? (this.branch ?? 0) : null;
    const onBranch = (v) => branch === null || v.branch === branch;
    const pool = this.variants.filter((v) => !v.inUse && onBranch(v) && (tier >= 1 || v.easy));
    // Falling back to the whole pool would cross branches, which is the one
    // thing the mechanic cannot allow, so the branch filter survives the
    // fallback even when the tier filter does not.
    const relaxed = pool.length ? pool : this.variants.filter((v) => !v.inUse && onBranch(v));
    const candidates = relaxed.length ? relaxed : this.variants.filter((v) => !v.inUse);
    return candidates[this.rng.int(0, candidates.length - 1)];
  }

  _spawn(tier) {
    const variant = this._freeVariant(tier);
    if (!variant) return;
    variant.inUse = true;
    variant.group.visible = true;

    const zStart = this.frontZ;
    this.frontZ -= CHUNK_LEN;
    variant.group.position.z = zStart;

    const index = this.chunkIndex++;
    const slot = { variant, zStart, index, obstacles: [], features: [] };

    // Skip obstacles on the very first chunk: nobody should die at t=0.
    if (index > 0) {
      for (const o of variant.obstacles) {
        slot.obstacles.push({ x: LANE_X[o.lane], z: zStart + o.z, spec: o.spec, type: o.type, lift: o.lift || 0, hit: false });
      }
      for (const f of (variant.features || [])) {
        if (f.kind === 'swell') {
          slot.features.push({ kind: 'swell', z: zStart - f.z, done: false });
        } else if (f.kind === 'gap') {
          slot.features.push({ kind: 'gap', startZ: zStart - f.from, endZ: zStart - f.to, done: false });
        } else if (f.kind === 'spring') {
          slot.features.push({ kind: 'spring', lane: f.lane, x: LANE_X[f.lane], z: zStart - f.z, done: false });
        } else if (f.kind === 'ring') {
          slot.features.push({ kind: 'ring', lane: f.lane, mode: f.mode, alt: f.alt, z: zStart - f.z, done: false });
        } else if (f.kind === 'belt') {
          slot.features.push({ kind: 'belt', lane: f.lane, dir: f.dir, startZ: zStart - f.from, endZ: zStart - f.to });
        } else if (f.kind === 'deck') {
          slot.features.push({
            kind: 'deck',
            startZ: zStart - f.from, endZ: zStart - f.to,
            padZ: zStart - f.pad, done: false,
          });
        } else if (f.kind === 'dive') {
          slot.features.push({
            kind: 'dive',
            startZ: zStart - f.from, endZ: zStart - f.to,
            outZ: zStart - f.out, done: false,
          });
        } else if (f.kind === 'press') {
          slot.features.push({
            kind: 'press', lane: f.lane, x: LANE_X[f.lane],
            z: zStart - f.z, phase: f.phase, done: false,
          });
        } else if (f.kind === 'fork') {
          slot.features.push({ kind: 'fork', startZ: zStart - f.from, endZ: zStart - f.to, done: false });
        } else if (f.kind === 'hole') {
          slot.features.push({ kind: 'hole', lane: f.lane, startZ: zStart - f.from, endZ: zStart - f.to, done: false });
        } else {
          slot.features.push({ kind: 'rail', lane: f.lane, x: LANE_X[f.lane], startZ: zStart - f.from, endZ: zStart - f.to, hit: false });
        }
      }
      for (const c of variant.cells) {
        this.cells.push({ x: LANE_X[c.lane], y: c.y ?? 1.15, z: zStart + c.z, slot: index });
      }
    }
    // No checkpoint within sight of the finish line: the last stretch is meant
    // to be run on whatever charge you arrive with.
    const relayZ = clearZ(zStart - CHUNK_LEN * 0.5, zStart, slot.features);
    const clearOfFinish = this.finishZ === null || relayZ > this.finishZ + 90;
    if (index > 0 && index % relayEvery(this.zone) === 0 && clearOfFinish) {
      this.relays.push({ z: relayZ, slot: index, used: false });
    }

    // A power-up, offset from the RELAY so the two never land together and
    // steal each other's moment. A zone only spawns the kinds it has been
    // introduced to; an empty list means none at all, which is how The Ring
    // stays a clean lesson in the three base verbs.
    const allowed = this.zone.props.powers ?? POWER_KEYS;
    if (index > 1 && index % POWER_EVERY === 0 && allowed.length) {
      const key = allowed[this.rng.int(0, allowed.length - 1)];
      this.powers.push({
        key,
        colour: POWERUPS[key].colour,
        x: LANE_X[this.rng.int(0, 2)],
        y: this.zone.props.flight ? 2.8 : 1.5,
        z: clearZ(zStart - CHUNK_LEN * 0.28, zStart, slot.features, 7),
        slot: index,
      });
    }
    this.slots.push(slot);
  }

  /**
   * @param {number} playerZ  where she is
   * @param {number} speed    her speed, which sets the wave's
   * @param {number} dt
   */
  updateWaves(playerZ, speed, dt) {
    if (!this.zone || !this.zone.props.movingSwell) return;
    this.waveT += dt;
    if (this.waveT >= WAVE_GAP && this.waves.length < this.swellPool.max) {
      this.waveT = 0;
      // Spawned behind her, far enough back that it arrives as something she
      // watches come rather than something that appears on top of her.
      this.waves.push({ z: playerZ + 58, done: false });
    }
    for (const w of this.waves) w.z -= speed * WAVE_OVERTAKE * dt;
    this.waves = this.waves.filter((w) => w.z > playerZ - 70);
    this.swellPool.update(this.waves);
  }

  update(playerZ, tier, time) {
    while (this.slots.length && this.slots[0].zStart - CHUNK_LEN > playerZ + CHUNK_LEN) {
      const dead = this.slots.shift();
      dead.variant.inUse = false;
      dead.variant.group.visible = false;
      this.cells = this.cells.filter((c) => c.slot !== dead.index);
      this.relays = this.relays.filter((r) => r.slot !== dead.index);
      this.powers = this.powers.filter((p) => p.slot !== dead.index);
      this._spawn(tier);
    }
    this.capperPool.update(this.nearFeatures(playerZ, 90).filter((f) => f.kind === 'press'), playerZ, time);
    this.cellPool.update(this.cells, time);
    this.relayPool.update(this.relays, time);
    this.powerPool.update(this.powers, time);
    this.finishGate.update(this.finishZ, playerZ, time);
  }

  /** Obstacles within a z window ahead of and around the player. */
  nearObstacles(playerZ, range = 12) {
    const out = [];
    for (const s of this.slots) {
      for (const o of s.obstacles) {
        if (Math.abs(o.z - playerZ) < range) out.push(o);
      }
    }
    return out;
  }

  /** Swells and rails within a z window around the player. */
  nearFeatures(playerZ, range = 40) {
    const out = [];
    for (const s of this.slots) {
      for (const f of s.features) {
        const z = f.z !== undefined ? f.z : f.startZ;
        if (Math.abs(z - playerZ) < range) out.push(f);
      }
    }
    return out;
  }

  dispose() { this._disposeVariants(); }
}
