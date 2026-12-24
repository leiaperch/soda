import * as THREE from 'three';
import { Builder, disposeGroup } from '../core/builder.js';
import { resolvePalette } from './props.js';
import { finishLine, relayGate } from './soda/mechanics.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _c = new THREE.Color();
const shade = (color, m) => _c.copy(color).multiplyScalar(m).clone();

function tinted(geo, color) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = color.r;
    arr[i * 3 + 1] = color.g;
    arr[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
  return geo;
}

/**
 * CELLS: chrome-ringed charge crystals. Two InstancedMeshes (ring + glowing
 * core) so the whole field of pickups costs exactly two draw calls no matter
 * how many are on screen.
 */
export class CellPool {
  constructor(scene, materials, max = 96) {
    this.max = max;
    // The glow has to be on the OUTSIDE: a chrome shell around an emissive
    // core just hides the light. Chrome is reduced to a ring orbiting it.
    const ring = tinted(new THREE.TorusGeometry(0.62, 0.07, 6, 14), new THREE.Color('#fff4e8'));
    const core = tinted(new THREE.OctahedronGeometry(0.44, 0), new THREE.Color('#6ff2d2').multiplyScalar(1.5));

    this.ringMesh = new THREE.InstancedMesh(ring, materials.chrome, max);
    this.coreMesh = new THREE.InstancedMesh(core, materials.emissive, max);
    for (const m of [this.ringMesh, this.coreMesh]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      scene.add(m);
    }
  }

