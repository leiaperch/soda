import * as THREE from 'three';
import { bendUniforms } from './bend.js';

/** What a sprite looks like. The order is the `kind` read by the shader. */
export const SPRITE = {
  bubble: 0, glint: 1, ring: 2, drop: 3, streak: 4, bolt: 5, glow: 6, ripple: 7,
};

const VERTEX = /* glsl */`
  attribute vec4 place;   // xyz, half size
  attribute vec4 axis;    // half length along a direction, zero to face the camera; w = kind
  attribute vec4 tint;    // rgb, opacity
  attribute float seed;
  uniform float uPlayerZ, uBendY, uBendX, uHill, uDrop;
  varying vec2 vP;
  varying vec4 vTint;
  varying float vKind, vSeed;
  vec3 onRoad(vec3 w) {
    float d = w.z - uPlayerZ;
    w.x += d * d * uBendX;
    w.y += uHill * (sin(w.z * 0.0449) * 0.65 + sin(w.z * 0.0209) * 0.35) + uDrop * d - d * d * uBendY;
    return w;
  }
  void main() {
    vP = position.xy;
    vTint = tint;
    vKind = axis.w;
    vSeed = seed;
    vec3 at = place.xyz;
    if (vKind > 6.5) at.xz += position.xy * place.w;
    vec4 view = viewMatrix * vec4(onRoad(at), 1.0);
    if (vKind < 6.5) {
      vec3 along = mat3(viewMatrix) * axis.xyz;
      float len = length(along);
      if (len > 0.001) {
        vec3 side = cross(along, view.xyz);
        view.xyz += along * position.y + side / max(length(side), 0.0001) * position.x * place.w;
      } else {
        view.xy += position.xy * place.w;
      }
    }
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */`
  uniform float uTime;
  varying vec2 vP;
  varying vec4 vTint;
  varying float vKind, vSeed;
  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  // The colours of a soap film, by phase.
  vec3 film(float t) { return 0.62 + 0.38 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.62))); }
  float line(float d, float w) { float f = fwidth(d); return 1.0 - smoothstep(w, w + f + 0.004, abs(d)); }
  void main() {
    float r = length(vP), a = 0.0, light = 0.0;
    vec3 c = vTint.rgb;
    if (vKind < 0.5) {
      if (r > 1.0) discard;
      float turn = atan(vP.y, vP.x) / 6.2832;
      float rim = smoothstep(0.55, 0.93, r) * (1.0 - smoothstep(0.95, 1.0, r));
      float shine = 1.0 - smoothstep(0.10, 0.17, length((vP - vec2(-0.40, 0.44)) * mat2(0.75, 0.66, -0.66, 0.75) * vec2(1.0, 0.52)));
      float dot2 = 1.0 - smoothstep(0.07, 0.12, length(vP - vec2(0.45, -0.46)));
      float edge = smoothstep(0.86, 0.92, r) * (1.0 - smoothstep(0.96, 1.0, r));
      c = mix(c, film(turn * 2.0 + vSeed + r), 0.5 * rim);
      c = mix(c, c * 0.45, edge);
      c = mix(c, vec3(1.1), max(shine, dot2 * 0.8));
      a = max(max(rim * 0.85, 0.06), max(shine * 0.95, max(edge * 0.9, dot2 * 0.7)));
    } else if (vKind < 1.5) {
      vec2 q = sqrt(abs(vP));
      float d = q.x + q.y;
      float star = 1.0 - smoothstep(0.93, 0.99, d);
      float inner = 1.0 - smoothstep(0.58, 0.72, d);
      c = mix(mix(c * 0.42, c, 1.0 - smoothstep(0.80, 0.86, d)), vec3(1.15), inner);
      a = star;
    } else if (vKind < 2.5) {
      float d = r - 0.90;
      float edge = line(d, 0.034);
      float skirt = smoothstep(0.35, 0.90, r) * (1.0 - step(0.90, r));
      float rimOut = line(r - 0.945, 0.012);
      c = mix(c, film(atan(vP.y, vP.x) / 6.2832 * 2.0 + vSeed), 0.14);
      c = mix(c, c * 0.45, rimOut);
      a = max(max(edge, rimOut * 0.8), skirt * skirt * 0.42);
    } else if (vKind < 3.5) {
      // Round at the head (+y), drawn out behind.
      float w = vP.y > 0.55 ? sqrt(max(0.0, 1.0 - pow((vP.y - 0.55) / 0.45, 2.0))) : pow((vP.y + 1.0) / 1.55, 1.4);
      float x = abs(vP.x) / max(w, 0.001);
      a = 1.0 - smoothstep(0.86, 1.0, x);
      float shine = 1.0 - smoothstep(0.12, 0.3, length(vec2(vP.x + 0.3, (vP.y - 0.55) * 0.8)));
      c = mix(c * mix(0.42, 1.0, 1.0 - smoothstep(0.62, 0.8, x)), vec3(1.1), shine);
    } else if (vKind < 4.5) {
      // A lens: pointed at both ends, a white line down the middle.
      float w = 1.0 - vP.y * vP.y;
      float x = abs(vP.x) / max(w, 0.001);
      a = 1.0 - smoothstep(0.80, 1.0, x);
      c = mix(c * mix(0.5, 1.0, 1.0 - smoothstep(0.55, 0.8, x)), vec3(1.1), 1.0 - smoothstep(0.18, 0.34, x));
    } else if (vKind < 5.5) {
      float t = (vP.y * 0.5 + 0.5) * 7.0, i = floor(t), f = fract(t);
      float n0 = i < 0.5 ? 0.0 : hash(i + vSeed * 53.0) - 0.5;
      float n1 = i > 5.5 ? 0.0 : hash(i + 1.0 + vSeed * 53.0) - 0.5;
      float d = abs(vP.x - mix(n0, n1, f) * 1.25);
      float w = 1.0 - 0.75 * abs(vP.y);
      a = 1.0 - smoothstep(0.25 * w, 0.30 * w, d);
      c = mix(mix(c * 0.32, c, 1.0 - smoothstep(0.18 * w, 0.21 * w, d)), vec3(1.15), 1.0 - smoothstep(0.07 * w, 0.10 * w, d));
    } else if (vKind < 6.5) {
      a = pow(max(0.0, 1.0 - r), 1.8);
      light = 0.4;
    } else {
      a = max(line(r - 0.90, 0.05), smoothstep(0.35, 0.90, r) * (1.0 - step(0.90, r)) * 0.45);
      c *= mix(0.45, 1.0, 1.0 - line(r - 0.955, 0.012));
    }
    a *= vTint.a;
    if (a < 0.004) discard;
    // Premultiplied: 'light' is the share that adds instead of covering.
    gl_FragColor = vec4(c * a, a * (1.0 - light));
    #include <colorspace_fragment>
  }
