import * as THREE from 'three';
import { CharacterSpec, LANE_POSITIONS, Lane } from '../game/GameState';
import { Physics } from '../game/Physics';
import { ObstacleManager } from '../world/ObstacleManager';
import { TrafficManager } from '../world/TrafficManager';
import { buildCharacterRig, RiggedCharacter } from './CharacterModel';
import { AnimationMode, PlayerAnimation } from './PlayerAnimation';

const PURSUER_SPEC: CharacterSpec = {
  id: 'tunde',
  name: 'Officer Bello',
  title: 'LASTMA Enforcement Marshall',
  neighbourhood: 'Oshodi',
  price: 0,
  specialName: 'LASTMA Whistle Chase',
  specialDescription: 'Pursuer',
  specialPowerUp: 'speed_boost',
  skinColor: 0x5c341f,
  hairColor: 0x7f1d1d,
  hairStyle: 'cap',
  outfitPrimary: 0x881337,
  outfitSecondary: 0xfacc15,
  shoeColor: 0x0f172a,
};

export class Pursuer {
  public readonly group = new THREE.Group();
  private rig: RiggedCharacter;
  private animator = new PlayerAnimation();
  private contactShadow: THREE.Mesh;

  // z = +6.4 is behind camera; z = +2.15 is right behind player in frame
  private currentZ = 6.2;
  private targetZ = 6.2;
  private currentX = 0;
  private currentY = 0;
  private velY = 0;
  private slideTimer = 0;
  private dangerTimer = 0;
  private reactHop = 0;
  private strobeClock = 0;

  constructor() {
    this.rig = buildCharacterRig(PURSUER_SPEC, true);
    this.group.add(this.rig.root);

    const shadowGeo = new THREE.CircleGeometry(0.64, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadow = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    );
    this.contactShadow.position.y = 0.025;
    this.group.add(this.contactShadow);

    this.reset();
  }

  public reset(): void {
    this.currentZ = 6.4;
    this.targetZ = 6.4;
    this.currentX = 0;
    this.currentY = 0;
    this.velY = 0;
    this.slideTimer = 0;
    this.dangerTimer = 0;
    this.reactHop = 0;
    this.strobeClock = 0;
    this.group.visible = false;
  }

  public triggerStartChase(): void {
    this.currentZ = 2.6;
    this.targetZ = 2.6;
    this.dangerTimer = 3.5;
    this.group.visible = true;
  }

  public triggerStumbleChase(): void {
    this.dangerTimer = 8.5;
    this.targetZ = 2.15;
    this.group.visible = true;
  }

  public triggerNearMissReaction(): void {
    this.reactHop = 0.35;
    if (this.dangerTimer > 0) {
      this.dangerTimer = Math.max(this.dangerTimer, 4.5);
    }
  }

  public triggerCatch(): void {
    this.targetZ = 0.85;
    this.dangerTimer = 5;
    this.group.visible = true;
  }

  public pushBack(): void {
    this.dangerTimer = 0;
    this.targetZ = 6.4;
  }

  public isDangerous(): boolean {
    return this.dangerTimer > 0.2;
  }

  public getDangerLevel(): number {
    if (this.dangerTimer <= 0) return 0;
    return THREE.MathUtils.clamp((5.5 - this.currentZ) / 3.4, 0, 1);
  }

  private pickSafeChaseX(
    desiredX: number,
    traffic?: TrafficManager,
    obstacles?: ObstacleManager,
  ): number {
    if (!traffic && !obstacles) return desiredX;

    const vehicles = traffic ? traffic.getActive() : [];
    const obsList = obstacles ? obstacles.getActive() : [];
    const lookMinZ = this.currentZ - 9.4;
    const lookMaxZ = this.currentZ + 1.65;

    const isXBlocked = (testX: number): { blocked: boolean; clearanceZ: number } => {
      let minClearanceZ = 99;
      for (const v of vehicles) {
        if (v.z < lookMinZ || v.z > lookMaxZ) continue;
        if (Math.abs(v.x - testX) < v.width * 0.5 + 0.45) {
          minClearanceZ = Math.min(minClearanceZ, this.currentZ - v.z);
          return { blocked: true, clearanceZ: minClearanceZ };
        }
      }
      for (const o of obsList) {
        if (o.kind !== 'market_stall' && o.kind !== 'roadside_cart') continue;
        if (o.z < lookMinZ || o.z > lookMaxZ) continue;
        const ox = LANE_POSITIONS[o.lane];
        if (Math.abs(ox - testX) < o.width * 0.5 + 0.42) {
          minClearanceZ = Math.min(minClearanceZ, this.currentZ - o.z);
          return { blocked: true, clearanceZ: minClearanceZ };
        }
      }
      return { blocked: false, clearanceZ: 99 };
    };

    // If direct chase path to player is clear, pursue closely
    if (!isXBlocked(desiredX).blocked) {
      return desiredX;
    }

    // Evaluate all three Lagos road lanes and pick the clearest one closest to playerX
    let bestX = desiredX;
    let bestScore = -1e6;
    const lanes: Lane[] = [Lane.LEFT, Lane.MIDDLE, Lane.RIGHT];
    for (const lane of lanes) {
      const lx = LANE_POSITIONS[lane];
      const check = isXBlocked(lx);
      const score = (check.blocked ? -100 + check.clearanceZ * 5 : 100) - Math.abs(lx - desiredX) * 4;
      if (score > bestScore) {
        bestScore = score;
        bestX = lx;
      }
    }
    return bestX;
  }

