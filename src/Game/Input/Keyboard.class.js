import Game from '../Game.class';

export default class KeyboardControls {
  constructor() {
    this.game = Game.getInstance();
    this.setupKeyboardListeners();
  }

  setupKeyboardListeners() {
    window.addEventListener('keydown', (event) => {
      this.handleKeyDown(event);
    });
  }

  handleKeyDown(event) {
    if (event.key === 'r' || event.key === 'R') {
      const isEnabled = this.game.camera.toggleAutoRotate();
      window.dispatchEvent(new CustomEvent('autoRotateToggled', {
        detail: { enabled: isEnabled }
      }));
    }
  }
}