`;

let shared = null;
const material = () => (shared ??= new THREE.ShaderMaterial({
  vertexShader: VERTEX,
  fragmentShader: FRAGMENT,
  uniforms: {
    uPlayerZ: bendUniforms.uPlayerZ, uBendY: bendUniforms.uBendY, uBendX: bendUniforms.uBendX,
    uHill: bendUniforms.uHill, uDrop: bendUniforms.uDrop, uTime: bendUniforms.uTime,
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  toneMapped: false,
}));

/**
 * Up to `max` drawn-in-the-shader sprites in one draw call, rewritten every
 * frame: `begin()`, any number of `put()`, `end()`.
 */
export class Sprites {
  constructor(scene, max) {
    this.max = max;
    this.count = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const slot = (name, size) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.place = slot('place', 4);
    this.axis = slot('axis', 4);
    this.tint = slot('tint', 4);
    this.seed = slot('seed', 1);
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, material());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    scene.add(this.mesh);
  }

  begin() { this.count = 0; }

  /** `ax, ay, az` is half the length of a stretched sprite, zero for a round one. */
  put(kind, x, y, z, size, colour, alpha, seed = 0, ax = 0, ay = 0, az = 0) {
    if (this.count >= this.max || alpha <= 0) return;
    const i = this.count++;
    this.place.setXYZW(i, x, y, z, size);
    this.axis.setXYZW(i, ax, ay, az, kind);
    this.tint.setXYZW(i, colour.r, colour.g, colour.b, alpha);
    this.seed.setX(i, seed);
  }

  end() {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (!this.count) return;
    for (const a of [this.place, this.axis, this.tint, this.seed]) a.needsUpdate = true;
  }
}
