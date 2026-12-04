import * as THREE from 'three';
import { DistrictSpec, GraphicsQuality } from '../game/GameState';
import { MaterialLibrary } from './MaterialLibrary';
import {
  buildBusStopProp,
  buildPedestrianRig,
  buildVendorStallProp,
  PedestrianPalette,
  PedestrianRig,
} from './PedestrianBuilder';

type CrowdRole = 'walker' | 'vendor' | 'waiter' | 'talker' | 'crosser';

interface CrowdActor {
  role: CrowdRole;
  rig: PedestrianRig;
  z: number;
  baseX: number;
  side: number; // -1 left, +1 right
  walkDir: number; // -1 toward horizon, +1 toward camera
  walkSpeed: number;
  phase: number;
  baseRotY: number;
  slotIndex: number;
  crossProgress: number; // 0..1 for zebra-crosswalk walkers
  crossFromLeft: boolean;
}

interface RoadsidePropSlot {
  kind: 'vendor_stall' | 'bus_stop' | 'crosswalk';
  mesh: THREE.Group;
  z: number;
  side: number;
}

export class LagosCrowdManager {
  private readonly palette: PedestrianPalette;
  private actors: CrowdActor[] = [];
  private props: RoadsidePropSlot[] = [];
  private quality: GraphicsQuality = 'high';

  private readonly spanLength = 156;
  private maxDrawDist = 128;
  private animDist = 56;

  constructor(private parent: THREE.Group, private materials: MaterialLibrary) {
    this.palette = new PedestrianPalette(materials);
    this.initPools();
  }

  private initPools(): void {
    let seed = 1;

    // 1. 14 Sidewalk Walkers (left & right sidewalks, men & women carrying bags/trays)
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const walkDir = i % 3 === 0 ? 1 : -1;
      const rig = buildPedestrianRig(seed++, this.palette);
      const z = 8 - i * 10.5;
      const baseX = side * (5.35 + ((i * 37) % 15) * 0.1);
      const baseRotY = walkDir > 0 ? 0 : Math.PI;
      rig.group.position.set(baseX, 0.26, z);
      rig.group.rotation.y = baseRotY;
      this.parent.add(rig.group);
      this.actors.push({
        role: 'walker',
        rig,
        z,
        baseX,
        side,
        walkDir,
        walkSpeed: 1.35 + (i % 4) * 0.28,
        phase: i * 1.15,
        baseRotY,
        slotIndex: i,
        crossProgress: 0,
        crossFromLeft: true,
      });
    }

    // 2. 4 Roadside Street Vendor Stalls + Vendors
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -12 - i * 38;
      const stall = buildVendorStallProp(i, this.palette);
      stall.position.set(side * 6.95, 0.26, z);
      stall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.parent.add(stall);
      this.props.push({ kind: 'vendor_stall', mesh: stall, z, side });

