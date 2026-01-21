import * as THREE from 'three';
import Game from '../Game.class';
import Lighting from './Components/Lighting/Lighting.class';
import Brain from './Components/Brain/Brain.class';
import { SparkleParticleSystem } from './Components/Particles/SparkleParticles.class';
import SkyDome from './Components/SkyDome/SkyDome.class';

export default class World {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.isReady = false;

    /**
     * Scene objects
     */
    this.scene.fog = new THREE.FogExp2(0x121316, 0.075);
  }

  async initialize(onProgress) {
    this.brain = new Brain();
    await this.brain.initialize(onProgress);
    this.sparkleParticleSystem = new SparkleParticleSystem(this.scene);
    this.lighting = new Lighting({ helperEnabled: false });
    this.skyDome = new SkyDome(this.scene);
    this.isReady = true;
    return this;
  }

  update() {
    if (!this.isReady) return;
    this.brain.update();
    this.sparkleParticleSystem.update(this.game.time.elapsedTime * 0.5);
    this.skyDome.update(this.game.time.elapsedTime);
  }
}
