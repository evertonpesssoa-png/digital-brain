import Game from '../Game.class';

export default class CaptureManager {
  static instance = null;

  constructor() {
    if (CaptureManager.instance) {
      return CaptureManager.instance;
    }
    CaptureManager.instance = this;

    this.game = Game.getInstance();
    this.isCapturing = false;
  }

  static getInstance() {
    if (!CaptureManager.instance) {
      CaptureManager.instance = new CaptureManager();
    }
    return CaptureManager.instance;
  }

  /**
   * Capture the current canvas as a high-resolution image with post-processing
   * @param {string} format - 'png' or 'jpg'
   * @param {number} quality - 0.0 to 1.0 for jpg quality
   * @param {string} resolution - 'native', '4k', 'hd' (default '4k')
   */
  async captureImage(format = 'png', quality = 0.95, resolution = '4k') {
    if (this.isCapturing) {
      console.warn('Capture already in progress');
      return null;
    }

    this.isCapturing = true;

    try {
      const renderer = this.game.renderer.rendererInstance;
      const postProcessing = this.game.renderer.postProcessing;
      const composer = postProcessing.composer;
      const sizes = this.game.sizes;

      // Store original size and pixel ratio
      const originalWidth = sizes.width;
      const originalHeight = sizes.height;
      const originalPixelRatio = sizes.pixelRatio;

      // Calculate target dimensions based on current aspect ratio
      const aspectRatio = originalWidth / originalHeight;
      const isPortrait = aspectRatio < 1;
      
      let width, height;
      
      if (resolution === 'native') {
        // Use current renderer size
        width = originalWidth;
        height = originalHeight;
      } else if (resolution === '4k') {
        // 4K resolution respecting aspect ratio
        if (isPortrait) {
          // Portrait: height is larger
          height = 3840;
          width = Math.round(height * aspectRatio);
        } else {
          // Landscape: width is larger
          width = 3840;
          height = Math.round(width / aspectRatio);
        }
      } else if (resolution === 'hd') {
        // HD resolution respecting aspect ratio
        if (isPortrait) {
          // Portrait: height is larger
          height = 1920;
          width = Math.round(height * aspectRatio);
        } else {
          // Landscape: width is larger
          width = 1920;
          height = Math.round(width / aspectRatio);
        }
      } else {
        // Fallback to 4K landscape
        width = 3840;
        height = 2160;
      }

      // Temporarily update sizes
      sizes.width = width;
      sizes.height = height;
      sizes.pixelRatio = 1;

      // Resize renderer and composer to capture resolution
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(1);
      composer.setSize(width, height);
      composer.setPixelRatio(1);

      // Update bokeh pass aspect ratio for the new resolution
      if (postProcessing.bokehPass) {
        postProcessing.bokehPass.uniforms.aspect.value = width / height;
      }

      // Render one frame with post-processing at high resolution
      postProcessing.render();

      // Get the data URL from the canvas
      const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const dataUrl = renderer.domElement.toDataURL(mimeType, quality);

      // Restore original size and pixel ratio
      sizes.width = originalWidth;
      sizes.height = originalHeight;
      sizes.pixelRatio = originalPixelRatio;

      // Restore renderer and composer
      renderer.setSize(originalWidth, originalHeight, false);
      renderer.setPixelRatio(originalPixelRatio);
      composer.setSize(originalWidth, originalHeight);
      composer.setPixelRatio(originalPixelRatio);

      // Restore bokeh pass aspect ratio
      if (postProcessing.bokehPass) {
        postProcessing.bokehPass.uniforms.aspect.value = originalWidth / originalHeight;
      }

      this.isCapturing = false;
      return dataUrl;
    } catch (error) {
      console.error('Failed to capture image:', error);
      
      // Ensure we restore original settings even on error
      const sizes = this.game.sizes;
      const renderer = this.game.renderer.rendererInstance;
      const composer = this.game.renderer.postProcessing.composer;
      
      renderer.setSize(sizes.width, sizes.height, false);
      renderer.setPixelRatio(sizes.pixelRatio);
      composer.setSize(sizes.width, sizes.height);
      composer.setPixelRatio(sizes.pixelRatio);
      
      this.isCapturing = false;
      return null;
    }
  }

