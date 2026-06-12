import * as THREE from 'three';
import { Prey } from './Prey';
import type { PreyType, MapType, HuntingSeason } from '@/types/game';
import { PREY_CONFIGS, GAME_CONFIG, MAP_CONFIGS, SEASON_CONFIGS } from '@/config/gameConfig';
import type { TerrainGenerator } from './TerrainGenerator';
import type { TrackSystem } from './TrackSystem';
import type { ScentSystem } from './ScentSystem';
import type { NoiseSystem } from './NoiseSystem';

export class PreySystem {
  private preyList: Prey[] = [];
  private scene: THREE.Scene;
  private terrain: TerrainGenerator;
  private trackSystem: TrackSystem | null;
  private scentSystem: ScentSystem | null;
  private noiseSystem: NoiseSystem | null;
  private spawnTimer: number;
  private currentMap: MapType;
  private currentSeason: HuntingSeason;

  constructor(
    scene: THREE.Scene,
    terrain: TerrainGenerator,
    trackSystem?: TrackSystem,
    scentSystem?: ScentSystem,
    noiseSystem?: NoiseSystem,
    mapType: MapType = 'forest',
    season: HuntingSeason = 'autumn'
  ) {
    this.scene = scene;
    this.terrain = terrain;
    this.trackSystem = trackSystem || null;
    this.scentSystem = scentSystem || null;
    this.noiseSystem = noiseSystem || null;
    this.spawnTimer = 0;
    this.currentMap = mapType;
    this.currentSeason = season;
  }

  setMapAndSeason(mapType: MapType, season: HuntingSeason) {
    this.currentMap = mapType;
    this.currentSeason = season;
  }

  spawnInitialPrey(count: number) {
    for (let i = 0; i < count; i++) {
      this.spawnPrey();
    }
  }

  private spawnPrey() {
    if (this.preyList.length >= GAME_CONFIG.MAX_PREY_COUNT) return;

    const type = this.selectPreyType();
    if (!type) return;

    const config = PREY_CONFIGS.find((c) => c.type === type);
    if (!config) return;

    const angle = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * (GAME_CONFIG.TERRAIN_SIZE / 2 - 40);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = this.terrain.getHeight(x, z);

    const position = new THREE.Vector3(x, y, z);

    let herdId: string | undefined;
    if (config.isHerd && config.herdSize && Math.random() > 0.5) {
      herdId = `herd_${Math.random().toString(36).substr(2, 6)}`;
      const herdCount = 1 + Math.floor(Math.random() * (config.herdSize - 1));
      for (let i = 0; i < herdCount && this.preyList.length < GAME_CONFIG.MAX_PREY_COUNT; i++) {
        const herdAngle = Math.random() * Math.PI * 2;
        const herdRadius = 2 + Math.random() * 5;
        const hx = x + Math.cos(herdAngle) * herdRadius;
        const hz = z + Math.sin(herdAngle) * herdRadius;
        const hy = this.terrain.getHeight(hx, hz);
        const herdPos = new THREE.Vector3(hx, hy, hz);
        const herdPrey = new Prey(
          type, herdPos, this.terrain,
          this.trackSystem || undefined,
          this.scentSystem || undefined,
          this.noiseSystem || undefined,
          herdId
        );
        this.preyList.push(herdPrey);
        this.scene.add(herdPrey.mesh);
      }
      return;
    }

    const prey = new Prey(
      type, position, this.terrain,
      this.trackSystem || undefined,
      this.scentSystem || undefined,
      this.noiseSystem || undefined,
      herdId
    );
    this.preyList.push(prey);
    this.scene.add(prey.mesh);
  }

