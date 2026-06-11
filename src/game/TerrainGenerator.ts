import * as THREE from 'three';
import { GAME_CONFIG } from '@/config/gameConfig';

export class TerrainGenerator {
  private size: number;
  private segments: number;

  constructor(size = GAME_CONFIG.TERRAIN_SIZE, segments = 100) {
    this.size = size;
    this.segments = segments;
  }

  generateTerrain(): THREE.Mesh {
    const geometry = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const y = this.getHeight(x, z);
      positions.setY(i, y);
    }
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: 0x4a7c3a,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: false,
    });

    const terrain = new THREE.Mesh(geometry, material);
    terrain.receiveShadow = true;
    terrain.name = 'terrain';
    return terrain;
  }

  getHeight(x: number, z: number): number {
    const n1 = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.5;
    const n2 = Math.sin(x * 0.1 + 1) * Math.cos(z * 0.08 + 2) * 0.8;
    const n3 = Math.sin(x * 0.02 + z * 0.03) * 2;
    return n1 + n2 + n3;
  }

  generateTrees(count: number): THREE.Group {
    const group = new THREE.Group();
    group.name = 'trees';

    for (let i = 0; i < count; i++) {
      const tree = this.createTree();
      const angle = Math.random() * Math.PI * 2;
      const radius = 15 + Math.random() * (this.size / 2 - 20);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = this.getHeight(x, z);

      tree.position.set(x, y, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      const scale = 0.8 + Math.random() * 0.6;
      tree.scale.setScalar(scale);

      group.add(tree);
    }

    return group;
  }

  private createTree(): THREE.Group {
    const tree = new THREE.Group();

    const trunkHeight = 3 + Math.random() * 2;
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, trunkHeight, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    tree.add(trunk);

    const foliageColor = [0x2d5a27, 0x3a6b35, 0x1e4620][Math.floor(Math.random() * 3)];
    const foliageMaterial = new THREE.MeshStandardMaterial({
      color: foliageColor,
      roughness: 0.8,
    });

    const layers = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < layers; i++) {
      const radius = 1.8 - i * 0.4;
      const height = 1.8 - i * 0.3;
      const coneGeometry = new THREE.ConeGeometry(radius, height, 8);
      const cone = new THREE.Mesh(coneGeometry, foliageMaterial);
      cone.position.y = trunkHeight + i * 1.0 + 0.5;
      cone.castShadow = true;
      tree.add(cone);
    }

    return tree;
  }

  generateGrass(count: number): THREE.Group {
    const group = new THREE.Group();
    group.name = 'grass';

    const grassGeometry = new THREE.ConeGeometry(0.05, 0.4, 4);
    const grassMaterial = new THREE.MeshStandardMaterial({
      color: 0x5a8c3a,
      roughness: 1,
    });

    for (let i = 0; i < count; i++) {
      const grass = new THREE.Mesh(grassGeometry, grassMaterial);
      const x = (Math.random() - 0.5) * this.size * 0.9;
      const z = (Math.random() - 0.5) * this.size * 0.9;
      const y = this.getHeight(x, z);
      grass.position.set(x, y + 0.2, z);
      grass.rotation.y = Math.random() * Math.PI * 2;
      group.add(grass);
    }

    return group;
  }

  generateRocks(count: number): THREE.Group {
    const group = new THREE.Group();
    group.name = 'rocks';

    const rockMaterial = new THREE.MeshStandardMaterial({
      color: 0x6b6b6b,
      roughness: 0.95,
      flatShading: true,
    });

    for (let i = 0; i < count; i++) {
      const size = 0.3 + Math.random() * 1.2;
      const geometry = new THREE.DodecahedronGeometry(size, 0);
      const rock = new THREE.Mesh(geometry, rockMaterial);

      const x = (Math.random() - 0.5) * this.size * 0.85;
      const z = (Math.random() - 0.5) * this.size * 0.85;
      const y = this.getHeight(x, z);

      rock.position.set(x, y + size * 0.3, z);
      rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      rock.castShadow = true;
      rock.receiveShadow = true;

      group.add(rock);
    }

    return group;
  }

  createSkyDome(): THREE.Mesh {
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x87ceeb) },
        bottomColor: { value: new THREE.Color(0xf0e68c) },
        offset: { value: 33 },
        exponent: { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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
}
