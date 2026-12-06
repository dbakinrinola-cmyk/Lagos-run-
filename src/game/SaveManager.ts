import { CharacterId, DistrictId, GraphicsQuality } from './GameState';

export interface MissionProgress {
  id: string;
  title: string;
  description: string;
  type: 'coins_run' | 'coins_total' | 'distance_run' | 'jumps' | 'slides' | 'near_miss' | 'powerups' | 'districts';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  completed: boolean;
  claimed: boolean;
  scope: 'mission' | 'daily' | 'weekly';
}

export interface AchievementSpec {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface LeaderboardEntry {
  id: string;
  characterId: CharacterId;
  score: number;
  distance: number;
  coins: number;
  districtName: string;
  date: string;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  showControlHints: boolean;
}

export interface SaveData {
  coins: number;
  highScore: number;
  totalDistance: number;
  totalCoinsCollected: number;
  totalRuns: number;
  totalJumps: number;
  totalSlides: number;
  totalNearMisses: number;
  totalPowerUps: number;
  level: number;
  xp: number;
  missionsCompletedCount: number;
  unlockedCharacters: CharacterId[];
  selectedCharacter: CharacterId;
  unlockedDistricts: DistrictId[];
  selectedStartDistrict: DistrictId;
  missions: MissionProgress[];
  dailyDate: string;
  weeklyKey: string;
  achievements: AchievementSpec[];
  dailyRewardStreak: number;
  lastDailyRewardDate: string | null;
  leaderboard: LeaderboardEntry[];
  settings: GameSettings;
}

const STORAGE_KEY = 'lagos_run_save_v1';
const IDB_NAME = 'LagosRunDB';
const IDB_STORE = 'player_save';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(): string {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - jan1.getTime()) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function createInitialMissions(): MissionProgress[] {
  return [
    {
      id: 'm_coins_1',
      title: 'Street Hustle',
      description: 'Collect 40 coins in a single run',
      type: 'coins_run',
      target: 40,
      progress: 0,
      rewardCoins: 120,
      rewardXp: 80,
      completed: false,
      claimed: false,
      scope: 'mission',
    },
    {
      id: 'm_jump_1',
      title: 'Danfo Hurdler',
      description: 'Jump over 15 obstacles',
      type: 'jumps',
      target: 15,
      progress: 0,
      rewardCoins: 100,
      rewardXp: 70,
      completed: false,
      claimed: false,
      scope: 'mission',
    },
    {
      id: 'm_slide_1',
      title: 'Low Clearance',
      description: 'Slide under 8 barriers',
      type: 'slides',
      target: 8,
      progress: 0,
      rewardCoins: 110,
      rewardXp: 75,
      completed: false,
      claimed: false,
      scope: 'mission',
    },
    {
      id: 'd_daily_1',
      title: 'Daily Sprint',
      description: 'Run 600m in one Lagos trip',
      type: 'distance_run',
      target: 600,
      progress: 0,
      rewardCoins: 200,
      rewardXp: 150,
      completed: false,
      claimed: false,
      scope: 'daily',
    },
    {
      id: 'd_daily_2',
      title: 'Near Miss Daredevil',
      description: 'Dodge 5 vehicles with close near-misses',
      type: 'near_miss',
      target: 5,
      progress: 0,
      rewardCoins: 180,
      rewardXp: 120,
      completed: false,
      claimed: false,
      scope: 'daily',
    },
    {
      id: 'w_weekly_1',
      title: 'Lagos Explorer',
      description: 'Collect 500 coins across all runs this week',
      type: 'coins_total',
      target: 500,
      progress: 0,
      rewardCoins: 450,
      rewardXp: 350,
      completed: false,
      claimed: false,
      scope: 'weekly',
    },
    {
      id: 'w_weekly_2',
      title: 'Power Collector',
      description: 'Pick up 12 power-ups this week',
      type: 'powerups',
      target: 12,
      progress: 0,
      rewardCoins: 400,
      rewardXp: 300,
      completed: false,
      claimed: false,
      scope: 'weekly',
    },
  ];
}

function createInitialAchievements(): AchievementSpec[] {
  return [
    { id: 'ach_first_run', title: 'First Danfo Dodge', description: 'Complete your first run in Lagos', unlocked: false },
    { id: 'ach_500m', title: 'Mainland Sprinter', description: 'Travel 500m in a single run', unlocked: false },
    { id: 'ach_1500m', title: 'Third Mainland Legend', description: 'Travel 1,500m in a single run', unlocked: false },
    { id: 'ach_coins_500', title: 'Balogun Trader', description: 'Collect 500 total coins', unlocked: false },
    { id: 'ach_nearmiss_10', title: 'Okada Reflexes', description: 'Perform 10 career near-misses', unlocked: false },
    { id: 'ach_score_5000', title: 'Eko Star', description: 'Score 5,000 points in a single run', unlocked: false },
  ];
}

function detectDefaultGraphicsQuality(): GraphicsQuality {
  if (typeof navigator === 'undefined') return 'medium';
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile && cores <= 4) return 'low';
  if (isMobile) return 'medium';
  return 'high';
}

