import { toggles } from './state.js';
import { startBGM, stopBGM, isBGMPlaying } from './bgm.js';
import { playSFX } from './sound.js';
import { toggleDebug, isDebugVisible } from './debug.js';
import { toggleConstellation, isConstellationVisible } from './map.js';

let exitBtn = null;
let onExitCallback = null;

export function showExitButton(onExit) {
  onExitCallback = onExit;
  if (exitBtn) exitBtn.style.display = '';
}

export function hideExitButton() {
  onExitCallback = null;
  if (exitBtn) exitBtn.style.display = 'none';
}

export function createControls(container) {
  const defs = [
    { id: 'debug-toggle', label: '#', isActive: () => isDebugVisible(), onToggle: toggleDebug },
    { id: 'constellation-toggle', label: '✦', isActive: () => isConstellationVisible(), onToggle: toggleConstellation, defaultActive: true },
    { id: 'particle-toggle', label: '*', toggle: 'particles' },
    { id: 'lerp-toggle', label: '~', toggle: 'lerp' },
  ];

  defs.forEach(({ id, label, toggle, isActive, onToggle, defaultActive }) => {
    const btn = document.createElement('button');
    btn.id = id;
    btn.className = 'toggle-btn' + (toggle ? (toggles[toggle] ? ' active' : '') : (defaultActive ? ' active' : ''));
    btn.textContent = label;
    container.appendChild(btn);

    btn.addEventListener('click', () => {
      playSFX('toggle');
      if (toggle) {
        toggles[toggle] = !toggles[toggle];
        btn.classList.toggle('active', toggles[toggle]);
      } else if (onToggle) {
        onToggle();
        btn.classList.toggle('active', isActive());
      }
    });
  });

  // BGM toggle
  const bgmBtn = document.createElement('button');
  bgmBtn.id = 'bgm-toggle';
  bgmBtn.className = 'toggle-btn';
  bgmBtn.textContent = '♫';
  container.appendChild(bgmBtn);

  bgmBtn.addEventListener('click', () => {
    playSFX('toggle');
    if (isBGMPlaying()) {
      stopBGM();
      bgmBtn.classList.remove('active');
    } else {
      startBGM(0.4);
      bgmBtn.classList.add('active');
    }
  });

  exitBtn = document.createElement('button');
  exitBtn.id = 'focus-exit';
  exitBtn.className = 'toggle-btn';
  exitBtn.textContent = '×';
  exitBtn.style.display = 'none';
  container.appendChild(exitBtn);

  exitBtn.addEventListener('click', () => {
    playSFX('toggle');
    if (onExitCallback) onExitCallback();
  });
}
