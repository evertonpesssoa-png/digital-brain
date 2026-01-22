import * as THREE from 'three';
import Game from '../../../Game.class';
import MersenneTwister from 'mersennetwister';
import ThreadParticles from './ThreadParticles.class';
import Mouse from '../../../Input/Mouse.class';

export default class NeuralThreads {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.debug = this.game.debug;
    this.time = this.game.time;

    this.rng = new MersenneTwister(100);
    this.mouse = new Mouse();

    this.threads = [];
    this.clusters = [];
    this.clusterCount = 20;
    this.threadsPerCluster = 6;
    this.threadSegments = 256;
    this.threadRadiusMin = 0.0003;
    this.threadRadiusMax = 0.003;
    this.minLength = 0.7;
    this.maxLength = 3.0;
    this.startRadiusMin = 0.35;
    this.startRadiusMax = 0.5;
    this.opacity = 0.3;
    this.waveAmplitude = 0.09;
    this.waveFrequency = 3.8;
    this.clusterSpread = 0.1;

    // Mouse repulsion settings
    this.mouseRepulsionEnabled = true;
    this.mouseRepulsionRadius = 0.35;
    this.mouseRepulsionStrength = 0.08;
    this.repulsionSmoothness = 0.15;

    this.createThreads();
    this.threadParticles = new ThreadParticles(this.threads);
    this.setupDebug();
  }

  createThreads() {
    this.threads.forEach((thread) => {
      this.scene.remove(thread.mesh);
      thread.geometry.dispose();
      thread.material.dispose();
    });
    this.threads = [];
    this.clusters = [];

    if (this.threadParticles) {
      this.threadParticles.dispose();
      this.threadParticles = null;
    }

    this.rng = new MersenneTwister(42);

    for (let c = 0; c < this.clusterCount; c++) {
      const clusterTheta = this.rng.random() * Math.PI * 2;
      const clusterPhi = this.rng.random() * Math.PI;
      const clusterRadius =
        this.startRadiusMin +
        this.rng.random() * (this.startRadiusMax - this.startRadiusMin);

      const clusterX =
        clusterRadius * Math.sin(clusterPhi) * Math.cos(clusterTheta);
      const clusterY =
        clusterRadius * Math.sin(clusterPhi) * Math.sin(clusterTheta);
      const clusterZ = clusterRadius * Math.cos(clusterPhi);

      const dirLength = Math.sqrt(
        clusterX * clusterX + clusterY * clusterY + clusterZ * clusterZ,
      );
      const outwardDirX = clusterX / dirLength;
      const outwardDirY = clusterY / dirLength;
      const outwardDirZ = clusterZ / dirLength;

      const clusterWavePhase = this.rng.random() * Math.PI * 2;
      const clusterWaveFreq =
        this.waveFrequency * (0.8 + this.rng.random() * 0.4);
      const clusterWaveAmp =
        this.waveAmplitude * (0.7 + this.rng.random() * 0.6);
      const clusterWavePhase2 = this.rng.random() * Math.PI * 2;

      // Store cluster data
      const cluster = {
        center: new THREE.Vector3(clusterX, clusterY, clusterZ),
        originalCenter: new THREE.Vector3(clusterX, clusterY, clusterZ),
        currentOffset: new THREE.Vector3(0, 0, 0),
        threads: [],
      };

      for (let t = 0; t < this.threadsPerCluster; t++) {
        const thread = this.createSingleThread(
          clusterX,
          clusterY,
          clusterZ,
          outwardDirX,
          outwardDirY,
          outwardDirZ,
          clusterWavePhase,
          clusterWaveFreq,
          clusterWaveAmp,
          clusterWavePhase2,
        );
        thread.clusterIndex = c;
        this.threads.push(thread);
        cluster.threads.push(thread);
        this.scene.add(thread.mesh);
      }

      this.clusters.push(cluster);
    }

    if (this.threadParticles) {
      this.threadParticles.dispose();
    }
    this.threadParticles = new ThreadParticles(this.threads);
  }

  createSingleThread(
    clusterX,
    clusterY,
    clusterZ,
    outwardDirX,
    outwardDirY,
    outwardDirZ,
    clusterWavePhase,
    clusterWaveFreq,
    clusterWaveAmp,
    clusterWavePhase2,
  ) {
    const offsetX = (this.rng.random() - 0.5) * this.clusterSpread;
    const offsetY = (this.rng.random() - 0.5) * this.clusterSpread;
    const offsetZ = (this.rng.random() - 0.5) * this.clusterSpread;

    const startX = clusterX + offsetX;
    const startY = clusterY + offsetY;
    const startZ = clusterZ + offsetZ;

    const threadLength =
      this.minLength + this.rng.random() * (this.maxLength - this.minLength);

    const dirVariation = 0.15;
    const finalDirX = outwardDirX + (this.rng.random() - 0.5) * dirVariation;
    const finalDirY = outwardDirY + (this.rng.random() - 0.5) * dirVariation;
    const finalDirZ = outwardDirZ + (this.rng.random() - 0.5) * dirVariation;

    const finalDirLength = Math.sqrt(
      finalDirX * finalDirX + finalDirY * finalDirY + finalDirZ * finalDirZ,
    );
    const normDirX = finalDirX / finalDirLength;
    const normDirY = finalDirY / finalDirLength;
    const normDirZ = finalDirZ / finalDirLength;

    let perpX, perpY, perpZ;
    if (Math.abs(normDirX) < 0.9) {
      perpX = 0;
      perpY = normDirZ;
      perpZ = -normDirY;
    } else {
      perpX = -normDirZ;
      perpY = 0;
      perpZ = normDirX;
    }
    const perpLength = Math.sqrt(perpX * perpX + perpY * perpY + perpZ * perpZ);
    perpX /= perpLength;
    perpY /= perpLength;
    perpZ /= perpLength;

    const perp2X = normDirY * perpZ - normDirZ * perpY;
    const perp2Y = normDirZ * perpX - normDirX * perpZ;
    const perp2Z = normDirX * perpY - normDirY * perpX;

    const points = [];
    const segments = this.threadSegments;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const distance = t * threadLength;

      const wave1 =
        Math.sin(t * Math.PI * clusterWaveFreq + clusterWavePhase) *
        clusterWaveAmp;
      const wave2 =
        Math.cos(t * Math.PI * clusterWaveFreq * 0.7 + clusterWavePhase2) *
        clusterWaveAmp *
        0.6;

      const x = startX + normDirX * distance + perpX * wave1 + perp2X * wave2;
      const y = startY + normDirY * distance + perpY * wave1 + perp2Y * wave2;
      const z = startZ + normDirZ * distance + perpZ * wave1 + perp2Z * wave2;

      points.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    curve.tension = 0.5;

    const threadRadius =
      this.threadRadiusMin +
      this.rng.random() * (this.threadRadiusMax - this.threadRadiusMin);

    const tubeSegments = Math.max(64, Math.floor(segments * 0.75));
    const geometry = new THREE.TubeGeometry(
      curve,
      tubeSegments,
      threadRadius,
      8,
      false,
    );

    const threadOpacity = this.opacity * (0.6 + this.rng.random() * 0.4);

    const material = new THREE.MeshBasicMaterial({
      color: 0xb089ff,
      transparent: true,
      opacity: threadOpacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });

    const mesh = new THREE.Mesh(geometry, material);

    // Store original positions for deformation
    const originalPositions = new Float32Array(geometry.attributes.position.array);

    return {
      mesh,
      geometry,
      material,
      curve,
      points,
      originalPositions,
      tubeSegments,
      offset: this.rng.random(),
      clusterIndex: -1,
    };
  }

  updateMouseRepulsion() {
    if (!this.mouseRepulsionEnabled || !this.mouse.isActive) {
      // Smoothly return to original positions
      this.threads.forEach((thread) => {
        this.deformThread(thread, null, 0);
      });
      return;
    }

    // Get the ray from camera through mouse
    const ray = this.mouse.raycaster.ray;

    // Update each thread individually
    this.threads.forEach((thread) => {
      this.deformThreadWithRay(thread, ray, 1.0);
    });
  }

  deformThreadWithRay(thread, ray, intensity) {
    const positions = thread.geometry.attributes.position;
    const originalPositions = thread.originalPositions;
    const tubeSegments = thread.tubeSegments;
    const radialSegments = 8;
    const verticesPerRing = radialSegments + 1;

    // Early exit: check if thread center is near the ray
    const threadCenter = thread.curve.getPointAt(0.5);
    const closestToCenter = new THREE.Vector3();
    ray.closestPointToPoint(threadCenter, closestToCenter);
    const centerDistance = threadCenter.distanceTo(closestToCenter);
    
    // If thread center is far from ray, skip this thread
    if (centerDistance > this.mouseRepulsionRadius * 2) {
      return;
    }

    let hasChanged = false;

    // Process each ring of vertices along the tube
    for (let i = 0; i <= tubeSegments; i++) {
      // Get the center point of this ring from the original curve
      const t = i / tubeSegments;
      const curvePoint = thread.curve.getPointAt(t);

      let offset = new THREE.Vector3(0, 0, 0);

      if (ray && intensity > 0) {
        // Find closest point on ray to this vertex
        const closestPoint = new THREE.Vector3();
        ray.closestPointToPoint(curvePoint, closestPoint);
        
        // Calculate distance from vertex to ray
        const distance = curvePoint.distanceTo(closestPoint);

        if (distance < this.mouseRepulsionRadius) {
          // Calculate repulsion direction (perpendicular to ray)
          const repulsionDir = new THREE.Vector3()
            .subVectors(curvePoint, closestPoint)
            .normalize();

          // Smooth falloff based on distance from ray
          const falloff = Math.pow(1 - (distance / this.mouseRepulsionRadius), 2);
          
          // Distance along thread affects strength (middle deforms more)
          const threadFalloff = Math.sin(t * Math.PI);
          
          const strength = this.mouseRepulsionStrength * falloff * threadFalloff * intensity;
          offset = repulsionDir.multiplyScalar(strength);
        }
      }

      // Apply offset to all vertices in this ring
      for (let j = 0; j < verticesPerRing; j++) {
        const vertexIndex = i * verticesPerRing + j;
        const baseIndex = vertexIndex * 3;

        // Lerp between current position and target position
        const targetX = originalPositions[baseIndex] + offset.x;
        const targetY = originalPositions[baseIndex + 1] + offset.y;
        const targetZ = originalPositions[baseIndex + 2] + offset.z;

        const deltaX = (targetX - positions.array[baseIndex]) * this.repulsionSmoothness;
        const deltaY = (targetY - positions.array[baseIndex + 1]) * this.repulsionSmoothness;
        const deltaZ = (targetZ - positions.array[baseIndex + 2]) * this.repulsionSmoothness;

        if (Math.abs(deltaX) > 0.0001 || Math.abs(deltaY) > 0.0001 || Math.abs(deltaZ) > 0.0001) {
          hasChanged = true;
          positions.array[baseIndex] += deltaX;
          positions.array[baseIndex + 1] += deltaY;
          positions.array[baseIndex + 2] += deltaZ;
        }
      }
    }

    if (hasChanged) {
      positions.needsUpdate = true;
    }
  }

  deformThread(thread, mousePos, intensity) {
    const positions = thread.geometry.attributes.position;
    const originalPositions = thread.originalPositions;
    const tubeSegments = thread.tubeSegments;
    const radialSegments = 8;
    const verticesPerRing = radialSegments + 1;

    let hasChanged = false;

    // Process each ring of vertices along the tube
    for (let i = 0; i <= tubeSegments; i++) {
      // Get the center point of this ring from the original curve
      const t = i / tubeSegments;
      const curvePoint = thread.curve.getPointAt(t);

      let offset = new THREE.Vector3(0, 0, 0);

      if (mousePos && intensity > 0) {
        // Calculate distance from this point to mouse
        const distance = curvePoint.distanceTo(mousePos);

        if (distance < this.mouseRepulsionRadius) {
          // Calculate repulsion
          const repulsionDir = new THREE.Vector3()
            .subVectors(curvePoint, mousePos)
            .normalize();

          // Smooth falloff
          const falloff = Math.pow(1 - (distance / this.mouseRepulsionRadius), 2);
          
          // Distance along thread affects strength (middle deforms more)
          const threadFalloff = Math.sin(t * Math.PI);
          
          const strength = this.mouseRepulsionStrength * falloff * threadFalloff * intensity;
          offset = repulsionDir.multiplyScalar(strength);
        }
      }

      // Apply offset to all vertices in this ring
      for (let j = 0; j < verticesPerRing; j++) {
        const vertexIndex = i * verticesPerRing + j;
        const baseIndex = vertexIndex * 3;

        // Lerp between current position and target position
        const targetX = originalPositions[baseIndex] + offset.x;
        const targetY = originalPositions[baseIndex + 1] + offset.y;
        const targetZ = originalPositions[baseIndex + 2] + offset.z;

        const deltaX = (targetX - positions.array[baseIndex]) * this.repulsionSmoothness;
        const deltaY = (targetY - positions.array[baseIndex + 1]) * this.repulsionSmoothness;
        const deltaZ = (targetZ - positions.array[baseIndex + 2]) * this.repulsionSmoothness;

        if (Math.abs(deltaX) > 0.0001 || Math.abs(deltaY) > 0.0001 || Math.abs(deltaZ) > 0.0001) {
          hasChanged = true;
          positions.array[baseIndex] += deltaX;
          positions.array[baseIndex + 1] += deltaY;
          positions.array[baseIndex + 2] += deltaZ;
        }
      }
    }

    if (hasChanged) {
      positions.needsUpdate = true;
    }
  }

  setupDebug() {
    if (!this.debug) return;

    // Mouse Repulsion Controls
    this.debug.add(
      this,
      'mouseRepulsionEnabled',
      {
        label: 'Mouse Repulsion',
      },
      'Mouse Interaction',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'mouseRepulsionRadius',
      {
        min: 0.1,
        max: 2.0,
        step: 0.05,
        label: 'Repulsion Radius',
      },
      'Mouse Interaction',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'mouseRepulsionStrength',
      {
        min: 0.0,
        max: 0.5,
        step: 0.01,
        label: 'Repulsion Strength',
      },
      'Mouse Interaction',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'repulsionSmoothness',
      {
        min: 0.01,
        max: 0.3,
        step: 0.01,
        label: 'Smoothness',
      },
      'Mouse Interaction',
      false, // Not a theme control
    );

    if (this.threadParticles) {
      this.debug.add(
        this.threadParticles,
        'particlesPerThread',
        {
          min: 0,
          max: 30,
          step: 1,
          label: 'Particles Per Thread',
          onChange: () => {
            this.threadParticles.createParticles();
          },
        },
        'Thread Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this.threadParticles,
        'particleSpeed',
        {
          min: 0.0,
          max: 2.0,
          step: 0.05,
          label: 'Particle Speed',
        },
        'Thread Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this.threadParticles.particlesMaterial.uniforms.uSize,
        'value',
        {
          min: 1.0,
          max: 150.0,
          step: 1.0,
          label: 'Particle Size',
        },
        'Thread Particles',
        false, // Not a theme control
      );

      this.debug.add(
        this.threadParticles.particlesMaterial.uniforms.uColor1,
        'value',
        {
          color: true,
          label: 'Start Color',
        },
        'Thread Particles',
        true, // Theme control - COLOR
      );

      this.debug.add(
        this.threadParticles.particlesMaterial.uniforms.uColor2,
        'value',
        {
          color: true,
          label: 'End Color',
        },
        'Thread Particles',
        true, // Theme control - COLOR
      );

      const particleVisibility = { visible: true };
      this.debug.add(
        particleVisibility,
        'visible',
        {
          label: 'Particles Visible',
          onChange: (value) => {
            this.threadParticles.setEnabled(value);
          },
        },
        'Thread Particles',
        false, // Not a theme control
      );
    }

    this.debug.add(
      this,
      'clusterCount',
      {
        min: 0,
        max: 40,
        step: 1,
        label: 'Cluster Count',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'threadsPerCluster',
      {
        min: 1,
        max: 15,
        step: 1,
        label: 'Threads Per Cluster',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'clusterSpread',
      {
        min: 0.0,
        max: 0.5,
        step: 0.01,
        label: 'Cluster Spread',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'threadRadiusMin',
      {
        min: 0.0001,
        max: 0.005,
        step: 0.0001,
        label: 'Min Thickness',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'threadRadiusMax',
      {
        min: 0.0001,
        max: 0.01,
        step: 0.0001,
        label: 'Max Thickness',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'minLength',
      {
        min: 0.1,
        max: 2.0,
        step: 0.1,
        label: 'Min Length',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'maxLength',
      {
        min: 0.1,
        max: 3.0,
        step: 0.1,
        label: 'Max Length',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'startRadiusMin',
      {
        min: 0.3,
        max: 1.5,
        step: 0.05,
        label: 'Start Radius Min',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'startRadiusMax',
      {
        min: 0.3,
        max: 1.5,
        step: 0.05,
        label: 'Start Radius Max',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'waveAmplitude',
      {
        min: 0.0,
        max: 0.3,
        step: 0.01,
        label: 'Wave Amplitude',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'waveFrequency',
      {
        min: 0.5,
        max: 8.0,
        step: 0.1,
        label: 'Wave Frequency',
        onChange: () => {
          this.createThreads();
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    this.debug.add(
      this,
      'opacity',
      {
        min: 0.0,
        max: 1.0,
        step: 0.05,
        label: 'Opacity',
        onChange: (value) => {
          const tempRng = new MersenneTwister(42);
          this.threads.forEach((thread) => {
            thread.material.opacity = value * (0.6 + tempRng.random() * 0.4);
          });
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );

    const threadColor = { value: 0xb089ff };
    this.debug.add(
      threadColor,
      'value',
      {
        color: true,
        label: 'Thread Color',
        onChange: (value) => {
          this.threads.forEach((thread) => {
            thread.material.color.set(value);
          });
        },
      },
      'Neural Threads',
      true, // Theme control - COLOR
    );

    const visibility = { visible: true };
    this.debug.add(
      visibility,
      'visible',
      {
        label: 'Threads Visible',
        onChange: (value) => {
          this.threads.forEach((thread) => {
            thread.mesh.visible = value;
          });
        },
      },
      'Neural Threads',
      false, // Not a theme control
    );
  }

  update() {
    this.updateMouseRepulsion();
    
    if (this.threadParticles) {
      this.threadParticles.update();
    }
  }

  dispose() {
    this.threads.forEach((thread) => {
      this.scene.remove(thread.mesh);
      thread.geometry.dispose();
      thread.material.dispose();
    });
    this.threads = [];
    this.clusters = [];

    if (this.threadParticles) {
      this.threadParticles.dispose();
    }

    if (this.mouse) {
      this.mouse.dispose();
    }
  }
}
