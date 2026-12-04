import * as THREE from 'three';
import { MaterialLibrary } from './MaterialLibrary';

export type LagosBusVariant = 'korope' | 'danfo' | 'coaster';

export interface BuiltBusModel {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  leftBlinkers: THREE.Mesh[];
  rightBlinkers: THREE.Mesh[];
  width: number;
  height: number;
  depth: number;
}

const SHARED_WHEEL_GEO = {
  tire: new THREE.CylinderGeometry(0.37, 0.37, 0.25, 16).rotateZ(Math.PI / 2),
  rimRing: new THREE.TorusGeometry(0.21, 0.032, 6, 14).rotateY(Math.PI / 2),
  rimDisk: new THREE.CylinderGeometry(0.20, 0.20, 0.26, 12).rotateZ(Math.PI / 2),
  hubCap: new THREE.CylinderGeometry(0.075, 0.085, 0.285, 10).rotateZ(Math.PI / 2),
  spoke: new THREE.BoxGeometry(0.27, 0.042, 0.34),
};

export function createDetailedWheelGroup(
  materials: MaterialLibrary,
  x: number,
  y: number,
  z: number,
  scale = 1,
): THREE.Group {
  const wGroup = new THREE.Group();
  wGroup.position.set(x, y, z);
  wGroup.scale.setScalar(scale);

  const tire = new THREE.Mesh(SHARED_WHEEL_GEO.tire, materials.tireMaterial);
  tire.castShadow = true;

  const rimDisk = new THREE.Mesh(SHARED_WHEEL_GEO.rimDisk, new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 }));
  const hubCap = new THREE.Mesh(SHARED_WHEEL_GEO.hubCap, materials.chromeMaterial);

  const outerLipL = new THREE.Mesh(SHARED_WHEEL_GEO.rimRing, materials.chromeMaterial);
  outerLipL.position.x = -0.11;
  const outerLipR = new THREE.Mesh(SHARED_WHEEL_GEO.rimRing, materials.chromeMaterial);
  outerLipR.position.x = 0.11;

  // 3 crossing spokes form a crisp 6-spoke commercial rim pattern
  const spoke0 = new THREE.Mesh(SHARED_WHEEL_GEO.spoke, materials.chromeMaterial);
  const spoke1 = new THREE.Mesh(SHARED_WHEEL_GEO.spoke, materials.chromeMaterial);
  spoke1.rotation.x = Math.PI / 3;
  const spoke2 = new THREE.Mesh(SHARED_WHEEL_GEO.spoke, materials.chromeMaterial);
  spoke2.rotation.x = (Math.PI * 2) / 3;

  wGroup.add(tire, rimDisk, hubCap, outerLipL, outerLipR, spoke0, spoke1, spoke2);
  return wGroup;
}

