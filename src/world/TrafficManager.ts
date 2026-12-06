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
  | 'lastma_van'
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
  baseExtraSpeed: number;
  isBraking: boolean;
  brakePitch: number;
  width: number;
  height: number;
  depth: number;
  group: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  leftBlinkers: THREE.Mesh[];
  rightBlinkers: THREE.Mesh[];
  brakeLights: THREE.Mesh[];
  beacons?: THREE.Mesh[];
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
      'lastma_van', 'lastma_van',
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
      const baseExtra =
        type === 'danfo_parked'
          ? 0
          : type === 'danfo_korope'
            ? 8.2
            : type === 'shuttle_coaster'
              ? 5.8
              : 8.8;
      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        targetLane: Lane.MIDDLE,
        x: 0,
        z: -150,
        extraSpeed: baseExtra,
        baseExtraSpeed: baseExtra,
        isBraking: false,
        brakePitch: 0,
        width: bus.width,
        height: bus.height,
        depth: bus.depth,
        group: bus.group,
        chassisGroup: bus.chassisGroup,
        wheels: bus.wheels,
        leftBlinkers: bus.leftBlinkers,
        rightBlinkers: bus.rightBlinkers,
        brakeLights: [],
        nearMissAwarded: false,
        canSwitchLane: type === 'danfo_moving' || type === 'danfo_korope',
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.37,
      };
    }

    const group = new THREE.Group();
    const chassisGroup = new THREE.Group();
    group.add(chassisGroup);
    const wheels: THREE.Group[] = [];
    const leftBlinkers: THREE.Mesh[] = [];
    const rightBlinkers: THREE.Mesh[] = [];
    const brakeLights: THREE.Mesh[] = [];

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
    const leftBlinkerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.25,
    });
    const rightBlinkerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.25,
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

      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.08), this.materials.windshieldGlassMaterial);
      shield.position.set(0, 1.32, 1.08);
      shield.rotation.x = -0.2;
      chassisGroup.add(shield);

      const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10), headlightMat);
      headLamp.rotation.x = Math.PI / 2;
      headLamp.position.set(0, 0.72, 1.24);
      chassisGroup.add(headLamp);

      const blkL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), leftBlinkerMat);
      blkL.position.set(-0.62, 0.72, 1.24);
      const blkR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), rightBlinkerMat);
      blkR.position.set(0.62, 0.72, 1.24);
      chassisGroup.add(blkL, blkR);
      leftBlinkers.push(blkL);
      rightBlinkers.push(blkR);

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
        baseExtraSpeed: 5.5,
        isBraking: false,
        brakePitch: 0,
        width: 1.45,
        height: 1.8,
        depth: 2.5,
        group,
        chassisGroup,
        wheels,
        leftBlinkers,
        rightBlinkers,
        brakeLights,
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
        new THREE.SphereGeometry(0.22, 10, 10),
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

      const blkL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), leftBlinkerMat);
      blkL.position.set(-0.24, 0.84, 0.82);
      const blkR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), rightBlinkerMat);
      blkR.position.set(0.24, 0.84, 0.82);
      chassisGroup.add(blkL, blkR);
      leftBlinkers.push(blkL);
      rightBlinkers.push(blkR);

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
        baseExtraSpeed: 10.5,
        isBraking: false,
        brakePitch: 0,
        width: 0.85,
        height: 1.78,
        depth: 1.9,
        group,
        chassisGroup,
        wheels,
        leftBlinkers,
        rightBlinkers,
        brakeLights,
        nearMissAwarded: false,
        canSwitchLane: true, // Okadas weave naturally through traffic
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.7,
      };
    }

    if (type === 'lastma_van') {
      const shadow = new THREE.Mesh(this.shadowGeo, contactShadowMat);
      shadow.scale.set(2.3, 4.8, 1);
      shadow.position.y = 0.02;
      group.add(shadow);

      const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.12 });
      const hullMats = [
        this.materials.lastmaVanMaterial,
        this.materials.lastmaVanMaterial,
        roofMat,
        darkMat,
        this.materials.lastmaVanEndMaterial,
        this.materials.lastmaVanEndMaterial,
      ];
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.56, 4.55), hullMats);
      hull.position.y = 1.06;
      hull.castShadow = true;
      hull.receiveShadow = true;
      chassisGroup.add(hull);

      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.06), this.materials.windshieldGlassMaterial);
      ws.position.set(0, 1.44, 2.28);
      chassisGroup.add(ws);

      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 0.16), darkMat);
      bumperF.position.set(0, 0.36, 2.31);
      const bumperB = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 0.16), darkMat);
      bumperB.position.set(0, 0.36, -2.31);
      chassisGroup.add(bumperF, bumperB);

      // Roof lightbar with alternating red & amber LASTMA emergency beacons
      const lightbarBase = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.28), darkMat);
      lightbarBase.position.set(0, 1.88, 0.85);
      chassisGroup.add(lightbarBase);

      const redBeaconMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 2.2,
        roughness: 0.18,
      });
      const amberBeaconMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.2,
        roughness: 0.18,
      });
      const beaconL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), redBeaconMat);
      beaconL.position.set(-0.34, 1.96, 0.85);
      const beaconR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), amberBeaconMat);
      beaconR.position.set(0.34, 1.96, 0.85);
      chassisGroup.add(beaconL, beaconR);

      [-0.68, 0.68].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.07), headlightMat);
        hl.position.set(lx, 0.64, 2.29);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.07), taillightMat);
        tl.position.set(lx, 0.66, -2.29);
        chassisGroup.add(hl, tl);
        brakeLights.push(tl);
      });

      const blkFL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), leftBlinkerMat);
      blkFL.position.set(-0.88, 0.64, 2.29);
      const blkFR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), rightBlinkerMat);
      blkFR.position.set(0.88, 0.64, 2.29);
      chassisGroup.add(blkFL, blkFR);
      leftBlinkers.push(blkFL);
      rightBlinkers.push(blkFR);

      addWheel(-0.92, 0.35, 1.44, 0.94);
      addWheel(0.92, 0.35, 1.44, 0.94);
      addWheel(-0.92, 0.35, -1.44, 0.94);
      addWheel(0.92, 0.35, -1.44, 0.94);

      return {
        active: false,
        type,
        lane: Lane.MIDDLE,
        targetLane: Lane.MIDDLE,
        x: 0,
        z: -150,
        extraSpeed: 7.4,
        baseExtraSpeed: 7.4,
        isBraking: false,
        brakePitch: 0,
        width: 1.92,
        height: 2.02,
        depth: 4.55,
        group,
        chassisGroup,
        wheels,
        leftBlinkers,
        rightBlinkers,
        brakeLights,
        beacons: [beaconL, beaconR],
        nearMissAwarded: false,
        canSwitchLane: true,
        laneSwitchPendingTimer: 0,
        laneSwitched: false,
        bobPhase: poolIndex * 1.2,
      };
    }

    // Lagos Yellow Taxi / Sedan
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

    // Classic Lagos Taxi Twin Black Side Stripes on sedan doors
    [-0.945, 0.945].forEach((sx) => {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 3.85), darkMat);
      s1.position.set(sx, 0.72, 0);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 3.85), darkMat);
      s2.position.set(sx, 0.56, 0);
      chassisGroup.add(s1, s2);
    });

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.62, 2.2),
      this.materials.glassMaterial,
    );
    cabin.position.set(0, 1.24, -0.15);
    cabin.castShadow = true;
    chassisGroup.add(cabin);

    const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.26), this.materials.neonAmberMat);
    taxiSign.position.set(0, 1.63, 0.1);
    chassisGroup.add(taxiSign);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.08), taillightMat);
    lightBar.position.set(0, 0.72, -2.09);
    chassisGroup.add(lightBar);
    brakeLights.push(lightBar);

    [-0.65, 0.65].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
      hl.position.set(lx, 0.68, 2.09);
      chassisGroup.add(hl);
    });

    const blkFL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.09), leftBlinkerMat);
    blkFL.position.set(-0.84, 0.68, 2.09);
    const blkFR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.09), rightBlinkerMat);
    blkFR.position.set(0.84, 0.68, 2.09);
    chassisGroup.add(blkFL, blkFR);
    leftBlinkers.push(blkFL);
    rightBlinkers.push(blkFR);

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
      baseExtraSpeed: 6.8,
      isBraking: false,
      brakePitch: 0,
      width: 1.85,
      height: 1.62,
      depth: 4.1,
      group,
      chassisGroup,
      wheels,
      leftBlinkers,
      rightBlinkers,
      brakeLights,
      nearMissAwarded: false,
      canSwitchLane: true,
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
    candidate.isBraking = false;
    candidate.brakePitch = 0;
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
              : type === 'lastma_van'
                ? 7.4
                : type === 'shuttle_coaster'
                  ? 5.8
                  : type === 'car'
                    ? 6.6
                    : 5.2;

    candidate.baseExtraSpeed = baseExtra * movingMultiplier;
    candidate.extraSpeed = candidate.baseExtraSpeed;
    candidate.group.position.set(candidate.x, 0, z);
    candidate.group.visible = true;
    return candidate;
  }

  private isLaneSafeForWeave(mover: ActiveVehicle, destLane: Lane): boolean {
    const minGap = mover.depth + 8.5;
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

    // Always keep at least 1 of the 3 lanes passable for the runner
    return ALL_LANES.some((l) => !occupiedLanes.has(l));
  }

  private findClosestAheadInLane(v: ActiveVehicle): { other: ActiveVehicle; gap: number } | null {
    let best: ActiveVehicle | null = null;
    let bestGap = Infinity;
    const vFront = v.z + v.depth * 0.5;

    for (const other of this.pool) {
      if (!other.active || other === v) continue;
      if (other.lane !== v.lane && other.targetLane !== v.lane) continue;
      const otherRear = other.z - other.depth * 0.5;
      const gap = otherRear - vFront;
      // Only consider vehicles ahead in oncoming travel direction (+Z)
      if (gap >= -1.2 && gap < bestGap) {
        bestGap = gap;
        best = other;
      }
    }
    return best ? { other: best, gap: bestGap } : null;
  }

  public update(dt: number, worldSpeed: number): void {
    this.elapsed += dt;
    const blinkOn = Math.sin(this.elapsed * 14) > 0;

    for (const v of this.pool) {
      if (!v.active) continue;

      // 1. Traffic AI: headway sensing, overtaking & collision-free braking
      let targetExtra = v.baseExtraSpeed;
      v.isBraking = false;

      if (v.baseExtraSpeed > 0) {
        const ahead = this.findClosestAheadInLane(v);
        if (ahead && ahead.gap < 11.5) {
          const { other, gap } = ahead;
          // Try overtaking into a safe adjacent lane well ahead of player
          if (
            v.canSwitchLane &&
            !v.laneSwitched &&
            v.laneSwitchPendingTimer === 0 &&
            v.z < -48
          ) {
            const candidates = ALL_LANES.filter((l) => Math.abs(l - v.lane) === 1);
            const dest = candidates.find((d) => this.isLaneSafeForWeave(v, d));
            if (dest !== undefined) {
              v.targetLane = dest;
              v.laneSwitchPendingTimer = 0.42;
            }
          }

          if (gap < 8.5 && v.baseExtraSpeed > other.extraSpeed) {
            const matchSpeed = Math.max(0, other.extraSpeed - (gap < 3.2 ? 2.4 : 0.4));
            targetExtra = Math.min(targetExtra, matchSpeed);
            v.isBraking = targetExtra < v.extraSpeed - 0.35;
          }
        } else if (
          v.canSwitchLane &&
          !v.laneSwitched &&
          v.laneSwitchPendingTimer === 0 &&
          v.z > -98 &&
          v.z < -62 &&
          Math.random() < 0.015
        ) {
          const candidates = ALL_LANES.filter((l) => Math.abs(l - v.lane) === 1);
          const dest = candidates[Math.floor(Math.random() * candidates.length)];
          if (dest !== undefined && this.isLaneSafeForWeave(v, dest)) {
            v.targetLane = dest;
            v.laneSwitchPendingTimer = 0.48;
          }
        }
      }

      v.extraSpeed = Physics.damp(v.extraSpeed, targetExtra, v.isBraking ? 9 : 4.5, dt);

      const totalSpeed = worldSpeed + v.extraSpeed;
      v.z += totalSpeed * dt;

      if (v.laneSwitchPendingTimer > 0) {
        v.laneSwitchPendingTimer = Math.max(0, v.laneSwitchPendingTimer - dt);
        if (v.laneSwitchPendingTimer === 0) {
          v.lane = v.targetLane;
          v.laneSwitched = true;
        }
      }

      // Subtle authentic intra-lane weaving for Lagos Okadas & Kekes
      const microWeave =
        v.type === 'motorcycle'
          ? Math.sin(this.elapsed * 2.4 + v.bobPhase) * 0.22
          : v.type === 'keke'
            ? Math.sin(this.elapsed * 1.6 + v.bobPhase) * 0.1
            : 0;

      const desiredX = LANE_POSITIONS[v.lane] + microWeave;
      const prevX = v.x;
      v.x = Physics.damp(v.x, desiredX, v.type === 'motorcycle' ? 8.5 : 6.5, dt);
      v.group.position.set(v.x, 0, v.z);

      // Suspension bounce, cornering roll & braking nose-dive pitch
      const lateralVel = (v.x - prevX) / Math.max(dt, 0.001);
      const rollFactor = v.type === 'motorcycle' ? 0.068 : 0.032;
      const targetRoll = THREE.MathUtils.clamp(-lateralVel * rollFactor, -0.24, 0.24);
      v.chassisGroup.rotation.z = Physics.damp(v.chassisGroup.rotation.z, targetRoll, 10, dt);

      const targetPitch = v.isBraking ? 0.055 : 0;
      v.brakePitch = Physics.damp(v.brakePitch, targetPitch, 10, dt);
      v.chassisGroup.rotation.x = v.brakePitch;

      if (v.extraSpeed > 0.25) {
        v.chassisGroup.position.y = Math.sin(this.elapsed * 11 + v.bobPhase) * 0.018;
        const spin = (v.extraSpeed * dt) / 0.37;
        for (const w of v.wheels) {
          w.rotation.x += spin;
        }
      } else {
        v.chassisGroup.position.y = Math.sin(this.elapsed * 26 + v.bobPhase) * 0.006;
      }

      // Hazard / directional indicator blinkers + brake light intensity
      if (v.leftBlinkers.length > 0 && v.rightBlinkers.length > 0) {
        const isParked = v.type === 'danfo_parked';
        const turningLeft = v.laneSwitchPendingTimer > 0 && v.targetLane < v.lane;
        const turningRight = v.laneSwitchPendingTimer > 0 && v.targetLane > v.lane;
        const leftIntensity = (isParked || turningLeft) && blinkOn ? 2.2 : 0.2;
        const rightIntensity = (isParked || turningRight) && blinkOn ? 2.2 : 0.2;
        (v.leftBlinkers[0].material as THREE.MeshStandardMaterial).emissiveIntensity = leftIntensity;
        (v.rightBlinkers[0].material as THREE.MeshStandardMaterial).emissiveIntensity = rightIntensity;
      }
      for (const bl of v.brakeLights) {
        (bl.material as THREE.MeshStandardMaterial).emissiveIntensity = v.isBraking ? 2.8 : 1.25;
      }

      if (v.beacons && v.beacons.length === 2) {
        const strobe = Math.sin(this.elapsed * 18 + v.bobPhase) > 0;
        (v.beacons[0].material as THREE.MeshStandardMaterial).emissiveIntensity = strobe ? 3.2 : 0.35;
        (v.beacons[1].material as THREE.MeshStandardMaterial).emissiveIntensity = strobe ? 0.35 : 3.2;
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

  public getUpperCabinAABB(v: ActiveVehicle): AABB | null {
    if (v.type !== 'car') return null;
    return {
      minX: v.x - v.width * 0.42,
      maxX: v.x + v.width * 0.42,
      minY: 0.96,
      maxY: v.height,
      minZ: v.z - v.depth * 0.27,
      maxZ: v.z + v.depth * 0.27,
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