  private selectPreyType(): PreyType | null {
    const mapConfig = MAP_CONFIGS.find((m) => m.type === this.currentMap);
    const seasonConfig = SEASON_CONFIGS.find((s) => s.type === this.currentSeason);

    const availablePrey = PREY_CONFIGS.filter((config) => {
      if (!config.preferredMaps.includes(this.currentMap)) return false;
      if (seasonConfig && !seasonConfig.allowedPrey.includes(config.type)) return false;
      return true;
    });

    if (availablePrey.length === 0) return null;

    const weightedPrey = availablePrey.map((config) => {
      let weight = config.spawnWeight;

      if (mapConfig && mapConfig.preyMultipliers[config.type]) {
        weight *= mapConfig.preyMultipliers[config.type]!;
      }

      if (seasonConfig && seasonConfig.preyActivity[config.type]) {
        weight *= seasonConfig.preyActivity[config.type]!;
      }

      if (!config.preferredSeasons.includes(this.currentSeason)) {
        weight *= 1.3;
      }

      return { config, weight };
    });

    const totalWeight = weightedPrey.reduce((sum, p) => sum + p.weight, 0);
    let random = Math.random() * totalWeight;

    for (const { config, weight } of weightedPrey) {
      random -= weight;
      if (random <= 0) return config.type;
    }

    return weightedPrey[0]?.config.type || null;
  }

  update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    playerNoiseLevel: number,
    isPlayerSneaking: boolean,
    camoEffectiveness: number = 0
  ): Array<{ position: THREE.Vector3 }> {
    const newBloodSpots: Array<{ position: THREE.Vector3 }> = [];
    const now = performance.now();

    this.spawnTimer += deltaTime * 1000;
    if (this.spawnTimer >= GAME_CONFIG.SPAWN_INTERVAL) {
      this.spawnTimer = 0;
      this.spawnPrey();
    }

    const preyToRemove: Prey[] = [];

    this.preyList = this.preyList.filter((prey) => {
      const result = prey.update(deltaTime, playerPosition, playerNoiseLevel, isPlayerSneaking, camoEffectiveness);
      if (result.shouldBleed && result.bleedPosition) {
        newBloodSpots.push({ position: result.bleedPosition });
      }
      if (prey.shouldCleanup(now)) {
        preyToRemove.push(prey);
        return false;
      }
      return true;
    });

    preyToRemove.forEach((prey) => {
      this.scene.remove(prey.mesh);
    });

    return newBloodSpots;
  }

  getPreyList(): Prey[] {
    return this.preyList;
  }

  findNearestPreyInSight(
    cameraPosition: THREE.Vector3,
    cameraDirection: THREE.Vector3,
    maxDistance: number
  ): { prey: Prey; distance: number; hitPoint: THREE.Vector3 } | null {
    let nearest: { prey: Prey; distance: number; hitPoint: THREE.Vector3 } | null = null;

    const raycaster = new THREE.Raycaster();
    raycaster.set(cameraPosition, cameraDirection);
    raycaster.far = maxDistance;

    const preyMeshes: THREE.Object3D[] = [];
    this.preyList.forEach((prey) => {
      if (prey.isAlive()) {
        prey.mesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            preyMeshes.push(child);
          }
        });
      }
    });

    const intersects = raycaster.intersectObjects(preyMeshes, false);

    if (intersects.length > 0) {
      const hit = intersects[0];
      let hitPrey: Prey | null = null;

      for (const prey of this.preyList) {
        if (prey.mesh === hit.object.parent || prey.mesh === hit.object.parent?.parent) {
          hitPrey = prey;
          break;
        }
        let found = false;
        prey.mesh.traverse((child) => {
          if (child === hit.object || child === hit.object.parent) {
            found = true;
          }
        });
        if (found) {
          hitPrey = prey;
          break;
        }
      }

      if (hitPrey) {
        nearest = {
          prey: hitPrey,
          distance: hit.distance,
          hitPoint: hit.point,
        };
      }

    return nearest;
  }

  getPreyByMesh(mesh: THREE.Object3D): Prey | null {
    for (const prey of this.preyList) {
      let found = false;
      prey.mesh.traverse((child) => {
        if (child === mesh || child === mesh.parent) {
          found = true;
        }
      });
      if (found) return prey;
    }
    return null;
  }

  removeDeadPrey() {
    const now = performance.now();
    this.preyList = this.preyList.filter((prey) => {
      if (prey.shouldCleanup(now)) {
        this.scene.remove(prey.mesh);
        return false;
      }
      return true;
    });
  }

  clearAll() {
    this.preyList.forEach((prey) => {
      this.scene.remove(prey.mesh);
    });
    this.preyList = [];
    this.spawnTimer = 0;
  }
}
