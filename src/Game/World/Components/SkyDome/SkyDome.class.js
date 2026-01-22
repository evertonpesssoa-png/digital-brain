import * as THREE from 'three';
import vertexShader from '../../../../Shaders/sky/sky.vert.glsl';
import fragmentShader from '../../../../Shaders/sky/sky.frag.glsl';
import Game from '../../../Game.class';

export default class SkyDome {
    constructor(scene) {
        this.scene = scene;
        this.mesh = null;
        this.game = Game.getInstance();

        this.config = {
            speed: 5.2,
            opacity: 0.38,
            tint: new THREE.Color(0x772599),
        };

        // Cache uniform references for faster access
        this.uniforms = null;

        this.init();
        this.setupDebugGUI();
    }

    init() {
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uOpacity: { value: this.config.opacity },
                uTint: { value: this.config.tint },
            },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            side: THREE.BackSide,
        });

        const geometry = new THREE.SphereGeometry(50, 32, 16);
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.renderOrder = -100;
        this.mesh.matrixAutoUpdate = false;
        this.mesh.updateMatrix(); // Update matrix once since auto-update is disabled

        // Cache uniform references
        this.uniforms = material.uniforms;

        this.scene.add(this.mesh);
    }

    update(elapsedTime) {
        // Direct uniform access without null check (mesh always exists after init)
        this.uniforms.uTime.value = elapsedTime * this.config.speed;
    }

    setOpacity(value) {
        this.config.opacity = value;
        this.uniforms.uOpacity.value = value;
    }

    setTint(color) {
        this.config.tint.set(color);
        this.uniforms.uTint.value = this.config.tint;
    }

    setupDebugGUI() {
        if (!this.game.debug) return;

        const debug = this.game.debug;
        
        // Add speed control
        debug.add(
            this.config,
            'speed',
            { min: 0, max: 2, step: 0.01, label: 'Animation Speed' },
            'Sky Dome',
            false, // Not a theme control
        );

        // Add opacity control
        debug.add(
            this.config,
            'opacity',
            { 
                min: 0, 
                max: 1, 
                step: 0.01, 
                label: 'Opacity',
                onChange: (value) => this.setOpacity(value)
            },
            'Sky Dome',
            false, // Not a theme control
        );

        // Add tint color control
        debug.add(
            this.config,
            'tint',
            { 
                label: 'Tint Color',
                onChange: (value) => this.setTint(value)
            },
            'Sky Dome',
            true, // Theme control - COLOR
        );
    }

    dispose() {
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.scene.remove(this.mesh);
        }
    }
}