      const rig = buildPedestrianRig(seed++, this.palette);
      const vx = side * 6.15;
      const vRot = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      rig.group.position.set(vx, 0.26, z);
      rig.group.rotation.y = vRot;
      this.parent.add(rig.group);
      this.actors.push({
        role: 'vendor',
        rig,
        z,
        baseX: vx,
        side,
        walkDir: 0,
        walkSpeed: 0,
        phase: i * 1.7,
        baseRotY: vRot,
        slotIndex: i,
        crossProgress: 0,
        crossFromLeft: true,
      });
    }

    // 3. 2 Lagos Bus Stop Shelters + 4 Commuters Waiting
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const z = -34 - i * 76;
      const shelter = buildBusStopProp(this.palette);
      shelter.position.set(side * 6.75, 0.26, z);
      shelter.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.parent.add(shelter);
      this.props.push({ kind: 'bus_stop', mesh: shelter, z, side });

      for (let w = 0; w < 2; w++) {
        const rig = buildPedestrianRig(seed++, this.palette);
        const wx = side * 6.0;
        const wz = z + (w === 0 ? -0.65 : 0.7);
        const rot = side < 0 ? Math.PI * 0.72 : -Math.PI * 0.72;
        rig.group.position.set(wx, 0.26, wz);
        rig.group.rotation.y = rot;
        this.parent.add(rig.group);
        this.actors.push({
          role: 'waiter',
          rig,
          z: wz,
          baseX: wx,
          side,
          walkDir: 0,
          walkSpeed: 0,
          phase: i * 2.1 + w * 1.4,
          baseRotY: rot,
          slotIndex: i * 2 + w,
          crossProgress: 0,
          crossFromLeft: true,
        });
      }
    }

    // 4. 2 Small Groups of Pedestrians Talking (3 people per group = 6 actors)
    for (let gIdx = 0; gIdx < 2; gIdx++) {
      const side = gIdx === 0 ? 1 : -1;
      const gz = -22 - gIdx * 78;
      const gx = side * 6.25;
      const offsets = [
        { dx: -0.45, dz: -0.35, rot: 0.65 },
        { dx: 0.45, dz: -0.3, rot: -0.7 },
        { dx: 0.0, dz: 0.48, rot: Math.PI },
      ];
      offsets.forEach((off, idx) => {
        const rig = buildPedestrianRig(seed++, this.palette);
        rig.group.position.set(gx + off.dx, 0.26, gz + off.dz);
        rig.group.rotation.y = off.rot;
        this.parent.add(rig.group);
        this.actors.push({
          role: 'talker',
          rig,
          z: gz + off.dz,
          baseX: gx + off.dx,
          side,
          walkDir: 0,
          walkSpeed: 0,
          phase: gIdx * 2.4 + idx * 1.9,
          baseRotY: off.rot,
          slotIndex: gIdx * 3 + idx,
          crossProgress: 0,
          crossFromLeft: true,
        });
      });
    }

    // 5. 2 Zebra Crosswalks + Safe Predictable Crosswalk Pedestrians
    const cwGeo = new THREE.PlaneGeometry(8.8, 2.5);
    cwGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const z = -54 - i * 76;
      const cwGroup = new THREE.Group();
      const decal = new THREE.Mesh(cwGeo, this.materials.crosswalkMaterial);
      decal.position.y = 0.018;
      cwGroup.add(decal);
      cwGroup.position.set(0, 0, z);
      this.parent.add(cwGroup);
      this.props.push({ kind: 'crosswalk', mesh: cwGroup, z, side: 0 });

      const rig = buildPedestrianRig(seed++, this.palette);
      const fromLeft = i % 2 === 0;
      const startX = fromLeft ? -5.35 : 5.35;
      rig.group.position.set(startX, 0.26, z);
      rig.group.rotation.y = fromLeft ? Math.PI / 2 : -Math.PI / 2;
      this.parent.add(rig.group);
      this.actors.push({
        role: 'crosser',
        rig,
        z,
        baseX: startX,
        side: fromLeft ? -1 : 1,
        walkDir: 0,
        walkSpeed: 3.4,
        phase: i * 1.3,
        baseRotY: fromLeft ? Math.PI / 2 : -Math.PI / 2,
        slotIndex: i,
        crossProgress: 0,
        crossFromLeft: fromLeft,
      });
    }
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    if (q === 'low') {
      this.maxDrawDist = 82;
      this.animDist = 32;
    } else if (q === 'medium') {
      this.maxDrawDist = 106;
      this.animDist = 44;
    } else {
      this.maxDrawDist = 128;
      this.animDist = 56;
    }
  }

  public reset(spec: DistrictSpec): void {
    let walkerIdx = 0;
    let vendorIdx = 0;
    let waiterIdx = 0;
    let crosserIdx = 0;

    for (const p of this.props) {
      if (p.kind === 'vendor_stall') {
        const idx = this.props.filter((x) => x.kind === 'vendor_stall').indexOf(p);
        p.z = -12 - idx * 38;
      } else if (p.kind === 'bus_stop') {
        const idx = this.props.filter((x) => x.kind === 'bus_stop').indexOf(p);
        p.z = -34 - idx * 76;
      } else {
        const idx = this.props.filter((x) => x.kind === 'crosswalk').indexOf(p);
        p.z = -54 - idx * 76;
      }
      p.mesh.position.z = p.z;
    }

    for (const a of this.actors) {
      if (a.role === 'walker') {
        a.z = 8 - walkerIdx * 10.5;
        walkerIdx++;
      } else if (a.role === 'vendor') {
        a.z = -12 - vendorIdx * 38;
        vendorIdx++;
      } else if (a.role === 'waiter') {
        const group = Math.floor(waiterIdx / 2);
        const sub = waiterIdx % 2;
        a.z = -34 - group * 76 + (sub === 0 ? -0.65 : 0.7);
        waiterIdx++;
      } else if (a.role === 'talker') {
        const group = Math.floor(a.slotIndex / 3);
        const sub = a.slotIndex % 3;
        a.z = -22 - group * 78 + (sub === 2 ? 0.48 : -0.32);
      } else if (a.role === 'crosser') {
        a.z = -54 - crosserIdx * 76;
        a.crossProgress = 0;
        a.rig.group.position.x = a.crossFromLeft ? -5.35 : 5.35;
        crosserIdx++;
      }
      a.rig.group.position.z = a.z;
    }

    this.applyDistrictVisibility(spec);
  }

  private applyDistrictVisibility(spec: DistrictSpec): void {
    const bridgeOnly = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers);
    for (const p of this.props) {
      if (p.kind === 'crosswalk') {
        p.mesh.visible = !bridgeOnly;
      } else {
        p.mesh.visible = !bridgeOnly && this.quality !== 'low';
      }
    }
  }

  public update(deltaZ: number, dt: number, elapsed: number, spec: DistrictSpec, playerX: number): void {
    const bridgeOnly = Boolean(spec.hasBridgeWater && !spec.hasFuturisticTowers);

    // 1. Scroll & recycle props (vendor stalls, bus stops, crosswalk decals)
    for (const p of this.props) {
      p.z += deltaZ;
      if (p.z > 16) {
        p.z -= this.spanLength;
      }
      p.mesh.position.z = p.z;

      const dist = Math.abs(p.z);
      if (p.kind === 'crosswalk') {
        p.mesh.visible = !bridgeOnly && dist < this.maxDrawDist;
      } else {
        p.mesh.visible = !bridgeOnly && dist < this.maxDrawDist && !(this.quality === 'low' && p.side > 0);
      }
    }

    // 2. Scroll, animate & distance-cull pooled Nigerian pedestrians
    for (const a of this.actors) {
      // Relative world scroll
      a.z += deltaZ;

      // Sidewalk walkers also walk at their own natural pace along the sidewalk
      if (a.role === 'walker') {
        a.z += a.walkDir * a.walkSpeed * dt;
      }

      if (a.z > 16) {
        a.z -= this.spanLength;
        if (a.role === 'crosser') {
          a.crossProgress = 0;
        }
      } else if (a.z < -this.spanLength + 16) {
        a.z += this.spanLength;
      }

      const dist = Math.abs(a.z);

      // Quality & distance-based visibility culling for low-end Android FPS
      const roleCulled =
        (bridgeOnly && a.role !== 'walker') ||
        (this.quality === 'low' && (a.role === 'talker' || (a.role === 'walker' && a.slotIndex % 2 === 1)));

      if (roleCulled || dist > this.maxDrawDist) {
        a.rig.group.visible = false;
        continue;
      }
      a.rig.group.visible = true;

      // Update X position for crosswalk crossers (safe & predictable: completes crossing before z > -46!)
      let posX = a.baseX;
      let posY = 0.26;
      if (a.role === 'crosser') {
        if (a.z > -126 && a.z < -46 && a.crossProgress < 1) {
          a.crossProgress = Math.min(1, a.crossProgress + dt * 0.42);
        } else if (a.z >= -46 && a.crossProgress < 1) {
          // Ensure they step promptly onto the destination sidewalk well before player reaches crosswalk
          const zProgress = Math.min(1, Math.max(0, (a.z + 46) / 20));
          a.crossProgress = Math.min(1, Math.max(a.crossProgress + dt * 1.6, zProgress));
        }
        const startX = a.crossFromLeft ? -5.35 : 5.35;
        const endX = a.crossFromLeft ? 5.35 : -5.35;
        posX = THREE.MathUtils.lerp(startX, endX, a.crossProgress);
        const onAsphalt = a.crossProgress > 0.08 && a.crossProgress < 0.92;
        posY = onAsphalt ? 0.02 : 0.26;
      } else if (a.role === 'walker' && dist < 12) {
        // Subtle player-approach reaction: step slightly toward outer shopfront when runner zooms past
        const proximity = 1 - dist / 12;
        const playerSameSide = Math.sign(playerX) === a.side || Math.abs(playerX) < 1;
        if (playerSameSide) {
          posX = a.baseX + a.side * proximity * 0.28;
        }
      }

      a.rig.group.position.set(posX, posY, a.z);

      // Distance-based animation LOD: skip bone math for distant pedestrians (> animDist)
      if (dist > this.animDist) {
        continue;
      }

      const r = a.rig;
      const t = elapsed + a.phase;

      if (a.role === 'walker' || (a.role === 'crosser' && a.crossProgress > 0 && a.crossProgress < 1)) {
        const stride = Math.sin(t * 6.8);
        r.leftLeg.rotation.x = stride * 0.58;
        r.rightLeg.rotation.x = -stride * 0.58;
        r.bodyGroup.position.y = 0.86 + Math.abs(Math.cos(t * 6.8)) * 0.04;

        if (r.hasHeadTray) {
          // Steadying head tray with right arm while left arm swings lightly
          r.rightArm.rotation.x = -2.45;
          r.rightArm.rotation.z = -0.25;
          r.leftArm.rotation.x = stride * 0.35;
        } else {
          r.leftArm.rotation.x = -stride * 0.45;
          r.rightArm.rotation.x = stride * 0.45;
        }

        // Glance toward approaching player within 14m
        const targetYaw = dist < 14 ? (a.side < 0 ? 0.38 : -0.38) : 0;
        r.headGroup.rotation.y = THREE.MathUtils.damp(r.headGroup.rotation.y, targetYaw, 8, dt);
      } else if (a.role === 'vendor') {
        // Expressive vendor waving / calling out to street traffic
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        r.bodyGroup.position.y = 0.86 + Math.sin(t * 3.2) * 0.02;
        const wave = Math.sin(t * 5.2);
        r.rightArm.rotation.x = -1.15 + wave * 0.42;
        r.rightArm.rotation.z = -0.35 + wave * 0.15;
        r.leftArm.rotation.x = -0.25;
        r.headGroup.rotation.y = Math.sin(t * 1.7) * 0.35;
      } else if (a.role === 'talker') {
        // Animated conversational gestures & head nods
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        const gesture = Math.sin(t * 4.5);
        r.leftArm.rotation.x = -0.55 + gesture * 0.32;
        r.rightArm.rotation.x = -0.45 - gesture * 0.28;
        r.headGroup.rotation.x = Math.sin(t * 3.6) * 0.14;
        r.headGroup.rotation.y = Math.cos(t * 1.9) * 0.22;
      } else {
        // Bus-stop waiter / finished crosser idle: subtle weight shift & looking down the road
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        r.bodyGroup.position.y = 0.86 + Math.sin(t * 2.1) * 0.015;
        r.leftArm.rotation.x = Math.sin(t * 1.4) * 0.06;
        r.rightArm.rotation.x = r.hasHeadTray ? -2.45 : -0.35 + Math.sin(t * 1.8) * 0.08;
        r.headGroup.rotation.y = dist < 14 ? (a.side < 0 ? 0.35 : -0.35) : Math.sin(t * 1.1) * 0.3;
      }
    }
  }

  public getVisibleCount(): number {
    let n = 0;
    for (const a of this.actors) {
      if (a.rig.group.visible) n++;
    }
    return n;
  }

  public getTotalActors(): number {
    return this.actors.length;
  }
}
