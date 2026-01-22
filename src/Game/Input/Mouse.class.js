import * as THREE from 'three';
import Game from '../Game.class';

export default class Mouse {
  constructor() {
    this.game = Game.getInstance();
    this.camera = this.game.camera;
    this.canvas = this.game.canvas;

    this.mouse = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.isActive = false;

    this.setupEventListeners();
  }

  setupEventListeners() {
    this.onMouseMove = this.handleMouseMove.bind(this);
    this.onMouseEnter = this.handleMouseEnter.bind(this);
    this.onMouseLeave = this.handleMouseLeave.bind(this);

    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mouseenter', this.onMouseEnter);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
  }

  handleMouseMove(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    if (!this.camera.cameraInstance) return;

    this.raycaster.setFromCamera(this.mouse, this.camera.cameraInstance);
  }

  handleMouseEnter() {
    this.isActive = true;
  }

  handleMouseLeave() {
    this.isActive = false;
  }

  dispose() {
    window.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mouseenter', this.onMouseEnter);
    this.canvas.removeEventListener('mouseleave', this.onMouseLeave);
  }
}
