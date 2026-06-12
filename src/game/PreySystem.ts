import * as THREE from 'three';
import { Prey } from './Prey';
import type { PreyType } from '@/types/game';
import { PREY_CONFIGS, GAME_CONFIG } from '@/config/gameConfig';
import type { TerrainGenerator } from './TerrainGenerator';

export class PreySystem {
  private preyList: Prey[] = [];
  private scene: THREE.Scene;
  private terrain: TerrainGenerator;
  private spawnTimer: number;

  constructor(scene: THREE.Scene, terrain: TerrainGenerator) {
    this.scene = scene;
    this.terrain = terrain;
    this.spawnTimer = 0;
  }

  spawnInitialPrey(count: number) {
    for (let i = 0; i < count; i++) {
      this.spawnPrey();
    }
  }

  private spawnPrey() {
    if (this.preyList.length >= GAME_CONFIG.MAX_PREY_COUNT) return;

    const type = this.selectPreyType();
    const angle = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * (GAME_CONFIG.TERRAIN_SIZE / 2 - 40);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = this.terrain.getHeight(x, z);

    const position = new THREE.Vector3(x, y, z);
    const prey = new Prey(type, position, this.terrain);
    this.preyList.push(prey);
    this.scene.add(prey.mesh);
  }

  private selectPreyType(): PreyType {
    const totalWeight = PREY_CONFIGS.reduce((sum, c) => sum + c.spawnWeight, 0);
    let random = Math.random() * totalWeight;
    for (const config of PREY_CONFIGS) {
      random -= config.spawnWeight;
      if (random <= 0) return config.type;
    }
    return 'rabbit';
  }

  update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    playerNoiseLevel: number,
    isPlayerSneaking: boolean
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
      const result = prey.update(deltaTime, playerPosition, playerNoiseLevel, isPlayerSneaking);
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
