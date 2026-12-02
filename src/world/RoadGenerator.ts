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
  private waterMat: THREE.MeshStandardMaterial;

  constructor(parent: THREE.Group, materials: MaterialLibrary) {
    this.sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
    this.outerGroundMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95 });
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.18,
      metalness: 0.35,
    });

    const roadGeo = new THREE.PlaneGeometry(9.2, RoadGenerator.CHUNK_LENGTH);
    roadGeo.rotateX(-Math.PI / 2);

    const sidewalkGeo = new THREE.BoxGeometry(3.2, 0.24, RoadGenerator.CHUNK_LENGTH);
    const kerbGeo = new THREE.BoxGeometry(0.28, 0.28, RoadGenerator.CHUNK_LENGTH);
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });

    const outerGeo = new THREE.PlaneGeometry(96, RoadGenerator.CHUNK_LENGTH);
    outerGeo.rotateX(-Math.PI / 2);

    const railWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const railSteelMat = materials.chromeMaterial;
    const sleeperGeo = new THREE.BoxGeometry(9.4, 0.06, 0.32);
    const railGeo = new THREE.BoxGeometry(9.6, 0.07, 0.12);

    const waterGeo = new THREE.PlaneGeometry(90, RoadGenerator.CHUNK_LENGTH);
    waterGeo.rotateX(-Math.PI / 2);
    const parapetGeo = new THREE.BoxGeometry(0.35, 0.95, RoadGenerator.CHUNK_LENGTH);
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });

    for (let i = 0; i < RoadGenerator.CHUNK_COUNT; i++) {
      const group = new THREE.Group();
      const z = 12 - i * RoadGenerator.CHUNK_LENGTH;
      group.position.z = z;

      const road = new THREE.Mesh(roadGeo, materials.roadMaterial);
      road.position.y = 0;
      road.receiveShadow = true;
      group.add(road);

      const sidewalkLeft = new THREE.Mesh(sidewalkGeo, this.sidewalkMat);
      sidewalkLeft.position.set(-6.2, 0.12, 0);
      sidewalkLeft.receiveShadow = true;
      group.add(sidewalkLeft);

      const sidewalkRight = new THREE.Mesh(sidewalkGeo, this.sidewalkMat);
      sidewalkRight.position.set(6.2, 0.12, 0);
      sidewalkRight.receiveShadow = true;
      group.add(sidewalkRight);

      const kerbL = new THREE.Mesh(kerbGeo, kerbMat);
      kerbL.position.set(-4.65, 0.14, 0);
      const kerbR = new THREE.Mesh(kerbGeo, kerbMat);
      kerbR.position.set(4.65, 0.14, 0);
      group.add(kerbL, kerbR);

      const groundOuter = new THREE.Mesh(outerGeo, this.outerGroundMat);
      groundOuter.position.y = -0.08;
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

      // Bridge water & parapets (shown in Lekki / Eko Atlantic)
      const waterGroup = new THREE.Group();
      waterGroup.visible = false;
      const waterLeft = new THREE.Mesh(waterGeo, this.waterMat);
      waterLeft.position.set(-53, -1.8, 0);
      const waterRight = new THREE.Mesh(waterGeo, this.waterMat);
      waterRight.position.set(53, -1.8, 0);
      const parapetL = new THREE.Mesh(parapetGeo, parapetMat);
      parapetL.position.set(-7.6, 0.6, 0);
      const parapetR = new THREE.Mesh(parapetGeo, parapetMat);
      parapetR.position.set(7.6, 0.6, 0);
      waterGroup.add(waterLeft, waterRight, parapetL, parapetR);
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
  }

  public update(deltaZ: number, spec: DistrictSpec): { recycledChunk: RoadChunk | null } {
    this.sidewalkMat.color.lerp(new THREE.Color(spec.sidewalkColor), 0.08);
    const targetGround = spec.hasBridgeWater ? 0x0369a1 : 0x4d7c0f;
    this.outerGroundMat.color.lerp(new THREE.Color(targetGround), 0.08);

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
  }
}
