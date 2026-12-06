export enum GamePhase {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
}

export enum Lane {
  LEFT = -1,
  MIDDLE = 0,
  RIGHT = 1,
}

export const LANE_WIDTH = 2.6;
export const LANE_POSITIONS: Record<Lane, number> = {
  [Lane.LEFT]: -LANE_WIDTH,
  [Lane.MIDDLE]: 0,
  [Lane.RIGHT]: LANE_WIDTH,
};

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type PowerUpType =
  | 'magnet'
  | 'jetpack'
  | 'super_jump'
  | 'speed_boost'
  | 'shield'
  | 'double_coins';

export type CharacterId = 'tunde';

export type DistrictId =
  | 'ikeja'
  | 'computer_village'
  | 'oshodi'
  | 'ikorodu_road'
  | 'yaba'
  | 'surulere'
  | 'agege'
  | 'third_mainland'
  | 'balogun_market'
  | 'lagos_island'
  | 'marina'
  | 'victoria_island'
  | 'lekki'
  | 'eko_atlantic';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  title: string;
  neighbourhood: string;
  price: number;
  unlockMissionRequirement?: number;
  unlockDistanceRequirement?: number;
  specialName: string;
  specialDescription: string;
  specialPowerUp: PowerUpType;
  skinColor: number;
  hairColor: number;
  hairStyle: 'fade' | 'bantu' | 'cap' | 'hijab' | 'locs' | 'crown';
  outfitPrimary: number;
  outfitSecondary: number;
  shoeColor: number;
  hasGlasses?: boolean;
  hasVisor?: boolean;
}

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'tunde',
    name: 'Tunde',
    title: 'Yaba Street Sprinter',
    neighbourhood: 'Yaba',
    price: 0,
    specialName: 'Agbero Dash',
    specialDescription: 'Triggers a temporary Shield & surge burst.',
    specialPowerUp: 'shield',
    skinColor: 0x6b3e26,
    hairColor: 0x16161a,
    hairStyle: 'fade',
    outfitPrimary: 0x10b981,
    outfitSecondary: 0xf8fafc,
    shoeColor: 0xf97316,
  },
];

