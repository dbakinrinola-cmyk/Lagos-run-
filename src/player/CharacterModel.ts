import * as THREE from 'three';
import { CharacterSpec } from '../game/GameState';
import { createCharacterMaterials } from './CharacterMaterials';

export const THIGH_LENGTH = 0.40;
export const SHIN_LENGTH = 0.40;
export const ANKLE_HEIGHT = 0.12; // Distance from ankle pivot down to sneaker tread sole

export interface RiggedCharacter {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  rootBone: THREE.Bone;
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  shoulderL: THREE.Bone;
  upperArmL: THREE.Bone;
  forearmL: THREE.Bone;
  handL: THREE.Bone;
  shoulderR: THREE.Bone;
  upperArmR: THREE.Bone;
  forearmR: THREE.Bone;
  handR: THREE.Bone;
  thighL: THREE.Bone;
  shinL: THREE.Bone;
  footL: THREE.Bone;
  toeL: THREE.Bone;
  thighR: THREE.Bone;
  shinR: THREE.Bone;
  footR: THREE.Bone;
  toeR: THREE.Bone;
  // Secondary cloth & gear bones
  jacketTailL: THREE.Bone;
  jacketTailR: THREE.Bone;
  hoodBack: THREE.Bone;
  slingPack: THREE.Bone;
  // Facial expression controls
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  // Power-up & FX attachments
  jetpackGroup: THREE.Group;
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  shieldBubble: THREE.Mesh;
  speedAura: THREE.Mesh;
  beaconLight?: THREE.Mesh;
}

/**
 * Generates a vertically segmented tubular mesh in `root`-space, skinned across
 * a chain of bones based on Y coordinate or custom weight callback.
 */
function buildSkinnedTube(
  radialSegs: number,
  heightSegs: number,
  profileFn: (t: number, angle: number) => { x: number; y: number; z: number },
  skinFn: (
    t: number,
    angle: number,
    pos: { x: number; y: number; z: number },
  ) => { indices: [number, number, number, number]; weights: [number, number, number, number] },
  flipWinding = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const t = iy / heightSegs;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const angle = u * Math.PI * 2;
      const p = profileFn(t, angle);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t);

      const sk = skinFn(t, angle, p);
      const wSum = sk.weights[0] + sk.weights[1] + sk.weights[2] + sk.weights[3] || 1;
      skinIndices.push(sk.indices[0], sk.indices[1], sk.indices[2], sk.indices[3]);
      skinWeights.push(
        sk.weights[0] / wSum,
        sk.weights[1] / wSum,
        sk.weights[2] / wSum,
        sk.weights[3] / wSum,
      );
    }
  }

  const row = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = (iy + 1) * row + ix;
      const d = c + 1;
      if (flipWinding) {
        indices.push(a, d, b, a, c, d);
      } else {
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildModernSneaker(
  mats: ReturnType<typeof createCharacterMaterials>,
): { heelGroup: THREE.Group; toeGroup: THREE.Group } {
  const heelGroup = new THREE.Group();
  const toeGroup = new THREE.Group();

  // Sculpted chunky streetwear midsole (heel + arch)
  const midSoleGeo = new THREE.BoxGeometry(0.165, 0.055, 0.21);
  const midSole = new THREE.Mesh(midSoleGeo, mats.shoeSole);
  midSole.position.set(0, -0.078, 0.015);
  midSole.castShadow = true;
  heelGroup.add(midSole);

  // Textured outsole tread + translucent air-bubble pod
  const tread = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.02, 0.215), mats.packFabric);
  tread.position.set(0, -0.108, 0.015);
  heelGroup.add(tread);

  const airPod = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.026, 0.075), mats.neonTrim);
  airPod.position.set(0, -0.075, 0.055);
  heelGroup.add(airPod);

  // Upper sneaker heel cup + ankle collar + tongue
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.085, 4, 10), mats.shoeUpper);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(1.04, 1.0, 0.85);
  upper.position.set(0, -0.025, 0.01);
  upper.castShadow = true;
  heelGroup.add(upper);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.075, 10), mats.jacketAccent);
  collar.position.set(0, 0.015, 0.03);
  heelGroup.add(collar);

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.035), mats.shoeUpper);
  tongue.position.set(0, 0.02, -0.045);
  tongue.rotation.x = -0.35;
  heelGroup.add(tongue);

  // Glowing side accent stripe
  const sideStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.022, 0.14), mats.neonTrim);
  sideStripeL.position.set(-0.082, -0.03, 0.01);
  sideStripeL.rotation.x = -0.18;
  const sideStripeR = sideStripeL.clone();
  sideStripeR.position.x = 0.082;
  heelGroup.add(sideStripeL, sideStripeR);

  // Toe-box (pivots independently at ball of foot during toe-off!)
  const toeSole = new THREE.Mesh(new THREE.BoxGeometry(0.158, 0.045, 0.125), mats.shoeSole);
  toeSole.position.set(0, -0.04, -0.045);
  const toeTread = new THREE.Mesh(new THREE.BoxGeometry(0.164, 0.018, 0.128), mats.packFabric);
  toeTread.position.set(0, -0.068, -0.045);
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), mats.shoeUpper);
  toeCap.scale.set(1.02, 0.72, 1.32);
  toeCap.position.set(0, -0.008, -0.055);
  toeCap.castShadow = true;
  const laceBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.06), mats.shoeSole);
  laceBar.position.set(0, 0.025, -0.02);

  toeGroup.add(toeSole, toeTread, toeCap, laceBar);
  return { heelGroup, toeGroup };
}

