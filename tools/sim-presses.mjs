/**
 * Headless check of THE BOTTLING PLANT's hammers: a press may only hit her on
 * the frame she passes under it.
 *
 * Bots run the zone on several seeds. Every hammer hit is logged with the
 * distance between her and the head that caused it.
 *
 * Run: node tools/sim-presses.mjs
 */
import * as THREE from 'three';
import { Game } from '../src/game/game.js';
import { ZONES } from '../src/world/zones.js';

const DT = 1 / 60;
const SEEDS = 12;
/** Furthest she can travel past a head within one step, plus the trigger margin. */
const reach = (speed) => speed * DT + 0.2;

const silent = new Proxy({}, { get: () => () => {} });
/** One stub material per key: the pools look their meshes up by identity. */
const stubMaterials = () => new Proxy({ setStudio() {} }, {
  get: (cache, key) => (cache[key] ??= new THREE.MeshBasicMaterial()),
});

function makeGame(seed) {
  const stage = {
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
    materials: stubMaterials(), applyZone() {},
  };
  const game = new Game(stage, silent, seed);
  game._camera = () => {};
  return game;
}

/** Dodges by lane only and wanders between hammers, the way a player does. */
function wander(game, rng) {
  if (rng() < 0.03) game.intent(rng() < 0.5 ? 'left' : 'right');
}

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let hits = 0;
let phantom = 0;
let worst = 0;
const zone = ZONES.find((z) => z.id === 'foundry');

// One game, replayed: building the chunk geometry is what costs time here.
const game = makeGame(1);
const crash = game._hit.bind(game);
let done = new Set();
game._hit = () => {
  const p = game.player;
  const struck = game.track.nearFeatures(p.z, 90).find((f) => f.kind === 'press' && f.done && !done.has(f));
  if (struck) {
    const past = struck.z - p.z;
    hits++;
    worst = Math.max(worst, past);
    if (past > reach(game.speed)) phantom++;
  }
  crash();
};

for (let seed = 1; seed <= SEEDS; seed++) {
  const rng = mulberry(seed);
  game.start(zone);
  for (let i = 0; i < 60 * 120 && game.state === 'running'; i++) {
    done = new Set(game.track.nearFeatures(game.player.z, 90).filter((f) => f.done));
    wander(game, rng);
    game.charge = 100;
    game.update(DT);
  }
}

console.log(`${hits} hammer hits over ${SEEDS} runs, ${phantom} from a hammer already behind her (furthest ${worst.toFixed(1)} m)`);
process.exit(phantom ? 1 : 0);
