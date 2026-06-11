import * as THREE from 'three';
import { GAME_CONFIG } from '@/config/gameConfig';
import { TerrainGenerator } from './TerrainGenerator';

export class PlayerController {
  camera: THREE.PerspectiveCamera;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  pitch: number;
  isRunning: boolean;
  isSneaking: boolean;
  isGrounded: boolean;
  verticalVelocity: number;
  private terrain: TerrainGenerator;
  private euler: THREE.Euler;

  constructor(camera: THREE.PerspectiveCamera, terrain: TerrainGenerator) {
    this.camera = camera;
    this.terrain = terrain;
    this.position = new THREE.Vector3(0, 1.7, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.isRunning = false;
    this.isSneaking = false;
    this.isGrounded = true;
    this.verticalVelocity = 0;
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');

    this.camera.position.copy(this.position);
  }

  updateRotation(deltaX: number, deltaY: number) {
    const sensitivity = 0.002;
    this.yaw -= deltaX * sensitivity;
    this.pitch -= deltaY * sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));

    this.euler.set(this.pitch, this.yaw, 0);
    this.camera.quaternion.setFromEuler(this.euler);
  }

  update(
    deltaTime: number,
    keys: { forward: boolean; backward: boolean; left: boolean; right: boolean; run: boolean; sneak: boolean }
  ) {
    this.isRunning = keys.run && !keys.sneak;
    this.isSneaking = keys.sneak;

    let speed = GAME_CONFIG.PLAYER_SPEED;
    if (this.isRunning) speed = GAME_CONFIG.PLAYER_RUN_SPEED;
    if (this.isSneaking) speed = GAME_CONFIG.PLAYER_SNEAK_SPEED;

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3();
    if (keys.forward) move.add(forward);
    if (keys.backward) move.sub(forward);
    if (keys.right) move.add(right);
    if (keys.left) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed * deltaTime);
      this.position.add(move);
    }

    const halfSize = GAME_CONFIG.TERRAIN_SIZE / 2 - 2;
    this.position.x = Math.max(-halfSize, Math.min(halfSize, this.position.x));
    this.position.z = Math.max(-halfSize, Math.min(halfSize, this.position.z));

    const groundY = this.terrain.getHeight(this.position.x, this.position.z) + 1.7;
    const eyeHeight = this.isSneaking ? 1.3 : 1.7;
    this.position.y = this.terrain.getHeight(this.position.x, this.position.z) + eyeHeight;

    this.camera.position.copy(this.position);

    if (move.lengthSq() > 0) {
      const bobAmount = this.isSneaking ? 0.01 : this.isRunning ? 0.05 : 0.025;
      const bobFrequency = this.isRunning ? 12 : 6;
      this.camera.position.y += Math.sin(performance.now() * 0.001 * bobFrequency) * bobAmount;
    }
  }

  getForwardDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir;
  }

  getNoiseLevel(): number {
    if (this.isSneaking) return 0.3;
    if (this.isRunning) return 1.5;
    return 1.0;
  }
}
