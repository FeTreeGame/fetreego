import { toggles } from './state.js';

const particles = [];
let mouseX = 0;
let mouseY = 0;

export function createParticles(container) {
  const canvas = document.createElement('canvas');
  canvas.id = 'particle-canvas';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!toggles.particles) return;
    for (let i = 0; i < 2; i++) {
      particles.push({
        x: mouseX,
        y: mouseY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        life: 1,
        size: Math.random() * 1.5 + 0.5,
      });
    }
  });

  function animate() {
    if (particles.length === 0) {
      requestAnimationFrame(animate);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.012;
      if (p.life <= 0) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${p.life * 0.5})`;
      ctx.fill();
      particles[alive++] = p;
    }
    particles.length = alive;
    requestAnimationFrame(animate);
  }
  animate();
}
