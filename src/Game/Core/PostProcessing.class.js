import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { VignettePass } from '../Passes/Vignette.pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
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
      vignetteColor: '#101a23',
    };

    this.baseFocus = this.params.focus;

    this.setupComposer();
    this.setupPasses();
    this.updateBokehFocusForAspectRatio();

    if (this.isDebugEnabled) {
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
    );

    this.debug.add(
      this.vignettePass.uniforms.color,
      'value',
      {
        label: 'Vignette Color',
        color: true,
      },
      folder,
    );
  }

  updateUniforms() {}

  updateBokehFocusForAspectRatio() {
    const ratioOverflow = this.camera.ratioOverflow;
    const additionalFocus = this.baseFocus * ratioOverflow * 0.65;
    const adjustedFocus = this.baseFocus + additionalFocus;

    console.log('adjustedFocus', adjustedFocus);
    
    if (this.bokehPass) {
      this.bokehPass.uniforms.focus.value = adjustedFocus;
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

  dispose() {
    this.composer.dispose();
  }
}