export function createDefaultSaveData(): SaveData {
  return {
    coins: 150,
    highScore: 0,
    totalDistance: 0,
    totalCoinsCollected: 0,
    totalRuns: 0,
    totalJumps: 0,
    totalSlides: 0,
    totalNearMisses: 0,
    totalPowerUps: 0,
    level: 1,
    xp: 0,
    missionsCompletedCount: 0,
    unlockedCharacters: ['tunde'],
    selectedCharacter: 'tunde',
    unlockedDistricts: ['ikeja'],
    selectedStartDistrict: 'ikeja',
    missions: createInitialMissions(),
    dailyDate: getTodayKey(),
    weeklyKey: getWeekKey(),
    achievements: createInitialAchievements(),
    dailyRewardStreak: 0,
    lastDailyRewardDate: null,
    leaderboard: [],
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.55,
      sfxVolume: 0.75,
      graphicsQuality: detectDefaultGraphicsQuality(),
      showControlHints: true,
    },
  };
}

export class SaveManager {
  private data: SaveData;
  private listeners = new Set<() => void>();

  constructor() {
    this.data = this.loadFromLocalStorage();
    this.refreshPeriodicChallenges();
    this.hydrateFromIndexedDB();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public getData(): SaveData {
    return this.data;
  }

  public getMultiplier(): number {
    return Math.min(10, 1 + Math.floor((this.data.level - 1) / 1));
  }

  public getXpForNextLevel(): number {
    return this.data.level * 250;
  }

  public update(mutator: (draft: SaveData) => void): void {
    mutator(this.data);
    this.checkLevelUp();
    this.persist();
    this.notify();
  }

  private checkLevelUp(): void {
    let needed = this.getXpForNextLevel();
    while (this.data.xp >= needed) {
      this.data.xp -= needed;
      this.data.level += 1;
      needed = this.getXpForNextLevel();
    }
  }

  private refreshPeriodicChallenges(): void {
    const today = getTodayKey();
    const week = getWeekKey();
    let changed = false;

    if (this.data.dailyDate !== today) {
      this.data.dailyDate = today;
      this.data.missions = this.data.missions.map((m) =>
        m.scope === 'daily' ? { ...m, progress: 0, completed: false, claimed: false } : m,
      );
      changed = true;
    }

    if (this.data.weeklyKey !== week) {
      this.data.weeklyKey = week;
      this.data.missions = this.data.missions.map((m) =>
        m.scope === 'weekly' ? { ...m, progress: 0, completed: false, claimed: false } : m,
      );
      changed = true;
    }

    if (changed) {
      this.persist();
    }
  }

  public canClaimDailyReward(): boolean {
    const today = getTodayKey();
    return this.data.lastDailyRewardDate !== today;
  }

  public claimDailyReward(): { day: number; coins: number } | null {
    if (!this.canClaimDailyReward()) return null;
    const rewards = [100, 150, 220, 300, 400, 550, 1000];
    const nextDay = (this.data.dailyRewardStreak % 7) + 1;
    const coinReward = rewards[nextDay - 1];
    this.update((d) => {
      d.dailyRewardStreak = nextDay;
      d.lastDailyRewardDate = getTodayKey();
      d.coins += coinReward;
      d.xp += 50;
    });
    return { day: nextDay, coins: coinReward };
  }

  public recordRun(params: {
    score: number;
    distance: number;
    coins: number;
    characterId: CharacterId;
    districtName: string;
    nearMisses: number;
  }): { isNewHighScore: boolean; xpEarned: number } {
    const xpEarned = Math.max(20, Math.round(params.distance * 0.15 + params.coins * 1.2));
    let isNewHighScore = false;

    this.update((d) => {
      if (params.score > d.highScore) {
        d.highScore = params.score;
        isNewHighScore = true;
      }
      d.coins += params.coins;
      d.totalCoinsCollected += params.coins;
      d.totalDistance += Math.round(params.distance);
      d.totalRuns += 1;
      d.xp += xpEarned;

      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        characterId: params.characterId,
        score: params.score,
        distance: Math.round(params.distance),
        coins: params.coins,
        districtName: params.districtName,
        date: getTodayKey(),
      };
      d.leaderboard = [...d.leaderboard, entry]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      // Update achievements
      const unlockAch = (id: string, condition: boolean) => {
        if (!condition) return;
        const a = d.achievements.find((item) => item.id === id);
        if (a && !a.unlocked) {
          a.unlocked = true;
          a.unlockedAt = getTodayKey();
        }
      };
      unlockAch('ach_first_run', d.totalRuns >= 1);
      unlockAch('ach_500m', params.distance >= 500);
      unlockAch('ach_1500m', params.distance >= 1500);
      unlockAch('ach_coins_500', d.totalCoinsCollected >= 500);
      unlockAch('ach_nearmiss_10', d.totalNearMisses >= 10);
      unlockAch('ach_score_5000', params.score >= 5000);
    });

    return { isNewHighScore, xpEarned };
  }

