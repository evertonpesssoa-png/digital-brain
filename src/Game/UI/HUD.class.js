export default class HUD {
  constructor(audioManager = null, hasBGM = false) {
    this.audioManager = audioManager;
    this.hasBGM = hasBGM;
    this.container = null;
    this.stats = {
      fps: 0,
    };
    this.isInfoVisible = false;
    this.isMusicPlaying = false;
    this.init();
  }

  init() {
    this.createContainer();
    this.createHeader();
    this.createFooter();
    this.setupEventListeners();
  }

  createContainer() {
    this.container = document.createElement('div');
    this.container.id = 'hud-container';
    this.container.innerHTML = `
      <style>
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap');

        * {
          box-sizing: border-box;
        }

        #hud-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 100;
          font-family: 'JetBrains Mono', 'Courier New', monospace;
          color: #fff;
        }

        /* Header Bar */
        #hud-header {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: flex-start;
          padding: 20px;
          opacity: 0;
          animation: slideDown 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
          pointer-events: auto;
          gap: 8px;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        #hud-logo {
          font-family: 'Ailerons', 'JetBrains Mono', monospace;
          font-size: 18px;
          font-weight: 400;
          letter-spacing: 0.15em;
          color: rgba(255, 255, 255, 0.95);
          text-transform: uppercase;
        }

        #hud-stats-bar {
          display: flex;
          gap: 32px;
          font-size: 14px;
          font-weight: 400;
        }

        .stat-item {
          display: flex;
          align-items: center;
          gap: 8px;
          color: rgba(255, 255, 255, 0.5);
          font-variant-numeric: tabular-nums;
        }

        .stat-item .stat-label {
          text-transform: uppercase;
          font-size: 12px;
          letter-spacing: 0.1em;
        }

        .stat-item .stat-value {
          color: rgba(255, 255, 255, 0.95);
          font-weight: 700;
          font-size: 12px;
        }

        .stat-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #4ade80;
          box-shadow: 0 0 8px rgba(74, 222, 128, 0.6);
          animation: pulse 2s ease-in-out infinite;
          transition: background 0.5s ease, box-shadow 0.5s ease;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        /* Music Control */
        .music-control {
          cursor: pointer;
          transition: all 0.3s ease;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.03);
        }

        .music-control:hover {
          background: rgba(255, 255, 255, 0.08);
        }

        .music-control.active {
          background: rgba(74, 222, 128, 0.1);
        }

        .music-control.active .music-status {
          color: rgba(255, 255, 255, 0.95);
        }

        .music-control.active .music-icon {
          color: rgba(74, 222, 128, 0.95);
        }

        .music-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 16px;
          height: 16px;
          color: rgba(255, 255, 255, 0.7);
          transition: color 0.3s ease;
        }

        .music-status {
          font-size: 12px;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.7);
          transition: color 0.3s ease;
        }

        /* Footer Bar */
        #hud-footer {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 50px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          opacity: 0;
          animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
          pointer-events: auto;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        #hud-controls {
          display: flex;
          gap: 24px;
          font-size: 14px;
          color: rgba(255, 255, 255, 0.5);
        }

        .control-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .control-key {
          padding: 2px 6px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 3px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.7);
          font-weight: 700;
        }

        #hud-links {
          display: flex;
          gap: 20px;
          font-size: 14px;
        }

        #hud-links a {
          color: rgba(255, 255, 255, 0.5);
          text-decoration: none;
          transition: color 0.2s ease;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        #hud-links a:hover {
          color: rgba(255, 255, 255, 0.9);
        }

        #hud-links a::before {
          content: '→';
          font-size: 10px;
          transition: transform 0.2s ease;
        }

        #hud-links a:hover::before {
          transform: translateX(2px);
        }

        /* Info Panel */
        #hud-info-panel {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 32px 40px;
          background: #160e27f2;
          backdrop-filter: blur(4px);
          border: 1px solid rgba(69, 31, 141, 0.56);
          border-radius: 8px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
          min-width: 400px;
        }

        #hud-info-panel.visible {
          opacity: 1;
          pointer-events: auto;
        }

        .info-panel-header {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 24px;
          color: rgba(255, 255, 255, 0.9);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding-bottom: 12px;
        }

        .info-section {
          margin-bottom: 20px;
        }

        .info-section-title {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.5);
          margin-bottom: 12px;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          font-size: 14px;
          color: rgba(255, 255, 255, 0.7);
        }

        .info-row-label {
          color: rgba(255, 255, 255, 0.5);
        }

        .info-close {
          position: absolute;
          top: 16px;
          right: 16px;
          width: 24px;
          height: 24px;
          cursor: pointer;
          opacity: 0.5;
          transition: opacity 0.2s ease;
        }

        .info-close:hover {
          opacity: 1;
        }

        .info-close::before,
        .info-close::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 16px;
          height: 1px;
          background: rgba(255, 255, 255, 0.8);
        }

        .info-close::before {
          transform: translate(-50%, -50%) rotate(45deg);
        }

        .info-close::after {
          transform: translate(-50%, -50%) rotate(-45deg);
        }

        /* Responsive */
        @media (max-width: 768px) {
          #hud-header,
          #hud-footer {
            padding: 16px;
            height: auto;
            min-height: 50px;
          }

          #hud-footer {
            flex-direction: column;
            gap: 12px;
            padding: 12px 16px;
            align-items: flex-start;
          }

          #hud-logo {
            font-size: 16px;
          }

          #hud-stats-bar {
            gap: 16px;
            font-size: 14px;
          }

          .stat-item .stat-label {
            font-size: 12px;
          }

          #hud-controls {
            gap: 12px;
            font-size: 14px;
            flex-wrap: wrap;
            justify-content: flex-start;
          }

          #hud-links {
            gap: 16px;
            font-size: 14px;
          }

          #hud-info-panel {
            min-width: 90%;
            padding: 24px;
          }
        }

        /* Mobile - Move header to bottom */
        @media (max-width: 468px) {
          #hud-header {
            top: auto;
            bottom: 100px;
            animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
          }

          #hud-footer {
            padding-bottom: 16px;
          }
        }
      </style>
    `;
    document.body.appendChild(this.container);
  }

  createHeader() {
    const header = document.createElement('div');
    header.id = 'hud-header';
    header.innerHTML = `
      <div id="hud-logo">Digital Brain</div>
      <div id="hud-stats-bar">
        <div class="stat-item">
          <div class="stat-dot"></div>
          <span class="stat-label">FPS</span>
          <span class="stat-value" id="stat-fps">60</span>
        </div>
        ${
          this.hasBGM
            ? `
        <div class="stat-item music-control" id="music-control" title="Toggle Music (M)">
          <div class="music-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path class="music-note" d="M9 18V5l12-2v13M9 18c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3zm12-5c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3z"/>
              <line class="music-mute" x1="2" y1="2" x2="22" y2="22" stroke-width="2" style="display: none;"/>
            </svg>
          </div>
          <span class="music-status" id="music-status">Music Off</span>
        </div>
        `
            : ''
        }
      </div>
    `;
    this.container.appendChild(header);

    this.statElements = {
      fps: document.getElementById('stat-fps'),
    };

    if (this.hasBGM) {
      this.musicControl = document.getElementById('music-control');
      this.musicStatus = document.getElementById('music-status');
      this.setupMusicControl();
    }
  }

  createFooter() {
    const footer = document.createElement('div');
    footer.id = 'hud-footer';
    footer.innerHTML = `
      <div id="hud-controls">
        <div class="control-item">
          <span class="control-key">H</span>
          <span>Help</span>
        </div>
        ${
          this.hasBGM
            ? `
        <div class="control-item">
          <span class="control-key">M</span>
          <span>Music</span>
        </div>
        `
            : ''
        }
        <div class="control-item">
          <span class="control-key">Drag</span>
          <span>Rotate</span>
        </div>
        <div class="control-item">
          <span class="control-key">R</span>
          <span>Auto-Rotate</span>
        </div>
      </div>
      <div id="hud-links">
        <a href="https://github.com/SahilK-027/Digital-Brain" target="_blank" rel="noopener">GitHub</a>
        <a href="https://x.com/SahilK027" target="_blank" rel="noopener">@SahilK027</a>
      </div>
    `;
    this.container.appendChild(footer);

    // Info Panel
    const infoPanel = document.createElement('div');
    infoPanel.id = 'hud-info-panel';
    infoPanel.innerHTML = `
      <div class="info-close"></div>
      <div class="info-panel-header">Information</div>
      
      <div class="info-section">
        <div class="info-section-title">Controls</div>
        <div class="info-row">
          <span class="info-row-label">Rotate</span>
          <span>Left Click + Drag</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Zoom</span>
          <span>Scroll Wheel</span>
        </div>
        <div class="info-row">
          <span class="info-row-label">Pan</span>
          <span>Right Click + Drag</span>
        </div>
      </div>

      <div class="info-section">
        <div class="info-section-title">Credits</div>
        <div class="info-row">
          <span class="info-row-label">Model</span>
          <a href="https://skfb.ly/AFry" target="_blank" rel="noopener" style="color: rgba(255, 255, 255, 0.7);">Brain Areas by Versal</a>
        </div>
        <div class="info-row">
          <span class="info-row-label">License</span>
          <span>CC Attribution</span>
        </div>
      </div>
    `;
    this.container.appendChild(infoPanel);
    this.infoPanel = infoPanel;
  }

  setupEventListeners() {
    // Toggle info with H key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'h' || e.key === 'H') {
        this.toggleInfo();
      }
      if (e.key === 'Escape') {
        this.hideInfo();
      }
      if ((e.key === 'm' || e.key === 'M') && this.hasBGM) {
        this.toggleMusic();
      }
    });

    // Close button
    const closeBtn = this.infoPanel.querySelector('.info-close');
    closeBtn?.addEventListener('click', () => this.hideInfo());

    // Click outside to close
    this.infoPanel.addEventListener('click', (e) => {
      if (e.target === this.infoPanel) {
        this.hideInfo();
      }
    });
  }

  setupMusicControl() {
    if (!this.musicControl || !this.audioManager) return;

    this.musicControl.addEventListener('click', () => {
      this.toggleMusic();
    });
  }

  toggleMusic() {
    if (!this.audioManager) return;

    this.isMusicPlaying = !this.isMusicPlaying;

    if (this.isMusicPlaying) {
      this.audioManager.fadeIn(1000);
      this.updateMusicUI(true);
    } else {
      this.audioManager.fadeOut(1000);
      this.updateMusicUI(false);
    }
  }

  updateMusicUI(isPlaying) {
    if (!this.musicControl || !this.musicStatus) return;

    const musicNote = this.musicControl.querySelector('.music-note');
    const musicMute = this.musicControl.querySelector('.music-mute');

    if (isPlaying) {
      this.musicStatus.textContent = 'Music On';
      this.musicControl.classList.add('active');
      if (musicNote) musicNote.style.display = 'block';
      if (musicMute) musicMute.style.display = 'none';
    } else {
      this.musicStatus.textContent = 'Music Off';
      this.musicControl.classList.remove('active');
      if (musicNote) musicNote.style.display = 'block';
      if (musicMute) musicMute.style.display = 'block';
    }
  }

  setMusicPlaying(isPlaying) {
    this.isMusicPlaying = isPlaying;
    this.updateMusicUI(isPlaying);
  }

  toggleInfo() {
    this.isInfoVisible = !this.isInfoVisible;
    if (this.isInfoVisible) {
      this.infoPanel.classList.add('visible');
    } else {
      this.infoPanel.classList.remove('visible');
    }
  }

  hideInfo() {
    this.isInfoVisible = false;
    this.infoPanel.classList.remove('visible');
  }

  updateStats(fps, activity, nodes) {
    this.stats.fps = fps;
    this.stats.nodes = nodes;

    if (this.statElements.fps) {
      this.statElements.fps.textContent = Math.round(fps);
    }
    if (this.statElements.nodes) {
      this.statElements.nodes.textContent = nodes.toLocaleString();
    }

    // Update FPS dot color based on performance
    const fpsDot = document.querySelector('.stat-dot');
    if (fpsDot) {
      const roundedFps = Math.round(fps);
      if (roundedFps >= 50) {
        fpsDot.style.background = '#4ade80'; // Green
        fpsDot.style.boxShadow = '0 0 8px rgba(74, 222, 128, 0.6)';
      } else if (roundedFps >= 30) {
        fpsDot.style.background = '#fb923c'; // Orange
        fpsDot.style.boxShadow = '0 0 8px rgba(251, 146, 60, 0.6)';
      } else {
        fpsDot.style.background = '#ef4444'; // Red
        fpsDot.style.boxShadow = '0 0 8px rgba(239, 68, 68, 0.6)';
      }
    }
  }

  destroy() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}
