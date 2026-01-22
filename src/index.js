import Game from './Game/Game.class';
import ResourceLoader from './Game/Utils/ResourceLoader.class';
import AudioManager from './Game/Utils/AudioManager.class';
import ASSETS from './Config/assets.js';

const isDebugMode =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('mode') === 'debug';

const progressBar = document.getElementById('bar');
const progressPercent = document.getElementById('progress-percent');
const progressText = document.getElementById('progress-text');
const currentStatus = document.getElementById('current-status');
const loaderContainer = document.getElementById('loader-container');
const resources = new ResourceLoader(ASSETS);

resources.on('progress', ({ id, itemsLoaded, itemsTotal, percent }) => {
  const adjustedPercent = percent * 0.5;
  progressBar.style.width = `${adjustedPercent.toFixed(1)}%`;
  progressPercent.textContent = `${adjustedPercent.toFixed(0).padStart(3, '0')}%`;
  progressText.textContent = 'LOADING';
  currentStatus.textContent = `loading assets [${itemsLoaded}/${itemsTotal}]`;
  if (isDebugMode) {
    console.log(
      `Loaded asset: "${id}" (${itemsLoaded}/${itemsTotal} — ${adjustedPercent.toFixed(
        1
      )}%)`
    );
  }
});

const addTerminalLine = (text) => {
  const terminalOutput = document.getElementById('terminal-output');
  const currentLine = terminalOutput.querySelector('.terminal-line:last-child');
  
  if (currentLine) {
    const cursor = currentLine.querySelector('.terminal-cursor');
    if (cursor) cursor.remove();
    currentLine.classList.add('dim');
  }
  
  const newLine = document.createElement('div');
  newLine.className = 'terminal-line';
  newLine.innerHTML = `<span class="terminal-prompt">></span><span id="current-status">${text}</span><span class="terminal-cursor"></span>`;
  terminalOutput.appendChild(newLine);
};

resources.on('error', ({ id, url, itemsLoaded, itemsTotal }) => {
  console.error(
    `❌ Failed to load item named "${id}" at "${url}" (${itemsLoaded}/${itemsTotal} so far)`
  );
});

resources.on('loaded', async () => {
  if (isDebugMode) {
    if (Object.keys(resources.items).length) {
      console.log('✅ All assets are loaded. Initializing game…!');
    } else {
      console.log('☑️ No asset to load. Initializing game…!');
    }
  }

  progressBar.style.width = '50%';
  progressPercent.textContent = '050%';
  progressText.textContent = 'INITIALIZING';
  addTerminalLine('building neural pathways...');

  const game = new Game(document.getElementById('three'), resources, isDebugMode);
  
  let lastProgress = 50;
  let lastPhase = '';
  
  await game.initialize((samplingProgress) => {
    const overallProgress = 50 + (samplingProgress * 0.5);
    lastProgress = overallProgress;
    progressBar.style.width = `${overallProgress.toFixed(1)}%`;
    progressPercent.textContent = `${overallProgress.toFixed(0).padStart(3, '0')}%`;
    progressText.textContent = 'INITIALIZING';
    
    let phase = '';
    if (samplingProgress < 80) {
      phase = 'sampling';
      if (lastPhase !== phase) {
        addTerminalLine('initializing post-processing...');
        lastPhase = phase;
      }
    } else if (samplingProgress < 95) {
      phase = 'generating';
      if (lastPhase !== phase) {
        addTerminalLine('initializing particle system...');
        lastPhase = phase;
      }
    } else {
      phase = 'finalizing';
      if (lastPhase !== phase) {
        addTerminalLine('finalizing scene...');
        lastPhase = phase;
      }
    }
  });

  const animateToComplete = async () => {
    const startProgress = lastProgress;
    const duration = 400;
    const startTime = Date.now();
    
    return new Promise(resolve => {
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentProgress = startProgress + (100 - startProgress) * eased;
        
        progressBar.style.width = `${currentProgress.toFixed(1)}%`;
        progressPercent.textContent = `${currentProgress.toFixed(0).padStart(3, '0')}%`;
        progressText.textContent = 'COMPLETE';
        
        if (progress === 1) {
          addTerminalLine('system ready...! 🍻');
        }
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          resolve();
        }
      };
      animate();
    });
  };
  
  await animateToComplete();
  
  if (isDebugMode) {
    console.log('✅ Game fully initialized and ready!');
  }

  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Check if BGM is available
  const hasBGM = !!resources.items.bgm;
  
  // Add music selection to terminal
  addTerminalLine('');
  if (hasBGM) {
    addTerminalLine('audio input required...');
  }
  
  await new Promise(resolve => setTimeout(resolve, 300));
  
  // Show music options in terminal
  showMusicOptions(hasBGM);
});

