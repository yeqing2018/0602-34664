import * as THREE from 'three';
import { GAME_CONFIG } from '@/config/gameConfig';
import type { Wind } from '@/types/game';
import type { TerrainGenerator } from './TerrainGenerator';
import type { PreySystem } from './PreySystem';
import type { Prey } from './Prey';
import type { HitPart } from '@/types/game';

export class Arrow {
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  isFlying: boolean;
  hasHit: boolean;
  mass: number;
  dragCoefficient: number;
  private trail: THREE.Points | null;
  private trailPositions: Float32Array;
  private trailIndex: number;

  constructor(startPosition: THREE.Vector3, direction: THREE.Vector3, speed: number) {
    this.position = startPosition.clone();
    this.velocity = direction.clone().normalize().multiplyScalar(speed);
    this.isFlying = true;
    this.hasHit = false;
    this.mass = 0.025;
    this.dragCoefficient = GAME_CONFIG.AIR_RESISTANCE;
    this.trail = null;
    this.trailPositions = new Float32Array(300);
    this.trailIndex = 0;

    this.mesh = this.createMesh();
    this.mesh.position.copy(this.position);
    this.updateRotation();
    this.createTrail();
  }

  private createMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'arrow';

    const shaftGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8);
    const shaftMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.7 });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.4;
    group.add(shaft);

    const headGeometry = new THREE.ConeGeometry(0.02, 0.08, 8);
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0x808080, metalness: 0.8, roughness: 0.3 });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.05;
    group.add(head);

    const vaneMaterial = new THREE.MeshStandardMaterial({ color: 0xd4601e, side: THREE.DoubleSide });
    const vaneGeometry = new THREE.PlaneGeometry(0.06, 0.12);
    const vane1 = new THREE.Mesh(vaneGeometry, vaneMaterial);
    vane1.position.set(0, 0, -0.75);
    vane1.rotation.y = Math.PI / 4;
    group.add(vane1);

    const vane2 = new THREE.Mesh(vaneGeometry, vaneMaterial);
    vane2.position.set(0, 0, -0.75);
    vane2.rotation.y = -Math.PI / 4;
    group.add(vane2);

    const vane3 = new THREE.Mesh(vaneGeometry, vaneMaterial);
    vane3.position.set(0, 0, -0.75);
    vane3.rotation.x = Math.PI / 2;
    group.add(vane3);

    return group;
  }

  private createTrail() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.02,
      transparent: true,
      opacity: 0.6,
    });
    this.trail = new THREE.Points(geometry, material);
  }

  getTrail(): THREE.Points | null {
    return this.trail;
  }

  private updateRotation() {
    if (this.velocity.lengthSq() > 0.001) {
      const direction = this.velocity.clone().normalize();
      this.mesh.lookAt(this.position.clone().add(direction));
    }
  }

  update(
    deltaTime: number,
    wind: Wind,
    terrain: TerrainGenerator,
    preySystem: PreySystem
  ): { hit: boolean; prey: Prey | null; hitPart: HitPart | null; hitPoint: THREE.Vector3 | null } {
    if (!this.isFlying || this.hasHit) {
      return { hit: false, prey: null, hitPart: null, hitPoint: null };
    }

    const gravity = new THREE.Vector3(0, -GAME_CONFIG.GRAVITY, 0);
    this.velocity.add(gravity.multiplyScalar(deltaTime));

    const windRad = (wind.direction * Math.PI) / 180;
    const windForce = new THREE.Vector3(Math.sin(windRad) * wind.speed * 0.5, 0, Math.cos(windRad) * wind.speed * 0.5);
    this.velocity.add(windForce.multiplyScalar(deltaTime));

    const speed = this.velocity.length();
    if (speed > 0) {
      const drag = this.dragCoefficient * speed * speed * deltaTime;
      this.velocity.multiplyScalar(Math.max(0, 1 - drag / speed));
    }

    const oldPosition = this.position.clone();
    this.position.add(this.velocity.clone().multiplyScalar(deltaTime));

    const groundY = terrain.getHeight(this.position.x, this.position.z);
    if (this.position.y <= groundY + 0.01) {
      this.position.y = groundY + 0.01;
      this.hasHit = true;
      this.isFlying = false;
      this.velocity.set(0, 0, 0);
    }

    const halfSize = GAME_CONFIG.TERRAIN_SIZE / 2;
    if (Math.abs(this.position.x) > halfSize || Math.abs(this.position.z) > halfSize) {
      this.hasHit = true;
      this.isFlying = false;
    }

    if (this.trail) {
      const idx = this.trailIndex * 3;
      this.trailPositions[idx] = this.position.x;
      this.trailPositions[idx + 1] = this.position.y;
      this.trailPositions[idx + 2] = this.position.z;
      this.trailIndex = (this.trailIndex + 1) % 100;
      (this.trail.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    this.mesh.position.copy(this.position);
    this.updateRotation();

    if (this.hasHit) {
      return { hit: true, prey: null, hitPart: null, hitPoint: this.position.clone() };
    }

    const preyResult = this.checkPreyCollision(oldPosition, preySystem);
    if (preyResult.hit) {
      this.hasHit = true;
      this.isFlying = false;
    }

    return preyResult;
  }

  private checkPreyCollision(
    oldPosition: THREE.Vector3,
    preySystem: PreySystem
  ): { hit: boolean; prey: Prey | null; hitPart: HitPart | null; hitPoint: THREE.Vector3 | null } {
    const direction = new THREE.Vector3().subVectors(this.position, oldPosition);
    const distance = direction.length();
    if (distance < 0.001) return { hit: false, prey: null, hitPart: null, hitPoint: null };

    const raycaster = new THREE.Raycaster();
    raycaster.set(oldPosition, direction.normalize());
    raycaster.far = distance + 0.5;

    const preyList = preySystem.getPreyList();
    for (const prey of preyList) {
      if (!prey.isAlive()) continue;

      let hitObject: THREE.Object3D | null = null;
      let hitPoint: THREE.Vector3 | null = null;

      prey.mesh.traverse((child) => {
        if ((child as THREE.Mesh).isMesh && !hitObject) {
          const mesh = child as THREE.Mesh;
          const intersects = raycaster.intersectObject(mesh, false);
          if (intersects.length > 0) {
            hitObject = child;
            hitPoint = intersects[0].point;
          }
        }
      });

      if (hitObject && hitPoint) {
        const damage = this.velocity.length() * 0.8;
        const hitPart = prey.hit(damage, hitPoint);
        return { hit: true, prey, hitPart, hitPoint };
      }
    }

    return { hit: false, prey: null, hitPart: null, hitPoint: null };
  }
}

export class ArrowPhysics {
  private arrows: Arrow[] = [];
  private scene: THREE.Scene;
  private terrain: TerrainGenerator;
  private preySystem: PreySystem;

  constructor(scene: THREE.Scene, terrain: TerrainGenerator, preySystem: PreySystem) {
    this.scene = scene;
    this.terrain = terrain;
    this.preySystem = preySystem;
  }

  fireArrow(
    position: THREE.Vector3,
    direction: THREE.Vector3,
    chargeLevel: number,
    minSpeed: number = GAME_CONFIG.MIN_ARROW_SPEED,
    maxSpeed: number = GAME_CONFIG.MAX_ARROW_SPEED
  ): Arrow {
    const speed = minSpeed + (maxSpeed - minSpeed) * chargeLevel;
    const arrow = new Arrow(position, direction, speed);
    this.arrows.push(arrow);
    this.scene.add(arrow.mesh);
    const trail = arrow.getTrail();
    if (trail) this.scene.add(trail);
    return arrow;
  }

  update(
    deltaTime: number,
    wind: Wind
  ): Array<{ hit: boolean; prey: Prey | null; hitPart: HitPart | null; hitPoint: THREE.Vector3 | null }> {
    const results: Array<{ hit: boolean; prey: Prey | null; hitPart: HitPart | null; hitPoint: THREE.Vector3 | null }> = [];

    this.arrows = this.arrows.filter((arrow) => {
      const result = arrow.update(deltaTime, wind, this.terrain, this.preySystem);
      if (result.hit) {
        results.push(result);
      }
      if (arrow.hasHit) {
        setTimeout(() => {
          this.scene.remove(arrow.mesh);
          const trail = arrow.getTrail();
          if (trail) this.scene.remove(trail);
        }, 5000);
        return false;
      }
      if (arrow.position.y < -50) {
        this.scene.remove(arrow.mesh);
        const trail = arrow.getTrail();
        if (trail) this.scene.remove(trail);
        return false;
      }
      return true;
    });

    return results;
  }

  clearAll() {
    this.arrows.forEach((arrow) => {
      this.scene.remove(arrow.mesh);
      const trail = arrow.getTrail();
      if (trail) this.scene.remove(trail);
    });
    this.arrows = [];
  }
}

export function calculateAimOffset(
  distance: number,
  windSpeed: number,
  windDirection: number,
  shootDirection: THREE.Vector3
): { verticalOffset: number; horizontalOffset: number } {
  const gravity = GAME_CONFIG.GRAVITY;
  const avgSpeed = (GAME_CONFIG.MIN_ARROW_SPEED + GAME_CONFIG.MAX_ARROW_SPEED) / 2;
  const time = distance / avgSpeed;

  const verticalDrop = 0.5 * gravity * time * time;
  const verticalOffset = verticalDrop / distance;

  const shootAngle = Math.atan2(shootDirection.x, shootDirection.z) * (180 / Math.PI);
  const angleDiff = ((windDirection - shootAngle + 540) % 360) - 180;
  const crosswind = windSpeed * Math.sin(angleDiff * (Math.PI / 180));
  const horizontalDrift = 0.5 * crosswind * 0.5 * time * time;
  const horizontalOffset = horizontalDrift / distance;

  return { verticalOffset, horizontalOffset };
}
