import * as THREE from 'three';
import { buildKit } from './kit.js';
import { paintFace } from './face.js';

/** Baked by `tools/build-courier.mjs`: skeleton, skinned mesh, paint. */
const MODEL_URL = 'models/courier.bin';

/**
 * Loads the courier. Resolves to null if it fails, so the caller keeps the
 * procedural placeholder rather than dropping the player into an empty scene.
 *
 * The bones keep their Mixamo names and rest turns: the clips drive them as is.
 *
 * @returns {Promise<THREE.Group|null>}
 */
export async function loadCourier(materials) {
  try {
    const response = await fetch(MODEL_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return assemble(await response.arrayBuffer(), materials);
  } catch (err) {
    console.warn('[soda] courier failed to load, keeping placeholder', err);
    return null;
  }
}

function assemble(buffer, materials) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  const base = 4 + headerLength;
  const read = (Type, [at, length]) => new Type(buffer, base + at, length);

  const rig = new THREE.Group();
  const bones = header.bones.map(({ name, at, turn }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.fromArray(at);
    bone.quaternion.fromArray(turn);
    return bone;
  });
  header.bones.forEach(({ parent }, i) => (parent < 0 ? rig : bones[parent]).add(bones[i]));
  rig.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  for (const group of header.groups) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(
      Float32Array.from(read(Int16Array, group.pos), (v) => v / 32767 * header.range), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(read(Int8Array, group.nor), 3, true));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(
      Float32Array.from(read(Uint8Array, group.col), (v) => (v / 255) ** 2), 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(read(Uint16Array, group.uv), 2, true));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(read(Uint8Array, group.si), 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(read(Uint8Array, group.sw), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(read(Uint16Array, group.index), 1));

    const material = group.mat === 'skin' ? skinMaterial() : materials.rider[group.mat];
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.frustumCulled = false;
    rig.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
  }

  rig.userData.kit = buildKit(rig, header, { ...materials, ...materials.rider });
  return rig;
}

/** Skin with the face drawn on it. Lit a little from inside, for the night zones. */
function skinMaterial() {
  const map = paintFace();
  return new THREE.MeshStandardMaterial({
    map, roughness: 0.55, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28,
  });
}
