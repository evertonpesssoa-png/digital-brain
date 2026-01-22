import * as THREE from 'three';
import Game from '../../../Game.class';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import * as MATH from '../../../Utils/Math.class';
import vertexShaderGrooveParticles from '../../../../Shaders/particles/groove.vert.glsl';
import fragmentShaderGrooveParticles from '../../../../Shaders/particles/groove.frag.glsl';
import vertexShaderBrain from '../../../../Shaders/brain/brain.vert.glsl';
import fragmentShaderBrain from '../../../../Shaders/brain/brain.frag.glsl';
import NeuralThreads from './NeuralThreads.class';

export default class Brain {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.debug = this.game.debug;
    this.time = this.game.time;

    this.modelResource = this.game.resources.items.brainModel;

    this.outset = 0.003;
    this.redThreshold = 0.5;
    this.grooveAnimationSpeed = 1.0;
    this.targetParticleCount = 7000;
    this.isReady = false;

    this.setMaterial();
    this.setModelInstance();
  }

  async initialize(onProgress) {
    await this.setupSurfaceSampling(onProgress);
    this.neuralThreads = new NeuralThreads();
    this.setupDebug();
    this.isReady = true;
    return this;
  }

  setMaterial() {
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertexShaderBrain,
      fragmentShader: fragmentShaderBrain,
      uniforms: {
        // Base colors
        uBaseColor: { value: new THREE.Color(0x492469) },
        uFresnelColor: { value: new THREE.Color(0xb3a1cf) },
        uFresnelPower: { value: 2.5 },
        uFresnelIntensity: { value: 1.2 },

        // Specular for wet/slimy appearance
        uSpecularIntensity: { value: 0.6 },
        uSpecularShininess: { value: 32.0 },
        uRoughness: { value: 0.3 },

        // Light position
        uLightPosition: { value: new THREE.Vector3(2.0, 3.0, 2.0) },

        // Electric glow effect
        uTime: { value: 0 },
        uElectricColor: { value: new THREE.Color(0x8b5cf6) }, // Purple-blue
        uElectricIntensity: { value: 2.5 },
        uElectricSpeed: { value: 1.5 },
        uElectricFrequency: { value: 8.0 },
      },
      side: THREE.FrontSide,
      depthWrite: true,
      depthTest: true,
    });
  }

  setModelInstance() {
    this.brain = this.modelResource.scene;

    this.brain.traverse((child) => {
      if (child.isMesh) {
        child.material = this.material;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    this.scene.add(this.brain);
  }

  buildRedVertexSet() {
    const geometry = this.brainMesh.geometry;
    const colorAttr = geometry.getAttribute('color');

    if (!colorAttr) {
      console.warn('No vertex color attribute found');
      return new Set();
    }

    const redVertices = new Set();

    for (let i = 0; i < colorAttr.count; i++) {
      const r = colorAttr.getX(i);
      const g = colorAttr.getY(i);
      const b = colorAttr.getZ(i);

      if (r > this.redThreshold && r > g * 1.5 && r > b * 1.5) {
        redVertices.add(i);
      }
    }

    return redVertices;
  }

  async setupSurfaceSampling(onProgress) {
    if (this.grooveParticles) {
      this.scene.remove(this.grooveParticles);
      this.grooveParticles = null;
    }
    if (this.grooveParticlesGeometry) {
      this.grooveParticlesGeometry.dispose();
      this.grooveParticlesGeometry = null;
    }
    if (this.grooveParticlesMaterial) {
      this.grooveParticlesMaterial.dispose();
      this.grooveParticlesMaterial = null;
    }

    this.brainMesh = null;

    this.brain.traverse((child) => {
      if (child.isMesh && child.geometry && !this.brainMesh) {
        this.brainMesh = child;
      }
    });

    if (!this.brainMesh) {
      console.warn('No mesh found for surface sampling');
      return;
    }

    const geometry = this.brainMesh.geometry;
    const colorAttr = geometry.getAttribute('color');

    if (!colorAttr) {
      console.warn('No vertex color attribute found on mesh');
      return;
    }

    const redVertices = this.buildRedVertexSet();

    if (redVertices.size === 0) {
      console.warn('No red vertices found!');
      return;
    }

    // Build spatial index for red vertices only
    const posAttr = geometry.getAttribute('position');
    const redVertexData = [];

    for (const vertexIndex of redVertices) {
      const pos = new THREE.Vector3().fromBufferAttribute(posAttr, vertexIndex);
      redVertexData.push({
        index: vertexIndex,
        position: pos,
      });
    }

    // Create a simple spatial hash grid
    const gridSize = 0.01;
    const spatialGrid = new Map();

    const getGridKey = (pos) => {
      const x = Math.floor(pos.x / gridSize);
      const y = Math.floor(pos.y / gridSize);
      const z = Math.floor(pos.z / gridSize);
      return `${x},${y},${z}`;
    };

    // Populate grid with red vertices only
    for (const data of redVertexData) {
      const key = getGridKey(data.position);
      if (!spatialGrid.has(key)) {
        spatialGrid.set(key, []);
      }
      spatialGrid.get(key).push(data);
    }

    if (onProgress) onProgress(5);

    const targetParticleCount = this.targetParticleCount;
    const maxAttempts = targetParticleCount * 6;

    this.sampler = new MeshSurfaceSampler(this.brainMesh)
      .setWeightAttribute(null)
      .build();

    this.sampledData = [];
    const tempPosition = new THREE.Vector3();
    const tempNormal = new THREE.Vector3();

    let attempts = 0;
    const batchSize = 5000;
    const samplingWeight = 0.8;
    const geometryWeight = 0.2;

    const findNearestRedVertex = (pos) => {
      const centerKey = getGridKey(pos);
      const [cx, cy, cz] = centerKey.split(',').map(Number);

      let closestDist = Infinity;
      let closestData = null;

      // Check neighboring grid cells (3x3x3 = 27 cells)
      const searchRadius = 1;
      for (let dx = -searchRadius; dx <= searchRadius; dx++) {
        for (let dy = -searchRadius; dy <= searchRadius; dy++) {
          for (let dz = -searchRadius; dz <= searchRadius; dz++) {
            const key = `${cx + dx},${cy + dy},${cz + dz}`;
            const cellData = spatialGrid.get(key);

            if (cellData) {
              for (const data of cellData) {
                const dist = data.position.distanceToSquared(pos);
                if (dist < closestDist) {
                  closestDist = dist;
                  closestData = data;
                }
              }
            }
          }
        }
      }

      return closestData;
    };

    if (onProgress) onProgress(10);

    while (
      this.sampledData.length < targetParticleCount &&
      attempts < maxAttempts
    ) {
      for (
        let batch = 0;
        batch < batchSize &&
        attempts < maxAttempts &&
        this.sampledData.length < targetParticleCount;
        batch++
      ) {
        this.sampler.sample(tempPosition, tempNormal);
        attempts++;

        const nearestData = findNearestRedVertex(tempPosition);

        if (!nearestData) continue;

        const maxDistance = gridSize * 1;
        if (nearestData.position.distanceTo(tempPosition) > maxDistance)
          continue;

        this.sampledData.push({
          vertexIndex: nearestData.index,
          offset: tempPosition.clone().sub(nearestData.position),
          normal: tempNormal.clone(),
          random: MATH.random(),
          size: MATH.random() * 0.5 + 0.5,
        });
      }

      if (onProgress) {
        const samplingProgress = Math.min((attempts / maxAttempts) * 100, 100);
        const weightedProgress = 10 + samplingProgress * samplingWeight * 0.9;
        onProgress(weightedProgress);
      }

      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    this.grooveParticlesCount = this.sampledData.length;

    if (this.grooveParticlesCount === 0) {
      console.warn('No particles created! Check vertex colors and threshold.');
      if (onProgress) onProgress(100);
      return;
    }

    const baseProgress = samplingWeight * 100;

    if (onProgress) onProgress(baseProgress + geometryWeight * 100 * 0.1);

    const positions = new Float32Array(this.grooveParticlesCount * 3);
    const randoms = new Float32Array(this.grooveParticlesCount);
    const sizes = new Float32Array(this.grooveParticlesCount);

    for (let i = 0; i < this.grooveParticlesCount; i++) {
      randoms[i] = this.sampledData[i].random;
      sizes[i] = this.sampledData[i].size;
    }

    if (onProgress) onProgress(baseProgress + geometryWeight * 100 * 0.3);

    this.grooveParticlesGeometry = new THREE.BufferGeometry();
    this.grooveParticlesGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3),
    );
    this.grooveParticlesGeometry.setAttribute(
      'aRandom',
      new THREE.BufferAttribute(randoms, 1),
    );
    this.grooveParticlesGeometry.setAttribute(
      'aSize',
      new THREE.BufferAttribute(sizes, 1),
    );

    if (onProgress) onProgress(baseProgress + geometryWeight * 100 * 0.6);

    this.grooveParticlesMaterial = new THREE.ShaderMaterial({
      vertexShader: vertexShaderGrooveParticles,
      fragmentShader: fragmentShaderGrooveParticles,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 50.0 },
        uColor1: { value: new THREE.Color(0xff9b57) },
        uColor2: { value: new THREE.Color(0xd5750f) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTexture: { value: this.game.resources.items.particlesTexture },
      },
    });

    this.grooveParticles = new THREE.Points(
      this.grooveParticlesGeometry,
      this.grooveParticlesMaterial,
    );
    this.grooveParticles.frustumCulled = false;

    this.scene.add(this.grooveParticles);

    if (onProgress) onProgress(baseProgress + geometryWeight * 100 * 0.85);

    this.updateGrooveParticlesPositions();

    if (onProgress) {
      onProgress(100);
    }
  }

  updateGrooveParticlesPositions() {
    if (
      !this.brainMesh ||
      !this.grooveParticlesGeometry ||
      !this.grooveParticles
    )
      return;

    const positionAttribute =
      this.grooveParticlesGeometry.getAttribute('position');
    const posAttr = this.brainMesh.geometry.getAttribute('position');

    this.brainMesh.updateMatrixWorld(true);

    for (let i = 0; i < this.grooveParticlesCount; i++) {
      const data = this.sampledData[i];

      const basePos = new THREE.Vector3().fromBufferAttribute(
        posAttr,
        data.vertexIndex,
      );

      const finalPos = basePos
        .add(data.offset)
        .add(data.normal.clone().multiplyScalar(this.outset));

      finalPos.applyMatrix4(this.brainMesh.matrixWorld);

      positionAttribute.array[i * 3] = finalPos.x;
      positionAttribute.array[i * 3 + 1] = finalPos.y;
      positionAttribute.array[i * 3 + 2] = finalPos.z;
    }

    positionAttribute.needsUpdate = true;
  }

  setupDebug() {
    if (!this.debug) return;

    if (this.grooveParticlesMaterial) {
      this.debug.add(
        this,
        'targetParticleCount',
        {
          min: 100,
          max: 50000,
          step: 100,
          label: 'Particle Density',
          onChange: async () => {
            await this.setupSurfaceSampling();
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this.grooveParticlesMaterial.uniforms.uSize,
        'value',
        {
          min: 1.0,
          max: 200.0,
          step: 1.0,
          label: 'Particle Size',
        },
        'Groove Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this,
        'outset',
        {
          min: 0.0,
          max: 0.05,
          step: 0.001,
          label: 'Outset Distance',
          onChange: () => {
            this.updateGrooveParticlesPositions();
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this.grooveParticlesMaterial.uniforms.uColor1,
        'value',
        {
          color: true,
          label: 'Color 1',
        },
        'Groove Particles',
        true, // Theme control - COLOR
      );

      this.debug.add(
        this.grooveParticlesMaterial.uniforms.uColor2,
        'value',
        {
          color: true,
          label: 'Color 2',
        },
        'Groove Particles',
        true, // Theme control - COLOR
      );

      this.debug.add(
        this,
        'grooveAnimationSpeed',
        {
          min: 0.0,
          max: 5.0,
          step: 0.1,
          label: 'Animation Speed',
        },
        'Groove Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this,
        'redThreshold',
        {
          min: 0.0,
          max: 1.0,
          step: 0.05,
          label: 'Red Threshold',
          onChange: async () => {
            await this.setupSurfaceSampling();
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );

      const particleSettings = {
        visible: true,
        depthWrite: false,
        blending: 'Additive',
      };

      this.debug.add(
        particleSettings,
        'visible',
        {
          label: 'Particles Visible',
          onChange: (value) => {
            if (this.grooveParticles) {
              this.grooveParticles.visible = value;
            }
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );

      this.debug.add(
        particleSettings,
        'depthWrite',
        {
          label: 'Depth Write',
          onChange: (value) => {
            this.grooveParticlesMaterial.depthWrite = value;
            this.grooveParticlesMaterial.needsUpdate = true;
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );

      const blendingModes = {
        Normal: THREE.NormalBlending,
        Additive: THREE.AdditiveBlending,
        Subtractive: THREE.SubtractiveBlending,
        Multiply: THREE.MultiplyBlending,
      };

      this.debug.add(
        particleSettings,
        'blending',
        {
          options: Object.keys(blendingModes),
          label: 'Blending Mode',
          onChange: (value) => {
            this.grooveParticlesMaterial.blending = blendingModes[value];
            this.grooveParticlesMaterial.needsUpdate = true;
          },
        },
        'Groove Particles',
        false, // Not a theme control
      );
    }

    this.debug.add(
      this.material.uniforms.uBaseColor,
      'value',
      {
        color: true,
        label: 'Base Color',
      },
      'Brain',
      true, // Theme control - COLOR
    );

    this.debug.add(
      this.material.uniforms.uFresnelColor,
      'value',
      {
        color: true,
        label: 'Fresnel/Rim Color',
      },
      'Brain',
      true, // Theme control - COLOR
    );

    this.debug.add(
      this.material.uniforms.uFresnelPower,
      'value',
      {
        min: 0.5,
        max: 8.0,
        step: 0.1,
        label: 'Fresnel Power',
      },
      'Brain',
      false, // Not a theme control
    );

    this.debug.add(
      this.material.uniforms.uFresnelIntensity,
      'value',
      {
        min: 0.0,
        max: 3.0,
        step: 0.1,
        label: 'Fresnel Intensity',
      },
      'Brain',
      false, // Not a theme control
    );

    // Specular controls for wet look
    this.debug.add(
      this.material.uniforms.uSpecularIntensity,
      'value',
      {
        min: 0.0,
        max: 2.0,
        step: 0.05,
        label: 'Specular Intensity',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uSpecularShininess,
      'value',
      {
        min: 1.0,
        max: 128.0,
        step: 1.0,
        label: 'Specular Shininess',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uRoughness,
      'value',
      {
        min: 0.0,
        max: 1.0,
        step: 0.05,
        label: 'Roughness',
      },
      'Brain',
      false,
    );

    // Light position controls
    this.debug.add(
      this.material.uniforms.uLightPosition.value,
      'x',
      {
        min: -5.0,
        max: 5.0,
        step: 0.1,
        label: 'Light X',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uLightPosition.value,
      'y',
      {
        min: -5.0,
        max: 5.0,
        step: 0.1,
        label: 'Light Y',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uLightPosition.value,
      'z',
      {
        min: -5.0,
        max: 5.0,
        step: 0.1,
        label: 'Light Z',
      },
      'Brain',
      false,
    );

    // Electric glow controls
    this.debug.add(
      this.material.uniforms.uElectricColor,
      'value',
      {
        color: true,
        label: 'Electric Color',
      },
      'Brain',
      true, // Theme control - COLOR
    );

    this.debug.add(
      this.material.uniforms.uElectricIntensity,
      'value',
      {
        min: 0.0,
        max: 10.0,
        step: 0.1,
        label: 'Electric Intensity',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uElectricSpeed,
      'value',
      {
        min: 0.0,
        max: 5.0,
        step: 0.1,
        label: 'Electric Speed',
      },
      'Brain',
      false,
    );

    this.debug.add(
      this.material.uniforms.uElectricFrequency,
      'value',
      {
        min: 1.0,
        max: 20.0,
        step: 0.5,
        label: 'Electric Frequency',
      },
      'Brain',
      false,
    );

    if (this.game.renderer && this.game.renderer.rendererInstance) {
      const renderer = this.game.renderer.rendererInstance;

      this.debug.add(
        renderer,
        'toneMappingExposure',
        {
          min: 0.1,
          max: 5.0,
          step: 0.05,
          label: 'Exposure',
        },
        'Brain',
        false,
      );
    }

    const materialSettings = {
      wireframe: false,
      visible: true,
      grooveParticlesVisible: true,
      castShadow: true,
      receiveShadow: true,
    };

    this.debug.add(
      materialSettings,
      'wireframe',
      {
        label: 'Wireframe',
        onChange: (value) => {
          this.material.wireframe = value;
        },
      },
      'Brain',
      false, // Not a theme control
    );

    this.debug.add(
      materialSettings,
      'visible',
      {
        label: 'Brain Visible',
        onChange: (value) => {
          this.brain.visible = value;
        },
      },
      'Brain',
      false, // Not a theme control
    );

    this.debug.add(
      materialSettings,
      'castShadow',
      {
        label: 'Cast Shadows',
        onChange: (value) => {
          this.brain.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = value;
            }
          });
        },
      },
      'Brain',
      false, // Not a theme control
    );

    this.debug.add(
      materialSettings,
      'receiveShadow',
      {
        label: 'Receive Shadows',
        onChange: (value) => {
          this.brain.traverse((child) => {
            if (child.isMesh) {
              child.receiveShadow = value;
            }
          });
        },
      },
      'Brain',
      false, // Not a theme control
    );
  }

  update() {
    // Update brain material time for electric effect
    if (this.material) {
      this.material.uniforms.uTime.value += this.time.delta * 0.001;
    }

    if (this.grooveParticlesMaterial) {
      this.grooveParticlesMaterial.uniforms.uTime.value +=
        this.time.delta * 0.001 * this.grooveAnimationSpeed;
    }

    if (this.grooveParticles && this.brainMesh) {
      this.updateGrooveParticlesPositions();
    }

    if (this.neuralThreads) {
      this.neuralThreads.update();
    }
  }

  dispose() {
    if (this.grooveParticlesGeometry) {
      this.grooveParticlesGeometry.dispose();
    }
    if (this.grooveParticlesMaterial) {
      this.grooveParticlesMaterial.dispose();
    }
    if (this.neuralThreads) {
      this.neuralThreads.dispose();
    }
  }
}
