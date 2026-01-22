export default class MusicMenu {
  constructor(onSelect, hasBGM = true) {
    this.onSelect = onSelect;
    this.hasBGM = hasBGM;
    this.container = null;
    this.selectedIndex = hasBGM ? 0 : 1; // Default to "without music" if no BGM
    this.options = [
      { label: 'Explore with Music', value: true, disabled: !hasBGM },
      { label: 'Explore without Music', value: false }
    ];
    this.isVisible = false;
    this.init();
  }

  init() {
    this.createContainer();
    this.setupEventListeners();
  }

  createContainer() {
    this.container = document.createElement('div');
    this.container.id = 'music-menu-container';
    this.container.innerHTML = `
      <style>
        #music-menu-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.95);
          z-index: 10002;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.5s ease;
          font-family: 'Roboto Mono', monospace;
        }

        #music-menu-container.visible {
          opacity: 1;
          pointer-events: auto;
        }

        #music-menu {
          max-width: 500px;
          width: 90%;
          padding: 40px;
          background: rgba(0, 0, 0, 0.8);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 8px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        }

        #music-menu-title {
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 32px;
          text-align: center;
        }

        #music-menu-options {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .music-option {
          padding: 16px 24px;
          background: rgba(255, 255, 255, 0.05);
          border: 2px solid rgba(255, 255, 255, 0.1);
          border-radius: 4px;
          color: rgba(255, 255, 255, 0.6);
          font-size: 16px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: center;
          position: relative;
          overflow: hidden;
        }

        .music-option::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          width: 4px;
          height: 100%;
          background: rgba(255, 255, 255, 0.8);
          transform: scaleY(0);
          transition: transform 0.2s ease;
        }

        .music-option:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.3);
          color: rgba(255, 255, 255, 0.9);
        }

        .music-option.selected {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.5);
          color: rgba(255, 255, 255, 1);
        }

        .music-option.selected::before {
          transform: scaleY(1);
        }

        .music-option.disabled {
          opacity: 0.4;
          cursor: not-allowed;
          pointer-events: none;
        }

        .music-option.disabled::after {
          content: ' (No music file)';
          font-size: 12px;
          color: rgba(255, 255, 255, 0.3);
        }

        #music-menu-hint {
          margin-top: 24px;
          text-align: center;
          font-size: 14px;
          color: rgba(255, 255, 255, 0.4);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .hint-line {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .hint-key {
          padding: 2px 8px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 3px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.6);
          font-weight: 700;
        }

        @media (max-width: 768px) {
          #music-menu {
            padding: 32px 24px;
          }

          #music-menu-title {
            font-size: 18px;
            margin-bottom: 24px;
          }

          .music-option {
            padding: 14px 20px;
            font-size: 15px;
          }

          #music-menu-hint {
            font-size: 13px;
          }
        }

        @media (max-width: 480px) {
          #music-menu {
            padding: 24px 20px;
          }

          #music-menu-title {
            font-size: 16px;
            margin-bottom: 20px;
          }

          .music-option {
            padding: 12px 16px;
            font-size: 14px;
          }

          #music-menu-hint {
            font-size: 12px;
            margin-top: 16px;
          }
        }
      </style>
      <div id="music-menu">
        <div id="music-menu-title">Choose Your Experience</div>
        <div id="music-menu-options">
          ${this.options.map((option, index) => `
            <div class="music-option ${index === this.selectedIndex ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}" data-index="${index}">
              ${option.label}
            </div>
          `).join('')}
        </div>
        <div id="music-menu-hint">
          <div class="hint-line">
            <span class="hint-key">↑</span>
            <span class="hint-key">↓</span>
            <span>Navigate</span>
          </div>
          <div class="hint-line">
            <span class="hint-key">Enter</span>
            <span>Select</span>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(this.container);
  }

  setupEventListeners() {
    // Click handlers
    const optionElements = this.container.querySelectorAll('.music-option');
    optionElements.forEach((element, index) => {
      element.addEventListener('click', () => {
        if (this.options[index].disabled) return;
        this.selectOption(index);
        this.confirm();
      });

      element.addEventListener('mouseenter', () => {
        if (this.options[index].disabled) return;
        this.selectOption(index);
      });
    });

    // Keyboard handlers
    this.keydownHandler = (e) => {
      if (!this.isVisible) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          this.navigateUp();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          this.navigateDown();
          break;
        case 'Enter':
          e.preventDefault();
          this.confirm();
          break;
      }
    };

    document.addEventListener('keydown', this.keydownHandler);
  }

  navigateUp() {
    let newIndex = this.selectedIndex - 1;
    while (newIndex >= 0 && this.options[newIndex].disabled) {
      newIndex--;
    }
    if (newIndex >= 0) {
      this.selectOption(newIndex);
    }
  }

  navigateDown() {
    let newIndex = this.selectedIndex + 1;
    while (newIndex < this.options.length && this.options[newIndex].disabled) {
      newIndex++;
    }
    if (newIndex < this.options.length) {
      this.selectOption(newIndex);
    }
  }

  selectOption(index) {
    this.selectedIndex = index;
    const optionElements = this.container.querySelectorAll('.music-option');
    optionElements.forEach((element, i) => {
      if (i === index) {
        element.classList.add('selected');
      } else {
        element.classList.remove('selected');
      }
    });
  }

  confirm() {
    const selectedOption = this.options[this.selectedIndex];
    if (this.onSelect) {
      this.onSelect(selectedOption.value);
    }
    this.hide();
  }

  show() {
    this.isVisible = true;
    this.container.classList.add('visible');
  }

  hide() {
    this.isVisible = false;
    this.container.classList.remove('visible');
    setTimeout(() => {
      this.destroy();
    }, 500);
  }

  destroy() {
    document.removeEventListener('keydown', this.keydownHandler);
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}
