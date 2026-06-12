import * as THREE from 'three';
import { GAME_CONFIG } from '@/config/gameConfig';
import type { ScentParticle, Wind, PreyType } from '@/types/game';

interface ScentEntry {
  particle: ScentParticle;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

const SCENT_COLORS: Record<string, number> = {
  player: 0xaaccff,
  bait: 0xbbee55,
  prey: 0xcc7733,
};

export class ScentSystem {
  private scene: THREE.Scene;
  private scents: ScentEntry[] = [];
  private idCounter: number = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  addScent(position: THREE.Vector3, type: 'player' | 'bait' | 'prey', preyType?: PreyType): void {
    const id = `scent_${this.idCounter++}`;
    const now = performance.now();

    const particle: ScentParticle = {
      id,
      position: { x: position.x, y: position.y, z: position.z },
      intensity: 1.0,
      createdAt: now,
      type,
      preyType,
    };

    const geometry = new THREE.SphereGeometry(0.15, 8, 6);
    const material = new THREE.MeshBasicMaterial({
      color: SCENT_COLORS[type],
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);

    this.scene.add(mesh);
    this.scents.push({ particle, mesh, material });
  }

  update(deltaTime: number, wind: Wind): void {
    const now = performance.now();
    const windRad = (wind.direction * Math.PI) / 180;
    const driftX = Math.sin(windRad) * wind.speed * deltaTime * 0.01;
    const driftZ = Math.cos(windRad) * wind.speed * deltaTime * 0.01;

    this.scents = this.scents.filter((entry) => {
      const age = now - entry.particle.createdAt;
      if (age > GAME_CONFIG.SCENT_DECAY_TIME) {
        this.scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        entry.material.dispose();
        return false;
      }

      entry.particle.position.x += driftX;
      entry.particle.position.z += driftZ;
      entry.mesh.position.x = entry.particle.position.x;
      entry.mesh.position.z = entry.particle.position.z;

      entry.particle.intensity = 1.0 - age / GAME_CONFIG.SCENT_DECAY_TIME;
      entry.material.opacity = 0.6 * entry.particle.intensity;

      return true;
    });
  }

  getScentAtPosition(
    checkPos: THREE.Vector3,
    radius: number,
    type?: 'player' | 'bait' | 'prey',
  ): { intensity: number; type: string; preyType?: PreyType } {
    let totalIntensity = 0;
    let dominantType: string = 'player';
    let dominantPreyType: PreyType | undefined;
    let maxSingleIntensity = 0;

    for (const entry of this.scents) {
      if (type !== undefined && entry.particle.type !== type) {
        continue;
      }

      const dx = entry.particle.position.x - checkPos.x;
      const dy = entry.particle.position.y - checkPos.y;
      const dz = entry.particle.position.z - checkPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (distSq <= radius * radius) {
        const dist = Math.sqrt(distSq);
        const falloff = 1.0 - dist / radius;
        const contribution = entry.particle.intensity * falloff;
        totalIntensity += contribution;

        if (contribution > maxSingleIntensity) {
          maxSingleIntensity = contribution;
          dominantType = entry.particle.type;
          dominantPreyType = entry.particle.preyType;
        }
      }
    }

    return { intensity: totalIntensity, type: dominantType, preyType: dominantPreyType };
  }

  getPlayerScentAtPosition(checkPos: THREE.Vector3): number {
    return this.getScentAtPosition(checkPos, 30, 'player').intensity;
  }

  clearAll(): void {
    for (const entry of this.scents) {
      this.scene.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      entry.material.dispose();
    }
    this.scents = [];
  }
}
