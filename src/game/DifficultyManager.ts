export interface SpeedMilestone {
  distance: number;
  label: string;
}

const SPEED_MILESTONES: SpeedMilestone[] = [
  { distance: 500, label: 'SPEED UP · HUSTLE PACE!' },
  { distance: 1200, label: 'DANFO EXPRESS · PACE RISING!' },
  { distance: 2200, label: 'THIRD MAINLAND RUSH!' },
  { distance: 3500, label: 'EKO OVERDRIVE!' },
  { distance: 5000, label: 'TOP LAGOS VELOCITY!' },
];

export class DifficultyManager {
  private readonly baseSpeed = 23.0;
  private readonly maxSpeed = 48.0;

  public getSpeed(distance: number, speedBoostActive: boolean): number {
    // Smooth ease-out acceleration from energetic launch pace up to playable max cap
    const progress = Math.min(1, distance / 5200);
    const eased = 1 - Math.pow(1 - progress, 1.55);
    let speed = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * eased;
    if (speedBoostActive) {
      speed = Math.min(this.maxSpeed * 1.38, speed * 1.38);
    }
    return speed;
  }

  public getMinObstacleGap(speed: number): number {
    // Scales reaction window proportionally with velocity so fast runs stay fair
    return Math.max(19.5, speed * 0.88);
  }

  public getMovingTrafficChance(distance: number): number {
    return Math.min(0.72, 0.28 + (distance / 4200) * 0.44);
  }

  public getPatternComplexity(distance: number): number {
    return Math.min(1, distance / 3000);
  }

  public checkMilestone(prevDistance: number, currentDistance: number): SpeedMilestone | null {
    for (const m of SPEED_MILESTONES) {
      if (prevDistance < m.distance && currentDistance >= m.distance) {
        return m;
      }
    }
    return null;
  }
}
