import * as THREE from 'three';
import type { PreyType, PreyState, HitPart, TrackType } from '@/types/game';
import { PREY_CONFIGS, GAME_CONFIG } from '@/config/gameConfig';
import type { TerrainGenerator } from './TerrainGenerator';
import type { TrackSystem } from './TrackSystem';
import type { ScentSystem } from './ScentSystem';
import type { NoiseSystem } from './NoiseSystem';

export interface PreyPerception {
  visualThreat: number;
  audioThreat: number;
  scentThreat: number;
  baitAttraction: number;
  predatorThreat: number;
  totalThreat: number;
}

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
  private trackSystem: TrackSystem | null;
  private scentSystem: ScentSystem | null;
  private noiseSystem: NoiseSystem | null;
  private lastBleedTime: number;
  private headMesh: THREE.Mesh | null;
  private bodyMesh: THREE.Mesh | null;
  private static readonly DEAD_CLEANUP_DELAY_MS = 5000;

  private herdId: string | null;
  private herdLeader: boolean;
  private territoryCenter: THREE.Vector3 | null;
  private territorySize: number;
  private lastTrackTime: number;
  private lastScentTime: number;
  private migrationDirection: THREE.Vector3 | null;
  private perception: PreyPerception;
  private threatPosition: THREE.Vector3 | null;
  private alertLevel: number;
  private hunger: number;
  private restNeed: number;
  private matingUrge: number;

  constructor(
    type: PreyType,
    position: THREE.Vector3,
    terrain: TerrainGenerator,
    trackSystem?: TrackSystem,
    scentSystem?: ScentSystem,
    noiseSystem?: NoiseSystem,
    herdId?: string
  ) {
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
    this.trackSystem = trackSystem || null;
    this.scentSystem = scentSystem || null;
    this.noiseSystem = noiseSystem || null;
    this.lastBleedTime = 0;
    this.headMesh = null;
    this.bodyMesh = null;

    this.herdId = herdId || (config.isHerd ? `herd_${Math.random().toString(36).substr(2, 6)}` : null);
    this.herdLeader = this.herdId ? Math.random() > 0.7 : false;
    this.territoryCenter = config.isPredator && config.territorySize ? position.clone() : null;
    this.territorySize = config.territorySize || 0;
    this.lastTrackTime = 0;
    this.lastScentTime = 0;
    this.migrationDirection = null;
    this.perception = {
      visualThreat: 0,
      audioThreat: 0,
      scentThreat: 0,
      baitAttraction: 0,
      predatorThreat: 0,
      totalThreat: 0,
    };
    this.threatPosition = null;
    this.alertLevel = 0;
    this.hunger = Math.random();
    this.restNeed = Math.random() * 0.5;
    this.matingUrge = Math.random();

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

    if (this.type === 'deer' || this.type === 'moose') {
      const antlerMaterial = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.9 });
      const antlerSize = this.type === 'moose' ? 0.6 : 0.4;
      const antlerGeometry = new THREE.CylinderGeometry(0.02 * this.size, 0.01 * this.size, antlerSize * this.size, 4);
      const leftAntler = new THREE.Mesh(antlerGeometry, antlerMaterial);
      leftAntler.position.set(bodyLength * 0.6, bodyHeight * 1.25, headSize * 0.3);
      leftAntler.rotation.z = 0.4;
      group.add(leftAntler);
      const rightAntler = new THREE.Mesh(antlerGeometry, antlerMaterial);
      rightAntler.position.set(bodyLength * 0.6, bodyHeight * 1.25, -headSize * 0.3);
      rightAntler.rotation.z = -0.4;
      group.add(rightAntler);
    }

    if (this.type === 'turkey') {
      const tailMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513, side: THREE.DoubleSide });
      const tailGeometry = new THREE.CircleGeometry(0.3 * this.size, 8, 0, Math.PI);
      const tail = new THREE.Mesh(tailGeometry, tailMaterial);
      tail.position.set(-bodyLength * 0.5, bodyHeight * 0.8, 0);
      tail.rotation.y = Math.PI / 2;
      group.add(tail);
    }

    if (this.type === 'duck') {
      const beakMaterial = new THREE.MeshStandardMaterial({ color: 0xffa500 });
      const beakGeometry = new THREE.ConeGeometry(0.05 * this.size, 0.15 * this.size, 4);
      const beak = new THREE.Mesh(beakGeometry, beakMaterial);
      beak.position.set(bodyLength * 0.8, bodyHeight * 0.85, 0);
      beak.rotation.z = Math.PI / 2;
      group.add(beak);
    }

    return group;
  }

  update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    playerNoiseLevel: number,
    isPlayerSneaking: boolean,
    camoEffectiveness: number = 0
  ): { shouldBleed: boolean; bleedPosition: THREE.Vector3 | null } {
    let bleedResult = { shouldBleed: false, bleedPosition: null as THREE.Vector3 | null };
    const currentState: PreyState = this.state;

    if (currentState === 'dead') {
      this.applyDeadPose();
      return bleedResult;
    }

    this.stateTimer += deltaTime;
    this.updateNeeds(deltaTime);
    this.updatePerception(playerPosition, playerNoiseLevel, isPlayerSneaking, camoEffectiveness);
    this.leaveTracks(deltaTime);
    this.emitScent(deltaTime);

    this.decideState(playerPosition);

    switch (this.state) {
      case 'idle':
        this.updateIdle(deltaTime);
        break;
      case 'graze':
        this.updateGraze(deltaTime);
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
      case 'migrate':
        this.updateMigrate(deltaTime);
        break;
      case 'patrol':
        this.updatePatrol(deltaTime);
        break;
      case 'hunt':
        this.updateHunt(deltaTime, playerPosition);
        break;
      case 'mate':
        this.updateMate(deltaTime);
        break;
    }

    this.position.y = this.terrain.getHeight(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);

    if (this.state === 'dead') {
      this.applyDeadPose();
    }

    return bleedResult;
  }

  private updateNeeds(deltaTime: number): void {
    this.hunger = Math.min(1, this.hunger + deltaTime * 0.01);
    this.restNeed = Math.min(1, this.restNeed + deltaTime * 0.005);
    this.matingUrge = Math.min(1, this.matingUrge + deltaTime * 0.002);
  }

  private updatePerception(
    playerPosition: THREE.Vector3,
    playerNoiseLevel: number,
    isPlayerSneaking: boolean,
    camoEffectiveness: number
  ): void {
    const config = PREY_CONFIGS.find((c) => c.type === this.type)!;
    const distanceToPlayer = this.position.distanceTo(playerPosition);

    this.perception.visualThreat = 0;
    if (distanceToPlayer < this.alertDistance * 1.5) {
      const visibility = 1 - camoEffectiveness;
      const sneakFactor = isPlayerSneaking ? GAME_CONFIG.SNEAK_ALERT_MULTIPLIER : 1;
      const falloff = Math.max(0, 1 - distanceToPlayer / (this.alertDistance * 1.5));
      this.perception.visualThreat = falloff * config.sightSensitivity * visibility * sneakFactor;
    }

    this.perception.audioThreat = 0;
    if (this.noiseSystem) {
      const noiseLevel = this.noiseSystem.getNoiseAtPosition(this.position);
      this.perception.audioThreat = Math.min(1, noiseLevel * config.hearingSensitivity);
    } else {
      const audioFalloff = Math.max(0, 1 - distanceToPlayer / (this.alertDistance * 2));
      this.perception.audioThreat = audioFalloff * playerNoiseLevel * config.hearingSensitivity * 0.5;
    }

    this.perception.scentThreat = 0;
    if (this.scentSystem) {
      const scentLevel = this.scentSystem.getPlayerScentAtPosition(this.position);
      this.perception.scentThreat = Math.min(1, scentLevel * config.smellSensitivity);
    }

    this.perception.baitAttraction = 0;
    if (this.scentSystem) {
      const baitInfo = this.scentSystem.getScentAtPosition(this.position, 40, 'bait');
      if (baitInfo.intensity > 0) {
        const baitConfig = PREY_CONFIGS.find((c) => c.type === this.type);
        this.perception.baitAttraction = Math.min(1, baitInfo.intensity * 1.5);
      }
    }

    this.perception.totalThreat = Math.max(
      this.perception.visualThreat,
      this.perception.audioThreat,
      this.perception.scentThreat
    );

    if (this.perception.totalThreat > 0.3) {
      this.threatPosition = playerPosition.clone();
      this.alertLevel = Math.min(1, this.alertLevel + deltaTime * 2);
    } else {
      this.alertLevel = Math.max(0, this.alertLevel - deltaTime * 0.5);
    }
  }

  private leaveTracks(deltaTime: number): void {
    if (!this.trackSystem || this.state === 'dead') return;

    this.lastTrackTime += deltaTime;
    const trackInterval = this.state === 'flee' ? 0.3 : this.state === 'wounded' ? 0.5 : 1.5;

    if (this.lastTrackTime >= trackInterval) {
      this.lastTrackTime = 0;
      let trackType: TrackType = 'footprint';
      if (this.state === 'wounded') {
        trackType = 'blood';
      } else if (this.state === 'graze' && Math.random() > 0.7) {
        trackType = 'dropping';
      } else if (this.state === 'idle' && Math.random() > 0.9) {
        trackType = Math.random() > 0.5 ? 'bedding' : 'rubbing';
      }
      this.trackSystem.addTrack(trackType, this.position, this.type);
    }
  }

  private emitScent(deltaTime: number): void {
    if (!this.scentSystem || this.state === 'dead') return;

    this.lastScentTime += deltaTime;
    if (this.lastScentTime >= 2) {
      this.lastScentTime = 0;
      this.scentSystem.addScent(this.position, 'prey', this.type);
    }
  }

  private decideState(playerPosition: THREE.Vector3): void {
    if (this.state === 'dead' || this.state === 'wounded') return;

    const distanceToPlayer = this.position.distanceTo(playerPosition);

    if (this.perception.totalThreat > 0.7 || distanceToPlayer < this.fleeDistance) {
      this.state = 'flee';
      this.stateTimer = 0;
      this.setFleeTarget(playerPosition);
      return;
    }

    if (this.perception.totalThreat > 0.35 || this.alertLevel > 0.5) {
      if (this.state !== 'alert') {
        this.state = 'alert';
        this.stateTimer = 0;
      }
      return;
    }

    if (this.perception.baitAttraction > 0.4 && this.state !== 'migrate') {
      return;
    }

    const config = PREY_CONFIGS.find((c) => c.type === this.type)!;

    if (config.isPredator && this.territoryCenter) {
      if (this.state !== 'patrol' && this.state !== 'hunt') {
        this.state = 'patrol';
        this.stateTimer = 0;
      }
      return;
    }

    if (config.isHerd && this.herdLeader && (this.type === 'deer' || this.type === 'moose')) {
      if (Math.random() < 0.002 && this.state !== 'migrate') {
        this.state = 'migrate';
        this.stateTimer = 0;
        const angle = Math.random() * Math.PI * 2;
        this.migrationDirection = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
      }
      return;
    }

    if (this.hunger > 0.7 && this.state === 'idle') {
      this.state = 'graze';
      this.stateTimer = 0;
      return;
    }

    if (this.stateTimer > 3 + Math.random() * 4) {
      this.stateTimer = 0;
      if (this.hunger > 0.5) {
        this.state = 'graze';
      } else if (this.restNeed > 0.7) {
        this.state = 'idle';
      } else {
        this.state = Math.random() > 0.5 ? 'graze' : 'idle';
        if (Math.random() > 0.6) {
          this.setRandomTarget();
        }
      }
    }
  }

  private applyDeadPose() {
    this.mesh.rotation.z = Math.PI / 2;
    this.mesh.position.y -= 0.3;
  }

  private updateIdle(deltaTime: number) {
    this.restNeed = Math.max(0, this.restNeed - deltaTime * 0.02);
    this.moveTowardsTarget(deltaTime, this.speed * 0.1);
  }

  private updateGraze(deltaTime: number) {
    this.hunger = Math.max(0, this.hunger - deltaTime * 0.05);
    this.moveTowardsTarget(deltaTime, this.speed * 0.15);

    if (this.stateTimer > 5 + Math.random() * 5) {
      this.setRandomTarget();
      this.stateTimer = 0;
    }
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
      this.headMesh.position.y = 0.9 * this.size + Math.sin(this.stateTimer * 6) * 0.08;
    }

    if (this.type === 'turkey') {
      this.mesh.position.y = this.terrain.getHeight(this.position.x, this.position.z) + Math.sin(this.stateTimer * 4) * 0.02;
    }

    if (this.perception.totalThreat > 0.6 || this.stateTimer > 2.5) {
      this.state = 'flee';
      this.stateTimer = 0;
      this.setFleeTarget(playerPosition);
    } else if (this.perception.totalThreat < 0.2 && this.stateTimer > 3) {
      this.state = 'idle';
      this.stateTimer = 0;
    }
  }

  private updateFlee(deltaTime: number, playerPosition: THREE.Vector3) {
    const distanceToPlayer = this.position.distanceTo(playerPosition);
    if (distanceToPlayer > this.alertDistance * 2.5 && this.stateTimer > 6 && this.perception.totalThreat < 0.2) {
      this.state = 'idle';
      this.stateTimer = 0;
      this.alertLevel = 0;
      return;
    }

    if (this.position.distanceTo(this.targetPosition) < 2 || this.stateTimer > 3) {
      this.setFleeTarget(playerPosition);
      this.stateTimer = 0;
    }

    const speedMultiplier = this.isWounded ? 0.5 : 1.3;
    this.moveTowardsTarget(deltaTime, this.speed * speedMultiplier);
  }

  private updateWounded(deltaTime: number) {
    if (this.health <= 0) {
      this.state = 'dead';
      this.deadAt = performance.now();
      return;
    }

    this.health -= 5 * deltaTime;

    if (this.stateTimer > 2 && this.health > 0) {
      this.state = 'flee';
      this.isWounded = true;
      this.stateTimer = 0;
    }

    this.moveTowardsTarget(deltaTime, this.speed * 0.25);
  }

  private updateMigrate(deltaTime: number) {
    if (!this.migrationDirection) {
      this.state = 'idle';
      return;
    }

    if (this.stateTimer > 20 + Math.random() * 20) {
      this.state = 'idle';
      this.migrationDirection = null;
      return;
    }

    this.targetPosition.copy(this.position).add(this.migrationDirection.clone().multiplyScalar(10));
    this.clampTargetToBounds();
    this.moveTowardsTarget(deltaTime, this.speed * 0.5);
  }

  private updatePatrol(deltaTime: number) {
    if (!this.territoryCenter) {
      this.state = 'idle';
      return;
    }

    if (this.position.distanceTo(this.targetPosition) < 2 || this.stateTimer > 8) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * this.territorySize * 0.7;
      this.targetPosition.set(
        this.territoryCenter.x + Math.sin(angle) * dist,
        0,
        this.territoryCenter.z + Math.cos(angle) * dist
      );
      this.clampTargetToBounds();
      this.stateTimer = 0;
    }

    this.moveTowardsTarget(deltaTime, this.speed * 0.4);
  }

  private updateHunt(deltaTime: number, playerPosition: THREE.Vector3) {
    const distanceToPlayer = this.position.distanceTo(playerPosition);

    if (distanceToPlayer < 3) {
      return;
    }

    this.targetPosition.copy(playerPosition);
    this.moveTowardsTarget(deltaTime, this.speed * 0.8);
  }

  private updateMate(deltaTime: number) {
    this.matingUrge = Math.max(0, this.matingUrge - deltaTime * 0.1);

    if (this.matingUrge < 0.1 || this.stateTimer > 10) {
      this.state = 'idle';
      this.stateTimer = 0;
    }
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
    const distance = 5 + Math.random() * 15;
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
    if (direction.lengthSq() > 0) {
      direction.normalize();
    } else {
      const angle = Math.random() * Math.PI * 2;
      direction.set(Math.sin(angle), 0, Math.cos(angle));
    }

    const angle = Math.atan2(direction.x, direction.z) + (Math.random() - 0.5) * 1.0;
    const distance = 20 + Math.random() * 15;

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
      if (headDist < 0.35 * this.size) {
        hitPart = 'head';
        damage *= 2.5;
      }
    }

    if (hitPart === 'body' && this.bodyMesh) {
      const bodyWorldPos = new THREE.Vector3();
      this.bodyMesh.getWorldPosition(bodyWorldPos);
      const bodyDist = Math.abs(hitWorldPosition.y - bodyWorldPos.y);
      if (bodyDist < 0.18 * this.size) {
        hitPart = 'heart';
        damage *= 2.2;
      }
    }

    this.health -= damage;
    this.isWounded = true;

    if (this.health <= 0) {
      this.state = 'dead';
      this.deadAt = performance.now();
    } else {
      this.state = 'wounded';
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

  getHerdId(): string | null {
    return this.herdId;
  }

  isHerdLeader(): boolean {
    return this.herdLeader;
  }

  getAlertLevel(): number {
    return this.alertLevel;
  }

  shouldCleanup(now: number): boolean {
    if (this.state !== 'dead' || this.deadAt === null) return false;
    return now - this.deadAt >= Prey.DEAD_CLEANUP_DELAY_MS;
  }
}
