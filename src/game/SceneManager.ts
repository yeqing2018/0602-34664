import * as THREE from 'three';
import { TerrainGenerator } from './TerrainGenerator';
import { PlayerController } from './PlayerController';
import { PreySystem } from './PreySystem';
import { ArrowPhysics } from './ArrowPhysics';
import { BloodSystem } from './BloodSystem';
import { calculateAimOffset } from './ArrowPhysics';
import { GAME_CONFIG } from '@/config/gameConfig';
import type { Wind, HitPart } from '@/types/game';
import type { Prey } from './Prey';

export interface SceneEvents {
  onPreyHit?: (prey: Prey, hitPart: HitPart, distance: number) => void;
  onPreyKilled?: (prey: Prey, hitPart: HitPart, distance: number) => void;
  onTargetSpotted?: (distance: number | null) => void;
}

export class SceneManager {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private terrainGenerator: TerrainGenerator;
  private playerController: PlayerController;
  private preySystem: PreySystem;
  private arrowPhysics: ArrowPhysics;
  private bloodSystem: BloodSystem;
  private animationId: number | null;
  private lastTime: number;
  private isRunning: boolean;
  private events: SceneEvents;
  private windRef: { current: Wind };
  private sneakRef: { current: boolean };
  private clock: THREE.Clock;
  private bowGroup: THREE.Group;
  private aimLine: THREE.Line | null;

  constructor(
    container: HTMLElement,
    events: SceneEvents,
    windRef: { current: Wind },
    sneakRef: { current: boolean }
  ) {
    this.container = container;
    this.events = events;
    this.windRef = windRef;
    this.sneakRef = sneakRef;
    this.isRunning = false;
    this.animationId = null;
    this.lastTime = 0;
    this.clock = new THREE.Clock();
    this.aimLine = null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0xc4d4e0, 60, 180);

    this.camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.terrainGenerator = new TerrainGenerator();
    this.playerController = new PlayerController(this.camera, this.terrainGenerator);
    this.preySystem = new PreySystem(this.scene, this.terrainGenerator);
    this.arrowPhysics = new ArrowPhysics(this.scene, this.terrainGenerator, this.preySystem);
    this.bloodSystem = new BloodSystem(this.scene);
    this.bowGroup = new THREE.Group();

    this.setupLights();
    this.setupEnvironment();
    this.setupBow();

