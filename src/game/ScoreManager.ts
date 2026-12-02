export class ScoreManager {
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private bonusScore = 0;
  private nearMissCount = 0;
  private baseMultiplier = 1;

  public reset(baseMultiplier: number): void {
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.bonusScore = 0;
    this.nearMissCount = 0;
    this.baseMultiplier = baseMultiplier;
  }

  public update(deltaDist: number, speedBoostActive: boolean): void {
    this.distance += deltaDist;
    const mult = this.getEffectiveMultiplier(speedBoostActive);
    this.score = Math.floor(this.distance * 1.4 * mult + this.bonusScore);
  }

  public addCoin(doubleCoinsActive: boolean): number {
    const amount = doubleCoinsActive ? 2 : 1;
    this.runCoins += amount;
    this.bonusScore += amount * 15 * this.baseMultiplier;
    return amount;
  }

  public addNearMiss(speedBoostActive: boolean): number {
    this.nearMissCount += 1;
    const pts = 50 * this.getEffectiveMultiplier(speedBoostActive);
    this.bonusScore += pts;
    return pts;
  }

  public getEffectiveMultiplier(speedBoostActive: boolean): number {
    return this.baseMultiplier * (speedBoostActive ? 2 : 1);
  }

  public getDistance(): number {
    return this.distance;
  }

  public getScore(): number {
    return this.score;
  }

  public getRunCoins(): number {
    return this.runCoins;
  }

  public getNearMissCount(): number {
    return this.nearMissCount;
  }
}
