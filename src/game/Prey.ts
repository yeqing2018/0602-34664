import * as THREE from 'three';
import type { PreyType, PreyState, HitPart } from '@/types/game';
import { PREY_CONFIGS, GAME_CONFIG } from '@/config/gameConfig';
import type { TerrainGenerator } from './TerrainGenerator';

export class Prey {
  id: string;
  type: PreyType;
  name: string;
  level: number;
  health: number;
  maxHealth: number;
  speed: number;
  alertDistance: number;
  fleeDistance: number;
  size: number;
  state: PreyState;
  mesh: THREE.Group;
  position: THREE.Vector3;
  targetPosition: THREE.Vector3;
  deadAt: number | null;
  private stateTimer: number;
  private isWounded: boolean;
  private terrain: TerrainGenerator;
  private lastBleedTime: number;
  private headMesh: THREE.Mesh | null;
  private bodyMesh: THREE.Mesh | null;
  private static readonly DEAD_CLEANUP_DELAY_MS = 5000;

  constructor(type: PreyType, position: THREE.Vector3, terrain: TerrainGenerator) {
    const config = PREY_CONFIGS.find((c) => c.type === type)!;
    this.id = Math.random().toString(36).substr(2, 9);
    this.type = type;
    this.name = config.name;
    this.level = config.level;
    this.health = config.health;
    this.maxHealth = config.health;
    this.speed = config.speed;
    this.alertDistance = config.alertDistance;
    this.fleeDistance = config.fleeDistance;
    this.size = config.size;
    this.state = 'idle';
    this.position = position.clone();
    this.targetPosition = position.clone();
    this.deadAt = null;
    this.stateTimer = 0;
    this.isWounded = false;
    this.terrain = terrain;
    this.lastBleedTime = 0;
    this.headMesh = null;
    this.bodyMesh = null;

    this.mesh = this.createMesh(config.color);
    this.mesh.position.copy(this.position);
  }

