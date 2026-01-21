import * as THREE from 'three';
import Game from '../../../Game.class';
import vertexShader from '../../../../Shaders/threads/thread.vert.glsl';
import fragmentShader from '../../../../Shaders/threads/thread.frag.glsl';

export default class ThreadParticles {
  constructor(threads) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.time = this.game.time;
    this.threads = threads;

    this.particlesPerThread = 4;
    this.particleSpeed = 0.3;
    this.particleSize = 30.0;
    this.enabled = true;

    this.createParticles();
  }

  createParticles() {
    if (this.particlesMesh) {
      this.scene.remove(this.particlesMesh);
      this.particlesGeometry?.dispose();
      this.particlesMaterial?.dispose();
    }

    const totalParticles = this.threads.length * this.particlesPerThread;

    const positions = new Float32Array(totalParticles * 3);
    const progress = new Float32Array(totalParticles);
    const speeds = new Float32Array(totalParticles);
    const randoms = new Float32Array(totalParticles);
    const sizes = new Float32Array(totalParticles);

    let particleIndex = 0;
    this.threads.forEach((thread, threadIndex) => {
      for (let i = 0; i < this.particlesPerThread; i++) {
        const baseProgress = i / this.particlesPerThread;
        const randomOffset = Math.random() * 0.1;

        progress[particleIndex] = (baseProgress + randomOffset) % 1.0;
        speeds[particleIndex] = 0.8 + Math.random() * 0.4;
        randoms[particleIndex] = Math.random();
        sizes[particleIndex] = 0.7 + Math.random() * 0.6;

        particleIndex++;
      }
    });

    this.particlesGeometry = new THREE.BufferGeometry();
    this.particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particlesGeometry.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));
    this.particlesGeometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    this.particlesGeometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    this.particlesGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.particlesMaterial = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: this.particleSize },
        uColor1: { value: new THREE.Color(0xd57759) },
        uColor2: { value: new THREE.Color(0xc57637) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTexture: { value: this.game.resources.items.particlesTexture },
      },
    });

    this.particlesMesh = new THREE.Points(this.particlesGeometry, this.particlesMaterial);
    this.particlesMesh.frustumCulled = false;
    this.scene.add(this.particlesMesh);

    this.updateParticlePositions();
  }

  updateParticlePositions() {
    if (!this.particlesGeometry) return;

    const positionAttr = this.particlesGeometry.getAttribute('position');
    const progressAttr = this.particlesGeometry.getAttribute('aProgress');
    const speedAttr = this.particlesGeometry.getAttribute('aSpeed');

    let particleIndex = 0;

    this.threads.forEach((thread) => {
      const curve = thread.curve;

      for (let i = 0; i < this.particlesPerThread; i++) {
        let currentProgress = progressAttr.array[particleIndex];
        const speed = speedAttr.array[particleIndex];

        currentProgress += this.time.delta * this.particleSpeed * speed * 0.1;

        if (currentProgress > 1.0) {
          currentProgress = currentProgress % 1.0;
        }

        progressAttr.array[particleIndex] = currentProgress;

        const point = curve.getPointAt(currentProgress);

        positionAttr.array[particleIndex * 3] = point.x;
        positionAttr.array[particleIndex * 3 + 1] = point.y;
        positionAttr.array[particleIndex * 3 + 2] = point.z;

        particleIndex++;
      }
    });

    positionAttr.needsUpdate = true;
    progressAttr.needsUpdate = true;
  }

  update() {
    if (!this.enabled || !this.particlesMaterial) return;
    this.particlesMaterial.uniforms.uTime.value = this.time.elapsedTime;
    this.updateParticlePositions();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.particlesMesh) {
      this.particlesMesh.visible = enabled;
    }
  }

  dispose() {
    if (this.particlesMesh) {
      this.scene.remove(this.particlesMesh);
    }
    this.particlesGeometry?.dispose();
    this.particlesMaterial?.dispose();
  }
}
