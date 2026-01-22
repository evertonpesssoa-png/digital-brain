import * as THREE from 'three';
import Sizes from './Utils/Sizes.class';
import Time from './Utils/Time.class';
import Camera from './Core/Camera.class';
import Renderer from './Core/Renderer.class';
import World from './World/World.scene';
import DebugPane from './Utils/DebugPane.class';
import HUD from './UI/HUD.class';
import AudioManager from './Utils/AudioManager.class';
import KeyboardControls from './Input/Keyboard.class';
import CaptureManager from './Utils/CaptureManager.class';

export default class Game {
  constructor(canvas, resources, debugMode) {
    if (Game.instance) {
      return Game.instance;
    }
    Game.instance = this;

    this.isDebugEnabled = debugMode;
    if (this.isDebugEnabled) {
      this.debug = new DebugPane({ isDebugMode: true });
    } else {
      // In non-debug mode, create a theme-only pane
      this.debug = new DebugPane({ isDebugMode: false, title: 'Customize Theme' });
    }

    this.canvas = canvas;
    this.resources = resources;

    this.sizes = new Sizes();
    this.time = new Time();
    this.scene = new THREE.Scene();
    this.camera = new Camera();
    this.renderer = new Renderer();
    this.world = new World();
    this.audioManager = new AudioManager();
    this.hud = new HUD(this.audioManager, !!resources.items.bgm);
    this.keyboard = new KeyboardControls();
    this.captureManager = new CaptureManager();
    this.isReady = false;

    // FPS tracking with rolling average for smoother display
    this.frameCount = 0;
    this.lastFpsUpdate = Date.now();
    this.currentFps = 60;
    this.fpsHistory = [];
    this.fpsHistorySize = 10; // Average over last 10 samples

    this.time.on('animate', () => {
      this.update();
    });
    this.sizes.on('resize', () => {
      this.resize();
    });
  }

  async initialize(onProgress) {
    await this.world.initialize(onProgress);
    
    // Setup BGM if available
    if (this.resources.items.bgm) {
      this.audioManager.setBGM(this.resources.items.bgm);
    }
    
    // Auto-load saved theme if available
    this.loadSavedTheme();
    
    this.isReady = true;
    
    // Start post-processing focus animation
    this.renderer.postProcessing.startFocusAnimation();
    
    return this;
  }

  loadSavedTheme() {
    try {
      const key = 'digital-brain-theme-default';
      const json = localStorage.getItem(key);
      
      if (json) {
        const theme = JSON.parse(json);
        console.log('Loading saved theme...');
        
        // Import debug pane state
        if (theme.settings && this.debug && this.debug.pane) {
          this.debug.importState(theme.settings);
        }

        // Import camera position
        if (theme.camera && this.camera && this.camera.cameraInstance) {
          const cam = this.camera.cameraInstance;
          cam.position.set(theme.camera.position.x, theme.camera.position.y, theme.camera.position.z);
          cam.rotation.set(theme.camera.rotation.x, theme.camera.rotation.y, theme.camera.rotation.z);
        }

        // Import controls target
        if (theme.controlsTarget && this.camera && this.camera.controls) {
          this.camera.controls.target.set(
            theme.controlsTarget.x,
            theme.controlsTarget.y,
            theme.controlsTarget.z
          );
        }
        
        console.log('Theme loaded successfully');
      }
    } catch (error) {
      console.warn('Failed to load saved theme:', error);
    }
  }

  static getInstance() {
    if (!Game.instance) {
      Game.instance = new Game();
    }
    return Game.instance;
  }

  resize() {
    this.camera.resize();
    this.renderer.resize();
  }

  update() {
    if (!this.isReady) return;
    this.camera.update();
    this.world.update();
    this.renderer.update();

    // Update FPS with rolling average for smoother display
    this.frameCount++;
    const now = Date.now();
    if (now - this.lastFpsUpdate >= 1000) {
      const measuredFps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsUpdate = now;

      // Add to history
      this.fpsHistory.push(measuredFps);
      if (this.fpsHistory.length > this.fpsHistorySize) {
        this.fpsHistory.shift();
      }

      // Calculate rolling average
      const sum = this.fpsHistory.reduce((a, b) => a + b, 0);
      this.currentFps = sum / this.fpsHistory.length;
    }

    // Update HUD stats
    const activity = Math.sin(this.time.elapsedTime * 0.5) * 50 + 50; // Simulated activity
    const nodes = this.world.brain?.grooveParticlesCount || 0;
    this.hud.updateStats(this.currentFps, activity, nodes);
  }

  destroy() {
    this.sizes.off('resize');
    this.time.off('animate');

    this.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();

        for (const key in child.material) {
          const value = child.material[key];

          if (typeof value?.dispose === 'function') {
            value.dispose();
          }
        }
      }
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        mats.forEach((m) => {
          for (const key in m) {
            const prop = m[key];
            if (prop && prop.isTexture) prop.dispose();
          }
          m.dispose();
        });
      }
    });

    this.camera.controls.dispose();
    this.renderer.rendererInstance.dispose();
    if (this.debug) this.debug.dispose();
    if (this.hud) this.hud.destroy();
    if (this.audioManager) this.audioManager.destroy();
    if (this.captureManager) this.captureManager.destroy();

    this.canvas = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.world = null;
    this.debug = null;
    this.hud = null;
    this.audioManager = null;
  }
}
