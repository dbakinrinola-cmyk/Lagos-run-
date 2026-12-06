import * as THREE from 'three';
import { DistrictId, DistrictSpec, GraphicsQuality, Lane, PowerUpType } from '../game/GameState';
import { DifficultyManager } from '../game/DifficultyManager';
import { SaveManager } from '../game/SaveManager';
import { CollectibleManager } from './CollectibleManager';
import { DistrictManager } from './DistrictManager';
import { EnvironmentGenerator } from './EnvironmentGenerator';
import { LagosCrowdManager } from './LagosCrowdManager';
import { MaterialLibrary } from './MaterialLibrary';
import { ObstacleKind, ObstacleManager } from './ObstacleManager';
import { RoadGenerator } from './RoadGenerator';
import { SkyAtmosphere } from './SkyAtmosphere';
import { TrafficManager, VehicleType } from './TrafficManager';

const ALL_LANES: Lane[] = [Lane.LEFT, Lane.MIDDLE, Lane.RIGHT];
const POWERUP_LIST: PowerUpType[] = ['magnet', 'jetpack', 'super_jump', 'speed_boost', 'shield', 'double_coins'];

export class WorldManager {
  public readonly group = new THREE.Group();
  public readonly materials: MaterialLibrary;
  public readonly districts: DistrictManager;
  public readonly sky: SkyAtmosphere;
  public readonly road: RoadGenerator;
  public readonly environment: EnvironmentGenerator;
  public readonly traffic: TrafficManager;
  public readonly obstacles: ObstacleManager;
  public readonly collectibles: CollectibleManager;
  public readonly crowd: LagosCrowdManager;

  private nextWaveDist = 28;
  private wavesSincePowerUp = 0;

  constructor(
    maxAnisotropy: number,
    saveManager: SaveManager,
    private difficulty: DifficultyManager,
  ) {
    this.materials = new MaterialLibrary(maxAnisotropy);
    this.districts = new DistrictManager(saveManager);
    this.sky = new SkyAtmosphere();
    this.group.add(this.sky.group);
    this.road = new RoadGenerator(this.group, this.materials);
    this.environment = new EnvironmentGenerator(this.group, this.materials);
    this.traffic = new TrafficManager(this.group, this.materials);
    this.obstacles = new ObstacleManager(this.group, this.materials);
    this.collectibles = new CollectibleManager(this.group, this.materials);
    this.crowd = new LagosCrowdManager(this.group, this.materials);
  }

  public setQuality(q: GraphicsQuality): void {
    this.environment.setQuality(q);
    this.crowd.setQuality(q);
  }

