/**
 * Plays every zone headless with four bots and prints one line per zone.
 *   idle   no input at all
 *   basic  dodges, ignores the zone's own mechanic
 *   full   dodges and uses the mechanic
 *   human  `full`, with one decision in eight missed and late timing
 *
 * Usage: node tools/audit-gameplay.mjs [seeds] [zoneId,zoneId…]
 */
import * as THREE from 'three';
import { Builder } from '../src/core/builder.js';

for (const name of Object.getOwnPropertyNames(Builder.prototype)) {
  if (name !== 'constructor' && name !== 'matrix') Builder.prototype[name] = () => {};
}
Builder.prototype.toGroup = () => {
  const group = new THREE.Group();
  group.children.find = () => ({ geometry: new THREE.BufferGeometry() });
  return group;
};
console.warn = () => {};

const { Game } = await import('../src/game/game.js');
const { ZONES } = await import('../src/world/zones.js');
const { headY } = await import('../src/world/track.js');
const { ALT_Y, FLOOR_Y, LANE_X } = await import('../src/world/layout.js');

const SEEDS = Number(process.argv[2]) || 6;
const ONLY = process.argv[3]?.split(',');
const DT = 1 / 60;
const silent = new Proxy({}, { get: () => () => {} });
const materials = new Proxy({ setStudio() {} }, { get: (c, k) => (c[k] ??= new THREE.MeshBasicMaterial()) });
const makeRnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

const airTime = (p) => (2 * p.physics.jump) / Math.abs(p.physics.gravity);

/** What each lane holds ahead, nearest first: `need` is the verb it asks for. */
function threats(g, bot) {
  const p = g.player, lanes = [[], [], []];
  const push = (lane, dist, need, src, len = 1) => { if (dist > -len - 0.6) lanes[lane].push({ dist, need, src, len }); };
  for (const o of g.track.nearObstacles(p.z, 60)) {
    if (o.hit) continue;
    const lane = o.x < -1 ? 0 : o.x > 1 ? 2 : 1;
    // What stands in a trench is seen from the road above it.
    if (Math.abs((o.lift || 0) - p.floor) > 1 && !p.floors && !(o.lift < 0)) continue;
    const dist = p.z - o.z - o.spec.d / 2;
    if (o.type === 'bumper') push(lane, dist, bot.mech ? 'seek' : 'avoid', o);
    else if (o.type === 'hedge') continue;
    else if (o.type === 'drift') push(lane, dist, 'ground', o);
    else {
      const need = { barrier: 'jump', gate: 'slide' }[o.type] || 'avoid';
      push(lane, dist, need, o, o.spec.d);
    }
  }
  for (const f of g.track.nearFeatures(p.z, 60)) {
    const z = f.z ?? f.startZ, dist = p.z - z;
    if (f.done && f.kind !== 'rail') continue;
    if (f.kind === 'gap' && !f.rafts) for (let l = 0; l < 3; l++) push(l, dist, 'gap', f);
    if (f.kind === 'gap' && f.rafts) {
      const width = f.startZ - f.endZ, clears = airTime(p) * g.speed > width + 1.5;
      for (let l = 0; l < 3; l++) {
        if (f.rafts.includes(l) || clears) push(l, dist, 'gap', f);
        else push(l, dist, 'avoid', f, width);
      }
    }
    if (f.kind === 'hole') {
      const gust = g.track.nearFeatures(p.z, 60).find((w) => w.kind === 'gust' && !w.done && w.z > f.startZ && w.z < p.z);
      for (let l = 0; l < 3; l++) {
        const lands = gust ? Math.max(0, Math.min(2, l + gust.dir)) : l;
        if (lands === f.lane) push(l, dist, 'avoid', f, f.startZ - f.endZ);
      }
    }
    if (f.kind === 'rail') push(f.lane, dist, bot.mech && dist > 0 ? 'rail' : 'avoid', f, f.startZ - f.endZ);
    if (f.kind === 'press') push(f.lane, dist, 'press', f);
    if (f.kind === 'laser') for (let l = 0; l < 3; l++) push(l, dist, f.high ? 'slide' : 'jump', f);
    if (f.kind === 'popup') push((f.to ?? f.a), dist, 'avoid', f);
    if (f.kind === 'belt' && bot.mech) push(f.lane, dist, f.dir > 0 ? 'ride' : 'drag', f, f.startZ - f.endZ);
    if (f.kind === 'spring') for (let l = 0; l < 3; l++) if (l !== f.lane) push(l, dist, 'avoid', f);
  }
  // With no RELAY, the cells are the mechanic.
  if (bot.mech && g.zone.props.relayEvery === Infinity) {
    for (const c of g.track.cells) {
      const dist = p.z - c.z;
      if (dist > 0 && dist < 40) push(Math.max(0, Math.min(2, Math.round(c.x / 2.6) + 1)), dist, 'cell', c, 0);
    }
  }
  for (const l of lanes) l.sort((a, b) => a.dist - b.dist);
  return lanes;
}

