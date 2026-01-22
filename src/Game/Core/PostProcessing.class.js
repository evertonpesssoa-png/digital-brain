import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { VignettePass } from '../Passes/Vignette.pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import Game from '../Game.class';

export default class PostProcessing {
  constructor(rendererInstance) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.camera = this.game.camera;
    this.rendererInstance = rendererInstance;
    this.sizes = this.game.sizes;
    this.debug = this.game.debug;
    this.isDebugEnabled = this.game.isDebugEnabled;
    this.time = this.game.time;

    this.params = {
      enabled: true,
      focus: 1.8,
      aperture: 0.0283,
      maxblur: 0.02,
      vignetteOffset: 0.5,
      vignetteDarkness: 2.7,
      vignetteColor: '#5900c2',
    };

    this.baseFocus = this.params.focus;
    this.adjustedFocus = this.params.focus;
    this.baseVignetteOffset = this.params.vignetteOffset;
    this.baseVignetteDarkness = this.params.vignetteDarkness;

    // Animation state
    this.animationTimeline = null;
    this.isAnimating = false;
    this.hasPlayedIntro = false;

    this.setupComposer();
    this.setupPasses();
    this.updateBokehFocusForAspectRatio();

    if (this.debug) {
      this.initDebugControls();
    }
  }

  setupComposer() {
    const renderTarget = new THREE.WebGLRenderTarget(
      this.sizes.width,
      this.sizes.height,
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        colorSpace: THREE.SRGBColorSpace,
        depthBuffer: true,
        stencilBuffer: false,
        samples: 0,
      },
    );

    this.composer = new EffectComposer(this.rendererInstance, renderTarget);
    this.composer.setSize(this.sizes.width, this.sizes.height);
    this.composer.setPixelRatio(this.sizes.pixelRatio);
  }

  setupPasses() {
    this.renderPass = new RenderPass(this.scene, this.camera.cameraInstance);
    this.renderPass.clear = true;
    this.renderPass.clearDepth = true;
    this.composer.addPass(this.renderPass);

    this.bokehPass = new BokehPass(this.scene, this.camera.cameraInstance, {
      focus: this.params.focus,
      aperture: this.params.aperture,
      maxblur: this.params.maxblur,
      width: this.sizes.width,
      height: this.sizes.height,
    });

    this.bokehPass.renderToScreen = true;

    this.bokehPass.materialDepth = new THREE.MeshDepthMaterial();
    this.bokehPass.materialDepth.depthPacking = THREE.RGBADepthPacking;
    this.bokehPass.materialDepth.blending = THREE.NoBlending;

    const originalRender = this.bokehPass.render.bind(this.bokehPass);
    this.bokehPass.render = (renderer, writeBuffer, readBuffer) => {
      const originalOverrideMaterial = this.scene.overrideMaterial;

      const particleSystems = [];
      this.scene.traverse((object) => {
        if (object.isPoints) {
          particleSystems.push({ object, visible: object.visible });
          object.visible = false;
        }
      });

      originalRender(renderer, writeBuffer, readBuffer);

      particleSystems.forEach(({ object, visible }) => {
        object.visible = visible;
      });

      this.scene.overrideMaterial = originalOverrideMaterial;
    };

    this.composer.addPass(this.bokehPass);

    this.vignettePass = new ShaderPass(VignettePass);
    this.vignettePass.uniforms.offset.value = this.params.vignetteOffset;
    this.vignettePass.uniforms.darkness.value = this.params.vignetteDarkness;
    this.vignettePass.uniforms.color.value = new THREE.Color(
      this.params.vignetteColor,
    );
    this.vignettePass.renderToScreen = true;
    this.composer.addPass(this.vignettePass);

    this.bokehPass.renderToScreen = false;

    this.passes = {
      render: this.renderPass,
      bokeh: this.bokehPass,
      vignette: this.vignettePass,
    };
  }

  /**
   * Add a new pass to the composer
   * @param {string} name - Name identifier for the pass
   * @param {Pass} pass - Three.js pass instance
   * @param {boolean} renderToScreen - Whether this pass renders to screen
   */
  addPass(name, pass, renderToScreen = false) {
    pass.renderToScreen = renderToScreen;
    this.composer.addPass(pass);
    this.passes[name] = pass;

    return pass;
  }

  /**
   * Remove a pass from the composer
   * @param {string} name - Name identifier for the pass
   */
  removePass(name) {
    const pass = this.passes[name];
    if (pass) {
      this.composer.removePass(pass);
      delete this.passes[name];
    }
  }

  initDebugControls() {
    const folder = 'Post Processing';

    this.debug.add(
      this.params,
      'enabled',
      {
        label: 'Enable Post-Processing',
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.bokehPass.uniforms.focus,
      'value',
      {
        label: 'Focus Distance',
        min: 0.1,
        max: 20,
        step: 0.1,
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.bokehPass.uniforms.aperture,
      'value',
      {
        label: 'Aperture',
        min: 0.0001,
        max: 0.1,
        step: 0.0001,
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.bokehPass.uniforms.maxblur,
      'value',
      {
        label: 'Max Blur',
        min: 0.0,
        max: 0.05,
        step: 0.001,
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.vignettePass.uniforms.offset,
      'value',
      {
        label: 'Vignette Offset',
        min: 0.0,
        max: 2.0,
        step: 0.01,
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.vignettePass.uniforms.darkness,
      'value',
      {
        label: 'Vignette Darkness',
        min: 0.0,
        max: 3.0,
        step: 0.1,
      },
      folder,
      false, // Not a theme control
    );

    this.debug.add(
      this.vignettePass.uniforms.color,
      'value',
      {
        label: 'Vignette Color',
        color: true,
      },
      folder,
      true, // Theme control - COLOR
    );
  }

  updateUniforms() {}

  updateBokehFocusForAspectRatio() {
    const ratioOverflow = this.camera.ratioOverflow;
    const additionalFocus = this.baseFocus * ratioOverflow * 0.65;
    this.adjustedFocus = this.baseFocus + additionalFocus;

    if (this.bokehPass) {
      this.bokehPass.uniforms.focus.value = this.adjustedFocus;
    }
  }

  resize() {
    this.composer.setSize(this.sizes.width, this.sizes.height);
    this.composer.setPixelRatio(this.sizes.pixelRatio);

    if (this.bokehPass) {
      this.bokehPass.uniforms.aspect.value =
        this.sizes.width / this.sizes.height;
      this.updateBokehFocusForAspectRatio();
    }
  }

  render() {
    if (this.params.enabled) {
      this.composer.render();
    } else {
      this.rendererInstance.render(this.scene, this.camera.cameraInstance);
    }
  }

  /**
   * Start the focus animation loop with intro animation
   * Randomly shifts focus and vignette parameters every 2-5 seconds
   */
  startFocusAnimation() {
    this.isAnimating = true;

    if (!this.hasPlayedIntro) {
      this.playIntroAnimation();
    } else {
      this.animateFocusShift();
    }
  }

  /**
   * Play the initial vignette intro animation
   * Starts with almost full screen vignette (very low offset) and opens up
   */
  playIntroAnimation() {
    this.hasPlayedIntro = true;

    // Set initial almost full screen vignette - very low offset = almost black screen
    this.vignettePass.uniforms.offset.value = 0.01;
    this.vignettePass.uniforms.darkness.value = 2.1;

    // Animate offset to base value (opening effect - very dark to normal)
    gsap.to(this.vignettePass.uniforms.offset, {
      value: this.baseVignetteOffset,
      duration: 3.0,
      ease: 'power2.out',
    });

    // Animate darkness to base value
    gsap.to(this.vignettePass.uniforms.darkness, {
      value: this.baseVignetteDarkness,
      duration: 3.0,
      ease: 'power2.out',
      onComplete: () => {
        // Start the continuous animation loop
        this.animateFocusShift();
      },
    });
  }

  /**
   * Stop the focus animation
   */
  stopFocusAnimation() {
    this.isAnimating = false;
    if (this.animationTimeline) {
      this.animationTimeline.kill();
      this.animationTimeline = null;
    }
    // Kill any pending delayed calls
    gsap.killTweensOf(this.animateFocusShift);
  }

  /**
   * Animate a burst of fast chaotic focus shifts, then return to base
   */
  animateFocusShift() {
    if (!this.isAnimating) return;

    // Kill existing timeline if any
    if (this.animationTimeline) {
      this.animationTimeline.kill();
    }

    // Create timeline for chaotic burst + return + wait
    this.animationTimeline = gsap.timeline({
      onComplete: () => {
        // Random wait time before next burst (6-8 seconds)
        const waitTime = gsap.utils.random(6, 8);
        gsap.delayedCall(waitTime, () => {
          this.animateFocusShift();
        });
      },
    });

    // Number of shifts in the burst (1.5-4 rapid shifts) - reduced for less chaos
    const burstCount = Math.floor(gsap.utils.random(1.5, 4));
    let currentTime = 0;

    // Create rapid shifts
    for (let i = 0; i < burstCount; i++) {
      const shiftDuration = gsap.utils.random(0.4, 0.9); // Slightly slower for smoother feel

      // More subtle random target values
      const targetFocus = this.adjustedFocus + gsap.utils.random(-0.8, 1.2);
      const targetVignetteOffset =
        this.baseVignetteOffset + gsap.utils.random(-0.15, 0.2);
      const targetVignetteDarkness =
        this.baseVignetteDarkness + gsap.utils.random(-0.6, 0.8);
      const targetAperture =
        this.params.aperture + gsap.utils.random(-0.01, 0.015);
      const targetMaxBlur =
        this.params.maxblur + gsap.utils.random(-0.005, 0.01);

      // Smoother easing options
      const eases = ['power1.inOut', 'power2.inOut', 'sine.inOut'];
      const randomEase = eases[Math.floor(Math.random() * eases.length)];

      // Add chaotic shift to timeline
      this.animationTimeline.to(
        this.bokehPass.uniforms.focus,
        {
          value: targetFocus,
          duration: shiftDuration,
          ease: randomEase,
        },
        currentTime,
      );

      this.animationTimeline.to(
        this.bokehPass.uniforms.aperture,
        {
          value: targetAperture,
          duration: shiftDuration,
          ease: randomEase,
        },
        currentTime,
      );

      this.animationTimeline.to(
        this.bokehPass.uniforms.maxblur,
        {
          value: targetMaxBlur,
          duration: shiftDuration,
          ease: randomEase,
        },
        currentTime,
      );

      this.animationTimeline.to(
        this.vignettePass.uniforms.offset,
        {
          value: targetVignetteOffset,
          duration: shiftDuration,
          ease: randomEase,
        },
        currentTime,
      );

      this.animationTimeline.to(
        this.vignettePass.uniforms.darkness,
        {
          value: targetVignetteDarkness,
          duration: shiftDuration,
          ease: randomEase,
        },
        currentTime,
      );

      currentTime += shiftDuration;
    }

    // After burst, smoothly return to original base values
    const returnDuration = gsap.utils.random(1.5, 2.5);

    this.animationTimeline.to(
      this.bokehPass.uniforms.focus,
      {
        value: this.adjustedFocus,
        duration: returnDuration,
        ease: 'power2.out',
      },
      currentTime,
    );

    this.animationTimeline.to(
      this.bokehPass.uniforms.aperture,
      {
        value: this.params.aperture,
        duration: returnDuration,
        ease: 'power2.out',
      },
      currentTime,
    );

    this.animationTimeline.to(
      this.bokehPass.uniforms.maxblur,
      {
        value: this.params.maxblur,
        duration: returnDuration,
        ease: 'power2.out',
      },
      currentTime,
    );

    this.animationTimeline.to(
      this.vignettePass.uniforms.offset,
      {
        value: this.baseVignetteOffset,
        duration: returnDuration,
        ease: 'power2.out',
      },
      currentTime,
    );

    this.animationTimeline.to(
      this.vignettePass.uniforms.darkness,
      {
        value: this.baseVignetteDarkness,
        duration: returnDuration,
        ease: 'power2.out',
      },
      currentTime,
    );
  }

  dispose() {
    this.stopFocusAnimation();
    this.composer.dispose();
  }
}
