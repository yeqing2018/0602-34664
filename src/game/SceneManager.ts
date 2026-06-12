import * as THREE from 'three';
import { TerrainGenerator } from './TerrainGenerator';
import { PlayerController } from './PlayerController';
import { PreySystem } from './PreySystem';
import { ArrowPhysics } from './ArrowPhysics';
import { BloodSystem } from './BloodSystem';
import { TrackSystem } from './TrackSystem';
import { ScentSystem } from './ScentSystem';
import { NoiseSystem } from './NoiseSystem';
import { calculateAimOffset } from './ArrowPhysics';
import { GAME_CONFIG, WEAPON_CONFIGS, CAMO_CONFIGS, BAIT_CONFIGS } from '@/config/gameConfig';
import type { Wind, HitPart, MapType, HuntingSeason, WeaponType, CamoType, BaitType } from '@/types/game';
import type { Prey } from './Prey';

export interface SceneEvents {
  onPreyHit?: (prey: Prey, hitPart: HitPart, distance: number) => void;
  onPreyKilled?: (prey: Prey, hitPart: HitPart, distance: number) => void;
  onTargetSpotted?: (distance: number | null) => void;
  onTracksFound?: (count: number) => void;
}

export interface ActiveBait {
  type: BaitType;
  position: THREE.Vector3;
  createdAt: number;
  mesh: THREE.Mesh;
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
  private trackSystem: TrackSystem;
  private scentSystem: ScentSystem;
  private noiseSystem: NoiseSystem;
  private animationId: number | null;
  private lastTime: number;
  private isRunning: boolean;
  private events: SceneEvents;
  private windRef: { current: Wind };
  private sneakRef: { current: boolean };
  private clock: THREE.Clock;
  private bowGroup: THREE.Group;
  private aimLine: THREE.Line | null;

  private currentMap: MapType;
  private currentSeason: HuntingSeason;
  private currentWeapon: WeaponType;
  private currentCamo: CamoType;
  private activeBaits: ActiveBait[];
  private playerScentTimer: number;
  private isBinocularsActive: boolean;
  private originalFov: number;
  private environmentGroup: THREE.Group | null;

  constructor(
    container: HTMLElement,
    events: SceneEvents,
    windRef: { current: Wind },
    sneakRef: { current: boolean },
    mapType: MapType = 'forest',
    season: HuntingSeason = 'autumn'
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
    this.currentMap = mapType;
    this.currentSeason = season;
    this.currentWeapon = 'bow_recurve';
    this.currentCamo = 'none';
    this.activeBaits = [];
    this.playerScentTimer = 0;
    this.isBinocularsActive = false;
    this.originalFov = 75;
    this.environmentGroup = null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    this.camera = new THREE.PerspectiveCamera(
      this.originalFov,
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

    this.terrainGenerator = new TerrainGenerator(GAME_CONFIG.TERRAIN_SIZE, 100, mapType, season);
    this.playerController = new PlayerController(this.camera, this.terrainGenerator);
    this.trackSystem = new TrackSystem(this.scene, this.terrainGenerator);
    this.scentSystem = new ScentSystem(this.scene);
    this.noiseSystem = new NoiseSystem(this.scene);
    this.preySystem = new PreySystem(
      this.scene,
      this.terrainGenerator,
      this.trackSystem,
      this.scentSystem,
      this.noiseSystem,
      mapType,
      season
    );
    this.arrowPhysics = new ArrowPhysics(this.scene, this.terrainGenerator, this.preySystem);
    this.bloodSystem = new BloodSystem(this.scene);
    this.bowGroup = new THREE.Group();

    this.setupLights();
    this.setupEnvironment();
    this.setupBow();

    window.addEventListener('resize', this.onResize);
  }

  private setupLights() {
    const ambientIntensity = this.terrainGenerator.getAmbientIntensity();
    const ambientLight = new THREE.AmbientLight(0xffffff, ambientIntensity);
    this.scene.add(ambientLight);

    const sunPos = this.terrainGenerator.getSunPosition();
    const directionalLight = new THREE.DirectionalLight(0xfff4e0, 1.0);
    directionalLight.position.copy(sunPos);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 300;
    directionalLight.shadow.camera.left = -120;
    directionalLight.shadow.camera.right = 120;
    directionalLight.shadow.camera.top = 120;
    directionalLight.shadow.camera.bottom = -120;
    directionalLight.shadow.bias = -0.0005;
    this.scene.add(directionalLight);

    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x3a5f0b, 0.4);
    this.scene.add(hemisphereLight);
  }

