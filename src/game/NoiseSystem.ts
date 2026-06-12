import * as THREE from 'three';
import type { NoiseSource } from '@/types/game';
import { GAME_CONFIG } from '@/config/gameConfig';

const NOISE_COLORS: Record<NoiseSource['type'], number> = {
  player_move: 0xffffff,
  player_shot: 0xff4500,
  bait_call: 0x00cc44,
  prey: 0x8b4513,
};

interface NoiseEntry {
  source: NoiseSource;
  ring: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

export class NoiseSystem {
  private scene: THREE.Scene;
  private noises: NoiseEntry[] = [];
  private idCounter: number = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  addNoise(
    position: THREE.Vector3,
    type: NoiseSource['type'],
    intensity: number,
    radius: number,
  ): void {
    const id = `noise_${this.idCounter++}`;
    const now = performance.now();

    const source: NoiseSource = {
      id,
      position: { x: position.x, y: position.y, z: position.z },
      intensity,
      radius,
      createdAt: now,
      type,
    };

    const geometry = new THREE.RingGeometry(0.1, 0.3, 32);
    const material = new THREE.MeshBasicMaterial({
      color: NOISE_COLORS[type],
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(geometry, material);
    ring.position.set(position.x, position.y + 0.05, position.z);
    ring.rotation.x = -Math.PI / 2;

    this.scene.add(ring);
    this.noises.push({ source, ring, material });
  }

  update(deltaTime: number): void {
    const now = performance.now();

    this.noises = this.noises.filter((entry) => {
      const age = now - entry.source.createdAt;
      if (age >= GAME_CONFIG.NOISE_DECAY_TIME) {
        this.scene.remove(entry.ring);
        entry.ring.geometry.dispose();
        entry.material.dispose();
        return false;
      }

      const progress = age / GAME_CONFIG.NOISE_DECAY_TIME;
      const currentRadius = entry.source.radius * progress;
      const innerRadius = Math.max(0, currentRadius - 0.3);

      entry.ring.geometry.dispose();
      entry.ring.geometry = new THREE.RingGeometry(innerRadius, currentRadius, 32);

      const fadeStart = 0.6;
      if (progress > fadeStart) {
        entry.material.opacity = 0.7 * (1 - (progress - fadeStart) / (1 - fadeStart));
      }

      return true;
    });
  }

  getNoiseAtPosition(checkPos: THREE.Vector3): number {
    let total = 0;
    const now = performance.now();

    for (const entry of this.noises) {
      const age = now - entry.source.createdAt;
      if (age >= GAME_CONFIG.NOISE_DECAY_TIME) continue;

      const dx = checkPos.x - entry.source.position.x;
      const dz = checkPos.z - entry.source.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < entry.source.radius) {
        const decayFactor = 1 - age / GAME_CONFIG.NOISE_DECAY_TIME;
        const spatialFalloff = 1 - distance / entry.source.radius;
        total += entry.source.intensity * spatialFalloff * decayFactor;
      }
    }

    return total;
  }

  clearAll(): void {
    for (const entry of this.noises) {
      this.scene.remove(entry.ring);
      entry.ring.geometry.dispose();
      entry.material.dispose();
    }
    this.noises = [];
  }
}
