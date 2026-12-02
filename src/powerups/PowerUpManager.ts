import { ActivePowerUpHUD, PowerUpType } from '../game/GameState';

interface PowerUpState {
  remaining: number;
  duration: number;
  label: string;
}

const POWERUP_DURATIONS: Record<PowerUpType, { duration: number; label: string }> = {
  magnet: { duration: 10, label: 'Coin Magnet' },
  jetpack: { duration: 7.5, label: 'Jetpack' },
  super_jump: { duration: 10, label: 'Super Jump' },
  speed_boost: { duration: 6.5, label: 'Speed Boost' },
  shield: { duration: 14, label: 'Shield' },
  double_coins: { duration: 12, label: '2x Coins' },
};

export class PowerUpManager {
  private active = new Map<PowerUpType, PowerUpState>();
  private specialCharge = 1.0;

  public reset(): void {
    this.active.clear();
    this.specialCharge = 1.0;
  }

  public activate(type: PowerUpType): void {
    const spec = POWERUP_DURATIONS[type];
    this.active.set(type, {
      remaining: spec.duration,
      duration: spec.duration,
      label: spec.label,
    });
  }

  public consumeShield(): boolean {
    if (this.active.has('shield')) {
      this.active.delete('shield');
      return true;
    }
    return false;
  }

  public isActive(type: PowerUpType): boolean {
    return this.active.has(type);
  }

  public addSpecialCharge(amount: number): void {
    this.specialCharge = Math.min(1, this.specialCharge + amount);
  }

  public canActivateSpecial(): boolean {
    return this.specialCharge >= 1.0;
  }

  public getSpecialCharge(): number {
    return this.specialCharge;
  }

  public triggerSpecial(type: PowerUpType): boolean {
    if (!this.canActivateSpecial()) return false;
    this.specialCharge = 0;
    this.activate(type);
    return true;
  }

  public update(dt: number): void {
    for (const [key, state] of this.active.entries()) {
      state.remaining -= dt;
      if (state.remaining <= 0) {
        this.active.delete(key);
      }
    }
    if (this.specialCharge < 1) {
      this.specialCharge = Math.min(1, this.specialCharge + dt * 0.045);
    }
  }

  public getHUDList(): ActivePowerUpHUD[] {
    const list: ActivePowerUpHUD[] = [];
    for (const [type, state] of this.active.entries()) {
      list.push({
        type,
        label: state.label,
        remaining: Math.max(0, state.remaining),
        duration: state.duration,
      });
    }
    return list;
  }
}
