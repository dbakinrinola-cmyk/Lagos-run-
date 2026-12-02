import { MissionProgress, SaveManager } from '../game/SaveManager';

export class MissionManager {
  private saveManager: SaveManager;
  private newlyCompletedThisRun: string[] = [];

  constructor(saveManager: SaveManager) {
    this.saveManager = saveManager;
  }

  public startRun(): void {
    this.newlyCompletedThisRun = [];
    // Reset per-run mission progress for incomplete single-run missions
    this.saveManager.update((d) => {
      d.missions.forEach((m) => {
        if (!m.completed && (m.type === 'coins_run' || m.type === 'distance_run')) {
          m.progress = 0;
        }
      });
    });
  }

  public reportEvent(
    type: 'coin' | 'jump' | 'slide' | 'near_miss' | 'powerup' | 'distance',
    value = 1,
  ): void {
    let changed = false;
    this.saveManager.update((d) => {
      if (type === 'jump') d.totalJumps += value;
      if (type === 'slide') d.totalSlides += value;
      if (type === 'near_miss') d.totalNearMisses += value;
      if (type === 'powerup') d.totalPowerUps += value;

      d.missions.forEach((m) => {
        if (m.completed) return;
        let matched = false;
        if (type === 'coin' && (m.type === 'coins_run' || m.type === 'coins_total')) {
          m.progress += value;
          matched = true;
        } else if (type === 'distance' && m.type === 'distance_run') {
          m.progress = Math.max(m.progress, Math.floor(value));
          matched = true;
        } else if (type === 'jump' && m.type === 'jumps') {
          m.progress += value;
          matched = true;
        } else if (type === 'slide' && m.type === 'slides') {
          m.progress += value;
          matched = true;
        } else if (type === 'near_miss' && m.type === 'near_miss') {
          m.progress += value;
          matched = true;
        } else if (type === 'powerup' && m.type === 'powerups') {
          m.progress += value;
          matched = true;
        }

        if (matched) {
          changed = true;
          if (m.progress >= m.target) {
            m.progress = m.target;
            m.completed = true;
            d.missionsCompletedCount += 1;
            this.newlyCompletedThisRun.push(m.title);
          }
        }
      });
    });
    void changed;
  }

  public claimMission(missionId: string): MissionProgress | null {
    let claimedMission: MissionProgress | null = null;
    this.saveManager.update((d) => {
      const m = d.missions.find((item) => item.id === missionId);
      if (m && m.completed && !m.claimed) {
        m.claimed = true;
        d.coins += m.rewardCoins;
        d.xp += m.rewardXp;
        claimedMission = { ...m };
      }
    });
    return claimedMission;
  }

  public getNewlyCompletedThisRun(): string[] {
    return [...this.newlyCompletedThisRun];
  }
}
