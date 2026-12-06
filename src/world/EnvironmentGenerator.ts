import * as THREE from 'three';
import { DistrictSpec, GraphicsQuality } from '../game/GameState';
import { MaterialLibrary } from './MaterialLibrary';

interface SceneryCluster {
  group: THREE.Group;
  z: number;
  leftBuilding: THREE.Mesh;
  rightBuilding: THREE.Mesh;
  leftCrown: THREE.Mesh;
  rightCrown: THREE.Mesh;
  leftTank: THREE.Mesh;
  rightTank: THREE.Mesh;
  leftShopGlow: THREE.Mesh;
  rightShopGlow: THREE.Mesh;
  leftShopSign: THREE.Mesh;
  rightShopSign: THREE.Mesh;
  leftAwning: THREE.Mesh;
  rightAwning: THREE.Mesh;
  cableTowers: THREE.Group;
  stadiumTower: THREE.Group;
  billboard: THREE.Mesh;
  palmLeft: THREE.Group;
  palmRight: THREE.Group;
  poleLeft: THREE.Group;
  poleRight: THREE.Group;
  flagLeft: THREE.Group;
  flagRight: THREE.Group;
  flagClothLeft: THREE.Mesh;
  flagClothRight: THREE.Mesh;
  crossCable: THREE.Mesh;
  trafficLight: THREE.Group;
  roadSign: THREE.Group;
}

function createSaggingCableGeometry(spanZ: number, sag: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -sag * 0.72, -spanZ * 0.25),
    new THREE.Vector3(0, -sag, -spanZ * 0.5),
    new THREE.Vector3(0, -sag * 0.72, -spanZ * 0.75),
    new THREE.Vector3(0, 0, -spanZ),
  ]);
  return new THREE.TubeGeometry(curve, 10, 0.022, 5, false);
}

function createCrossStreetCableGeometry(widthX: number, sag: number): THREE.TubeGeometry {
  const half = widthX * 0.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-half, 0, 0),
    new THREE.Vector3(-half * 0.45, -sag * 0.75, 0),
    new THREE.Vector3(0, -sag, 0),
    new THREE.Vector3(half * 0.45, -sag * 0.75, 0),
    new THREE.Vector3(half, 0, 0),
  ]);
  return new THREE.TubeGeometry(curve, 10, 0.02, 4, false);
}

export class EnvironmentGenerator {
  private clusters: SceneryCluster[] = [];
  private readonly spacing = 24;
  private readonly count = 8;
  private quality: GraphicsQuality = 'high';
  private maxDrawDist = 138;

