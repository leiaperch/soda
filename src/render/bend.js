/**
 * Shared uniforms for the world-bend. The Ring is an orbital band, so the
 * track curves away and rolls as it recedes. Doing it in the vertex shader
 * costs nothing and sells the "you are on a giant ring" read instantly.
 * Collision stays in flat coordinates: the bend is purely a lie told to the eye.
 */
export const bendUniforms = {
  uPlayerZ: { value: 0 },
  uBendY: { value: 0.00085 },   // drop-off with distance
  uBendX: { value: 0.00042 },   // lateral curve of the ring
  uHill: { value: 0 },          // elevation amplitude, 0 on a flat zone
  uDrop: { value: 0 },          // constant gradient: a road that only descends
  uTime: { value: 0 },
};

/**
 * Elevation. Chunk geometry is baked once and recycled at many different z,
 * so a height profile cannot be baked into it. Instead the road is displaced
 * in the shader from world z, and `hillAt()` below reproduces the same curve
 * on the CPU for the camera and the courier. Collision is untouched: the
 * player and an obstacle at the same z get the same offset, so flat-space
 * maths stays correct.
 *
 * The two periods are deliberately not multiples of each other, so the
 * landscape does not visibly repeat every hill.
 */
export const HILL_A = 0.0449;   // 2*PI/140
export const HILL_B = 0.0209;   // 2*PI/300

/**
 * The CPU mirror of the vertex displacement. It has to match the shader
 * exactly, drop included: the player, the camera and every collision are
 * placed with this, and the world is drawn with the other.
 */
export function hillAt(z, amp) {
  const drop = bendUniforms.uDrop.value * (z - bendUniforms.uPlayerZ.value);
  if (!amp) return drop;
  return amp * (Math.sin(z * HILL_A) * 0.65 + Math.sin(z * HILL_B) * 0.35) + drop;
}

/** Slope at z, i.e. the derivative. Positive means the road climbs ahead. */
export function slopeAt(z, amp) {
  const drop = bendUniforms.uDrop.value;
  if (!amp) return drop;
  return amp * (Math.cos(z * HILL_A) * 0.65 * HILL_A + Math.cos(z * HILL_B) * 0.35 * HILL_B) + drop;
}

const BEND_PARS = /* glsl */`
  uniform float uPlayerZ;
  uniform float uBendY;
  uniform float uBendX;
  uniform float uHill;
  uniform float uDrop;
  uniform float uTime;
`;

// Replaces <project_vertex> wholesale so the bend is applied in *world* space,
// after the model and instance matrices. That makes it correct for merged
// chunks (identity matrix), pooled props (translation), spinning pickups
// (rotation) and InstancedMesh alike, with no per-case special pleading.
const BEND_PROJECT = /* glsl */`
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  vec4 sodaWorld = modelMatrix * mvPosition;
  float sodaD = sodaWorld.z - uPlayerZ;
  float sodaD2 = sodaD * sodaD;
  sodaWorld.y -= sodaD2 * uBendY;
  sodaWorld.x += sodaD2 * uBendX;
  sodaWorld.y += uHill * (sin(sodaWorld.z * 0.0449) * 0.65 + sin(sodaWorld.z * 0.0209) * 0.35);
  // A constant gradient, measured FROM HER, not from the world origin.
  //
  // Using absolute z made this a shear of the entire world about z = 0: the
  // road ahead went down, but everything behind the camera went UP by just as
  // much and reared into frame as two grey walls. Relative to the player it is
  // what it should be — a local slope that travels with her, with nothing
  // sinking without bound over three kilometres.
  sodaWorld.y += uDrop * (sodaWorld.z - uPlayerZ);
  mvPosition = viewMatrix * sodaWorld;
  gl_Position = projectionMatrix * mvPosition;
`;

/**
 * @param {THREE.Material} material
 * @param {string} cacheKey - one per distinct shader, or three shares programs.
 * @param {(shader: object) => void} [patch] - further edits, run after the bend.
 */
export function applyBend(material, cacheKey, patch) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPlayerZ = bendUniforms.uPlayerZ;
    shader.uniforms.uBendY = bendUniforms.uBendY;
    shader.uniforms.uBendX = bendUniforms.uBendX;
    shader.uniforms.uHill = bendUniforms.uHill;
    shader.uniforms.uDrop = bendUniforms.uDrop;
    shader.uniforms.uTime = bendUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${BEND_PARS}\nvoid main() {`)
      .replace('#include <project_vertex>', BEND_PROJECT);
    if (patch) patch(shader);
  };
  material.customProgramCacheKey = () => cacheKey;
  return material;
}