  /**
   * Download the captured image
   */
  async downloadImage(format = 'png', quality = 0.95, resolution = '4k') {
    const dataUrl = await this.captureImage(format, quality, resolution);
    
    if (!dataUrl) {
      console.error('Failed to capture image');
      return false;
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const resolutionSuffix = resolution !== 'native' ? `-${resolution}` : '';
    const filename = `digital-brain${resolutionSuffix}-${timestamp}.${format}`;

    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();

    return true;
  }

  /**
   * Export current theme settings
   */
  exportTheme() {
    const theme = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      settings: {}
    };

    // Get debug pane state if available
    if (this.game.debug && this.game.debug.pane) {
      try {
        theme.settings = this.game.debug.exportState();
      } catch (error) {
        console.warn('Could not export debug pane state:', error);
      }
    }

    // Add camera position
    if (this.game.camera && this.game.camera.cameraInstance) {
      const cam = this.game.camera.cameraInstance;
      theme.camera = {
        position: { x: cam.position.x, y: cam.position.y, z: cam.position.z },
        rotation: { x: cam.rotation.x, y: cam.rotation.y, z: cam.rotation.z }
      };
    }

    // Add controls target if available
    if (this.game.camera && this.game.camera.controls) {
      const target = this.game.camera.controls.target;
      theme.controlsTarget = { x: target.x, y: target.y, z: target.z };
    }

    return theme;
  }

  /**
   * Import theme settings
   */
  importTheme(theme) {
    if (!theme || theme.version !== '1.0') {
      console.error('Invalid theme format');
      return false;
    }

    try {
      // Import debug pane state
      if (theme.settings && this.game.debug && this.game.debug.pane) {
        this.game.debug.importState(theme.settings);
      }

      // Import camera position
      if (theme.camera && this.game.camera && this.game.camera.cameraInstance) {
        const cam = this.game.camera.cameraInstance;
        cam.position.set(theme.camera.position.x, theme.camera.position.y, theme.camera.position.z);
        cam.rotation.set(theme.camera.rotation.x, theme.camera.rotation.y, theme.camera.rotation.z);
      }

      // Import controls target
      if (theme.controlsTarget && this.game.camera && this.game.camera.controls) {
        this.game.camera.controls.target.set(
          theme.controlsTarget.x,
          theme.controlsTarget.y,
          theme.controlsTarget.z
        );
      }

      return true;
    } catch (error) {
      console.error('Failed to import theme:', error);
      return false;
    }
  }

  /**
   * Download theme as JSON file
   */
  downloadTheme() {
    const theme = this.exportTheme();
    const json = JSON.stringify(theme, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `digital-brain-theme-${timestamp}.json`;

    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();

    URL.revokeObjectURL(url);
  }

  /**
   * Load theme from file
   */
  loadThemeFromFile() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';

      input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) {
          reject(new Error('No file selected'));
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const theme = JSON.parse(event.target.result);
            const success = this.importTheme(theme);
            if (success) {
              resolve(theme);
            } else {
              reject(new Error('Failed to import theme'));
            }
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
      };

      input.click();
    });
  }

  /**
   * Save theme to localStorage
   */
  saveThemeToStorage(name = 'default') {
    const theme = this.exportTheme();
    const key = `digital-brain-theme-${name}`;
    
    try {
      localStorage.setItem(key, JSON.stringify(theme));
      return true;
    } catch (error) {
      console.error('Failed to save theme to storage:', error);
      return false;
    }
  }

  /**
   * Load theme from localStorage
   */
  loadThemeFromStorage(name = 'default') {
    const key = `digital-brain-theme-${name}`;
    
    try {
      const json = localStorage.getItem(key);
      if (!json) {
        console.warn('No saved theme found');
        return false;
      }

      const theme = JSON.parse(json);
      return this.importTheme(theme);
    } catch (error) {
      console.error('Failed to load theme from storage:', error);
      return false;
    }
  }

  /**
   * List all saved themes in localStorage
   */
  listSavedThemes() {
    const themes = [];
    const prefix = 'digital-brain-theme-';

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const name = key.substring(prefix.length);
        try {
          const json = localStorage.getItem(key);
          const theme = JSON.parse(json);
          themes.push({
            name,
            timestamp: theme.timestamp,
            version: theme.version
          });
        } catch (error) {
          console.warn(`Failed to parse theme: ${key}`);
        }
      }
    }

    return themes;
  }

  /**
   * Delete a saved theme from localStorage
   */
  deleteThemeFromStorage(name) {
    const key = `digital-brain-theme-${name}`;
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Failed to delete theme:', error);
      return false;
    }
  }

  destroy() {
    CaptureManager.instance = null;
  }
}
