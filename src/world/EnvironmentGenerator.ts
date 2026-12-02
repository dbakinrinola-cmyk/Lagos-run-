import * as THREE from 'three';
import { DistrictSpec, GraphicsQuality } from '../game/GameState';
import { MaterialLibrary } from './MaterialLibrary';

interface SceneryCluster {
  group: THREE.Group;
  z: number;
  leftBuilding: THREE.Mesh;
  rightBuilding: THREE.Mesh;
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
  private trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  private frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
  private poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
  private wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  private lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private bridgeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
  private concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });

  // InstancedMesh for 64 repeated roadside kerb bollards (1 draw call!)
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
    const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.72, 8);
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.15 });
    this.bollardInstanced = new THREE.InstancedMesh(bollardGeo, bollardMat, this.bollardCount);
    const cYellow = new THREE.Color(0xfacc15);
    const cTeal = new THREE.Color(0x0d9488);
    for (let i = 0; i < this.bollardCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = 12 - row * 6;
      const x = side * 4.9;
      this.bollardX.push(x);
      this.bollardZ.push(z);
      this.dummyObj.position.set(x, 0.6, z);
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
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 4.6, 7), this.trunkMat);
    trunk.position.y = 2.3;
    g.add(trunk);

    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 5), this.frondMat);
      frond.position.y = 4.6;
      frond.rotation.z = 1.05;
      frond.rotation.y = (i / 6) * Math.PI * 2;
      g.add(frond);
    }
    return g;
  }

  private createUtilityPole(side: number): THREE.Group {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 6.2, 6), this.poleMat);
    post.position.y = 3.1;
    g.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), this.poleMat);
    arm.position.set(-side * 0.45, 5.9, 0);
    g.add(arm);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.25), this.lampGlowMat);
    lamp.position.set(-side * 1.0, 5.82, 0);
    g.add(lamp);

    // Overhead power wire spanning to next pole
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, this.spacing, 4), this.wireMat);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(0, 5.65, -this.spacing / 2);
    g.add(wire);

    return g;
  }

  private createPedestrian(shirtColor: number): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.26),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 }),
    );
    body.position.y = 0.95;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.7 }),
    );
    head.position.y = 1.5;
    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.6, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }),
    );
    legs.position.y = 0.3;
    g.add(legs, body, head);
    return g;
  }

  private createCluster(z: number, index: number): SceneryCluster {
    const group = new THREE.Group();
    group.position.z = z;

    const facadeTex = this.materials.buildingFacadeTextures[index % this.materials.buildingFacadeTextures.length];
    const leftBuilding = new THREE.Mesh(
      this.sharedBox,
      new THREE.MeshStandardMaterial({ color: 0xfef08a, map: facadeTex, roughness: 0.7 }),
    );
    leftBuilding.position.set(-12.2, 6, 0);
    leftBuilding.scale.set(7.5, 12, 16);
    leftBuilding.castShadow = false;
    leftBuilding.receiveShadow = true;

    const rightBuilding = new THREE.Mesh(
      this.sharedBox,
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, map: facadeTex, roughness: 0.7 }),
    );
    rightBuilding.position.set(12.2, 6, 0);
    rightBuilding.scale.set(7.5, 12, 16);
    rightBuilding.receiveShadow = true;
    group.add(leftBuilding, rightBuilding);

    // Colourful street vendor canopies / shop awnings
    const leftAwning = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.2, 6.5),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 }),
    );
    leftAwning.position.set(-7.9, 2.7, 0);
    leftAwning.rotation.z = -0.25;

    const rightAwning = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.2, 6.5),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 }),
    );
    rightAwning.position.set(7.9, 2.7, 0);
    rightAwning.rotation.z = 0.25;
    group.add(leftAwning, rightAwning);

    // Palm trees
    const palmLeft = this.createPalmTree();
    palmLeft.position.set(-7.1, 0.2, -7.5);
    const palmRight = this.createPalmTree();
    palmRight.position.set(7.1, 0.2, 7.5);
    group.add(palmLeft, palmRight);

    // Utility poles + wires
    const poleLeft = this.createUtilityPole(-1);
    poleLeft.position.set(-7.4, 0.2, 0);
    const poleRight = this.createUtilityPole(1);
    poleRight.position.set(7.4, 0.2, 0);
    group.add(poleLeft, poleRight);

    // Safe background pedestrians on sidewalks
    const pedestrianLeft = this.createPedestrian(index % 2 === 0 ? 0xf59e0b : 0x3b82f6);
    pedestrianLeft.position.set(-6.4, 0.24, 3);
    const pedestrianRight = this.createPedestrian(index % 2 === 0 ? 0xec4899 : 0x10b981);
    pedestrianRight.position.set(6.4, 0.24, -4);
    group.add(pedestrianLeft, pedestrianRight);

    // Lagos Overhead Pedestrian Bridge (Oshodi / Ikeja)
    const bridgeArch = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.1, 3.0), this.bridgeMat);
    deck.position.set(0, 6.2, 0);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 1.4), this.concreteMat);
    pillarL.position.set(-7.5, 3.1, 0);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 1.4), this.concreteMat);
    pillarR.position.set(7.5, 3.1, 0);
    bridgeArch.add(deck, pillarL, pillarR);
    bridgeArch.visible = false;
    group.add(bridgeArch);

    // Lekki-Ikoyi Link Bridge Cable Pylon
    const cableTowers = new THREE.Group();
    const pylon = new THREE.Mesh(new THREE.ConeGeometry(1.1, 18, 4), this.concreteMat);
    pylon.position.set(-9.5, 9, 0);
    const pylonR = new THREE.Mesh(new THREE.ConeGeometry(1.1, 18, 4), this.concreteMat);
    pylonR.position.set(9.5, 9, 0);
    cableTowers.add(pylon, pylonR);
    cableTowers.visible = false;
    group.add(cableTowers);

    // Surulere Stadium Floodlight Towers
    const stadiumTower = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 16, 6), this.poleMat);
    mast.position.set(14.5, 8, 0);
    const lightHead = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.8, 0.6), this.lampGlowMat);
    lightHead.position.set(14.5, 16, 0);
    stadiumTower.add(mast, lightHead);
    stadiumTower.visible = false;
    group.add(stadiumTower);

    // Street Advertisement Billboard
    const bTex = this.materials.billboardTextures[index % this.materials.billboardTextures.length];
    const billboard = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 0.25),
      new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.4 }),
    );
    billboard.position.set(index % 2 === 0 ? -9.0 : 9.0, 5.2, -6);
    billboard.rotation.y = index % 2 === 0 ? 0.35 : -0.35;
    group.add(billboard);

    // Traffic Light (3-lamp signal head on metallic mast)
    const trafficLight = new THREE.Group();
    const tPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 6), this.poleMat);
    tPost.position.y = 2.3;
    const tBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.25, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    tBox.position.set(0, 4.35, 0);
    const lRed = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    lRed.position.set(0, 4.72, 0.22);
    const lAmber = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    lAmber.position.set(0, 4.35, 0.22);
    const lGreen = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    lGreen.position.set(0, 3.98, 0.22);
    trafficLight.add(tPost, tBox, lRed, lAmber, lGreen);
    trafficLight.position.set(index % 2 === 0 ? -5.1 : 5.1, 0.24, 6);
    trafficLight.visible = index % 2 === 0;
    group.add(trafficLight);

    // Nigerian Road Sign (from texture atlas)
    const roadSign = new THREE.Group();
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), this.poleMat);
    sPost.position.y = 1.4;
    const signMat = this.materials.roadSignMaterials[index % this.materials.roadSignMaterials.length];
    const sPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), signMat);
    sPlate.position.set(0, 2.65, 0);
    roadSign.add(sPost, sPlate);
    roadSign.position.set(index % 2 === 0 ? 5.25 : -5.25, 0.24, -4);
    group.add(roadSign);

    return {
      group,
      z,
      leftBuilding,
      rightBuilding,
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
    cluster.leftAwning.visible = !spec.hasBridgeWater;
    cluster.rightAwning.visible = !spec.hasBridgeWater;

    if (!hideSideBuildings) {
      const h1 = spec.hasFuturisticTowers ? 22 + Math.random() * 14 : 9 + Math.random() * 11;
      const h2 = spec.hasFuturisticTowers ? 22 + Math.random() * 14 : 9 + Math.random() * 11;
      cluster.leftBuilding.scale.set(7.5, h1, 17);
      cluster.leftBuilding.position.y = h1 / 2;
      (cluster.leftBuilding.material as THREE.MeshStandardMaterial).color.setHex(c1);
      (cluster.leftBuilding.material as THREE.MeshStandardMaterial).metalness = spec.hasFuturisticTowers ? 0.55 : 0.08;

      cluster.rightBuilding.scale.set(7.5, h2, 17);
      cluster.rightBuilding.position.y = h2 / 2;
      (cluster.rightBuilding.material as THREE.MeshStandardMaterial).color.setHex(c2);
      (cluster.rightBuilding.material as THREE.MeshStandardMaterial).metalness = spec.hasFuturisticTowers ? 0.55 : 0.08;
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

      // Subtle pedestrian idle walk motion on sidewalk
      if (cluster.pedestrianLeft.visible) {
        cluster.pedestrianLeft.position.y = 0.24 + Math.abs(Math.sin(elapsed * 4 + i)) * 0.06;
        cluster.pedestrianRight.position.y = 0.24 + Math.abs(Math.cos(elapsed * 4 + i)) * 0.06;
      }
    }

    // Update InstancedMesh kerb bollards
    const totalBollardSpan = (this.bollardCount / 2) * 6;
    for (let i = 0; i < this.bollardCount; i++) {
      this.bollardZ[i] += deltaZ;
      if (this.bollardZ[i] > 16) {
        this.bollardZ[i] -= totalBollardSpan;
      }
      this.dummyObj.position.set(this.bollardX[i], 0.6, this.bollardZ[i]);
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
      this.dummyObj.position.set(this.bollardX[i], 0.6, this.bollardZ[i]);
      this.dummyObj.updateMatrix();
      this.bollardInstanced.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.bollardInstanced.instanceMatrix.needsUpdate = true;
  }
}