  private createMesh(color: number): THREE.Group {
    const group = new THREE.Group();
    group.name = `prey-${this.id}`;

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.8,
    });

    const bodyLength = 1.2 * this.size;
    const bodyHeight = 0.7 * this.size;
    const bodyWidth = 0.5 * this.size;
    const bodyGeometry = new THREE.BoxGeometry(bodyLength, bodyHeight, bodyWidth);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = bodyHeight * 0.7;
    body.castShadow = true;
    body.name = 'body';
    this.bodyMesh = body;
    group.add(body);

    const headSize = 0.35 * this.size;
    const headGeometry = new THREE.SphereGeometry(headSize, 8, 8);
    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.set(bodyLength * 0.6, bodyHeight * 0.9, 0);
    head.castShadow = true;
    head.name = 'head';
    this.headMesh = head;
    group.add(head);

    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeGeometry = new THREE.SphereGeometry(0.03 * this.size, 4, 4);
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(bodyLength * 0.7, bodyHeight * 1.0, headSize * 0.4);
    group.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(bodyLength * 0.7, bodyHeight * 1.0, -headSize * 0.4);
    group.add(rightEye);

    const legHeight = 0.5 * this.size;
    const legGeometry = new THREE.CylinderGeometry(0.04 * this.size, 0.05 * this.size, legHeight, 6);
    const legPositions = [
      [bodyLength * 0.35, legHeight / 2, bodyWidth * 0.4],
      [bodyLength * 0.35, legHeight / 2, -bodyWidth * 0.4],
      [-bodyLength * 0.35, legHeight / 2, bodyWidth * 0.4],
      [-bodyLength * 0.35, legHeight / 2, -bodyWidth * 0.4],
    ];
    legPositions.forEach((pos) => {
      const leg = new THREE.Mesh(legGeometry, bodyMaterial);
      leg.position.set(pos[0], pos[1], pos[2]);
      leg.castShadow = true;
      leg.name = 'limb';
      group.add(leg);
    });

    if (this.type === 'deer') {
      const antlerMaterial = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.9 });
      const antlerGeometry = new THREE.CylinderGeometry(0.02 * this.size, 0.01 * this.size, 0.4 * this.size, 4);
      const leftAntler = new THREE.Mesh(antlerGeometry, antlerMaterial);
      leftAntler.position.set(bodyLength * 0.6, bodyHeight * 1.25, headSize * 0.3);
      leftAntler.rotation.z = 0.4;
      group.add(leftAntler);
      const rightAntler = new THREE.Mesh(antlerGeometry, antlerMaterial);
      rightAntler.position.set(bodyLength * 0.6, bodyHeight * 1.25, -headSize * 0.3);
      rightAntler.rotation.z = -0.4;
      group.add(rightAntler);
    }

    return group;
  }

  update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    playerNoiseLevel: number,
    isPlayerSneaking: boolean
  ): { shouldBleed: boolean; bleedPosition: THREE.Vector3 | null } {
    let bleedResult = { shouldBleed: false, bleedPosition: null as THREE.Vector3 | null };
    let currentState: PreyState = this.state;

    if (currentState === 'dead') {
      this.applyDeadPose();
      return bleedResult;
    }

    this.stateTimer += deltaTime;

    const distanceToPlayer = this.position.distanceTo(playerPosition);
    const effectiveAlertDistance = this.alertDistance * (isPlayerSneaking ? GAME_CONFIG.SNEAK_ALERT_MULTIPLIER : 1) * playerNoiseLevel;

    if (currentState !== 'flee' && currentState !== 'wounded' && distanceToPlayer < this.fleeDistance) {
      this.state = 'flee';
      this.stateTimer = 0;
      this.setFleeTarget(playerPosition);
    } else if (currentState !== 'flee' && currentState !== 'wounded' && distanceToPlayer < effectiveAlertDistance) {
      if (this.state !== 'alert') {
        this.state = 'alert';
        this.stateTimer = 0;
      }
    }

    switch (this.state) {
      case 'idle':
      case 'graze':
        this.updateIdle(deltaTime);
        break;
      case 'alert':
        this.updateAlert(deltaTime, playerPosition);
        break;
      case 'flee':
        this.updateFlee(deltaTime, playerPosition);
        break;
      case 'wounded':
        this.updateWounded(deltaTime);
        bleedResult = this.updateBleeding(deltaTime);
        break;
    }

    this.position.y = this.terrain.getHeight(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);

    if (this.state === 'dead') {
      this.applyDeadPose();
    }

    return bleedResult;
  }

  private applyDeadPose() {
    this.mesh.rotation.z = Math.PI / 2;
    this.mesh.position.y -= 0.3;
  }

  private updateIdle(deltaTime: number) {
    if (this.stateTimer > 3 + Math.random() * 4) {
      this.state = Math.random() > 0.4 ? 'graze' : 'idle';
      this.stateTimer = 0;
      if (Math.random() > 0.5) {
        this.setRandomTarget();
      }
    }

    this.moveTowardsTarget(deltaTime, this.speed * 0.2);
  }

  private updateAlert(deltaTime: number, playerPosition: THREE.Vector3) {
    const direction = new THREE.Vector3();
    direction.subVectors(playerPosition, this.position);
    direction.y = 0;
    if (direction.lengthSq() > 0) {
      direction.normalize();
      const angle = Math.atan2(direction.x, direction.z);
      this.mesh.rotation.y = angle;
    }

    if (this.headMesh) {
      this.headMesh.position.y = 0.9 * this.size + Math.sin(this.stateTimer * 4) * 0.05;
    }

    if (this.stateTimer > 2) {
      this.state = 'flee';
      this.stateTimer = 0;
      this.setFleeTarget(playerPosition);
    }
  }

  private updateFlee(deltaTime: number, playerPosition: THREE.Vector3) {
    const distanceToPlayer = this.position.distanceTo(playerPosition);
    if (distanceToPlayer > this.alertDistance * 2 && this.stateTimer > 5) {
      this.state = 'idle';
      this.stateTimer = 0;
      return;
    }

    if (this.position.distanceTo(this.targetPosition) < 2 || this.stateTimer > 3) {
      this.setFleeTarget(playerPosition);
      this.stateTimer = 0;
    }

    const speedMultiplier = this.isWounded ? 0.6 : 1.2;
    this.moveTowardsTarget(deltaTime, this.speed * speedMultiplier);
  }

  private updateWounded(deltaTime: number) {
    if (this.health <= 0) {
      this.state = 'dead';
      this.deadAt = performance.now();
      return;
    }

    this.health -= 5 * deltaTime;

    if (this.stateTimer > 3 && this.health > 0) {
      this.state = 'flee';
      this.isWounded = true;
      this.stateTimer = 0;
    }

    this.moveTowardsTarget(deltaTime, this.speed * 0.3);
  }

  private updateBleeding(deltaTime: number): { shouldBleed: boolean; bleedPosition: THREE.Vector3 | null } {
    this.lastBleedTime += deltaTime;
    if (this.lastBleedTime > 0.3) {
      this.lastBleedTime = 0;
      const bleedPos = this.position.clone();
      bleedPos.y = this.terrain.getHeight(bleedPos.x, bleedPos.z) + 0.02;
      return { shouldBleed: true, bleedPosition: bleedPos };
    }
    return { shouldBleed: false, bleedPosition: null };
  }

  private moveTowardsTarget(deltaTime: number, speed: number) {
    const direction = new THREE.Vector3();
    direction.subVectors(this.targetPosition, this.position);
    direction.y = 0;

    const distance = direction.length();
    if (distance < 0.1) return;

    direction.normalize();
    const moveDistance = Math.min(distance, speed * deltaTime);
    this.position.x += direction.x * moveDistance;
    this.position.z += direction.z * moveDistance;

    const angle = Math.atan2(direction.x, direction.z);
    const currentAngle = this.mesh.rotation.y;
    let angleDiff = angle - currentAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.mesh.rotation.y += angleDiff * Math.min(1, deltaTime * 5);

    if (speed > 1) {
      const legMovement = Math.sin(performance.now() * 0.01) * 0.1;
      this.mesh.children.forEach((child, i) => {
        if (child.name === 'limb') {
          child.rotation.x = i % 2 === 0 ? legMovement : -legMovement;
        }
      });
    }
  }

  private setRandomTarget() {
    const angle = Math.random() * Math.PI * 2;
    const distance = 5 + Math.random() * 10;
    this.targetPosition.set(
      this.position.x + Math.cos(angle) * distance,
      0,
      this.position.z + Math.sin(angle) * distance
    );
    this.clampTargetToBounds();
  }

  private setFleeTarget(playerPosition: THREE.Vector3) {
    const direction = new THREE.Vector3();
    direction.subVectors(this.position, playerPosition);
    direction.y = 0;
    direction.normalize();

    const angle = Math.atan2(direction.x, direction.z) + (Math.random() - 0.5) * 0.8;
    const distance = 15 + Math.random() * 10;

    this.targetPosition.set(
      this.position.x + Math.sin(angle) * distance,
      0,
      this.position.z + Math.cos(angle) * distance
    );
    this.clampTargetToBounds();
  }

  private clampTargetToBounds() {
    const halfSize = GAME_CONFIG.TERRAIN_SIZE / 2 - 5;
    this.targetPosition.x = Math.max(-halfSize, Math.min(halfSize, this.targetPosition.x));
    this.targetPosition.z = Math.max(-halfSize, Math.min(halfSize, this.targetPosition.z));
  }

  hit(damage: number, hitWorldPosition: THREE.Vector3): HitPart {
    let hitPart: HitPart = 'body';

    if (this.headMesh) {
      const headWorldPos = new THREE.Vector3();
      this.headMesh.getWorldPosition(headWorldPos);
      const headDist = hitWorldPosition.distanceTo(headWorldPos);
      if (headDist < 0.3 * this.size) {
        hitPart = 'head';
        damage *= 2.5;
      }
    }

    if (hitPart === 'body') {
      const bodyWorldPos = new THREE.Vector3();
      if (this.bodyMesh) {
        this.bodyMesh.getWorldPosition(bodyWorldPos);
        const bodyDist = Math.abs(hitWorldPosition.y - bodyWorldPos.y);
        if (bodyDist < 0.15 * this.size) {
          hitPart = 'heart';
          damage *= 2;
        }
      }
    }

    this.health -= damage;

    if (this.health <= 0) {
      this.state = 'dead';
      this.deadAt = performance.now();
    } else {
      this.state = 'wounded';
      this.isWounded = true;
      this.stateTimer = 0;
    }

    return hitPart;
  }

  isAlive(): boolean {
    return this.state !== 'dead';
  }

  getWounded(): boolean {
    return this.isWounded;
  }

  shouldCleanup(now: number): boolean {
    if (this.state !== 'dead' || this.deadAt === null) return false;
    return now - this.deadAt >= Prey.DEAD_CLEANUP_DELAY_MS;
  }
}
