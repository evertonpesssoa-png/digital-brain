import Game from '../Game.class';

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
    this.isCaptureMenuVisible = false;
    this.isThemeMenuVisible = false;
    // Detect platform for keyboard shortcuts
    this.isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform) || /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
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
          height: auto;
          min-height: 50px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          opacity: 0;
          animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
          pointer-events: auto;
          flex-wrap: wrap;
          gap: 16px;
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
          flex-wrap: wrap;
        }

        .control-item {
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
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
          align-items: center;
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

        /* Action Buttons - Terminal Style */
        .hud-action-buttons {
          display: flex;
          gap: 16px;
          align-items: center;
          flex-wrap: wrap;
        }

        .hud-action-btn {
          padding: 0;
          background: transparent;
          border: none;
          color: rgba(255, 255, 255, 0.5);
          font-size: 14px;
          font-weight: 400;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 6px;
          font-family: 'Roboto Mono', monospace;
          position: relative;
          white-space: nowrap;
        }

        .hud-action-btn::before {
          content: '$';
          color: rgba(255, 255, 255, 0.3);
          margin-right: 4px;
        }

        .hud-action-btn:hover {
          color: rgba(255, 255, 255, 0.9);
        }

        .hud-action-btn:hover::before {
          color: rgba(255, 255, 255, 0.5);
        }

        .hud-action-btn::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 1px;
          background: rgba(255, 255, 255, 0.3);
          transform: scaleX(0);
          transition: transform 0.2s ease;
        }

        .hud-action-btn:hover::after {
          transform: scaleX(1);
        }

        .hud-action-btn-icon {
          display: none;
        }

        /* Info Panel - Terminal Style */
        #hud-info-panel {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 0;
          background: #070809;
          border: 1px solid rgba(255, 255, 255, 0.2);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
          min-width: 500px;
          max-width: 90vw;
          font-family: 'Roboto Mono', monospace;
        }

        #hud-info-panel.visible {
          opacity: 1;
          pointer-events: auto;
        }

        .info-panel-header {
          padding: 16px 20px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .info-panel-title {
          font-size: 14px;
          font-weight: 400;
          letter-spacing: 0.05em;
          color: rgba(255, 255, 255, 0.9);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .info-panel-prompt {
          color: rgba(255, 255, 255, 0.5);
        }

        .info-panel-body {
          padding: 20px;
        }

        .info-section {
          margin-bottom: 20px;
        }

        .info-section:last-child {
          margin-bottom: 0;
        }

        .info-section-title {
          font-size: 12px;
          font-weight: 400;
          letter-spacing: 0.05em;
          color: rgba(255, 255, 255, 0.5);
          margin-bottom: 12px;
          padding-bottom: 8px;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          font-size: 13px;
          color: rgba(255, 255, 255, 0.7);
          border-left: 2px solid transparent;
          transition: all 0.2s ease;
        }

        .info-row:hover {
          background: rgba(255, 255, 255, 0.03);
          border-left-color: rgba(255, 255, 255, 0.3);
        }

        .info-row-label {
          color: rgba(255, 255, 255, 0.5);
        }

        .info-row a {
          color: rgba(255, 255, 255, 0.7);
          text-decoration: none;
          transition: color 0.2s ease;
        }

        .info-row a:hover {
          color: rgba(255, 255, 255, 0.9);
        }

        .info-close {
          width: 20px;
          height: 20px;
          cursor: pointer;
          opacity: 0.5;
          transition: opacity 0.2s ease;
          position: relative;
          flex-shrink: 0;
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
          width: 14px;
          height: 1px;
          background: rgba(255, 255, 255, 0.8);
        }

        .info-close::before {
          transform: translate(-50%, -50%) rotate(45deg);
        }

        .info-close::after {
          transform: translate(-50%, -50%) rotate(-45deg);
        }

        /* Capture Menu - Terminal Style */
        #hud-capture-menu {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 0;
          background: #070809;
          border: 1px solid rgba(255, 255, 255, 0.2);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
          min-width: 500px;
          max-width: 90vw;
          z-index: 1000;
          font-family: 'Roboto Mono', monospace;
        }

        #hud-capture-menu.visible {
          opacity: 1;
          pointer-events: auto;
        }

        .terminal-modal-header {
          padding: 16px 20px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .terminal-modal-title {
          font-size: 14px;
          font-weight: 400;
          letter-spacing: 0.05em;
          color: rgba(255, 255, 255, 0.9);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .terminal-modal-prompt {
          color: rgba(255, 255, 255, 0.5);
        }

        .terminal-modal-close {
          width: 20px;
          height: 20px;
          cursor: pointer;
          opacity: 0.5;
          transition: opacity 0.2s ease;
          position: relative;
          flex-shrink: 0;
        }

        .terminal-modal-close:hover {
          opacity: 1;
        }

        .terminal-modal-close::before,
        .terminal-modal-close::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 14px;
          height: 1px;
          background: rgba(255, 255, 255, 0.8);
        }

        .terminal-modal-close::before {
          transform: translate(-50%, -50%) rotate(45deg);
        }

        .terminal-modal-close::after {
          transform: translate(-50%, -50%) rotate(-45deg);
        }

        .terminal-modal-body {
          padding: 20px;
        }

        .terminal-option {
          display: flex;
          align-items: center;
          gap: 4px;
          color: rgba(255, 255, 255, 0.6);
          font-size: 14px;
          cursor: pointer;
          padding: 10px 12px;
          border-left: 2px solid transparent;
          transition: all 0.2s ease;
          user-select: none;
          margin-bottom: 4px;
        }

        .terminal-option:hover {
          color: rgba(255, 255, 255, 0.9);
          background: rgba(255, 255, 255, 0.03);
          border-left-color: rgba(255, 255, 255, 0.5);
        }

        .terminal-option:active {
          background: rgba(255, 255, 255, 0.05);
        }

        .terminal-option-bracket {
          color: rgba(255, 255, 255, 0.3);
          font-size: 13px;
        }

        .terminal-option-key {
          color: rgba(255, 255, 255, 0.7);
          font-weight: 700;
          min-width: 12px;
          text-align: center;
        }

        .terminal-option-text {
          flex: 1;
        }

        .terminal-option-detail {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.4);
        }

        .terminal-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
          margin: 12px 0;
        }

        .terminal-status {
          margin-top: 16px;
          padding: 12px;
          background: rgba(74, 222, 128, 0.05);
          border: 1px solid rgba(74, 222, 128, 0.3);
          color: rgba(74, 222, 128, 0.9);
          font-size: 13px;
          display: none;
          font-family: 'Roboto Mono', monospace;
        }

        .terminal-status.visible {
          display: block;
        }

        .terminal-status.error {
          background: rgba(239, 68, 68, 0.05);
          border-color: rgba(239, 68, 68, 0.3);
          color: rgba(239, 68, 68, 0.9);
        }

        .terminal-status::before {
          content: '> ';
          color: rgba(255, 255, 255, 0.5);
        }

        /* Theme Menu - Terminal Style */
        #hud-theme-menu {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 0;
          background: #070809;
          border: 1px solid rgba(255, 255, 255, 0.2);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
          min-width: 500px;
          max-width: 90vw;
          z-index: 1000;
          font-family: 'Roboto Mono', monospace;
        }

        #hud-theme-menu.visible {
          opacity: 1;
          pointer-events: auto;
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

          #hud-footer > div {
            width: 100%;
          }

          #hud-logo {
            font-size: 16px;
          }

          #hud-stats-bar {
            gap: 16px;
            font-size: 14px;
            flex-wrap: wrap;
          }

          .stat-item .stat-label {
            font-size: 12px;
          }

          #hud-controls {
            gap: 12px;
            font-size: 13px;
            flex-wrap: wrap;
            justify-content: flex-start;
          }

          .control-item {
            font-size: 13px;
          }

          .hud-action-buttons {
            gap: 12px;
            justify-content: flex-start;
          }

          .hud-action-btn {
            font-size: 13px;
          }

          #hud-links {
            gap: 16px;
            font-size: 13px;
            justify-content: flex-start;
          }

          #hud-info-panel {
            min-width: 90%;
            padding: 24px;
          }

          #hud-capture-menu,
          #hud-theme-menu {
            min-width: 90%;
          }

          .terminal-option {
            font-size: 13px;
            padding: 12px;
          }

          .terminal-option-detail {
            font-size: 11px;
          }
        }

        /* Mobile - Move header to bottom */
        @media (max-width: 468px) {
          #hud-header {
            top: auto;
            bottom: 40px;
            animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
          }

          #hud-footer {
            padding: 10px 12px;
            gap: 8px;
          }

          #hud-controls {
            display: none;
          }

          #hud-logo {
            font-size: 24px;
          }

          .hud-action-buttons {
            gap: 10px;
          }

          .hud-action-btn {
            font-size: 12px;
          }

          #hud-links {
            gap: 12px;
            font-size: 12px;
          }

          #hud-links a::before {
            display: none;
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
        <div class="stat-item music-control" id="music-control" title="Toggle Music (${this.isMac ? '⌥M' : 'M'})">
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
          <span class="control-key">${this.isMac ? '⌥ H' : 'H'}</span>
          <span>Help</span>
        </div>
        ${
          this.hasBGM
            ? `
        <div class="control-item">
          <span class="control-key">${this.isMac ? '⌥ M' : 'M'}</span>
          <span>Music</span>
        </div>
        `
            : ''
        }
        <div class="control-item">
          <span class="control-key">${this.isMac ? '⌥ R' : 'R'}</span>
          <span>Auto-Rotate</span>
        </div>
      </div>
      <div style="display: flex; gap: 20px; align-items: center;">
        <div class="hud-action-buttons">
          <button class="hud-action-btn" id="hud-rotate-btn" title="Toggle Auto-Rotate (${this.isMac ? '⌥R' : 'R'})">
            <span id="rotate-btn-text">stop rotate</span>
          </button>
          <button class="hud-action-btn" id="hud-capture-btn" title="Capture Image (C)">
            <span>capture</span>
          </button>
          <button class="hud-action-btn" id="hud-theme-btn" title="Theme Manager (T)">
            <span>theme</span>
          </button>
        </div>
        <div id="hud-links">
          <a href="https://github.com/SahilK-027/Digital-Brain" target="_blank" rel="noopener">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
          </a>
          <a href="https://x.com/SahilK027" target="_blank" rel="noopener">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </a>
        </div>
      </div>
    `;
    this.container.appendChild(footer);

    // Setup button click handlers
    const rotateBtn = document.getElementById('hud-rotate-btn');
    const captureBtn = document.getElementById('hud-capture-btn');
    const themeBtn = document.getElementById('hud-theme-btn');

    rotateBtn?.addEventListener('click', () => this.toggleAutoRotate());
    captureBtn?.addEventListener('click', () => this.toggleCaptureMenu());
    themeBtn?.addEventListener('click', () => this.toggleThemeMenu());

    // Initialize auto-rotate button text (auto-rotate is enabled by default)
    this.updateAutoRotateUI(true);

    // Info Panel
    const infoPanel = document.createElement('div');
    infoPanel.id = 'hud-info-panel';
    infoPanel.innerHTML = `
      <div class="info-panel-header">
        <div class="info-panel-title">
          <span class="info-panel-prompt">$</span>
          <span>help</span>
        </div>
        <div class="info-close"></div>
      </div>
      <div class="info-panel-body">
        <div class="info-section">
          <div class="info-section-title">controls</div>
          <div class="info-row">
            <span class="info-row-label">rotate</span>
            <span>left click + drag</span>
          </div>
          <div class="info-row">
            <span class="info-row-label">zoom</span>
            <span>scroll wheel</span>
          </div>
          <div class="info-row">
            <span class="info-row-label">pan</span>
            <span>right click + drag</span>
          </div>
        </div>

        <div class="info-section">
          <div class="info-section-title">credits</div>
          <div class="info-row">
            <span class="info-row-label">model</span>
            <a href="https://skfb.ly/AFry" target="_blank" rel="noopener">brain areas by versal</a>
          </div>
          <div class="info-row">
            <span class="info-row-label">license</span>
            <span>cc attribution</span>
          </div>
        </div>
      </div>
    `;
    this.container.appendChild(infoPanel);
    this.infoPanel = infoPanel;

    // Capture Menu - Terminal Style
    const captureMenu = document.createElement('div');
    captureMenu.id = 'hud-capture-menu';
    captureMenu.innerHTML = `
      <div class="terminal-modal-header">
        <div class="terminal-modal-title">
          <span class="terminal-modal-prompt">$</span>
          <span>capture_image</span>
        </div>
        <div class="terminal-modal-close"></div>
      </div>
      <div class="terminal-modal-body">
        <div class="terminal-option" data-action="capture-4k-png">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">1</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">4K PNG wallpaper</span>
        </div>
        <div class="terminal-option" data-action="capture-4k-jpg">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">2</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">4K JPG wallpaper</span>
        </div>
        <div class="terminal-option" data-action="capture-hd-png">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">3</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">HD PNG</span>
        </div>
        <div class="terminal-status" id="capture-status"></div>
      </div>
    `;
    this.container.appendChild(captureMenu);
    this.captureMenu = captureMenu;
    this.captureStatus = document.getElementById('capture-status');

    // Theme Menu - Terminal Style
    const themeMenu = document.createElement('div');
    themeMenu.id = 'hud-theme-menu';
    themeMenu.innerHTML = `
      <div class="terminal-modal-header">
        <div class="terminal-modal-title">
          <span class="terminal-modal-prompt">$</span>
          <span>theme_manager</span>
        </div>
        <div class="terminal-modal-close"></div>
      </div>
      <div class="terminal-modal-body">
        <div class="terminal-option" data-action="save-theme">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">1</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">save current theme</span>
          <span class="terminal-option-detail">to browser</span>
        </div>
        <div class="terminal-option" data-action="load-theme">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">2</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">load theme file</span>
          <span class="terminal-option-detail">from disk</span>
        </div>
        <div class="terminal-option" data-action="export-theme">
          <span class="terminal-option-bracket">[</span>
          <span class="terminal-option-key">3</span>
          <span class="terminal-option-bracket">]</span>
          <span class="terminal-option-text">export theme</span>
          <span class="terminal-option-detail">as JSON</span>
        </div>
        <div class="terminal-status" id="theme-status"></div>
      </div>
    `;
    this.container.appendChild(themeMenu);
    this.themeMenu = themeMenu;
    this.themeStatus = document.getElementById('theme-status');
  }

  setupEventListeners() {
    // Platform-specific keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // H or Alt+H for Help/Info (Alt only on Mac)
      const isHelpKey = this.isMac 
        ? (e.altKey && (e.key === 'h' || e.key === 'H' || e.code === 'KeyH'))
        : (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'h' || e.key === 'H'));
      
      if (isHelpKey) {
        e.preventDefault();
        this.toggleInfo();
        return;
      }
      
      // M or Alt+M for Music (Alt only on Mac)
      const isMusicKey = this.isMac
        ? (e.altKey && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM'))
        : (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'm' || e.key === 'M'));
      
      if (isMusicKey && this.hasBGM) {
        e.preventDefault();
        this.toggleMusic();
        return;
      }
      
      // R or Alt+R for Auto-Rotate (Alt only on Mac)
      const isRotateKey = this.isMac
        ? (e.altKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR'))
        : (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'r' || e.key === 'R'));
      
      if (isRotateKey) {
        e.preventDefault();
        this.toggleAutoRotate();
        return;
      }
      
      // C for Capture
      if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'c' || e.key === 'C')) {
        this.toggleCaptureMenu();
      }
      
      // T for Theme
      if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 't' || e.key === 'T')) {
        this.toggleThemeMenu();
      }
      
      // Escape to close all
      if (e.key === 'Escape') {
        this.hideInfo();
        this.hideCaptureMenu();
        this.hideThemeMenu();
      }
    });

    // Listen for auto-rotate toggle events
    window.addEventListener('autoRotateToggled', (e) => {
      this.updateAutoRotateUI(e.detail.enabled);
    });

    // Close button for info panel
    const closeBtn = this.infoPanel.querySelector('.info-close');
    closeBtn?.addEventListener('click', () => this.hideInfo());

    // Click outside to close info panel
    this.infoPanel.addEventListener('click', (e) => {
      if (e.target === this.infoPanel) {
        this.hideInfo();
      }
    });

    // Close button for capture menu
    const captureCloseBtn = this.captureMenu.querySelector(
      '.terminal-modal-close',
    );
    captureCloseBtn?.addEventListener('click', () => this.hideCaptureMenu());

    // Click outside to close capture menu
    this.captureMenu.addEventListener('click', (e) => {
      if (e.target === this.captureMenu) {
        this.hideCaptureMenu();
      }
    });

    // Close button for theme menu
    const themeCloseBtn = this.themeMenu.querySelector('.terminal-modal-close');
    themeCloseBtn?.addEventListener('click', () => this.hideThemeMenu());

    // Click outside to close theme menu
    this.themeMenu.addEventListener('click', (e) => {
      if (e.target === this.themeMenu) {
        this.hideThemeMenu();
      }
    });

    // Capture and theme menu buttons
    this.setupCaptureButtons();
    this.setupThemeButtons();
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

  toggleAutoRotate() {
    const game = Game.getInstance();
    if (game && game.camera) {
      const isEnabled = game.camera.toggleAutoRotate();
      this.updateAutoRotateUI(isEnabled);
    }
  }

  updateAutoRotateUI(isEnabled) {
    const rotateBtn = document.getElementById('hud-rotate-btn');
    const rotateBtnText = document.getElementById('rotate-btn-text');
    
    if (rotateBtn && rotateBtnText) {
      rotateBtnText.textContent = isEnabled ? 'stop rotate' : 'start rotate';
    }
  }

  toggleInfo() {
    this.isInfoVisible = !this.isInfoVisible;
    if (this.isInfoVisible) {
      this.infoPanel.classList.add('visible');
      this.hideCaptureMenu();
      this.hideThemeMenu();
    } else {
      this.infoPanel.classList.remove('visible');
    }
  }

  hideInfo() {
    this.isInfoVisible = false;
    this.infoPanel.classList.remove('visible');
  }

  toggleCaptureMenu() {
    this.isCaptureMenuVisible = !this.isCaptureMenuVisible;
    if (this.isCaptureMenuVisible) {
      this.captureMenu.classList.add('visible');
      this.hideInfo();
      this.hideThemeMenu();
    } else {
      this.captureMenu.classList.remove('visible');
    }
  }

  hideCaptureMenu() {
    this.isCaptureMenuVisible = false;
    this.captureMenu.classList.remove('visible');
  }

  toggleThemeMenu() {
    this.isThemeMenuVisible = !this.isThemeMenuVisible;
    if (this.isThemeMenuVisible) {
      this.themeMenu.classList.add('visible');
      this.hideInfo();
      this.hideCaptureMenu();
    } else {
      this.themeMenu.classList.remove('visible');
    }
  }

  hideThemeMenu() {
    this.isThemeMenuVisible = false;
    this.themeMenu.classList.remove('visible');
  }

  setupCaptureButtons() {
    const options = this.captureMenu.querySelectorAll('.terminal-option');

    options.forEach((option) => {
      option.addEventListener('click', async () => {
        const action = option.getAttribute('data-action');
        await this.handleCaptureAction(action);
      });
    });

    // Keyboard shortcuts for options
    document.addEventListener('keydown', (e) => {
      if (!this.isCaptureMenuVisible) return;

      if (e.key === '1') {
        this.handleCaptureAction('capture-4k-png');
      } else if (e.key === '2') {
        this.handleCaptureAction('capture-4k-jpg');
      } else if (e.key === '3') {
        this.handleCaptureAction('capture-hd-png');
      }
    });
  }

  setupThemeButtons() {
    const options = this.themeMenu.querySelectorAll('.terminal-option');

    options.forEach((option) => {
      option.addEventListener('click', async () => {
        const action = option.getAttribute('data-action');
        await this.handleThemeAction(action);
      });
    });

    // Keyboard shortcuts for options
    document.addEventListener('keydown', (e) => {
      if (!this.isThemeMenuVisible) return;

      if (e.key === '1') {
        this.handleThemeAction('save-theme');
      } else if (e.key === '2') {
        this.handleThemeAction('load-theme');
      } else if (e.key === '3') {
        this.handleThemeAction('export-theme');
      }
    });
  }

  async handleCaptureAction(action) {
    // Dynamically import CaptureManager
    const { default: CaptureManager } =
      await import('../Utils/CaptureManager.class.js');
    const captureManager = CaptureManager.getInstance();

    this.showCaptureStatus('processing...', false);

    try {
      switch (action) {
        case 'capture-4k-png':
          await captureManager.downloadImage('png', 0.95, '4k');
          this.showCaptureStatus('4k png wallpaper saved', false);
          break;

        case 'capture-4k-jpg':
          await captureManager.downloadImage('jpg', 0.95, '4k');
          this.showCaptureStatus('4k jpg wallpaper saved', false);
          break;

        case 'capture-hd-png':
          await captureManager.downloadImage('png', 0.95, 'hd');
          this.showCaptureStatus('hd png saved', false);
          break;

        default:
          this.showCaptureStatus('unknown action', true);
      }

      // Hide status after 3 seconds
      setTimeout(() => {
        this.hideCaptureStatus();
      }, 3000);
    } catch (error) {
      console.error('Capture action failed:', error);
      this.showCaptureStatus('operation failed', true);
      setTimeout(() => {
        this.hideCaptureStatus();
      }, 3000);
    }
  }

  async handleThemeAction(action) {
    // Dynamically import CaptureManager
    const { default: CaptureManager } =
      await import('../Utils/CaptureManager.class.js');
    const captureManager = CaptureManager.getInstance();

    this.showThemeStatus('processing...', false);

    try {
      switch (action) {
        case 'save-theme':
          const success = captureManager.saveThemeToStorage('default');
          if (success) {
            // Log what was saved for debugging
            const theme = captureManager.exportTheme();
            console.log('Theme saved:', theme);
            this.showThemeStatus('theme saved to browser', false);
          } else {
            this.showThemeStatus('failed to save theme', true);
          }
          break;

        case 'load-theme':
          try {
            await captureManager.loadThemeFromFile();
            this.showThemeStatus('theme loaded successfully', false);
          } catch (error) {
            this.showThemeStatus('failed to load theme', true);
          }
          break;

        case 'export-theme':
          captureManager.downloadTheme();
          this.showThemeStatus('theme exported', false);
          break;

        default:
          this.showThemeStatus('unknown action', true);
      }

      // Hide status after 3 seconds
      setTimeout(() => {
        this.hideThemeStatus();
      }, 3000);
    } catch (error) {
      console.error('Theme action failed:', error);
      this.showThemeStatus('operation failed', true);
      setTimeout(() => {
        this.hideThemeStatus();
      }, 3000);
    }
  }

  showCaptureStatus(message, isError = false) {
    this.captureStatus.textContent = message;
    this.captureStatus.classList.add('visible');
    if (isError) {
      this.captureStatus.classList.add('error');
    } else {
      this.captureStatus.classList.remove('error');
    }
  }

  hideCaptureStatus() {
    this.captureStatus.classList.remove('visible');
  }

  showThemeStatus(message, isError = false) {
    this.themeStatus.textContent = message;
    this.themeStatus.classList.add('visible');
    if (isError) {
      this.themeStatus.classList.add('error');
    } else {
      this.themeStatus.classList.remove('error');
    }
  }

  hideThemeStatus() {
    this.themeStatus.classList.remove('visible');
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