export interface DistrictSpec {
  id: DistrictId;
  name: string;
  subtitle: string;
  skyColor: number;
  fogColor: number;
  roadColor: number;
  sidewalkColor: number;
  buildingPalette: number[];
  accentColor: number;
  hasRailway?: boolean;
  hasBridgeWater?: boolean;
  hasOverheadBridge?: boolean;
  hasTechStalls?: boolean;
  hasMarketStalls?: boolean;
  hasCivicFlags?: boolean;
  hasStadiumLights?: boolean;
  hasFuturisticTowers?: boolean;
  musicBaseHz: number;
  unlockDistance: number;
}

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'ikeja',
    name: 'Ikeja & Allen Avenue',
    subtitle: 'Civic Hub & Bustling Commercial strip',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    roadColor: 0x2b303a,
    sidewalkColor: 0xcbd5e1,
    buildingPalette: [0xfef08a, 0xfdba74, 0x93c5fd, 0xfca5a5, 0xe2e8f0],
    accentColor: 0xf59e0b,
    hasOverheadBridge: true,
    hasCivicFlags: true,
    musicBaseHz: 220,
    unlockDistance: 0,
  },
  {
    id: 'computer_village',
    name: 'Computer Village',
    subtitle: 'Otigba Tech Alley & Phone Hubs',
    skyColor: 0x93c5fd,
    fogColor: 0xdbeafe,
    roadColor: 0x262932,
    sidewalkColor: 0xd6d3d1,
    buildingPalette: [0x60a5fa, 0x38bdf8, 0xfbbf24, 0xf8fafc, 0xfb923c],
    accentColor: 0x0284c7,
    hasTechStalls: true,
    hasMarketStalls: true,
    musicBaseHz: 246.94,
    unlockDistance: 350,
  },
  {
    id: 'oshodi',
    name: 'Oshodi',
    subtitle: 'Bustling Transit & Danfo Interchange',
    skyColor: 0xfde68a,
    fogColor: 0xfef3c7,
    roadColor: 0x292524,
    sidewalkColor: 0xd97706,
    buildingPalette: [0xfacc15, 0xfb923c, 0xef4444, 0x4ade80, 0xfef9c3],
    accentColor: 0xea580c,
    hasOverheadBridge: true,
    hasMarketStalls: true,
    musicBaseHz: 196,
    unlockDistance: 750,
  },
  {
    id: 'ikorodu_road',
    name: 'Ikorodu Road',
    subtitle: 'BRT Express Corridor & Flyovers',
    skyColor: 0x7dd3fc,
    fogColor: 0xe0f2fe,
    roadColor: 0x222730,
    sidewalkColor: 0xd1d5db,
    buildingPalette: [0x38bdf8, 0xfbbf24, 0xe2e8f0, 0xfb923c, 0x60a5fa],
    accentColor: 0x0284c7,
    hasOverheadBridge: true,
    hasCivicFlags: true,
    musicBaseHz: 233.08,
    unlockDistance: 1150,
  },
  {
    id: 'yaba',
    name: 'Yaba',
    subtitle: 'Campus Boulevard & Rail Crossing',
    skyColor: 0x86efac,
    fogColor: 0xdcfce7,
    roadColor: 0x2f353b,
    sidewalkColor: 0xd4a373,
    buildingPalette: [0xf4a261, 0xe76f51, 0xe9c46a, 0x2a9d8f, 0xfefae0],
    accentColor: 0x10b981,
    hasRailway: true,
    hasCivicFlags: true,
    musicBaseHz: 246.94,
    unlockDistance: 1550,
  },
  {
    id: 'surulere',
    name: 'Surulere',
    subtitle: 'National Stadium & Adeniran Ogunsanya',
    skyColor: 0xfed7aa,
    fogColor: 0xffedd5,
    roadColor: 0x27272a,
    sidewalkColor: 0xd4d4d8,
    buildingPalette: [0x22c55e, 0xfacc15, 0xf97316, 0xe4e4e7, 0x3b82f6],
    accentColor: 0x16a34a,
    hasStadiumLights: true,
    hasCivicFlags: true,
    musicBaseHz: 220,
    unlockDistance: 1950,
  },
  {
    id: 'agege',
    name: 'Agege',
    subtitle: 'Rail Junction & Street Bakeries',
    skyColor: 0xfcd34d,
    fogColor: 0xfef08a,
    roadColor: 0x292524,
    sidewalkColor: 0xc2956e,
    buildingPalette: [0xea580c, 0xd97706, 0xfef08a, 0xa8a29e, 0xfb7185],
    accentColor: 0xd97706,
    hasRailway: true,
    hasMarketStalls: true,
    musicBaseHz: 196,
    unlockDistance: 2350,
  },
  {
    id: 'third_mainland',
    name: 'Third Mainland Bridge',
    subtitle: '11.8km Lagoon Express Crossing',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    roadColor: 0x283244,
    sidewalkColor: 0xe2e8f0,
    buildingPalette: [0xfef3c7, 0x38bdf8, 0x2dd4bf, 0xe2e8f0],
    accentColor: 0x0284c7,
    hasBridgeWater: true,
    hasCivicFlags: true,
    musicBaseHz: 261.63,
    unlockDistance: 2750,
  },
  {
    id: 'balogun_market',
    name: 'Balogun Market',
    subtitle: 'Vibrant Textile & Traders Alley',
    skyColor: 0xfdba74,
    fogColor: 0xfef3c7,
    roadColor: 0x2e2a28,
    sidewalkColor: 0xe7d3b4,
    buildingPalette: [0xfb7185, 0xfbbf24, 0x34d399, 0x0ea5e9, 0xfde047],
    accentColor: 0xe11d48,
    hasTechStalls: true,
    hasMarketStalls: true,
    musicBaseHz: 277.18,
    unlockDistance: 3150,
  },
  {
    id: 'lagos_island',
    name: 'Lagos Island',
    subtitle: 'Broad Street & Heritage Plaza',
    skyColor: 0x67e8f9,
    fogColor: 0xcffafe,
    roadColor: 0x334155,
    sidewalkColor: 0xe2e8f0,
    buildingPalette: [0xfb7185, 0xfbbf24, 0x34d399, 0x94a3b8, 0xfde047],
    accentColor: 0xe11d48,
    hasTechStalls: true,
    hasCivicFlags: true,
    musicBaseHz: 261.63,
    unlockDistance: 3550,
  },
  {
    id: 'marina',
    name: 'Marina Waterfront',
    subtitle: 'Lagoon Promenade & Civic Skyline',
    skyColor: 0x38bdf8,
    fogColor: 0xcffafe,
    roadColor: 0x1e293b,
    sidewalkColor: 0xf1f5f9,
    buildingPalette: [0x0ea5e9, 0x2dd4bf, 0xfbbf24, 0xe2e8f0, 0x64748b],
    accentColor: 0x0284c7,
    hasBridgeWater: true,
    hasFuturisticTowers: true,
    hasCivicFlags: true,
    musicBaseHz: 293.66,
    unlockDistance: 3950,
  },
  {
    id: 'victoria_island',
    name: 'Victoria Island',
    subtitle: 'Adeola Odeku Towers & Glass Plaza',
    skyColor: 0x38bdf8,
    fogColor: 0xe0f2fe,
    roadColor: 0x1e293b,
    sidewalkColor: 0xf1f5f9,
    buildingPalette: [0x0ea5e9, 0x14b8a6, 0x64748b, 0x94a3b8, 0xe2e8f0],
    accentColor: 0x0ea5e9,
    hasFuturisticTowers: true,
    hasCivicFlags: true,
    musicBaseHz: 293.66,
    unlockDistance: 4350,
  },
  {
    id: 'lekki',
    name: 'Lekki Link Bridge',
    subtitle: 'Ikoyi Cable Bridge & Lagoon',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    roadColor: 0x334155,
    sidewalkColor: 0xf8fafc,
    buildingPalette: [0xfef3c7, 0x38bdf8, 0x2dd4bf, 0xfdba74],
    accentColor: 0x0d9488,
    hasBridgeWater: true,
    hasCivicFlags: true,
    musicBaseHz: 246.94,
    unlockDistance: 4750,
  },
  {
    id: 'eko_atlantic',
    name: 'Eko Atlantic',
    subtitle: 'Coastal Skyline Boulevard',
    skyColor: 0x0ea5e9,
    fogColor: 0xbae6fd,
    roadColor: 0x0f172a,
    sidewalkColor: 0xe2e8f0,
    buildingPalette: [0x2dd4bf, 0x38bdf8, 0xfbbf24, 0xf8fafc, 0x818cf8],
    accentColor: 0x14b8a6,
    hasBridgeWater: true,
    hasFuturisticTowers: true,
    hasCivicFlags: true,
    musicBaseHz: 329.63,
    unlockDistance: 5200,
  },
];

