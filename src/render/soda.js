import * as THREE from 'three';
import { bendUniforms } from './bend.js';

/**
 * "Under pressure" materials: blown translucent plastic, and the drink in it.
 *
 * Six keys, all smooth-shaded and all lit by one studio of softboxes, because
 * it is the hard white window in the reflection that reads as moulded plastic.
 */

/** Shared by every liquid. `uFizz` is a phase, not a speed: the game adds to it. */
export const sodaUniforms = {
  uFizz: { value: 0 },
};

const STUDIO_W = 256;
const STUDIO_H = 128;

/** Softboxes as [azimuth, elevation, half width, half height, power], in turns. */
const SOFTBOXES = [
  [0.12, 0.30, 0.040, 0.13, 4.5],
  [0.38, 0.22, 0.022, 0.12, 3.5],
  [0.62, 0.30, 0.045, 0.12, 4],
  [0.86, 0.24, 0.022, 0.13, 3.5],
  [0.50, 0.47, 0.500, 0.02, 2.2],
];

/** Ceiling, walls and floor of the studio when a zone names none. */
const STUDIO = ['#ffffff', '#cfdcff', '#4a4ac0'];

/**
 * An HDR studio: three painted surfaces and five hard-edged softboxes. The walls
 * bounce onto everything, so a wall complementary to a zone's drink greys it.
 */
