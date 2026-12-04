import * as THREE from 'three';
import { LANE_POSITIONS, Lane } from '../game/GameState';
import { AABB, Physics } from '../game/Physics';
import { buildLagosShuttleBus, createDetailedWheelGroup, LagosBusVariant } from './LagosBusBuilder';
import { MaterialLibrary } from './MaterialLibrary';

export type VehicleType =
  | 'danfo_parked'
  | 'danfo_moving'
  | 'danfo_korope'
  | 'shuttle_coaster'
  | 'keke'
  | 'car'
  | 'motorcycle';

export interface ActiveVehicle {
  active: boolean;
  type: VehicleType;
  lane: Lane;
  targetLane: Lane;
  x: number;
  z: number;
  extraSpeed: number;
  width: number;
  height: number;
  depth: number;
  group: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  leftBlinkers: THREE.Mesh[];
  rightBlinkers: THREE.Mesh[];
  nearMissAwarded: boolean;
  canSwitchLane: boolean;
  laneSwitchPendingTimer: number;
  laneSwitched: boolean;
  bobPhase: number;
}

const ALL_LANES: Lane[] = [Lane.LEFT, Lane.MIDDLE, Lane.RIGHT];

export class TrafficManager {
  private pool: ActiveVehicle[] = [];
  private shadowGeo = new THREE.PlaneGeometry(1, 1);
  private elapsed = 0;

  constructor(private parent: THREE.Group, private materials: MaterialLibrary) {
    this.shadowGeo.rotateX(-Math.PI / 2);

    const types: VehicleType[] = [
      'danfo_parked', 'danfo_parked',
      'danfo_moving', 'danfo_moving', 'danfo_moving',
      'danfo_korope', 'danfo_korope',
      'shuttle_coaster', 'shuttle_coaster',
      'keke', 'keke', 'keke',
      'car', 'car', 'car',
      'motorcycle', 'motorcycle',
    ];
    types.forEach((t, idx) => {
      const item = this.buildVehicle(t, idx);
      item.group.visible = false;
      this.parent.add(item.group);
      this.pool.push(item);
    });
  }

  private buildVehicle(type: VehicleType, poolIndex: number): ActiveVehicle {
    if (
      type === 'danfo_parked' ||
      type === 'danfo_moving' ||
      type === 'danfo_korope' ||
      type === 'shuttle_coaster'
    ) {
      const variant: LagosBusVariant =
        type === 'danfo_korope' ? 'korope' : type === 'shuttle_coaster' ? 'coaster' : 'danfo';
      const bus = buildLagosShuttleBus(variant, poolIndex, this.materials, type !== 'danfo_moving' || poolIndex % 2 === 0);
      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        targetLane: Lane.MIDDLE,
        x: 0,
        z: -150,
        extraSpeed:
          type === 'danfo_parked'
            ? 0
            : type === 'danfo_korope'
              ? 8.2
              : type === 'shuttle_coaster'
                ? 5.8
                : 8.8,
        width: bus.width,
        height: bus.height,
        depth: bus.depth,
        group: bus.group,
        chassisGroup: bus.chassisGroup,
        wheels: bus.wheels,
        leftBlinkers: bus.leftBlinkers,
        rightBlinkers: bus.rightBlinkers,
        nearMissAwarded: false,
        canSwitchLane: type === 'danfo_moving',
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.37,
      };
    }

    const group = new THREE.Group();
    const chassisGroup = new THREE.Group();
    group.add(chassisGroup);
    const wheels: THREE.Group[] = [];

