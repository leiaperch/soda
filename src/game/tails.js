import * as THREE from 'three';

const LINKS = 4;
const GRAVITY = 5.5;
/** Backward push per metre per second of road speed. */
const DRAG = 0.34;
const DAMPING = 0.9;
/** Share of the way back to the styled shape taken at each step. */
const STIFFNESS = 0.13;
const STEP = 1 / 60;
const MAX_STEPS = 3;

/**
 * The two pigtails, as chains of points that trail behind her head.
 *
 * Simulated in the space of `frame`, which follows her down the track, so only
 * her own moves throw the hair and not the forty metres she covers a second.
 */
export class Tails {
  constructor(rig, frame) {
    this.frame = frame;
    this.head = rig.getObjectByName('mixamorigHead');
    this.chains = ['Left', 'Right'].map((side) => {
      const bones = Array.from({ length: LINKS }, (_, i) => rig.getObjectByName(`tail${side}${i}`));
      // Offsets in the space of the parent bone; the last link repeats its own.
      const offsets = bones.map((bone) => bone.position.clone());
      const last = offsets[LINKS - 1].clone();
      return {
        bones, rest: bones.map((bone) => bone.quaternion.clone()), offsets, last,
        points: Array.from({ length: LINKS + 1 }, () => new THREE.Vector3()),
        before: Array.from({ length: LINKS + 1 }, () => new THREE.Vector3()),
        targets: Array.from({ length: LINKS + 1 }, () => new THREE.Vector3()),
      };
    });
    this.clock = 0;
    this.live = false;
    this.lastFrame = new THREE.Vector3();
    this._inv = new THREE.Matrix4();
    this._m = new THREE.Matrix4();
    this._link = new THREE.Matrix4();
    this._one = new THREE.Vector3(1, 1, 1);
    this._shift = new THREE.Vector3();
    this._a = new THREE.Vector3();
    this._b = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._parent = new THREE.Quaternion();
    this._local = new THREE.Quaternion();
  }

  /** The styled shape, carried by the head: where each point wants to be. */
  _aim(chain) {
    this._inv.copy(this.frame.matrixWorld).invert();
    this._m.copy(this._inv).multiply(this.head.matrixWorld);
    chain.bones.forEach((bone, i) => {
      this._m.multiply(this._link.compose(chain.offsets[i], chain.rest[i], this._one));
      chain.targets[i].setFromMatrixPosition(this._m);
    });
    chain.targets[LINKS].copy(chain.last).applyMatrix4(this._m);
  }

  update(dt, speed) {
    this.frame.updateWorldMatrix(true, false);
    this.head.updateWorldMatrix(true, false);
    const at = this._b.setFromMatrixPosition(this.frame.matrixWorld);
    this._shift.set(at.x - this.lastFrame.x, at.y - this.lastFrame.y, 0);
    if (this._shift.length() > 1.5) this._shift.set(0, 0, 0);
    this.lastFrame.copy(at);
    this.clock = Math.min(this.clock + dt, STEP * MAX_STEPS);

    for (const chain of this.chains) {
      this._aim(chain);
      if (!this.live) chain.points.forEach((p, i) => { p.copy(chain.targets[i]); chain.before[i].copy(p); });
      for (let i = 1; i <= LINKS; i++) { chain.points[i].sub(this._shift); chain.before[i].sub(this._shift); }
    }
    this.live = true;
    while (this.clock >= STEP) {
      this.clock -= STEP;
      for (const chain of this.chains) this._step(chain, speed);
    }
    for (const chain of this.chains) this._pose(chain);
  }

  _step({ points, before, targets }, speed) {
    const k = STEP * STEP;
    for (let i = 1; i <= LINKS; i++) {
      const p = points[i], old = before[i];
      this._a.copy(p).sub(old).multiplyScalar(DAMPING);
      old.copy(p);
      p.add(this._a);
      p.y -= GRAVITY * k;
      p.z += speed * DRAG * k * (0.4 + i / LINKS);
      p.lerp(targets[i], STIFFNESS / i);
    }
    points[0].copy(targets[0]);
    for (let i = 1; i <= LINKS; i++) {
      const length = targets[i].distanceTo(targets[i - 1]);
      this._a.copy(points[i]).sub(points[i - 1]).setLength(length || 1e-4);
      points[i].copy(points[i - 1]).add(this._a);
    }
  }

  /** Turns each bone from its rest direction to the simulated one. */
  _pose({ bones, rest, offsets, last, points }) {
    this._m.copy(this._inv).multiply(this.head.matrixWorld);
    this._parent.setFromRotationMatrix(this._m);
    for (let i = 0; i < LINKS; i++) {
      const toward = i + 1 < LINKS ? offsets[i + 1] : last;
      this._local.copy(this._parent).multiply(rest[i]);
      this._a.copy(toward).applyQuaternion(this._local).normalize();
      this._b.copy(points[i + 1]).sub(points[i]).normalize();
      this._local.premultiply(this._q.setFromUnitVectors(this._a, this._b));
      bones[i].quaternion.copy(this._parent.invert()).multiply(this._local);
      this._parent.copy(this._local);
    }
  }
}
