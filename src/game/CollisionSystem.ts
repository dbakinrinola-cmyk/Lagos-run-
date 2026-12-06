import { Physics } from './Physics';
import { Player } from '../player/Player';
import { ActiveObstacle, ObstacleManager } from '../world/ObstacleManager';
import { ActiveVehicle, TrafficManager } from '../world/TrafficManager';

export interface CollisionOutcome {
  hitType: 'none' | 'minor' | 'major';
  isGraze?: boolean;
  grazeDir?: number; // -1 push left, +1 push right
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
      const upperBox = traffic.getUpperCabinAABB(v);
      const lowerBox = traffic.getAABB(v);
      // For sedans, split hull height (0.96) and narrower upper cabin so jumping over hoods is realistic
      const hullBox = upperBox ? { ...lowerBox, maxY: 0.96 } : lowerBox;

      // Check near miss when passing alongside a vehicle safely
      if (!v.nearMissAwarded && v.z > -1.2 && v.z < 1.2) {
        const lateralDist = Math.abs(playerX - v.x) - v.width * 0.5;
        if (lateralDist > 0.05 && lateralDist < 1.55 && pBox.maxY < lowerBox.maxY + 0.5) {
          v.nearMissAwarded = true;
          nearMissVehicle = v;
        }
      }

      const hitHull = Physics.intersects(pBox, hullBox);
      const hitCabin = upperBox ? Physics.intersects(pBox, upperBox) : false;

      if (hitHull || hitCabin) {
        if (invincible) {
          traffic.deactivate(v);
          return { hitType: 'none', nearMissVehicle, hitVehicle: v, hitObstacle: null };
        }

        const activeBox = hitCabin && upperBox ? upperBox : hullBox;
        const overlapLeft = pBox.maxX - activeBox.minX;
        const overlapRight = activeBox.maxX - pBox.minX;
        const lateralPen = Math.min(overlapLeft, overlapRight);

        // Glancing side-scrape graze while carving lanes: triggers dramatic stumble + pushback instead of unfair pixel-clip death
        if (lateralPen < 0.26 && Math.abs(playerX - v.x) > v.width * 0.34) {
          return {
            hitType: 'minor',
            isGraze: true,
            grazeDir: playerX < v.x ? -1 : 1,
            nearMissVehicle,
            hitVehicle: v,
            hitObstacle: null,
          };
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
