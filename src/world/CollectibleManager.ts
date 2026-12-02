import * as THREE from 'three';
import { LANE_POSITIONS, Lane, PowerUpType } from '../game/GameState';
import { Physics } from '../game/Physics';
import { MaterialLibrary } from './MaterialLibrary';

interface CoinItem {
  active: boolean;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
}

interface PowerUpItem {
  active: boolean;
  type: PowerUpType;
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
}

interface BurstParticle {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const POWERUP_COLORS: Record<PowerUpType, number> = {
  magnet: 0xef4444,
  jetpack: 0xf97316,
  super_jump: 0x10b981,
  speed_boost: 0x3b82f6,
  shield: 0x06b6d4,
  double_coins: 0xfacc15,
};

export class CollectibleManager {
  private coins: CoinItem[] = [];
  private powerUps: PowerUpItem[] = [];
  private particles: BurstParticle[] = [];
  private spinPhase = 0;

  constructor(private parent: THREE.Group, private materials: MaterialLibrary) {
    // Pool 90 Nigerian-inspired gold coins
    const outerGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14);
    outerGeo.rotateX(Math.PI / 2);
    const innerRingGeo = new THREE.TorusGeometry(0.24, 0.04, 6, 14);
    const greenEmblemMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      metalness: 0.7,
      roughness: 0.25,
    });

    for (let i = 0; i < 90; i++) {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(outerGeo, this.materials.coinMaterial);
      const ring = new THREE.Mesh(innerRingGeo, greenEmblemMat);
      ring.position.z = 0.055;
      const ringBack = new THREE.Mesh(innerRingGeo, greenEmblemMat);
      ringBack.position.z = -0.055;
      g.add(disc, ring, ringBack);
      g.visible = false;
      this.parent.add(g);
      this.coins.push({ active: false, mesh: g, x: 0, y: 0.9, z: -150 });
    }

    // Pool 2 of each of the 6 power-ups
    const types: PowerUpType[] = [
      'magnet', 'jetpack', 'super_jump', 'speed_boost', 'shield', 'double_coins',
      'magnet', 'jetpack', 'super_jump', 'speed_boost', 'shield', 'double_coins',
    ];
    types.forEach((t) => {
      const g = this.buildPowerUpMesh(t);
      g.visible = false;
      this.parent.add(g);
      this.powerUps.push({ active: false, type: t, group: g, x: 0, y: 1.1, z: -150 });
    });

    // Pool 24 pickup particles
    const pGeo = new THREE.OctahedronGeometry(0.12, 0);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      );
      m.visible = false;
      this.parent.add(m);
      this.particles.push({ active: false, mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  private buildPowerUpMesh(type: PowerUpType): THREE.Group {
    const g = new THREE.Group();
    const color = POWERUP_COLORS[type];
    const mainMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.55,
    });
    const accentMat = this.materials.chromeMaterial;

    if (type === 'magnet') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.11, 8, 16, Math.PI), mainMat);
      arch.position.y = 0.05;
      const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), accentMat);
      tipL.position.set(-0.38, -0.1, 0);
      const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), accentMat);
      tipR.position.set(0.38, -0.1, 0);
      g.add(arch, tipL, tipR);
    } else if (type === 'jetpack') {
      const tL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 10), mainMat);
      tL.position.x = -0.18;
      const tR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 10), mainMat);
      tR.position.x = 0.18;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.22), accentMat);
      g.add(tL, tR, strap);
    } else if (type === 'super_jump') {
      const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), mainMat);
      bootL.position.set(-0.18, 0.12, 0);
      const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), mainMat);
      bootR.position.set(0.18, 0.12, 0);
      const spring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 14), accentMat);
      spring.rotation.x = Math.PI / 2;
      spring.position.y = -0.15;
      g.add(bootL, bootR, spring);
    } else if (type === 'speed_boost') {
      const bolt1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 4), mainMat);
      bolt1.position.y = 0.15;
      const bolt2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 4), mainMat);
      bolt2.rotation.x = Math.PI;
      bolt2.position.y = -0.15;
      g.add(bolt1, bolt2);
    } else if (type === 'shield') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), mainMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 18), accentMat);
      g.add(core, ring);
    } else {
      // double_coins
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 14), mainMat);
      c1.rotation.x = Math.PI / 2;
      c1.position.set(-0.14, 0.1, 0);
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 14), mainMat);
      c2.rotation.x = Math.PI / 2;
      c2.position.set(0.14, -0.1, 0.08);
      g.add(c1, c2);
    }

    // Glowing halo ring around every power-up
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.03, 6, 20),
      new THREE.MeshBasicMaterial({ color }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.45;
    g.add(halo);
    return g;
  }

  public spawnCoinTrail(lane: Lane, startZ: number, count: number, spacing = 2.6, arcHeight = 0): void {
    const x = LANE_POSITIONS[lane];
    let spawned = 0;
    for (const c of this.coins) {
      if (c.active) continue;
      const t = count > 1 ? spawned / (count - 1) : 0;
      const y = 0.9 + (arcHeight > 0 ? Math.sin(t * Math.PI) * arcHeight : 0);
      c.active = true;
      c.x = x;
      c.y = y;
      c.z = startZ - spawned * spacing;
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public spawnSkyTrail(startZ: number, count = 14): void {
    let spawned = 0;
    const laneChoices = [Lane.LEFT, Lane.MIDDLE, Lane.RIGHT];
    const lane = laneChoices[Math.floor(Math.random() * laneChoices.length)];
    const x = LANE_POSITIONS[lane];
    for (const c of this.coins) {
      if (c.active) continue;
      c.active = true;
      c.x = x;
      c.y = Physics.JETPACK_ALTITUDE + 0.8;
      c.z = startZ - spawned * 3.0;
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public spawnPowerUp(type: PowerUpType, lane: Lane, z: number): void {
    const item = this.powerUps.find((p) => !p.active && p.type === type);
    if (!item) return;
    item.active = true;
    item.x = LANE_POSITIONS[lane];
    item.y = 1.15;
    item.z = z;
    item.group.position.set(item.x, item.y, item.z);
    item.group.visible = true;
  }

  public spawnBurst(x: number, y: number, z: number, color = 0xfbbf24): void {
    let count = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0.42;
      p.mesh.position.set(x, y, z);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
      p.vx = (Math.random() - 0.5) * 7;
      p.vy = 2 + Math.random() * 5;
      p.vz = (Math.random() - 0.5) * 4;
      p.mesh.visible = true;
      count++;
      if (count >= 6) break;
    }
  }

  public update(
    dt: number,
    worldSpeed: number,
    playerX: number,
    playerY: number,
    magnetActive: boolean,
  ): { coinsCollected: number; powerUpsCollected: PowerUpType[] } {
    this.spinPhase += dt * 3.8;
    let coinsCollected = 0;
    const powerUpsCollected: PowerUpType[] = [];

    for (const c of this.coins) {
      if (!c.active) continue;
      c.z += worldSpeed * dt;

      if (magnetActive && c.z > -22 && c.z < 4) {
        c.x = Physics.damp(c.x, playerX, 11, dt);
        c.y = Physics.damp(c.y, playerY + 0.9, 11, dt);
        c.z = Physics.damp(c.z, 0, 7, dt);
      }

      c.mesh.position.set(c.x, c.y + Math.sin(this.spinPhase + c.z * 0.4) * 0.08, c.z);
      c.mesh.rotation.y = this.spinPhase;

      // Pickup distance check
      const dx = c.x - playerX;
      const dy = c.y - (playerY + 0.85);
      const dz = c.z;
      if (dx * dx + dy * dy + dz * dz < 1.35 * 1.35) {
        c.active = false;
        c.mesh.visible = false;
        coinsCollected += 1;
        this.spawnBurst(c.x, c.y, 0, 0xfbbf24);
      } else if (c.z > 10) {
        c.active = false;
        c.mesh.visible = false;
      }
    }

    for (const p of this.powerUps) {
      if (!p.active) continue;
      p.z += worldSpeed * dt;
      p.group.position.set(p.x, p.y + Math.sin(this.spinPhase * 0.8) * 0.16, p.z);
      p.group.rotation.y = this.spinPhase * 0.65;

      const dx = p.x - playerX;
      const dy = p.y - (playerY + 0.9);
      const dz = p.z;
      if (dx * dx + dy * dy + dz * dz < 1.45 * 1.45) {
        p.active = false;
        p.group.visible = false;
        powerUpsCollected.push(p.type);
        this.spawnBurst(p.x, p.y, 0, POWERUP_COLORS[p.type]);
      } else if (p.z > 10) {
        p.active = false;
        p.group.visible = false;
      }
    }

    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(pt.life / 0.42);
    }

    return { coinsCollected, powerUpsCollected };
  }

  public reset(): void {
    for (const c of this.coins) {
      c.active = false;
      c.mesh.visible = false;
    }
    for (const p of this.powerUps) {
      p.active = false;
      p.group.visible = false;
    }
    for (const pt of this.particles) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }
}
