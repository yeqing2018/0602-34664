import * as THREE from 'three';
import { GAME_CONFIG } from '@/config/gameConfig';

interface BloodSpot {
  mesh: THREE.Mesh;
  createdAt: number;
}

export class BloodSystem {
  private scene: THREE.Scene;
  private bloodSpots: BloodSpot[] = [];
  private bloodMaterial: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.bloodMaterial = new THREE.MeshBasicMaterial({
      color: 0x8b0000,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  addBloodSpot(position: THREE.Vector3, size: number = 0.3) {
    if (this.bloodSpots.length >= GAME_CONFIG.MAX_BLOOD_SPOTS) {
      const oldest = this.bloodSpots.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
      }
    }

    const actualSize = size * (0.7 + Math.random() * 0.6);
    const geometry = new THREE.CircleGeometry(actualSize, 8);
    const spot = new THREE.Mesh(geometry, this.bloodMaterial);

    spot.position.copy(position);
    spot.position.y += 0.01;
    spot.rotation.x = -Math.PI / 2;
    spot.rotation.z = Math.random() * Math.PI * 2;

    const now = performance.now();
    this.bloodSpots.push({ mesh: spot, createdAt: now });
    this.scene.add(spot);
  }

  addBloodSplat(position: THREE.Vector3) {
    this.addBloodSpot(position, 0.4);
    for (let i = 0; i < 3; i++) {
      const offsetPos = position.clone();
      offsetPos.x += (Math.random() - 0.5) * 0.8;
      offsetPos.z += (Math.random() - 0.5) * 0.8;
      this.addBloodSpot(offsetPos, 0.1 + Math.random() * 0.15);
    }
  }

  update() {
    const now = performance.now();
    this.bloodSpots = this.bloodSpots.filter((spot) => {
      const age = now - spot.createdAt;
      if (age > GAME_CONFIG.BLOOD_DECAY_TIME) {
        this.scene.remove(spot.mesh);
        spot.mesh.geometry.dispose();
        return false;
      }
      const fadeStart = GAME_CONFIG.BLOOD_DECAY_TIME * 0.7;
      if (age > fadeStart) {
        const fadeProgress = (age - fadeStart) / (GAME_CONFIG.BLOOD_DECAY_TIME - fadeStart);
        (spot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - fadeProgress);
      }
      return true;
    });
  }

  clearAll() {
    this.bloodSpots.forEach((spot) => {
      this.scene.remove(spot.mesh);
      spot.mesh.geometry.dispose();
    });
    this.bloodSpots = [];
  }
}
