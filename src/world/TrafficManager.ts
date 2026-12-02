import * as THREE from 'three';
import { LANE_POSITIONS, Lane } from '../game/GameState';
import { AABB } from '../game/Physics';
import { MaterialLibrary } from './MaterialLibrary';

export type VehicleType = 'danfo_parked' | 'danfo_moving' | 'keke' | 'car' | 'motorcycle';

export interface ActiveVehicle {
  active: boolean;
  type: VehicleType;
  lane: Lane;
  z: number;
  extraSpeed: number;
  width: number;
  height: number;
  depth: number;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  nearMissAwarded: boolean;
}

export class TrafficManager {
  private pool: ActiveVehicle[] = [];
  private wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);

  constructor(private parent: THREE.Group, private materials: MaterialLibrary) {
    this.wheelGeo.rotateZ(Math.PI / 2);
    const types: VehicleType[] = [
      'danfo_parked', 'danfo_parked',
      'danfo_moving', 'danfo_moving',
      'keke', 'keke', 'keke',
      'car', 'car', 'car',
      'motorcycle', 'motorcycle',
    ];
    types.forEach((t) => {
      const item = this.buildVehicle(t);
      item.group.visible = false;
      this.parent.add(item.group);
      this.pool.push(item);
    });
  }

  private buildVehicle(type: VehicleType): ActiveVehicle {
    const group = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const addWheel = (x: number, y: number, z: number, scale = 1) => {
      const w = new THREE.Mesh(this.wheelGeo, this.materials.tireMaterial);
      w.position.set(x, y, z);
      w.scale.setScalar(scale);
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    };

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

    if (type === 'danfo_parked' || type === 'danfo_moving') {
      // Composite 8-part Lagos Danfo Bus
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.85, 4.9), this.materials.danfoSideMaterial);
      hull.position.y = 1.25;
      hull.castShadow = true;
      hull.receiveShadow = true;
      group.add(hull);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.14, 4.5),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 }),
      );
      roof.position.y = 2.22;
      group.add(roof);

      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 2.2), darkMat);
      rack.position.set(0, 2.38, 0.4);
      group.add(rack);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 0.1), this.materials.glassMaterial);
      windshield.position.set(0, 1.62, 2.45);
      group.add(windshield);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 0.2), this.materials.chromeMaterial);
      bumper.position.set(0, 0.48, 2.48);
      group.add(bumper);

      [-0.72, 0.72].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.1), headlightMat);
        hl.position.set(lx, 0.84, 2.46);
        group.add(hl);
      });

      addWheel(-0.98, 0.36, 1.55);
      addWheel(0.98, 0.36, 1.55);
      addWheel(-0.98, 0.36, -1.55);
      addWheel(0.98, 0.36, -1.55);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        z: -150,
        extraSpeed: type === 'danfo_moving' ? 8.5 : 0,
        width: 1.9,
        height: 2.35,
        depth: 4.8,
        group,
        wheels,
        nearMissAwarded: false,
      };
    }

    if (type === 'keke') {
      // Composite 7-part Keke Napep Tricycle
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.9, 2.45), this.materials.kekeSideMaterial);
      body.position.y = 0.68;
      body.castShadow = true;
      group.add(body);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.16, 2.3),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }),
      );
      canopy.position.set(0, 1.72, -0.05);
      canopy.castShadow = true;
      group.add(canopy);

      [[-0.65, -1.0], [0.65, -1.0], [-0.65, 0.85], [0.65, 0.85]].forEach(([px, pz]) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), darkMat);
        strut.position.set(px, 1.35, pz);
        group.add(strut);
      });

      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.08), this.materials.glassMaterial);
      shield.position.set(0, 1.32, 1.08);
      shield.rotation.x = -0.2;
      group.add(shield);

      const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8), headlightMat);
      headLamp.rotation.x = Math.PI / 2;
      headLamp.position.set(0, 0.72, 1.24);
      group.add(headLamp);

      addWheel(0, 0.28, 1.05, 0.78);
      addWheel(-0.72, 0.28, -0.82, 0.78);
      addWheel(0.72, 0.28, -0.82, 0.78);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        z: -150,
        extraSpeed: 5.5,
        width: 1.45,
        height: 1.8,
        depth: 2.5,
        group,
        wheels,
        nearMissAwarded: false,
      };
    }

    if (type === 'motorcycle') {
      // Composite 5-part Okada Motorcycle + Helmeted Rider
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.52, 1.75),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.3 }),
      );
      frame.position.y = 0.62;
      frame.castShadow = true;
      group.add(frame);

      const riderBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.7, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }),
      );
      riderBody.position.set(0, 1.18, -0.1);
      riderBody.rotation.x = 0.22;
      group.add(riderBody);

      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }),
      );
      helmet.position.set(0, 1.65, 0.02);
      group.add(helmet);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headlightMat);
      lamp.position.set(0, 0.86, 0.9);
      group.add(lamp);

      addWheel(0, 0.34, 0.75, 0.92);
      addWheel(0, 0.34, -0.75, 0.92);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        z: -150,
        extraSpeed: 10.5,
        width: 0.85,
        height: 1.78,
        depth: 1.9,
        group,
        wheels,
        nearMissAwarded: false,
      };
    }

    // Lagos Yellow Taxi / Sedan
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.74, 4.1),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.32, metalness: 0.25 }),
    );
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.62, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.4 }),
    );
    cabin.position.set(0, 1.24, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.24), headlightMat);
    taxiSign.position.set(0, 1.62, 0.1);
    group.add(taxiSign);

    [-0.65, 0.65].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), headlightMat);
      hl.position.set(lx, 0.68, 2.06);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), taillightMat);
      tl.position.set(lx, 0.68, -2.06);
      group.add(hl, tl);
    });

    addWheel(-0.9, 0.32, 1.28, 0.88);
    addWheel(0.9, 0.32, 1.28, 0.88);
    addWheel(-0.9, 0.32, -1.28, 0.88);
    addWheel(0.9, 0.32, -1.28, 0.88);

    return {
      active: false,
      type: 'car',
      lane: Lane.MIDDLE,
      z: -150,
      extraSpeed: 6.8,
      width: 1.85,
      height: 1.62,
      depth: 4.1,
      group,
      wheels,
      nearMissAwarded: false,
    };
  }

  public spawn(type: VehicleType, lane: Lane, z: number, movingMultiplier = 1): ActiveVehicle | null {
    const candidate = this.pool.find((v) => !v.active && v.type === type);
    if (!candidate) return null;
    candidate.active = true;
    candidate.lane = lane;
    candidate.z = z;
    candidate.nearMissAwarded = false;
    candidate.extraSpeed =
      type === 'danfo_parked'
        ? 0
        : (type === 'motorcycle' ? 10.5 : type === 'danfo_moving' ? 8.0 : type === 'car' ? 6.5 : 5.2) *
          movingMultiplier;
    candidate.group.position.set(LANE_POSITIONS[lane], 0, z);
    candidate.group.visible = true;
    return candidate;
  }

  public update(dt: number, worldSpeed: number): void {
    for (const v of this.pool) {
      if (!v.active) continue;
      const totalSpeed = worldSpeed + v.extraSpeed;
      v.z += totalSpeed * dt;
      v.group.position.z = v.z;

      if (v.extraSpeed > 0) {
        const spin = v.extraSpeed * dt * 2.2;
        for (const w of v.wheels) {
          w.rotation.x += spin;
        }
      }

      if (v.z > 18) {
        v.active = false;
        v.group.visible = false;
      }
    }
  }

  public getActive(): ActiveVehicle[] {
    return this.pool.filter((v) => v.active);
  }

  public getAABB(v: ActiveVehicle): AABB {
    const x = LANE_POSITIONS[v.lane];
    return {
      minX: x - v.width * 0.5,
      maxX: x + v.width * 0.5,
      minY: 0,
      maxY: v.height,
      minZ: v.z - v.depth * 0.5,
      maxZ: v.z + v.depth * 0.5,
    };
  }

  public deactivate(v: ActiveVehicle): void {
    v.active = false;
    v.group.visible = false;
  }

  public reset(): void {
    for (const v of this.pool) {
      v.active = false;
      v.group.visible = false;
    }
  }
}
