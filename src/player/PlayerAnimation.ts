import * as THREE from 'three';
import { ANKLE_HEIGHT, RiggedCharacter } from './CharacterModel';
import { FootTrajectorySample, LegIKOutput, sampleRunningFootTrajectory, solveLegIK } from './IKSolver';

export type AnimationMode =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'slide'
  | 'jetpack'
  | 'stumble'
  | 'recovery'
  | 'crash';

export interface AnimationContext {
  mode: AnimationMode;
  dt: number;
  speedFactor: number; // 0..1
  velocityY?: number;
  turnTilt?: number;
  dodgeDir?: number; // -1 left, 0 none, 1 right
  dodgeBlend?: number; // 0..1
  onFootstep?: (left: boolean) => void;
}

class SecondarySpring {
  public value = 0;
  public velocity = 0;

  public step(target: number, stiffness: number, damping: number, dt: number): number {
    const clampedDt = Math.min(dt, 0.04);
    const force = (target - this.value) * stiffness;
    this.velocity += force * clampedDt;
    this.velocity *= Math.exp(-damping * clampedDt);
    this.value += this.velocity * clampedDt;
    return this.value;
  }

  public impulse(deltaV: number): void {
    this.velocity += deltaV;
  }
}

export class PlayerAnimation {
  private time = 0;
  private stridePhase = 0;
  private leftWasStance = true;
  private rightWasStance = false;
  private landingSquash = 0;
  private wasInAir = false;

  // Facial & reaction timers
  private blinkTimer = 2.4;
  private blinkProgress = 0;
  private coinReactTimer = 0;
  private coinReactHand = 1;

  // Secondary cloth & gear springs
  private tailLSpring = new SecondarySpring();
  private tailRSpring = new SecondarySpring();
  private hoodSpring = new SecondarySpring();
  private packSpring = new SecondarySpring();

  // Zero-GC scratch outputs
  private footSampleL: FootTrajectorySample = { y: ANKLE_HEIGHT, z: 0, pitch: 0, toeBend: 0, isStance: true };
  private footSampleR: FootTrajectorySample = { y: ANKLE_HEIGHT, z: 0, pitch: 0, toeBend: 0, isStance: true };
  private ikOutL: LegIKOutput = { thighRotX: 0, shinRotX: 0, footRotX: 0, toeRotX: 0 };
  private ikOutR: LegIKOutput = { thighRotX: 0, shinRotX: 0, footRotX: 0, toeRotX: 0 };

  public triggerLandingImpact(): void {
    this.landingSquash = 1;
    this.tailLSpring.impulse(-3.2);
    this.tailRSpring.impulse(-3.2);
    this.hoodSpring.impulse(2.8);
    this.packSpring.impulse(-3.0);
  }

  public triggerCoinCollect(): void {
    this.coinReactTimer = 0.3;
    this.coinReactHand = -this.coinReactHand;
  }

  public update(rig: RiggedCharacter, ctx: AnimationContext): void {
    const dt = Math.min(ctx.dt, 0.05);
    this.time += dt;

    const { mode, speedFactor } = ctx;
    const velocityY = ctx.velocityY ?? 0;
    const turnTilt = ctx.turnTilt ?? 0;
    const dodgeDir = ctx.dodgeDir ?? 0;
    const dodgeBlend = ctx.dodgeBlend ?? 0;
    const damp = 18;

    // Track airborne landing squash & impulse
    if (mode === 'jump') {
      this.wasInAir = true;
    } else if (this.wasInAir && (mode === 'run' || mode === 'sprint')) {
      this.wasInAir = false;
      this.triggerLandingImpact();
    }

    if (this.landingSquash > 0) {
      this.landingSquash = Math.max(0, this.landingSquash - dt * 5.0);
    }
    const squashWave = Math.sin(this.landingSquash * Math.PI);

    if (this.coinReactTimer > 0) {
      this.coinReactTimer = Math.max(0, this.coinReactTimer - dt);
    }

    // Pursuer shoulder dispatch beacon pulse
    if (rig.beaconLight) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 14);
      (rig.beaconLight.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + pulse * 1.6;
    }