function showMusicOptions(hasBGM) {
  const terminalOutput = document.getElementById('terminal-output');
  
  // Remove cursor from last line
  const currentLine = terminalOutput.querySelector('.terminal-line:last-child');
  if (currentLine) {
    const cursor = currentLine.querySelector('.terminal-cursor');
    if (cursor) cursor.remove();
    currentLine.classList.add('dim');
  }
  
  // Add prompt line
  const promptLine = document.createElement('div');
  promptLine.className = 'terminal-line';
  promptLine.innerHTML = `<span class="terminal-prompt">></span><span>select experience mode:</span>`;
  terminalOutput.appendChild(promptLine);
  
  // Add options
  const optionsContainer = document.createElement('div');
  optionsContainer.id = 'music-options';
  optionsContainer.innerHTML = `
    <div class="music-option ${hasBGM ? 'selected' : 'disabled'}" data-value="with">
      <span class="option-bracket">[</span><span class="option-key">1</span><span class="option-bracket">]</span>
      <span class="option-text">explore with music</span>
      ${!hasBGM ? '<span class="option-note">(no audio file)</span>' : ''}
    </div>
    <div class="music-option ${!hasBGM ? 'selected' : ''}" data-value="without">
      <span class="option-bracket">[</span><span class="option-key">2</span><span class="option-bracket">]</span>
      <span class="option-text">explore without music</span>
    </div>
  `;
  terminalOutput.appendChild(optionsContainer);
  
  let selectedIndex = hasBGM ? 0 : 1;
  const options = optionsContainer.querySelectorAll('.music-option:not(.disabled)');
  
  const updateSelection = (index) => {
    options.forEach((opt, i) => {
      if (i === index) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });
  };
  
  const selectOption = () => {
    const selected = options[selectedIndex];
    const value = selected.getAttribute('data-value');
    
    // Keep options visible but disable interaction
    options.forEach((opt, i) => {
      if (i !== selectedIndex) {
        opt.style.opacity = '0.3';
      }
    });
    
    // Add selection to terminal
    const selectionLine = document.createElement('div');
    selectionLine.className = 'terminal-line';
    selectionLine.innerHTML = `<span class="terminal-prompt">></span><span>launching ${value === 'with' ? 'with' : 'without'} audio...</span>`;
    terminalOutput.appendChild(selectionLine);
    
    // Start experience
    setTimeout(() => {
      const audioManager = AudioManager.getInstance();
      const withMusic = value === 'with' && hasBGM;
      
      if (withMusic) {
        audioManager.fadeIn(2000);
      }
      
      // Update HUD music status
      const game = Game.getInstance();
      if (game && game.hud) {
        game.hud.setMusicPlaying(withMusic);
      }
      
      // Hide loader and show canvas
      const canvas = document.getElementById('three');
      loaderContainer.style.opacity = '0';
      canvas.style.opacity = '1';
      
      setTimeout(() => {
        loaderContainer.style.display = 'none';
      }, 1000);
    }, 500);
  };
  
  // Keyboard controls
  const keyHandler = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      selectedIndex = Math.max(0, selectedIndex - 1);
      updateSelection(selectedIndex);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      selectedIndex = Math.min(options.length - 1, selectedIndex + 1);
      updateSelection(selectedIndex);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      document.removeEventListener('keydown', keyHandler);
      selectOption();
    } else if (e.key === '1' && hasBGM) {
      e.preventDefault();
      selectedIndex = 0;
      updateSelection(selectedIndex);
      document.removeEventListener('keydown', keyHandler);
      selectOption();
    } else if (e.key === '2') {
      e.preventDefault();
      selectedIndex = hasBGM ? 1 : 0;
      updateSelection(selectedIndex);
      document.removeEventListener('keydown', keyHandler);
      selectOption();
    }
  };
  
  document.addEventListener('keydown', keyHandler);
  
  // Click handlers
  options.forEach((option, index) => {
    option.addEventListener('click', () => {
      selectedIndex = index;
      updateSelection(selectedIndex);
      document.removeEventListener('keydown', keyHandler);
      selectOption();
    });
  });
}

