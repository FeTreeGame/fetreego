export function createStars(container) {
  const el = document.createElement('div');
  el.id = 'stars';
  for (let i = 0; i < 200; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random();
    if (size < 0.6) star.classList.add('star--sm');
    else if (size < 0.85) star.classList.add('star--md');
    else star.classList.add('star--lg');
    if (Math.random() < 0.3) {
      star.classList.add('star--twinkle');
      star.style.animationDelay = (Math.random() * 5) + 's';
      star.style.animationDuration = (2 + Math.random() * 3) + 's';
    }
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 100 + '%';
    el.appendChild(star);
  }
  container.appendChild(el);
}