  public reset(startDistrict: DistrictId, scene: THREE.Scene): DistrictSpec {
    this.districts.reset(startDistrict);
    const spec = this.districts.getCurrentSpec();
    this.sky.reset(spec, scene);
    this.road.reset(spec);
    this.environment.reset(spec);
    this.traffic.reset();
    this.obstacles.reset();
    this.collectibles.reset();
    this.crowd.reset(spec);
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
    playerX = 0,
  ): { districtChanged: boolean; spec: DistrictSpec } {
    const deltaZ = isPlaying ? worldSpeed * dt : 0;
    const { changed, spec } = this.districts.update(totalDistance, dt, scene);
    this.sky.update(dt, elapsed, spec, scene);
    this.crowd.update(deltaZ, dt, elapsed, spec, playerX);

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
    // Guarantee lane `shuffled[0]` is always passable (either completely open or clean jump/slide hazard)
    const freeLane = shuffled[0];
    const laneB = shuffled[1];
    const laneC = shuffled[2];

    const complexity = this.difficulty.getPatternComplexity(distance);
    const movingChance = this.difficulty.getMovingTrafficChance(distance);
    const spec = this.districts.getCurrentSpec();

    const pickVehicle = (): VehicleType => {
      const r = Math.random();
      if (r < movingChance) {
        const movers: VehicleType[] = spec.hasBridgeWater
          ? ['danfo_moving', 'lastma_van', 'car', 'motorcycle', 'shuttle_coaster', 'danfo_moving']
          : spec.hasMarketStalls
            ? ['danfo_korope', 'keke', 'danfo_moving', 'motorcycle', 'lastma_van', 'car']
            : ['danfo_moving', 'danfo_korope', 'shuttle_coaster', 'lastma_van', 'keke', 'car', 'motorcycle'];
        return movers[Math.floor(Math.random() * movers.length)];
      }
      const slowRoll = Math.random();
      if (slowRoll < 0.42) return 'danfo_parked';
      if (slowRoll < 0.68) return 'danfo_korope';
      if (slowRoll < 0.82) return 'lastma_van';
      return 'keke';
    };

    const pickJumpable = (): ObstacleKind => {
      if (spec.hasRailway && Math.random() < 0.45) {
        return 'railway_barrier';
      }
      if (spec.hasMarketStalls && Math.random() < 0.42) {
        return 'roadside_cart';
      }
      if (spec.hasOverheadBridge && Math.random() < 0.45) {
        return Math.random() < 0.5 ? 'construction' : 'cones';
      }
      const list: ObstacleKind[] = ['barricade', 'cones', 'construction', 'pothole', 'roadside_cart'];
      return list[Math.floor(Math.random() * list.length)];
    };

    const speedScale = 0.9 + complexity * 0.42;

    // District-authentic challenge archetypes (always keeping freeLane cleanly navigable)
    const challengeRoll = Math.random();

    if (spec.hasBridgeWater && challengeRoll < 0.36 && distance > 180) {
      // High-speed bridge convoy: two lanes occupied by moving vehicles, third lane clear or jumpable Korope
      this.traffic.spawn(pickVehicle(), laneB, spawnZ, speedScale);
      this.traffic.spawn(pickVehicle(), laneC, spawnZ - 6, speedScale * 0.95);
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 4, 6, 2.3, 0);
    } else if (spec.hasMarketStalls && challengeRoll < 0.4 && distance > 120) {
      // Bustling market street squeeze: market stall / vendor cart + parked Danfo leaving one corridor
      this.obstacles.spawn(Math.random() < 0.6 ? 'market_stall' : 'roadside_cart', laneB, spawnZ);
      this.traffic.spawn(Math.random() < 0.5 ? 'danfo_parked' : 'keke', laneC, spawnZ - 2, speedScale * 0.85);
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3, 5, 2.2, 0);
    } else if (challengeRoll < 0.25 && distance > 240) {
      // Construction narrow passage: two lanes blocked by roadworks/barriers, one clean escape lane
      this.obstacles.spawn('construction', laneB, spawnZ);
      this.obstacles.spawn(Math.random() < 0.5 ? 'cones' : 'barricade', laneC, spawnZ);
      this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3.5, 6, 2.2, 0);
    } else {
      // Standard mixed Lagos street wave
      if (Math.random() < 0.66) {
        this.traffic.spawn(pickVehicle(), laneB, spawnZ, speedScale);
      } else {
        const kind: ObstacleKind = Math.random() < 0.4 ? 'market_stall' : pickJumpable();
        const obs = this.obstacles.spawn(kind, laneB, spawnZ);
        if (obs && obs.severity === 'minor' && Math.random() < 0.55) {
          this.collectibles.spawnCoinTrail(laneB, spawnZ + 3, 5, 1.5, 1.45);
        }
      }

      if (Math.random() < 0.48 + complexity * 0.42) {
        if (Math.random() < 0.54) {
          this.traffic.spawn(pickVehicle(), laneC, spawnZ - 4, speedScale);
        } else {
          const kind: ObstacleKind = Math.random() < 0.42 ? 'overhead_gantry' : pickJumpable();
          this.obstacles.spawn(kind, laneC, spawnZ);
        }
      }

      const freeRoll = Math.random();
      if (freeRoll < 0.14 && distance > 180) {
        const korope = this.traffic.spawn('danfo_korope', freeLane, spawnZ, 0.82 + complexity * 0.22);
        if (korope) {
          this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3.5, 5, 1.65, 2.35);
        } else {
          this.collectibles.spawnCoinTrail(freeLane, spawnZ + 4, 5, 2.4, 0);
        }
      } else if (freeRoll < 0.3 && distance > 120) {
        this.obstacles.spawn('overhead_gantry', freeLane, spawnZ);
        this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3, 5, 2.2, 0);
      } else if (freeRoll < 0.48 && distance > 60) {
        this.obstacles.spawn(pickJumpable(), freeLane, spawnZ);
        this.collectibles.spawnCoinTrail(freeLane, spawnZ + 3.5, 5, 1.75, 1.65);
      } else {
        this.collectibles.spawnCoinTrail(freeLane, spawnZ + 4, 5 + Math.floor(Math.random() * 4), 2.4, 0);
      }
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
    this.sky.dispose();
    this.materials.dispose();
  }
}
