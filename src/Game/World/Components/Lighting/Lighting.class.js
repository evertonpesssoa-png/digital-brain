import * as THREE from 'three';
import Game from '../../../Game.class';

export default class Lighting {
  constructor({ helperEnabled = false } = {}) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.debug = this.game.debug;
    this.helperEnabled = helperEnabled;

    this.setThreeDirectionalLights();
    this.setEnvironmentMapInstance();
    this.setupDebug();
  }

  setThreeDirectionalLights() {
    this.ambientLight = new THREE.AmbientLight(0x0a0a15, 0.02);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xebf5ff, 1.0, 0, 2);
    this.keyLight.position.set(0.0, 3.3, -3.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    const d = 4;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 0.1;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.bias = -0.0001;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 2;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xe8f4ff, 0.2, 0, 2);
    this.rimLight.position.set(2, 3, -2);
    this.rimLight.castShadow = true;
    this.rimLight.shadow.mapSize.set(2048, 2048);
    this.rimLight.shadow.camera.left = -d;
    this.rimLight.shadow.camera.right = d;
    this.rimLight.shadow.camera.top = d;
    this.rimLight.shadow.camera.bottom = -d;
    this.rimLight.shadow.camera.near = 0.1;
    this.rimLight.shadow.camera.far = 20;
    this.rimLight.shadow.bias = -0.0001;
    this.rimLight.shadow.normalBias = 0.02;
    this.rimLight.shadow.radius = 2;
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0x2e3746, 0.25, 0, 2);
    this.fillLight.position.set(2, -1, 5);
    this.scene.add(this.fillLight);

    this.accentLight = new THREE.DirectionalLight(0xffa809, 0.6, 0, 2);
    this.accentLight.position.set(-2, -2, -3);
    this.scene.add(this.accentLight);
  }

  setEnvironmentMapInstance() {
    this.environmentMap = {
      intensity: 0.3,
      texture: this.resources.items.environmentMapTexture,
      updateMaterials: () => {
        this.scene.traverse((child) => {
          if (
            child instanceof THREE.Mesh &&
            child.material instanceof THREE.MeshStandardMaterial
          ) {
            child.material.envMap = this.environmentMap.texture;
            child.material.envMapIntensity = this.environmentMap.intensity;

            child.material.roughness = Math.max(child.material.roughness, 0.4);
            child.material.metalness = Math.min(child.material.metalness, 0.2);

            child.castShadow = true;
            child.receiveShadow = true;

            child.material.needsUpdate = true;
          }
        });
      },
    };

    this.environmentMap.texture.colorSpace = THREE.SRGBColorSpace;
    this.environmentMap.updateMaterials();
    this.scene.environment = this.environmentMap.texture;
  }

  setupDebug() {
    if (!this.debug) return;

    this.debug.add(
      this.ambientLight,
      'intensity',
      {
        min: 0.0,
        max: 1.0,
        step: 0.01,
        label: 'Ambient Intensity',
      },
      'Lighting',
    );

    this.debug.add(
      this.ambientLight,
      'color',
      {
        color: true,
        label: 'Ambient Color',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight,
      'intensity',
      {
        min: 0.0,
        max: 5.0,
        step: 0.1,
        label: 'Key Intensity',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight,
      'color',
      {
        color: true,
        label: 'Key Color',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight.position,
      'x',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Key Position X',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight.position,
      'y',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Key Position Y',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight.position,
      'z',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Key Position Z',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight.shadow,
      'bias',
      {
        min: -0.001,
        max: 0.001,
        step: 0.00001,
        label: 'Key Shadow Bias',
      },
      'Lighting',
    );

    this.debug.add(
      this.keyLight.shadow,
      'normalBias',
      {
        min: 0,
        max: 0.05,
        step: 0.001,
        label: 'Key Normal Bias',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight,
      'intensity',
      {
        min: 0.0,
        max: 5.0,
        step: 0.1,
        label: 'Rim Intensity',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight,
      'color',
      {
        color: true,
        label: 'Rim Color',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight.position,
      'x',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Rim Position X',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight.position,
      'y',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Rim Position Y',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight.position,
      'z',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Rim Position Z',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight.shadow,
      'bias',
      {
        min: -0.001,
        max: 0.001,
        step: 0.00001,
        label: 'Rim Shadow Bias',
      },
      'Lighting',
    );

    this.debug.add(
      this.rimLight.shadow,
      'normalBias',
      {
        min: 0,
        max: 0.05,
        step: 0.001,
        label: 'Rim Normal Bias',
      },
      'Lighting',
    );

    this.debug.add(
      this.fillLight,
      'intensity',
      {
        min: 0.0,
        max: 2.0,
        step: 0.05,
        label: 'Fill Intensity',
      },
      'Lighting',
    );

    this.debug.add(
      this.fillLight,
      'color',
      {
        color: true,
        label: 'Fill Color',
      },
      'Lighting',
    );

    this.debug.add(
      this.fillLight.position,
      'x',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Fill Position X',
      },
      'Lighting',
    );

    this.debug.add(
      this.fillLight.position,
      'y',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Fill Position Y',
      },
      'Lighting',
    );

    this.debug.add(
      this.fillLight.position,
      'z',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Fill Position Z',
      },
      'Lighting',
    );

    this.debug.add(
      this.accentLight,
      'intensity',
      {
        min: 0.0,
        max: 2.0,
        step: 0.05,
        label: 'Accent Intensity',
      },
      'Lighting',
    );

    this.debug.add(
      this.accentLight,
      'color',
      {
        color: true,
        label: 'Accent Color',
      },
      'Lighting',
    );

    this.debug.add(
      this.accentLight.position,
      'x',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Accent Position X',
      },
      'Lighting',
    );

    this.debug.add(
      this.accentLight.position,
      'y',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Accent Position Y',
      },
      'Lighting',
    );

    this.debug.add(
      this.accentLight.position,
      'z',
      {
        min: -10,
        max: 10,
        step: 0.1,
        label: 'Accent Position Z',
      },
      'Lighting',
    );

    this.debug.add(
      this.environmentMap,
      'intensity',
      {
        min: 0.0,
        max: 2.0,
        step: 0.05,
        label: 'Environment Intensity',
        onChange: () => {
          this.environmentMap.updateMaterials();
        },
      },
      'Lighting',
    );

    const helperSettings = {
      showKeyHelper: this.helperEnabled,
      showRimHelper: this.helperEnabled,
      showFillHelper: this.helperEnabled,
      showAccentHelper: this.helperEnabled,
    };

    this.keyHelper = this.helperEnabled
      ? new THREE.DirectionalLightHelper(this.keyLight, 0.5)
      : null;
    this.rimHelper = this.helperEnabled
      ? new THREE.DirectionalLightHelper(this.rimLight, 0.5)
      : null;
    this.fillHelper = this.helperEnabled
      ? new THREE.DirectionalLightHelper(this.fillLight, 0.5)
      : null;
    this.accentHelper = this.helperEnabled
      ? new THREE.DirectionalLightHelper(this.accentLight, 0.5)
      : null;

    if (this.helperEnabled) {
      this.scene.add(this.keyHelper);
      this.scene.add(this.rimHelper);
      this.scene.add(this.fillHelper);
      this.scene.add(this.accentHelper);
    }

    this.debug.add(
      helperSettings,
      'showKeyHelper',
      {
        label: 'Show Key Light Helper',
        onChange: (value) => {
          if (value) {
            if (!this.keyHelper) {
              this.keyHelper = new THREE.DirectionalLightHelper(
                this.keyLight,
                0.5,
              );
            }
            this.scene.add(this.keyHelper);
          } else if (this.keyHelper) {
            this.scene.remove(this.keyHelper);
          }
        },
      },
      'Lighting',
    );

    this.debug.add(
      helperSettings,
      'showRimHelper',
      {
        label: 'Show Rim Light Helper',
        onChange: (value) => {
          if (value) {
            if (!this.rimHelper) {
              this.rimHelper = new THREE.DirectionalLightHelper(
                this.rimLight,
                0.5,
              );
            }
            this.scene.add(this.rimHelper);
          } else if (this.rimHelper) {
            this.scene.remove(this.rimHelper);
          }
        },
      },
      'Lighting',
    );

    this.debug.add(
      helperSettings,
      'showFillHelper',
      {
        label: 'Show Fill Light Helper',
        onChange: (value) => {
          if (value) {
            if (!this.fillHelper) {
              this.fillHelper = new THREE.DirectionalLightHelper(
                this.fillLight,
                0.5,
              );
            }
            this.scene.add(this.fillHelper);
          } else if (this.fillHelper) {
            this.scene.remove(this.fillHelper);
          }
        },
      },
      'Lighting',
    );

    this.debug.add(
      helperSettings,
      'showAccentHelper',
      {
        label: 'Show Accent Light Helper',
        onChange: (value) => {
          if (value) {
            if (!this.accentHelper) {
              this.accentHelper = new THREE.DirectionalLightHelper(
                this.accentLight,
                0.5,
              );
            }
            this.scene.add(this.accentHelper);
          } else if (this.accentHelper) {
            this.scene.remove(this.accentHelper);
          }
        },
      },
      'Lighting',
    );

    const shadowSettings = {
      shadowMapSize: 2048,
      shadowRadius: 1,
      shadowMapType: 'PCFSoft',
    };

    this.debug.add(
      shadowSettings,
      'shadowMapSize',
      {
        options: [512, 1024, 2048, 4096],
        label: 'Shadow Map Size',
        onChange: (value) => {
          this.keyLight.shadow.mapSize.set(value, value);
          this.rimLight.shadow.mapSize.set(value, value);
        },
      },
      'Lighting',
    );

    this.debug.add(
      shadowSettings,
      'shadowRadius',
      {
        min: 0,
        max: 10,
        step: 0.1,
        label: 'Shadow Softness',
        onChange: (value) => {
          this.keyLight.shadow.radius = value;
          this.rimLight.shadow.radius = value;
        },
      },
      'Lighting',
    );

    this.debug.add(
      shadowSettings,
      'shadowMapType',
      {
        options: ['Basic', 'PCF', 'PCFSoft', 'VSM'],
        label: 'Shadow Map Type',
        onChange: (value) => {
          const renderer = this.game.renderer.rendererInstance;
          switch (value) {
            case 'Basic':
              renderer.shadowMap.type = THREE.BasicShadowMap;
              break;
            case 'PCF':
              renderer.shadowMap.type = THREE.PCFShadowMap;
              break;
            case 'PCFSoft':
              renderer.shadowMap.type = THREE.PCFSoftShadowMap;
              break;
            case 'VSM':
              renderer.shadowMap.type = THREE.VSMShadowMap;
              break;
          }
          renderer.shadowMap.needsUpdate = true;
        },
      },
      'Lighting',
    );

    const presets = {
      applyPreset: 'Default',
    };

    this.debug.add(
      presets,
      'applyPreset',
      {
        options: [
          'Default',
          'Dramatic',
          'Soft',
          'Warm',
          'Cool',
          'High Contrast',
        ],
        label: 'Apply Preset',
        onChange: (value) => {
          this.applyLightingPreset(value);
        },
      },
      'Lighting',
    );
  }

  applyLightingPreset(presetName) {
    switch (presetName) {
      case 'Default':
        this.ambientLight.intensity = 0.02;
        this.keyLight.intensity = 2.5;
        this.rimLight.intensity = 1.8;
        this.fillLight.intensity = 0.25;
        this.accentLight.intensity = 0.6;
        this.environmentMap.intensity = 0.3;
        break;

      case 'Dramatic':
        this.ambientLight.intensity = 0.01;
        this.keyLight.intensity = 4.0;
        this.rimLight.intensity = 2.5;
        this.fillLight.intensity = 0.1;
        this.accentLight.intensity = 0.8;
        this.environmentMap.intensity = 0.1;
        break;

      case 'Soft':
        this.ambientLight.intensity = 0.1;
        this.keyLight.intensity = 1.5;
        this.rimLight.intensity = 1.0;
        this.fillLight.intensity = 0.5;
        this.accentLight.intensity = 0.3;
        this.environmentMap.intensity = 0.5;
        break;

      case 'Warm':
        this.ambientLight.intensity = 0.05;
        this.ambientLight.color.setHex(0x2a1810);
        this.keyLight.intensity = 2.0;
        this.keyLight.color.setHex(0xffd4a3);
        this.rimLight.intensity = 1.5;
        this.rimLight.color.setHex(0xffb366);
        this.fillLight.intensity = 0.3;
        this.accentLight.intensity = 1.0;
        this.accentLight.color.setHex(0xff8533);
        this.environmentMap.intensity = 0.2;
        break;

      case 'Cool':
        this.ambientLight.intensity = 0.03;
        this.ambientLight.color.setHex(0x0a0a15);
        this.keyLight.intensity = 3.0;
        this.keyLight.color.setHex(0xa8c8ff);
        this.rimLight.intensity = 2.0;
        this.rimLight.color.setHex(0x6699ff);
        this.fillLight.intensity = 0.2;
        this.fillLight.color.setHex(0x3366aa);
        this.accentLight.intensity = 0.4;
        this.accentLight.color.setHex(0x0066cc);
        this.environmentMap.intensity = 0.4;
        break;

      case 'High Contrast':
        this.ambientLight.intensity = 0.005;
        this.keyLight.intensity = 5.0;
        this.rimLight.intensity = 3.0;
        this.fillLight.intensity = 0.05;
        this.accentLight.intensity = 1.2;
        this.environmentMap.intensity = 0.05;
        break;
    }

    this.environmentMap.updateMaterials();
  }
}