    window.addEventListener('resize', this.onResize);
  }

  private setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xfff4e0, 1.0);
    directionalLight.position.set(50, 80, 30);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 200;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.bias = -0.0005;
    this.scene.add(directionalLight);

    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x3a5f0b, 0.4);
    this.scene.add(hemisphereLight);
  }

  private setupEnvironment() {
    const sky = this.terrainGenerator.createSkyDome();
    this.scene.add(sky);

    const terrain = this.terrainGenerator.generateTerrain();
    this.scene.add(terrain);

    const trees = this.terrainGenerator.generateTrees(80);
    this.scene.add(trees);

    const rocks = this.terrainGenerator.generateRocks(30);
    this.scene.add(rocks);

    const grass = this.terrainGenerator.generateGrass(500);
    this.scene.add(grass);
  }

  private setupBow() {
    const bowMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.8,
    });
    const stringMaterial = new THREE.LineBasicMaterial({ color: 0xd2b48c });

    const bowLimbGeometry = new THREE.TorusGeometry(0.35, 0.025, 8, 16, Math.PI);
    const bowLimb = new THREE.Mesh(bowLimbGeometry, bowMaterial);
    bowLimb.rotation.z = Math.PI / 2;
    this.bowGroup.add(bowLimb);

    const handleGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8);
    const handle = new THREE.Mesh(handleGeometry, bowMaterial);
    handle.position.set(0, 0, 0);
    this.bowGroup.add(handle);

    const stringPoints = [
      new THREE.Vector3(0, 0.33, 0),
      new THREE.Vector3(0, 0, -0.05),
      new THREE.Vector3(0, -0.33, 0),
    ];
    const stringGeometry = new THREE.BufferGeometry().setFromPoints(stringPoints);
    const bowString = new THREE.Line(stringGeometry, stringMaterial);
    bowString.name = 'bowString';
    this.bowGroup.add(bowString);

    this.bowGroup.position.set(0.35, -0.25, -0.5);
    this.bowGroup.scale.setScalar(1.1);
    this.camera.add(this.bowGroup);
    this.scene.add(this.camera);
  }

  updateBowString(chargeLevel: number) {
    const bowString = this.bowGroup.getObjectByName('bowString') as THREE.Line;
    if (!bowString) return;

    const pullback = chargeLevel * 0.15;
    const stringPoints = [
      new THREE.Vector3(0, 0.33, 0),
      new THREE.Vector3(0, 0, -0.05 - pullback),
      new THREE.Vector3(0, -0.33, 0),
    ];
    bowString.geometry.dispose();
    bowString.geometry = new THREE.BufferGeometry().setFromPoints(stringPoints);
  }

  showAimGuide(distance: number) {
    this.removeAimGuide();

    const { verticalOffset, horizontalOffset } = calculateAimOffset(
      distance,
      this.windRef.current.speed,
      this.windRef.current.direction,
      this.playerController.getForwardDirection()
    );

    const points: THREE.Vector3[] = [];
    const direction = this.playerController.getForwardDirection();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3();
    right.crossVectors(direction, up).normalize();

    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const pos = this.playerController.position.clone();
      pos.add(direction.clone().multiplyScalar(distance * t));
      pos.add(up.clone().multiplyScalar(verticalOffset * distance * t * (1 - t) * 4));
      pos.add(right.clone().multiplyScalar(horizontalOffset * distance * t * (1 - t) * 4));
      points.push(pos);
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineDashedMaterial({
      color: 0x00ff00,
      dashSize: 0.5,
      gapSize: 0.3,
      transparent: true,
      opacity: 0.7,
    });
    this.aimLine = new THREE.Line(geometry, material);
    this.aimLine.computeLineDistances();
    this.scene.add(this.aimLine);
  }

  removeAimGuide() {
    if (this.aimLine) {
      this.scene.remove(this.aimLine);
      this.aimLine.geometry.dispose();
      (this.aimLine.material as THREE.Material).dispose();
      this.aimLine = null;
    }
  }

  fireArrow(chargeLevel: number) {
    const direction = this.playerController.getForwardDirection();
    const startPos = this.playerController.position.clone();
    startPos.y -= 0.1;
    this.arrowPhysics.fireArrow(startPos, direction, chargeLevel);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.preySystem.spawnInitialPrey(5);
    this.lastTime = performance.now();
    this.animate();
  }

  stop() {
    this.isRunning = false;
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  reset() {
    this.preySystem.clearAll();
    this.arrowPhysics.clearAll();
    this.bloodSystem.clearAll();
    this.playerController.position.set(0, 1.7, 0);
    this.playerController.yaw = 0;
    this.playerController.pitch = 0;
    this.removeAimGuide();
  }

  private animate = () => {
    if (!this.isRunning) return;
    this.animationId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const deltaTime = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    this.update(deltaTime);
    this.render();
  };

  private update(deltaTime: number) {
    const targetInfo = this.preySystem.findNearestPreyInSight(
      this.playerController.position,
      this.playerController.getForwardDirection(),
      150
    );

    if (targetInfo) {
      this.events.onTargetSpotted?.(targetInfo.distance);
    } else {
      this.events.onTargetSpotted?.(null);
    }

    const newBlood = this.preySystem.update(
      deltaTime,
      this.playerController.position,
      this.playerController.getNoiseLevel(),
      this.sneakRef.current
    );

    newBlood.forEach((spot) => {
      this.bloodSystem.addBloodSpot(spot.position);
    });

    const hitResults = this.arrowPhysics.update(deltaTime, this.windRef.current);
    hitResults.forEach((result) => {
      if (result.hit && result.prey && result.hitPart && result.hitPoint) {
        const distance = this.playerController.position.distanceTo(result.hitPoint);
        this.bloodSystem.addBloodSplat(result.hitPoint);
        if (!result.prey.isAlive()) {
          this.events.onPreyKilled?.(result.prey, result.hitPart, distance);
        } else {
          this.events.onPreyHit?.(result.prey, result.hitPart, distance);
        }
      } else if (result.hit && result.hitPoint) {
        this.bloodSystem.addBloodSpot(result.hitPoint, 0.1);
      }
    });

    this.bloodSystem.update();
    this.preySystem.removeDeadPrey();
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
  }

  private onResize = () => {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  };

  getPlayerController(): PlayerController {
    return this.playerController;
  }

  getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
