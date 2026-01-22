import * as THREE from 'three';
import Game from '../Game.class';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export default class Camera {
  constructor(fov = 35, near = 0.01, far = 1000) {
    this.game = Game.getInstance();
    this.canvas = this.game.canvas;
    this.sizes = this.game.sizes;
    this.scene = this.game.scene;

    this.idealRatio = 16 / 9;
    this.ratioOverflow = 0;
    this.initialCameraPosition = new THREE.Vector3(2.2, 0.0, 0.85);
    this.baseMaxDistance = 3;
    this.baseMinDistance = 1.5;

    this.setPerspectiveCameraInstance(fov, near, far);
    this.setOrbitControls();
  }

  setPerspectiveCameraInstance(fov, near, far) {
    const aspectRatio = this.sizes.width / this.sizes.height;
    this.cameraInstance = new THREE.PerspectiveCamera(
      fov,
      aspectRatio,
      near,
      far,
    );
    this.cameraInstance.position.copy(this.initialCameraPosition);
    this.scene.add(this.cameraInstance);
  }

  setOrbitControls() {
    this.controls = new OrbitControls(this.cameraInstance, this.canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.maxDistance = this.baseMaxDistance;
    this.controls.minDistance = this.baseMinDistance;
    this.controls.maxPolarAngle = Math.PI / 2;
    
    // Autorotate settings
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.5;

    this.updateCameraForAspectRatio();

    // Listen for reset events
    window.addEventListener('resetCamera', () => this.reset());
  }

  toggleAutoRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    console.log(`Auto-rotate ${this.controls.autoRotate ? 'enabled' : 'disabled'}`);
    return this.controls.autoRotate;
  }

  reset() {
    // Smoothly animate back to initial position
    const duration = 1000;
    const startPosition = this.cameraInstance.position.clone();
    const startTarget = this.controls.target.clone();
    const endTarget = new THREE.Vector3(0, 0, 0);
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      
      this.cameraInstance.position.lerpVectors(startPosition, this.initialCameraPosition, eased);
      this.controls.target.lerpVectors(startTarget, endTarget, eased);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  }

  updateCameraForAspectRatio() {
    const currentRatio = this.sizes.width / this.sizes.height;
    this.ratioOverflow = Math.max(1, this.idealRatio / currentRatio) - 1;

    const baseDistance = this.initialCameraPosition.length();
    const additionalDistance = baseDistance * this.ratioOverflow * 0.5;
    const direction = this.initialCameraPosition.clone().normalize();
    const newDistance = baseDistance + additionalDistance;
    const adjustedPosition = direction.multiplyScalar(newDistance);

    this.cameraInstance.position.copy(adjustedPosition);
    this.controls.maxDistance = Math.max(this.baseMaxDistance, newDistance);
  }

  resize() {
    const aspectRatio = this.sizes.width / this.sizes.height;
    this.cameraInstance.aspect = aspectRatio;
    this.cameraInstance.updateProjectionMatrix();
    this.updateCameraForAspectRatio();
  }

  update() {
    this.controls.update();
  }
}
