import * as THREE from 'three';
import { CharacterSpec } from '../game/GameState';
import { AABB } from '../game/Physics';
import { AnimationMode, CharacterRig, PlayerAnimation } from './PlayerAnimation';
import { PlayerController } from './PlayerController';

export function buildCharacterRig(spec: CharacterSpec, forPursuer = false): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.92;
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinColor, roughness: 0.72, metalness: 0.04 });
  const primaryMat = new THREE.MeshStandardMaterial({ color: spec.outfitPrimary, roughness: 0.55, metalness: 0.08 });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: spec.outfitSecondary, roughness: 0.45, metalness: 0.12 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: forPursuer ? 0x1e293b : 0x1e293b, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: spec.shoeColor, roughness: 0.4, metalness: 0.15 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.82 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.3), primaryMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Chest stripe / Ankara / uniform trim (secondary accent)
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.32), secondaryMat);
  chestBand.position.y = 0.36;
  bodyPivot.add(chestBand);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 10), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), skinMat);
  head.position.y = 0.24;
  head.castShadow = true;
  headGroup.add(head);

  // Facial features (facing -Z in game world; front of face is at -Z)
  const eyeGeo = new THREE.BoxGeometry(0.065, 0.055, 0.03);
  const pupilGeo = new THREE.BoxGeometry(0.035, 0.035, 0.035);
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(ex, 0.27, -0.175);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(ex, 0.27, -0.185);
    headGroup.add(pupil);
  });

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), skinMat);
  nose.position.set(0, 0.21, -0.19);
  headGroup.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.025, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
  );
  mouth.position.set(0, 0.14, -0.18);
  headGroup.add(mouth);

  // Hair / Headgear variations
  if (spec.hairStyle === 'fade') {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.37), hairMat);
    hair.position.set(0, 0.45, 0.01);
    headGroup.add(hair);
  } else if (spec.hairStyle === 'bantu') {
    const baseHair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), hairMat);
    baseHair.position.set(0, 0.43, 0);
    headGroup.add(baseHair);
    [-0.13, 0.13].forEach((kx) => {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), hairMat);
      knot.position.set(kx, 0.5, 0.02);
      headGroup.add(knot);
    });
  } else if (spec.hairStyle === 'cap') {
    const capDome = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.39), secondaryMat);
    capDome.position.set(0, 0.44, 0.01);
    headGroup.add(capDome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.22), primaryMat);
    brim.position.set(0, 0.39, forPursuer ? -0.22 : 0.22); // backwards cap for Chidi, front brim for pursuer
    headGroup.add(brim);
  } else if (spec.hairStyle === 'hijab') {
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.42, 0.4), hairMat);
    wrap.position.set(0, 0.27, 0.03);
    headGroup.add(wrap);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.26), secondaryMat);
    drape.position.set(0, 0.04, 0.08);
    headGroup.add(drape);
  } else if (spec.hairStyle === 'locs') {
    for (let i = -2; i <= 2; i++) {
      const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.36, 6), hairMat);
      loc.position.set(i * 0.07, 0.36, 0.17);
      loc.rotation.x = 0.28;
      headGroup.add(loc);
    }
    const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.34), hairMat);
    topHair.position.set(0, 0.44, 0.02);
    headGroup.add(topHair);
  } else if (spec.hairStyle === 'crown') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 8, 16), hairMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.44, 0);
    headGroup.add(crown);
  }

  if (spec.hasGlasses || spec.hasVisor) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: spec.hasVisor ? 0x2dd4bf : 0x0f172a,
      emissive: spec.hasVisor ? 0x0d9488 : 0x000000,
      emissiveIntensity: spec.hasVisor ? 0.5 : 0,
      roughness: 0.2,
      metalness: 0.6,
    });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.06), frameMat);
    visor.position.set(0, 0.27, -0.19);
    headGroup.add(visor);
  }

  // Arms
  const makeArm = (side: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.36, 0.52, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), primaryMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    armPivot.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), skinMat);
    forearm.position.y = -0.35;
    forearm.castShadow = true;
    armPivot.add(forearm);
    bodyPivot.add(armPivot);
    return armPivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.14, -0.02, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.2), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);
    const calf = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.34, 0.17), pantsMat);
    calf.position.y = -0.56;
    calf.castShadow = true;
    legPivot.add(calf);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.34), shoeMat);
    shoe.position.set(0, -0.79, -0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);
    bodyPivot.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Jetpack attachment
  const jetpackGroup = new THREE.Group();
  jetpackGroup.position.set(0, 0.28, 0.22);
  jetpackGroup.visible = false;
  const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 });
  const thrusterGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.42, 10);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flameGeo = new THREE.ConeGeometry(0.09, 0.38, 8);

  const leftThruster = new THREE.Mesh(thrusterGeo, packMat);
  leftThruster.position.x = -0.12;
  const rightThruster = new THREE.Mesh(thrusterGeo, packMat);
  rightThruster.position.x = 0.12;
  jetpackGroup.add(leftThruster, rightThruster);

  const flameLeft = new THREE.Mesh(flameGeo, flameMat);
  flameLeft.rotation.x = Math.PI;
  flameLeft.position.set(-0.12, -0.35, 0);
  const flameRight = new THREE.Mesh(flameGeo, flameMat);
  flameRight.rotation.x = Math.PI;
  flameRight.position.set(0.12, -0.35, 0);
  jetpackGroup.add(flameLeft, flameRight);
  bodyPivot.add(jetpackGroup);

  // Shield bubble
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.32,
    roughness: 0.1,
    metalness: 0.2,
    depthWrite: false,
  });
  const shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), shieldMat);
  shieldBubble.position.y = 0.95;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    jetpackGroup,
    flameLeft,
    flameRight,
    shieldBubble,
  };
}

