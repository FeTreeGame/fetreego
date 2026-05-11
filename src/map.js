import { stamps, constellations } from './stamps.js';
import { MAP_W, MAP_H, GRID_SPACING, collected, camera } from './state.js';
import { playSFX } from './sound.js';

const svgNS = 'http://www.w3.org/2000/svg';

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function createMapSVG() {
  const s = document.createElementNS(svgNS, 'svg');
  s.setAttribute('width', MAP_W);
  s.setAttribute('height', MAP_H);
  s.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`);

  // Stars
  const starGroup = document.createElementNS(svgNS, 'g');
  starGroup.style.pointerEvents = 'none';
  const rand = seededRandom(42);
  for (let i = 0; i < 300; i++) {
    const cx = rand() * MAP_W;
    const cy = rand() * MAP_H;
    const size = rand();
    const r = size < 0.6 ? 0.5 : size < 0.85 ? 0.8 : 1.2;
    const baseOpacity = size < 0.6 ? 0.3 : size < 0.85 ? 0.5 : 0.7;

    const star = document.createElementNS(svgNS, 'circle');
    star.setAttribute('cx', cx);
    star.setAttribute('cy', cy);
    star.setAttribute('r', r);
    star.setAttribute('fill', '#fff');
    star.setAttribute('opacity', baseOpacity);
    if (rand() < 0.3) {
      star.classList.add('star--twinkle');
      star.style.animationDelay = (rand() * 5) + 's';
      star.style.animationDuration = (2 + rand() * 3) + 's';
    }
    starGroup.appendChild(star);
  }
  s.appendChild(starGroup);

  // Grid
  const g = document.createElementNS(svgNS, 'g');
  g.setAttribute('class', 'grid-group');
  let d = '';
  for (let x = 0; x <= MAP_W; x += GRID_SPACING) {
    d += `M${x},0V${MAP_H}`;
  }
  for (let y = 0; y <= MAP_H; y += GRID_SPACING) {
    d += `M0,${y}H${MAP_W}`;
  }
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', 'grid-line');
  g.appendChild(path);
  s.appendChild(g);
  return s;
}

export let mapContainer;
export let mapLayer;
export let mapLayerDup;
export let svg;
export let dotElements;
export let dupDotElements;

let dupSvg;
let constellationGroup;
const builtConstellations = new Set();

export function createMap(container) {
  mapContainer = document.createElement('div');
  mapContainer.id = 'map-container';
  container.appendChild(mapContainer);

  mapLayer = document.createElement('div');
  mapLayer.className = 'map-layer';
  mapLayer.appendChild(createMapSVG());
  mapContainer.appendChild(mapLayer);

  mapLayerDup = document.createElement('div');
  mapLayerDup.className = 'map-layer map-layer--dup';
  mapLayerDup.appendChild(createMapSVG());
  mapContainer.appendChild(mapLayerDup);

  svg = mapLayer.querySelector('svg');
  dupSvg = mapLayerDup.querySelector('svg');

  // Glow filter for constellation art
  const defs = document.createElementNS(svgNS, 'defs');
  const filter = document.createElementNS(svgNS, 'filter');
  filter.setAttribute('id', 'art-glow');
  filter.setAttribute('x', '-50%');
  filter.setAttribute('y', '-50%');
  filter.setAttribute('width', '200%');
  filter.setAttribute('height', '200%');
  const blur = document.createElementNS(svgNS, 'feGaussianBlur');
  blur.setAttribute('in', 'SourceGraphic');
  blur.setAttribute('stdDeviation', '4');
  blur.setAttribute('result', 'blur');
  const merge = document.createElementNS(svgNS, 'feMerge');
  const m1 = document.createElementNS(svgNS, 'feMergeNode');
  m1.setAttribute('in', 'blur');
  const m2 = document.createElementNS(svgNS, 'feMergeNode');
  m2.setAttribute('in', 'SourceGraphic');
  merge.appendChild(m1);
  merge.appendChild(m2);
  filter.appendChild(blur);
  filter.appendChild(merge);
  defs.appendChild(filter);

  svg.appendChild(defs);

  // Dup SVG also needs the filter (same ID scoped to its own SVG)
  const dupDefs = defs.cloneNode(true);
  dupSvg.appendChild(dupDefs);

  // Constellation group
  constellationGroup = document.createElementNS(svgNS, 'g');
  constellationGroup.setAttribute('class', 'constellation');
  constellationGroup.style.display = 'none';
  svg.appendChild(constellationGroup);

  // Dup constellation group
  const dupConst = document.createElementNS(svgNS, 'g');
  dupConst.setAttribute('class', 'constellation');
  dupConst.style.display = 'none';
  dupSvg.appendChild(dupConst);

  // Bounding boxes
  const BB_PAD = 80;
  constellations.forEach((c, ci) => {
    const xs = c.stamps.map(i => stamps[i].x);
    const ys = c.stamps.map(i => stamps[i].y);
    const x = Math.min(...xs) - BB_PAD;
    const y = Math.min(...ys) - BB_PAD;
    const w = Math.max(...xs) - Math.min(...xs) + BB_PAD * 2;
    const h = Math.max(...ys) - Math.min(...ys) + BB_PAD * 2;

    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', w);
    rect.setAttribute('height', h);
    rect.setAttribute('class', 'constellation-bbox');
    rect.setAttribute('data-constellation', ci);
    svg.appendChild(rect);

    const dupRect = rect.cloneNode();
    dupSvg.appendChild(dupRect);

  });

  function createDots(targetSvg) {
    return stamps.map((s, i) => {
      const hit = document.createElementNS(svgNS, 'circle');
      hit.setAttribute('cx', s.x);
      hit.setAttribute('cy', s.y);
      hit.setAttribute('r', 20);
      hit.setAttribute('fill', 'transparent');
      hit.setAttribute('class', 'stamp-dot');
      hit.setAttribute('data-index', i);
      hit.addEventListener('mouseenter', () => playSFX('hover'));
      targetSvg.appendChild(hit);

      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', s.x);
      circle.setAttribute('cy', s.y);
      circle.setAttribute('class', 'stamp-dot-visual');
      circle.style.pointerEvents = 'none';
      targetSvg.appendChild(circle);
      return circle;
    });
  }

  dotElements = createDots(svg);
  dupDotElements = createDots(mapLayerDup.querySelector('svg'));
}

export function updateDots(activeStamp) {
  dotElements.forEach((circle, i) => {
    const s = stamps[i];
    const done = collected.has(s.id);
    const active = activeStamp === i;
    circle.setAttribute('r', done ? 14 : active ? 12 : 10);
    circle.setAttribute('fill', done ? '#4ade80' : active ? 'rgba(180, 210, 255, 0.9)' : 'rgba(120, 160, 220, 0.6)');
    circle.setAttribute('stroke', done ? '#86efac' : active ? 'rgba(200, 230, 255, 0.8)' : 'rgba(140, 180, 240, 0.4)');
    circle.setAttribute('stroke-width', done ? 3 : active ? 3 : 2);
    circle.setAttribute('class', `stamp-dot-visual${done ? ' stamp-dot--done' : ''}${active ? ' stamp-dot--active' : ''}`);
  });
  dupDotElements.forEach((circle, i) => {
    const s = stamps[i];
    const done = collected.has(s.id);
    circle.setAttribute('r', done ? 14 : 10);
    circle.setAttribute('fill', done ? '#4ade80' : 'rgba(120, 160, 220, 0.6)');
    circle.setAttribute('stroke', done ? '#86efac' : 'rgba(140, 180, 240, 0.4)');
    circle.setAttribute('stroke-width', done ? 3 : 2);
    circle.setAttribute('class', `stamp-dot-visual${done ? ' stamp-dot--done' : ''}`);
  });
}

export function buildConstellation(c, animate = true) {
  if (builtConstellations.has(c.id)) return;
  builtConstellations.add(c.id);
  constellationGroup.style.display = '';

  const g = document.createElementNS(svgNS, 'g');
  g.setAttribute('data-constellation', c.id);
  if (!animate) g.classList.add('constellation--fadein');

  c.lines.forEach(([a, b]) => {
    const glow = document.createElementNS(svgNS, 'line');
    glow.setAttribute('x1', stamps[a].x); glow.setAttribute('y1', stamps[a].y);
    glow.setAttribute('x2', stamps[b].x); glow.setAttribute('y2', stamps[b].y);
    glow.setAttribute('stroke', 'rgba(150, 200, 255, 0.25)');
    glow.setAttribute('stroke-width', '12');
    glow.setAttribute('stroke-linecap', 'round');
    g.appendChild(glow);

    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', stamps[a].x); line.setAttribute('y1', stamps[a].y);
    line.setAttribute('x2', stamps[b].x); line.setAttribute('y2', stamps[b].y);
    line.setAttribute('stroke', 'rgba(210, 230, 255, 0.9)');
    line.setAttribute('stroke-width', '5');
    line.setAttribute('stroke-linecap', 'round');
    g.appendChild(line);
  });

  if (c.art) {
    const art = document.createElementNS(svgNS, 'path');
    art.setAttribute('class', 'constellation-art');
    art.setAttribute('d', c.art);
    art.setAttribute('fill', 'none');
    art.setAttribute('stroke', 'rgba(140, 200, 255, 0.9)');
    art.setAttribute('stroke-width', '6');
    art.setAttribute('filter', 'url(#art-glow)');
    if (!animate) {
      art.classList.add('constellation-art--breathing');
    } else {
      art.addEventListener('animationend', () => {
        art.classList.remove('constellation-art');
        art.classList.add('constellation-art', 'constellation-art--breathing');
      }, { once: true });
    }
    g.appendChild(art);
  }

  constellationGroup.appendChild(g);

  const dupConst = dupSvg.querySelector('.constellation');
  if (dupConst) {
    dupConst.style.display = '';
    const dupG = g.cloneNode(true);
    if (animate) {
      const dupArt = dupG.querySelector('.constellation-art');
      if (dupArt) {
        dupArt.addEventListener('animationend', () => {
          dupArt.classList.add('constellation-art--breathing');
        }, { once: true });
      }
    }
    dupConst.appendChild(dupG);
  }
}

export function checkConstellation() {
  let completed = null;
  constellations.forEach(c => {
    const allDone = c.stamps.every(i => collected.has(stamps[i].id));
    if (allDone && !builtConstellations.has(c.id)) {
      completed = c;
    }
  });
  return completed;
}

export function restoreConstellations() {
  constellations.forEach(c => {
    const allDone = c.stamps.every(i => collected.has(stamps[i].id));
    if (allDone) buildConstellation(c, false);
  });
}

export function normalizePanX() {
  const scaledW = MAP_W * camera.scale;
  camera.panX = ((camera.panX % scaledW) + scaledW) % scaledW - scaledW;
}

export function applyTransform() {
  const scaledW = MAP_W * camera.scale;
  const scaledH = MAP_H * camera.scale;
  const vh = window.innerHeight;

  const renderX = ((camera.panX % scaledW) + scaledW) % scaledW - scaledW;

  const vMargin = 200;
  camera.panY = Math.min(vMargin, Math.max(vh - scaledH - vMargin, camera.panY));

  mapLayer.style.transform = `translate(${renderX}px,${camera.panY}px) scale(${camera.scale})`;
  mapLayerDup.style.transform = `translate(${renderX + scaledW}px,${camera.panY}px) scale(${camera.scale})`;

  for (const cb of transformCallbacks) cb();
}

const transformCallbacks = [];
export function onTransform(cb) { transformCallbacks.push(cb); }

let constellationVisible = true;

export function toggleConstellation() {
  constellationVisible = !constellationVisible;
  document.querySelectorAll('.constellation-art').forEach(el => {
    if (constellationVisible) {
      requestAnimationFrame(() => {
        el.style.transition = 'opacity 0.5s';
        el.style.opacity = '0.4';
        el.addEventListener('transitionend', () => {
          el.style.transition = '';
          el.style.opacity = '';
          el.style.animation = '';
        }, { once: true });
      });
    } else {
      const current = getComputedStyle(el).opacity;
      el.style.animation = 'none';
      el.style.opacity = current;
      requestAnimationFrame(() => {
        el.style.transition = 'opacity 0.5s';
        el.style.opacity = '0';
      });
    }
  });
}

export function isConstellationVisible() {
  return constellationVisible;
}