  // Shared geometries across all 8 clusters (minimizes GPU memory & draw overhead on Android)
  private readonly sharedBox = new THREE.BoxGeometry(1, 1, 1);
  private readonly palmSegGeos = [
    new THREE.CylinderGeometry(0.14, 0.18, 1.75, 7),
    new THREE.CylinderGeometry(0.12, 0.16, 1.75, 7),
    new THREE.CylinderGeometry(0.1, 0.14, 1.75, 7),
  ];
  private readonly coconutGeo = new THREE.SphereGeometry(0.13, 6, 6);
  private readonly frondGeo = new THREE.ConeGeometry(0.48, 2.35, 5);
  private readonly polePostGeo = new THREE.CylinderGeometry(0.1, 0.16, 6.7, 8);
  private readonly poleArmGeo = new THREE.BoxGeometry(1.75, 0.11, 0.14);
  private readonly crossArmGeo = new THREE.BoxGeometry(0.12, 0.12, 1.45);
  private readonly insulatorGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.16, 6);
  private readonly transformerGeo = new THREE.BoxGeometry(0.55, 0.78, 0.48);
  private readonly lampHousingGeo = new THREE.BoxGeometry(0.68, 0.12, 0.34);
  private readonly lampGlowGeo = new THREE.BoxGeometry(0.56, 0.08, 0.24);
  private readonly lightPoolGeo = new THREE.CircleGeometry(1.9, 12).rotateX(-Math.PI / 2);
  private readonly sagCableGeo = createSaggingCableGeometry(24, 0.62);
  private readonly crossStreetCableGeo = createCrossStreetCableGeometry(14.8, 0.52);

  private readonly shopBaseGeo = new THREE.BoxGeometry(7.9, 2.7, 16.6);
  private readonly shopGlowGeo = new THREE.BoxGeometry(0.18, 0.34, 14.2);
  private readonly shopSignGeo = new THREE.BoxGeometry(0.22, 1.05, 6.4);
  private readonly crownGeo = new THREE.BoxGeometry(7.9, 0.48, 16.6);
  private readonly tankGeo = new THREE.CylinderGeometry(0.95, 0.95, 1.9, 10);
  private readonly tankStandGeo = new THREE.BoxGeometry(1.6, 0.45, 1.6);
  private readonly awningGeo = new THREE.BoxGeometry(2.35, 0.18, 7.6);
  private readonly billboardGeo = new THREE.BoxGeometry(5.8, 2.9, 0.28);
  private readonly billboardMastGeo = new THREE.CylinderGeometry(0.18, 0.22, 5.4, 8);
  private readonly trafficPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 4.6, 8);
  private readonly trafficBoxGeo = new THREE.BoxGeometry(0.45, 1.25, 0.45);
  private readonly trafficLampGeo = new THREE.SphereGeometry(0.12, 7, 7);
  private readonly signPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.8, 7);
  private readonly signPlateGeo = new THREE.BoxGeometry(1.15, 1.15, 0.08);
  private readonly pylonGeo = new THREE.ConeGeometry(1.15, 19, 4);
  private readonly spireGeo = new THREE.CylinderGeometry(0.08, 0.08, 17, 6);
  private readonly stadiumMastGeo = new THREE.CylinderGeometry(0.35, 0.58, 17, 8);
  private readonly stadiumHeadGeo = new THREE.BoxGeometry(3.8, 1.9, 0.65);
  private readonly flagMastGeo = new THREE.CylinderGeometry(0.055, 0.075, 5.2, 6);
  private readonly flagClothGeo = new THREE.PlaneGeometry(1.45, 0.92, 4, 1);

  // Shared pooled materials across all clusters
  private readonly trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
  private readonly coconutMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  private readonly frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 });
  private readonly poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.45 });
  private readonly wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  private readonly insulatorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.2 });
  private readonly transformerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.62, metalness: 0.42 });
  private readonly lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  private readonly concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  private readonly gpTankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.15 });
  private readonly darkShopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.25 });
  private readonly shutterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
  private readonly redLampMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  private readonly amberLampMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  private readonly greenLampMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  private readonly groundPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  });

  // Pooled building & awning materials (4 shared variants instead of 16+ unique materials)
  private readonly buildingMats: THREE.MeshStandardMaterial[];
  private readonly awningMats: THREE.MeshStandardMaterial[];

  // InstancedMesh for 64 repeated roadside kerb bollards (1 draw call)
  private bollardInstanced!: THREE.InstancedMesh;
  private bollardZ: number[] = [];
  private bollardX: number[] = [];
  private readonly bollardCount = 64;

  // InstancedMesh for 48 roadside tropical vegetation shrubs (1 draw call)
  private shrubInstanced!: THREE.InstancedMesh;
  private shrubZ: number[] = [];
  private shrubX: number[] = [];
  private readonly shrubCount = 48;

  private readonly dummyObj = new THREE.Object3D();

  constructor(parent: THREE.Group, private materials: MaterialLibrary) {
    this.buildingMats = materials.buildingFacadeTextures.map(
      (tex) => new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.65, metalness: 0.12 }),
    );
    this.awningMats = [0xef4444, 0x10b981, 0xf59e0b, 0x0284c7].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }),
    );

    for (let i = 0; i < this.count; i++) {
      const cluster = this.createCluster(12 - i * this.spacing, i);
      parent.add(cluster.group);
      this.clusters.push(cluster);
    }

    // Build InstancedMesh bollards lining both road kerbs
    const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.74, 8);
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.22 });
    this.bollardInstanced = new THREE.InstancedMesh(bollardGeo, bollardMat, this.bollardCount);
    const cYellow = new THREE.Color(0xfacc15);
    const cTeal = new THREE.Color(0x14b8a6);
    for (let i = 0; i < this.bollardCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = 12 - row * 6;
      const x = side * 4.9;
      this.bollardX.push(x);
      this.bollardZ.push(z);
      this.dummyObj.position.set(x, 0.62, z);
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
      this.bollardInstanced.setColorAt(i, row % 2 === 0 ? cYellow : cTeal);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;
    if (this.bollardInstanced.instanceColor) {
      this.bollardInstanced.instanceColor.needsUpdate = true;
    }
    this.bollardInstanced.frustumCulled = false;
    parent.add(this.bollardInstanced);

    // Build InstancedMesh lush roadside shrubs along sidewalks
    const shrubGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    this.shrubInstanced = new THREE.InstancedMesh(shrubGeo, shrubMat, this.shrubCount);
    const leafLight = new THREE.Color(0x22c55e);
    const leafDeep = new THREE.Color(0x15803d);
    for (let i = 0; i < this.shrubCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = 10 - row * 8;
      const x = side * (7.5 + (row % 2) * 0.35);
      this.shrubX.push(x);
      this.shrubZ.push(z);
      this.dummyObj.position.set(x, 0.45, z);
      this.dummyObj.scale.set(1.15, 0.85 + (row % 3) * 0.14, 1.15);
      this.dummyObj.updateMatrix();
      this.shrubInstanced.setMatrixAt(i, this.dummyObj.matrix);
      this.shrubInstanced.setColorAt(i, row % 2 === 0 ? leafDeep : leafLight);
    }
    this.shrubInstanced.instanceMatrix.needsUpdate = true;
    if (this.shrubInstanced.instanceColor) {
      this.shrubInstanced.instanceColor.needsUpdate = true;
    }
    this.shrubInstanced.frustumCulled = false;
    parent.add(this.shrubInstanced);
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    this.maxDrawDist = q === 'low' ? 92 : q === 'medium' ? 116 : 142;
    this.clusters.forEach((c) => {
      c.poleLeft.visible = q !== 'low';
      c.poleRight.visible = q !== 'low';
      c.crossCable.visible = q === 'high';
    });
  }

  private createPalmTree(): THREE.Group {
    const g = new THREE.Group();
    let curY = 0;
    let curX = 0;
    const tilts = [0.06, 0.1, 0.08];
    for (let s = 0; s < 3; s++) {
      const seg = new THREE.Mesh(this.palmSegGeos[s], this.trunkMat);
      seg.position.set(curX + tilts[s] * 0.5, curY + 0.85, 0);
      seg.rotation.z = -tilts[s];
      g.add(seg);
      curY += 1.65;
      curX += tilts[s] * 1.1;
    }

    for (let c = 0; c < 3; c++) {
      const coco = new THREE.Mesh(this.coconutGeo, this.coconutMat);
      const a = (c / 3) * Math.PI * 2;
      coco.position.set(curX + Math.cos(a) * 0.16, curY - 0.08, Math.sin(a) * 0.16);
      g.add(coco);
    }

    for (let i = 0; i < 8; i++) {
      const frondGroup = new THREE.Group();
      frondGroup.position.set(curX, curY, 0);
      frondGroup.rotation.y = (i / 8) * Math.PI * 2;

      const frond = new THREE.Mesh(this.frondGeo, this.frondMat);
      frond.position.set(1.05, 0.12, 0);
      frond.rotation.z = -1.25;
      frond.scale.set(0.45, 1, 1.1);
      frondGroup.add(frond);
      g.add(frondGroup);
    }
    return g;
  }

  private createStreetlightPole(side: number, hasTransformer: boolean): THREE.Group {
    const g = new THREE.Group();
    const post = new THREE.Mesh(this.polePostGeo, this.poleMat);
    post.position.y = 3.35;
    g.add(post);

    // Streetlamp arm reaching over the sidewalk kerb
    const arm = new THREE.Mesh(this.poleArmGeo, this.poleMat);
    arm.position.set(-side * 0.72, 6.28, 0);
    arm.rotation.z = side * 0.14;
    g.add(arm);

    // Utility cross-arm with twin ceramic insulators carrying Lagos overhead cables
    const crossArm = new THREE.Mesh(this.crossArmGeo, this.poleMat);
    crossArm.position.set(0, 5.75, 0);
    g.add(crossArm);

    [-0.55, 0.55].forEach((iz) => {
      const ins = new THREE.Mesh(this.insulatorGeo, this.insulatorMat);
      ins.position.set(0, 5.86, iz);
      g.add(ins);
    });

    if (hasTransformer) {
      const xfmr = new THREE.Mesh(this.transformerGeo, this.transformerMat);
      xfmr.position.set(side * 0.34, 4.45, 0);
      g.add(xfmr);
    }

    const housing = new THREE.Mesh(this.lampHousingGeo, this.darkShopMat);
    housing.position.set(-side * 1.48, 6.18, 0);
    g.add(housing);

    const lamp = new THREE.Mesh(this.lampGlowGeo, this.lampGlowMat);
    lamp.position.set(-side * 1.48, 6.12, 0);
    g.add(lamp);

    const lightPool = new THREE.Mesh(this.lightPoolGeo, this.groundPoolMat);
    lightPool.position.set(-side * 1.55, 0.03, 0);
    g.add(lightPool);

    // Twin sagging catenary overhead power cables spanning to next pole
    [-0.45, 0.45].forEach((cz) => {
      const wire = new THREE.Mesh(this.sagCableGeo, this.wireMat);
      wire.position.set(0, 5.88, cz);
      g.add(wire);
    });

    return g;
  }

  private createNigerianFlagMast(side: number): { group: THREE.Group; cloth: THREE.Mesh } {
    const group = new THREE.Group();
    const mast = new THREE.Mesh(this.flagMastGeo, this.poleMat);
    mast.position.y = 2.6;
    const finial = new THREE.Mesh(this.coconutGeo, this.materials.coinMaterial);
    finial.position.y = 5.26;

    const cloth = new THREE.Mesh(this.flagClothGeo, this.materials.nigerianFlagMaterial);
    cloth.position.set(-side * 0.75, 4.66, 0);
    cloth.rotation.y = side > 0 ? 0.12 : -0.12;

    group.add(mast, finial, cloth);
    return { group, cloth };
  }

  private createCluster(z: number, index: number): SceneryCluster {
    const group = new THREE.Group();
    group.position.z = z;

    const leftMat = this.buildingMats[index % this.buildingMats.length];
    const rightMat = this.buildingMats[(index + 2) % this.buildingMats.length];

    const leftBuilding = new THREE.Mesh(this.sharedBox, leftMat);
    leftBuilding.position.set(-12.6, 6, 0);
    leftBuilding.scale.set(7.8, 12, 16.5);
    leftBuilding.receiveShadow = true;

    const rightBuilding = new THREE.Mesh(this.sharedBox, rightMat);
    rightBuilding.position.set(12.6, 6, 0);
    rightBuilding.scale.set(7.8, 12, 16.5);
    rightBuilding.receiveShadow = true;
    group.add(leftBuilding, rightBuilding);

    // Ground-floor dark shopfront arcade + corrugated shutter fascia + authentic Nigerian Shop Signboards
    const leftShopBase = new THREE.Mesh(this.shopBaseGeo, this.darkShopMat);
    leftShopBase.position.set(-12.55, 1.35, 0);
    const rightShopBase = new THREE.Mesh(this.shopBaseGeo, this.darkShopMat);
    rightShopBase.position.set(12.55, 1.35, 0);
    group.add(leftShopBase, rightShopBase);

    const leftShopGlow = new THREE.Mesh(
      this.shopGlowGeo,
      index % 2 === 0 ? this.materials.neonCyanMat : this.materials.neonAmberMat,
    );
    leftShopGlow.position.set(-8.55, 2.88, 0);
    const rightShopGlow = new THREE.Mesh(
      this.shopGlowGeo,
      index % 2 === 0 ? this.materials.neonAmberMat : this.materials.neonEmeraldMat,
    );
    rightShopGlow.position.set(8.55, 2.88, 0);
    group.add(leftShopGlow, rightShopGlow);

    const shopMats = this.materials.shopSignMaterials;
    const leftShopSign = new THREE.Mesh(this.shopSignGeo, shopMats[index % shopMats.length]);
    leftShopSign.position.set(-8.46, 3.55, -2.5);
    const rightShopSign = new THREE.Mesh(this.shopSignGeo, shopMats[(index + 1) % shopMats.length]);
    rightShopSign.position.set(8.46, 3.55, 2.5);
    group.add(leftShopSign, rightShopSign);

    // Rooftop Crowns
    const leftCrown = new THREE.Mesh(
      this.crownGeo,
      index % 2 === 0 ? this.materials.neonCyanMat : this.materials.neonAmberMat,
    );
    leftCrown.position.set(-12.6, 12.2, 0);
    const rightCrown = new THREE.Mesh(
      this.crownGeo,
      index % 2 === 0 ? this.materials.neonAmberMat : this.materials.neonCyanMat,
    );
    rightCrown.position.set(12.6, 12.2, 0);
    group.add(leftCrown, rightCrown);

    // Iconic Nigerian Rooftop Blue GP Water Tanks
    const leftTank = new THREE.Mesh(this.tankGeo, this.gpTankMat);
    leftTank.position.set(-11.2, 13.4, 3.2);
    const tankBaseL = new THREE.Mesh(this.tankStandGeo, this.shutterMat);
    tankBaseL.position.y = -1.1;
    leftTank.add(tankBaseL);

    const rightTank = new THREE.Mesh(this.tankGeo, this.gpTankMat);
    rightTank.position.set(11.2, 13.4, -3.2);
    const tankBaseR = new THREE.Mesh(this.tankStandGeo, this.shutterMat);
    tankBaseR.position.y = -1.1;
    rightTank.add(tankBaseR);
    group.add(leftTank, rightTank);

    // Colourful street vendor canopies / shop awnings
    const leftAwning = new THREE.Mesh(this.awningGeo, this.awningMats[index % this.awningMats.length]);
    leftAwning.position.set(-8.1, 2.65, 0);
    leftAwning.rotation.z = -0.24;

    const rightAwning = new THREE.Mesh(this.awningGeo, this.awningMats[(index + 1) % this.awningMats.length]);
    rightAwning.position.set(8.1, 2.65, 0);
    rightAwning.rotation.z = 0.24;
    group.add(leftAwning, rightAwning);

    // Palm trees
    const palmLeft = this.createPalmTree();
    palmLeft.position.set(-7.15, 0.22, -7.5);
    const palmRight = this.createPalmTree();
    palmRight.position.set(7.15, 0.22, 7.5);
    palmRight.rotation.y = Math.PI * 0.7;
    group.add(palmLeft, palmRight);

    // Nigerian utility poles + sagging overhead power wires
    const poleLeft = this.createStreetlightPole(-1, index % 3 === 0);
    poleLeft.position.set(-7.4, 0.22, 0);
    const poleRight = this.createStreetlightPole(1, index % 3 === 1);
    poleRight.position.set(7.4, 0.22, 0);
    group.add(poleLeft, poleRight);

    const crossCable = new THREE.Mesh(this.crossStreetCableGeo, this.wireMat);
    crossCable.position.set(0, 6.08, 0);
    crossCable.visible = index % 2 === 0;
    group.add(crossCable);

    // Lekki-Ikoyi Link Bridge Cable Pylons
    const cableTowers = new THREE.Group();
    const pylon = new THREE.Mesh(this.pylonGeo, this.concreteMat);
    pylon.position.set(-9.6, 9.5, 0);
    const pylonR = new THREE.Mesh(this.pylonGeo, this.concreteMat);
    pylonR.position.set(9.6, 9.5, 0);
    const spireL = new THREE.Mesh(this.spireGeo, this.materials.neonCyanMat);
    spireL.position.set(-8.9, 9, 0);
    const spireR = new THREE.Mesh(this.spireGeo, this.materials.neonCyanMat);
    spireR.position.set(8.9, 9, 0);
    cableTowers.add(pylon, pylonR, spireL, spireR);
    cableTowers.visible = false;
    group.add(cableTowers);

    // Surulere Stadium Floodlight Towers
    const stadiumTower = new THREE.Group();
    const mast = new THREE.Mesh(this.stadiumMastGeo, this.poleMat);
    mast.position.set(14.8, 8.5, 0);
    const lightHead = new THREE.Mesh(this.stadiumHeadGeo, this.lampGlowMat);
    lightHead.position.set(14.8, 16.8, 0);
    stadiumTower.add(mast, lightHead);
    stadiumTower.visible = false;
    group.add(stadiumTower);

    // Street Advertisement Billboard on Steel Mast
    const bMat = this.materials.billboardMaterials[index % this.materials.billboardMaterials.length];
    const billboard = new THREE.Mesh(this.billboardGeo, bMat);
    const bSide = index % 2 === 0 ? -9.1 : 9.1;
    billboard.position.set(bSide, 5.4, -6);
    billboard.rotation.y = index % 2 === 0 ? 0.35 : -0.35;
    const bMast = new THREE.Mesh(this.billboardMastGeo, this.poleMat);
    bMast.position.set(0, -2.7, -0.2);
    billboard.add(bMast);
    group.add(billboard);

    // Traffic Light (shared lamp materials)
    const trafficLight = new THREE.Group();
    const tPost = new THREE.Mesh(this.trafficPostGeo, this.poleMat);
    tPost.position.y = 2.3;
    const tBox = new THREE.Mesh(this.trafficBoxGeo, this.darkShopMat);
    tBox.position.set(0, 4.35, 0);
    const lRed = new THREE.Mesh(this.trafficLampGeo, this.redLampMat);
    lRed.position.set(0, 4.72, 0.22);
    const lAmber = new THREE.Mesh(this.trafficLampGeo, this.amberLampMat);
    lAmber.position.set(0, 4.35, 0.22);
    const lGreen = new THREE.Mesh(this.trafficLampGeo, this.greenLampMat);
    lGreen.position.set(0, 3.98, 0.22);
    trafficLight.add(tPost, tBox, lRed, lAmber, lGreen);
    trafficLight.position.set(index % 2 === 0 ? -5.1 : 5.1, 0.26, 6);
    trafficLight.visible = index % 2 === 0;
    group.add(trafficLight);

    // Nigerian Road Sign
    const roadSign = new THREE.Group();
    const sPost = new THREE.Mesh(this.signPostGeo, this.poleMat);
    sPost.position.y = 1.4;
    const signMat = this.materials.roadSignMaterials[index % this.materials.roadSignMaterials.length];
    const sPlate = new THREE.Mesh(this.signPlateGeo, signMat);
    sPlate.position.set(0, 2.65, 0);
    roadSign.add(sPost, sPlate);
    roadSign.position.set(index % 2 === 0 ? 5.25 : -5.25, 0.26, -4);
    group.add(roadSign);

    // Nigerian National Green-White-Green Civic Flags
    const fL = this.createNigerianFlagMast(-1);
    fL.group.position.set(-5.7, 0.24, -10);
    const fR = this.createNigerianFlagMast(1);
    fR.group.position.set(5.7, 0.24, 10);
    group.add(fL.group, fR.group);

    return {
      group,
      z,
      leftBuilding,
      rightBuilding,
      leftCrown,
      rightCrown,
      leftTank,
      rightTank,
      leftShopGlow,
      rightShopGlow,
      leftShopSign,
      rightShopSign,
      leftAwning,
      rightAwning,
      cableTowers,
      stadiumTower,
      billboard,
      palmLeft,
      palmRight,
      poleLeft,
      poleRight,
      flagLeft: fL.group,
      flagRight: fR.group,
      flagClothLeft: fL.cloth,
      flagClothRight: fR.cloth,
      crossCable,
      trafficLight,
      roadSign,
    };
  }

  private styleClusterForDistrict(cluster: SceneryCluster, spec: DistrictSpec, idx: number): void {
    const hideSideBuildings = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers);
    const isMarket = Boolean(spec.hasMarketStalls || spec.hasTechStalls);
    cluster.leftBuilding.visible = !hideSideBuildings;
    cluster.rightBuilding.visible = !hideSideBuildings;
    cluster.leftCrown.visible = !hideSideBuildings;
    cluster.rightCrown.visible = !hideSideBuildings;
    cluster.leftShopGlow.visible = !hideSideBuildings;
    cluster.rightShopGlow.visible = !hideSideBuildings;
    cluster.leftShopSign.visible = !hideSideBuildings && (!spec.hasFuturisticTowers || isMarket);
    cluster.rightShopSign.visible = !hideSideBuildings && (!spec.hasFuturisticTowers || isMarket);
    cluster.leftTank.visible = !hideSideBuildings && !spec.hasFuturisticTowers && idx % 2 === 0;
    cluster.rightTank.visible = !hideSideBuildings && !spec.hasFuturisticTowers && idx % 2 === 1;
    cluster.leftAwning.visible = !hideSideBuildings && (!spec.hasBridgeWater || isMarket);
    cluster.rightAwning.visible = !hideSideBuildings && (!spec.hasBridgeWater || isMarket);
    cluster.crossCable.visible = !spec.hasBridgeWater && this.quality === 'high' && idx % 2 === 0;

    if (!hideSideBuildings) {
      const h1 = spec.hasFuturisticTowers ? 24 + ((idx * 5) % 14) : 10 + ((idx * 3 + 2) % 10);
      const h2 = spec.hasFuturisticTowers ? 24 + ((idx * 7) % 14) : 10 + ((idx * 5 + 3) % 10);
      cluster.leftBuilding.scale.set(7.8, h1, 17);
      cluster.leftBuilding.position.y = h1 / 2;
      cluster.leftCrown.position.y = h1 + 0.24;
      cluster.leftTank.position.y = h1 + 0.95;

      cluster.rightBuilding.scale.set(7.8, h2, 17);
      cluster.rightBuilding.position.y = h2 / 2;
      cluster.rightCrown.position.y = h2 + 0.24;
      cluster.rightTank.position.y = h2 + 0.95;
    }

    cluster.cableTowers.visible = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers) && idx % 2 === 0;
    cluster.stadiumTower.visible = Boolean(spec.hasStadiumLights) && idx % 2 === 0;

    cluster.palmLeft.visible = !spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers);
    cluster.palmRight.visible = !spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers);

    const showFlags = Boolean(spec.hasCivicFlags || spec.hasBridgeWater) && idx % 2 === 0 && this.quality !== 'low';
    cluster.flagLeft.visible = showFlags;
    cluster.flagRight.visible = showFlags;
  }

  public update(deltaZ: number, spec: DistrictSpec, elapsed: number): void {
    const minZ = Math.min(...this.clusters.map((c) => c.z));

    for (let i = 0; i < this.clusters.length; i++) {
      const cluster = this.clusters[i];
      cluster.z += deltaZ;
      if (cluster.z > this.spacing * 1.1) {
        cluster.z = minZ + deltaZ - this.spacing;
        this.styleClusterForDistrict(cluster, spec, i);
      }
      cluster.group.position.z = cluster.z;

      // Distance-based cluster culling for low/medium Android devices
      const visible = Math.abs(cluster.z) <= this.maxDrawDist;
      cluster.group.visible = visible;
      if (!visible) continue;

      if (cluster.palmLeft.visible) {
        const sway = Math.sin(elapsed * 1.5 + i) * 0.03;
        cluster.palmLeft.rotation.z = sway;
        cluster.palmRight.rotation.z = -sway;
      }

      if (cluster.flagLeft.visible) {
        const flutter = Math.sin(elapsed * 4.5 + i * 1.3) * 0.12;
        cluster.flagClothLeft.rotation.y = -0.14 + flutter;
        cluster.flagClothRight.rotation.y = 0.14 - flutter;
      }
    }

    // Update InstancedMesh kerb bollards
    const totalBollardSpan = (this.bollardCount / 2) * 6;
    for (let i = 0; i < this.bollardCount; i++) {
      this.bollardZ[i] += deltaZ;
      if (this.bollardZ[i] > 16) {
        this.bollardZ[i] -= totalBollardSpan;
      }
      this.dummyObj.position.set(this.bollardX[i], 0.62, this.bollardZ[i]);
      this.dummyObj.scale.set(1, 1, 1);
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;

    // Update InstancedMesh roadside vegetation shrubs
    this.shrubInstanced.visible = (!spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers)) && this.quality !== 'low';
    if (this.shrubInstanced.visible) {
      const totalShrubSpan = (this.shrubCount / 2) * 8;
      for (let i = 0; i < this.shrubCount; i++) {
        this.shrubZ[i] += deltaZ;
        if (this.shrubZ[i] > 16) {
          this.shrubZ[i] -= totalShrubSpan;
        }
        const row = Math.floor(i / 2);
        this.dummyObj.position.set(this.shrubX[i], 0.45, this.shrubZ[i]);
        this.dummyObj.scale.set(1.15, 0.85 + (row % 3) * 0.14, 1.15);
        this.dummyObj.updateMatrix();
        this.shrubInstanced.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.shrubInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  public reset(spec: DistrictSpec): void {
    for (let i = 0; i < this.clusters.length; i++) {
      const c = this.clusters[i];
      c.z = 12 - i * this.spacing;
      c.group.position.z = c.z;
      c.group.visible = Math.abs(c.z) <= this.maxDrawDist;
      this.styleClusterForDistrict(c, spec, i);
    }
    for (let i = 0; i < this.bollardCount; i++) {
      const row = Math.floor(i / 2);
      this.bollardZ[i] = 12 - row * 6;
      this.dummyObj.position.set(this.bollardX[i], 0.62, this.bollardZ[i]);
      this.dummyObj.scale.set(1, 1, 1);
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.shrubCount; i++) {
      const row = Math.floor(i / 2);
      this.shrubZ[i] = 10 - row * 8;
      this.dummyObj.position.set(this.shrubX[i], 0.45, this.shrubZ[i]);
      this.dummyObj.scale.set(1.15, 0.85 + (row % 3) * 0.14, 1.15);
      this.dummyObj.updateMatrix();
      this.shrubInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.shrubInstanced.instanceMatrix.needsUpdate = true;
    this.shrubInstanced.visible = (!spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers)) && this.quality !== 'low';
  }
}
