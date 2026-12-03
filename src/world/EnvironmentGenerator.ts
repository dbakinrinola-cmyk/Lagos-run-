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
  leftAwning: THREE.Mesh;
  rightAwning: THREE.Mesh;
  bridgeArch: THREE.Group;
  cableTowers: THREE.Group;
  stadiumTower: THREE.Group;
  pedestrianLeft: THREE.Group;
  pedestrianRight: THREE.Group;
  billboard: THREE.Mesh;
  palmLeft: THREE.Group;
  palmRight: THREE.Group;
  poleLeft: THREE.Group;
  poleRight: THREE.Group;
  trafficLight: THREE.Group;
  roadSign: THREE.Group;
}

export class EnvironmentGenerator {
  private clusters: SceneryCluster[] = [];
  private readonly spacing = 24;
  private readonly count = 8;
  private quality: GraphicsQuality = 'high';

  private sharedBox = new THREE.BoxGeometry(1, 1, 1);
  private trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
  private frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 });
  private poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
  private wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  private lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  private bridgeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.25 });
  private concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  private gpTankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.15 });
  private darkShopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.25 });
  private groundPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });

  // InstancedMesh for 64 repeated roadside kerb bollards (1 draw call)
  private bollardInstanced!: THREE.InstancedMesh;
  private bollardZ: number[] = [];
  private bollardX: number[] = [];
  private readonly bollardCount = 64;
  private readonly dummyObj = new THREE.Object3D();

  constructor(parent: THREE.Group, private materials: MaterialLibrary) {
    for (let i = 0; i < this.count; i++) {
      const cluster = this.createCluster(12 - i * this.spacing, i);
      parent.add(cluster.group);
      this.clusters.push(cluster);
    }

    // Build InstancedMesh bollards lining both road kerbs
    const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.74, 10);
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
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    this.clusters.forEach((c, idx) => {
      const showDetail = q !== 'low' || idx % 2 === 0;
      c.pedestrianLeft.visible = showDetail;
      c.pedestrianRight.visible = showDetail;
      c.poleLeft.visible = q !== 'low';
      c.poleRight.visible = q !== 'low';
    });
  }

  private createPalmTree(): THREE.Group {
    const g = new THREE.Group();
    // 3-segment gently curving tropical palm trunk
    let curY = 0;
    let curX = 0;
    const tilts = [0.06, 0.1, 0.08];
    for (let s = 0; s < 3; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - s * 0.02, 0.18 - s * 0.02, 1.75, 8), this.trunkMat);
      seg.position.set(curX + tilts[s] * 0.5, curY + 0.85, 0);
      seg.rotation.z = -tilts[s];
      g.add(seg);
      curY += 1.65;
      curX += tilts[s] * 1.1;
    }

    // Crown cluster + 8 layered arched fronds
    const coconutMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
    for (let c = 0; c < 3; c++) {
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), coconutMat);
      const a = (c / 3) * Math.PI * 2;
      coco.position.set(curX + Math.cos(a) * 0.16, curY - 0.08, Math.sin(a) * 0.16);
      g.add(coco);
    }

    for (let i = 0; i < 8; i++) {
      const frondGroup = new THREE.Group();
      frondGroup.position.set(curX, curY, 0);
      frondGroup.rotation.y = (i / 8) * Math.PI * 2;

      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.35, 5), this.frondMat);
      frond.position.set(1.05, 0.12, 0);
      frond.rotation.z = -1.25;
      frond.scale.set(0.45, 1, 1.1);
      frondGroup.add(frond);
      g.add(frondGroup);
    }
    return g;
  }

  private createStreetlightPole(side: number): THREE.Group {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.4, 8), this.poleMat);
    post.position.y = 3.2;
    g.add(post);

    // Angled futuristic streetlamp arm reaching over the sidewalk kerb
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.11, 0.14), this.poleMat);
    arm.position.set(-side * 0.72, 6.18, 0);
    arm.rotation.z = side * 0.14;
    g.add(arm);

    // Twin LED lamp housing
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.12, 0.34),
      this.darkShopMat,
    );
    housing.position.set(-side * 1.48, 6.08, 0);
    g.add(housing);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.24), this.lampGlowMat);
    lamp.position.set(-side * 1.48, 6.02, 0);
    g.add(lamp);

    // Subtle warm sunset/streetlamp reflection pool on asphalt edge
    const lightPool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 14), this.groundPoolMat);
    lightPool.rotation.x = -Math.PI / 2;
    lightPool.position.set(-side * 1.55, 0.03, 0);
    g.add(lightPool);

    // Overhead power wire spanning to next pole
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, this.spacing, 4), this.wireMat);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(0, 5.65, -this.spacing / 2);
    g.add(wire);

    return g;
  }

  private createPedestrian(shirtColor: number): THREE.Group {
    const g = new THREE.Group();
    const legs = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.38, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 }),
    );
    legs.position.y = 0.36;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.42, 4, 10),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 }),
    );
    body.position.y = 0.96;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.68 }),
    );
    head.position.y = 1.48;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }),
    );
    hair.position.y = 1.5;
    g.add(legs, body, head, hair);
    return g;
  }

  private createCluster(z: number, index: number): SceneryCluster {
    const group = new THREE.Group();
    group.position.z = z;

    const facadeTex = this.materials.buildingFacadeTextures[index % this.materials.buildingFacadeTextures.length];
    const leftBuilding = new THREE.Mesh(
      this.sharedBox,
      new THREE.MeshStandardMaterial({ color: 0xfef08a, map: facadeTex, roughness: 0.62 }),
    );
    leftBuilding.position.set(-12.6, 6, 0);
    leftBuilding.scale.set(7.8, 12, 16.5);
    leftBuilding.receiveShadow = true;

    const rightBuilding = new THREE.Mesh(
      this.sharedBox,
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, map: facadeTex, roughness: 0.62 }),
    );
    rightBuilding.position.set(12.6, 6, 0);
    rightBuilding.scale.set(7.8, 12, 16.5);
    rightBuilding.receiveShadow = true;
    group.add(leftBuilding, rightBuilding);

    // Ground-floor dark shopfront arcade + glowing futuristic shop fascia strip
    const leftShopBase = new THREE.Mesh(new THREE.BoxGeometry(7.9, 2.7, 16.6), this.darkShopMat);
    leftShopBase.position.set(-12.55, 1.35, 0);
    const rightShopBase = new THREE.Mesh(new THREE.BoxGeometry(7.9, 2.7, 16.6), this.darkShopMat);
    rightShopBase.position.set(12.55, 1.35, 0);
    group.add(leftShopBase, rightShopBase);

    const leftShopGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.34, 14.2),
      index % 2 === 0 ? this.materials.neonCyanMat : this.materials.neonAmberMat,
    );
    leftShopGlow.position.set(-8.55, 2.95, 0);
    const rightShopGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.34, 14.2),
      index % 2 === 0 ? this.materials.neonAmberMat : this.materials.neonEmeraldMat,
    );
    rightShopGlow.position.set(8.55, 2.95, 0);
    group.add(leftShopGlow, rightShopGlow);

    // Rooftop Neon Architectural Crowns (futuristic Lagos skyline silhouette)
    const leftCrown = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 0.48, 16.6),
      index % 2 === 0 ? this.materials.neonCyanMat : this.materials.neonAmberMat,
    );
    leftCrown.position.set(-12.6, 12.2, 0);
    const rightCrown = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 0.48, 16.6),
      index % 2 === 0 ? this.materials.neonAmberMat : this.materials.neonCyanMat,
    );
    rightCrown.position.set(12.6, 12.2, 0);
    group.add(leftCrown, rightCrown);

    // Iconic Nigerian Rooftop Water Tanks (blue GP Tanks)
    const tankGeo = new THREE.CylinderGeometry(0.95, 0.95, 1.9, 12);
    const leftTank = new THREE.Mesh(tankGeo, this.gpTankMat);
    leftTank.position.set(-11.2, 13.4, 3.2);
    const rightTank = new THREE.Mesh(tankGeo, this.gpTankMat);
    rightTank.position.set(11.2, 13.4, -3.2);
    group.add(leftTank, rightTank);

    // Colourful street vendor canopies / shop awnings
    const leftAwning = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.18, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }),
    );
    leftAwning.position.set(-8.1, 2.75, 0);
    leftAwning.rotation.z = -0.24;

    const rightAwning = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.18, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 }),
    );
    rightAwning.position.set(8.1, 2.75, 0);
    rightAwning.rotation.z = 0.24;
    group.add(leftAwning, rightAwning);

    // Palm trees
    const palmLeft = this.createPalmTree();
    palmLeft.position.set(-7.15, 0.22, -7.5);
    const palmRight = this.createPalmTree();
    palmRight.position.set(7.15, 0.22, 7.5);
    palmRight.rotation.y = Math.PI * 0.7;
    group.add(palmLeft, palmRight);

    // Futuristic streetlamp poles + wires
    const poleLeft = this.createStreetlightPole(-1);
    poleLeft.position.set(-7.4, 0.22, 0);
    const poleRight = this.createStreetlightPole(1);
    poleRight.position.set(7.4, 0.22, 0);
    group.add(poleLeft, poleRight);

    // Safe background pedestrians on sidewalks
    const pedestrianLeft = this.createPedestrian(index % 2 === 0 ? 0xf59e0b : 0x3b82f6);
    pedestrianLeft.position.set(-6.45, 0.26, 3);
    const pedestrianRight = this.createPedestrian(index % 2 === 0 ? 0xec4899 : 0x10b981);
    pedestrianRight.position.set(6.45, 0.26, -4);
    group.add(pedestrianLeft, pedestrianRight);

    // Lagos Overhead Pedestrian / Skyrail Bridge (Oshodi / Ikeja)
    const bridgeArch = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.15, 3.2), this.bridgeMat);
    deck.position.set(0, 6.25, 0);
    const underGlow = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.12, 0.32), this.materials.neonCyanMat);
    underGlow.position.set(0, 5.65, 1.45);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 1.5), this.concreteMat);
    pillarL.position.set(-7.8, 3.1, 0);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 1.5), this.concreteMat);
    pillarR.position.set(7.8, 3.1, 0);
    bridgeArch.add(deck, underGlow, pillarL, pillarR);
    bridgeArch.visible = false;
    group.add(bridgeArch);

    // Lekki-Ikoyi Link Bridge Cable Pylons with neon accent spine
    const cableTowers = new THREE.Group();
    const pylon = new THREE.Mesh(new THREE.ConeGeometry(1.15, 19, 4), this.concreteMat);
    pylon.position.set(-9.6, 9.5, 0);
    const pylonR = new THREE.Mesh(new THREE.ConeGeometry(1.15, 19, 4), this.concreteMat);
    pylonR.position.set(9.6, 9.5, 0);
    const spireL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 17, 6), this.materials.neonCyanMat);
    spireL.position.set(-8.9, 9, 0);
    const spireR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 17, 6), this.materials.neonCyanMat);
    spireR.position.set(8.9, 9, 0);
    cableTowers.add(pylon, pylonR, spireL, spireR);
    cableTowers.visible = false;
    group.add(cableTowers);

    // Surulere Stadium Floodlight Towers
    const stadiumTower = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.58, 17, 8), this.poleMat);
    mast.position.set(14.8, 8.5, 0);
    const lightHead = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.9, 0.65), this.lampGlowMat);
    lightHead.position.set(14.8, 16.8, 0);
    stadiumTower.add(mast, lightHead);
    stadiumTower.visible = false;
    group.add(stadiumTower);

    // Futuristic Emissive Street Advertisement Billboard
    const bMat = this.materials.billboardMaterials[index % this.materials.billboardMaterials.length];
    const billboard = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.9, 0.28), bMat);
    billboard.position.set(index % 2 === 0 ? -9.1 : 9.1, 5.4, -6);
    billboard.rotation.y = index % 2 === 0 ? 0.35 : -0.35;
    group.add(billboard);

    // Traffic Light (3-lamp signal head on metallic mast)
    const trafficLight = new THREE.Group();
    const tPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 8), this.poleMat);
    tPost.position.y = 2.3;
    const tBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.25, 0.45),
      this.darkShopMat,
    );
    tBox.position.set(0, 4.35, 0);
    const lRed = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    lRed.position.set(0, 4.72, 0.22);
    const lAmber = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    lAmber.position.set(0, 4.35, 0.22);
    const lGreen = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    lGreen.position.set(0, 3.98, 0.22);
    trafficLight.add(tPost, tBox, lRed, lAmber, lGreen);
    trafficLight.position.set(index % 2 === 0 ? -5.1 : 5.1, 0.26, 6);
    trafficLight.visible = index % 2 === 0;
    group.add(trafficLight);

    // Nigerian Road Sign (from texture atlas)
    const roadSign = new THREE.Group();
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), this.poleMat);
    sPost.position.y = 1.4;
    const signMat = this.materials.roadSignMaterials[index % this.materials.roadSignMaterials.length];
    const sPlate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.08), signMat);
    sPlate.position.set(0, 2.65, 0);
    roadSign.add(sPost, sPlate);
    roadSign.position.set(index % 2 === 0 ? 5.25 : -5.25, 0.26, -4);
    group.add(roadSign);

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
      leftAwning,
      rightAwning,
      bridgeArch,
      cableTowers,
      stadiumTower,
      pedestrianLeft,
      pedestrianRight,
      billboard,
      palmLeft,
      palmRight,
      poleLeft,
      poleRight,
      trafficLight,
      roadSign,
    };
  }

  private styleClusterForDistrict(cluster: SceneryCluster, spec: DistrictSpec, idx: number): void {
    const pal = spec.buildingPalette;
    const c1 = pal[Math.floor(Math.random() * pal.length)];
    const c2 = pal[Math.floor(Math.random() * pal.length)];

    const hideSideBuildings = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers);
    cluster.leftBuilding.visible = !hideSideBuildings;
    cluster.rightBuilding.visible = !hideSideBuildings;
    cluster.leftCrown.visible = !hideSideBuildings;
    cluster.rightCrown.visible = !hideSideBuildings;
    cluster.leftShopGlow.visible = !hideSideBuildings;
    cluster.rightShopGlow.visible = !hideSideBuildings;
    cluster.leftTank.visible = !hideSideBuildings && !spec.hasFuturisticTowers && idx % 2 === 0;
    cluster.rightTank.visible = !hideSideBuildings && !spec.hasFuturisticTowers && idx % 2 === 1;
    cluster.leftAwning.visible = !spec.hasBridgeWater;
    cluster.rightAwning.visible = !spec.hasBridgeWater;

    if (!hideSideBuildings) {
      const h1 = spec.hasFuturisticTowers ? 24 + Math.random() * 16 : 10 + Math.random() * 11;
      const h2 = spec.hasFuturisticTowers ? 24 + Math.random() * 16 : 10 + Math.random() * 11;
      cluster.leftBuilding.scale.set(7.8, h1, 17);
      cluster.leftBuilding.position.y = h1 / 2;
      cluster.leftCrown.position.y = h1 + 0.24;
      cluster.leftTank.position.y = h1 + 0.95;
      (cluster.leftBuilding.material as THREE.MeshStandardMaterial).color.setHex(c1);
      (cluster.leftBuilding.material as THREE.MeshStandardMaterial).metalness = spec.hasFuturisticTowers ? 0.62 : 0.14;

      cluster.rightBuilding.scale.set(7.8, h2, 17);
      cluster.rightBuilding.position.y = h2 / 2;
      cluster.rightCrown.position.y = h2 + 0.24;
      cluster.rightTank.position.y = h2 + 0.95;
      (cluster.rightBuilding.material as THREE.MeshStandardMaterial).color.setHex(c2);
      (cluster.rightBuilding.material as THREE.MeshStandardMaterial).metalness = spec.hasFuturisticTowers ? 0.62 : 0.14;
    }

    (cluster.leftAwning.material as THREE.MeshStandardMaterial).color.setHex(spec.accentColor);
    (cluster.rightAwning.material as THREE.MeshStandardMaterial).color.setHex(c1);

    cluster.bridgeArch.visible = Boolean(spec.hasOverheadBridge) && idx % 3 === 0;
    cluster.cableTowers.visible = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers) && idx % 2 === 0;
    cluster.stadiumTower.visible = Boolean(spec.hasStadiumLights) && idx % 2 === 0;

    cluster.palmLeft.visible = !spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers);
    cluster.palmRight.visible = !spec.hasBridgeWater || Boolean(spec.hasFuturisticTowers);

    const showPed = (this.quality !== 'low' || idx % 2 === 0) && !spec.hasBridgeWater;
    cluster.pedestrianLeft.visible = showPed;
    cluster.pedestrianRight.visible = showPed;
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

      // Subtle sidewalk pedestrian motion + tropical palm sway
      if (cluster.pedestrianLeft.visible) {
        cluster.pedestrianLeft.position.y = 0.26 + Math.abs(Math.sin(elapsed * 4 + i)) * 0.06;
        cluster.pedestrianRight.position.y = 0.26 + Math.abs(Math.cos(elapsed * 4 + i)) * 0.06;
      }
      if (cluster.palmLeft.visible) {
        const sway = Math.sin(elapsed * 1.5 + i) * 0.03;
        cluster.palmLeft.rotation.z = sway;
        cluster.palmRight.rotation.z = -sway;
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
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;
  }

  public reset(spec: DistrictSpec): void {
    for (let i = 0; i < this.clusters.length; i++) {
      const c = this.clusters[i];
      c.z = 12 - i * this.spacing;
      c.group.position.z = c.z;
      this.styleClusterForDistrict(c, spec, i);
    }
    for (let i = 0; i < this.bollardCount; i++) {
      const row = Math.floor(i / 2);
      this.bollardZ[i] = 12 - row * 6;
      this.dummyObj.position.set(this.bollardX[i], 0.62, this.bollardZ[i]);
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;
  }
}
