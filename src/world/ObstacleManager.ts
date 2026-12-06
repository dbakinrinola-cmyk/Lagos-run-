import * as THREE from 'three';
import { LANE_POSITIONS, Lane } from '../game/GameState';
import { AABB } from '../game/Physics';
import { MaterialLibrary } from './MaterialLibrary';

export type ObstacleKind =
  | 'barricade'
  | 'cones'
  | 'market_stall'
  | 'construction'
  | 'overhead_gantry'
  | 'pothole'
  | 'railway_barrier'
  | 'roadside_cart';

export interface ActiveObstacle {
  active: boolean;
  kind: ObstacleKind;
  lane: Lane;
  z: number;
  width: number;
  minY: number;
  maxY: number;
  depth: number;
  severity: 'minor' | 'major';
  group: THREE.Group;
}

export class ObstacleManager {
  private pool: ActiveObstacle[] = [];

  constructor(private parent: THREE.Group, private materials: MaterialLibrary) {
    const kinds: ObstacleKind[] = [
      'barricade', 'barricade', 'barricade',
      'cones', 'cones', 'cones',
      'construction', 'construction',
      'overhead_gantry', 'overhead_gantry', 'overhead_gantry',
      'market_stall', 'market_stall',
      'pothole', 'pothole', 'pothole',
      'railway_barrier', 'railway_barrier',
      'roadside_cart', 'roadside_cart',
    ];
    kinds.forEach((k) => {
      const obs = this.buildObstacle(k);
      obs.group.visible = false;
      this.parent.add(obs.group);
      this.pool.push(obs);
    });
  }

