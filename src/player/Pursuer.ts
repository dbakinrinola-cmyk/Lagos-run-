import * as THREE from 'three';
import { CharacterSpec } from '../game/GameState';
import { Physics } from '../game/Physics';
import { buildCharacterRig } from './Player';
import { CharacterRig, PlayerAnimation } from './PlayerAnimation';

const PURSUER_SPEC: CharacterSpec = {
  id: 'tunde',
  name: 'Officer Bello',
  title: 'Lagos Traffic Marshall',
  neighbourhood: 'Oshodi',
  price: 0,
  specialName: 'Whistle Chase',
  specialDescription: 'Pursuer',
  specialPowerUp: 'speed_boost',
  skinColor: 0x5c341f,
  hairColor: 0x7f1d1d,
  hairStyle: 'cap',
  outfitPrimary: 0x991b1b,
  outfitSecondary: 0xfbbf24,
  shoeColor: 0x0f172a,
};

export class Pursuer {
  public readonly group = new THREE.Group();
  private rig: CharacterRig;
  private animator = new PlayerAnimation();

  // z = +5.8 is out behind camera; z = +2.2 is right behind player in frame!
  private currentZ = 6.2;
  private targetZ = 6.2;
  private currentX = 0;
  private dangerTimer = 0;
  private reactHop = 0;

  constructor() {
    this.rig = buildCharacterRig(PURSUER_SPEC, true);
    this.group.add(this.rig.root);
    this.reset();
  }

  public reset(): void {
    this.currentZ = 6.4;
    this.targetZ = 6.4;
    this.currentX = 0;
    this.dangerTimer = 0;
    this.reactHop = 0;
    this.group.visible = false;
  }

  public triggerStartChase(): void {
    // At the start of a run, Officer Bello chases right behind for 3.5 seconds before dropping back!
    this.currentZ = 2.6;
    this.targetZ = 2.6;
    this.dangerTimer = 3.2;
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

  public update(dt: number, playerX: number, isPlaying: boolean, speedFactor: number): void {
    if (isPlaying && this.dangerTimer > 0) {
      this.dangerTimer -= dt;
      if (this.dangerTimer <= 0) {
        this.targetZ = 6.4;
      } else {
        this.targetZ = 2.15;
      }
    }

    this.currentZ = Physics.damp(this.currentZ, this.targetZ, 4.5, dt);
    this.currentX = Physics.damp(this.currentX, playerX, 8, dt);

    if (this.reactHop > 0) {
      this.reactHop = Math.max(0, this.reactHop - dt);
    }
    const hopY = this.reactHop > 0 ? Math.sin((this.reactHop / 0.35) * Math.PI) * 0.45 : 0;

    this.group.visible = this.currentZ < 6.0;
    this.rig.root.position.set(this.currentX, hopY, this.currentZ);

    this.animator.update(this.rig, isPlaying ? 'run' : 'idle', dt, speedFactor);
  }
}
