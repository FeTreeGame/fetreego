import { stamps, constellations } from './stamps.js';
import { collected, interaction } from './state.js';
import { updateDots } from './map.js';
import { jumpToConstellation } from './camera.js';
import { showPanel } from './panel.js';
import { playSFX } from './sound.js';

const svgNS = 'http://www.w3.org/2000/svg';

let collectionOverlay;
let collectionView = null;

export function createCollection(container) {
  const btn = document.createElement('button');
  btn.id = 'collection-btn';
  btn.textContent = '☆';
  container.appendChild(btn);

  collectionOverlay = document.createElement('div');
  collectionOverlay.id = 'collection-overlay';
  collectionOverlay.style.display = 'none';
  container.appendChild(collectionOverlay);

  btn.addEventListener('click', () => {
    playSFX('collectionOpen');
    collectionView = null;
    buildCollection(container);
    collectionOverlay.style.display = '';
  });
}

function buildCollection(appContainer) {
  collectionOverlay.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'collection-header';

  if (collectionView !== null) {
    const backBtn = document.createElement('button');
    backBtn.className = 'collection-back';
    backBtn.textContent = '←';
    backBtn.addEventListener('click', () => { playSFX('collectionClose'); collectionView = null; buildCollection(appContainer); });
    header.appendChild(backBtn);
  }

  const title = document.createElement('span');
  title.className = 'collection-title';
  if (collectionView === null) {
    title.textContent = `${collected.size} / ${stamps.length}`;
  } else {
    const c = constellations[collectionView];
    const done = c.stamps.every(i => collected.has(stamps[i].id));
    title.textContent = done ? c.name : '???';
  }
  header.appendChild(title);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'collection-close';
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => { playSFX('collectionClose'); collectionOverlay.style.display = 'none'; collectionView = null; });
  header.appendChild(closeBtn);
  collectionOverlay.appendChild(header);

  const content = document.createElement('div');
  content.className = 'collection-content';

  if (collectionView === null) {
    buildConstellationList(content, appContainer);
  } else {
    buildStampList(content, appContainer);
  }

  collectionOverlay.appendChild(content);
}

function buildConstellationList(content, appContainer) {
  constellations.forEach((c, ci) => {
    const item = document.createElement('div');
    item.className = 'collection-item collection-item--constellation';
    const completed = c.stamps.every(i => collected.has(stamps[i].id));
    const progress = c.stamps.filter(i => collected.has(stamps[i].id)).length;

    if (completed) item.classList.add('collection-item--done');

    const points = c.stamps.map(i => ({ x: stamps[i].x, y: stamps[i].y, done: collected.has(stamps[i].id) }));
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));
    const pad = 60;

    const preview = document.createElementNS(svgNS, 'svg');
    preview.setAttribute('class', 'collection-preview');
    preview.setAttribute('viewBox', `${minX - pad} ${minY - pad} ${(maxX - minX) + pad * 2} ${(maxY - minY) + pad * 2}`);

    c.lines.forEach(([a, b]) => {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', stamps[a].x); line.setAttribute('y1', stamps[a].y);
      line.setAttribute('x2', stamps[b].x); line.setAttribute('y2', stamps[b].y);
      line.setAttribute('stroke', completed ? '#ffd700' : 'rgba(100, 140, 200, 0.2)');
      line.setAttribute('stroke-width', completed ? '8' : '6');
      line.setAttribute('stroke-linecap', 'round');
      preview.appendChild(line);
    });

    points.forEach((p) => {
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', p.x);
      dot.setAttribute('cy', p.y);
      dot.setAttribute('r', '20');
      dot.setAttribute('fill', p.done ? '#4ade80' : 'rgba(100, 140, 200, 0.3)');
      preview.appendChild(dot);
    });

    item.appendChild(preview);

    const name = document.createElement('div');
    name.className = 'collection-item-name';
    name.textContent = completed ? c.name : '???';
    item.appendChild(name);

    const prog = document.createElement('div');
    prog.className = 'collection-item-progress';
    prog.textContent = `${progress} / ${c.stamps.length}`;
    item.appendChild(prog);

    item.addEventListener('click', () => {
      playSFX('click');
      collectionView = ci;
      jumpToConstellation(c);
      buildCollection(appContainer);
    });

    content.appendChild(item);
  });
}

function buildStampList(content, appContainer) {
  const c = constellations[collectionView];
  const list = document.createElement('div');
  list.className = 'collection-stamp-list';

  c.stamps.forEach((si) => {
    const s = stamps[si];
    const item = document.createElement('div');
    item.className = 'collection-stamp';
    const done = collected.has(s.id);

    if (done) {
      item.classList.add('collection-stamp--done');
      const clue = document.createElement('div');
      clue.className = 'collection-stamp-clue';
      clue.textContent = s.clue;
      item.appendChild(clue);

      const ts = collected.get(s.id);
      if (ts) {
        const dateEl = document.createElement('div');
        dateEl.className = 'collection-stamp-date';
        const d = new Date(ts);
        dateEl.textContent = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });
        item.appendChild(dateEl);
      }
    } else {
      item.classList.add('collection-stamp--locked');
      const lock = document.createElement('div');
      lock.className = 'collection-stamp-lock';
      lock.textContent = '?';
      item.appendChild(lock);
    }

    item.addEventListener('click', () => {
      interaction.activeStamp = si;
      updateDots(interaction.activeStamp);
      showPanel(appContainer);
    });

    list.appendChild(item);
  });

  content.appendChild(list);
}
