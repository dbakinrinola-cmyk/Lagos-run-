import { LANE_POSITIONS } from '../game/GameState';
import { Physics } from './Physics';
import { Player } from '../player/Player';
import { ActiveObstacle, ObstacleManager } from '../world/ObstacleManager';
import { ActiveVehicle, TrafficManager } from '../world/TrafficManager';

export interface CollisionOutcome {
  hitType: 'none' | 'minor' | 'major';
  nearMissVehicle: ActiveVehicle | null;
  hitVehicle: ActiveVehicle | null;
  hitObstacle: ActiveObstacle | null;
}

export class CollisionSystem {
  public check(
    player: Player,
    traffic: TrafficManager,
    obstacles: ObstacleManager,
    invincible: boolean,
  ): CollisionOutcome {
    const pBox = player.getAABB();
    const playerX = player.controller.x;

    let nearMissVehicle: ActiveVehicle | null = null;

    for (const v of traffic.getActive()) {
      const vBox = traffic.getAABB(v);

      // Check near miss when passing alongside a vehicle safely
      if (!v.nearMissAwarded && v.z > -1.2 && v.z < 1.2) {
        const vx = LANE_POSITIONS[v.lane];
        const lateralDist = Math.abs(playerX - vx) - v.width * 0.5;
        if (lateralDist > 0.05 && lateralDist < 1.55 && pBox.maxY < vBox.maxY + 0.5) {
          v.nearMissAwarded = true;
          nearMissVehicle = v;
        }
      }

      if (Physics.intersects(pBox, vBox)) {
        if (invincible) {
          traffic.deactivate(v);
          return { hitType: 'none', nearMissVehicle, hitVehicle: v, hitObstacle: null };
        }
        return { hitType: 'major', nearMissVehicle, hitVehicle: v, hitObstacle: null };
      }
    }

    for (const o of obstacles.getActive()) {
      const oBox = obstacles.getAABB(o);
      if (Physics.intersects(pBox, oBox)) {
        if (invincible) {
          obstacles.deactivate(o);
          return { hitType: 'none', nearMissVehicle, hitVehicle: null, hitObstacle: o };
        }
        return {
          hitType: o.severity,
          nearMissVehicle,
          hitVehicle: null,
          hitObstacle: o,
        };
      }
    }

    return { hitType: 'none', nearMissVehicle, hitVehicle: null, hitObstacle: null };
  }
}