function studioTexture([ceiling, walls, floor]) {
  const data = new Float32Array(STUDIO_W * STUDIO_H * 4);
  const top = new THREE.Color(ceiling);
  const mid = new THREE.Color(walls);
  const low = new THREE.Color(floor);
  const c = new THREE.Color();
  for (let j = 0; j < STUDIO_H; j++) {
    const el = (j + 0.5) / STUDIO_H - 0.5;            // -0.5 floor, 0.5 zenith
    for (let i = 0; i < STUDIO_W; i++) {
      const az = (i + 0.5) / STUDIO_W;
      if (el > 0) c.copy(mid).lerp(top, Math.min(1, el * 3));
      else c.copy(mid).lerp(low, Math.min(1, -el * 5));
      let power = 0.5;
      for (const [a, e, w, h, p] of SOFTBOXES) {
        const da = Math.abs(((az - a + 1.5) % 1) - 0.5);
        if (da < w && Math.abs(el - e) < h) { c.set('#ffffff'); power = p; }
      }
      const k = (j * STUDIO_W + i) * 4;
      data[k] = c.r * power; data[k + 1] = c.g * power; data[k + 2] = c.b * power; data[k + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(data, STUDIO_W, STUDIO_H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * What metal reflects: pale sky, a hard dark horizon, then the zone's floor
 * coming back up. The hard line is what separates chrome from grey plastic.
 */
function chromeTexture([, walls, floor]) {
  const data = new Float32Array(STUDIO_W * STUDIO_H * 4);
  const tint = new THREE.Color(walls), low = new THREE.Color(floor), c = new THREE.Color();
  // [elevation, colour, power], from nadir to zenith.
  const stops = [
    [-0.50, low.clone().lerp(new THREE.Color('#ffffff'), 0.35), 1.1], [-0.16, low.clone(), 0.55],
    [-0.02, new THREE.Color('#0a0a2c'), 0.5], [0.0, new THREE.Color('#0a0a2c'), 0.5],
    [0.005, new THREE.Color('#ffffff'), 2.0], [0.09, tint.clone().lerp(new THREE.Color('#e8f2ff'), 0.6), 1.15],
    [0.26, tint.clone().lerp(new THREE.Color('#5a78c8'), 0.55), 0.55], [0.5, new THREE.Color('#f4f8ff'), 1.3],
  ];
  for (let j = 0; j < STUDIO_H; j++) {
    const el = (j + 0.5) / STUDIO_H - 0.5;
    let n = 1;
    while (n < stops.length - 1 && el > stops[n][0]) n++;
    const [e0, c0, p0] = stops[n - 1], [e1, c1, p1] = stops[n];
    const t = THREE.MathUtils.clamp((el - e0) / (e1 - e0), 0, 1);
    c.copy(c0).lerp(c1, t);
    const power = p0 + (p1 - p0) * t;
    for (let i = 0; i < STUDIO_W; i++) {
      const az = (i + 0.5) / STUDIO_W;
      const lit = SOFTBOXES.some(([a, e, w, h]) => Math.abs(((az - a + 1.5) % 1) - 0.5) < w * 0.7 && Math.abs(el - e) < h);
      const k = (j * STUDIO_W + i) * 4;
      data[k] = lit ? 3.4 : c.r * power; data[k + 1] = lit ? 3.4 : c.g * power; data[k + 2] = lit ? 3.4 : c.b * power; data[k + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(data, STUDIO_W, STUDIO_H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const FRESNEL = /* glsl */`
  float sodaRim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
`;

/** Moulded plastic: a little light comes back out saturated at the rim. */
const GLOSS_OUT = /* glsl */`
  ${FRESNEL}
  outgoingLight += diffuseColor.rgb * (0.06 + 0.22 * sodaRim);
  #include <opaque_fragment>
`;

/** Thin film over metal, as on a disc: the hue turns with the viewing angle. */
const PEARL_OUT = /* glsl */`
  float sodaFace = clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0.02, 0.36, 0.68) + 1.35 * sodaFace + 0.35 * normal.x));
  film *= mix(vec3(1.0), diffuseColor.rgb * 1.5, 0.62);
  outgoingLight *= mix(vec3(1.0), diffuseColor.rgb * 1.25, 0.62);
  float shine = dot(outgoingLight, vec3(0.3333));
  outgoingLight = mix(outgoingLight, film * (0.25 + 1.1 * shine), 0.12 + 0.46 * pow(1.0 - sodaFace, 1.2));
  #include <opaque_fragment>
`;

/** Clear at the centre, dense at the rim, and opaque wherever it shines. */
const GEL_OUT = /* glsl */`
  ${FRESNEL}
  outgoingLight += diffuseColor.rgb * (0.30 + 0.55 * sodaRim);
  diffuseColor.a = clamp(mix(GEL_CLEAR, GEL_RIM, sodaRim) + dot(totalSpecular, vec3(0.5)), 0.0, 1.0);
  #include <opaque_fragment>
`;

const LIQUID_PARS = /* glsl */`
  uniform float uTime;
  uniform float uFizz;
  varying vec2 vDrink;
  float sodaHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float sodaNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sodaHash(i), sodaHash(i + vec2(1.0, 0.0)), f.x),
               mix(sodaHash(i + vec2(0.0, 1.0)), sodaHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // One bubble per cell: a thin bright ring and a dot of light, x = ring, y = body.
  vec2 sodaBubbles(vec2 p, float density) {
    vec2 id = floor(p);
    float seed = sodaHash(id);
    if (seed > density) return vec2(0.0);
    float r = 0.10 + 0.22 * sodaHash(id + 7.3);
    vec2 c = 0.5 + (vec2(sodaHash(id + 1.7), sodaHash(id + 3.1)) - 0.5) * (1.0 - 2.0 * r);
    vec2 q = fract(p) - c;
    float d = length(q);
    float aa = fwidth(d) + 0.02;
    float ring = smoothstep(r, r - aa, d) * smoothstep(r * 0.55, r * 0.95, d);
    float spark = smoothstep(r * 0.30, 0.0, length(q - vec2(-0.32, 0.36) * r));
    return vec2(max(ring, spark), smoothstep(r, r - aa, d));
  }
`;

/** A column of drink: v is metres from the surface, negative going down. */
const COLUMN_COLOR = /* glsl */`
  #include <color_fragment>
  float depth = clamp(-vDrink.y / 7.0, 0.0, 1.0);
  vec3 pure = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11))), diffuseColor.rgb, 1.3));
  vec3 drink = mix(pure * 1.1, pure * pure * 0.7, depth);
  vec2 near = sodaBubbles(vec2(vDrink.x, vDrink.y - uFizz) * 1.5, 0.42);
  vec2 far = sodaBubbles(vec2(vDrink.x + 5.0, vDrink.y - uFizz * 0.6) * 3.1, 0.38);
  float lather = -0.42 + 0.26 * sodaNoise(vec2(vDrink.x * 2.2, uTime * 0.5));
  float foam = smoothstep(lather - 0.05, lather + 0.05, vDrink.y);
  drink += near.y * 0.10 + near.x * 0.55 + far.x * 0.28;
  diffuseColor.rgb = mix(drink, vec3(0.90, 0.95, 1.0), foam);
`;

/** The open surface: drifting rafts of foam, and bubbles breaking between them. */
const LAKE_COLOR = /* glsl */`
  #include <color_fragment>
  vec2 flow = vDrink + vec2(uTime * 0.18, uTime * 0.35);
  float raft = sodaNoise(flow * 0.16) * 0.62 + sodaNoise(flow * 0.52 + 9.0) * 0.38;
  float foam = smoothstep(0.69, 0.74, raft);
  float shore = smoothstep(0.57, 0.65, raft) - foam;
  vec2 pop = sodaBubbles(flow * 0.9, 0.30);
  vec3 drink = diffuseColor.rgb * (0.82 + 0.34 * sodaNoise(flow * 0.3 + 20.0));
  drink += shore * 0.10 + pop.x * 0.30 * (1.0 - foam);
  diffuseColor.rgb = mix(drink, vec3(0.88, 0.94, 1.0), foam * 0.70);
`;

const LIQUID_OUT = /* glsl */`
  outgoingLight += diffuseColor.rgb * LIQUID_GLOW;
  #include <opaque_fragment>
`;

/**
 * She is lifted over a hill in JS, so what she wears must not be lifted again
 * by the shader. Same program, two uniforms held at zero.
 */
const flat = (applyBend) => (material, key, patch) => applyBend(material, key, (shader) => {
  shader.uniforms.uHill = { value: 0 };
  shader.uniforms.uDrop = { value: 0 };
  if (patch) patch(shader);
});

function liquid(applyBend, key, { color, glow, drinkCoord, params }) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0, ...params,
  });
  material.userData.liquid = true;
  material.defines = { ...material.defines, LIQUID_GLOW: glow };
  return applyBend(material, key, (shader) => {
    shader.uniforms.uFizz = sodaUniforms.uFizz;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec2 vDrink;\nattribute vec2 drink;\nvoid main() {')
      .replace('gl_Position = projectionMatrix * mvPosition;',
        `gl_Position = projectionMatrix * mvPosition;\n  vDrink = ${drinkCoord};`);
    shader.uniforms.uTime = bendUniforms.uTime;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${LIQUID_PARS}\nvoid main() {`)
      .replace('#include <color_fragment>', color)
      .replace('#include <opaque_fragment>', LIQUID_OUT);
  });
}

function plastic(applyBend, key, params, out, defines = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...params });
  material.defines = { ...material.defines, ...defines };
  return applyBend(material, key, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', out);
  });
}

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {Function} applyBend - `(material, cacheKey, patch)`, from materials.js.
 */
export function createSodaMaterials(renderer, applyBend) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studios = new Map();
  /** The studio for a trio of colours, baked once. */
  const bake = (colors = STUDIO) => {
    const key = colors.join();
    if (!studios.has(key)) {
      const source = studioTexture(colors);
      studios.set(key, pmrem.fromEquirectangular(source).texture);
      source.dispose();
    }
    return studios.get(key);
  };
  const studio = bake();
  const metals = new Map();
  const bakeMetal = (colors = STUDIO) => {
    const key = colors.join();
    if (!metals.has(key)) {
      const source = chromeTexture(colors);
      metals.set(key, pmrem.fromEquirectangular(source).texture);
      source.dispose();
    }
    return metals.get(key);
  };
  const metal = bakeMetal();

  const gelParams = {
    roughness: 0.07, transparent: true, depthWrite: false, envMap: studio, envMapIntensity: 1.0,
  };
  const worn = (bend) => ({
    gloss: plastic(bend, 'soda-gloss', {
      roughness: 0.13, envMap: studio, envMapIntensity: 1.05, side: THREE.DoubleSide,
    }, GLOSS_OUT),
    chrome: plastic(bend, 'soda-steel', {
      metalness: 1, roughness: 0.07, envMap: metal, envMapIntensity: 1.2, side: THREE.DoubleSide,
    }, '#include <opaque_fragment>'),
    pearl: plastic(bend, 'soda-pearl', {
      metalness: 0.45, roughness: 0.2, envMap: metal, envMapIntensity: 1.0, side: THREE.DoubleSide,
    }, PEARL_OUT),
    gel: plastic(bend, 'soda-gel', gelParams, GEL_OUT, { GEL_CLEAR: '0.14', GEL_RIM: '0.90' }),
    bubble: plastic(bend, 'soda-bubble', gelParams, GEL_OUT, { GEL_CLEAR: '0.05', GEL_RIM: '0.62' }),
    soda: liquid(bend, 'soda-column', {
      color: COLUMN_COLOR, glow: '0.42', drinkCoord: 'drink',
      params: { roughness: 0.3, envMap: studio, envMapIntensity: 0.28 },
    }),
  });
  const scenery = {
    ...worn(applyBend),
    lake: liquid(applyBend, 'soda-lake', {
      // World metres, so the foam runs unbroken across chunk seams.
      color: LAKE_COLOR, glow: '0.42', drinkCoord: '(modelMatrix * vec4(transformed, 1.0)).xz',
      params: { roughness: 0.34, envMap: studio, envMapIntensity: 0.4, side: THREE.DoubleSide },
    }),
  };
  const rider = worn(flat(applyBend));
  rider.hair = plastic(flat(applyBend), 'soda-gloss', {
    roughness: 0.34, envMap: studio, envMapIntensity: 0.8, side: THREE.DoubleSide,
  }, GLOSS_OUT);
  return {
    ...scenery,
    rider,
    /** Relight every soda material with a zone's studio. */
    setStudio(colors) {
      const envMap = bake(colors), steel = bakeMetal(colors);
      for (const set of [scenery, rider]) {
        for (const [key, material] of Object.entries(set)) material.envMap = key === 'chrome' || key === 'pearl' ? steel : envMap;
      }
    },
  };
}
