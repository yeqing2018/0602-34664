import * as THREE from 'three';
import type { TrackType, Track, PreyType } from '@/types/game';
import { GAME_CONFIG } from '@/config/gameConfig';
import { TerrainGenerator } from './TerrainGenerator';

const PREY_COLORS: Record<PreyType, number> = {
  rabbit: 0x8b7355,
  fox: 0xd4601e,
  turkey: 0x5c4033,
  deer: 0x8b4513,
  boar: 0x3d2817,
  duck: 0x2e6f4d,
  moose: 0x4a3728,
  wolf: 0x4a4a4a,
  bear: 0x1a1a1a,
};

interface TrackEntry {
  data: Track;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

export class TrackSystem {
  private scene: THREE.Scene;
  private terrain: TerrainGenerator;
  private tracks: TrackEntry[] = [];
  private trackIdCounter = 0;

  constructor(scene: THREE.Scene, terrain: TerrainGenerator) {
    this.scene = scene;
    this.terrain = terrain;
  }

  addTrack(type: TrackType, position: THREE.Vector3, preyType: PreyType): void {
    if (this.tracks.length >= GAME_CONFIG.MAX_TRACKS) {
      this.removeOldest();
    }

    const id = `track_${this.trackIdCounter++}`;
    const now = performance.now();
    const y = this.terrain.getHeight(position.x, position.z);

    const track: Track = {
      id,
      type,
      position: { x: position.x, y, z: position.z },
      preyType,
      age: 0,
      createdAt: now,
      freshness: 1.0,
    };

    const color = type === 'blood' ? 0x8b0000 : PREY_COLORS[preyType];
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = this.createMesh(type, material);
    mesh.position.set(position.x, y, position.z);

    this.scene.add(mesh);
    this.tracks.push({ data: track, mesh, material });
  }

  addBloodTrack(position: THREE.Vector3, preyType: PreyType): void {
    this.addTrack('blood', position, preyType);
  }

  update(): void {
    const now = performance.now();
    const expired: TrackEntry[] = [];

    for (const entry of this.tracks) {
      const age = now - entry.data.createdAt;
      entry.data.age = age;

      if (age >= GAME_CONFIG.TRACK_DECAY_TIME) {
        expired.push(entry);
        continue;
      }

      entry.data.freshness = 1.0 - age / GAME_CONFIG.TRACK_DECAY_TIME;
      const fadeStart = GAME_CONFIG.TRACK_DECAY_TIME * 0.6;
      if (age > fadeStart) {
        const fadeProgress = (age - fadeStart) / (GAME_CONFIG.TRACK_DECAY_TIME - fadeStart);
        entry.material.opacity = 0.9 * (1 - fadeProgress);
      }
    }

    for (const entry of expired) {
      this.scene.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      entry.material.dispose();
      const idx = this.tracks.indexOf(entry);
      if (idx !== -1) {
        this.tracks.splice(idx, 1);
      }
    }
  }

  getTracksNear(position: THREE.Vector3, radius: number): Track[] {
    const radiusSq = radius * radius;
    const result: Track[] = [];

    for (const entry of this.tracks) {
      const dx = entry.data.position.x - position.x;
      const dy = entry.data.position.y - position.y;
      const dz = entry.data.position.z - position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq <= radiusSq) {
        result.push(entry.data);
      }
    }

    return result;
  }

  clearAll(): void {
    for (const entry of this.tracks) {
      this.scene.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      entry.material.dispose();
    }
    this.tracks = [];
  }

  private removeOldest(): void {
    if (this.tracks.length === 0) return;
    const oldest = this.tracks.shift()!;
    this.scene.remove(oldest.mesh);
    oldest.mesh.geometry.dispose();
    oldest.material.dispose();
  }

  private createMesh(type: TrackType, material: THREE.MeshBasicMaterial): THREE.Mesh {
    let geometry: THREE.BufferGeometry;
    let mesh: THREE.Mesh;

    switch (type) {
      case 'footprint': {
        geometry = new THREE.CircleGeometry(0.15, 8);
        mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y += 0.01;
        break;
      }
      case 'dropping': {
        geometry = new THREE.SphereGeometry(0.08, 6, 4);
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.y += 0.08;
        break;
      }
      case 'bedding': {
        geometry = new THREE.CircleGeometry(0.3, 12);
        mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.scale.set(1.4, 1, 0.8);
        mesh.position.y += 0.01;
        break;
      }
      case 'rubbing': {
        geometry = new THREE.BoxGeometry(0.05, 0.5, 0.05);
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.y += 0.25;
        break;
      }
      case 'blood': {
        geometry = new THREE.CircleGeometry(0.2, 8);
        mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = Math.random() * Math.PI * 2;
        mesh.position.y += 0.01;
        break;
      }
      default: {
        geometry = new THREE.CircleGeometry(0.15, 8);
        mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y += 0.01;
        break;
      }
    }

    return mesh;
  }
}
