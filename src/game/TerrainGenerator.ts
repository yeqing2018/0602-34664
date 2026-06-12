import * as THREE from 'three';
import { GAME_CONFIG, MAP_CONFIGS, SEASON_CONFIGS } from '@/config/gameConfig';
import type { MapType, HuntingSeason } from '@/types/game';

export class TerrainGenerator {
  private size: number;
  private segments: number;
  private mapType: MapType;
  private season: HuntingSeason;
  private seed: number;

  constructor(
    size = GAME_CONFIG.TERRAIN_SIZE,
    segments = 100,
    mapType: MapType = 'forest',
    season: HuntingSeason = 'autumn'
  ) {
    this.size = size;
    this.segments = segments;
    this.mapType = mapType;
    this.season = season;
    this.seed = Math.random() * 10000;
  }

  setMapType(mapType: MapType) {
    this.mapType = mapType;
    const config = MAP_CONFIGS.find((m) => m.type === mapType);
    if (config) {
      this.size = config.terrainSize;
    }
    this.seed = Math.random() * 10000;
  }

  setSeason(season: HuntingSeason) {
    this.season = season;
  }

  getMapConfig() {
    return MAP_CONFIGS.find((m) => m.type === this.mapType)!;
  }

  getSeasonConfig() {
    return SEASON_CONFIGS.find((s) => s.type === this.season)!;
  }

  private noise2D(x: number, z: number): number {
    const nx = x * 0.01 + this.seed;
    const nz = z * 0.01 + this.seed;
    const n1 = Math.sin(nx * 1.5) * Math.cos(nz * 1.5);
    const n2 = Math.sin(nx * 3 + 1) * Math.cos(nz * 2.5 + 2) * 0.5;
    const n3 = Math.sin(nx * 6 + 3) * Math.cos(nz * 5 + 1) * 0.25;
    return (n1 + n2 + n3) / 1.75;
  }

