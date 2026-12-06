import * as THREE from 'three';
import { CharacterSpec } from '../game/GameState';
import { AABB } from '../game/Physics';
import { buildCharacterRig, RiggedCharacter } from './CharacterModel';
import { AnimationMode, PlayerAnimation } from './PlayerAnimation';
import { PlayerController } from './PlayerController';

interface DustPuff {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export class Player {
  public readonly group = new THREE.Group();
  public readonly controller = new PlayerController();
  public readonly animator = new PlayerAnimation();
  public rig: RiggedCharacter;
  private currentSpec: CharacterSpec;
  private contactShadow: THREE.Mesh;
  private dustPool: DustPuff[] = [];

  constructor(initialSpec: CharacterSpec) {
    this.currentSpec = initialSpec;
    this.rig = buildCharacterRig(initialSpec);
    this.group.add(this.rig.root);

    // Soft radial contact shadow on the road directly below player
    const shadowGeo = new THREE.CircleGeometry(0.68, 18);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;
    this.group.add(this.contactShadow);

    // Pooled footstep / landing dust puffs
    const dustGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(
        dustGeo,
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.55, depthWrite: false }),
      );
      m.visible = false;
      this.group.add(m);
      this.dustPool.push({ active: false, mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  private spawnDust(x: number, y: number, z: number, count = 2): void {
    let spawned = 0;
    for (const d of this.dustPool) {
      if (d.active) continue;
      d.active = true;
      d.life = 0.34;
      d.mesh.position.set(x + (Math.random() - 0.5) * 0.25, y + 0.08, z + 0.15);
      d.vx = (Math.random() - 0.5) * 1.4;
      d.vy = 0.8 + Math.random() * 1.1;
      d.vz = 2.5 + Math.random() * 2.5;
      d.mesh.scale.setScalar(0.8);
      d.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public triggerCoinCollect(): void {
    this.animator.triggerCoinCollect();
  }

  public triggerRecovery(): void {
    this.controller.triggerRecovery();
  }

  public setCharacter(spec: CharacterSpec): void {
    if (this.currentSpec.id === spec.id) return;
    this.currentSpec = spec;
    this.group.remove(this.rig.root);
    this.rig = buildCharacterRig(spec);
    this.group.add(this.rig.root);
  }

  public reset(): void {
    this.controller.reset();
    this.rig.root.position.set(0, 0, 0);
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.jetpackGroup.visible = false;
    this.rig.shieldBubble.visible = false;
    this.rig.speedAura.visible = false;
    for (const d of this.dustPool) {
      d.active = false;
      d.mesh.visible = false;
    }
  }

  public getAABB(): AABB {
    const halfW = 0.34;
    const halfD = 0.32;
    const height = this.controller.isSliding ? 0.78 : 1.72;
    return {
      minX: this.controller.x - halfW,
      maxX: this.controller.x + halfW,
      minY: this.controller.y,
      maxY: this.controller.y + height,
      minZ: -halfD,
      maxZ: halfD,
    };
  }

  public update(
    dt: number,
    isPlaying: boolean,
    speedFactor: number,
    jetpackActive: boolean,
    shieldActive: boolean,
    onFootstep?: (left: boolean) => void,
    speedBoostActive = false,
  ): void {
    const wasGrounded = this.controller.isGrounded;
    if (isPlaying) {
      this.controller.update(dt, jetpackActive);
      if (!wasGrounded && this.controller.isGrounded) {
        this.animator.triggerLandingImpact();
        this.spawnDust(this.controller.x, 0, 0, 4);
      }
    }

    this.rig.root.position.set(this.controller.x, this.controller.y, 0);
    // Smooth aerodynamic banking tilt when carving across lanes
    const laneDiff = this.controller.targetX - this.controller.x;
    const turnTilt = THREE.MathUtils.clamp(-laneDiff * 0.16, -0.3, 0.3);
    this.rig.root.rotation.z = turnTilt;

    this.rig.jetpackGroup.visible = jetpackActive;
    this.rig.shieldBubble.visible = shieldActive;
    this.rig.speedAura.visible = speedBoostActive;
    if (shieldActive) {
      this.rig.shieldBubble.rotation.y += dt * 1.8;
    }
    if (speedBoostActive) {
      this.rig.speedAura.rotation.z += dt * 6;
    }

    // Contact shadow tracks X and scales down with height
    this.contactShadow.position.x = this.controller.x;
    const shadowScale = Math.max(0.32, 1 - this.controller.y * 0.14);
    this.contactShadow.scale.setScalar(shadowScale);

    // Update footstep dust puffs
    for (const d of this.dustPool) {
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      const t = d.life / 0.34;
      d.mesh.scale.setScalar(0.5 + (1 - t) * 1.1);
      (d.mesh.material as THREE.MeshBasicMaterial).opacity = t * 0.5;
    }

    if (isPlaying && this.controller.isSliding && this.controller.isGrounded && Math.random() < 0.45) {
      this.spawnDust(this.controller.x, 0, 0.2, 1);
    }

    let animMode: AnimationMode = 'idle';
    if (!isPlaying && !this.controller.isCrashed) {
      animMode = 'idle';
    } else if (this.controller.isCrashed) {
      animMode = 'crash';
    } else if (jetpackActive) {
      animMode = 'jetpack';
    } else if (this.controller.stumbleTimer > 0) {
      animMode = 'stumble';
    } else if (this.controller.recoveryTimer > 0) {
      animMode = 'recovery';
    } else if (this.controller.isSliding) {
      animMode = 'slide';
    } else if (!this.controller.isGrounded) {
      animMode = 'jump';
    } else if (speedBoostActive || speedFactor > 0.25) {
      animMode = 'sprint';
    } else {
      animMode = 'run';
    }

    const dodgeBlend = this.controller.dodgeTimer > 0 ? Math.sin((this.controller.dodgeTimer / 0.28) * Math.PI) : 0;

    this.animator.update(this.rig, {
      mode: animMode,
      dt,
      speedFactor,
      velocityY: this.controller.velocityY,
      turnTilt,
      dodgeDir: this.controller.dodgeDir,
      dodgeBlend,
      onFootstep: (left) => {
        if (isPlaying && this.controller.isGrounded) {
          this.spawnDust(this.controller.x + (left ? -0.14 : 0.14), 0, 0.15, 1);
        }
        if (onFootstep) onFootstep(left);
      },
    });
  }
}
