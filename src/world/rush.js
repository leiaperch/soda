import * as THREE from 'three';
import { ALT_Y, FLIGHT_CENTRE, ROAD_HALF } from './layout.js';

/** Kerb lights: a fixed spacing, so their rhythm is her speed. */
const POST = { count: 34, gap: 6, behind: 12, height: 0.95, out: 0.35, base: 0.3 };
/** Streaks of air, kept clear of the three lanes. */
const STREAK = { count: 44, inner: 7, outer: 15, ahead: 70, behind: 10, from: 0.25, length: 7 };

const wantsStill = () => typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Colours a geometry by height, in place. */
function tint(geometry, colorAt) {
  const at = geometry.attributes.position;
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(
    Array.from({ length: at.count }, (_, i) => colorAt(at.getY(i)).toArray()).flat(), 3));
}

/**
 * What passes close to her and tells the eye how fast she goes: lights along
 * the kerb and streaks of air. Drawn only, nothing here is ever collided with.
 */
export class Rush {
  #m = new THREE.Matrix4();
  #pos = new THREE.Vector3();
  #size = new THREE.Vector3();
  #turn = new THREE.Quaternion();

  constructor(scene, materials) {
    this.still = wantsStill();
    this.posts = this.#pool(scene, new THREE.CylinderGeometry(0.045, 0.075, POST.height, 6, 2).translate(0, POST.height / 2, 0), materials.emissive, POST.count);
    this.streaks = this.#pool(scene, new THREE.BoxGeometry(0.035, 0.035, 1), materials.beam, STREAK.count);
    this.air = Array.from({ length: STREAK.count }, (_, i) => this.#seed(i / STREAK.count));
  }

  #pool(scene, geometry, material, count) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }

  /** Over the road from side to side, or right round her in a flight zone. */
  #seed(t) {
    const a = Math.random() * (this.round ? 2 : 1) * Math.PI, r = STREAK.inner + Math.random() * (STREAK.outer - STREAK.inner);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8, t, k: 0.6 + Math.random() * 0.8 };
  }

  setZone(zone) {
    const { flight, floors } = zone.props;
    // No kerb in a flight zone, and three stacked roads in a `floors` one.
    this.posts.visible = !flight && !floors;
    this.round = !!flight;
    this.lift = flight ? FLIGHT_CENTRE + ALT_Y[1] / 2 : 0;
    this.air = this.air.map((p) => this.#seed(p.t));
    const light = new THREE.Color(zone.colors.accentGlow), stem = new THREE.Color(zone.colors.accent).multiplyScalar(0.35);
    const white = new THREE.Color('#ffffff');
    tint(this.posts.geometry, (y) => (y > POST.height * 0.4 ? light : stem));
    tint(this.streaks.geometry, () => white);
  }

  /** @param {number} sense - 0 at the start pace, 1 at the pace the run ends on. */
  update(dt, player, speed, sense) {
    if (this.posts.visible) this.#updatePosts(player.z);
    this.streaks.visible = !this.still && sense > STREAK.from;
    if (this.streaks.visible) this.#updateStreaks(dt, player.z, speed, sense);
  }

  #updatePosts(z) {
    const first = Math.ceil((z + POST.behind) / POST.gap) * POST.gap;
    for (let i = 0; i < POST.count; i++) {
      this.#m.makeTranslation((i % 2 ? 1 : -1) * (ROAD_HALF + POST.out), POST.base, first - Math.floor(i / 2) * POST.gap);
      this.posts.setMatrixAt(i, this.#m);
    }
    this.posts.instanceMatrix.needsUpdate = true;
  }

  #updateStreaks(dt, z, speed, sense) {
    const span = STREAK.ahead + STREAK.behind;
    const shown = Math.min(1, (sense - STREAK.from) / (1 - STREAK.from));
    this.air.forEach((p, i) => {
      p.t += (speed * p.k * 1.4 * dt) / span;
      if (p.t > 1) Object.assign(p, this.#seed(0));
      // Thin at both ends of its path, so none pops in or out.
      const width = shown * Math.min(1, p.t * 6, (1 - p.t) * 12);
      this.#pos.set(p.x, p.y + this.lift + 0.6, z - STREAK.ahead + p.t * span);
      this.#size.set(width, width, STREAK.length * (0.4 + shown * 0.6) * p.k);
      this.streaks.setMatrixAt(i, this.#m.compose(this.#pos, this.#turn, this.#size));
    });
    this.streaks.instanceMatrix.needsUpdate = true;
  }
}