  update(items, time) {
    const n = Math.min(items.length, this.max);
    for (let i = 0; i < n; i++) {
      const c = items[i];
      _v.set(c.x, c.y + Math.sin(time * 3 + c.z * 0.2) * 0.18, c.z);
      _e.set(0.4, time * 2.2 + i, 0);
      _q.setFromEuler(_e);
      _m.compose(_v, _q, _s);
      this.ringMesh.setMatrixAt(i, _m);
      this.coreMesh.setMatrixAt(i, _m);
    }
    this.ringMesh.count = n;
    this.coreMesh.count = n;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    this.coreMesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * POWER-UPS: a caged bubble with a glowing core.
 *
 * Bigger than a CELL and shaped differently on purpose. A pickup that only
 * differs by colour is a pickup the player grabs by accident; the silhouette
 * has to say "this is not the usual thing" before the colour says which one.
 * The core is tinted per instance, so all three kinds cost two draw calls.
 */
export class PowerPool {
  constructor(scene, materials, max = 8) {
    this.max = max;

    // A can, because the game is called SODA. The first version was an
    // abstract caged bubble and it read at distance as a coloured lump with no
    // shape at all. A recognisable object beats an abstract one every time:
    // the silhouette says "pickup" and the label colour says which.
    const b = new Builder();
    const white = new THREE.Color('#ffffff');
    b.cyl('chrome', 0, -0.52, 0, 0.40, 0.40, 1.04, 14, white);
    b.cyl('chrome', 0, 0.46, 0, 0.42, 0.33, 0.12, 14, white);
    b.cyl('chrome', 0, -0.60, 0, 0.33, 0.42, 0.12, 14, white);
    b.box('chrome', 0, 0.55, 0, 0.26, 0.05, 0.12, white);          // pull tab
    b.cyl('emissive', 0, -0.30, 0, 0.425, 0.425, 0.60, 14, white); // label band
    b.cyl('emissive', 0, 0.20, 0, 0.415, 0.415, 0.08, 14, white);  // top stripe
    b.cyl('emissive', 0, -0.42, 0, 0.415, 0.415, 0.08, 14, white); // bottom stripe
    const parts = b.toGroup(materials);
    const geomFor = (mat) => parts.children.find((c) => c.material === mat).geometry;

    this.bodyMesh = new THREE.InstancedMesh(geomFor(materials.chrome), materials.chrome, max);
    this.labelMesh = new THREE.InstancedMesh(geomFor(materials.emissive), materials.emissive, max);
    // A soft halo so it is spottable from the far end of a chunk. Dim base
    // colour on purpose: the material is additive and double sided, so this
    // gets multiplied by the label tint and then again by the bloom.
    this.haloMesh = new THREE.InstancedMesh(
      tinted(new THREE.IcosahedronGeometry(0.95, 1), new THREE.Color(0.09, 0.09, 0.09)),
      materials.beam, max,
    );

    for (const m of [this.haloMesh, this.bodyMesh, this.labelMesh]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      scene.add(m);
    }
  }

  update(items, time) {
    const n = Math.min(items.length, this.max);
    for (let i = 0; i < n; i++) {
      const p = items[i];
      _v.set(p.x, p.y + Math.sin(time * 2.4 + i) * 0.2, p.z);
      // Tilted and spinning on its own axis, so the label sweeps past rather
      // than tumbling: a tumbling can is unreadable.
      _e.set(0.34, time * 2.1 + i, 0.12);
      _q.setFromEuler(_e);
      _m.compose(_v, _q, _s);
      this.bodyMesh.setMatrixAt(i, _m);
      this.labelMesh.setMatrixAt(i, _m);
      this.labelMesh.setColorAt(i, p.colour);

      const halo = 1 + Math.sin(time * 4 + i) * 0.07;
      _m.compose(_v, _q, _s.set(halo, halo, halo));
      this.haloMesh.setMatrixAt(i, _m);
      this.haloMesh.setColorAt(i, p.colour);
      _s.set(1, 1, 1);
    }
    for (const m of [this.haloMesh, this.bodyMesh, this.labelMesh]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}

/**
 * RELAY gates: the Pin Out checkpoint, and the single most important object on
 * the track, so it is built to be unmissable at 40 m/s.
 *
 * The first version was a half-torus with a sheet of glass across it, which
 * read as a shower screen. This one is a real gate: two heavy pylons, a
 * loaded gantry beam, chevrons painted on the road pointing into it, and an
 * additive light curtain instead of a solid pane. Additive is the whole
 * difference between "a surface" and "light".
 */
export class RelayPool {
  constructor(scene, materials, count = 5) {
    this.scene = scene;
    this.materials = materials;
    this.count = count;
    this.slots = [];
    this.template = null;
  }

  _buildTemplate(zone) {
    const b = new Builder({ outward: true });
    relayGate(b, resolvePalette(zone));
    return b.toGroup(this.materials);
  }

  /** Rebuild for a zone. Geometry is shared across every live gate. */
  setZone(zone) {
    for (const g of this.slots) this.scene.remove(g);
    this.slots.length = 0;
    if (this.template) disposeGroup(this.template);

    this.template = this._buildTemplate(zone);
    for (let i = 0; i < this.count; i++) {
      const g = new THREE.Group();
      for (const child of this.template.children) {
        const mesh = new THREE.Mesh(child.geometry, child.material);
        mesh.frustumCulled = false;
        g.add(mesh);
      }
      g.visible = false;
      this.scene.add(g);
      this.slots.push(g);
    }
  }

  update(items, time) {
    for (let i = 0; i < this.slots.length; i++) {
      const g = this.slots[i];
      const item = items[i];
      if (!item) { g.visible = false; continue; }
      g.visible = true;
      g.position.set(0, 0, item.z);
      // A slow breathing scale on the whole gate reads at distance far better
      // than any flashing texture would.
      const pulse = 1 + Math.sin(time * 2.4 + i) * 0.012;
      g.scale.set(pulse, pulse, 1);
    }
  }
}

/**
 * The end of a zone. Deliberately not a bigger RELAY: a checkpoint means
 * "keep going" and a finish means "stop", so it has to read as a different
 * kind of object from a hundred metres out. Chequered banner, gold, and a
 * flat wall of light rather than a curtain you pass through.
 */
export class FinishGate {
  constructor(scene, materials) {
    this.scene = scene;
    this.materials = materials;
    this.group = null;
  }

  setZone(zone) {
    if (this.group) { this.scene.remove(this.group); disposeGroup(this.group); }
    const b = new Builder({ outward: true });
    finishLine(b, resolvePalette(zone));
    this.group = b.toGroup(this.materials);
    this.group.visible = false;
    this.scene.add(this.group);
  }

  update(finishZ, playerZ, time) {
    if (!this.group) return;
    // Only worth drawing once it is plausibly in view.
    const visible = finishZ !== null && (playerZ - finishZ) < 420;
    this.group.visible = visible;
    if (!visible) return;
    this.group.position.set(0, Math.sin(time * 1.8) * 0.08, finishZ);
  }
}