export class Player {
  public readonly group = new THREE.Group();
  public readonly controller = new PlayerController();
  private readonly animator = new PlayerAnimation();
  private rig: CharacterRig;
  private currentSpec: CharacterSpec;
  private contactShadow: THREE.Mesh;

  constructor(initialSpec: CharacterSpec) {
    this.currentSpec = initialSpec;
    this.rig = buildCharacterRig(initialSpec);
    this.group.add(this.rig.root);

    // Soft radial contact shadow on the road directly below player
    const shadowGeo = new THREE.CircleGeometry(0.62, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;
    this.group.add(this.contactShadow);
  }

  public setCharacter(spec: CharacterSpec): void {
    if (this.currentSpec.id === spec.id) return;
    this.currentSpec = spec;
    this.group.remove(this.rig.root);
    this.rig = buildCharacterRig(spec);
    this.group.add(this.rig.root);
  }

  public reset(): void {
    this.controller.reset();
    this.rig.root.position.set(0, 0, 0);
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.jetpackGroup.visible = false;
    this.rig.shieldBubble.visible = false;
  }

  public getAABB(): AABB {
    const halfW = 0.34;
    const halfD = 0.32;
    const height = this.controller.isSliding ? 0.78 : 1.72;
    return {
      minX: this.controller.x - halfW,
      maxX: this.controller.x + halfW,
      minY: this.controller.y,
      maxY: this.controller.y + height,
      minZ: -halfD,
      maxZ: halfD,
    };
  }

  public update(
    dt: number,
    isPlaying: boolean,
    speedFactor: number,
    jetpackActive: boolean,
    shieldActive: boolean,
    onFootstep?: (left: boolean) => void,
  ): void {
    if (isPlaying) {
      this.controller.update(dt, jetpackActive);
    }

    this.rig.root.position.set(this.controller.x, this.controller.y, 0);
    // Slight banking tilt when switching lanes
    const laneDiff = this.controller.targetX - this.controller.x;
    this.rig.root.rotation.z = THREE.MathUtils.clamp(-laneDiff * 0.14, -0.25, 0.25);

    this.rig.jetpackGroup.visible = jetpackActive;
    this.rig.shieldBubble.visible = shieldActive;
    if (shieldActive) {
      this.rig.shieldBubble.rotation.y += dt * 1.8;
    }

    // Contact shadow tracks X and scales down with height
    this.contactShadow.position.x = this.controller.x;
    const shadowScale = Math.max(0.35, 1 - this.controller.y * 0.14);
    this.contactShadow.scale.setScalar(shadowScale);

    let animMode: AnimationMode = 'idle';
    if (!isPlaying && !this.controller.isCrashed) {
      animMode = 'idle';
    } else if (this.controller.isCrashed) {
      animMode = 'crash';
    } else if (jetpackActive) {
      animMode = 'jetpack';
    } else if (this.controller.stumbleTimer > 0) {
      animMode = 'stumble';
    } else if (this.controller.isSliding) {
      animMode = 'slide';
    } else if (!this.controller.isGrounded) {
      animMode = 'jump';
    } else {
      animMode = 'run';
    }

    this.animator.update(this.rig, animMode, dt, speedFactor, onFootstep);
  }
}