  private buildObstacle(kind: ObstacleKind): ActiveObstacle {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });

    if (kind === 'barricade') {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 0.22), this.materials.hazardStripeMaterial);
      beam.position.y = 0.72;
      beam.castShadow = true;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.65), concreteMat);
      legL.position.set(-0.92, 0.45, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.65), concreteMat);
      legR.position.set(0.92, 0.45, 0);
      group.add(beam, legL, legR);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 2.0,
        minY: 0,
        maxY: 0.95,
        depth: 0.65,
        severity: 'minor',
        group,
      };
    }

    if (kind === 'cones') {
      [-0.55, 0, 0.55].forEach((cx) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), orangeMat);
        base.position.set(cx, 0.04, 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 10), orangeMat);
        cone.position.set(cx, 0.42, 0);
        cone.castShadow = true;
        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.14, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
        );
        stripe.position.set(cx, 0.45, 0);
        group.add(base, cone, stripe);
      });

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 1.6,
        minY: 0,
        maxY: 0.78,
        depth: 0.5,
        severity: 'minor',
        group,
      };
    }

    if (kind === 'construction') {
      const jersey = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.85, 0.75), concreteMat);
      jersey.position.y = 0.42;
      jersey.castShadow = true;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.26), this.materials.hazardStripeMaterial);
      topBar.position.y = 0.96;
      group.add(jersey, topBar);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 2.05,
        minY: 0,
        maxY: 1.05,
        depth: 0.75,
        severity: 'minor',
        group,
      };
    }

    if (kind === 'overhead_gantry') {
      // Must SLIDE underneath! Clearance from y=0 to y=1.18
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), concreteMat);
      pillarL.position.set(-1.12, 1.4, 0);
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), concreteMat);
      pillarR.position.set(1.12, 1.4, 0);
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.15, 0.34), this.materials.hazardStripeMaterial);
      crossBeam.position.set(0, 1.78, 0);
      crossBeam.castShadow = true;
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.55, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.4 }),
      );
      signBoard.position.set(0, 2.55, 0);
      group.add(pillarL, pillarR, crossBeam, signBoard);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 2.0,
        minY: 1.18,
        maxY: 2.8,
        depth: 0.5,
        severity: 'major',
        group,
      };
    }

    if (kind === 'market_stall') {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 1.4), woodMat);
      counter.position.y = 0.52;
      counter.castShadow = true;
      const crate1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.45, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }),
      );
      crate1.position.set(-0.48, 1.25, 0);
      const crate2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.45, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }),
      );
      crate2.position.set(0.45, 1.25, 0);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), woodMat);
      postL.position.set(-0.95, 1.2, -0.58);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), woodMat);
      postR.position.set(0.95, 1.2, -0.58);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.14, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }),
      );
      awning.position.set(0, 2.38, 0.05);
      awning.rotation.x = 0.14;
      group.add(counter, crate1, crate2, postL, postR, awning);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 2.0,
        minY: 0,
        maxY: 2.45,
        depth: 1.5,
        severity: 'major',
        group,
      };
    }

    if (kind === 'railway_barrier') {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.28), concreteMat);
      post.position.set(-0.98, 0.7, 0);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      );
      beacon.position.set(-0.98, 1.52, 0);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 0.16), this.materials.hazardStripeMaterial);
      boom.position.set(0.08, 0.92, 0);
      boom.castShadow = true;
      group.add(post, beacon, boom);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 2.1,
        minY: 0,
        maxY: 1.05,
        depth: 0.4,
        severity: 'minor',
        group,
      };
    }

    if (kind === 'roadside_cart') {
      // Street vendor wooden pushcart with produce & wheel
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 1.55), woodMat);
      tray.position.y = 0.68;
      tray.castShadow = true;
      const wheelL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10), this.materials.tireMaterial);
      wheelL.rotation.z = Math.PI / 2;
      wheelL.position.set(-0.88, 0.32, 0);
      const wheelR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10), this.materials.tireMaterial);
      wheelR.rotation.z = Math.PI / 2;
      wheelR.position.set(0.88, 0.32, 0);
      const goods = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.35, 1.15), orangeMat);
      goods.position.y = 1.02;
      group.add(tray, wheelL, wheelR, goods);

      return {
        active: false,
        kind,
        lane: Lane.MIDDLE,
        z: -150,
        width: 1.75,
        minY: 0,
        maxY: 1.2,
        depth: 1.55,
        severity: 'minor',
        group,
      };
    }

    // Realistic Lagos Broken-Asphalt Pothole with Reflective Rainwater + Tyre Warning
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 1.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.96 }),
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.025;
    const brokenLumpMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), brokenLumpMat);
      chunk.position.set(Math.cos(a) * 0.78, 0.04, Math.sin(a) * 0.72);
      chunk.rotation.y = a + 0.4;
      group.add(chunk);
    }
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(0.64, 12),
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.y = 0.032;
    const warnTyre = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.1, 6, 12), this.materials.tireMaterial);
    warnTyre.rotation.x = Math.PI / 2 - 0.18;
    warnTyre.position.set(-0.72, 0.14, -0.35);
    const warnCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), orangeMat);
    warnCone.position.set(0.84, 0.25, 0);
    group.add(rim, puddle, warnTyre, warnCone);

    return {
      active: false,
      kind: 'pothole',
      lane: Lane.MIDDLE,
      z: -150,
      width: 1.55,
      minY: 0,
      maxY: 0.38,
      depth: 1.45,
      severity: 'minor',
      group,
    };
  }

  public spawn(kind: ObstacleKind, lane: Lane, z: number): ActiveObstacle | null {
    const candidate = this.pool.find((o) => !o.active && o.kind === kind);
    if (!candidate) return null;
    candidate.active = true;
    candidate.lane = lane;
    candidate.z = z;
    candidate.group.position.set(LANE_POSITIONS[lane], 0, z);
    candidate.group.visible = true;
    return candidate;
  }

  public update(dt: number, worldSpeed: number): void {
    for (const o of this.pool) {
      if (!o.active) continue;
      o.z += worldSpeed * dt;
      o.group.position.z = o.z;
      if (o.z > 16) {
        o.active = false;
        o.group.visible = false;
      }
    }
  }

  public getActive(): ActiveObstacle[] {
    return this.pool.filter((o) => o.active);
  }

  public getAABB(o: ActiveObstacle): AABB {
    const x = LANE_POSITIONS[o.lane];
    return {
      minX: x - o.width * 0.5,
      maxX: x + o.width * 0.5,
      minY: o.minY,
      maxY: o.maxY,
      minZ: o.z - o.depth * 0.5,
      maxZ: o.z + o.depth * 0.5,
    };
  }

  public deactivate(o: ActiveObstacle): void {
    o.active = false;
    o.group.visible = false;
  }

  public reset(): void {
    for (const o of this.pool) {
      o.active = false;
      o.group.visible = false;
    }
  }
}
