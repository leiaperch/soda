import * as THREE from 'three';
import { Track, headY, WAVE_NOTICE } from '../world/track.js';
import { Fizz } from '../world/fizz.js';
import { Effects } from '../world/effects.js';
import { Surge } from './surge.js';
import { Can } from './can.js';
import { Rush } from '../world/rush.js';
import { Player, PLAYER, GRAVITY, JUMP_V } from './player.js';
import { records } from './records.js';
import { bendUniforms, hillAt, slopeAt } from '../render/materials.js';
import { makeRng } from '../core/rng.js';
import { DEFAULT_ZONE, ZONES } from '../world/zones.js';
import { LANE_X, FLOOR_Y, bendShape, RAIL_H, DECK_Y, DIVE_Y } from '../world/layout.js';
import { LASER, RAFT_LEN, raftX } from '../world/movers.js';
import { Chase } from '../world/chase.js';
import { Descent } from '../world/descent.js';
import { PowerState, POWERUPS } from './powerups.js';
import { TrickChain, SPIN_LADDER } from './tricks.js';

/** Tuning lives in one block on purpose: this is the balance surface. */
const TUNE = {
  maxCharge: 100,
  startSpeed: 18,
  maxSpeed: 44,
  speedRamp: 0.22,        // units/s gained per second
  // Drain is set so a clean player arrives at a RELAY with roughly a quarter
  // of the bar left. Crashing costs charge twice over: the hit itself, and the
  // speed cut that makes the next RELAY take longer to reach.
  drainBase: 6.0,         // charge/s at start speed
  drainSpeedFactor: 0.75, // how much faster it drains at top speed
  cellCharge: 6,
  bigAirTime: 0.62,   // seconds aloft before a landing counts as BIG AIR
  hitCharge: -25,
  hitSpeedCut: 0.75,
  // A lane or floor left this late, in seconds before contact, is a graze.
  draftWindow: 0.45,
  draftSpeed: 0.09,       // share of the zone's top speed, per graze in a row
  draftStack: 3,
  draftHold: 1.2,
  draftChain: 3.5,        // seconds in which the next graze still counts as a row
  canSpeed: 0.3,          // share of the zone's top speed
  canHold: 2,             // shorter than FIZZ: she is shielded until she has slowed
  doubleTap: 0.3,
  lineSpeed: 0.05,        // share of the zone's top speed, per hoop taken in a row
  lineStack: 3,
  lineHold: 1.5,
  lineMiss: -4,           // charge, for a hoop let go while flying
  floodCharge: -20,
  floodCut: 0.8,
  floodEvery: 0.9,
  lipGrace: 1.5,          // metres past a gap's edge in which a late jump still counts
  notice: 2,              // seconds of warning before a flood or a gust
  safeTime: 1.2,          // after a hit nothing else can hit her
  hitStun: 0.55,
  // zone verbs
  surfBoost: 1.12,
  surfCharge: 5,
  splashCut: 0.88,
  splashCharge: -6,
  grindCharge: 9,     // per second while on a rail
  fallCharge: -32,    // off the catwalk, or off the bridge
  slopePull: 34,      // how hard a gradient drags or pushes
  bumperCharge: 6,
  bumperCut: 0.95,
  comboWindow: 2.6,
  beltPush: 1.09,     // conveyor running with you
  beltDrag: 0.94,     // conveyor running against you
  // Steep, because RELAYs refill to full: a gentle tax between checkpoints is
  // something a player can simply ignore, and then the lane choice is fake.
  beltDrainFactor: 3.4,
  diveBoost: 1.14,    // top speed while down in The Core's trench
  springBoost: 1.55,  // bloom pads, relative to a normal jump
  springCharge: 3,
  ringBoost: 1.08,    // threading a hoop in The Vault
  ringCharge: 7,
  ringMiss: 0.93,
  // Holding the inside of a bend on a zone that corners.
  apexShape: 0.6,         // how hard the road has to bend to count
  apexHold: 0.45,         // seconds on the inside lane
  apexSpeed: 0.12,        // share of the zone's top speed
  apexCharge: 5,
  divePull: -9,           // vertical speed the lip gives her: the slide catches her
  plungeEvery: 250,       // metres of depth between two read-outs
  introTime: 5,           // seconds the zone card stays up
  landEarly: 0.18,        // a jump asked this long before landing still counts
  // The Rink: seconds in one lane to full glide, and what it is worth.
  glideTime: 3.5,
  glideSpeed: 0.3,        // share of the zone's top speed
  glideCharge: 3.5,       // per second
  cueFrom: 1.15,          // seconds ahead at which a move is announced
  cueGo: 0.42,            // and at which it has to be made
  cueGoGap: 0.3,          // later over a hole: too early lands in it
  cueTimes: 5,            // times a run each reason is explained
};

/** How far off a hammer's centre she can be and still be under it: half the
 *  head's 2.2 m face plus a shoulder. */
const FLOOR_NAMES = ['LOW', 'MIDDLE', 'TOP'];
const PRESS_REACH = 1.5;
/** Lateral curve of a straight road, and the bend under which a corner is over. */
const BEND_REST = 0.00042;
const BEND_OVER = 0.3;

/** Lets the game run headless in tests without branching on `if (sfx)`. */
/**
 * How far the chase camera goes with her speed. Portrait starts wide already.
 * Its height never drops: gates reach 4 m, and it passes over them.
 */
const CHASE = { fov: 12, fovPortrait: 9, back: 7.8, closer: 2.2, most: 1.2 };

const SILENT_SFX = new Proxy({}, { get: () => () => {} });

export class Game {
  constructor(stage, hud, seed = 1, audio = null, sfx = null) {
    this.stage = stage;
    this.hud = hud;
    this.audio = audio;
    this.sfx = sfx || SILENT_SFX;
    this._wasAirborne = false;
    this.power = new PowerState();
    this.surge = new Surge();
    this.can = new Can();
    this.tricks = new TrickChain();
    this.rng = makeRng(seed);
    this.track = new Track(stage.scene, stage.materials, this.rng);
    this.player = new Player(stage.scene, stage.materials);
    this.fizz = new Fizz(stage.scene, stage.materials);
    this.effects = new Effects(stage.scene, this.player);
    this.rush = new Rush(stage.scene, stage.materials);
    this.chase = new Chase(stage.scene, stage.materials);
    this.descent = new Descent(stage.scene);
    this.state = 'title';
    this.time = 0;
    this.shake = 0;
    this.speed = TUNE.startSpeed;
    this.charge = TUNE.maxCharge;
    this._tmp = new THREE.Vector3();

    // The menu sits on a live stretch of road, not on a still.
    this.zone = null;
    this.setZone(DEFAULT_ZONE);
    this.player.reset();
    this.run = { distance: 0, time: 0, cells: 0, relays: 0, clean: true };
  }

  /** Swap ambience and geometry together. Only ever called between runs. */
  setZone(zone) {
    if (this.zone && this.zone.id === zone.id) return;
    this.zone = zone;
    this.stage.applyZone(zone);
    this.stage.materials.setStudio(zone.studio);
    this.track.setZone(zone);
    this.fizz.setZone(zone);
    this.rush.setZone(zone);
    this.chase.setZone(zone);
    this.descent.setZone(zone);

    // A zone can bend the rules: gravity on The Docks, crosswind on The
    // Heights, the whole speed envelope on The Core.
    const ph = zone.physics || {};
    this.player.physics = {
      gravity: GRAVITY * (ph.gravityScale ?? 1),
      jump: JUMP_V * (ph.jumpScale ?? 1),
      wind: ph.wind ?? 0,
      doubleJump: !!ph.doubleJump,
    };
    // Flight replaces the whole vertical model: no gravity, no ground, and up
    // and down become a second axis of lanes.
    this.player.flying = !!zone.props.flight;
    // THE STACK does the same trade, but keeps a floor under her: three roads
    // instead of three altitudes.
    this.player.floors = !!zone.props.floors;

    // Elevation. The shader displaces the world; this keeps the courier and
    // the camera on the same curve.
    this.hill = zone.props.hill || 0;
    this.player.hill = this.hill;
    bendUniforms.uHill.value = this.hill;
    bendUniforms.uDrop.value = zone.props.drop || 0;
    this.pace = {
      start: ph.startSpeed ?? TUNE.startSpeed,
      max: ph.maxSpeed ?? TUNE.maxSpeed,
      ramp: ph.speedRamp ?? TUNE.speedRamp,
    };
    // Kept so a branch can raise the ceiling and the next branch can put it
    // back. Without a copy of the zone's own figure, two forks in a row would
    // compound their overrides.
    this.basePace = { ...this.pace };
    this.branchRules = {};
  }

