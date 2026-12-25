/**
 * Measures how much each zone repeats its obstacles, over full headless runs.
 *
 * Usage: node tools/audit-repetition.mjs [seeds] [zoneId,zoneId…]
 * With one zone, also prints the forms of the first run in the order she meets them.
 */
import * as THREE from 'three';
import { Builder } from '../src/core/builder.js';

let built = [];
for (const name of Object.getOwnPropertyNames(Builder.prototype)) {
  if (name !== 'constructor' && name !== 'matrix') Builder.prototype[name] = () => {};
}
Builder.prototype.toGroup = () => {
  const group = new THREE.Group();
  group.children.find = () => ({ geometry: new THREE.BufferGeometry() });
  group.userData.forms = built;
  built = [];
  return group;
};
console.warn = () => {};

const { BARRIERS, GATES, BLOCKS, PANELS, HEDGES } = await import('../src/world/soda/index.js');
for (const family of [BARRIERS, GATES, BLOCKS, PANELS, HEDGES]) {
  for (const name of Object.keys(family)) family[name] = (b, pal, x, z) => { built.push({ name, x, z }); };
}
const { Game } = await import('../src/game/game.js');
const { ZONES } = await import('../src/world/zones.js');

const SEEDS = Number(process.argv[2]) || 12;
const ONLY = process.argv[3]?.split(',');
/** Reading distance ahead of her, in metres. */
const SIGHT = 100;
const silent = new Proxy({}, { get: () => () => {} });
const materials = new Proxy({ setStudio() {} }, { get: (c, k) => (c[k] ??= new THREE.MeshBasicMaterial()) });

/** Every obstacle of one run, in the order she meets them. */
function run(zone, seed) {
  const g = new Game({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), materials, applyZone() {} }, silent, seed);
  g._camera = g._hit = g._fall = g._glance = () => {};
  g.start(zone);
  const slots = new Map();
  for (let i = 0; i < 30 * 240 && g.state === 'running'; i++) {
    for (const s of g.track.slots) if (!slots.has(s.index)) slots.set(s.index, { variant: g.track.variants.indexOf(s.variant), zStart: s.zStart, forms: s.variant.dressings.find((d) => d.visible).userData.forms, obstacles: s.obstacles, features: s.features });
    g.charge = 80;
    g.update(1 / 30);
  }
  const met = [], chunks = [...slots.values()].filter((s) => -s.zStart < zone.length);
  for (const { zStart, forms, obstacles } of chunks) {
    for (const o of obstacles) {
      const form = forms.find((f) => Math.abs(f.x - o.x) < 0.01 && Math.abs(f.z - (o.z - zStart)) < 0.01);
      met.push({ z: -o.z, x: o.x, type: o.type, form: form ? form.name : o.type });
    }
  }
  const features = {};
  for (const f of chunks.slice(1).flatMap((s) => s.features)) (features[f.kind] ||= []).push(f.endZ === undefined ? 0 : f.startZ - f.endZ);
  met.sort((a, b) => a.z - b.z || a.x - b.x);
  const layout = (s) => s.obstacles.map((o) => `${o.type}${o.x}${(o.z - s.zStart).toFixed(0)}`).sort().join();
  return { met, features, layouts: new Set(chunks.slice(1).map(layout)).size, empty: chunks.slice(1).filter((s) => !s.obstacles.length).length / (chunks.length - 1) };
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const share = (list, key) => {
  const n = {};
  for (const o of list) n[o[key]] = (n[o[key]] || 0) + 1;
  const [top, count] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
  return { top, part: count / (list.length || 1), kinds: Object.keys(n).length };
};
const streak = (list, key) => {
  let best = 0, now = 0;
  list.forEach((o, i) => { now = i && list[i - 1][key] === o[key] ? now + 1 : 1; best = Math.max(best, now); });
  return best;
};
const same = (list, key) => mean(list.slice(1).map((o, i) => +(list[i][key] === o[key])));
/** Among the obstacles in sight at once, the share that wears the commonest `key`. */
const inSight = (list, key) => mean(list.map((o) => list.filter((p) => p.z >= o.z && p.z < o.z + SIGHT)).filter((v) => v.length > 2).map((v) => share(v, key).part));

const pct = (x) => `${Math.round(x * 100)}%`.padStart(4);
console.log('zone        | obst/100m | troncons vides | dispositions | objets vus | objet n1        | geste n1      | suivant = meme objet / geste | suite max objet / geste | en vue : meme objet / geste');
for (const zone of ZONES.filter((z) => !ONLY || ONLY.includes(z.id))) {
  const runs = Array.from({ length: SEEDS }, (_, s) => run(zone, s + 1));
  const f = (fn) => mean(runs.map(fn));
  const all = runs.flatMap((r) => r.met), form = share(all, 'form'), type = share(all, 'type');
  console.log([
    zone.id.padEnd(11), f((r) => r.met.length / zone.length * 100).toFixed(1).padStart(4), pct(f((r) => r.empty)), f((r) => r.layouts).toFixed(1).padStart(4),
    f((r) => share(r.met, 'form').kinds).toFixed(1).padStart(4),
    `${pct(form.part)} ${form.top.padEnd(11)}`, `${pct(type.part)} ${type.top.padEnd(8)}`,
    `${pct(f((r) => same(r.met, 'form')))} /${pct(f((r) => same(r.met, 'type')))}`,
    `${f((r) => streak(r.met, 'form')).toFixed(1).padStart(4)} (${Math.max(...runs.map((r) => streak(r.met, 'form')))}) / ${f((r) => streak(r.met, 'type')).toFixed(1)} (${Math.max(...runs.map((r) => streak(r.met, 'type')))})`,
    `${pct(f((r) => inSight(r.met, 'form')))} /${pct(f((r) => inSight(r.met, 'type')))}`,
  ].join(' | '));
  const kinds = [...new Set(runs.flatMap((r) => Object.keys(r.features)))];
  if (kinds.length) {
    console.log(`            mecanique : ${kinds.map((k) => {
      const lengths = runs.map((r) => r.features[k] || []), metres = mean(lengths.map((l) => l.reduce((a, b) => a + b, 0)));
      return `${k} ${mean(lengths.map((l) => l.length)).toFixed(0)} par partie${metres ? `, ${pct(metres / zone.length)} de la route` : ''}`;
    }).join(' ; ')}`);
  }
  if (ONLY?.length === 1) {
    const n = {};
    for (const o of all) n[`${o.type}:${o.form}`] = (n[`${o.type}:${o.form}`] || 0) + 1;
    console.log(Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${k} ${pct(c / all.length)}`).join('  '));
    console.log(runs[0].met.map((o) => `${o.z.toFixed(0)}:${o.form}`).join(' '));
  }
}
process.exit(0);