    const addWheel = (x: number, y: number, z: number, scale = 1) => {
      const wGroup = createDetailedWheelGroup(this.materials, x, y, z, scale);
      group.add(wGroup);
      wheels.push(wGroup);
    };

    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });

    if (type === 'keke') {
      const shadow = new THREE.Mesh(this.shadowGeo, contactShadowMat);
      shadow.scale.set(1.8, 2.8, 1);
      shadow.position.y = 0.02;
      group.add(shadow);

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.9, 2.45), this.materials.kekeSideMaterial);
      body.position.y = 0.68;
      body.castShadow = true;
      chassisGroup.add(body);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.16, 2.32),
        new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.4, clearcoat: 0.55 }),
      );
      canopy.position.set(0, 1.72, -0.05);
      canopy.castShadow = true;
      chassisGroup.add(canopy);

      [[-0.65, -1.0], [0.65, -1.0], [-0.65, 0.85], [0.65, 0.85]].forEach(([px, pz]) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), darkMat);
        strut.position.set(px, 1.35, pz);
        chassisGroup.add(strut);
      });

      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.08), this.materials.glassMaterial);
      shield.position.set(0, 1.32, 1.08);
      shield.rotation.x = -0.2;
      chassisGroup.add(shield);

      const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10), headlightMat);
      headLamp.rotation.x = Math.PI / 2;
      headLamp.position.set(0, 0.72, 1.24);
      chassisGroup.add(headLamp);

      addWheel(0, 0.28, 1.05, 0.78);
      addWheel(-0.72, 0.28, -0.82, 0.78);
      addWheel(0.72, 0.28, -0.82, 0.78);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        targetLane: Lane.MIDDLE,
        x: 0,
        z: -150,
        extraSpeed: 5.5,
        width: 1.45,
        height: 1.8,
        depth: 2.5,
        group,
        chassisGroup,
        wheels,
        leftBlinkers: [],
        rightBlinkers: [],
        nearMissAwarded: false,
        canSwitchLane: false,
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.1,
      };
    }

    if (type === 'motorcycle') {
      const shadow = new THREE.Mesh(this.shadowGeo, contactShadowMat);
      shadow.scale.set(0.95, 2.2, 1);
      shadow.position.y = 0.02;
      group.add(shadow);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.52, 1.75),
        new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.35, clearcoat: 0.8 }),
      );
      frame.position.y = 0.62;
      frame.castShadow = true;
      chassisGroup.add(frame);

      const riderBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.42, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 }),
      );
      riderBody.position.set(0, 1.18, -0.1);
      riderBody.rotation.x = 0.25;
      chassisGroup.add(riderBody);

      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, clearcoat: 0.9 }),
      );
      helmet.position.set(0, 1.65, 0.02);
      chassisGroup.add(helmet);

      const helmetVisor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.16), this.materials.neonCyanMat);
      helmetVisor.position.set(0, 1.64, 0.16);
      chassisGroup.add(helmetVisor);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headlightMat);
      lamp.position.set(0, 0.86, 0.9);
      chassisGroup.add(lamp);

      addWheel(0, 0.34, 0.75, 0.92);
      addWheel(0, 0.34, -0.75, 0.92);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        targetLane: Lane.MIDDLE,
        x: 0,
        z: -150,
        extraSpeed: 10.5,
        width: 0.85,
        height: 1.78,
        depth: 1.9,
        group,
        chassisGroup,
        wheels,
        leftBlinkers: [],
        rightBlinkers: [],
        nearMissAwarded: false,
        canSwitchLane: false,
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.7,
      };
    }

    // Futuristic Lagos Yellow E-Taxi / Sedan
    const shadow = new THREE.Mesh(this.shadowGeo, contactShadowMat);
    shadow.scale.set(2.2, 4.4, 1);
    shadow.position.y = 0.02;
    group.add(shadow);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.72, 4.15),
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        roughness: 0.24,
        metalness: 0.28,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
      }),
    );
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    chassisGroup.add(chassis);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.62, 2.2),
      this.materials.glassMaterial,
    );
    cabin.position.set(0, 1.24, -0.15);
    cabin.castShadow = true;
    chassisGroup.add(cabin);

    const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.26), this.materials.neonCyanMat);
    taxiSign.position.set(0, 1.63, 0.1);
    chassisGroup.add(taxiSign);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.08), taillightMat);
    lightBar.position.set(0, 0.72, -2.09);
    chassisGroup.add(lightBar);

    [-0.65, 0.65].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
      hl.position.set(lx, 0.68, 2.09);
      chassisGroup.add(hl);
    });

    addWheel(-0.9, 0.32, 1.28, 0.88);
    addWheel(0.9, 0.32, 1.28, 0.88);
    addWheel(-0.9, 0.32, -1.28, 0.88);
    addWheel(0.9, 0.32, -1.28, 0.88);

    return {
      active: false,
      type: 'car',
      lane: Lane.MIDDLE,
      targetLane: Lane.MIDDLE,
      x: 0,
      z: -150,
      extraSpeed: 6.8,
      width: 1.85,
      height: 1.62,
      depth: 4.1,
      group,
      chassisGroup,
      wheels,
      leftBlinkers: [],
      rightBlinkers: [],
      nearMissAwarded: false,
      canSwitchLane: false,
      laneSwitchPendingTimer: 0,
      laneSwitched: false,
      bobPhase: poolIndex * 0.9,
    };
  }

  public spawn(type: VehicleType, lane: Lane, z: number, movingMultiplier = 1): ActiveVehicle | null {
    const candidate = this.pool.find((v) => !v.active && v.type === type);
    if (!candidate) return null;
    candidate.active = true;
    candidate.lane = lane;
    candidate.targetLane = lane;
    candidate.x = LANE_POSITIONS[lane];
    candidate.z = z;
    candidate.nearMissAwarded = false;
    candidate.laneSwitched = false;
    candidate.laneSwitchPendingTimer = 0;
    candidate.chassisGroup.position.set(0, 0, 0);
    candidate.chassisGroup.rotation.set(0, 0, 0);

    const baseExtra =
      type === 'danfo_parked'
        ? 0
        : type === 'motorcycle'
          ? 10.5
          : type === 'danfo_moving'
            ? 8.8
            : type === 'danfo_korope'
              ? 8.0
              : type === 'shuttle_coaster'
                ? 5.8
                : type === 'car'
                  ? 6.6
                  : 5.2;

    candidate.extraSpeed = baseExtra * movingMultiplier;
    candidate.group.position.set(candidate.x, 0, z);
    candidate.group.visible = true;
    return candidate;
  }

  private isLaneSafeForWeave(mover: ActiveVehicle, destLane: Lane): boolean {
    const minGap = mover.depth + 8;
    const occupiedLanes = new Set<Lane>([destLane]);

    for (const other of this.pool) {
      if (!other.active || other === mover) continue;
      if (Math.abs(other.z - mover.z) < minGap) {
        if (other.lane === destLane || other.targetLane === destLane) {
          return false;
        }
        occupiedLanes.add(other.targetLane);
      }
    }

    // Guarantee at least one of the 3 lanes stays open around this Z slice
    return ALL_LANES.some((l) => !occupiedLanes.has(l));
  }

  public update(dt: number, worldSpeed: number): void {
    this.elapsed += dt;
    const blinkOn = Math.sin(this.elapsed * 14) > 0;

    for (const v of this.pool) {
      if (!v.active) continue;
      const totalSpeed = worldSpeed + v.extraSpeed;
      v.z += totalSpeed * dt;

      // Dynamic Danfo Express lane-weaving behavior (signaled well ahead of player)
      if (
        v.canSwitchLane &&
        !v.laneSwitched &&
        v.laneSwitchPendingTimer === 0 &&
        v.z > -98 &&
        v.z < -62 &&
        Math.random() < 0.02
      ) {
        const candidates = ALL_LANES.filter((l) => Math.abs(l - v.lane) === 1);
        const dest = candidates[Math.floor(Math.random() * candidates.length)];
        if (dest !== undefined && this.isLaneSafeForWeave(v, dest)) {
          v.targetLane = dest;
          v.laneSwitchPendingTimer = 0.48; // Flash turn signal before merging!
        }
      }

      if (v.laneSwitchPendingTimer > 0) {
        v.laneSwitchPendingTimer = Math.max(0, v.laneSwitchPendingTimer - dt);
        if (v.laneSwitchPendingTimer === 0) {
          v.lane = v.targetLane;
          v.laneSwitched = true;
        }
      }

      const desiredX = LANE_POSITIONS[v.lane];
      const prevX = v.x;
      v.x = Physics.damp(v.x, desiredX, 6.5, dt);
      v.group.position.set(v.x, 0, v.z);

      // Smooth suspension bounce & lateral cornering body roll
      const lateralVel = (v.x - prevX) / Math.max(dt, 0.001);
      const targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.032, -0.14, 0.14);
      v.chassisGroup.rotation.z = Physics.damp(v.chassisGroup.rotation.z, targetRoll, 10, dt);

      if (v.extraSpeed > 0) {
        v.chassisGroup.position.y = Math.sin(this.elapsed * 11 + v.bobPhase) * 0.018;
        const spin = (v.extraSpeed * dt) / 0.37;
        for (const w of v.wheels) {
          w.rotation.x += spin;
        }
      } else {
        // Idle diesel vibration for parked roadside Danfo
        v.chassisGroup.position.y = Math.sin(this.elapsed * 26 + v.bobPhase) * 0.006;
      }

      // Pulse hazard blinkers on parked Danfo OR directional indicator during lane merge
      if (v.leftBlinkers.length > 0 && v.rightBlinkers.length > 0) {
        const isParked = v.type === 'danfo_parked';
        const turningLeft = v.laneSwitchPendingTimer > 0 && v.targetLane < v.lane;
        const turningRight = v.laneSwitchPendingTimer > 0 && v.targetLane > v.lane;
        const leftIntensity = (isParked || turningLeft) && blinkOn ? 2.2 : 0.25;
        const rightIntensity = (isParked || turningRight) && blinkOn ? 2.2 : 0.25;
        (v.leftBlinkers[0].material as THREE.MeshStandardMaterial).emissiveIntensity = leftIntensity;
        (v.rightBlinkers[0].material as THREE.MeshStandardMaterial).emissiveIntensity = rightIntensity;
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
    return {
      minX: v.x - v.width * 0.5,
      maxX: v.x + v.width * 0.5,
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