    // 1. Facial Expressions & Natural Eye Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0 && this.blinkProgress <= 0) {
      this.blinkProgress = 1;
      this.blinkTimer = 2.6 + Math.random() * 2.2;
    }
    if (this.blinkProgress > 0) {
      this.blinkProgress = Math.max(0, this.blinkProgress - dt * 7.5);
    }
    const blinkAmount = Math.sin(this.blinkProgress * Math.PI);
    const closedLidX = mode === 'crash' ? 0.15 : -0.75 + blinkAmount * 1.05;
    rig.leftEyelid.rotation.x = closedLidX;
    rig.rightEyelid.rotation.x = closedLidX;

    const coinSmile = this.coinReactTimer > 0;
    rig.mouth.visible = coinSmile;
    const browY = mode === 'stumble' || mode === 'crash' ? 0.228 : coinSmile ? 0.222 : 0.212;
    rig.leftBrow.position.y = THREE.MathUtils.damp(rig.leftBrow.position.y, browY, 16, dt);
    rig.rightBrow.position.y = THREE.MathUtils.damp(rig.rightBrow.position.y, browY, 16, dt);

    // 2. Locomotion State Machine + Leg IK + Upper Body Kinematics
    let hipsY = 0.91;
    let hipsRotX = 0;
    let hipsRotZ = 0;
    let spineRotX = 0;
    let spineRotY = 0;
    let chestRotX = 0;
    let chestRotY = 0;
    let headPitch = 0;
    let headYaw = 0;

    if (mode === 'idle') {
      const breath = Math.sin(this.time * 2.3);
      const shift = Math.sin(this.time * 1.15) * 0.03;
      hipsY = 0.905 + breath * 0.018;
      hipsRotZ = shift * 0.6;
      spineRotX = 0.04;
      chestRotY = Math.sin(this.time * 1.15) * 0.07;
      headYaw = Math.sin(this.time * 0.95) * 0.16;
      headPitch = breath * 0.03;

      rig.hips.position.x = THREE.MathUtils.damp(rig.hips.position.x, shift, damp, dt);
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, damp, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, damp, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, hipsRotZ, damp, dt);

      // Ground both feet cleanly via IK (staggered athletic stance)
      solveLegIK(rig.hips.position.y - 0.02, 0, rig.hips.rotation.x, ANKLE_HEIGHT, -0.06, 0, 0, this.ikOutL);
      solveLegIK(rig.hips.position.y - 0.02, 0, rig.hips.rotation.x, ANKLE_HEIGHT, 0.08, 0, 0, this.ikOutR);
      this.applyLegIK(rig, true, this.ikOutL, 1, dt);
      this.applyLegIK(rig, false, this.ikOutR, 1, dt);

      rig.shoulderL.rotation.z = THREE.MathUtils.damp(rig.shoulderL.rotation.z, 0.04, damp, dt);
      rig.shoulderR.rotation.z = THREE.MathUtils.damp(rig.shoulderR.rotation.z, -0.04, damp, dt);
      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.08 + breath * 0.04, damp, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.12, damp, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, 0.36, damp, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, -0.06 + breath * 0.04, damp, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.12, damp, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, 0.42, damp, dt);
    } else if (mode === 'run' || mode === 'sprint') {
      const isSprint = mode === 'sprint';
      const cadence = (isSprint ? 13.8 : 10.6) + speedFactor * (isSprint ? 5.2 : 3.8);
      this.stridePhase += dt * cadence;

      const strideLen = (isSprint ? 1.18 : 0.94) + speedFactor * 0.16;
      const liftH = (isSprint ? 0.36 : 0.25) + speedFactor * 0.08;

      const phaseL = this.stridePhase;
      const phaseR = this.stridePhase + Math.PI;
      sampleRunningFootTrajectory(phaseL, strideLen, liftH, this.footSampleL);
      sampleRunningFootTrajectory(phaseR, strideLen, liftH, this.footSampleR);

      // Fire crisp footstep cues at heel strike
      if (ctx.onFootstep) {
        if (this.footSampleL.isStance && !this.leftWasStance) ctx.onFootstep(true);
        if (this.footSampleR.isStance && !this.rightWasStance) ctx.onFootstep(false);
      }
      this.leftWasStance = this.footSampleL.isStance;
      this.rightWasStance = this.footSampleR.isStance;

      const strideBounce = Math.abs(Math.sin(this.stridePhase)) * (isSprint ? 0.075 : 0.055);
      const squashDrop = squashWave * 0.13;
      hipsY = (isSprint ? 0.85 : 0.875) + strideBounce - squashDrop;

      const forwardLean = (isSprint ? 0.24 : 0.14) + speedFactor * 0.12;
      hipsRotX = forwardLean * 0.45;
      spineRotX = forwardLean * 0.4 + squashWave * 0.14;
      chestRotX = forwardLean * 0.25;

      // Counter-rotating torso & hip twist + dodge carve banking
      const swing = Math.sin(this.stridePhase);
      hipsRotZ = turnTilt * 0.42 + dodgeDir * dodgeBlend * 0.16;
      spineRotY = -swing * (isSprint ? 0.16 : 0.12);
      chestRotY = -swing * (isSprint ? 0.2 : 0.14) + dodgeDir * dodgeBlend * 0.22;

      rig.hips.position.x = THREE.MathUtils.damp(rig.hips.position.x, dodgeDir * dodgeBlend * 0.08, 20, dt);
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, 24, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, damp, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, hipsRotZ, damp, dt);

      const hipSocketY = rig.hips.position.y - 0.02;
      solveLegIK(
        hipSocketY,
        0,
        rig.hips.rotation.x,
        this.footSampleL.y,
        this.footSampleL.z,
        this.footSampleL.pitch,
        this.footSampleL.toeBend,
        this.ikOutL,
      );
      solveLegIK(
        hipSocketY,
        0,
        rig.hips.rotation.x,
        this.footSampleR.y,
        this.footSampleR.z,
        this.footSampleR.pitch,
        this.footSampleR.toeBend,
        this.ikOutR,
      );
      this.applyLegIK(rig, true, this.ikOutL, 28, dt);
      this.applyLegIK(rig, false, this.ikOutR, 28, dt);

      // Athletic arm pumping (right arm forward when left leg swings forward)
      // Note: +upperArm.rotation.x swings arm forward toward -Z! +forearm.rotation.x bends elbow forward!
      const armAmp = isSprint ? 1.05 : 0.85;
      const elbowBend = isSprint ? 1.45 : 1.15;
      const dodgeArmL = dodgeDir < 0 ? 0.35 * dodgeBlend : 0;
      const dodgeArmR = dodgeDir > 0 ? 0.35 * dodgeBlend : 0;

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, -Math.cos(this.stridePhase) * armAmp, 24, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.14 + dodgeArmL, damp, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, elbowBend, damp, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, Math.cos(this.stridePhase) * armAmp, 24, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.14 - dodgeArmR, damp, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, elbowBend, damp, dt);

      headPitch = -forwardLean * 0.72;
      headYaw = turnTilt * 0.45 + dodgeDir * dodgeBlend * 0.25;
    } else if (mode === 'jump') {
      // Dynamic Jump Phase: Launch/Ascent vs Apex vs Landing Reach
      const airPhase = THREE.MathUtils.clamp(velocityY / 12, -1, 1);
      hipsY = 0.94;
      hipsRotX = -0.08 * airPhase;
      spineRotX = 0.14 - 0.1 * airPhase;
      chestRotY = 0.16;

      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, damp, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, damp, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, turnTilt * 0.45, damp, dt);

      if (airPhase > -0.25) {
        // Parkour knee-tuck & trailing extension
        solveLegIK(0.92, 0, rig.hips.rotation.x, 0.48, -0.34, -0.35, 0.2, this.ikOutL);
        solveLegIK(0.92, 0, rig.hips.rotation.x, 0.24, 0.32, -0.45, 0.3, this.ikOutR);
      } else {
        // Pre-landing brace reach
        solveLegIK(0.92, 0, rig.hips.rotation.x, 0.24, -0.22, 0.28, 0, this.ikOutL);
        solveLegIK(0.92, 0, rig.hips.rotation.x, 0.22, 0.12, 0.15, 0, this.ikOutR);
      }
      this.applyLegIK(rig, true, this.ikOutL, 18, dt);
      this.applyLegIK(rig, false, this.ikOutR, 18, dt);

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 1.45, damp, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.35, damp, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, 0.55, damp, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.72, damp, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.38, damp, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, 0.95, damp, dt);

      headPitch = -0.14;
      headYaw = turnTilt * 0.4;
    } else if (mode === 'slide') {
      // Low baseball/parkour slide: torso leans back (-X), head looks ahead (+X), lead leg extended
      hipsY = 0.38;
      hipsRotX = -0.82;
      spineRotX = -0.22;
      chestRotY = 0.22;

      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, 24, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, 24, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, turnTilt * 0.25, 22, dt);

      solveLegIK(0.36, 0, rig.hips.rotation.x, 0.16, -0.68, 0.42, 0, this.ikOutL);
      solveLegIK(0.36, 0, rig.hips.rotation.x, 0.14, 0.26, -0.25, 0, this.ikOutR);
      this.applyLegIK(rig, true, this.ikOutL, 26, dt);
      this.applyLegIK(rig, false, this.ikOutR, 26, dt);

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, -0.65, 24, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.45, 24, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, 0.65, 24, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, -0.45, 24, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.5, 24, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, 0.8, 24, dt);

      headPitch = 0.78;
      headYaw = -0.18;
    } else if (mode === 'jetpack') {
      const hover = Math.sin(this.time * 8) * 0.04;
      hipsY = 0.95 + hover;
      hipsRotX = 0.26;
      spineRotX = 0.16;

      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, damp, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, damp, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, turnTilt * 0.65, damp, dt);

      solveLegIK(0.92, 0, rig.hips.rotation.x, 0.24, 0.18, -0.35, 0, this.ikOutL);
      solveLegIK(0.92, 0, rig.hips.rotation.x, 0.34, 0.28, -0.45, 0, this.ikOutR);
      this.applyLegIK(rig, true, this.ikOutL, 16, dt);
      this.applyLegIK(rig, false, this.ikOutR, 16, dt);

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.72, damp, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.28, damp, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, 0.4, damp, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.72, damp, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.28, damp, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, 0.4, damp, dt);

      const flicker = 0.85 + Math.sin(this.time * 42) * 0.28;
      rig.flameLeft.scale.set(1, flicker, 1);
      rig.flameRight.scale.set(1, flicker, 1);
      headPitch = -0.25;
    } else if (mode === 'stumble' || mode === 'recovery') {
      const isRecovery = mode === 'recovery';
      const amp = isRecovery ? 0.12 : 0.28;
      const wobble = Math.sin(this.time * (isRecovery ? 18 : 28)) * amp;
      hipsY = isRecovery ? 0.86 : 0.80;
      hipsRotX = isRecovery ? 0.05 : -0.22;
      hipsRotZ = wobble;
      spineRotX = isRecovery ? 0.15 : -0.16;
      chestRotY = wobble * 0.8;

      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, damp, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, damp, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, hipsRotZ, damp, dt);

      const stepZ = Math.sin(this.time * 16) * 0.35;
      solveLegIK(rig.hips.position.y - 0.02, 0, rig.hips.rotation.x, ANKLE_HEIGHT + Math.max(0, stepZ * 0.3), stepZ, 0.1, 0, this.ikOutL);
      solveLegIK(rig.hips.position.y - 0.02, 0, rig.hips.rotation.x, ANKLE_HEIGHT + Math.max(0, -stepZ * 0.3), -stepZ, 0.1, 0, this.ikOutR);
      this.applyLegIK(rig, true, this.ikOutL, 20, dt);
      this.applyLegIK(rig, false, this.ikOutR, 20, dt);

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.95 + wobble, damp, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.55, damp, dt);
      rig.forearmL.rotation.x = THREE.MathUtils.damp(rig.forearmL.rotation.x, 0.4, damp, dt);

      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.85 - wobble, damp, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.55, damp, dt);
      rig.forearmR.rotation.x = THREE.MathUtils.damp(rig.forearmR.rotation.x, 0.4, damp, dt);

      headPitch = isRecovery ? -0.08 : -0.22;
    } else {
      // crash
      hipsY = 0.32;
      hipsRotX = -1.28;
      spineRotX = -0.18;
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, hipsY, 14, dt);
      rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, hipsRotX, 14, dt);
      rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, 0.18, 14, dt);

      solveLegIK(0.32, 0, rig.hips.rotation.x, 0.16, -0.45, 0.25, 0, this.ikOutL);
      solveLegIK(0.32, 0, rig.hips.rotation.x, 0.22, -0.25, 0.15, 0, this.ikOutR);
      this.applyLegIK(rig, true, this.ikOutL, 14, dt);
      this.applyLegIK(rig, false, this.ikOutR, 14, dt);

      rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 1.35, 14, dt);
      rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, 0.42, 14, dt);
      rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 1.15, 14, dt);
      rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, -0.38, 14, dt);
      headPitch = 0.45;
    }

    // 3. Coin-Collect Celebration Overlay (additive quick arm pump + nod)
    if (this.coinReactTimer > 0) {
      const reactCurve = Math.sin((this.coinReactTimer / 0.3) * Math.PI);
      if (this.coinReactHand < 0) {
        rig.upperArmL.rotation.x += reactCurve * 0.55;
        rig.forearmL.rotation.x += reactCurve * 0.45;
      } else {
        rig.upperArmR.rotation.x += reactCurve * 0.55;
        rig.forearmR.rotation.x += reactCurve * 0.45;
      }
      headPitch += reactCurve * 0.16;
    }

    // Apply Spine, Chest, Neck & Head smoothing
    rig.spine.rotation.x = THREE.MathUtils.damp(rig.spine.rotation.x, spineRotX, damp, dt);
    rig.spine.rotation.y = THREE.MathUtils.damp(rig.spine.rotation.y, spineRotY, damp, dt);
    rig.chest.rotation.x = THREE.MathUtils.damp(rig.chest.rotation.x, chestRotX, damp, dt);
    rig.chest.rotation.y = THREE.MathUtils.damp(rig.chest.rotation.y, chestRotY, damp, dt);

    rig.neck.rotation.x = THREE.MathUtils.damp(rig.neck.rotation.x, headPitch * 0.45, damp, dt);
    rig.neck.rotation.y = THREE.MathUtils.damp(rig.neck.rotation.y, headYaw * 0.45, damp, dt);
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, headPitch * 0.55, damp, dt);
    rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, headYaw * 0.55, damp, dt);

    // 4. Secondary Spring Physics for Streetwear Jacket Hem, Hood & Sling Bag
    const speedWind = mode === 'idle' ? 0.04 : 0.22 + speedFactor * 0.28 + (mode === 'sprint' ? 0.14 : 0);
    const flutterL = Math.sin(this.time * (14 + speedFactor * 10)) * 0.08;
    const flutterR = Math.cos(this.time * (14 + speedFactor * 10) + 0.8) * 0.08;

    const tailTargetL = -speedWind - (mode === 'jump' ? 0.22 : 0) + flutterL;
    const tailTargetR = -speedWind - (mode === 'jump' ? 0.22 : 0) + flutterR;
    rig.jacketTailL.rotation.x = this.tailLSpring.step(tailTargetL, 140, 10, dt);
    rig.jacketTailR.rotation.x = this.tailRSpring.step(tailTargetR, 140, 10, dt);
    rig.jacketTailL.rotation.z = THREE.MathUtils.damp(rig.jacketTailL.rotation.z, -0.08 - turnTilt * 0.35, 14, dt);
    rig.jacketTailR.rotation.z = THREE.MathUtils.damp(rig.jacketTailR.rotation.z, 0.08 - turnTilt * 0.35, 14, dt);

    const hoodTarget = 0.08 + speedWind * 0.75 + (mode === 'jump' ? 0.25 : 0);
    rig.hoodBack.rotation.x = this.hoodSpring.step(hoodTarget, 120, 9, dt);

    const packBounce = (mode === 'run' || mode === 'sprint') ? Math.sin(this.stridePhase * 2) * 0.025 : 0;
    rig.slingPack.position.y = 0.04 + this.packSpring.step(packBounce, 160, 11, dt);
    rig.slingPack.rotation.z = THREE.MathUtils.damp(rig.slingPack.rotation.z, -turnTilt * 0.45 - dodgeDir * dodgeBlend * 0.2, 16, dt);

    // Ensure skeleton matrices remain up-to-date
    rig.rootBone.updateMatrixWorld(true);
  }

  private applyLegIK(
    rig: RiggedCharacter,
    isLeft: boolean,
    ik: LegIKOutput,
    rate: number,
    dt: number,
  ): void {
    const thigh = isLeft ? rig.thighL : rig.thighR;
    const shin = isLeft ? rig.shinL : rig.shinR;
    const foot = isLeft ? rig.footL : rig.footR;
    const toe = isLeft ? rig.toeL : rig.toeR;

    thigh.rotation.x = THREE.MathUtils.damp(thigh.rotation.x, ik.thighRotX, rate, dt);
    shin.rotation.x = THREE.MathUtils.damp(shin.rotation.x, ik.shinRotX, rate, dt);
    foot.rotation.x = THREE.MathUtils.damp(foot.rotation.x, ik.footRotX, rate, dt);
    toe.rotation.x = THREE.MathUtils.damp(toe.rotation.x, ik.toeRotX, rate, dt);
  }
}
