import * as THREE from 'three';
import { Sprites, SPRITE } from '../render/sprites.js';
import { POWERUPS } from '../game/powerups.js';
import { bendUniforms } from '../render/bend.js';

const PARTICLES = 150;
const SPRITES = 230;
/** Centre of her body above the ground, and the cap of the can on her back. */
const CHEST = 1.05;
const CAP = { y: 1.62, z: 0.34 };
/** Share of a drink left under which its effect blinks, like its chip. */
const ENDING = 0.25;
/** Cells the magnet draws a line to, nearest first in the list. */
const MAGNET_LINES = 7;

const col = (hex) => new THREE.Color(hex);
const WHITE = col('#ffffff'), ICE = col('#7cc4ff'), MINT = col('#2fe6c4');
const DRINK = col('#00c9a8'), CELL = col('#19e0b4');
/** CREAM is named for its colour, too pale to be seen on a light road. */
const CHARGE = col('#4aa8ff');
const DRAFT = [col('#38b6ff'), col('#7a5cff'), col('#ff2e93')];
const TAU = Math.PI * 2;

const wantsStill = () => typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

const SHELL_VERTEX = /* glsl */`
  uniform float uTime;
  varying vec3 vN, vV;
  void main() {
    vec3 p = position * (1.0 + 0.022 * sin(uTime * 7.0 + position.y * 4.0) + 0.016 * sin(uTime * 9.0 + position.x * 5.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

/** A soap film: nothing at the centre, colour at the rim, a window reflected twice. */
const SHELL_FRAGMENT = /* glsl */`
  uniform float uTime, uShow;
  varying vec3 vN, vV;
  float pane(vec2 p, vec2 at, vec2 size, float turn) {
    float c = cos(turn), s = sin(turn);
    vec2 q = abs(mat2(c, -s, s, c) * (p - at)) / size;
    return 1.0 - smoothstep(0.82, 1.0, pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25));
  }
  void main() {
    vec3 n = normalize(vN);
    float face = clamp(dot(n, normalize(vV)), 0.0, 1.0);
    float rim = pow(1.0 - face, 2.4);
    float swirl = sin(n.y * 5.0 + uTime * 1.3 + sin(n.x * 4.0 - uTime)) * 0.16;
    vec3 film = 0.60 + 0.42 * cos(6.2832 * (face * 1.5 + swirl + uTime * 0.05 + vec3(0.0, 0.33, 0.62)));
    vec3 c = mix(film, vec3(0.10, 0.90, 0.74), 0.45);
    float edge = smoothstep(0.30, 0.16, face);
    c = mix(c, c * 0.5, edge * edge);
    float shine = max(pane(n.xy, vec2(-0.52, 0.56), vec2(0.15, 0.065), -0.78), pane(n.xy, vec2(0.60, -0.52), vec2(0.12, 0.045), -0.85) * 0.6);
    float a = max(max(rim * 1.25, edge * 0.85), shine * 0.95) * uShow;
    a = min(a + 0.05 * uShow, 1.0);
    c = mix(c, vec3(1.2), shine);
    gl_FragColor = vec4(c * a, a * 0.9);
    #include <colorspace_fragment>
  }
