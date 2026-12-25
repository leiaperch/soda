/**
 * Builds every zone's chunks without a browser: counts triangles, and fails on
 * a NaN, an unknown decor or a missing obstacle form.
 *
 * Run: node tools/audit-chunks.mjs [seeds]
 */
import * as THREE from 'three';
import { makeRng } from '../src/core/rng.js';
import { buildChunk, pickPattern } from '../src/world/chunks.js';
import { ZONES } from '../src/world/zones.js';

const SEEDS = Number(process.argv[2]) || 6;
const BUDGET = 36000;
const plain = () => new THREE.MeshBasicMaterial();
const materials = Object.fromEntries(
  ['toon', 'chrome', 'emissive', 'glass', 'beam', 'gloss', 'gel', 'bubble', 'soda', 'lake'].map((k) => [k, plain()]),
);
let failed = 0;
for (const zone of ZONES.filter((z) => z.props.decor)) {
  const counts = [];
  const split = {};
  let held = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const rng = makeRng(seed * 7919);
    const pattern = pickPattern(rng, seed % 3, zone.props.flight, zone.props.storm);
    const { group, dressings } = buildChunk(rng, pattern, materials, zone, { rank: seed, forks: seed % 2 === 0 });
    // On screen: the road and one set of obstacles, counted with its heaviest.
    const size = (g) => g.children.reduce((sum, c) => sum + (c.isMesh ? c.geometry.attributes.position.count / 3 : 0), 0);
    const n = size(group) + Math.max(...dressings.map(size));
    const meshes = [];
    group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    held += meshes.reduce((sum, c) => sum + c.geometry.attributes.position.count / 3, 0) / SEEDS;
    for (const { geometry, material } of meshes) {
      const { position, normal } = geometry.attributes;
      const key = Object.keys(materials).find((k) => materials[k] === material);
      split[key] = (split[key] || 0) + position.count / 3 / SEEDS;
      for (const a of [position.array, normal.array]) {
        if (a.some((v) => !Number.isFinite(v))) { console.log(`${zone.id}: NaN in ${key}, seed ${seed}`); failed++; }
      }
    }
    counts.push(n);
  }
  const top = Math.max(...counts);
  if (top > BUDGET) failed++;
  console.log(`${zone.id.padEnd(11)} max ${String(top).padStart(6)}${top > BUDGET ? ' OVER' : '     '}  en memoire ${Math.round(held)}  `
    + Object.entries(split).map(([k, v]) => `${k} ${Math.round(v)}`).join('  '));
}
console.log(failed ? `${failed} problem(s)` : 'all zones build');
process.exit(failed ? 1 : 0);