  /**
   * She has passed the nose of a fork on one side of it.
   *
   * The branch changes two things at two different speeds, and that split is
   * deliberate. The RULES change now — the speed ceiling, the charge tax —
   * because a choice you cannot feel until eight seconds later is not a choice
   * you made. The LOOK changes as the road arrives: chunks are recycled from a
   * pool built per branch, so the new palette and obstacle family reach her at
   * the spawn frontier rather than popping in over ground she can already see.
   *
   * That lag is the honest cost of a fork in a runner whose chunks are baked
   * ahead of time. Rebuilding the visible road at the junction was the other
   * option and it pops, which is worse than arriving.
   */
  _commitBranch(index, islandZ) {
    const fork = this.zone.props.fork;
    if (!fork) return;
    const branch = fork.branches[index];
    this.track.takeBranch(index, islandZ, this.tier);
    this.branchRules = branch.play || {};
    this.pace.max = this.branchRules.maxSpeed ?? this.basePace.max;
    this.hud.toast(branch.label, 'relay');
    this.sfx.relay();
  }

  start(zone = this.zone || DEFAULT_ZONE) {
    this.setZone(zone);
    // Re-asserted here, not left to setZone. setZone returns early when the
    // zone has not changed, so replaying a zone — or any path that reaches a
    // run without a change of zone — left the world on the previous zone's
    // elevation. The Core simply did not descend.
    bendUniforms.uHill.value = this.hill;
    bendUniforms.uDrop.value = this.zone.props.drop || 0;
    // Same reason: setZone returns early on a replay, so a run started after
    // one that ended on the fast branch would inherit its ceiling and its tax.
    this.branchRules = {};
    this.safeT = 0;
    this.surge.clear();
    this.can.empty();
    this.draft = { row: 0, at: -9 };
    this.line = 0;
    this.apex = { held: 0, done: false };
    this.depth = 0;
    this.depthSaid = 0;
    this.chase.reset();
    this._lastTap = -9;
    this.glide = 0;
    this._queued = null;
    this.cued = new Map();
    this.hud.cue(null);
    this.hud.meter(null);
    if (this.basePace) this.pace = { ...this.basePace };
    this.track.reset();
    this.player.reset();
    this.state = 'running';
    this.time = 0;
    this.shake = 0;
    this.speed = this.pace.start;
    this.charge = TUNE.maxCharge;
    this.run = { distance: 0, time: 0, cells: 0, relays: 0, clean: true, cleared: false, style: 0, bestChain: 0 };
    this.combo = 0;
    this.lastBump = -99;
    this.taught = new Set();
    this.power.reset();
    this.effects.reset();
    this.tricks.reset();
    this.airSpins = 0;
    this._lastSpin = -99;
    this._lastDodge = -99;
    this._clearT = 0;
    this._clearPanel = 0;
    this._clearArgs = null;
    this.hud.showRun(records.zone(this.zone.id), this.zone);
    this.hud.showZoneIntro(this.zone, ZONES.indexOf(this.zone) + 1);
    if (this.audio) { this.audio.unlock(); this.audio.playRun(this.zone); }
  }

  /** Cash any chain still running, so crossing the line never eats one. */
  _bankChain() {
    if (!this.tricks.active) return;
    this.tricks.timer = 0.0001;
    const banked = this.tricks.update(0.001);
    if (banked) this.charge = Math.min(TUNE.maxCharge, this.charge + banked.charge);
    this.run.style = this.tricks.total;
    this.run.bestChain = this.tricks.best;
  }

  _finish() {
    this._bankChain();
    this.hud.cue(null);
    this.state = 'clear';
    this.run.cleared = true;
    this.player.celebrate();
    const beat = records.submit(this.zone.id, this.run);
    this.sfx.finish();
    if (this.audio) this.audio.duck();
    // The clear panel is opaque and full screen, so showing it now would bury
    // the celebration under it. Hold on her for a beat, then bring the numbers
    // in. Long enough to read the pose, short enough not to feel like a wait.
    this._clearPanel = 1.3;
    this._clearArgs = [this.run, beat, this.zone, this.nextZone()];
  }

  /** Next built zone after this one, or null at the end of what exists. */
  nextZone() {
    const built = ZONES.filter((z) => z.built);
    const i = built.indexOf(this.zone);
    return i >= 0 && i < built.length - 1 ? built[i + 1] : null;
  }

  get tier() {
    if (this.run.distance < 400) return 0;
    if (this.run.distance < 1200) return 1;
    return 2;
  }

  /** @param {object} [o] - the obstacle, when it is one that can burst. */
  _hit(o) {
    if (this.safeT > 0) return;
    // FIZZ is the shield: the obstacle bursts and you keep your line. This is
    // the one power-up whose value has to be unmistakable the instant it saves
    // you, so it gets its own toast rather than silently swallowing the crash.
    if (this.power.has('fizz')) {
      const y = this.player.y + this.player.height / 2;
      if (o && this.track.shatter(o)) this.effects.smash(o.x, y, o.z);
      else this.effects.smash(this.player.x, y, this.player.z - 1.5);
      this.hud.toast('SMASH', 'relay');
      this.sfx.relay();
      this.shake = 0.22;
      return;
    }
    this.effects.spill(this.player);
    this.charge += TUNE.hitCharge;
    this._goFlat();
    this.chase.stumble();
    this.speed = Math.max(this._slowest(0.85), this.speed * TUNE.hitSpeedCut);
    this.player.stunned = TUNE.hitStun;
    this.safeT = TUNE.safeTime;
    this.run.clean = false;
    this.shake = 0.55;
    // The chain dies unbanked. That is the whole tension of carrying a big one.
    const lost = this.tricks.drop();
    this.hud.toast(lost > 200 ? `CHAIN LOST ${lost}` : 'CRASH', 'warn');
    this.hud.showTrick(this.tricks, null);
    this.hud.flash();
    this.sfx.crash();
  }

  /**
   * A bumper is the one thing on the track you are supposed to run into. It
   * throws you into a neighbouring lane and pays charge instead of taking it,
   * which inverts the reflex the other zones spend their whole length
   * training. Speed is barely touched: this is a ricochet, not a stop.
   */
  /**
   * She arrived at a fork still in the middle lane, and met the nose.
   *
   * This cannot be an ordinary hit. An ordinary hit cuts speed and lets her
   * carry on, and carrying on here means travelling eighteen metres through a
   * solid wall — the exact "the game is cheating" read the whole obstacle file
   * is built to avoid. It cannot be a fall either: a fall recovers her to lane
   * one, which is inside the island.
   *
   * So she glances off it. The nose is a wedge and a wedge deflects; she is
   * thrown onto whichever side she was already leaning towards, pays for it in
   * speed, and the branch she lands on is the branch she gets. Refusing to
   * choose is itself a choice, and it is the expensive one.
   */
  _glance(o) {
    const p = this.player;
    const side = p.x >= o.x ? 1 : -1;
    p.lane = side > 0 ? 2 : 0;
    this.speed = Math.max(this.pace.start * 0.8, this.speed * TUNE.hitSpeedCut);
    p.stunned = 0.4;
    this.run.clean = false;
    this.shake = 0.6;
    this.hud.toast('YOU DID NOT CHOOSE', 'warn');
    this.sfx.crash();
  }

  _bounce(o) {
    const p = this.player;
    const away = p.lane === 0 ? 1 : p.lane === 2 ? -1 : (o.x <= p.x ? 1 : -1);
    p.lane = Math.max(0, Math.min(2, p.lane + away));

    // Chaining is the mechanic. One bumper is a nudge; a run of them is the
    // only thing that keeps the bar alive at this zone's drain rate, so you
    // steer INTO them and the ricochet lines up the next one.
    this.combo = (this.time - this.lastBump < TUNE.comboWindow) ? Math.min(this.combo + 1, 6) : 1;
    this.lastBump = this.time;
    // A lone bump pays almost nothing. Bumpers sit in your path, so incidental
    // hits are free and would sustain a player who never engages; only the
    // chain is worth anything, and a chain has to be steered for.
    const payout = TUNE.bumperCharge * (this.combo === 1 ? 0.3 : this.combo);
    this.charge = Math.min(TUNE.maxCharge, this.charge + payout);
    this.speed = Math.max(this.pace.start * 0.9, this.speed * TUNE.bumperCut);
    this.shake = 0.3;
    this._trick('bump');
    this.sfx.relay();
  }

