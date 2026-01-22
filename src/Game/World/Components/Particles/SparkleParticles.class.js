import * as THREE from 'three';
import Game from '../../../Game.class';
import sparkleVertexShader from '../../../../Shaders/particles/sparkle.vert.glsl';
import sparkleFragmentShader from '../../../../Shaders/particles/sparkle.frag.glsl';

export class SparkleParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.game = Game.getInstance();
    this.debug = this.game.debug;
    
    this.params = {
      count: 2000,
      size: 0.5,
      brightness: 6.0,
      minRadius: 0.8,
      maxRadius: 1.8,
      animationSpeed: 0.5,
      visible: true,
      skyBlueColor: '#ffffff',
      orangeColor: '#895d0d',
    };
    
    this.init();
    this.setupDebug();
  }

  init() {
    this.createGeometry();
    this.createMaterial();
    this.sparkles = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.sparkles);
  }

  createGeometry() {
    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.params.count * 3);
    const randoms = new Float32Array(this.params.count);
    const colors = new Float32Array(this.params.count * 3);

    const skyBlue = new THREE.Color(this.params.skyBlueColor);
    const brightOrange = new THREE.Color(this.params.orangeColor);

    for (let i = 0; i < this.params.count; i++) {
      const radius = this.params.minRadius + Math.random() * (this.params.maxRadius - this.params.minRadius);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) - 0.2;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      randoms[i] = Math.random();

      const color = Math.random() > 0.5 ? skyBlue : brightOrange;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3),
    );
    this.geometry.setAttribute(
      'aRandom',
      new THREE.BufferAttribute(randoms, 1),
    );
    this.geometry.setAttribute(
      'aColor',
      new THREE.BufferAttribute(colors, 3),
    );
  }

  createMaterial() {
    const particleTexture = this.game.resources.items.particlesTexture || null;
    
    if (!particleTexture) {
      console.warn('Particle texture not loaded yet');
    }
    
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uSize: { value: this.params.size },
        uBrightness: { value: this.params.brightness },
        uTexture: { value: particleTexture },
        uColor: { value: new THREE.Color(0xffffff) },
        vAlpha: { value: 10.0 },
      },
      vertexShader: sparkleVertexShader,
      fragmentShader: sparkleFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
  }

  update(elapsedTime) {
    this.material.uniforms.uTime.value = elapsedTime * this.params.animationSpeed;
  }

  regenerateParticles() {
    this.scene.remove(this.sparkles);
    this.geometry.dispose();
    
    this.createGeometry();
    this.sparkles.geometry = this.geometry;
    this.scene.add(this.sparkles);
  }

  setupDebug() {
    if (!this.debug) return;

    this.debug.add(
      this.params,
      'visible',
      {
        label: 'Visible',
        onChange: (value) => {
          this.sparkles.visible = value;
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'count',
      {
        min: 100,
        max: 5000,
        step: 100,
        label: 'Particle Count',
        onChange: () => {
          this.regenerateParticles();
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'size',
      {
        min: 0.1,
        max: 3.0,
        step: 0.1,
        label: 'Particle Size',
        onChange: (value) => {
          this.material.uniforms.uSize.value = value;
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'brightness',
      {
        min: 0.5,
        max: 10.0,
        step: 0.5,
        label: 'Brightness',
        onChange: (value) => {
          this.material.uniforms.uBrightness.value = value;
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'minRadius',
      {
        min: 0.1,
        max: 3.0,
        step: 0.1,
        label: 'Min Radius',
        onChange: () => {
          this.regenerateParticles();
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'maxRadius',
      {
        min: 0.5,
        max: 5.0,
        step: 0.1,
        label: 'Max Radius',
        onChange: () => {
          this.regenerateParticles();
        },
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'animationSpeed',
      {
        min: 0.0,
        max: 2.0,
        step: 0.1,
        label: 'Animation Speed',
      },
      'Sparkle Particles',
      false, // Not a theme control
    );

    this.debug.add(
      this.params,
      'skyBlueColor',
      {
        color: true,
        label: 'Sky Blue Color',
        onChange: () => {
          this.regenerateParticles();
        },
      },
      'Sparkle Particles',
      true, // Theme control - COLOR
    );

    this.debug.add(
      this.params,
      'orangeColor',
      {
        color: true,
        label: 'Orange Color',
        onChange: () => {
          this.regenerateParticles();
        },
      },
      'Sparkle Particles',
      true, // Theme control - COLOR
    );
  }
}
