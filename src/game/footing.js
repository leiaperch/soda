import * as THREE from 'three';
import { FLIGHT_CENTRE } from '../world/layout.js';

/** Settling rate towards the measured ground offset, per second. */
const RATE = 18;
/** What can touch the road when she is down, with the flesh around each bone. */
const BODY = { Hips: 0.13, Spine2: 0.14, Head: 0.12, LeftLeg: 0.08, RightLeg: 0.08, LeftHand: 0.05, RightHand: 0.05 };

/**
 * Keeps her wheels on the road. The clips lost their root motion with their
 * travel, so a bent knee would lift the feet instead of lowering the hips.
 * In flight, keeps the middle of her body on the middle of the slot instead.
 */
export class Footing {
  /** @param {THREE.Object3D} rig - in her bind pose, wheels on y = 0. */
  constructor(rig) {
    this.rig = rig;
    rig.updateMatrixWorld(true);
    const toRig = rig.matrixWorld.clone().invert();
    this.points = [];
    for (const name of ['LeftFoot', 'RightFoot']) {
      const bone = rig.getObjectByName(`mixamorig${name}`);
      const inFoot = toRig.clone().multiply(bone.matrixWorld).invert();
      const { x, z } = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld).applyMatrix4(toRig);
      for (const dz of [-0.11, 0.21]) this.points.push({ bone, at: new THREE.Vector3(x, 0, z + dz).applyMatrix4(inFoot), radius: 0, foot: true });
    }
    for (const [name, radius] of Object.entries(BODY)) {
      this.points.push({ bone: rig.getObjectByName(`mixamorig${name}`), at: new THREE.Vector3(), radius, foot: false });
    }
    this._m = new THREE.Matrix4();
    this._inv = new THREE.Matrix4();
    this._p = new THREE.Vector3();
  }

  /** Lowest and highest points of her body, or of her feet alone, in rig space. */
  _span(wholeBody) {
    this._inv.copy(this.rig.matrixWorld).invert();
    let low = Infinity, high = -Infinity;
    for (const { bone, at, radius, foot } of this.points) {
      if (!foot && !wholeBody) continue;
      this._p.copy(at).applyMatrix4(this._m.copy(this._inv).multiply(bone.matrixWorld));
      low = Math.min(low, this._p.y - radius);
      high = Math.max(high, this._p.y + radius);
    }
    return { low, high };
  }

  update(dt, player) {
    let target = 0;
    if (player.flying) {
      this.rig.updateWorldMatrix(true, true);
      const { low, high } = this._span(true);
      target = FLIGHT_CENTRE - (low + high) / 2;
    } else if (!player.airborne || player.grinding) {
      this.rig.updateWorldMatrix(true, true);
      target = -this._span(player.stunned > 0).low;
    }
    this.rig.position.y += (target - this.rig.position.y) * Math.min(1, RATE * dt);
  }
}