  private setupEnvironment() {
    if (this.environmentGroup) {
      this.scene.remove(this.environmentGroup);
      this.disposeGroup(this.environmentGroup);
    }

    this.environmentGroup = new THREE.Group();
    this.environmentGroup.name = 'environment';

    this.scene.fog = this.terrainGenerator.getFog();

    const sky = this.terrainGenerator.createSkyDome();
    this.environmentGroup.add(sky);

    const terrain = this.terrainGenerator.generateTerrain();
    this.environmentGroup.add(terrain);

    const water = this.terrainGenerator.generateWater();
    if (water.children.length > 0) {
      this.environmentGroup.add(water);
    }

    const trees = this.terrainGenerator.generateTrees();
    this.environmentGroup.add(trees);

    const rocks = this.terrainGenerator.generateRocks();
    this.environmentGroup.add(rocks);

    const grass = this.terrainGenerator.generateGrass();
    this.environmentGroup.add(grass);

    this.scene.add(this.environmentGroup);
  }

  private disposeGroup(group: THREE.Group) {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  }

  private setupBow() {
    this.bowGroup.clear();
    this.createBowMesh(this.currentWeapon);
    this.bowGroup.position.set(0.35, -0.25, -0.5);
    this.bowGroup.scale.setScalar(1.1);
    this.camera.add(this.bowGroup);
    this.scene.add(this.camera);
  }

