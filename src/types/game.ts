export type GamePhase = 'menu' | 'playing' | 'ended' | 'trophy' | 'mapSelect' | 'journal' | 'tournament' | 'equipment';

export type PreyType = 'rabbit' | 'deer' | 'fox' | 'boar' | 'wolf' | 'bear' | 'turkey' | 'moose' | 'duck';

export type PreyState = 'idle' | 'graze' | 'alert' | 'flee' | 'dead' | 'wounded' | 'migrate' | 'patrol' | 'mate' | 'hunt';

export type HitPart = 'body' | 'head' | 'heart' | 'limb';

export type MapType = 'forest' | 'grassland' | 'wetland' | 'mountain';

export type HuntingSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export type EquipmentType = 'weapon' | 'armor' | 'accessory' | 'tool';

export type WeaponType = 'bow_recurve' | 'bow_compound' | 'bow_long' | 'crossbow';

export type CamoType = 'forest' | 'grassland' | 'wetland' | 'mountain' | 'snow' | 'none';

export type BaitType = 'corn' | 'apple' | 'salt' | 'deer_call' | 'duck_call' | 'none';

export type TrackType = 'footprint' | 'dropping' | 'bedding' | 'rubbing' | 'blood';

export interface Wind {
  speed: number;
  direction: number;
}

export interface PreyKill {
  id: string;
  type: PreyType;
  name: string;
  level: number;
  hitPart: HitPart;
  distance: number;
  score: number;
  timestamp: number;
  map: MapType;
  season: HuntingSeason;
  trophyQuality: 'bronze' | 'silver' | 'gold' | 'diamond';
  antlerScore?: number;
}

export interface GameState {
  phase: GamePhase;
  score: number;
  timeRemaining: number;
  kills: PreyKill[];
  wind: Wind;
  isSneaking: boolean;
  isCharging: boolean;
  chargeLevel: number;
  targetDistance: number | null;
}

export interface PreyConfig {
  type: PreyType;
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
  baseScore: number;
  health: number;
  speed: number;
  alertDistance: number;
  fleeDistance: number;
  size: number;
  color: number;
  spawnWeight: number;
  preferredMaps: MapType[];
  preferredSeasons: HuntingSeason[];
  isHerd: boolean;
  herdSize?: number;
  hasAntlers: boolean;
  isPredator: boolean;
  territorySize?: number;
  hearingSensitivity: number;
  smellSensitivity: number;
  sightSensitivity: number;
}

export interface ArrowState {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  mass: number;
  dragCoefficient: number;
  isFlying: boolean;
  hasHit: boolean;
}

export interface MapConfig {
  type: MapType;
  name: string;
  description: string;
  terrainSize: number;
  treeDensity: number;
  grassDensity: number;
  rockDensity: number;
  waterAreas: number;
  elevationVariation: number;
  baseColor: number;
  fogColor: number;
  fogDensity: number;
  skyTopColor: number;
  skyBottomColor: number;
  ambientLight: number;
  sunPosition: { x: number; y: number; z: number };
  preyMultipliers: Partial<Record<PreyType, number>>;
}

export interface WeaponConfig {
  type: WeaponType;
  name: string;
  description: string;
  damage: number;
  accuracy: number;
  range: number;
  drawTime: number;
  noiseLevel: number;
  maxArrowSpeed: number;
  minArrowSpeed: number;
  price: number;
  unlockLevel: number;
}

export interface CamoConfig {
  type: CamoType;
  name: string;
  description: string;
  maps: MapType[];
  effectiveness: number;
  price: number;
  unlockLevel: number;
}

export interface BaitConfig {
  type: BaitType;
  name: string;
  description: string;
  attractPrey: PreyType[];
  attractRadius: number;
  duration: number;
  price: number;
}

export interface SeasonConfig {
  type: HuntingSeason;
  name: string;
  description: string;
  temperature: number;
  weatherChance: { sunny: number; cloudy: number; rainy: number; snowy: number };
  windModifier: number;
  foliageColor: number;
  preyActivity: Partial<Record<PreyType, number>>;
  allowedPrey: PreyType[];
}

export interface HuntingLicense {
  id: string;
  name: string;
  season: HuntingSeason;
  map: MapType;
  allowedPrey: PreyType[];
  bagLimit: Partial<Record<PreyType, number>>;
  price: number;
  duration: number;
  isActive: boolean;
}

export interface TrophyItem {
  id: string;
  killId: string;
  preyType: PreyType;
  preyName: string;
  quality: 'bronze' | 'silver' | 'gold' | 'diamond';
  score: number;
  antlerScore?: number;
  killDate: number;
  map: MapType;
  season: HuntingSeason;
  hitPart: HitPart;
  distance: number;
  isMounted: boolean;
  mountPosition?: { shelf: number; slot: number };
}

export interface HuntingJournalEntry {
  id: string;
  timestamp: number;
  type: 'kill' | 'sighting' | 'miss' | 'discovery' | 'achievement';
  map: MapType;
  season: HuntingSeason;
  title: string;
  description: string;
  preyType?: PreyType;
  score?: number;
  weather?: string;
  wind?: Wind;
  screenshot?: string;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  type: 'time_attack' | 'bag_limit' | 'trophy_hunt' | 'species_challenge';
  map: MapType;
  season: HuntingSeason;
  duration: number;
  startTime: number;
  endTime: number;
  allowedEquipment: { weapons: WeaponType[]; camos: CamoType[]; baits: BaitType[] };
  targetPrey?: PreyType[];
  minScore?: number;
  participants: TournamentParticipant[];
  isActive: boolean;
  rewards: { credits: number; items: string[] };
}

export interface TournamentParticipant {
  id: string;
  name: string;
  score: number;
  kills: PreyKill[];
  rank: number;
  isCurrentPlayer: boolean;
}

export interface Track {
  id: string;
  type: TrackType;
  position: THREE_Vector3;
  preyType: PreyType;
  age: number;
  createdAt: number;
  freshness: number;
}

export interface ScentParticle {
  id: string;
  position: THREE_Vector3;
  intensity: number;
  createdAt: number;
  type: 'player' | 'bait' | 'prey';
  preyType?: PreyType;
}

export interface NoiseSource {
  id: string;
  position: THREE_Vector3;
  intensity: number;
  radius: number;
  createdAt: number;
  type: 'player_move' | 'player_shot' | 'bait_call' | 'prey';
}

type THREE_Vector3 = { x: number; y: number; z: number };

export interface PlayerEquipment {
  currentWeapon: WeaponType;
  currentCamo: CamoType;
  equippedBaits: BaitType[];
  hasBinoculars: boolean;
  hasGameCall: boolean;
  hasScentMask: boolean;
}

export interface PlayerStats {
  totalKills: number;
  totalScore: number;
  totalShots: number;
  totalHits: number;
  headshots: number;
  heartShots: number;
  longestKill: number;
  level: number;
  experience: number;
  credits: number;
  ownedWeapons: WeaponType[];
  ownedCamos: CamoType[];
  ownedBaits: BaitType[];
  trophies: TrophyItem[];
  journal: HuntingJournalEntry[];
  licenses: HuntingLicense[];
}
