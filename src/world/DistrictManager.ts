import * as THREE from 'three';
import { DISTRICTS, DistrictId, DistrictSpec } from '../game/GameState';
import { SaveManager } from '../game/SaveManager';

export class DistrictManager {
  private saveManager: SaveManager;
  private startOffsetIndex = 0;
  private currentDistrictIndex = 0;
  private readonly districtLength = 450; // meters per district before seamless transition

  private currentSky = new THREE.Color(DISTRICTS[0].skyColor);
  private currentFog = new THREE.Color(DISTRICTS[0].fogColor);

  constructor(saveManager: SaveManager) {
    this.saveManager = saveManager;
  }

  public reset(startDistrictId: DistrictId): void {
    const idx = DISTRICTS.findIndex((d) => d.id === startDistrictId);
    this.startOffsetIndex = idx >= 0 ? idx : 0;
    this.currentDistrictIndex = this.startOffsetIndex;
    const spec = DISTRICTS[this.currentDistrictIndex];
    this.currentSky.setHex(spec.skyColor);
    this.currentFog.setHex(spec.fogColor);
  }

  public update(distance: number, dt: number, scene: THREE.Scene): { changed: boolean; spec: DistrictSpec } {
    const steps = Math.floor(distance / this.districtLength);
    const targetIdx = (this.startOffsetIndex + steps) % DISTRICTS.length;
    const changed = targetIdx !== this.currentDistrictIndex;
    this.currentDistrictIndex = targetIdx;

    const spec = DISTRICTS[this.currentDistrictIndex];
    if (changed) {
      this.unlockDistrict(spec.id);
    }

    // Smooth atmospheric color interpolation
    const targetSky = new THREE.Color(spec.skyColor);
    const targetFog = new THREE.Color(spec.fogColor);
    this.currentSky.lerp(targetSky, Math.min(1, dt * 1.4));
    this.currentFog.lerp(targetFog, Math.min(1, dt * 1.4));

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(this.currentSky);
    }
    if (scene.fog instanceof THREE.FogExp2 || scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(this.currentFog);
    }

    return { changed, spec };
  }

  public getCurrentSpec(): DistrictSpec {
    return DISTRICTS[this.currentDistrictIndex];
  }

  public getCurrentIndex(): number {
    return this.currentDistrictIndex;
  }

  public checkDistanceUnlocks(totalDistance: number): void {
    const data = this.saveManager.getData();
    const toUnlock = DISTRICTS.filter(
      (d) => totalDistance >= d.unlockDistance && !data.unlockedDistricts.includes(d.id),
    );
    if (toUnlock.length > 0) {
      this.saveManager.update((draft) => {
        toUnlock.forEach((d) => {
          if (!draft.unlockedDistricts.includes(d.id)) {
            draft.unlockedDistricts.push(d.id);
          }
        });
      });
    }
  }

  private unlockDistrict(id: DistrictId): void {
    const data = this.saveManager.getData();
    if (!data.unlockedDistricts.includes(id)) {
      this.saveManager.update((draft) => {
        if (!draft.unlockedDistricts.includes(id)) {
          draft.unlockedDistricts.push(id);
        }
      });
    }
  }
}