  /**
   * A wave overtaking her. It is caught the frame it passes her, which is the
   * frame its z crosses hers — the same test the static swell used, except the
   * wave is what moves now, so the crossing can happen while she stands still.
   */
  _waves(dt) {
    const p = this.player;
    this.track.updateWaves(p.z, this.speed, dt);
    for (const w of this.track.waves) {
      if (w.done || w.z > p.z) continue;
      w.done = true;
      if (p.airborne) {
        this.speed = Math.min(this.pace.max + 6, this.speed * TUNE.surfBoost);
        this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.surfCharge);
        this._trick('surf');
        this.sfx.surf();
      } else {
        this.speed = Math.max(this.pace.start * 0.85, this.speed * TUNE.splashCut);
        this.charge += TUNE.splashCharge;
        this.hud.toast('SPLASH', 'warn');
        this.sfx.splash();
      }
    }
    // A wave overtakes from behind, and the camera looks forward: there is no
    // frame in which she can see it coming. Mechanically it worked and it was
    // still unplayable, because reacting to something off-screen is not a
    // skill. So the warning IS the tell — one per wave, timed about a second
    // out, which is a jump's worth of notice.
    for (const w of this.track.waves) {
      if (w.done || w.warned || w.held) continue;
      const closing = this.speed * 0.22;                 // WAVE_OVERTAKE - 1
      if (w.z - p.z > closing * WAVE_NOTICE) continue;
      w.warned = true;
      this.hud.toast('WAVE — JUMP', 'warn');
      this.sfx.surf();
    }
    if (this.track.waves.some((w) => !w.done && w.z - p.z < 34)) {
      this._teach('swell', 'THE SWELL CATCHES YOU FROM BEHIND');
    }
  }

  _collisions() {
    const p = this.player;
    const pTop = p.y + p.height;
    // The bend leans her off her lane's centre for the eye. What she can touch
    // is what stands in the lane she chose, so the lean is taken back off.
    const px = p.x - p.bank;
    for (const o of this.track.nearObstacles(p.z, 22)) {
      const dz = Math.abs(o.z - p.z);
      const dx = Math.abs(o.x - px);

      const facing = o.type !== 'divider' && o.type !== 'bumper' && dx < 1.4 && this._sameLevel(o);
      if (facing && p.z - o.z < this.speed * TUNE.draftWindow && p.z > o.z) o.faced = true;

      if (!o.hit && dz < o.spec.d / 2 + 0.55 && dx < o.spec.w / 2 + PLAYER.radius) {
        // From the road, a tall jump puts her head through the deck: whatever
        // stands on it is only solid once her feet are up there too.
        if (o.lift > 0 && !p.floors && p.y < o.lift) continue;
        const base = o.spec.base + (o.lift || 0);
        const oTop = base + o.spec.h;
        if (p.y < oTop && pTop > base) {
          o.hit = true;
          if (o.type === 'bumper') this._bounce(o);
          else if (o.type === 'divider') this._glance(o);
          else this._hit(o);
        }
      }

      // Score the pass once the player is safely beyond it.
      if (!o.scored && p.z < o.z - 1.2) {
        o.scored = true;
        if (!o.hit && o.faced && !facing && this.safeT <= 0) this._slipstream(Math.sign(o.x - p.x) || 1);
        else if (!o.hit) {
          // Links in the chain, not charge. On their own they are worth
          // nothing; what they buy is the multiplier on everything after.
          if (dx < 1.4) { this._trick('clean'); this.sfx.clean(); }
          else if (dx < 3.8) this._trick('close');
        }
      }
    }

    // CELLS
    for (let i = this.track.cells.length - 1; i >= 0; i--) {
      const c = this.track.cells[i];
      if (Math.abs(c.z - p.z) < 1.1 && Math.abs(c.x - px) < 1.2 && Math.abs(c.y - (p.y + 0.9)) < 1.5) {
        this.track.cells.splice(i, 1);
        this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.cellCharge * this.power.cellFactor());
        this.run.cells++;
        this.effects.cell(p, this.power.has('double'));
        this.sfx.cell(this.time);
      }
    }

    // POWER-UPS
    for (let i = this.track.powers.length - 1; i >= 0; i--) {
      const pu = this.track.powers[i];
      if (Math.abs(pu.z - p.z) < 1.4 && Math.abs(pu.x - px) < 1.5 && Math.abs(pu.y - (p.y + 0.9)) < 1.9) {
        this.track.powers.splice(i, 1);
        this.effects.drink(p, POWERUPS[pu.key].colour);
        if (pu.key === 'fizz') {
          this.can.fill();
          this._canReady();
        } else {
          this.hud.toast(this.power.grant(pu.key).label, 'relay');
          this.sfx.relay();
        }
      }
    }

    // RELAYS
    for (const r of this.track.relays) {
      if (!r.used && p.z < r.z) {
        r.used = true;
        this.charge = TUNE.maxCharge;
        this.run.relays++;
        this.hud.toast('RELAY', 'relay');
        this.sfx.relay();
      }
    }
  }

  /**
   * Zone-specific verbs. Both are timing rewards rather than new obstacles:
   * the punishment for getting them wrong is losing tempo, not dying.
   */
  /**
   * Losing the deck. Not instant death, in keeping with the rest of the game:
   * it costs a chunk of charge, all your speed and your clean run, and hauls
   * you back to the middle lane.
   */
  /**
   * The slowest a mistake can leave her, as a share of the start pace. Where
   * the holes need speed to cross, losing it would only buy the next fall.
   */
  _slowest(share) { return this.pace.start * (this.player.physics.doubleJump ? 1 : share); }

  /** A crash loses the pressure, the slipstream and the current. */
  _goFlat() {
    this.can.empty();
    this.speed -= this.surge.value;
    this.surge.clear();
    this.draft.row = 0;
    this.line = 0;
    this.glide = 0;
  }

  /** Whether an obstacle is on the surface or altitude she is at. */
  _sameLevel(o) {
    const p = this.player;
    if (p.flying) return Math.abs(o.spec.base + o.spec.h / 2 - (p.y + p.height / 2)) < 1.2;
    return Math.abs((o.lift || 0) - p.floor) < 3;
  }

  /** She left an obstacle's path at the last moment: the air behind it pulls. */
  _slipstream(side) {
    if (this.time - this.draft.at < 0.3) return;
    const chained = this.time - this.draft.at < TUNE.draftChain;
    this.draft.row = chained ? Math.min(TUNE.draftStack, this.draft.row + 1) : 1;
    this.draft.at = this.time;
    this.effects.draft(this.player, side, this.draft.row);
    this.surge.add('draft', TUNE.draftSpeed * this.draft.row * this.pace.max, TUNE.draftHold);
    this._trick('draft');
    this._teach('draft', 'DODGE LATE TO CATCH THE SLIPSTREAM');
    this.sfx.surf();
  }

  _shake(key, points) {
    if (this.power.has('fizz') || !this.can.shake(key, points)) return;
    this._canReady();
  }

  _canReady() {
    this.hud.toast(this.taught.has('can') ? 'CAN READY' : 'CAN READY — DOUBLE TAP', 'relay');
    this.taught.add('can');
    this.sfx.relay();
  }

  _openCan() {
    this.can.empty();
    this.power.grant('fizz');
    this.surge.add('can', TUNE.canSpeed * this.pace.max, TUNE.canHold);
    this.effects.pop(this.player);
    this.shake = 0.3;
    this.hud.toast('POP!', 'relay');
    this.sfx.pop();
  }

  /** The lane nearest hers with nothing in it for the next second of road. */
  _openLane() {
    const p = this.player;
    const reach = Math.max(24, this.speed * 1.1);
    const blocked = (lane) => this.track.nearObstacles(p.z, reach)
      .some((o) => o.z < p.z + 2 && Math.abs(o.x - LANE_X[lane]) < 1.4)
      || this.track.nearFeatures(p.z, reach)
        .some((f) => f.kind === 'hole' && f.lane === lane && f.endZ < p.z);
    const byDistance = [0, 1, 2].sort((a, b) => Math.abs(a - p.lane) - Math.abs(b - p.lane));
    return byDistance.find((lane) => !blocked(lane)) ?? p.lane;
  }

  _fall(label) {
    const p = this.player;
    this.charge += TUNE.fallCharge;
    this._goFlat();
    this.speed = Math.max(this._slowest(0.8), this.speed * 0.55);
    p.stunned = 0.75;
    p.grinding = null;
    p.airborne = false;
    p.y = 0;
    p.vy = 0;
    p.lane = this._openLane();
    p.x = LANE_X[p.lane];
    this.safeT = TUNE.safeTime;
    this.run.clean = false;
    this.shake = 0.75;
    this.hud.toast(label, 'warn');
    this.hud.flash();
    this.sfx.crash();
  }

  /** Adds a link and shows it, so the chain is always visible as it builds. */
  /**
   * A tap in mid-air spins. It costs no height and cannot kill you, so it is
   * the thing to do on an empty stretch instead of nothing. Each extra tap in
   * the same jump climbs the ladder; the ladder is short so a single huge
   * jump cannot be mashed into an entire run's worth of style.
   */
  _spin() {
    if (this.player.flying || this.player.grinding) return;
    if (this.airSpins >= SPIN_LADDER.length) return;
    // One spin has to be readable before the next starts, or three taps in a
    // frame collapse into one blur worth 400 points.
    // 0.18 fits all three spins inside the shortest jump in the game (0.67 s)
    // while still refusing a double-fire from one thumb.
    if (this.time - this._lastSpin < 0.18) return;
    this._lastSpin = this.time;
    this._trick(SPIN_LADDER[this.airSpins++]);
    this.sfx.spin(this.airSpins);
  }

  _trick(key) {
    const def = this.tricks.add(key);
    if (!def) return;
    this._shake(key, def.value);
    // A spin is free, so it buys half: still the move to make with a crash behind.
    this.chase.push(def.free ? def.value / 2 : def.value);
    this.hud.showTrick(this.tricks, def.label);
    this.player.playPose(key);
  }

  /** Says a thing once per run, the first time it can possibly matter. */
  _teach(key, text) {
    // The rule of the zone is still on screen: one thing to read at a time.
    if (this.taught.has(key) || this.time < TUNE.introTime) return;
    this.taught.add(key);
    this.hud.toast(text, 'relay', 2400);
  }

  /**
   * Name the verb the first time its object comes into view. The zone card
   * states the rule; this states it again with the thing on screen, which is
   * the only moment it is actually legible.
   */
  _teachAhead() {
    const p = this.player;
    for (const f of this.track.nearFeatures(p.z, 70)) {
      const z = f.z !== undefined ? f.z : f.startZ;
      if (p.z - z < 12 || p.z - z > 60) continue;
      if (f.kind === 'spring') this._teach('spring', 'HIT THE LIT PAD — THE GREY ONE IS DEAD');
      else if (f.kind === 'gap' && f.rafts) this._teach('raft', 'LAND ON A CRATE');
      else if (f.kind === 'fork') this._teach('fork', 'LEFT IS FAST — RIGHT IS CALM');
    }
    if (this.zone.props.bumpers) {
      const b = this.track.nearObstacles(p.z, 60).find((o) => o.type === 'bumper' && p.z - o.z > 10);
      if (b) this._teach('bumper', 'CHAIN THE BUMPERS');
    }

    // A can the player has never seen deserves its name before they reach it,
    // not only once they have already run into it.
    const debut = this.zone.introduces;
    if (debut) {
      const can = this.track.powers.find((pu) => pu.key === debut && p.z - pu.z > 14 && p.z - pu.z < 70);
      if (can) this._teach(`power-${debut}`, `NEW · ${POWERUPS[debut].label}`);
    }
  }

  _features(dt) {
    const p = this.player;
    this.onBadBelt = false;
    this._teachAhead();
    this._apex(dt);

    // The Heights has no railings, and the gusts are strong enough to carry
    // the outer lane over the edge. Standing still is not a strategy.
    const edge = this.zone.props.edgeX;
    if (edge && p.stunned <= 0 && Math.abs(p.x) > edge) this._fall('BLOWN OFF');

    for (const f of this.track.nearFeatures(p.z, 96)) {
      if (f.kind === 'fork' && !f.done && p.z <= f.startZ && p.lane !== 1) {
        // Committed. The island is already beside her, so the lane she is in
        // IS the answer and there is nothing to confirm.
        //
        // The middle lane is not a third answer, it is the nose: the fork
        // stays open for the frame it takes `_glance()` to throw her onto one
        // side, and then this reads the lane it put her in. Mapping lane one
        // to a branch here would have committed her to a road she never chose
        // and then killed her on the wall in front of it.
        f.done = true;
        this._commitBranch(p.lane === 0 ? 0 : 1, f.endZ);
      }
      if (f.kind === 'belt') {
        // Continuous while you stand on it, so the lane you pick is a
        // sustained decision rather than a one-off pickup. The wrong belt
        // also burns charge, which is what makes staying on it a real cost
        // rather than a mild slowdown you can ignore.
        const on = p.z <= f.startZ && p.z > f.endZ && p.lane === f.lane && !p.airborne;
        if (on) {
          const factor = f.dir > 0 ? TUNE.beltPush : TUNE.beltDrag;
          const target = this.pace.max * (f.dir > 0 ? 1.15 : 0.55);
          this.speed += (target - this.speed) * Math.min(1, Math.abs(1 - factor) * 12 * dt);
          if (f.dir < 0) this.onBadBelt = true;
          else if (!this.beltToast || this.time - this.beltToast > 2.5) {
            this.beltToast = this.time;
            this._trick('carried');
          }
        }
        continue;
      }

      if (f.kind === 'gap' || f.kind === 'hole') {
        const over = p.z <= f.startZ - TUNE.lipGrace && p.z > f.endZ;
        const inIt = f.kind === 'gap' ? !this._onRaft(f) : p.lane === f.lane;
        if (over && inIt && !f.done && !p.grinding && p.y < 0.4) {
          f.done = true;
          this._fall(f.kind === 'gap' ? 'MISSED IT' : 'NO DECK');
        }
        continue;
      }

      if (f.kind === 'ring') {
        // Generous on purpose: the hoop's height teaches which verb it wants,
        // and being airborne or tucked at all is enough. Pixel-accurate hoops
        // in a runner are a punishment, not a skill.
        if (f.done || p.z > f.z - 0.1) continue;
        f.done = true;
        if (p.lane !== f.lane) { if (p.flying) this._leaveLine(); continue; }
        const threaded = f.alt !== undefined
          ? p.alt === f.alt
          : (f.mode === 'high' ? p.y > 1.15 : p.sliding > 0);
        if (threaded && p.flying) this._rideLine();
        if (threaded) {
          if (!p.flying) this.speed = Math.min(this.pace.max + 5, this.speed * TUNE.ringBoost);
          this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.ringCharge);
          this._trick('thread');
          this.sfx.clean();
        } else if (p.flying) {
          this._leaveLine();
        } else {
          this.speed = Math.max(this.pace.start * 0.85, this.speed * TUNE.ringMiss);
          this.hud.toast('CLIPPED', 'warn');
          this.sfx.splash();
        }
        continue;
      }

      if (f.kind === 'dive') {
        const inside = p.z <= f.startZ && p.z >= f.endZ;
        // Running off the lip. No input, no trick to earn: the floor is gone
        // and that is the whole idea. She keeps her forward speed and picks up
        // more on the way down, which is what makes a descent worth taking.
        if (inside && p.floor === 0 && !f.done) {
          f.done = true;
          p.floor = DIVE_Y;
          p.vy = Math.min(p.vy, TUNE.divePull);
          this._teach('dive', 'THE FLOOR IS GONE');
          this.sfx.slide();
        }
        // The ramp back out, fired only from down in the trench so it cannot
        // be triggered by someone who is already airborne over it.
        if (!f.usedOut && p.floor === DIVE_Y && p.z <= f.outZ && p.z > f.outZ - 6 && !p.airborne) {
          f.usedOut = true;
          p.airborne = true;
          p.sliding = 0;
          p.vy = Math.sqrt(2 * -p.gravityNow * (-DIVE_Y + 0.8));
          this._trick('bigAir');
          this._bigAir = true;
          this.sfx.jump();
        }
        // Leaving is decided in exactly one place, and it is not here. Two
        // trenches are in range at once and testing `!inside` against each one
        // separately meant the trench she was NOT in kept lifting her out of
        // the one she was — she fell to -1.98 and got snapped back to the
        // road, every time. Only the climb-out is decided per feature, because
        // only the feature that fired the ramp knows she used it.
        if (p.floor === DIVE_Y && f.usedOut && p.y >= -0.1) p.floor = 0;
        // Speed is the payout: steeper than the ramp gives back, so taking the
        // trench is faster than staying up even after the climb out.
        if (p.floor === DIVE_Y) {
          this.speed = Math.min(this.pace.max * TUNE.diveBoost, this.speed + 14 * dt);
        }
        continue;
      }

      if (f.kind === 'deck') {
        // The launch: enough vy to clear DECK_Y with margin, taken from the
        // zone's own gravity rather than a magic number, so retuning the
        // zone's float cannot silently leave the deck out of reach.
        if (!f.done && p.z <= f.padZ && p.z > f.padZ - 6 && p.floor === 0 && p.y < 1.8) {
          f.done = true;
          p.grinding = null;
          p.airborne = true;
          p.sliding = 0;
          p.vy = Math.sqrt(2 * -p.physics.gravity * (DECK_Y + 1.6));
          this._trick('bigAir');
          this._bigAir = true;
          this.sfx.jump();
          this._teach('deck', 'LAND ON THE UPPER DECK');
        }
        // Arriving: she only takes the deck if she is over it and coming down
        // onto it. Checking the apex instead would snap her up through it.
        const over = p.z <= f.startZ && p.z >= f.endZ;
        if (over && p.floor === 0 && p.vy <= 0 && p.y >= DECK_Y) p.floor = DECK_Y;
        // Leaving is decided after the loop, not here. A chunk carries two
        // deck spans so they join across the seam, and dropping her whenever
        // she was not over *this* one meant the second span cancelled the
        // first every frame and the deck could never be stood on at all.
        continue;
      }

      if (f.kind === 'press') {
        // Caught on the frame she reaches it, against the head's height AT
        // that moment — the same function the mesh is drawn from. Her own
        // height matters too: a slide gets under a head that a run does not.
        // `done` is set in every lane: a head left live after she passed it in
        // another lane would strike from behind on her next lane change.
        if (f.done || p.z > f.z - 0.1) continue;
        f.done = true;
        if (p.lane !== f.lane || Math.abs(p.x - f.x) > PRESS_REACH) continue;
        const y = headY(f.phase, this.time);
        if (p.y + p.height > y) {
          this._hit();
        } else {
          this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.ringCharge);
          this._trick('thread');
          this.sfx.clean();
        }
        continue;
      }

      if (f.kind === 'laser') {
        if (f.done || p.z > f.z) continue;
        f.done = true;
        const clear = f.high ? p.y + p.height < LASER.high : p.y > LASER.low;
        if (!clear) { this._hit(); continue; }
        this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.springCharge);
        this._trick('thread');
        this.sfx.clean();
        continue;
      }

      if (f.kind === 'popup') {
        if (f.done || p.z > f.z + 0.5) continue;
        if (Math.abs(f.x - p.x) < 1.15 + PLAYER.radius) { f.done = true; this._hit(); } else if (p.z < f.z - 0.5) {
          f.done = true;
          this._trick('close');
        }
        continue;
      }

      if (f.kind === 'spring') {
        // Fires you up whether you were running or already falling onto it,
        // which is what lets pads chain into a bounce instead of a stutter.
        if (f.done || p.z > f.z - 0.1) continue;
        f.done = true;
        if (p.lane !== f.lane) continue;
        if (p.y < 1.6) {
          p.grinding = null;
          p.airborne = true;
          p.sliding = 0;
          p.vy = Math.abs(p.physics.jump) * TUNE.springBoost;
          this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.springCharge);
          this._trick('boing');
          // A spring launch is a big air by definition, but BOING is the more
          // specific reward and owns the animation. Claiming it here stops the
          // take-off check below from firing a second trick on the same frame.
          this._bigAir = true;
          this.sfx.jump();
        }
        continue;
      }

      if (f.kind === 'flood') { this._flood(f); continue; }
      if (f.kind === 'gust') { this._gust(f); continue; }
      if (f.kind === 'wilt') continue;
      if (f.kind === 'swell') continue;   // swells move now; see _waves()

      // Rail: land on it and you ride, run into it and it is a wall. That is
      // the whole bargain — it is only a shortcut if you commit to the jump.
      const onSpan = p.z <= f.startZ && p.z > f.endZ;
      if (!onSpan || p.lane !== f.lane) continue;

      if (!p.grinding && p.y > RAIL_H - 0.45 && p.vy <= 0) {
        p.grinding = { y: RAIL_H, endZ: f.endZ, lane: f.lane };
        this._trick('grind');
        this.sfx.grind();
      } else if (!p.grinding && !f.hit && p.y < RAIL_H - 0.35) {
        f.hit = true;
        this._hit();
      }
    }
    if (p.grinding) {
      this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.grindCharge * dt);
      // A grind pays for every second you hold it, not once on landing.
      this.tricks.addContinuous('grind', dt);
      this._shake('grind', 80 * dt);
    }

    // Falling off the upper deck, decided once against every span rather than
    // once per span. Running out of deck is the entire risk of being up there,
    // so it also pays: you kept it for as long as you kept it.
    // Not on THE STACK: there the floor is hers, not a span she is standing on
    // the end of, and this ran every frame and put her back on the middle road
    // while the player code put her straight back up. The visible symptom was
    // a camera that stayed on the road below her.
    if (p.floor !== 0 && !this.zone.props.floors) {
      const held = this.track.nearFeatures(p.z, 70)
        .some((f) => (f.kind === 'deck' || f.kind === 'dive') && p.z <= f.startZ && p.z >= f.endZ);
      if (!held) {
        p.floor = 0;
        this._trick('carried');
      }
    }
  }

  /**
   * Bends the road sideways, and rolls the camera into the bend.
   *
   * `uBendX` already existed as a fixed lateral curve — the far road drifting
   * off to one side, which is what made The Ring read as a ring. Driving it
   * from the player's own z turns that constant into a road that snakes, for
   * no new geometry: the same parabola, re-aimed every frame.
   *
   * On every zone but one the bend is purely visual: lanes and collisions live
   * in flat space, so a turn cannot make an obstacle unfair — and the camera
   * roll is what stops it reading as the world sliding, which is what a bend
   * without a roll looks like. Two frequencies rather than one, so the road
   * never repeats a rhythm you can learn.
   *
   * `props.drift` is where that stops being decoration. The Heartline pushes
   * her towards the OUTSIDE of whatever the shader is drawing, by the same
   * `shape`, so the force and the picture can never disagree: a corner you can
   * see a hundred metres out is a corner you can prepare for. It moves the
   * lane target rather than her x, exactly like the crosswind, so it is
   * something to steer against and not a stutter.
   *
   * The push is capped well under a lane. She has no analogue steering — only
   * three lanes — so a drift big enough to put her inside a neighbouring
   * obstacle's box would be a force with no counter, which is not difficulty.
   * What it costs is margin: the lane you pick before the corner is the whole
   * decision.
   */
  /** Whether one of the crates drifting in a gap is under her. */
  _onRaft(f) {
    const p = this.player;
    if (!f.rafts || p.z > f.endZ + RAFT_LEN + 0.6) return false;
    const on = f.rafts.some((lane) => Math.abs(raftX(f, lane, this.time) - p.x) < 1.6);
    if (on && !p.airborne && !f.ridden) {
      f.ridden = true;
      this._trick('carried');
    }
    return on;
  }

  _rideLine() {
    this.line = Math.min(TUNE.lineStack, this.line + 1);
    this.surge.add('line', TUNE.lineSpeed * this.line * this.pace.max, TUNE.lineHold);
    if (this.line > 1) this._teach('line', 'STAY IN THE CURRENT');
  }

  _leaveLine() {
    this.charge += TUNE.lineMiss;
    this.line = 0;
    this.surge.drop('line');
  }

  /** THE STACK: a stretch of one road under soda. It bites while she is in it. */
  _flood(f) {
    const p = this.player;
    if (!f.warned && p.z > f.startZ && p.z - f.startZ < this.speed * TUNE.notice) {
      f.warned = true;
      this.hud.toast(`${FLOOR_NAMES[f.floor]} ROAD IS FLOODING`, 'warn');
      this.sfx.surf();
    }
    const wading = p.z <= f.startZ && p.z > f.endZ && Math.abs(p.y - FLOOR_Y[f.floor]) < 1.4;
    if (!wading || this.time - (f.bitAt ?? -9) < TUNE.floodEvery) return;
    f.bitAt = this.time;
    if (this.power.has('fizz')) return;
    this.charge += TUNE.floodCharge;
    this.speed = Math.max(this.pace.start * 0.7, this.speed * TUNE.floodCut);
    this.run.clean = false;
    this.hud.toast('SPLASH', 'warn');
    this.sfx.splash();
  }

  /** THE HEIGHTS: a gust moves her one lane, unless she slides under it. */
  _gust(f) {
    const p = this.player;
    if (f.done) return;
    if (p.z - f.z < this.speed * TUNE.notice) this._teach('gust', 'GUST AHEAD — SLIDE TO HOLD YOUR LANE');
    if (p.z > f.z) return;
    f.done = true;
    if (p.sliding > 0 && !p.airborne) {
      this._trick('braced');
      this.sfx.clean();
      return;
    }
    p.lane = Math.max(0, Math.min(2, p.lane + f.dir));
    this.shake = 0.25;
    this.sfx.surf();
  }

  /** THE HEARTLINE: the inside lane of a bend, held long enough, throws her out faster. */
  _apex(dt) {
    const { apex, curveRate } = this.zone.props;
    if (!apex) return;
    const shape = bendShape(this.player.z, curveRate);
    if (Math.abs(shape) < BEND_OVER) this.apex = { held: 0, done: false };
    if (this.apex.done || Math.abs(shape) < TUNE.apexShape) return;
    const inside = shape > 0 ? 2 : 0;
    this.apex.held = this.player.lane === inside ? this.apex.held + dt : 0;
    if (this.apex.held < TUNE.apexHold) return;
    this.apex.done = true;
    this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.apexCharge);
    this.surge.add('apex', TUNE.apexSpeed * this.pace.max, TUNE.lineHold);
    this._trick('apex');
    this.sfx.surf();
  }

  /** THE BLUE SCREEN: the crash behind her closes in, and bites when it arrives. */
  _chased(dt) {
    const event = this.chase.advance(dt);
    this.hud.meter('CRASH', 1 - this.chase.gap / 46, this.chase.gap < 16);
    if (event === 'near') {
      this.hud.toast('BEHIND YOU — DO TRICKS', 'warn', 1800);
      this.sfx.splash();
    } else if (event === 'bite') {
      this._hit();
    }
  }

  /** THE RINK: the longer she holds a lane, the faster the ice carries her. */
  _glide(dt) {
    this._teach('glide', 'HOLD YOUR LANE');
    this.glide = Math.min(1, this.glide + dt / TUNE.glideTime);
    this.surge.add('glide', TUNE.glideSpeed * this.glide * this.pace.max, 0.2);
    this.charge = Math.min(TUNE.maxCharge, this.charge + TUNE.glideCharge * this.glide * dt);
    this.hud.meter('GLIDE', this.glide);
  }

  /** A jump or a slide asked while she could not do it, done as soon as she can. */
  _replay() {
    const q = this._queued;
    if (!q) return;
    if (this.time > q.until) { this._queued = null; return; }
    if (this.player.stunned > 0 || this.player.airborne) return;
    this._queued = null;
    this._act(q.kind);
  }

  /** The adjacent lane that is open around `z`, as an order, or null. */
  _wayOut(z) {
    const p = this.player;
    const shut = (lane) => this.track.nearObstacles(p.z, 90)
      .some((o) => o.type !== 'bumper' && Math.abs(o.z - z) < 7 && Math.abs(o.x - LANE_X[lane]) < 1.4)
      || this.track.nearFeatures(p.z, 90).some((f) => (f.kind === 'hole' && f.lane === lane && z <= f.startZ + 4 && z >= f.endZ - 4)
        || (f.kind === 'popup' && (f.to ?? f.a) === lane && Math.abs(f.z - z) < 7));
    const side = [p.lane - 1, p.lane + 1].filter((l) => l >= 0 && l <= 2).find((l) => !shut(l));
    return side === undefined ? null : (side < p.lane ? 'left' : 'right');
  }

  /** What a thing ahead asks of her where she is now: one of the HUD's cues, or null. */
  _asks(f) {
    const p = this.player;
    const to = (lane) => (lane === p.lane ? null : lane < p.lane ? 'left' : 'right');
    if (f.spec) {
      if (Math.abs(f.x - LANE_X[p.lane]) > 1.4 || !(this._sameLevel(f) || (f.lift < 0 && p.floor === 0))) return null;
      if (p.flying || p.floors || ['bumper', 'hedge', 'drift'].includes(f.type)) return null;
      return { barrier: 'jump', gate: 'slide' }[f.type] || this._wayOut(f.z);
    }
    switch (f.kind) {
      case 'laser': return f.held ? (f.high ? 'slide' : 'jump') : null;
      case 'popup': return f.held && f.to === p.lane ? this._wayOut(f.z) : null;
      case 'gap': return p.physics.doubleJump && f.startZ - f.endZ > 20 ? 'double' : 'jump';
      case 'hole': return f.lane === p.lane ? this._wayOut(f.startZ) : null;
      case 'press': return f.lane === p.lane ? 'slide' : null;
      case 'rail': return f.lane === p.lane ? 'jump' : null;
      case 'spring': return to(f.lane);
      case 'gust': return 'slide';
      case 'belt': return f.dir > 0 ? to(f.lane) : f.lane === p.lane ? this._wayOut(f.startZ) : null;
      case 'flood': return !p.floors || f.floor !== p.level ? null : p.level < FLOOR_Y.length - 1 ? 'up' : 'down';
      case 'ring': {
        if (!p.flying) return f.lane === p.lane ? (f.mode === 'high' ? 'jump' : 'slide') : null;
        return to(f.lane) || (f.alt === p.alt ? null : f.alt > p.alt ? 'up' : 'down');
      }
      default: return null;
    }
  }

  /**
   * Shows the next move while it can still be made. Each reason is explained a
   * few times a run, then she is trusted with it.
   */
  _cue() {
    const p = this.player;
    const v = Math.max(1, this.speed * (this.slow ?? 1));
    let best = null;
    const consider = (f, z, why) => {
      const t = (p.z - z) / v;
      if (t < 0.06 || t > TUNE.cueFrom || (best && best.t <= t)) return;
      const key = this._asks(f);
      if (key) best = { t, key, why, f };
    };
    for (const o of this.track.nearObstacles(p.z, 60)) consider(o, o.z, o.type);
    for (const f of this.track.nearFeatures(p.z, 60)) if (!f.done) consider(f, f.z ?? f.startZ, f.kind);
    for (const w of this.track.waves) {
      const t = (w.z - p.z) / Math.max(1, this.speed * 0.22);
      if (!w.done && !w.held && t > 0.05 && t < TUNE.cueFrom && (!best || t < best.t)) best = { t, key: 'jump', why: 'wave', f: w };
    }
    if (best && !best.f.cued) {
      const seen = this.cued.get(best.why) || 0;
      best.f.cued = seen < TUNE.cueTimes ? 'yes' : 'no';
      this.cued.set(best.why, seen + 1);
    }
    const jump = best && (best.key === 'jump' || best.key === 'double' || best.key === 'slide');
    // Already doing it: the order has been heard.
    const done = jump && (best.key === 'slide' ? p.sliding > 0 : p.airborne && !(best.key === 'double' && p.canDouble));
    if (!best || best.f.cued === 'no' || done) this.hud.cue(null);
    else this.hud.cue(best.key, !jump || best.t < (best.f.kind === 'gap' ? TUNE.cueGoGap : TUNE.cueGo));
  }

  /** THE CORE: how far down she is, said out loud now and then. */
  _plunge(dt) {
    this.depth += slopeAt(this.player.z, this.hill) * this.speed * dt;
    if (this.depth < this.depthSaid + TUNE.plungeEvery) return;
    this.depthSaid += TUNE.plungeEvery;
    this.hud.toast(`DEPTH ${this.depthSaid} M`, 'relay');
  }

  _curve(dt) {
    const amp = this.zone.props.curve;
    if (!amp) {
      bendUniforms.uBendX.value = BEND_REST;
      this.roll = THREE.MathUtils.lerp(this.roll || 0, 0, 0.06);
      this.player.bank = 0;
      return;
    }
    const z = this.player.z;
    const rate = this.zone.props.curveRate || 1;
    const shape = bendShape(z, rate);
    bendUniforms.uBendX.value = BEND_REST + shape * amp;
    // Positive `shape` swings the road ahead towards +x, i.e. a right-hander,
    // and the outside of a right-hander is to her left. Hence the minus.
    this.player.bank = -shape * (this.zone.props.drift || 0);
    // The other zones name their verb when its object comes into view. A
    // corner has no object, so it is named the first time it actually pulls.
    if (Math.abs(shape) > TUNE.apexShape && this.zone.props.apex) this._teach('bank', 'HUG THE INSIDE');
    // Roll follows the bend, damped: a camera that snapped to it would read as
    // the horizon twitching rather than as a corner being taken.
    this.roll = THREE.MathUtils.lerp(this.roll || 0, -shape * 0.16, Math.min(1, 2.4 * dt));
  }

  /**
   * Speed as the run delivers it: 0 at the start pace, 1 at the pace the finish
   * line is crossed at. A run is often too short to reach `pace.max`.
   */
  get sense() {
    const { start, max, ramp } = this.pace;
    const end = Math.min(max, Math.sqrt(start * start + 2 * ramp * (this.zone.length || 2000)));
    return THREE.MathUtils.clamp((this.speed - start) / Math.max(1, end - start), 0, CHASE.most);
  }

  _camera(dt) {
    const cam = this.stage.camera;
    const p = this.player;
    this._curve(dt);
    const sense = this.rush.still ? 0 : this.sense;
    // A descent already holds her low in the frame.
    const back = CHASE.back - CHASE.closer * sense * (this.zone.props.drop ? 0.4 : 1);

    // Crossing the line, swing round to her front. The victory clip is a
    // celebration and the chase camera looks at the back of her head, so from
    // the default angle it may as well not exist.
    if (this.state === 'clear') {
      this._clearT = Math.min(1, (this._clearT || 0) + dt * 0.75);
      const e = 1 - Math.pow(1 - this._clearT, 3);
      const ang = e * Math.PI * 0.87;
      // Close in as it swings: from eight metres back she is a thumbnail, and
      // the clear panel takes the bottom of the screen, so she has to be both
      // bigger and higher in frame than the chase camera leaves her.
      const r = 7.8 - e * 3.9;
      const ground = hillAt(p.z, this.hill);
      cam.position.set(p.x + Math.sin(ang) * r, ground + 2.3 + e * 0.5, p.z + Math.cos(ang) * r);
      this._tmp.set(p.x, ground + 1.9, p.z);
      cam.lookAt(this._tmp);
      return;
    }

    const targetX = p.x * 0.55;
    // Flying, the camera has to track her altitude much more closely or she
    // leaves the frame the moment she climbs.
    // Sample the hill under the CAMERA, not under the player. The camera sits
    // eight metres back, and on a slope that difference is exactly enough to
    // bury it in the road or fling it into the air.
    // Follow the deck, not the road. On the upper deck her height IS the
    // floor, so a camera that only tracks `y * 0.32` sits level with her head
    // and the road she is meant to be looking down at is off the top.
    // The camera follows the floor, but not all the way down. It sits 7.8 m
    // behind her, so at the bottom of a 5.2 m trench a straight follow put it
    // inside the wall behind her for the first frames. An eighth of the drop is
    // enough to clear the lip; more than that and she leaves the frame.
    // The trench lift is The Core's, and it must not apply to THE STACK. There
    // the lowest road is a road, not a hole to peer into: keeping most of the
    // drop parked the camera eight metres over her head and the floor change
    // read as the world moving rather than as her moving.
    const lift = (p.floor < 0 && !this.zone.props.floors) ? -p.floor * 0.12 : 0;
    const ground = hillAt(p.z + back, this.hill) + p.floor + lift;
    const air = p.y - p.floor;
    // Lower on THE STACK, and that is a clearance figure rather than a taste
    // one: from the bottom road there is a ceiling four metres over her, and a
    // camera at the usual 4.0 sat inside its ribs.
    // Lower on The Core too: the slope already lifts the camera behind her.
    const eye = this.zone.props.floors ? 3.0 : this.zone.props.drop ? 3.3 : 4.0;
    const targetY = ground + (p.flying ? 2.4 + p.y * 0.85 : eye + air * 0.32);
    cam.position.x += (targetX - cam.position.x) * Math.min(1, 7 * dt);
    // Faster on a zone where the floor itself moves. At 5 the camera took the
    // best part of a second to arrive, so the road she had just left was still
    // filling the frame while she was already somewhere else.
    cam.position.y += (targetY - cam.position.y) * Math.min(1, (this.zone.props.floors ? 11 : 5) * dt);
    this._back = THREE.MathUtils.lerp(this._back ?? back, back, Math.min(1, 3 * dt));
    cam.position.z = p.z + this._back;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.8);
      cam.position.x += (Math.random() - 0.5) * this.shake * 1.4;
      cam.position.y += (Math.random() - 0.5) * this.shake * 1.0;
    }

    // Aim at the road 16 m ahead, at that road's height, so cresting a rise
    // actually shows you the far side instead of the sky.
    this._tmp.set(
      p.x * 0.3,
      // Aimed level with HER, not with the road sixteen metres ahead.
      //
      // This is why the descent could not be seen. A constant gradient moves
      // the world, the player AND the camera by the same amount, and the
      // camera was also aimed down the slope — so the road sat exactly where
      // it sits on the flat and the whole thing was invisible. Holding the aim
      // at her own height lets the road fall away below the horizon, which is
      // the only thing that actually reads as descending.
      hillAt(p.z, this.hill) + this._dip() + p.floor + lift * 0.45 + (p.flying ? 0.9 + p.y * 0.8 : 1.7 + air * 0.28),
      p.z - 16,
    );
    cam.lookAt(this._tmp);
    this.stage.levelBackdrop?.(this.zone.props.drop ? cam.rotation.x : 0);
    if (this.roll) cam.rotateZ(this.roll);

    // Widening alone slows the far road on screen; it is paired with `closer`.
    const portrait = window.innerHeight > window.innerWidth;
    const wanted = portrait ? 74 + sense * CHASE.fovPortrait : 58 + sense * CHASE.fov;
    if (Math.abs(cam.fov - wanted) > 0.05) {
      cam.fov += (wanted - cam.fov) * Math.min(1, 3 * dt);
      cam.updateProjectionMatrix();
    }
  }

  update(dt) {
    this.time += dt;
    bendUniforms.uTime.value = this.time;

    this.safeT = Math.max(0, this.safeT - dt);
    this.player.blinking = this.safeT > 0;
    if (this.state === 'running') {
      // The surge rides on top of her own pace, so it is taken off before the
      // pace is ramped and capped, and put back after.
      const pace = Math.max(this.pace.start * 0.6, this.speed - this.surge.value);
      this.surge.update(dt);
      this.speed = Math.min(this.pace.max, pace + this.pace.ramp * dt) + this.surge.value;
      const speedRatio = (this.speed - this.pace.start) / (this.pace.max - this.pace.start);
      const beltTax = this.onBadBelt ? TUNE.beltDrainFactor : 1;
      // A fork's branch overrides the zone's own tax, which is how one side of
      // a junction can be the fast expensive road and the other the slow cheap
      // one without either of them being simply worse.
      const zoneTax = this.branchRules.drain ?? this.zone.props.drain ?? 1;
      this.charge -= TUNE.drainBase * (1 + speedRatio * TUNE.drainSpeedFactor) * beltTax * zoneTax * (this.slow ?? 1) * dt;
      // CREAM: a rolling checkpoint rather than a free one.
      const regen = this.power.regen();
      if (regen) this.charge = Math.min(TUNE.maxCharge, this.charge + regen * dt);

      // Power-ups tick before movement so a magnet grabbed this frame already
      // pulls, and an expiring FIZZ stops shielding on the frame it ends.
      // Banking a chain is the payout, and it is a number you feel.
      const banked = this.tricks.update(dt);
      if (banked) {
        this.charge = Math.min(TUNE.maxCharge, this.charge + banked.charge);
        this.run.style = this.tricks.total;
        this.run.bestChain = this.tricks.best;
        this.hud.toast(`+${banked.score} STYLE`, 'relay');
        this.hud.showTrick(this.tricks, null);
        this.sfx.relay();
      }

      for (const key of this.power.update(dt)) this.hud.toast(`${POWERUPS[key].label} OUT`, 'warn');
      this.power.attract(this.track.cells, this.player, dt);

      // SYRUP slows the world, and the drain is slowed by the same figure just
      // below. One number, applied to everything the player can perceive, so
      // the effect is exactly what it looks like.
      this.slow = this.power.has('syrup') ? POWERUPS.syrup.speed : 1;
      this.player.tempo = this.slow;
      this.player.update(dt, this.speed * this.slow, this.time);
      // STATIC keeps the trick window open, so the chain climbs instead of
      // banking. Nothing else: one rule, visible in the counter she is already
      // watching.
      if (this.power.has('static') && this.tricks.active) {
        this.tricks.timer = Math.max(this.tricks.timer, 0.6);
      }

      // Gravity does the rest of the work on a slope: you bleed speed on the
      // way up and get it back on the way down. Nothing else needed to make a
      // hill felt rather than just seen.
      if (this.hill || this.zone.props.drop) {
        // Both the pull and the ceiling are per zone. The Sugar Flats are
        // rolling country where the hills colour the pace; The Core is a
        // plunge, and a plunge that cannot take you past your own top speed is
        // just a texture on the road. The overspeed is what makes a descent
        // something you feel in your thumbs rather than something you look at.
        // On a road that only goes down, the mean slope is the zone's own pace:
        // what she feels is the steep parts against the gentle ones.
        const slope = slopeAt(this.player.z, this.hill) - (this.zone.props.drop || 0);
        if (this.zone.props.drop) this._plunge(dt);
        const pull = this.zone.props.slopePull ?? TUNE.slopePull;
        const over = this.zone.props.overspeed ?? 8;
        this.speed = Math.max(
          this.pace.start * 0.6,
          Math.min(this.pace.max + over + this.surge.value, this.speed + slope * pull * dt),
        );
      }

      this.run.distance = -this.player.z;
      this.run.time += dt;
      this._collisions();
      this._features(dt);
      this._waves(dt);
      if (this.chase.on) this._chased(dt);
      if (this.zone.props.glide) this._glide(dt);
      this._replay();
      this._cue();

      // Landing is a state transition, not an event the player object emits.
      if (!this._wasAirborne && this.player.airborne) {
        this._airFrom = this.time;
        this.airSpins = 0;
        this._teach('spin', 'TAP IN THE AIR TO SPIN');
        // Awarded at take-off on the jump's predicted length, not part-way
        // through it. Waiting until 0.62 s had elapsed left less air than the
        // flip clip needs, so BIG AIR could never actually show its animation.
        const g = this.player.gravityNow;
        const air = g < 0 ? (2 * this.player.vy) / -g : 0;
        if (!this._bigAir && air > TUNE.bigAirTime) {
          this._bigAir = true;
          this._trick('bigAir');
        }
      }
      if (!this.player.airborne) this._bigAir = false;
      if (this._wasAirborne && !this.player.airborne) {
        this.sfx.land();
      }
      this._wasAirborne = this.player.airborne;

      if (this.zone.length && this.run.distance >= this.zone.length) {
        this.run.distance = this.zone.length;
        this._finish();
      } else if (this.charge <= 0) {
        this.charge = 0;
        this._bankChain();
        this.hud.cue(null);
        this.state = 'over';
        const beat = records.submit(this.zone.id, this.run);
        this.hud.showOver(this.run, beat, this.zone);
        if (this.audio) this.audio.duck();
      } else {
        this.hud.update(this.charge, TUNE.maxCharge, this.run.distance, this.speed, this.zone.length);
        this.hud.updatePowers(this.power);
        this.hud.updateCan(this.can.pressure);
        this.hud.tickTrick(this.tricks);
      }
    } else if (this.state === 'title') {
      // Slow drift on the title screen so the city is alive before you press play.
      this.player.z -= 6 * dt;
      this.player.update(dt, 6, this.time);
    } else if (this.state === 'clear') {
      // She still has to be ticked or the victory clip is a frozen first frame.
      this.player.update(dt, 0, this.time);
    }

    bendUniforms.uPlayerZ.value = this.player.z;
    this.track.update(this.player.z, this.tier, this.time, this.speed);
    const moving = this.state === 'running';
    this.chase.update(this.player.z, this.time);
    this.descent.update(this.player.z, this.hill, this.run.distance / (this.zone.length || 1), this.time);
    this.fizz.update(dt, this.player, moving ? this.speed : 0);
    this.effects.update(dt, this.time, this.player, this.power, this.track.cells, moving ? this.speed : 0);
    this.rush.update(dt, this.player, moving ? this.speed : 0, moving ? this.sense : 0);
    if (moving) this.sfx.wind(this.sense);
    this.player.setCharge(this.charge / TUNE.maxCharge);
    this.player.setPressure(this.can.pressure, this.time);
    if (this._clearPanel > 0) {
      this._clearPanel -= dt;
      if (this._clearPanel <= 0) {
        this.hud.showClear(...this._clearArgs);
        this._clearArgs = null;
      }
    }

    this._camera(dt);
  }

  /**
   * How far below her the camera aims on a road that only falls. A fifth of the
   * slope and no more: tilted along with the road, the camera shows a flat one.
   * The fall is the gap left between the horizon and the end of the road.
   */
  _dip() {
    return this.zone.props.drop ? (hillAt(this.player.z - 16, this.hill) - hillAt(this.player.z, this.hill)) * 0.2 : 0;
  }

  /** A run can be suspended and picked back up without losing anything. */
  pause() {
    if (this.state !== 'running') return false;
    this.state = 'paused';
    this.hud.showPause(this.run, this.zone);
    if (this.audio) this.audio.duck();
    return true;
  }

  resume() {
    if (this.state !== 'paused') return false;
    this.state = 'running';
    // Not showRun(): that resets the progress bar and the best-distance label,
    // which would make resuming look like restarting.
    this.hud.hideOverlays();
    if (this.audio) this.audio.playRun(this.zone);
    return true;
  }

  intent(kind) {
    if (this.state !== 'running') return;
    if (kind === 'jump' || kind === 'pop') {
      const twice = this.time - this._lastTap < TUNE.doubleTap;
      this._lastTap = this.time;
      if (this.can.full && (twice || kind === 'pop')) {
        this._openCan();
        // Over a hole the second tap is also her second jump.
        if (kind === 'pop' || !this.player.canDouble) return;
      }
      if (kind === 'pop') return;
    }
    const p = this.player;
    if (!p.flying && !p.floors && (kind === 'jump' || kind === 'slide')) {
      if (p.stunned > 0) { this._queued = { kind, until: this.time + p.stunned + 0.1 }; return; }
      if (p.airborne && !p.grinding) {
        const fall = (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy - 2 * p.gravityNow * (p.y - p.floor)))) / -p.gravityNow;
        if (kind === 'slide') this._queued = { kind, until: this.time + 0.6 };
        else if (fall < TUNE.landEarly && !p.canDouble) { this._queued = { kind, until: this.time + fall + 0.08 }; return; }
      }
    }
    this._act(kind);
  }

  _act(kind) {
    const wasAirborne = this.player.airborne;
    const wasSliding = this.player.sliding > 0;
    const wasGrinding = !!this.player.grinding;
    const wasLane = this.player.lane;
    const second = kind === 'jump' && this.player.canDouble && this.player.stunned <= 0;
    this.player.intent(kind);
    if (this.player.lane !== wasLane) this.glide = 0;
    if (this.player.flying) return;

    if (kind === 'jump' && (!wasAirborne || wasGrinding)) {
      this.sfx.jump();
      this._trick('ollie');
    } else if (second) {
      this.sfx.jump();
      this._trick('double');
    } else if (kind === 'jump' && wasAirborne) {
      this._spin();
    } else if ((kind === 'left' || kind === 'right') && wasAirborne && !wasGrinding
               && this.zone.props.storm && this.player.lane !== wasLane) {
      // In The Storm the lane change IS the mechanic, so it is scored rather
      // than free. Rate-limited to the clip: without that, a player sweeping
      // across two lanes restarts EVADE mid-swing and it never reads.
      if (this.time - this._lastDodge > 0.5) {
        this._lastDodge = this.time;
        this._trick('dodge');
        this.sfx.slide();
      }
    } else if (kind === 'slide' && wasAirborne && !wasGrinding) {
      // Down in the air is a GRAB: worth more than an ollie, and it commits
      // you to a fast fall. Style you pay for with air control.
      this.sfx.slide();
      this._trick('grab');
    } else if (kind === 'slide' && !wasSliding && this.player.sliding > 0) {
      this.sfx.slide();
      this._trick('slide');
    }
  }
}

export { TUNE };
