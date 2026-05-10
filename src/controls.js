import { toggles } from './state.js';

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
      toggles[toggle] = !toggles[toggle];
      btn.classList.toggle('active', toggles[toggle]);
      if (onToggle) onToggle(toggles[toggle]);
    });
  });
}
