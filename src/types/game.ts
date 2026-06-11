export type GamePhase = 'menu' | 'playing' | 'ended';

export type PreyType = 'rabbit' | 'deer' | 'fox' | 'boar' | 'wolf';

export type PreyState = 'idle' | 'graze' | 'alert' | 'flee' | 'dead' | 'wounded';

export type HitPart = 'body' | 'head' | 'heart' | 'limb';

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
}

export interface ArrowState {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  mass: number;
  dragCoefficient: number;
  isFlying: boolean;
  hasHit: boolean;
}