export function buildCharacterRig(spec: CharacterSpec, forPursuer = false): RiggedCharacter {
  const mats = createCharacterMaterials(spec, forPursuer);
  const root = new THREE.Group();

  // 1. Hierarchical Skeletal Bones
  const rootBone = new THREE.Bone();
  rootBone.name = 'Root';

  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.set(0, 0.94, 0);
  rootBone.add(hips);

  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.set(0, 0.16, 0);
  hips.add(spine);

  const chest = new THREE.Bone();
  chest.name = 'Chest';
  chest.position.set(0, 0.24, 0);
  spine.add(chest);

  const neck = new THREE.Bone();
  neck.name = 'Neck';
  neck.position.set(0, 0.24, 0);
  chest.add(neck);

  const head = new THREE.Bone();
  head.name = 'Head';
  head.position.set(0, 0.1, 0);
  neck.add(head);

  // Secondary cloth & gear bones
  const jacketTailL = new THREE.Bone();
  jacketTailL.name = 'JacketTailL';
  jacketTailL.position.set(-0.16, -0.18, 0.04);
  chest.add(jacketTailL);

  const jacketTailR = new THREE.Bone();
  jacketTailR.name = 'JacketTailR';
  jacketTailR.position.set(0.16, -0.18, 0.04);
  chest.add(jacketTailR);

  const hoodBack = new THREE.Bone();
  hoodBack.name = 'HoodBack';
  hoodBack.position.set(0, 0.2, 0.14);
  chest.add(hoodBack);

  const slingPack = new THREE.Bone();
  slingPack.name = 'SlingPack';
  slingPack.position.set(0, 0.04, 0.18);
  chest.add(slingPack);

  // Arms
  const shoulderL = new THREE.Bone();
  shoulderL.position.set(-0.24, 0.17, 0);
  chest.add(shoulderL);
  const upperArmL = new THREE.Bone();
  upperArmL.position.set(-0.08, -0.02, 0);
  shoulderL.add(upperArmL);
  const forearmL = new THREE.Bone();
  forearmL.position.set(0, -0.25, 0);
  upperArmL.add(forearmL);
  const handL = new THREE.Bone();
  handL.position.set(0, -0.24, 0);
  forearmL.add(handL);

  const shoulderR = new THREE.Bone();
  shoulderR.position.set(0.24, 0.17, 0);
  chest.add(shoulderR);
  const upperArmR = new THREE.Bone();
  upperArmR.position.set(0.08, -0.02, 0);
  shoulderR.add(upperArmR);
  const forearmR = new THREE.Bone();
  forearmR.position.set(0, -0.25, 0);
  upperArmR.add(forearmR);
  const handR = new THREE.Bone();
  handR.position.set(0, -0.24, 0);
  forearmR.add(handR);

  // Legs (exact lengths matching IK solver: thigh 0.40, shin 0.40, ankle->sole 0.12)
  const thighL = new THREE.Bone();
  thighL.position.set(-0.125, -0.02, 0);
  hips.add(thighL);
  const shinL = new THREE.Bone();
  shinL.position.set(0, -THIGH_LENGTH, 0);
  thighL.add(shinL);
  const footL = new THREE.Bone();
  footL.position.set(0, -SHIN_LENGTH, 0);
  shinL.add(footL);
  const toeL = new THREE.Bone();
  toeL.position.set(0, -0.04, -0.1);
  footL.add(toeL);

  const thighR = new THREE.Bone();
  thighR.position.set(0.125, -0.02, 0);
  hips.add(thighR);
  const shinR = new THREE.Bone();
  shinR.position.set(0, -THIGH_LENGTH, 0);
  thighR.add(shinR);
  const footR = new THREE.Bone();
  footR.position.set(0, -SHIN_LENGTH, 0);
  shinR.add(footR);
  const toeR = new THREE.Bone();
  toeR.position.set(0, -0.04, -0.1);
  footR.add(toeR);

  const bones: THREE.Bone[] = [
    rootBone, // 0
    hips, // 1
    spine, // 2
    chest, // 3
    neck, // 4
    head, // 5
    jacketTailL, // 6
    jacketTailR, // 7
    hoodBack, // 8
    slingPack, // 9
    shoulderL, // 10
    upperArmL, // 11
    forearmL, // 12
    handL, // 13
    shoulderR, // 14
    upperArmR, // 15
    forearmR, // 16
    handR, // 17
    thighL, // 18
    shinL, // 19
    footL, // 20
    toeL, // 21
    thighR, // 22
    shinR, // 23
    footR, // 24
    toeR, // 25
  ];

  root.add(rootBone);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  // 2. Skinned Streetwear Torso (Crewneck Tee + Open Bomber/Track Jacket)
  // Rest pose Y spans hips(0.94) -> chest+shoulders(1.56)
  const teeGeo = buildSkinnedTube(
    14,
    8,
    (t, angle) => {
      const y = 0.94 + t * 0.62;
      // Athletic V-taper silhouette: slim waist, broad chest, tapered shoulders
      const rx = 0.21 + Math.sin(t * Math.PI * 0.85) * 0.065;
      const rz = 0.145 + Math.sin(t * Math.PI * 0.85) * 0.035;
      return { x: Math.cos(angle) * rx, y, z: Math.sin(angle) * rz };
    },
    (t) => {
      if (t < 0.35) {
        const k = t / 0.35;
        return { indices: [1, 2, 0, 0], weights: [1 - k, k, 0, 0] };
      }
      if (t < 0.72) {
        const k = (t - 0.35) / 0.37;
        return { indices: [2, 3, 0, 0], weights: [1 - k, k, 0, 0] };
      }
      return { indices: [3, 2, 0, 0], weights: [0.9, 0.1, 0, 0] };
    },
    true,
  );
  const teeMesh = new THREE.SkinnedMesh(teeGeo, mats.shirt);
  teeMesh.castShadow = true;
  teeMesh.frustumCulled = false;
  teeMesh.bind(skeleton);
  root.add(teeMesh);

  // Outer Lagos Streetwear Bomber Jacket (flares at hem with secondary jacketTail bones!)
  const jacketGeo = buildSkinnedTube(
    14,
    9,
    (t, angle) => {
      const y = 0.9 + t * 0.65;
      const u = angle / (Math.PI * 2);
      // Leave clean open front V-slit at -Z exposing inner crewneck tee & Ankara collar
      const gapHalf = THREE.MathUtils.lerp(0.18, 0.11, t) * Math.PI;
      const openAngle = (-Math.PI / 2 + gapHalf) + u * (Math.PI * 2 - gapHalf * 2);
      const flare = t < 0.25 ? (0.25 - t) * 0.11 : 0;
      const rx = 0.236 + Math.sin(t * Math.PI * 0.85) * 0.075 + flare;
      const rz = 0.168 + Math.sin(t * Math.PI * 0.85) * 0.042 + flare;
      return { x: Math.cos(openAngle) * rx, y, z: Math.sin(openAngle) * rz };
    },
    (t, _angle, pos) => {
      // Hem vertices weighted dynamically to jacketTailL (6) and jacketTailR (7)!
      if (t < 0.28) {
        const tailBone = pos.x < 0 ? 6 : 7;
        const tailW = (1 - t / 0.28) * 0.82;
        return { indices: [tailBone, 1, 2, 0], weights: [tailW, (1 - tailW) * 0.6, (1 - tailW) * 0.4, 0] };
      }
      if (t < 0.62) {
        const k = (t - 0.28) / 0.34;
        return { indices: [2, 3, 0, 0], weights: [1 - k, k, 0, 0] };
      }
      return { indices: [3, 2, 0, 0], weights: [0.92, 0.08, 0, 0] };
    },
    true,
  );
  const jacketMesh = new THREE.SkinnedMesh(jacketGeo, mats.jacket);
  jacketMesh.castShadow = true;
  jacketMesh.frustumCulled = false;
  jacketMesh.bind(skeleton);
  root.add(jacketMesh);

  // Ankara chest & collar trim on chest bone
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 8, 16), mats.ankaraTrim);
  collarRing.rotation.x = Math.PI / 2 + 0.12;
  collarRing.position.set(0, 0.22, 0);
  chest.add(collarRing);

  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.035), mats.ankaraTrim);
  lapelL.position.set(-0.085, 0.02, -0.175);
  lapelL.rotation.z = 0.06;
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.085;
  lapelR.rotation.z = -0.06;
  chest.add(lapelL, lapelR);

  // Secondary Hood / Drape attached to hoodBack bone
  const hoodMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 4, 10), mats.jacketAccent);
  hoodMesh.rotation.z = Math.PI / 2;
  hoodMesh.rotation.y = 0.1;
  hoodMesh.scale.set(0.85, 1.05, 0.72);
  hoodMesh.position.set(0, -0.03, 0.04);
  hoodBack.add(hoodMesh);

  // Crossbody Sling Bag / LASTMA Tactical Enforcement Rig
  let beaconLight: THREE.Mesh | undefined;
  if (forPursuer) {
    const vestL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.42, 0.34), mats.jacketAccent);
    vestL.position.set(-0.14, -0.02, 0);
    const vestR = vestL.clone();
    vestR.position.x = 0.14;
    const vestBackPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.24, 0.04),
      mats.lastmaVest || mats.jacketAccent,
    );
    vestBackPlate.position.set(0, 0.04, 0.18);
    const vestFrontPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.04),
      mats.lastmaVest || mats.jacketAccent,
    );
    vestFrontPlate.position.set(0, 0.03, -0.17);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.075, 12), mats.jacketAccent);
    belt.position.set(0, 0.02, 0);
    belt.scale.set(1.06, 1, 0.76);
    hips.add(belt);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    beaconLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), beaconMat);
    beaconLight.position.set(0.24, 0.24, -0.02);
    chest.add(vestL, vestR, vestBackPlate, vestFrontPlate, beaconLight);
  } else {
    // Sleek futuristic Lagos sling bag bouncing softly on slingPack bone
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.13), mats.packFabric);
    bagBody.castShadow = true;
    bagBody.rotation.z = 0.18;
    const bagStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.025), mats.neonTrim);
    bagStripe.position.set(0, 0.06, 0.07);
    bagStripe.rotation.z = 0.18;
    const bagBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.03), mats.hardwareMetal);
    bagBuckle.position.set(-0.08, -0.05, 0.07);
    slingPack.add(bagBody, bagStripe, bagBuckle);

    // Crossbody strap over chest
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.022, 6, 16), mats.packFabric);
    strap.rotation.set(0.25, Math.PI / 2, 0.55);
    strap.scale.set(0.95, 1.32, 0.78);
    strap.position.set(0, 0.05, 0);
    chest.add(strap);
  }

  // 3. Sculpted Nigerian Male Face, Neck & Detailed Hair (attached to `neck` & `head`)
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.14, 12), mats.skin);
  neckMesh.position.y = 0.04;
  neck.add(neckMesh);

  // Cranium + sculpted cheekbones + strong tapered jaw/chin
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), mats.skin);
  cranium.position.y = 0.15;
  cranium.scale.set(0.92, 1.02, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.092, 0.125, 12), mats.skin);
  jaw.position.set(0, 0.065, -0.022);
  jaw.scale.set(0.96, 1, 0.94);
  head.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.skin);
  chin.position.set(0, 0.02, -0.082);
  chin.scale.set(1.05, 0.72, 0.85);
  head.add(chin);

  // Cheekbones for warm facial contouring
  [-0.085, 0.085].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), mats.skin);
    cheek.position.set(cx, 0.12, -0.12);
    cheek.scale.set(1.1, 0.75, 0.75);
    head.add(cheek);
  });

  // Sculpted Ears with inner detail
  [-0.17, 0.17].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mats.skin);
    ear.position.set(ex, 0.14, 0.015);
    ear.scale.set(0.55, 1.15, 0.82);
    head.add(ear);
  });

  // Authentic Nose Bridge + Broader Nostril Wings
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.045), mats.skin);
  noseBridge.position.set(0, 0.135, -0.165);
  noseBridge.rotation.x = 0.22;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.skin);
  noseTip.position.set(0, 0.105, -0.184);
  noseTip.scale.set(1.22, 0.82, 0.95);
  const nostrilL = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), mats.skin);
  nostrilL.position.set(-0.024, 0.098, -0.172);
  const nostrilR = nostrilL.clone();
  nostrilR.position.x = 0.024;
  head.add(noseBridge, noseTip, nostrilL, nostrilR);

  // Full Sculpted Upper & Lower Lips
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.046, 4, 8), mats.lip);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.066, -0.168);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.042, 4, 8), mats.lip);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, 0.048, -0.165);
  head.add(upperLip, lowerLip);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.014, 0.016), mats.eyeWhite);
  mouth.position.set(0, 0.058, -0.172);
  mouth.visible = false; // Flashes bright confident grin when collecting coins!
  head.add(mouth);

  // Expressive Eyes + Textured Iris + Animated Eyelids + Brows
  const eyeGeo = new THREE.SphereGeometry(0.034, 12, 10);
  const irisGeo = new THREE.SphereGeometry(0.022, 12, 10);
  const lidGeo = new THREE.SphereGeometry(0.037, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const browGeo = new THREE.CapsuleGeometry(0.011, 0.048, 3, 6);

  const createEyeSide = (ex: number) => {
    const sclera = new THREE.Mesh(eyeGeo, mats.eyeWhite);
    sclera.position.set(ex, 0.165, -0.155);
    sclera.scale.set(1.05, 0.84, 0.58);
    head.add(sclera);

    const iris = new THREE.Mesh(irisGeo, mats.iris);
    iris.position.set(ex, 0.165, -0.168);
    iris.rotation.y = Math.PI / 2;
    iris.scale.set(0.65, 0.95, 0.95);
    head.add(iris);

    const eyelid = new THREE.Mesh(lidGeo, mats.skin);
    eyelid.position.set(ex, 0.167, -0.155);
    eyelid.scale.set(1.08, 0.92, 0.65);
    eyelid.rotation.x = -0.75; // Open rest pose; animates to ~0.35 on blink
    head.add(eyelid);

    const brow = new THREE.Mesh(browGeo, mats.hair);
    brow.rotation.z = Math.PI / 2 + (forPursuer ? (ex < 0 ? -0.18 : 0.18) : 0);
    brow.position.set(ex, 0.212, -0.164);
    head.add(brow);

    return { eyelid, brow };
  };

  const eyeL = createEyeSide(-0.068);
  const eyeR = createEyeSide(0.068);

  // Detailed Hair & Headgear
  if (spec.hairStyle === 'fade') {
    // Crisp high-top taper fade with hairline shape-up & stylish Lagos razor stripe
    const fadeCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.174, 0.1, 16), mats.hair);
    fadeCrown.position.set(0, 0.325, 0.012);
    fadeCrown.castShadow = true;
    const fadeRim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.018, 6, 16), mats.hair);
    fadeRim.rotation.x = Math.PI / 2;
    fadeRim.position.set(0, 0.28, 0.012);
    const backTaper = new THREE.Mesh(
      new THREE.SphereGeometry(0.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mats.hair,
    );
    backTaper.position.set(0, 0.2, 0.032);
    backTaper.rotation.x = 0.38;
    // Crisp etched hairline stripe on left temple
    const razorPart = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.11), mats.skin);
    razorPart.position.set(-0.145, 0.295, -0.02);
    razorPart.rotation.y = 0.25;
    head.add(fadeCrown, fadeRim, backTaper, razorPart);
  } else if (spec.hairStyle === 'bantu') {
    const baseHair = new THREE.Mesh(new THREE.SphereGeometry(0.188, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), mats.hair);
    baseHair.position.set(0, 0.18, 0.01);
    head.add(baseHair);
    [-0.11, 0, 0.11].forEach((kx, idx) => {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), mats.hair);
      knot.position.set(kx, 0.37, idx === 1 ? -0.04 : 0.05);
      head.add(knot);
    });
  } else if (spec.hairStyle === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      forPursuer ? mats.jacket : mats.jacketAccent,
    );
    capDome.position.set(0, 0.19, 0.01);
    head.add(capDome);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.205, 0.028, 14, 1, false, -0.9, 1.8),
      forPursuer ? mats.jacketAccent : mats.jacket,
    );
    brim.position.set(0, 0.25, forPursuer ? -0.095 : 0.095);
    if (!forPursuer) brim.rotation.y = Math.PI;
    head.add(brim);
    if (forPursuer) {
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.06, 0.025),
        mats.lastmaVest || mats.jacketAccent,
      );
      badge.position.set(0, 0.3, -0.19);
      head.add(badge);
    }
  } else if (spec.hairStyle === 'hijab') {
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.206, 14, 12), mats.hair);
    wrap.position.set(0, 0.17, 0.022);
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 12), mats.jacketAccent);
    drape.position.set(0, 0.01, 0.03);
    head.add(wrap, drape);
  } else if (spec.hairStyle === 'locs') {
    const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.188, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.hair);
    topHair.position.set(0, 0.18, 0.01);
    head.add(topHair);
    for (let i = -2; i <= 2; i++) {
      const loc = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.25, 4, 6), mats.hair);
      loc.position.set(i * 0.058, 0.21, 0.16);
      loc.rotation.x = 0.26;
      head.add(loc);
    }
  } else if (spec.hairStyle === 'crown') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16), mats.hair);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.31, 0);
    head.add(crown);
  }

  if (spec.hasGlasses || spec.hasVisor || forPursuer) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: spec.hasVisor ? 0x2dd4bf : 0x0f172a,
      emissive: spec.hasVisor ? 0x0d9488 : 0x000000,
      emissiveIntensity: spec.hasVisor ? 0.65 : 0,
      roughness: 0.12,
      metalness: 0.72,
      clearcoat: 1.0,
    });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.065, 0.05), frameMat);
    visor.position.set(0, 0.17, -0.17);
    head.add(visor);
  }

  // 4. Skinned Tapered Cargo Trousers (Hips -> ThighL/R -> ShinL/R)
  const buildTrouserLeg = (sideX: number, thighIdx: number, shinIdx: number) => {
    const geo = buildSkinnedTube(
      12,
      10,
      (t, angle) => {
        // Rest pose Y spans hip (0.92) -> ankle (0.12)
        const y = 0.92 - t * 0.80;
        const radius = t < 0.45 ? 0.105 - t * 0.035 : 0.09 - (t - 0.45) * 0.055;
        return {
          x: sideX + Math.cos(angle) * radius,
          y,
          z: Math.sin(angle) * radius * 0.95,
        };
      },
      (t) => {
        // Knee sits right around t = 0.50 (y = 0.52)
        if (t < 0.15) {
          const k = t / 0.15;
          return { indices: [1, thighIdx, 0, 0], weights: [1 - k, k, 0, 0] };
        }
        if (t < 0.38) {
          return { indices: [thighIdx, 1, 0, 0], weights: [0.95, 0.05, 0, 0] };
        }
        if (t < 0.62) {
          const k = (t - 0.38) / 0.24;
          return { indices: [thighIdx, shinIdx, 0, 0], weights: [1 - k, k, 0, 0] };
        }
        return { indices: [shinIdx, thighIdx, 0, 0], weights: [0.96, 0.04, 0, 0] };
      },
    );
    const mesh = new THREE.SkinnedMesh(geo, mats.trousers);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.bind(skeleton);
    root.add(mesh);
  };
  buildTrouserLeg(-0.125, 18, 19);
  buildTrouserLeg(0.125, 22, 23);

  // Cargo pocket flaps & elastic ankle cuffs + glowing side piping on thighs/shins
  [
    { side: -1, thigh: thighL, shin: shinL },
    { side: 1, thigh: thighR, shin: shinR },
  ].forEach(({ side, thigh, shin }) => {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.11), mats.packFabric);
    pocket.position.set(side * 0.095, -0.22, 0);
    const pocketStripe = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.02, 0.09), mats.neonTrim);
    pocketStripe.position.set(side * 0.095, -0.16, 0);
    thigh.add(pocket, pocketStripe);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.045, 10), mats.jacketAccent);
    cuff.position.set(0, -0.375, 0);
    shin.add(cuff);
  });

  // 5. Skinned Arms (Jacket Sleeves -> Forearm Skin -> Wristband + Sculpted Hands)
  const buildSleeveAndForearm = (
    shoulderX: number,
    shoulderIdx: number,
    upperIdx: number,
    forearmIdx: number,
    forearmBone: THREE.Bone,
    handBone: THREE.Bone,
  ) => {
    const sleeveGeo = buildSkinnedTube(
      10,
      6,
      (t, angle) => {
        // Rest pose shoulder(1.49) -> elbow(1.24)
        const y = 1.49 - t * 0.25;
        const r = 0.082 - t * 0.012;
        return { x: shoulderX + Math.cos(angle) * r, y, z: Math.sin(angle) * r };
      },
      (t) => {
        if (t < 0.2) {
          const k = t / 0.2;
          return { indices: [shoulderIdx, upperIdx, 0, 0], weights: [1 - k, k, 0, 0] };
        }
        if (t > 0.78) {
          const k = (t - 0.78) / 0.22;
          return { indices: [upperIdx, forearmIdx, 0, 0], weights: [1 - k * 0.4, k * 0.4, 0, 0] };
        }
        return { indices: [upperIdx, shoulderIdx, 0, 0], weights: [0.95, 0.05, 0, 0] };
      },
    );
    const sleeveMesh = new THREE.SkinnedMesh(sleeveGeo, mats.jacket);
    sleeveMesh.castShadow = true;
    sleeveMesh.frustumCulled = false;
    sleeveMesh.bind(skeleton);
    root.add(sleeveMesh);

    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 10), mats.jacketAccent);
    sleeveCuff.position.y = 0.01;
    forearmBone.add(sleeveCuff);

    const forearmSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.16, 4, 10), mats.skin);
    forearmSkin.position.y = -0.12;
    forearmSkin.castShadow = true;
    forearmBone.add(forearmSkin);

    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.042, 10), mats.neonTrim);
    wristBand.position.y = -0.21;
    forearmBone.add(wristBand);

    // Sculpted palm + curled fingers + thumb
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.078, 0.048), mats.skin);
    palm.position.y = -0.032;
    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.045, 4, 8), mats.skin);
    fingers.rotation.z = Math.PI / 2;
    fingers.position.set(0, -0.075, -0.01);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.03, 3, 6), mats.skin);
    thumb.position.set(shoulderX < 0 ? 0.042 : -0.042, -0.035, -0.024);
    thumb.rotation.x = 0.45;
    handBone.add(palm, fingers, thumb);
  };

  buildSleeveAndForearm(-0.32, 10, 11, 12, forearmL, handL);
  buildSleeveAndForearm(0.32, 14, 15, 16, forearmR, handR);

  // 6. Modern Sneakers mounted on Foot + Toe bones
  const leftSneaker = buildModernSneaker(mats);
  footL.add(leftSneaker.heelGroup);
  toeL.add(leftSneaker.toeGroup);

  const rightSneaker = buildModernSneaker(mats);
  footR.add(rightSneaker.heelGroup);
  toeR.add(rightSneaker.toeGroup);

  // 7. Jetpack, Shield Bubble & Speed Boost Aura
  const jetpackGroup = new THREE.Group();
  jetpackGroup.position.set(0, 0.04, 0.24);
  jetpackGroup.visible = false;
  const packMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.6,
  });
  const thrusterGeo = new THREE.CylinderGeometry(0.075, 0.098, 0.4, 10);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flameGeo = new THREE.ConeGeometry(0.088, 0.42, 8);

  const leftThruster = new THREE.Mesh(thrusterGeo, packMat);
  leftThruster.position.x = -0.115;
  const rightThruster = new THREE.Mesh(thrusterGeo, packMat);
  rightThruster.position.x = 0.115;
  jetpackGroup.add(leftThruster, rightThruster);

  const flameLeft = new THREE.Mesh(flameGeo, flameMat);
  flameLeft.rotation.x = Math.PI;
  flameLeft.position.set(-0.115, -0.35, 0);
  const flameRight = new THREE.Mesh(flameGeo, flameMat);
  flameRight.rotation.x = Math.PI;
  flameRight.position.set(0.115, -0.35, 0);
  jetpackGroup.add(flameLeft, flameRight);
  chest.add(jetpackGroup);

  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.3,
    roughness: 0.1,
    metalness: 0.25,
    depthWrite: false,
  });
  const shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 16), shieldMat);
  shieldBubble.position.y = 0.95;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const speedAura = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 14, 1, true), auraMat);
  speedAura.rotation.x = Math.PI / 2;
  speedAura.position.set(0, 0.95, 0.45);
  speedAura.visible = false;
  root.add(speedAura);

  return {
    root,
    skeleton,
    rootBone,
    hips,
    spine,
    chest,
    neck,
    head,
    shoulderL,
    upperArmL,
    forearmL,
    handL,
    shoulderR,
    upperArmR,
    forearmR,
    handR,
    thighL,
    shinL,
    footL,
    toeL,
    thighR,
    shinR,
    footR,
    toeR,
    jacketTailL,
    jacketTailR,
    hoodBack,
    slingPack,
    leftEyelid: eyeL.eyelid,
    rightEyelid: eyeR.eyelid,
    leftBrow: eyeL.brow,
    rightBrow: eyeR.brow,
    mouth,
    jetpackGroup,
    flameLeft,
    flameRight,
    shieldBubble,
    speedAura,
    beaconLight,
  };
}