function grid(g, bot) {
  const p = g.player, seen = Math.max(18, g.speed * 1.3);
  if (p.floors) {
    const walls = g.track.nearObstacles(p.z, seen).filter((o) => o.z < p.z).map((o) => [o.lift, p.z - o.z]);
    const wet = g.track.nearFeatures(p.z, seen + 14)
      .filter((f) => f.kind === 'flood' && f.endZ < p.z && p.z - f.startZ < seen).map((f) => [FLOOR_Y[f.floor], p.z - f.startZ]);
    const soonest = (level) => Math.min(99, ...[...walls, ...wet].filter(([y]) => Math.abs(y - FLOOR_Y[level]) < 1).map(([, d]) => d));
    if (soonest(p.level) === 99) return null;
    const open = [0, 1, 2].filter((l) => Math.abs(l - p.level) === 1).sort((a, b) => soonest(b) - soonest(a))[0];
    if (soonest(open) <= soonest(p.level)) return null;
    return open > p.level ? 'jump' : 'slide';
  }
  const shut = (lane, alt) => g.track.nearObstacles(p.z, seen).some((o) => o.z < p.z
    && Math.abs(o.x - (lane - 1) * 2.6) < 1 && Math.abs(o.spec.base + 0.1 - ALT_Y[alt]) < 0.5);
  const hoop = bot.mech && g.track.nearFeatures(p.z, seen).filter((f) => f.kind === 'ring' && !f.done && f.z < p.z).sort((a, b) => b.z - a.z)[0];
  let best = null;
  for (let l = 0; l < 3; l++) for (let a = 0; a < 3; a++) {
    const cost = (shut(l, a) ? 50 : 0) + (hoop ? 4 * (Math.abs(l - hoop.lane) + Math.abs(a - hoop.alt)) : 0)
      + Math.abs(l - p.lane) + Math.abs(a - p.alt);
    if (!best || cost < best.cost) best = { cost, l, a };
  }
  if (best.l !== p.lane) return best.l < p.lane ? 'left' : 'right';
  if (best.a !== p.alt) return best.a > p.alt ? 'jump' : 'slide';
  return null;
}

/** What a lane change may cross without harm. */
const SOFT = new Set(['seek', 'gap', 'ride', 'drag', 'cell']);

function decide(g, bot) {
  const p = g.player, v = g.speed;
  if (bot.mech && g.can.full && g.track.nearObstacles(p.z, v).some((o) => o.z < p.z - 8)) return 'pop';
  if (p.flying || p.floors) return grid(g, bot);
  const lanes = threats(g, bot), sight = v * 1.25;
  const cost = (lane) => {
    let c = Math.abs(lane - p.lane) * 0.6;
    for (const t of lanes[lane]) {
      if (t.dist > sight) break;
      const near = 1.6 - t.dist / sight;
      c += { avoid: 20, jump: 2, slide: 2, gap: 2, press: 5, ground: 4, rail: -3, seek: -6, ride: -3, drag: 4, cell: -1.2 }[t.need] * near;
    }
    const step = Math.sign(lane - p.lane);
    if (step && lanes[p.lane + step].some((t) => !SOFT.has(t.need) && t.dist < v * (p.physics.laneSpeed ? 0.42 : 0.22))) c += 40;
    return c;
  };
  if (p.canDouble && p.vy < 1) {
    const hole = g.track.nearFeatures(p.z, 50).find((f) => f.kind === 'gap' && !f.rafts && p.z < f.startZ + 1 && p.z > f.endZ);
    const down = (p.vy + Math.sqrt(p.vy * p.vy + 2 * -p.gravityNow * p.y)) / -p.gravityNow;
    if (hole && p.z - v * down > hole.endZ - 1) return 'jump';
  }
  const want = [0, 1, 2].reduce((a, b) => (cost(b) < cost(a) - 0.01 ? b : a), p.lane);
  if (want !== p.lane && !p.grinding) return want < p.lane ? 'left' : 'right';
  if (bot.mech && g.track.waves.some((w) => !w.done && (w.z - p.z) / (v * 0.22) < 0.25) && !p.airborne) return 'jump';
  const next = lanes[p.lane].find((t) => t.dist > -0.4 && !['ride', 'drag', 'cell'].includes(t.need));
  if (!next) return null;
  const t = next.dist / v;
  if (next.need === 'slide' && p.airborne && t < 0.4 && p.vy < 4) return 'slide';
  if (p.airborne) return null;
  if (next.need === 'jump' && t < 0.24) return 'jump';
  if (next.need === 'gap' && t < 0.2) return 'jump';
  if (next.need === 'rail' && t < 0.3) return 'jump';
  if ((next.need === 'slide' || next.need === 'press') && t < 0.22 && p.sliding < 0.1) return 'slide';
  return null;
}

const BOTS = {
  idle: null,
  basic: { mech: false, miss: 0, wait: 0.1 },
  full: { mech: true, miss: 0, wait: 0.1 },
  human: { mech: true, miss: 0.12, wait: 0.2 },
};

