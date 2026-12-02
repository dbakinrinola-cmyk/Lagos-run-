export class DifficultyManager {
  private readonly baseSpeed = 16.5;
  private readonly maxSpeed = 38.0;

  public getSpeed(distance: number, speedBoostActive: boolean): number {
    // Smooth logarithmic ramp so early gameplay feels crisp and high distances feel intense
    const progress = Math.min(1, distance / 4200);
    const eased = 1 - Math.pow(1 - progress, 1.6);
    let speed = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * eased;
    if (speedBoostActive) {
      speed *= 1.42;
    }
    return speed;
  }

  public getMinObstacleGap(speed: number): number {
    // Guarantees enough reaction time and landing space at any speed
    return Math.max(17, speed * 0.92);
  }

  public getMovingTrafficChance(distance: number): number {
    return Math.min(0.65, 0.22 + (distance / 3500) * 0.43);
  }

  public getPatternComplexity(distance: number): number {
    return Math.min(1, distance / 2500);
  }
}
