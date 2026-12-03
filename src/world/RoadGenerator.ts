import * as THREE from 'three';
import { DistrictSpec } from '../game/GameState';
import { MaterialLibrary } from './MaterialLibrary';

export interface RoadChunk {
  group: THREE.Group;
  z: number;
  sidewalkLeft: THREE.Mesh;
  sidewalkRight: THREE.Mesh;
  groundOuter: THREE.Mesh;
  railwayGroup: THREE.Group;
  waterGroup: THREE.Group;
}

export class RoadGenerator {
  public static readonly CHUNK_LENGTH = 24;
  public static readonly CHUNK_COUNT = 8;
  private chunks: RoadChunk[] = [];
  private sidewalkMat: THREE.MeshStandardMaterial;
  private outerGroundMat: THREE.MeshStandardMaterial;
  private waterMat: THREE.MeshPhysicalMaterial;

  // Instanced glowing solar road studs ("cat's eyes") along lane dividers
  private roadStuds: THREE.InstancedMesh;
  private studZ: number[] = [];
  private studX: number[] = [];
  private readonly studCount = 96;
  private readonly dummy = new THREE.Object3D();

  constructor(parent: THREE.Group, materials: MaterialLibrary) {
    this.sidewalkMat = materials.sidewalkMaterial;
    this.outerGroundMat = materials.outerGroundMaterial;
    this.waterMat = materials.waterMaterial;

    const roadGeo = new THREE.PlaneGeometry(9.2, RoadGenerator.CHUNK_LENGTH);
    roadGeo.rotateX(-Math.PI / 2);

    const sidewalkGeo = new THREE.BoxGeometry(3.4, 0.26, RoadGenerator.CHUNK_LENGTH);
    const kerbGeo = new THREE.BoxGeometry(0.3, 0.3, RoadGenerator.CHUNK_LENGTH);
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const kerbShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const kerbShadowGeo = new THREE.PlaneGeometry(0.65, RoadGenerator.CHUNK_LENGTH);
    kerbShadowGeo.rotateX(-Math.PI / 2);

    const outerGeo = new THREE.PlaneGeometry(110, RoadGenerator.CHUNK_LENGTH);
    outerGeo.rotateX(-Math.PI / 2);

    const railWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const railSteelMat = materials.chromeMaterial;
    const sleeperGeo = new THREE.BoxGeometry(9.4, 0.06, 0.32);
    const railGeo = new THREE.BoxGeometry(9.6, 0.07, 0.12);

    const waterGeo = new THREE.PlaneGeometry(96, RoadGenerator.CHUNK_LENGTH);
    waterGeo.rotateX(-Math.PI / 2);
    const parapetGeo = new THREE.BoxGeometry(0.38, 1.0, RoadGenerator.CHUNK_LENGTH);
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });

    for (let i = 0; i < RoadGenerator.CHUNK_COUNT; i++) {
      const group = new THREE.Group();
      const z = 12 - i * RoadGenerator.CHUNK_LENGTH;
      group.position.z = z;

      const road = new THREE.Mesh(roadGeo, materials.roadMaterial);
      road.position.y = 0;
      road.receiveShadow = true;
      group.add(road);

      const sidewalkLeft = new THREE.Mesh(sidewalkGeo, this.sidewalkMat);
      sidewalkLeft.position.set(-6.3, 0.13, 0);
      sidewalkLeft.receiveShadow = true;
      group.add(sidewalkLeft);

      const sidewalkRight = new THREE.Mesh(sidewalkGeo, this.sidewalkMat);
      sidewalkRight.position.set(6.3, 0.13, 0);
      sidewalkRight.receiveShadow = true;
      group.add(sidewalkRight);

      const kerbL = new THREE.Mesh(kerbGeo, kerbMat);
      kerbL.position.set(-4.65, 0.15, 0);
      const kerbR = new THREE.Mesh(kerbGeo, kerbMat);
      kerbR.position.set(4.65, 0.15, 0);

      // Curb ambient occlusion contact strip on road edge
      const aoL = new THREE.Mesh(kerbShadowGeo, kerbShadowMat);
      aoL.position.set(-4.35, 0.015, 0);
      const aoR = new THREE.Mesh(kerbShadowGeo, kerbShadowMat);
      aoR.position.set(4.35, 0.015, 0);
      group.add(kerbL, kerbR, aoL, aoR);

      const groundOuter = new THREE.Mesh(outerGeo, this.outerGroundMat);
      groundOuter.position.y = -0.09;
      groundOuter.receiveShadow = true;
      group.add(groundOuter);

      // Railway crossing overlay (shown in Yaba / Agege)
      const railwayGroup = new THREE.Group();
      railwayGroup.visible = false;
      for (let s = -4; s <= 4; s += 1.1) {
        const sleeper = new THREE.Mesh(sleeperGeo, railWoodMat);
        sleeper.position.set(0, 0.03, s);
        railwayGroup.add(sleeper);
      }
      const rail1 = new THREE.Mesh(railGeo, railSteelMat);
      rail1.position.set(0, 0.06, -0.8);
      const rail2 = new THREE.Mesh(railGeo, railSteelMat);
      rail2.position.set(0, 0.06, 0.8);
      railwayGroup.add(rail1, rail2);
      group.add(railwayGroup);

      // Bridge lagoon water & futuristic glowing bridge rail strips (Lekki / Eko Atlantic)
      const waterGroup = new THREE.Group();
      waterGroup.visible = false;
      const waterLeft = new THREE.Mesh(waterGeo, this.waterMat);
      waterLeft.position.set(-55, -1.8, 0);
      const waterRight = new THREE.Mesh(waterGeo, this.waterMat);
      waterRight.position.set(55, -1.8, 0);
      const parapetL = new THREE.Mesh(parapetGeo, parapetMat);
      parapetL.position.set(-7.7, 0.62, 0);
      const parapetR = new THREE.Mesh(parapetGeo, parapetMat);
      parapetR.position.set(7.7, 0.62, 0);
      const railGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, RoadGenerator.CHUNK_LENGTH), materials.neonCyanMat);
      railGlowL.position.set(-7.5, 1.1, 0);
      const railGlowR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, RoadGenerator.CHUNK_LENGTH), materials.neonCyanMat);
      railGlowR.position.set(7.5, 1.1, 0);
      waterGroup.add(waterLeft, waterRight, parapetL, parapetR, railGlowL, railGlowR);
      group.add(waterGroup);

      parent.add(group);
      this.chunks.push({
        group,
        z,
        sidewalkLeft,
        sidewalkRight,
        groundOuter,
        railwayGroup,
        waterGroup,
      });
    }

    // Build InstancedMesh glowing solar cat's-eye studs along the two lane dividers
    const studGeo = new THREE.BoxGeometry(0.16, 0.05, 0.24);
    const studMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.roadStuds = new THREE.InstancedMesh(studGeo, studMat, this.studCount);
    const amber = new THREE.Color(0xfbbf24);
    const cyan = new THREE.Color(0x22d3ee);
    for (let i = 0; i < this.studCount; i++) {
      const divider = i % 2 === 0 ? -1.3 : 1.3;
      const row = Math.floor(i / 2);
      const z = 12 - row * 4;
      this.studX.push(divider);
      this.studZ.push(z);
      this.dummy.position.set(divider, 0.025, z);
      this.dummy.updateMatrix();
      this.roadStuds.setMatrixAt(i, this.dummy.matrix);
      this.roadStuds.setColorAt(i, row % 4 === 0 ? cyan : amber);
    }
    this.roadStuds.instanceMatrix.needsUpdate = true;
    if (this.roadStuds.instanceColor) {
      this.roadStuds.instanceColor.needsUpdate = true;
    }
    this.roadStuds.frustumCulled = false;
    parent.add(this.roadStuds);
  }

  public update(deltaZ: number, spec: DistrictSpec): { recycledChunk: RoadChunk | null } {
    this.sidewalkMat.color.lerp(new THREE.Color(spec.sidewalkColor), 0.08);
    const targetGround = spec.hasBridgeWater ? 0x0369a1 : 0x3f6212;
    this.outerGroundMat.color.lerp(new THREE.Color(targetGround), 0.08);

    // Animate lagoon water wave bump offset subtly
    if (this.waterMat.bumpMap) {
      this.waterMat.bumpMap.offset.y = (this.waterMat.bumpMap.offset.y + deltaZ * 0.015) % 1;
    }

    let recycledChunk: RoadChunk | null = null;
    const minZ = Math.min(...this.chunks.map((c) => c.z));

    for (const chunk of this.chunks) {
      chunk.z += deltaZ;
      if (chunk.z > RoadGenerator.CHUNK_LENGTH * 1.1) {
        chunk.z = minZ + deltaZ - RoadGenerator.CHUNK_LENGTH;
        chunk.railwayGroup.visible = Boolean(spec.hasRailway) && Math.random() < 0.45;
        chunk.waterGroup.visible = Boolean(spec.hasBridgeWater);
        chunk.groundOuter.visible = !spec.hasBridgeWater;
        recycledChunk = chunk;
      }
      chunk.group.position.z = chunk.z;
    }

    const totalStudSpan = (this.studCount / 2) * 4;
    for (let i = 0; i < this.studCount; i++) {
      this.studZ[i] += deltaZ;
      if (this.studZ[i] > 14) {
        this.studZ[i] -= totalStudSpan;
      }
      this.dummy.position.set(this.studX[i], 0.025, this.studZ[i]);
      this.dummy.updateMatrix();
      this.roadStuds.setMatrixAt(i, this.dummy.matrix);
    }
    this.roadStuds.instanceMatrix.needsUpdate = true;

    return { recycledChunk };
  }

  public reset(spec: DistrictSpec): void {
    this.sidewalkMat.color.setHex(spec.sidewalkColor);
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.z = 12 - i * RoadGenerator.CHUNK_LENGTH;
      c.group.position.z = c.z;
      c.railwayGroup.visible = Boolean(spec.hasRailway) && i % 2 === 1;
      c.waterGroup.visible = Boolean(spec.hasBridgeWater);
      c.groundOuter.visible = !spec.hasBridgeWater;
    }
    for (let i = 0; i < this.studCount; i++) {
      const row = Math.floor(i / 2);
      this.studZ[i] = 12 - row * 4;
      this.dummy.position.set(this.studX[i], 0.025, this.studZ[i]);
      this.dummy.updateMatrix();
      this.roadStuds.setMatrixAt(i, this.dummy.matrix);
    }
    this.roadStuds.instanceMatrix.needsUpdate = true;
  }
}
