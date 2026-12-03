import * as THREE from 'three';
import { ANKLE_HEIGHT, SHIN_LENGTH, THIGH_LENGTH } from './CharacterModel';

export interface LegIKOutput {
  thighRotX: number;
  shinRotX: number;
  footRotX: number;
  toeRotX: number;
}

/**
 * Analytic two-bone sagittal IK solver for realistic knee flexion and grounded sneaker placement.
 * Coordinate convention: character faces -Z, up is +Y.
 *   +rotX on thigh swings knee forward (-Z)
 *   -rotX on shin bends knee anatomically backward (+Z)
 *   +rotX on foot pitches toes up (heel strike), -rotX pitches toes down (push-off)
 */
export function solveLegIK(
  hipY: number,
  hipZ: number,
  hipsRotX: number,
  targetY: number,
  targetZ: number,
  desiredFootWorldPitch: number,
  desiredToeBend: number,
  out: LegIKOutput,
): void {
  const L1 = THIGH_LENGTH;
  const L2 = SHIN_LENGTH;

  // Prevent sneaker tread from dipping under asphalt
  const safeTargetY = Math.max(ANKLE_HEIGHT, targetY);
  const deltaY = safeTargetY - hipY;
  const deltaZ = targetZ - hipZ;

  const rawDist = Math.hypot(deltaY, deltaZ);
  const minDist = 0.16;
  const maxDist = (L1 + L2) * 0.992;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  // Law of cosines for knee bend
  const cosKnee = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const kneeInterior = Math.acos(cosKnee);
  const shinRotX = -(Math.PI - kneeInterior); // Always <= 0 (backward knee fold)

  // Hip-to-target angle in (-Y, -Z) plane
  const baseAngle = Math.atan2(-deltaZ, -deltaY);
  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosAlpha);

  const worldThighRotX = baseAngle + alpha;
  const thighRotX = worldThighRotX - hipsRotX;

  const worldShinRotX = worldThighRotX + shinRotX;
  const footRotX = desiredFootWorldPitch - worldShinRotX;

  out.thighRotX = thighRotX;
  out.shinRotX = shinRotX;
  out.footRotX = footRotX;
  out.toeRotX = desiredToeBend;
}

export interface FootTrajectorySample {
  y: number;
  z: number;
  pitch: number;
  toeBend: number;
  isStance: boolean;
}

/**
 * Generates an anatomical running/sprinting foot trajectory in root space (`y = ground` at `ANKLE_HEIGHT`),
 * featuring distinct heel-strike -> flat-stance -> toe-off -> tucked knee-drive swing phases.
 */
export function sampleRunningFootTrajectory(
  phase: number,
  strideLength: number,
  liftHeight: number,
  out: FootTrajectorySample,
): void {
  // Normalize cycle to [0, 1):
  //   0.00 -> 0.42: stance (foot glides backward on asphalt from -stride/2 to +stride/2)
  //   0.42 -> 1.00: swing (foot lifts high behind, drives knee forward, prepares heel strike)
  const twoPi = Math.PI * 2;
  const wrapped = ((phase % twoPi) + twoPi) % twoPi;
  const u = wrapped / twoPi;

  if (u < 0.42) {
    const s = u / 0.42; // 0 = front heel strike, 1 = rear toe-off
    const z = THREE.MathUtils.lerp(-strideLength * 0.48, strideLength * 0.52, s);
    let pitch = 0;
    let toeBend = 0;
    let y = ANKLE_HEIGHT;

    if (s < 0.22) {
      // Heel strike transitioning to flat foot
      const k = 1 - s / 0.22;
      pitch = k * 0.34;
      y = ANKLE_HEIGHT + k * 0.035;
    } else if (s > 0.72) {
      // Push-off plantarflexion + toe-box flex
      const k = (s - 0.72) / 0.28;
      pitch = -k * 0.46;
      toeBend = k * 0.52;
      y = ANKLE_HEIGHT + k * 0.055;
    }

    out.y = y;
    out.z = z;
    out.pitch = pitch;
    out.toeBend = toeBend;
    out.isStance = true;
    return;
  }

  // Swing phase (0.42 -> 1.00)
  const s = (u - 0.42) / 0.58;
  // Smooth ease-in-out forward reach with brisk knee drive
  const ease = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) * 0.5;
  const z = THREE.MathUtils.lerp(strideLength * 0.52, -strideLength * 0.48, ease);
  const arc = Math.sin(s * Math.PI);
  const y = ANKLE_HEIGHT + arc * liftHeight + 0.04;
  // Foot trails downward at lift-off, then dorsiflexes up before heel strike
  const pitch = s < 0.45 ? -0.45 * (1 - s / 0.45) : 0.34 * ((s - 0.45) / 0.55);
  const toeBend = s < 0.35 ? 0.32 * (1 - s / 0.35) : 0;

  out.y = y;
  out.z = z;
  out.pitch = pitch;
  out.toeBend = toeBend;
  out.isStance = false;
}