  public update(
    dt: number,
    playerX: number,
    isPlaying: boolean,
    speedFactor: number,
    traffic?: TrafficManager,
    obstacles?: ObstacleManager,
    playerY = 0,
  ): void {
    if (isPlaying && this.dangerTimer > 0) {
      this.dangerTimer -= dt;
      if (this.dangerTimer <= 0) {
        this.targetZ = 6.4;
      } else {
        this.targetZ = 2.15;
      }
    }

    this.currentZ = Physics.damp(this.currentZ, this.targetZ, 4.5, dt);

    // Dynamic obstacle & traffic avoidance while maintaining pursuit pressure
    const targetX = isPlaying
      ? this.pickSafeChaseX(playerX, traffic, obstacles)
      : playerX;

    const prevX = this.currentX;
    this.currentX = Physics.damp(this.currentX, targetX, 11.5, dt);

    // Hurdle low obstacles or slide underneath overhead gantries in path
    if (isPlaying && obstacles && this.group.visible) {
      for (const o of obstacles.getActive()) {
        if (o.z < this.currentZ - 6.8 || o.z > this.currentZ + 0.75) continue;
        const ox = LANE_POSITIONS[o.lane];
        if (Math.abs(ox - this.currentX) > o.width * 0.5 + 0.45) continue;

        if (o.kind === 'overhead_gantry') {
          this.slideTimer = Math.max(this.slideTimer, 0.56);
        } else if (
          o.kind !== 'market_stall' &&
          o.kind !== 'roadside_cart' &&
          this.currentY <= 0.02 &&
          this.slideTimer <= 0
        ) {
          this.velY = 11.4;
          this.currentY = 0.02;
        }
      }
    }

    // Sympathetic leap if player super-jumps nearby, or settle jump arc
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }
    if (this.currentY > 0 || this.velY > 0) {
      this.velY -= 35 * dt;
      this.currentY += this.velY * dt;
      if (this.currentY <= 0) {
        this.currentY = 0;
        this.velY = 0;
      }
    } else if (isPlaying && playerY > 1.35 && this.currentZ < 3.4 && this.slideTimer <= 0 && Math.abs(playerX - this.currentX) < 0.7) {
      // Subtle chase hop when pursuing an airborne player
      this.reactHop = Math.max(this.reactHop, 0.25);
    }

    if (this.reactHop > 0) {
      this.reactHop = Math.max(0, this.reactHop - dt);
    }
    const hopY = this.reactHop > 0 ? Math.sin((this.reactHop / 0.35) * Math.PI) * 0.42 : 0;
    const totalY = this.currentY + hopY;

    this.group.visible = this.currentZ < 6.0;
    this.rig.root.position.set(this.currentX, totalY, this.currentZ);
    const turnTilt = THREE.MathUtils.clamp((prevX - this.currentX) * 2.6, -0.24, 0.24);
    this.rig.root.rotation.z = turnTilt;

    // Ground contact shadow shrinks realistically during jumps
    const shadowScale = THREE.MathUtils.clamp(1 - totalY * 0.24, 0.45, 1);
    this.contactShadow.position.set(this.currentX, 0.025, this.currentZ);
    this.contactShadow.scale.setScalar(shadowScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.4 * shadowScale;

    // Dual-tone LASTMA shoulder strobe tint when actively closing in
    if (this.rig.beaconLight) {
      this.strobeClock += dt * (this.dangerTimer > 0 ? 11 : 4);
      const beaconMat = this.rig.beaconLight.material as THREE.MeshStandardMaterial;
      if (Math.sin(this.strobeClock) > 0) {
        beaconMat.emissive.setHex(0xef4444);
      } else {
        beaconMat.emissive.setHex(0xf59e0b);
      }
    }

    const mode: AnimationMode = !isPlaying
      ? 'idle'
      : this.slideTimer > 0
        ? 'slide'
        : this.currentY > 0.08
          ? 'jump'
          : speedFactor > 0.55
            ? 'sprint'
            : 'run';

    const dx = targetX - this.currentX;
    const dodgeDir = Math.abs(dx) > 0.25 ? (dx < 0 ? -1 : 1) : 0;
    const dodgeBlend = THREE.MathUtils.clamp(Math.abs(dx) / 1.4, 0, 1);

    this.animator.update(this.rig, {
      mode,
      dt,
      speedFactor,
      velocityY: this.velY,
      turnTilt,
      dodgeDir,
      dodgeBlend,
    });
  }
}

