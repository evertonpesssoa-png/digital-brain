export default class AudioManager {
  constructor() {
    if (AudioManager.instance) {
      return AudioManager.instance;
    }
    AudioManager.instance = this;

    this.bgm = null;
    this.isPlaying = false;
    this.volume = 0.3;
  }

  static getInstance() {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  setBGM(audioBuffer) {
    this.bgm = audioBuffer;
  }

  play() {
    if (this.bgm && !this.isPlaying) {
      this.bgm.loop = true;
      this.bgm.volume = this.volume;
      this.bgm.play().catch(err => {
        console.warn('Audio playback failed:', err);
      });
      this.isPlaying = true;
    }
  }

  pause() {
    if (this.bgm && this.isPlaying) {
      this.bgm.pause();
      this.isPlaying = false;
    }
  }

  stop() {
    if (this.bgm) {
      this.bgm.pause();
      this.bgm.currentTime = 0;
      this.isPlaying = false;
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.bgm) {
      this.bgm.volume = this.volume;
    }
  }

  fadeIn(duration = 2000) {
    if (!this.bgm) return;
    
    this.bgm.volume = 0;
    this.play();
    
    const startTime = Date.now();
    const targetVolume = this.volume;
    
    const fade = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (this.bgm) {
        this.bgm.volume = progress * targetVolume;
      }
      
      if (progress < 1) {
        requestAnimationFrame(fade);
      }
    };
    
    fade();
  }

  fadeOut(duration = 1000) {
    if (!this.bgm || !this.isPlaying) return;
    
    const startTime = Date.now();
    const startVolume = this.bgm.volume;
    
    const fade = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (this.bgm) {
        this.bgm.volume = startVolume * (1 - progress);
      }
      
      if (progress >= 1) {
        this.stop();
      } else {
        requestAnimationFrame(fade);
      }
    };
    
    fade();
  }

  destroy() {
    this.stop();
    this.bgm = null;
  }
}