`;

function soapBubble() {
  const material = new THREE.ShaderMaterial({
    vertexShader: SHELL_VERTEX,
    fragmentShader: SHELL_FRAGMENT,
    uniforms: { uTime: bendUniforms.uTime, uShow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), material);
  mesh.position.y = CHEST;
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

/**
 * Everything that happens around her: the opened can, the five other drinks,
 * the slipstream, a crash. Drawn only, no rule reads it.
 */
export class Effects {
  #next = 0;
  #owed = 0;
  #shown = 0;

  constructor(scene, player) {
    this.still = wantsStill();
    this.sprites = new Sprites(scene, SPRITES);
    this.shell = soapBubble();
    player.root.add(this.shell);
    this.parts = Array.from({ length: PARTICLES }, () => ({ life: 0 }));
  }

  reset() {
    for (const p of this.parts) p.life = 0;
    this.#shown = 0;
    this.shell.visible = false;
  }

  /** `ride` 1 keeps a particle level with her, 0 leaves it where it was born. */
  #emit(kind, x, y, z, o) {
    const p = this.parts[this.#next];
    this.#next = (this.#next + 1) % PARTICLES;
    Object.assign(p, {
      kind, x, y, z, vx: 0, vy: 0, vz: 0, fall: 0, from: 0.1, to: 0.1, alpha: 1, tail: 0, ride: 0,
      colour: WHITE, seed: Math.random(), ax: 0, ay: 0, az: 0,
    }, o);
    p.life = p.span = o.span ?? 0.5;
  }

  #many(n) { return this.still ? Math.ceil(n / 4) : n; }

  #shock(x, y, z, colour, to, span = 0.42) {
    this.#emit(SPRITE.ring, x, y, z, { from: 0.3, to: this.still ? to * 0.5 : to, span, colour, ride: 1 });
  }

  /** `born` is how far from the centre a particle starts. */
  #spray(kind, n, x, y, z, { out, up, back = 0, size, fall = 0, span, colours, tail = 0, ride = 0, born = 0.35 }) {
    for (let i = this.#many(n); i > 0; i--) {
      const a = Math.random() * TAU, v = rand(out * 0.45, out);
      const r = rand(size[0], size[1]);
      this.#emit(kind, x + Math.cos(a) * born, y + Math.sin(a) * born, z, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 + rand(0, up), vz: rand(-1, 1) * out * 0.4 + back,
        fall, from: r, to: kind === SPRITE.bubble ? r * 1.5 : r * 0.6, span: rand(span * 0.6, span),
        colour: colours[i % colours.length], tail, ride,
      });
    }
  }

  /** The can on her back blows its cap. */
  pop(p) {
    const y = p.y + CAP.y, z = p.z + CAP.z;
    this.#shock(p.x, p.y + CHEST, p.z, MINT, 3.4, 0.5);
    this.#spray(SPRITE.bubble, 26, p.x, y, z, { out: 8, up: 3, size: [0.05, 0.2], span: 0.8, colours: [MINT, ICE, WHITE], ride: 0.92, born: 0.7 });
    this.#spray(SPRITE.drop, 14, p.x, y, z, { out: 9, up: 5, size: [0.05, 0.09], span: 0.6, colours: [MINT, DRINK], fall: -16, tail: 0.035, ride: 0.92, born: 0.6 });
    this.#spray(SPRITE.glint, 7, p.x, y, z, { out: 7, up: 2, size: [0.2, 0.42], span: 0.5, colours: [MINT, ICE], ride: 0.95, born: 0.8 });
  }

  /** An obstacle bursting on the bubble. */
  smash(x, y, z) {
    this.#shock(x, y, z, MINT, 2.8, 0.36);
    this.#spray(SPRITE.bubble, 22, x, y, z, { out: 10, up: 4, back: -14, size: [0.08, 0.3], span: 0.7, colours: [MINT, ICE, WHITE], born: 0.6 });
    this.#spray(SPRITE.glint, 9, x, y, z, { out: 9, up: 3, back: -14, size: [0.25, 0.55], span: 0.5, colours: [MINT, ICE], born: 0.7 });
  }

  /** A crash: some of her charge is spilt on the road. */
  spill(p) {
    this.#spray(SPRITE.drop, 24, p.x, p.y + CHEST, p.z, { out: 6, up: 6, back: -16, size: [0.05, 0.11], span: 0.75, colours: [DRINK, MINT], fall: -15, tail: 0.03 });
    this.#spray(SPRITE.bubble, 8, p.x, p.y + CHEST, p.z, { out: 4, up: 4, back: -16, size: [0.06, 0.16], span: 0.6, colours: [MINT] });
  }

  /** The air behind an obstacle, on the side it stood. */
  draft(p, side, row) {
    const colour = DRAFT[Math.min(row, DRAFT.length) - 1];
    for (let i = this.#many(9 + row * 3); i > 0; i--) {
      this.#emit(SPRITE.streak, p.x + side * rand(0.75, 1.7), p.y + rand(0.25, 2.1), p.z - rand(1, 7), {
        vx: -side * rand(0.4, 2.2), vz: rand(13, 20), from: rand(0.05, 0.11), to: 0.04, span: rand(0.35, 0.6),
        colour, az: rand(0.9, 1.9), ax: -side * 0.12, ride: 1,
      });
    }
    this.#emit(SPRITE.glint, p.x + side * 0.7, p.y + 1.25, p.z, { from: 0.3 + row * 0.12, to: 0.05, span: 0.35, colour, ride: 1 });
  }

  /** A drink picked up, whichever it is. */
  drink(p, colour) {
    this.#shock(p.x, p.y + CHEST, p.z, colour, 2.3);
    this.#spray(SPRITE.glint, 8, p.x, p.y + CHEST, p.z, { out: 4.5, up: 2, size: [0.18, 0.38], span: 0.5, colours: [colour], ride: 1, born: 0.6 });
  }

  /** A cell collected: two stars under DOUBLE, one otherwise. */
  cell(p, doubled) {
    const colour = doubled ? POWERUPS.double.colour : CELL;
    for (let i = doubled ? 2 : 1; i > 0; i--) {
      this.#emit(SPRITE.glint, p.x + rand(-0.5, 0.5), p.y + rand(0.9, 1.7), p.z - 0.3, {
        vy: 2.4, from: doubled ? 0.42 : 0.3, to: 0.05, span: 0.3, colour, ride: 1,
      });
    }
  }

  /** @param {{active: Map, remaining: Function}} power @param {object[]} cells */
  update(dt, time, player, power, cells, speed) {
    this.sprites.begin();
    this.#updateShell(dt, time, player, power, speed);
    for (const key of power.active.keys()) {
      const left = power.remaining(key);
      const blink = left < ENDING && !this.still ? 0.55 + 0.45 * Math.sin(time * 26) : 1;
      this.#aura(key, time, player, cells, blink);
    }
    this.#updateParts(dt, speed);
    this.sprites.end();
  }

  #updateShell(dt, time, player, power, speed) {
    const on = power.has('fizz');
    this.#shown = Math.max(0, Math.min(1, this.#shown + (on ? dt * 6 : -dt * 9)));
    this.shell.visible = this.#shown > 0;
    if (!this.shell.visible) return;
    const ending = on && power.remaining('fizz') < ENDING && !this.still;
    this.shell.material.uniforms.uShow.value = this.#shown * (ending ? 0.6 + 0.4 * Math.sin(time * 26) : 1);
    // It overshoots as it blows up, and swells as it bursts.
    const k = on ? this.#shown * (1 + 0.5 * (1 - this.#shown)) : 1.35 - 0.35 * this.#shown;
    this.shell.scale.set(1.2 * k, 1.42 * k, 1.2 * k);
    if (on && speed > 0) this.#jet(dt, player);
  }

  /** Foam streaming from the can while it lasts, to both sides of her. */
  #jet(dt, p) {
    this.#owed += dt * (this.still ? 10 : 46);
    for (; this.#owed >= 1; this.#owed -= 1) {
      const side = Math.random() < 0.5 ? -1 : 1, r = rand(0.04, 0.16);
      this.#emit(SPRITE.bubble, p.x + side * rand(0.1, 0.3), p.y + CAP.y + rand(-0.4, 0.1), p.z + CAP.z, {
        vx: side * rand(0.8, 3.2), vy: rand(-0.6, 2.2), vz: rand(3, 7), from: r * 0.5, to: r * 1.7,
        span: rand(0.35, 0.6), colour: Math.random() < 0.35 ? ICE : MINT, ride: 1,
      });
    }
  }

  #aura(key, time, p, cells, k) {
    const { colour } = POWERUPS[key];
    if (key === 'magnet') this.#magnet(time, p, cells, colour, k);
    else if (key === 'double') this.#double(time, p, colour, k);
    else if (key === 'syrup') this.#syrup(time, p, colour, k);
    else if (key === 'static') this.#static(time, p, colour, k);
    else if (key === 'cream') this.#cream(time, p, k);
  }

  /** Rings closing in on her, and a line to every cell she is pulling. */
  #magnet(time, p, cells, colour, k) {
    const y = p.y + CHEST;
    const rings = this.still ? 1 : 3;
    for (let i = 0; i < rings; i++) {
      const t = this.still ? 0.4 : (time * 0.85 + i / rings) % 1;
      this.sprites.put(SPRITE.ring, p.x, y, p.z, 2.35 - 1.75 * t, colour, Math.sin(t * Math.PI) * k, i * 0.3);
    }
    let lines = 0;
    for (const c of cells) {
      const dz = c.z - p.z;
      if (dz > 1 || dz < -POWERUPS.magnet.radius || lines >= MAGNET_LINES) continue;
      const dx = c.x - p.x, dy = c.y - y;
      this.sprites.put(SPRITE.streak, p.x + dx / 2, y + dy / 2, p.z + dz / 2, 0.1, colour, 0.9 * k, 0, dx / 2, dy / 2, dz / 2);
      lines++;
    }
  }

  /** Gold stars orbiting her in pairs. */
  #double(time, p, colour, k) {
    const turn = this.still ? 0 : time * 2.6;
    for (let i = 0; i < 8; i++) {
      const pair = i >> 1, a = turn * (pair % 2 ? -1 : 1) + pair * 1.7 + (i % 2) * Math.PI;
      const twinkle = this.still ? 0.8 : 0.55 + 0.45 * Math.sin(time * 9 + i * 2.3);
      this.sprites.put(SPRITE.glint, p.x + Math.cos(a) * (0.95 + pair * 0.08), p.y + 0.45 + pair * 0.45, p.z + Math.sin(a) * 0.9,
        0.2 + 0.24 * twinkle, colour, (0.6 + 0.4 * twinkle) * k);
    }
  }

  /** Slow drops running down around her, and slow ripples where they land. */
  #syrup(time, p, colour, k) {
    const t0 = this.still ? 0 : time;
    for (let i = 0; i < 9; i++) {
      const t = (t0 * 0.42 + hash(i + 1)) % 1, a = i * 2.4;
      const len = 0.16 + 0.2 * Math.sin(t * Math.PI);
      this.sprites.put(SPRITE.drop, p.x + Math.cos(a) * 0.95, p.y + 2.25 * (1 - t * t) + 0.1, p.z + Math.sin(a) * 0.8,
        0.075 + 0.04 * hash(i + 9), colour, Math.min(1, t * 8, (1 - t) * 6) * k, 0, 0, -len, 0);
    }
    const ground = p.y + 0.07;
    for (let i = 0; i < 3; i++) {
      const t = this.still ? 0.5 : (time * 0.5 + i / 3) % 1;
      this.sprites.put(SPRITE.ripple, p.x, ground, p.z, 0.5 + 1.5 * t, colour, (1 - t) * 0.95 * k);
    }
  }

  /** Short arcs jumping between points around her. */
  #static(time, p, colour, k) {
    const tick = Math.floor(time * (this.still ? 1.5 : 11));
    const on = (n) => {
      const a = hash(n) * TAU;
      return [p.x + Math.cos(a) * 0.95, p.y + 0.2 + hash(n + 0.37) * 1.95, p.z + Math.sin(a) * 0.55];
    };
    for (let i = 0; i < 5; i++) {
      const n = tick * 7 + i * 3.1, a = on(n), b = on(n + 1.3);
      const half = a.map((v, j) => (b[j] - v) / 2);
      this.sprites.put(SPRITE.bolt, a[0] + half[0], a[1] + half[1], a[2] + half[2], 0.34, colour, k, hash(n + 2), ...half);
    }
  }

  /** Light climbing round her, the way the charge bar does. */
  #cream(time, p, k) {
    this.sprites.put(SPRITE.ripple, p.x, p.y + 0.07, p.z, 1.15, CHARGE, 0.9 * k);
    for (let i = 0; i < 10; i++) {
      const t = this.still ? 0.5 : (time * 0.95 + hash(i + 3)) % 1, a = i * 2.4 + time * 0.8;
      this.sprites.put(SPRITE.streak, p.x + Math.cos(a) * 0.92, p.y + 0.2 + t * 2.1, p.z + Math.sin(a) * 0.8,
        0.085, CHARGE, Math.sin(t * Math.PI) * k, 0, 0, 0.42, 0);
      if (i % 3 === 0) this.sprites.put(SPRITE.glint, p.x + Math.cos(a) * 0.92, p.y + 0.65 + t * 2.1, p.z + Math.sin(a) * 0.8, 0.26, CHARGE, Math.sin(t * Math.PI) * k);
    }
  }

  #updateParts(dt, speed) {
    for (const p of this.parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      const t = 1 - p.life / p.span;
      p.vy += p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += (p.vz - speed * p.ride) * dt;
      // Fast at first, then it settles: the shape of anything that bursts.
      const eased = 1 - (1 - t) ** 3;
      const size = p.from + (p.to - p.from) * eased;
      const fade = Math.min(1, t * 12, (1 - t) * 2.2);
      this.sprites.put(p.kind, p.x, p.y, p.z, size, p.colour, p.alpha * fade, p.seed,
        p.ax + p.vx * p.tail, p.ay + p.vy * p.tail, p.az + p.vz * p.tail);
    }
  }
}