  public resetProgress(): void {
    const currentSettings = { ...this.data.settings };
    this.data = createDefaultSaveData();
    this.data.settings = currentSettings;
    this.persist();
    this.notify();
  }

  private loadFromLocalStorage(): SaveData {
    const fallback = createDefaultSaveData();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...fallback,
        ...parsed,
        unlockedCharacters: ['tunde'],
        selectedCharacter: 'tunde',
        settings: {
          ...fallback.settings,
          ...(parsed.settings || {}),
        },
        missions: parsed.missions?.length ? parsed.missions : fallback.missions,
        achievements: parsed.achievements?.length
          ? parsed.achievements.filter((a) => a.id !== 'ach_crew_3').length
            ? fallback.achievements.map((base) => parsed.achievements!.find((p) => p.id === base.id) || base)
            : fallback.achievements
          : fallback.achievements,
      };
    } catch {
      return fallback;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
    this.saveToIndexedDB(this.data);
  }

  private openDB(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private async saveToIndexedDB(data: SaveData): Promise<void> {
    const db = await this.openDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(JSON.parse(JSON.stringify(data)), 'current');
    } catch {
      // Ignore IDB errors
    } finally {
      db.close();
    }
  }

  private async hydrateFromIndexedDB(): Promise<void> {
    const db = await this.openDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('current');
      req.onsuccess = () => {
        const result = req.result as SaveData | undefined;
        if (result && result.totalRuns > this.data.totalRuns) {
          const fallback = createDefaultSaveData();
          this.data = {
            ...fallback,
            ...result,
            unlockedCharacters: ['tunde'],
            selectedCharacter: 'tunde',
            settings: { ...fallback.settings, ...(result.settings || {}) },
          };
          this.refreshPeriodicChallenges();
          this.notify();
        }
      };
    } catch {
      // Ignore
    } finally {
      db.close();
    }
  }
}