export function buildLagosShuttleBus(
  variant: LagosBusVariant,
  liveryIndex: number,
  materials: MaterialLibrary,
  hasRoofRack: boolean,
): BuiltBusModel {
  const specs: Record<
    LagosBusVariant,
    { w: number; h: number; d: number; wheelR: number; axleZ: number; winCount: number }
  > = {
    korope: { w: 1.84, h: 1.86, d: 3.95, wheelR: 0.32, axleZ: 1.24, winCount: 3 },
    danfo: { w: 1.98, h: 2.34, d: 4.88, wheelR: 0.37, axleZ: 1.56, winCount: 4 },
    coaster: { w: 2.12, h: 2.68, d: 6.32, wheelR: 0.41, axleZ: 2.08, winCount: 6 },
  };
  const cfg = specs[variant];
  const bodyBottom = cfg.wheelR * 0.72;
  const bodyH = cfg.h - bodyBottom - 0.14;
  const bodyCenterY = bodyBottom + bodyH * 0.5;
  const frontZ = cfg.d * 0.5;
  const backZ = -cfg.d * 0.5;

  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  // Soft ground contact shadow
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  contactShadow.scale.set(cfg.w * 1.22, cfg.d * 1.07, 1);
  contactShadow.position.y = 0.02;
  group.add(contactShadow);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.15 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.45 });
  const cabInteriorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const silhouetteMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.55,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });

  // Independent blinker materials for left & right sides so lane-change/hazard lights pulse cleanly
  const leftBlinkerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  const rightBlinkerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });

  const sideMat = materials.busSideMaterials[liveryIndex % materials.busSideMaterials.length];
  // BoxGeometry material faces: [+X right, -X left, +Y top, -Y bottom, +Z front, -Z back]
  const hullMats = [
    sideMat,
    sideMat,
    materials.busRoofMaterial,
    materials.busUnderbodyMaterial,
    materials.busEndMaterial,
    materials.busEndMaterial,
  ];

  // 1. Main Cab-Over Rectangular Commercial Shuttle Body
  const hull = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, bodyH, cfg.d), hullMats);
  hull.position.y = bodyCenterY;
  hull.castShadow = true;
  hull.receiveShadow = true;
  chassisGroup.add(hull);

  // Slightly inset yellow roof cap with rain-gutter drip trim
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.w - 0.1, 0.12, cfg.d - 0.16),
    materials.busRoofMaterial,
  );
  roofCap.position.set(0, bodyBottom + bodyH + 0.05, -0.02);
  roofCap.castShadow = true;
  chassisGroup.add(roofCap);

  // Optional iconic Lagos roof luggage rack (Danfo) or twin AC pods (Coaster)
  if (variant === 'coaster') {
    [-1.1, 1.1].forEach((az) => {
      const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.35), plateMat);
      acPod.position.set(0, bodyBottom + bodyH + 0.2, az);
      acPod.castShadow = true;
      chassisGroup.add(acPod);
    });
  } else if (hasRoofRack) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.76, 0.14, cfg.d * 0.52), darkMat);
    rack.position.set(0, bodyBottom + bodyH + 0.16, -0.2);
    chassisGroup.add(rack);
  }

  // 2. Real 3D Sliding Passenger Window Frames & Mullion Bars on Both Sides
  const winBandY = bodyBottom + bodyH * 0.68;
  const winBandH = bodyH * 0.34;
  const winSpan = cfg.d * 0.78;
  const stepZ = winSpan / cfg.winCount;
  const startZ = -winSpan * 0.5 + stepZ * 0.5;
  for (let i = 0; i < cfg.winCount; i++) {
    const wz = startZ + i * stepZ;
    [-cfg.w * 0.5 - 0.006, cfg.w * 0.5 + 0.006].forEach((wx) => {
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.018, winBandH, 0.04), sashMat);
      sash.position.set(wx, winBandY, wz);
      chassisGroup.add(sash);
    });
  }
  // Longitudinal window top/bottom aluminum drip rails on both sides
  [-cfg.w * 0.5 - 0.008, cfg.w * 0.5 + 0.008].forEach((rx) => {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, cfg.d * 0.88), darkMat);
    topRail.position.set(rx, winBandY + winBandH * 0.52, -0.05);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, cfg.d * 0.88), darkMat);
    botRail.position.set(rx, winBandY - winBandH * 0.52, -0.05);
    chassisGroup.add(topRail, botRail);
  });

  // Wheel well arch moldings & rubber mudflaps behind rear tires
  [-cfg.w * 0.5 - 0.015, cfg.w * 0.5 + 0.015].forEach((ax) => {
    [cfg.axleZ, -cfg.axleZ].forEach((az) => {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, cfg.wheelR * 2.15), darkMat);
      arch.position.set(ax, bodyBottom + 0.06, az);
      chassisGroup.add(arch);
    });
    const mudflap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.26), darkMat);
    mudflap.position.set(ax * 0.94, 0.2, -cfg.axleZ - cfg.wheelR * 1.05);
    chassisGroup.add(mudflap);
  });

  // 3. Panoramic Front Windshield + Recessed Cab Interior + Visible Nigerian Driver Silhouette (+Z faces player)
  const wsW = cfg.w * 0.86;
  const wsH = bodyH * 0.4;
  const wsY = bodyBottom + bodyH * 0.72;

  // Recessed interior cab cavity
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(wsW * 0.96, wsH * 0.94, 0.08), cabInteriorMat);
  cabBack.position.set(0, wsY, frontZ - 0.32);
  chassisGroup.add(cabBack);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(wsW * 0.94, 0.18, 0.26), darkMat);
  dash.position.set(0, wsY - wsH * 0.36, frontZ - 0.16);
  chassisGroup.add(dash);

  // Driver silhouette seated on left-hand drive side (+X from driver's POV facing +Z)
  const driverX = cfg.w * 0.22;
  const driverTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 4, 8), silhouetteMat);
  driverTorso.position.set(driverX, wsY - 0.1, frontZ - 0.2);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), silhouetteMat);
  driverHead.position.set(driverX, wsY + 0.12, frontZ - 0.19);
  const driverCap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.12, 0.05, 10), darkMat);
  driverCap.position.set(driverX, wsY + 0.19, frontZ - 0.17);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 14), darkMat);
  steeringWheel.position.set(driverX, wsY - 0.16, frontZ - 0.09);
  steeringWheel.rotation.x = 0.55;
  chassisGroup.add(driverTorso, driverHead, driverCap, steeringWheel);

  // Outer windshield frame & semi-transparent reflective glass
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(wsW + 0.08, wsH + 0.08, 0.06), darkMat);
  wsFrame.position.set(0, wsY, frontZ - 0.01);
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(wsW, wsH, 0.04), materials.windshieldGlassMaterial);
  wsGlass.position.set(0, wsY, frontZ + 0.018);
  chassisGroup.add(wsFrame, wsGlass);

  // Twin windshield wipers
  [-0.36, 0.32].forEach((wx) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.025), darkMat);
    wiper.position.set(wx, wsY - wsH * 0.32, frontZ + 0.042);
    wiper.rotation.z = 0.22;
    chassisGroup.add(wiper);
  });

  // Upper route destination board above windshield
  const routeBoard = new THREE.Mesh(new THREE.BoxGeometry(wsW * 0.65, 0.13, 0.04), darkMat);
  routeBoard.position.set(0, bodyBottom + bodyH - 0.08, frontZ + 0.015);
  chassisGroup.add(routeBoard);

  // Side-view wing mirrors
  [-1, 1].forEach((side) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.04), darkMat);
    bracket.position.set(side * (cfg.w * 0.5 + 0.07), wsY - 0.04, frontZ - 0.12);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), darkMat);
    mirror.position.set(side * (cfg.w * 0.5 + 0.15), wsY - 0.04, frontZ - 0.1);
    chassisGroup.add(bracket, mirror);
  });

  // 4. Flat-Nose Commercial Front Grille, Bumper, License Plate, Headlights & Blinkers
  const grille = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.56, 0.28, 0.06), darkMat);
  grille.position.set(0, bodyBottom + 0.34, frontZ + 0.015);
  chassisGroup.add(grille);

  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.04), plateMat);
  plateF.position.set(0, bodyBottom + 0.12, frontZ + 0.05);
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.08, 0.2, 0.16), darkMat);
  bumperF.position.set(0, bodyBottom + 0.05, frontZ + 0.04);
  const bumperB = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.08, 0.2, 0.16), darkMat);
  bumperB.position.set(0, bodyBottom + 0.05, backZ - 0.04);
  chassisGroup.add(plateF, bumperF, bumperB);

  const leftBlinkers: THREE.Mesh[] = [];
  const rightBlinkers: THREE.Mesh[] = [];
  const lightX = cfg.w * 0.37;
  const hlY = bodyBottom + 0.34;

  // Front headlights + corner amber blinkers
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.06), headlightMat);
  hlL.position.set(-lightX, hlY, frontZ + 0.015);
  const hlR = hlL.clone();
  hlR.position.x = lightX;
  chassisGroup.add(hlL, hlR);

  const blkFL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.07), leftBlinkerMat);
  blkFL.position.set(-cfg.w * 0.46, hlY, frontZ + 0.016);
  const blkFR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.07), rightBlinkerMat);
  blkFR.position.set(cfg.w * 0.46, hlY, frontZ + 0.016);
  chassisGroup.add(blkFL, blkFR);
  leftBlinkers.push(blkFL);
  rightBlinkers.push(blkFR);

  // Rear window + taillights + rear blinkers
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(wsW * 0.72, wsH * 0.68, 0.04), materials.glassMaterial);
  rearWin.position.set(0, wsY + 0.02, backZ - 0.01);
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.06), taillightMat);
  tlL.position.set(-lightX, hlY, backZ - 0.015);
  const tlR = tlL.clone();
  tlR.position.x = lightX;
  const blkBL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.07), leftBlinkerMat);
  blkBL.position.set(-cfg.w * 0.46, hlY, backZ - 0.016);
  const blkBR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.07), rightBlinkerMat);
  blkBR.position.set(cfg.w * 0.46, hlY, backZ - 0.016);
  chassisGroup.add(rearWin, tlL, tlR, blkBL, blkBR);
  leftBlinkers.push(blkBL);
  rightBlinkers.push(blkBR);

  // 5. Four Black Tires with Detailed Multi-Spoke Rims
  const wheelScale = cfg.wheelR / 0.37;
  const wheelX = cfg.w * 0.48;
  const wheels: THREE.Group[] = [
    createDetailedWheelGroup(materials, -wheelX, cfg.wheelR, cfg.axleZ, wheelScale),
    createDetailedWheelGroup(materials, wheelX, cfg.wheelR, cfg.axleZ, wheelScale),
    createDetailedWheelGroup(materials, -wheelX, cfg.wheelR, -cfg.axleZ, wheelScale),
    createDetailedWheelGroup(materials, wheelX, cfg.wheelR, -cfg.axleZ, wheelScale),
  ];
  wheels.forEach((w) => group.add(w));

  return {
    group,
    chassisGroup,
    wheels,
    leftBlinkers,
    rightBlinkers,
    width: cfg.w * 0.96,
    height: cfg.h,
    depth: cfg.d,
  };
}
