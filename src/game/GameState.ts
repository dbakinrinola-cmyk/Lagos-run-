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

export type CharacterId =
  | 'tunde'
  | 'amaka'
  | 'chidi'
  | 'zainab'
  | 'kola'
  | 'sade';

export type DistrictId =
  | 'ikeja'
  | 'computer_village'
  | 'oshodi'
  | 'yaba'
  | 'lagos_island'
  | 'victoria_island'
  | 'lekki'
  | 'surulere'
  | 'agege'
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
  {
    id: 'amaka',
    name: 'Amaka',
    title: 'VI Street Skater',
    neighbourhood: 'Victoria Island',
    price: 300,
    specialName: 'Market Gold',
    specialDescription: 'Activates Double Coins for bonus Naira.',
    specialPowerUp: 'double_coins',
    skinColor: 0x7c492d,
    hairColor: 0x1a1414,
    hairStyle: 'bantu',
    outfitPrimary: 0xf59e0b,
    outfitSecondary: 0xbe123c,
    shoeColor: 0xfacc15,
  },
  {
    id: 'chidi',
    name: 'Chidi',
    title: 'Computer Village Wiz',
    neighbourhood: 'Ikeja',
    price: 750,
    specialName: 'Tech Magnet',
    specialDescription: 'Pulls coins from every lane automatically.',
    specialPowerUp: 'magnet',
    skinColor: 0x5c341f,
    hairColor: 0x171717,
    hairStyle: 'cap',
    outfitPrimary: 0x2563eb,
    outfitSecondary: 0x38bdf8,
    shoeColor: 0x22d3ee,
    hasGlasses: true,
  },
  {
    id: 'zainab',
    name: 'Zainab',
    title: 'Mainland Flyer',
    neighbourhood: 'Agege',
    price: 1500,
    unlockMissionRequirement: 3,
    specialName: 'Sky Leap',
    specialDescription: 'Activates Super Jump for massive leaps.',
    specialPowerUp: 'super_jump',
    skinColor: 0x8d5534,
    hairColor: 0x0d9488,
    hairStyle: 'hijab',
    outfitPrimary: 0x0d9488,
    outfitSecondary: 0xfbbf24,
    shoeColor: 0xf8fafc,
  },
  {
    id: 'kola',
    name: 'Kola',
    title: 'Surulere Rhythm',
    neighbourhood: 'Surulere',
    price: 2500,
    specialName: 'Afrobeat Jetpack',
    specialDescription: 'Launches sky-high over Lagos traffic.',
    specialPowerUp: 'jetpack',
    skinColor: 0x4b2817,
    hairColor: 0x1c1411,
    hairStyle: 'locs',
    outfitPrimary: 0x15803d,
    outfitSecondary: 0xfacc15,
    shoeColor: 0xef4444,
    hasGlasses: true,
  },
  {
    id: 'sade',
    name: 'Sade',
    title: 'Eko Future Champion',
    neighbourhood: 'Eko Atlantic',
    price: 4000,
    unlockDistanceRequirement: 5000,
    specialName: 'Eko Overdrive',
    specialDescription: 'Activates blazing Speed Boost.',
    specialPowerUp: 'speed_boost',
    skinColor: 0x6f4028,
    hairColor: 0x18181b,
    hairStyle: 'crown',
    outfitPrimary: 0x7c3aed,
    outfitSecondary: 0x2dd4bf,
    shoeColor: 0xf43f5e,
    hasVisor: true,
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
  hasStadiumLights?: boolean;
  hasFuturisticTowers?: boolean;
  musicBaseHz: number;
  unlockDistance: number;
}

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'ikeja',
    name: 'Ikeja City',
    subtitle: 'Allen Avenue & Civic Hub',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    roadColor: 0x2b303a,
    sidewalkColor: 0xcbd5e1,
    buildingPalette: [0xfef08a, 0xfdba74, 0x93c5fd, 0xfca5a5, 0xe2e8f0],
    accentColor: 0xf59e0b,
    hasOverheadBridge: true,
    musicBaseHz: 220,
    unlockDistance: 0,
  },
  {
    id: 'computer_village',
    name: 'Computer Village',
    subtitle: 'Otigba Tech Alley',
    skyColor: 0x93c5fd,
    fogColor: 0xdbeafe,
    roadColor: 0x262932,
    sidewalkColor: 0xd6d3d1,
    buildingPalette: [0x60a5fa, 0x38bdf8, 0xfbbf24, 0xf8fafc, 0xfb923c],
    accentColor: 0x0284c7,
    hasTechStalls: true,
    musicBaseHz: 246.94,
    unlockDistance: 400,
  },
  {
    id: 'oshodi',
    name: 'Oshodi',
    subtitle: 'Bustling Transit Interchange',
    skyColor: 0xfde68a,
    fogColor: 0xfef3c7,
    roadColor: 0x292524,
    sidewalkColor: 0xd97706,
    buildingPalette: [0xfacc15, 0xfb923c, 0xef4444, 0x4ade80, 0xfef9c3],
    accentColor: 0xea580c,
    hasOverheadBridge: true,
    musicBaseHz: 196,
    unlockDistance: 850,
  },
  {
    id: 'yaba',
    name: 'Yaba',
    subtitle: 'Campus & Rail Corridor',
    skyColor: 0x86efac,
    fogColor: 0xdcfce7,
    roadColor: 0x2f353b,
    sidewalkColor: 0xd4a373,
    buildingPalette: [0xf4a261, 0xe76f51, 0xe9c46a, 0x2a9d8f, 0xfefae0],
    accentColor: 0x10b981,
    hasRailway: true,
    musicBaseHz: 233.08,
    unlockDistance: 1300,
  },
  {
    id: 'lagos_island',
    name: 'Lagos Island',
    subtitle: 'Marina & Balogun Markets',
    skyColor: 0x67e8f9,
    fogColor: 0xcffafe,
    roadColor: 0x334155,
    sidewalkColor: 0xe2e8f0,
    buildingPalette: [0xfb7185, 0xfbbf24, 0x34d399, 0x94a3b8, 0xfde047],
    accentColor: 0xe11d48,
    hasTechStalls: true,
    musicBaseHz: 261.63,
    unlockDistance: 1800,
  },
  {
    id: 'victoria_island',
    name: 'Victoria Island',
    subtitle: 'Adeola Odeku Towers',
    skyColor: 0x38bdf8,
    fogColor: 0xe0f2fe,
    roadColor: 0x1e293b,
    sidewalkColor: 0xf1f5f9,
    buildingPalette: [0x0ea5e9, 0x14b8a6, 0x64748b, 0x94a3b8, 0xe2e8f0],
    accentColor: 0x0ea5e9,
    musicBaseHz: 293.66,
    unlockDistance: 2300,
  },
  {
    id: 'lekki',
    name: 'Lekki',
    subtitle: 'Ikoyi Link Bridge & Lagoon',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    roadColor: 0x334155,
    sidewalkColor: 0xf8fafc,
    buildingPalette: [0xfef3c7, 0x38bdf8, 0x2dd4bf, 0xfdba74],
    accentColor: 0x0d9488,
    hasBridgeWater: true,
    musicBaseHz: 246.94,
    unlockDistance: 2800,
  },
  {
    id: 'surulere',
    name: 'Surulere',
    subtitle: 'National Stadium Avenue',
    skyColor: 0xfed7aa,
    fogColor: 0xffedd5,
    roadColor: 0x27272a,
    sidewalkColor: 0xd4d4d8,
    buildingPalette: [0x22c55e, 0xfacc15, 0xf97316, 0xe4e4e7, 0x3b82f6],
    accentColor: 0x16a34a,
    hasStadiumLights: true,
    musicBaseHz: 220,
    unlockDistance: 3400,
  },
  {
    id: 'agege',
    name: 'Agege',
    subtitle: 'Rail Junction & Bakeries',
    skyColor: 0xfcd34d,
    fogColor: 0xfef08a,
    roadColor: 0x292524,
    sidewalkColor: 0xc2956e,
    buildingPalette: [0xea580c, 0xd97706, 0xfef08a, 0xa8a29e, 0xfb7185],
    accentColor: 0xd97706,
    hasRailway: true,
    musicBaseHz: 196,
    unlockDistance: 4000,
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
    musicBaseHz: 329.63,
    unlockDistance: 4600,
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
  speedKmh: 54,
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
