import * as THREE from 'three';
import { DistrictId, DistrictSpec, GraphicsQuality, Lane, PowerUpType } from '../game/GameState';
import { DifficultyManager } from '../game/DifficultyManager';
import { SaveManager } from '../game/SaveManager';
import { CollectibleManager } from './CollectibleManager';
import { DistrictManager } from './DistrictManager';
import { EnvironmentGenerator } from './EnvironmentGenerator';
import { MaterialLibrary } from './MaterialLibrary';
import { ObstacleKind, ObstacleManager } from './ObstacleManager';
import { RoadGenerator } from './RoadGenerator';
import { TrafficManager, VehicleType } from './TrafficManager';

const ALL_LANES: Lane[] = [Lane.LEFT, Lane.MIDDLE, Lane.RIGHT];
const POWERUP_LIST: PowerUpType[] = ['magnet', 'jetpack', 'super_jump', 'speed_boost', 'shield', 'double_coins'];

export class WorldManager {
  public readonly group = new THREE.Group();
  public readonly materials: MaterialLibrary;
  public readonly districts: DistrictManager;
  public readonly road: RoadGenerator;
  public readonly environment: EnvironmentGenerator;
  public readonly traffic: TrafficManager;
  public readonly obstacles: ObstacleManager;
  public readonly collectibles: CollectibleManager;

  private nextWaveDist = 28;
  private wavesSincePowerUp = 0;

  constructor(
    maxAnisotropy: number,
    saveManager: SaveManager,
    private difficulty: DifficultyManager,
  ) {
    this.materials = new MaterialLibrary(maxAnisotropy);
    this.districts = new DistrictManager(saveManager);
    this.road = new RoadGenerator(this.group, this.materials);
    this.environment = new EnvironmentGenerator(this.group, this.materials);
    this.traffic = new TrafficManager(this.group, this.materials);
    this.obstacles = new ObstacleManager(this.group, this.materials);
    this.collectibles = new CollectibleManager(this.group, this.materials);
  }

  public setQuality(q: GraphicsQuality): void {
    this.environment.setQuality(q);
  }

  public reset(startDistrict: DistrictId, scene: THREE.Scene): DistrictSpec {
    this.districts.reset(startDistrict);
    const spec = this.districts.getCurrentSpec();
    scene.background = new THREE.Color(spec.skyColor);
    if (scene.fog instanceof THREE.FogExp2 || scene.fog instanceof THREE.Fog) {
      scene.fog.color.setHex(spec.fogColor);
    }
    this.road.reset(spec);
    this.environment.reset(spec);
    this.traffic.reset();
    this.obstacles.reset();
    this.collectibles.reset();
    this.nextWaveDist = 26;
    this.wavesSincePowerUp = 0;
    return spec;
  }

  public update(
    dt: number,
    worldSpeed: number,
    totalDistance: number,
    elapsed: number,
    scene: THREE.Scene,
    isPlaying: boolean,
  ): { districtChanged: boolean; spec: DistrictSpec } {
    const deltaZ = isPlaying ? worldSpeed * dt : 0;
    const { changed, spec } = this.districts.update(totalDistance, dt, scene);

    if (isPlaying) {
      this.road.update(deltaZ, spec);
      this.environment.update(deltaZ, spec, elapsed);
      this.traffic.update(dt, worldSpeed);
      this.obstacles.update(dt, worldSpeed);

      this.nextWaveDist -= deltaZ;
      if (this.nextWaveDist <= 0) {
        this.spawnPlayableWave(totalDistance, worldSpeed);
        this.nextWaveDist = this.difficulty.getMinObstacleGap(worldSpeed) + Math.random() * 10;
      }
    }

    return { districtChanged: changed, spec };
  }

  private spawnPlayableWave(distance: number, speed: number): void {
    const spawnZ = -132;
    const shuffled = [...ALL_LANES].sort(() => Math.random() - 0.5);
    // Guarantee lane `shuffled[0]` is always passable (either completely open or jump/slide hazard)
    const freeLane = shuffled[0];
    const laneB = shuffled[1];
    const laneC = shuffled[2];

    const complexity = this.difficulty.getPatternComplexity(distance);
    const movingChance = this.difficulty.getMovingTrafficChance(distance);

    const pickVehicle = (): VehicleType => {
      const r = Math.random();
      if (r < movingChance) {
        const movers: VehicleType[] = ['danfo_moving', 'keke', 'car', 'motorcycle'];
        return movers[Math.floor(Math.random() * movers.length)];
      }
      return Math.random() < 0.55 ? 'danfo_parked' : 'keke';
    };

    const spec = this.districts.getCurrentSpec();
    const pickJumpable = (): ObstacleKind => {
      if (spec.hasRailway && Math.random() < 0.45) {
        return 'railway_barrier';
      }
      const list: ObstacleKind[] = ['barricade', 'cones', 'construction', 'pothole', 'roadside_cart'];
      return list[Math.floor(Math.random() * list.length)];
    };

    // Place main blocker in laneB
    if (Math.random() < 0.62) {
      this.traffic.spawn(pickVehicle(), laneB, spawnZ, 0.85 + complexity * 0.35);
    } else {
      const kind: ObstacleKind = Math.random() < 0.4 ? 'market_stall' : pickJumpable();
      const obs = this.obstacles.spawn(kind, laneB, spawnZ);
      if (obs && obs.severity === 'minor' && Math.random() < 0.55) {
        this.collectibles.spawnCoinTrail(laneB, spawnZ + 3, 5, 1.5, 1.45);
      }
    }

    // Place second hazard in laneC based on difficulty
    if (Math.random() < 0.45 + complexity * 0.4) {
      if (Math.random() < 0.48) {
        this.traffic.spawn(pickVehicle(), laneC, spawnZ - 3, 0.85 + complexity * 0.35);
      } else {
        const kind: ObstacleKind = Math.random() < 0.45 ? 'overhead_gantry' : pickJumpable();
        this.obstacles.spawn(kind, laneC, spawnZ);
      }
    }

    // Either keep freeLane open with coins OR place an overhead gantry / low barricade with jump arc coins
    const freeRoll = Math.random();
    if (freeRoll < 0.22 && distance > 120) {
      // Slide-under overhead gantry in the path + coins right under it!
      this.obstacles.spawn('overhead_gantry', freeLane, spawnZ);
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3, 5, 2.2, 0);
    } else if (freeRoll < 0.42 && distance > 60) {
      // Jumpable low barrier with guiding coin arc!
      this.obstacles.spawn(pickJumpable(), freeLane, spawnZ);
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3.5, 5, 1.75, 1.65);
    } else {
      // Wide-open lane with a clean coin trail
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 4, 5 + Math.floor(Math.random() * 4), 2.4, 0);
    }

    // Spawn power-ups periodically on the safe lane
    this.wavesSincePowerUp += 1;
    if (this.wavesSincePowerUp >= 5 && Math.random() < 0.45) {
      this.wavesSincePowerUp = 0;
      const type = POWERUP_LIST[Math.floor(Math.random() * POWERUP_LIST.length)];
      this.collectibles.spawnPowerUp(type, freeLane, spawnZ - 11);
    }

    void speed;
  }

  public dispose(): void {
    this.materials.dispose();
  }
}
