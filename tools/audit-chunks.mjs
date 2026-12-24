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
  for (let seed = 1; seed <= SEEDS; seed++) {
    const rng = makeRng(seed * 7919);
    const pattern = pickPattern(rng, seed % 3, zone.props.flight, zone.props.storm);
    const { group } = buildChunk(rng, pattern, materials, zone);
    let n = 0;
    for (const { geometry, material } of group.children) {
      const { position, normal } = geometry.attributes;
      const key = Object.keys(materials).find((k) => materials[k] === material);
      split[key] = (split[key] || 0) + position.count / 3 / SEEDS;
      n += position.count / 3;
      for (const a of [position.array, normal.array]) {
        if (a.some((v) => !Number.isFinite(v))) { console.log(`${zone.id}: NaN in ${key}, seed ${seed}`); failed++; }
      }
    }
    counts.push(n);
  }
  const top = Math.max(...counts);
  if (top > BUDGET) failed++;
  console.log(`${zone.id.padEnd(11)} max ${String(top).padStart(6)}${top > BUDGET ? ' OVER' : '     '}  `
    + Object.entries(split).map(([k, v]) => `${k} ${Math.round(v)}`).join('  '));
}
console.log(failed ? `${failed} problem(s)` : 'all zones build');
process.exit(failed ? 1 : 0);