export interface ActivePowerUpHUD {
  type: PowerUpType;
  label: string;
  remaining: number;
  duration: number;
}

export interface HUDSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  coins: number;
  distance: number;
  multiplier: number;
  districtName: string;
  districtSubtitle: string;
  districtIndex: number;
  speedKmh: number;
  activePowerUps: ActivePowerUpHUD[];
  specialCharge: number; // 0 to 1
  specialReady: boolean;
  pursuerDanger: number; // 0 (safe) to 1 (right behind player)
  bannerMessage: string | null;
  runMissionsCompleted: string[];
  nearMissCount: number;
  wasNewHighScore: boolean;
  xpEarned: number;
}

export const INITIAL_HUD_SNAPSHOT: HUDSnapshot = {
  phase: GamePhase.MENU,
  score: 0,
  highScore: 0,
  coins: 0,
  distance: 0,
  multiplier: 1,
  districtName: DISTRICTS[0].name,
  districtSubtitle: DISTRICTS[0].subtitle,
  districtIndex: 0,
  speedKmh: 83,
  activePowerUps: [],
  specialCharge: 1,
  specialReady: true,
  pursuerDanger: 0,
  bannerMessage: null,
  runMissionsCompleted: [],
  nearMissCount: 0,
  wasNewHighScore: false,
  xpEarned: 0,
};
