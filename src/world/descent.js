import * as THREE from 'three';
import { hillAt } from '../render/materials.js';

/** Where the core hangs, from her: far enough to be a place, near enough to clear the camera's far plane. */
const AWAY = 560;
/** Its radius when she starts and when she arrives. */
const FROM = 46;
const TO = 120;

/**
 * What lies at the bottom of a road that only goes down. It grows as she falls
 * towards it, which is the one cue a slope alone cannot give: a slope looks the
 * same at the top and at the bottom.
 */
export class Descent {
  constructor(scene) {
    this.group = new THREE.Group();
    const basic = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...o });
    const ball = new THREE.SphereGeometry(1, 36, 24);
    const normal = ball.attributes.normal, colors = new Float32Array(normal.count * 3);
    const top = new THREE.Color('#fff7d0'), mid = new THREE.Color('#ff4fb0'), low = new THREE.Color('#5a2aff'), c = new THREE.Color();
    for (let i = 0; i < normal.count; i++) {
      const y = normal.getY(i);
      if (y > 0) c.lerpColors(mid, top, y); else c.lerpColors(mid, low, -y);
      c.toArray(colors, i * 3);
    }
    ball.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.group.add(new THREE.Mesh(ball, basic({ vertexColors: true })));
    for (const [r, opacity] of [[1.25, 0.34], [1.6, 0.2], [2.1, 0.12]]) {
      const halo = new THREE.Mesh(new THREE.CircleGeometry(r, 48), basic({ color: '#ffc8ea', transparent: true, opacity, depthWrite: false }));
      halo.position.z = -1.1;
      this.group.add(halo);
    }
    this.rings = [[1.5, '#5fe8ff'], [1.85, '#fff27a'], [2.25, '#ffffff']].map(([r, color], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 72), basic({ color }));
      ring.rotation.set(1.2 + i * 0.25, i * 0.5, 0);
      this.group.add(ring);
      return ring;
    });
    this.group.visible = false;
    this.group.traverse((m) => { m.frustumCulled = false; });
    scene.add(this.group);
  }

  setZone(zone) { this.group.visible = !!zone.props.drop; }

  /** @param {number} part - how much of the zone is behind her, 0 to 1. */
  update(z, hill, part, time) {
    if (!this.group.visible) return;
    const away = AWAY * (1 - 0.35 * part);
    this.group.position.set(0, hillAt(z - away, hill) * 0.94 - 30, z - away);
    this.group.scale.setScalar(FROM + (TO - FROM) * part * part + Math.sin(time * 5) * 1.2);
    for (const [i, ring] of this.rings.entries()) ring.rotation.z = time * (0.25 + i * 0.12) * (i % 2 ? -1 : 1);
  }
}
