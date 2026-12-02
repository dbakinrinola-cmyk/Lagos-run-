import * as THREE from 'three';

export type AnimationMode = 'idle' | 'run' | 'jump' | 'slide' | 'jetpack' | 'stumble' | 'crash';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  jetpackGroup: THREE.Group;
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  shieldBubble: THREE.Mesh;
}

export class PlayerAnimation {
  private time = 0;
  private lastStepPhase = 0;

  public update(
    rig: CharacterRig,
    mode: AnimationMode,
    dt: number,
    speedFactor: number,
    onFootstep?: (left: boolean) => void,
  ): void {
    this.time += dt;
    const dampRate = 16;

    if (mode === 'idle') {
      const breath = Math.sin(this.time * 2.5);
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.92 + breath * 0.025, dampRate, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.03, dampRate, dt);
      rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, dampRate, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.12 + breath * 0.05, dampRate, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.12 - breath * 0.05, dampRate, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.05, dampRate, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.05, dampRate, dt);
      rig.headGroup.rotation.y = Math.sin(this.time * 1.1) * 0.12;
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, 0, dampRate, dt);
      return;
    }

    if (mode === 'run') {
      const freq = 9.5 + speedFactor * 4.5;
      const phase = this.time * freq;
      const swing = Math.sin(phase);
      const bounce = Math.abs(Math.cos(phase)) * 0.11;

      if (onFootstep) {
        const currentHalf = Math.floor(phase / Math.PI);
        if (currentHalf !== this.lastStepPhase) {
          this.lastStepPhase = currentHalf;
          onFootstep(currentHalf % 2 === 0);
        }
      }

      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.9 + bounce, 20, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.18, dampRate, dt);
      rig.leftLeg.rotation.x = swing * 0.95;
      rig.rightLeg.rotation.x = -swing * 0.95;
      rig.leftArm.rotation.x = -swing * 0.85;
      rig.rightArm.rotation.x = swing * 0.85;
      rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, dampRate, dt);
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, -0.1, dampRate, dt);
      return;
    }

    if (mode === 'jump') {
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.98, dampRate, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.08, dampRate, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.65, dampRate, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.45, dampRate, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -1.1, dampRate, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.8, dampRate, dt);
      return;
    }

    if (mode === 'slide') {
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.42, 22, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -1.05, 22, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 1.15, 22, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0.95, 22, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.6, 22, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0.6, 22, dt);
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, 0.55, 22, dt);
      return;
    }

    if (mode === 'jetpack') {
      const hover = Math.sin(this.time * 8) * 0.05;
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.95 + hover, dampRate, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.35, dampRate, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -0.25, dampRate, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.1, dampRate, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.65, dampRate, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.65, dampRate, dt);
      const flicker = 0.85 + Math.sin(this.time * 42) * 0.25;
      rig.flameLeft.scale.set(1, flicker, 1);
      rig.flameRight.scale.set(1, flicker, 1);
      return;
    }

    if (mode === 'stumble') {
      const wobble = Math.sin(this.time * 28) * 0.25;
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.85, dampRate, dt);
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.2, dampRate, dt);
      rig.bodyPivot.rotation.z = wobble;
      rig.leftArm.rotation.x = -0.9;
      rig.rightArm.rotation.x = -0.9;
      return;
    }

    // crash
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.35, 14, dt);
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -1.35, 14, dt);
    rig.leftArm.rotation.x = -1.4;
    rig.rightArm.rotation.x = -1.1;
  }
}