  generateTerrain(): THREE.Mesh {
    const config = this.getMapConfig();
    const seasonConfig = this.getSeasonConfig();
    const geometry = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const y = this.getHeight(x, z);
      positions.setY(i, y);

      const color = new THREE.Color(config.baseColor);
      if (this.season !== 'summer') {
        color.lerp(new THREE.Color(seasonConfig.foliageColor), 0.3);
      }
      if (y > 3 && this.mapType === 'mountain') {
        color.lerp(new THREE.Color(0xffffff), Math.min(1, (y - 3) / 4));
      }
      if (this.season === 'winter') {
        color.lerp(new THREE.Color(0xe8e8e8), 0.4);
      }

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: false,
    });

    const terrain = new THREE.Mesh(geometry, material);
    terrain.receiveShadow = true;
    terrain.name = 'terrain';
    return terrain;
  }

  getHeight(x: number, z: number): number {
    const config = this.getMapConfig();
    const elevation = config.elevationVariation;
    const baseNoise = this.noise2D(x, z);
    const n1 = Math.sin(x * 0.05) * Math.cos(z * 0.05) * elevation * 0.5;
    const n2 = Math.sin(x * 0.1 + 1) * Math.cos(z * 0.08 + 2) * elevation * 0.3;
    const n3 = baseNoise * elevation * 0.8;

    let height = n1 + n2 + n3;

    if (this.mapType === 'wetland') {
      const waterNoise = this.noise2D(x * 0.5, z * 0.5);
      if (waterNoise < -0.2) {
        height = Math.min(height, -0.3 + waterNoise * 0.5);
      }
    }

    if (this.mapType === 'mountain') {
      const mountainNoise = this.noise2D(x * 0.3, z * 0.3);
      height += Math.max(0, mountainNoise) * elevation * 1.5;
    }

    return height;
  }

  isWater(x: number, z: number): boolean {
    if (this.mapType !== 'wetland') return false;
    return this.getHeight(x, z) < -0.1;
  }

  generateTrees(count?: number): THREE.Group {
    const config = this.getMapConfig();
    const treeCount = count ?? config.treeDensity;
    const group = new THREE.Group();
    group.name = 'trees';

    for (let i = 0; i < treeCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 12 + Math.random() * (this.size / 2 - 20);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (this.isWater(x, z)) continue;

      const y = this.getHeight(x, z);

      let treeType: 'pine' | 'broadleaf' | 'palm' = 'pine';
      if (this.mapType === 'grassland') {
        if (Math.random() > 0.7) continue;
        treeType = 'broadleaf';
      } else if (this.mapType === 'wetland') {
        treeType = Math.random() > 0.5 ? 'pine' : 'broadleaf';
      } else if (this.mapType === 'forest') {
        treeType = Math.random() > 0.4 ? 'pine' : 'broadleaf';
      } else if (this.mapType === 'mountain') {
        if (y > 4) continue;
        treeType = 'pine';
      }

      const tree = this.createTree(treeType);
      tree.position.set(x, y, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      const scale = 0.7 + Math.random() * 0.8;
      tree.scale.setScalar(scale);

      group.add(tree);
    }

    return group;
  }

  private createTree(type: 'pine' | 'broadleaf' | 'palm'): THREE.Group {
    const tree = new THREE.Group();
    const seasonConfig = this.getSeasonConfig();

    const trunkHeight = 2.5 + Math.random() * 2.5;
    const trunkGeometry = new THREE.CylinderGeometry(0.15, 0.25, trunkHeight, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.95,
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    tree.add(trunk);

    let foliageColors: number[] = [];
    if (this.season === 'autumn') {
      foliageColors = [0xd4601e, 0xff8c00, 0xb8860b, 0x8b4513];
    } else if (this.season === 'winter') {
      foliageColors = type === 'pine' ? [0x2d5a27, 0x3a6b35] : [0xcccccc, 0xdddddd];
    } else if (this.season === 'spring') {
      foliageColors = [0x7cb342, 0x8bc34a, 0x9ccc65, 0x558b2f];
    } else {
      foliageColors = [0x2d5a27, 0x3a6b35, 0x1e4620, 0x2e7d32];
    }

    if (type === 'pine') {
      const foliageMaterial = new THREE.MeshStandardMaterial({
        color: foliageColors[Math.floor(Math.random() * foliageColors.length)],
        roughness: 0.85,
      });

      const layers = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < layers; i++) {
        const radius = 1.6 - i * 0.35;
        const height = 1.5 - i * 0.2;
        const coneGeometry = new THREE.ConeGeometry(radius, height, 8);
        const cone = new THREE.Mesh(coneGeometry, foliageMaterial);
        cone.position.y = trunkHeight + i * 0.9 + 0.4;
        cone.castShadow = true;
        tree.add(cone);
      }
    } else if (type === 'broadleaf') {
      const foliageMaterial = new THREE.MeshStandardMaterial({
        color: foliageColors[Math.floor(Math.random() * foliageColors.length)],
        roughness: 0.9,
      });

      const sphereCount = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < sphereCount; i++) {
        const radius = 0.8 + Math.random() * 0.6;
        const sphereGeometry = new THREE.SphereGeometry(radius, 8, 6);
        const sphere = new THREE.Mesh(sphereGeometry, foliageMaterial);
        sphere.position.set(
          (Math.random() - 0.5) * 1.2,
          trunkHeight + 0.5 + Math.random() * 1.0,
          (Math.random() - 0.5) * 1.2
        );
        sphere.castShadow = true;
        tree.add(sphere);
      }
    } else {
      const foliageMaterial = new THREE.MeshStandardMaterial({
        color: 0x228b22,
        roughness: 0.8,
      });

      for (let i = 0; i < 6; i++) {
        const leafGeometry = new THREE.BoxGeometry(0.1, 0.1, 2.5);
        const leaf = new THREE.Mesh(leafGeometry, foliageMaterial);
        const angle = (i / 6) * Math.PI * 2;
        leaf.position.set(
          Math.cos(angle) * 0.3,
          trunkHeight + 0.3,
          Math.sin(angle) * 0.3
        );
        leaf.rotation.z = Math.cos(angle) * 0.4;
        leaf.rotation.x = Math.sin(angle) * 0.4;
        leaf.castShadow = true;
        tree.add(leaf);
      }
    }

    return tree;
  }

  generateGrass(count?: number): THREE.Group {
    const config = this.getMapConfig();
    const grassCount = count ?? config.grassDensity;
    const group = new THREE.Group();
    group.name = 'grass';

    const seasonConfig = this.getSeasonConfig();
    let grassColor = 0x5a8c3a;
    if (this.season === 'autumn') grassColor = 0xc9a227;
    if (this.season === 'winter') grassColor = 0x8b8b6b;
    if (this.season === 'spring') grassColor = 0x7cb342;

    const grassGeometry = new THREE.ConeGeometry(0.04, 0.35, 4);
    const grassMaterial = new THREE.MeshStandardMaterial({
      color: grassColor,
      roughness: 1,
    });

    for (let i = 0; i < grassCount; i++) {
      const x = (Math.random() - 0.5) * this.size * 0.92;
      const z = (Math.random() - 0.5) * this.size * 0.92;

      if (this.isWater(x, z)) continue;

      const y = this.getHeight(x, z);
      if (this.mapType === 'mountain' && y > 3.5) continue;

      const grass = new THREE.Mesh(grassGeometry, grassMaterial);
      grass.position.set(x, y + 0.18, z);
      grass.rotation.y = Math.random() * Math.PI * 2;
      const scale = 0.7 + Math.random() * 0.8;
      grass.scale.setScalar(scale);
      group.add(grass);
    }

    return group;
  }

  generateRocks(count?: number): THREE.Group {
    const config = this.getMapConfig();
    const rockCount = count ?? config.rockDensity;
    const group = new THREE.Group();
    group.name = 'rocks';

    const rockMaterial = new THREE.MeshStandardMaterial({
      color: 0x6b6b6b,
      roughness: 0.95,
      flatShading: true,
    });

    for (let i = 0; i < rockCount; i++) {
      const size = 0.3 + Math.random() * 1.5;
      const geometry = new THREE.DodecahedronGeometry(size, 0);
      const rock = new THREE.Mesh(geometry, rockMaterial);

      const x = (Math.random() - 0.5) * this.size * 0.88;
      const z = (Math.random() - 0.5) * this.size * 0.88;

      if (this.isWater(x, z)) continue;

      const y = this.getHeight(x, z);

      rock.position.set(x, y + size * 0.3, z);
      rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      rock.castShadow = true;
      rock.receiveShadow = true;

      group.add(rock);
    }

    return group;
  }

  generateWater(): THREE.Group {
    const config = this.getMapConfig();
    const group = new THREE.Group();
    group.name = 'water';

    if (config.waterAreas <= 0) return group;

    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a90b8,
      transparent: true,
      opacity: 0.75,
      roughness: 0.1,
      metalness: 0.3,
    });

    if (this.mapType === 'wetland') {
      const waterGeometry = new THREE.PlaneGeometry(this.size, this.size, 20, 20);
      waterGeometry.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(waterGeometry, waterMaterial);
      water.position.y = -0.15;
      water.receiveShadow = true;
      group.add(water);
    } else {
      for (let i = 0; i < config.waterAreas; i++) {
        const pondSize = 15 + Math.random() * 20;
        const waterGeometry = new THREE.CircleGeometry(pondSize, 32);
        waterGeometry.rotateX(-Math.PI / 2);
        const water = new THREE.Mesh(waterGeometry, waterMaterial);

        const angle = Math.random() * Math.PI * 2;
        const radius = 20 + Math.random() * (this.size / 2 - 40);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        water.position.set(x, -0.1, z);
        water.receiveShadow = true;
        group.add(water);
      }
    }

    return group;
  }

  createSkyDome(): THREE.Mesh {
    const config = this.getMapConfig();
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(config.skyTopColor) },
        bottomColor: { value: new THREE.Color(config.skyBottomColor) },
        offset: { value: 33 },
        exponent: { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide,
    });

    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    sky.name = 'sky';
    return sky;
  }

  getFog(): THREE.FogExp2 {
    const config = this.getMapConfig();
    let fogColor = config.fogColor;
    if (this.season === 'winter') fogColor = 0xe8e8f0;
    if (this.season === 'autumn') fogColor = 0xe0d4c4;
    return new THREE.FogExp2(fogColor, config.fogDensity);
  }

  getAmbientIntensity(): number {
    return this.getMapConfig().ambientLight;
  }

  getSunPosition(): THREE.Vector3 {
    const config = this.getMapConfig();
    return new THREE.Vector3(
      config.sunPosition.x,
      config.sunPosition.y,
      config.sunPosition.z
    );
  }

  getSize(): number {
    return this.size;
  }
}