  private createBowMesh(weaponType: WeaponType) {
    const weaponConfig = WEAPON_CONFIGS.find((w) => w.type === weaponType);
    if (!weaponConfig) return;

    let bowColor = 0x5c4033;
    let bowScale = 1.1;

    if (weaponType === 'bow_compound') {
      bowColor = 0x3a3a3a;
      bowScale = 1.0;
    } else if (weaponType === 'bow_long') {
      bowColor = 0x8b4513;
      bowScale = 1.3;
    } else if (weaponType === 'crossbow') {
      bowColor = 0x2a2a2a;
      bowScale = 1.0;
    }

    const bowMaterial = new THREE.MeshStandardMaterial({
      color: bowColor,
      roughness: 0.7,
      metalness: weaponType === 'crossbow' || weaponType === 'bow_compound' ? 0.4 : 0.1,
    });
    const stringMaterial = new THREE.LineBasicMaterial({ color: 0xd2b48c });

    if (weaponType === 'crossbow') {
      const stockGeometry = new THREE.BoxGeometry(0.1, 0.08, 0.5);
      const stock = new THREE.Mesh(stockGeometry, bowMaterial);
      stock.position.set(0, -0.02, -0.2);
      this.bowGroup.add(stock);

      const limbGeometry = new THREE.BoxGeometry(0.6, 0.03, 0.06);
      const limb = new THREE.Mesh(limbGeometry, bowMaterial);
      limb.position.set(0, 0, 0.05);
      this.bowGroup.add(limb);

      const stringPoints = [
        new THREE.Vector3(-0.3, 0, 0.05),
        new THREE.Vector3(0, 0, -0.1),
        new THREE.Vector3(0.3, 0, 0.05),
      ];
      const stringGeometry = new THREE.BufferGeometry().setFromPoints(stringPoints);
      const bowString = new THREE.Line(stringGeometry, stringMaterial);
      bowString.name = 'bowString';
      this.bowGroup.add(bowString);
    } else {
      const bowLimbGeometry = new THREE.TorusGeometry(0.35 * bowScale, 0.025, 8, 16, Math.PI);
      const bowLimb = new THREE.Mesh(bowLimbGeometry, bowMaterial);
      bowLimb.rotation.z = Math.PI / 2;
      this.bowGroup.add(bowLimb);

      const handleGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8);
      const handle = new THREE.Mesh(handleGeometry, bowMaterial);
      handle.position.set(0, 0, 0);
      this.bowGroup.add(handle);

      const stringPoints = [
        new THREE.Vector3(0, 0.33 * bowScale, 0),
        new THREE.Vector3(0, 0, -0.05),
        new THREE.Vector3(0, -0.33 * bowScale, 0),
      ];
      const stringGeometry = new THREE.BufferGeometry().setFromPoints(stringPoints);
      const bowString = new THREE.Line(stringGeometry, stringMaterial);
      bowString.name = 'bowString';
      this.bowGroup.add(bowString);
    }
  }

  updateBowString(chargeLevel: number) {
    const bowString = this.bowGroup.getObjectByName('bowString') as THREE.Line;
    if (!bowString) return;

    const weaponConfig = WEAPON_CONFIGS.find((w) => w.type === this.currentWeapon);
    const scale = weaponConfig?.type === 'bow_long' ? 1.3 : 1.1;
    const pullback = chargeLevel * 0.15;

    let stringPoints: THREE.Vector3[];
    if (this.currentWeapon === 'crossbow') {
      stringPoints = [
        new THREE.Vector3(-0.3, 0, 0.05),
        new THREE.Vector3(0, 0, -0.1 - pullback),
        new THREE.Vector3(0.3, 0, 0.05),
      ];
    } else {
      stringPoints = [
        new THREE.Vector3(0, 0.33 * scale, 0),
        new THREE.Vector3(0, 0, -0.05 - pullback),
        new THREE.Vector3(0, -0.33 * scale, 0),
      ];
    }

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

    const weaponConfig = WEAPON_CONFIGS.find((w) => w.type === this.currentWeapon);
    if (weaponConfig) {
      this.arrowPhysics.fireArrow(
        startPos,
        direction,
        chargeLevel,
        weaponConfig.minArrowSpeed,
        weaponConfig.maxArrowSpeed
      );
      this.noiseSystem.addNoise(
        startPos,
        'player_shot',
        weaponConfig.noiseLevel,
        40 + weaponConfig.noiseLevel * 20
      );
    } else {
      this.arrowPhysics.fireArrow(startPos, direction, chargeLevel);
      this.noiseSystem.addNoise(startPos, 'player_shot', 0.4, 50);
    }
  }

  placeBait(baitType: BaitType) {
    if (this.activeBaits.length >= GAME_CONFIG.MAX_BAITS) return false;
    if (baitType === 'none') return false;

    const baitConfig = BAIT_CONFIGS.find((b) => b.type === baitType);
    if (!baitConfig) return false;

    const forward = this.playerController.getForwardDirection();
    const baitPos = this.playerController.position.clone()
      .add(forward.multiplyScalar(2));
    baitPos.y = this.terrainGenerator.getHeight(baitPos.x, baitPos.z) + 0.1;

    let baitColor = 0xffff00;
    if (baitType === 'corn') baitColor = 0xffd700;
    else if (baitType === 'apple') baitColor = 0xff0000;
    else if (baitType === 'salt') baitColor = 0xffffff;
    else if (baitType === 'deer_call' || baitType === 'duck_call') baitColor = 0x8b4513;

    const geometry = baitType.includes('call')
      ? new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8)
      : new THREE.SphereGeometry(0.15, 8, 6);
    const material = new THREE.MeshStandardMaterial({ color: baitColor });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(baitPos);
    if (baitType.includes('call')) mesh.rotation.x = Math.PI / 2;

    this.scene.add(mesh);
    this.activeBaits.push({
      type: baitType,
      position: baitPos,
      createdAt: performance.now(),
      mesh,
    });

    this.scentSystem.addScent(baitPos, 'bait');

    if (baitType.includes('call')) {
      this.noiseSystem.addNoise(
        baitPos,
        'bait_call',
        0.8,
        baitConfig.attractRadius
      );
    }

    return true;
  }

  toggleBinoculars(): boolean {
    this.isBinocularsActive = !this.isBinocularsActive;
    this.camera.fov = this.isBinocularsActive ? 25 : this.originalFov;
    this.camera.updateProjectionMatrix();

    if (this.bowGroup) {
      this.bowGroup.visible = !this.isBinocularsActive;
    }

    return this.isBinocularsActive;
  }

  switchWeapon(weaponType: WeaponType) {
    this.currentWeapon = weaponType;
    this.setupBow();
  }

  switchCamo(camoType: CamoType) {
    this.currentCamo = camoType;
  }

  getCamoEffectiveness(): number {
    const camoConfig = CAMO_CONFIGS.find((c) => c.type === this.currentCamo);
    if (!camoConfig) return 0;
    if (camoConfig.maps.includes(this.currentMap)) {
      return camoConfig.effectiveness;
    }
    return camoConfig.effectiveness * 0.3;
  }

  setMap(mapType: MapType) {
    this.currentMap = mapType;
    this.terrainGenerator.setMapType(mapType);
    this.preySystem.setMapAndSeason(mapType, this.currentSeason);
    this.setupEnvironment();
  }

  setSeason(season: HuntingSeason) {
    this.currentSeason = season;
    this.terrainGenerator.setSeason(season);
    this.preySystem.setMapAndSeason(this.currentMap, season);
    this.setupEnvironment();
  }

  getCurrentMap(): MapType {
    return this.currentMap;
  }

  getCurrentSeason(): HuntingSeason {
    return this.currentSeason;
  }

  getCurrentWeapon(): WeaponType {
    return this.currentWeapon;
  }

  getCurrentCamo(): CamoType {
    return this.currentCamo;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.preySystem.spawnInitialPrey(6);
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
    this.trackSystem.clearAll();
    this.scentSystem.clearAll();
    this.noiseSystem.clearAll();
    this.activeBaits.forEach((bait) => {
      this.scene.remove(bait.mesh);
      bait.mesh.geometry.dispose();
      (bait.mesh.material as THREE.Material).dispose();
    });
    this.activeBaits = [];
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

    const camoEffectiveness = this.getCamoEffectiveness();
    const newBlood = this.preySystem.update(
      deltaTime,
      this.playerController.position,
      this.playerController.getNoiseLevel(),
      this.sneakRef.current,
      camoEffectiveness
    );

    newBlood.forEach((spot) => {
      this.bloodSystem.addBloodSpot(spot.position);
    });

    this.trackSystem.update();
    this.scentSystem.update(deltaTime, this.windRef.current);
    this.noiseSystem.update(deltaTime);

    this.playerScentTimer += deltaTime;
    if (this.playerScentTimer >= 1.5) {
      this.playerScentTimer = 0;
      this.scentSystem.addScent(this.playerController.position, 'player');
    }

    const noiseLevel = this.playerController.getNoiseLevel();
    if (noiseLevel > 0.5) {
      this.noiseSystem.addNoise(
        this.playerController.position,
        'player_move',
        noiseLevel * 0.3,
        noiseLevel > 1.2 ? 25 : 15
      );
    }

    const hitResults = this.arrowPhysics.update(deltaTime, this.windRef.current);
    hitResults.forEach((result) => {
      if (result.hit && result.prey && result.hitPart && result.hitPoint) {
        const distance = this.playerController.position.distanceTo(result.hitPoint);
        this.bloodSystem.addBloodSplat(result.hitPoint);
        this.trackSystem.addBloodTrack(result.hitPoint, result.prey.type);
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

    this.activeBaits = this.activeBaits.filter((bait) => {
      const baitConfig = BAIT_CONFIGS.find((b) => b.type === bait.type);
      if (!baitConfig) return false;
      const age = performance.now() - bait.createdAt;
      if (age > baitConfig.duration * 1000) {
        this.scene.remove(bait.mesh);
        bait.mesh.geometry.dispose();
        (bait.mesh.material as THREE.Material).dispose();
        return false;
      }
      if (Math.random() < 0.02) {
        this.scentSystem.addScent(bait.position, 'bait');
      }
      return true;
    });

    const nearbyTracks = this.trackSystem.getTracksNear(this.playerController.position, 3);
    if (nearbyTracks.length > 0) {
      this.events.onTracksFound?.(nearbyTracks.length);
    }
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

  getTrackSystem(): TrackSystem {
    return this.trackSystem;
  }

  getScentSystem(): ScentSystem {
    return this.scentSystem;
  }

  getNoiseSystem(): NoiseSystem {
    return this.noiseSystem;
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    this.reset();
    if (this.environmentGroup) {
      this.disposeGroup(this.environmentGroup);
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
