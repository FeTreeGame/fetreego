import { toggles } from './state.js';
import { startBGM, stopBGM, isBGMPlaying } from './bgm.js';
import { playSFX } from './sound.js';

export function createControls(container) {
  const defs = [
    { id: 'grid-toggle', label: '#', toggle: 'grid', onToggle: (v) => {
      document.querySelectorAll('.grid-group').forEach(g => g.classList.toggle('grid-hidden', !v));
    }},
    { id: 'particle-toggle', label: '*', toggle: 'particles' },
    { id: 'lerp-toggle', label: '~', toggle: 'lerp' },
  ];

  defs.forEach(({ id, label, toggle, onToggle }) => {
    const btn = document.createElement('button');
    btn.id = id;
    btn.className = 'toggle-btn active';
    btn.textContent = label;
    container.appendChild(btn);

    btn.addEventListener('click', () => {
      playSFX('toggle');
      toggles[toggle] = !toggles[toggle];
      btn.classList.toggle('active', toggles[toggle]);
      if (onToggle) onToggle(toggles[toggle]);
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
}