function play(zone, seed, key) {
  const bot = BOTS[key];
  const g = new Game({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), materials, applyZone() {} }, silent, seed);
  g._camera = (dt) => g._curve(dt);
  const rnd = makeRnd(seed * 977 + 13);
  const r = { pops: 0, drafts: 0, wet: 0, hits: 0, falls: 0, acts: 0, low: 100, quiet: 0, causes: {}, relayLow: [], log: [] };
  const note = (c) => { r.causes[c] = (r.causes[c] || 0) + 1; };
  const hit = g._hit.bind(g), fall = g._fall.bind(g), glance = g._glance.bind(g);
  g._hit = () => {
    if (!g.power.has('fizz')) {
      r.log.push({ t: g.run.time, z: -g.player.z, v: g.speed, lane: g.player.lane, x: g.player.x, y: g.player.y });
      r.hits++;
      const p = g.player;
      const o = g.track.nearObstacles(p.z, 13).find((x) => x.hit && Math.abs(x.z - p.z) <= x.spec.d / 2 + 0.56);
      note(o ? o.type : 'rail/press');
    }
    hit();
  };
  g._fall = (l) => { r.falls++; note(l); fall(l); };
  g._glance = (o) => { note('divider'); glance(o); };
  const open = g._openCan.bind(g), slip = g._slipstream.bind(g);
  g._openCan = () => { r.pops++; open(); };
  g._slipstream = () => { r.drafts++; slip(); };
  g.start(zone);
  let wait = 0, last = 0, relays = 0, blind = 0;
  for (let i = 0; i < 60 * 240 && g.state === 'running'; i++) {
    wait -= DT; blind -= DT;
    if (bot && wait <= 0 && blind <= 0 && g.player.stunned <= 0) {
      const a = decide(g, bot);
      if (a) {
        if (rnd() < bot.miss) blind = 0.35;
        else { g.intent(a); r.acts++; r.quiet = Math.max(r.quiet, g.run.time - last); last = g.run.time; }
        wait = bot.wait;
      }
    }
    const before = g.charge;
    g.update(DT);
    if (g.run.relays > relays) { relays = g.run.relays; r.relayLow.push(before); }
    r.low = Math.min(r.low, g.charge);
  }
  r.done = !!g.run.cleared; r.part = g.run.distance / zone.length; r.time = g.run.time;
  r.top = g.speed; r.km = g.run.distance / 1000;
  return r;
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const pct = (x) => `${Math.round(x * 100)}%`.padStart(5);
if (!process.env.NOHEAD) console.log('zone        | idle fin dist choc/km | morts | basic fin choc/km | full fin choc/km jauge@relais | humain fin dist choc/km gestes/min creux(s) duree | causes (full)');
for (const zone of ZONES.filter((z) => !ONLY || ONLY.includes(z.id))) {
  const res = {};
  for (const key of Object.keys(BOTS)) res[key] = Array.from({ length: SEEDS }, (_, s) => play(zone, s + 1, key));
  const f = (k, fn) => mean(res[k].map(fn));
  const perKm = (k) => f(k, (r) => (r.hits + r.falls) / r.km).toFixed(1).padStart(5);
  const chained = res.human.flatMap((r) => r.log.map((h, i) => i > 0 && h.t - r.log[i - 1].t < 1.2));
  const causes = {};
  for (const r of res.full) for (const [c, n] of Object.entries(r.causes)) causes[c] = (causes[c] || 0) + n;
  console.log([
    zone.id.padEnd(11),
    `${pct(f('idle', (r) => +r.done))} ${pct(f('idle', (r) => r.part))} ${perKm('idle')}`,
    `morts humain a ${res.human.filter((r) => !r.done).map((r) => Math.round(r.km * 1000)).sort((a, b) => a - b).join(',') || '-'}`,
    `${pct(f('basic', (r) => +r.done))} ${perKm('basic')}`,
    `${pct(f('full', (r) => +r.done))} ${perKm('full')} ${mean(res.full.flatMap((r) => r.relayLow)).toFixed(0).padStart(4)}`,
    `${pct(f('human', (r) => +r.done))} ${pct(f('human', (r) => r.part))} ${perKm('human')} ${f('human', (r) => r.acts / r.time * 60).toFixed(0).padStart(4)} ${f('human', (r) => r.quiet).toFixed(1).padStart(5)} ${f('human', (r) => r.time).toFixed(0).padStart(4)}s`,
    `cans ${f('human', (r) => r.pops).toFixed(1)} aspi ${f('human', (r) => r.drafts).toFixed(1)}`,
    `enchaines ${pct(mean(chained.map(Number)))}`,
    JSON.stringify(causes),
  ].join(' | '));
}
if (process.env.TRACE) console.log(JSON.stringify(play(ZONES.find((z) => z.id === ONLY[0]), 3, 'full').log.map((h) => ({ ...h, t: +h.t.toFixed(1), z: h.z | 0, v: h.v | 0, x: +h.x.toFixed(1), y: +h.y.toFixed(1) }))));
process.exit(0);
