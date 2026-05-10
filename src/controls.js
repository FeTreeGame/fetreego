import { toggles } from './state.js';

export function createControls(container) {
  // Grid toggle
  const gridToggle = document.createElement('button');
  gridToggle.id = 'grid-toggle';
  gridToggle.textContent = '#';
  gridToggle.className = 'active';
  container.appendChild(gridToggle);

  gridToggle.addEventListener('click', () => {
    toggles.grid = !toggles.grid;
    document.querySelectorAll('.grid-group').forEach(g => {
      g.classList.toggle('grid-hidden', !toggles.grid);
    });
    gridToggle.classList.toggle('active', toggles.grid);
  });

  // Particle toggle
  const particleToggle = document.createElement('button');
  particleToggle.id = 'particle-toggle';
  particleToggle.textContent = '*';
  particleToggle.className = 'active';
  container.appendChild(particleToggle);

  particleToggle.addEventListener('click', () => {
    toggles.particles = !toggles.particles;
    particleToggle.classList.toggle('active', toggles.particles);
  });

  // Lerp toggle
  const lerpToggle = document.createElement('button');
  lerpToggle.id = 'lerp-toggle';
  lerpToggle.textContent = '~';
  lerpToggle.className = 'active';
  container.appendChild(lerpToggle);

  lerpToggle.addEventListener('click', () => {
    toggles.lerp = !toggles.lerp;
    lerpToggle.classList.toggle('active', toggles.lerp);
  });
}
