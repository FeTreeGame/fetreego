import { stamps, constellations, getConstellationBBox } from './stamps.js';
import { MAP_W, MAP_H, GRID_SPACING, collected, camera, focus, interaction, cinematic } from './state.js';
import { playSFX } from './sound.js';

const svgNS = 'http://www.w3.org/2000/svg';

function starPath(cx, cy, r) {
  const a = r, b = r * 0.35;
  return `M${cx},${cy - a}L${cx + b},${cy}L${cx},${cy + a}L${cx - b},${cy}ZM${cx - a},${cy}L${cx},${cy - b}L${cx + a},${cy}L${cx},${cy + b}Z`;
}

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
  s.setAttribute('overflow', 'visible');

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
let bboxRects = [];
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

  // Bounding boxes (4:3 ratio, shared with camera jump)
  constellations.forEach((c, ci) => {
    const bb = getConstellationBBox(c);
    const x = bb.x;
    const y = bb.y;
    const w = bb.w;
    const h = bb.h;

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

    bboxRects.push({ rect, dupRect, x: bb.x, y: bb.y, w: bb.w, h: bb.h, bboxRadius: bb.radius, constellation: c, inside: false, glowGroups: null, glowDupGroups: null });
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
      hit.addEventListener('mouseenter', () => { if (focus.constellation) playSFX('hover'); });
      targetSvg.appendChild(hit);

      const star = document.createElementNS(svgNS, 'path');
      star.setAttribute('d', starPath(s.x, s.y, 10));
      star.setAttribute('class', 'stamp-dot-visual');
      star.style.pointerEvents = 'none';
      targetSvg.appendChild(star);
      return { el: star, x: s.x, y: s.y };
    });
  }

  dotElements = createDots(svg);
  dupDotElements = createDots(dupSvg);
}

export function updateDots(activeStamp) {
  dotElements.forEach((dot, i) => {
    const s = stamps[i];
    const done = collected.has(s.id);
    const active = activeStamp === i;
    const r = 17;
    dot.el.setAttribute('d', starPath(dot.x, dot.y, r));
    const color = done ? 'rgba(255, 240, 140, 0.95)' : active ? 'rgba(180, 190, 210, 0.9)' : 'rgba(140, 150, 170, 0.4)';
    dot.el.setAttribute('fill', color);
    dot.el.setAttribute('stroke', 'none');
    dot.el.setAttribute('class', `stamp-dot-visual${done ? ' stamp-dot--done' : ' stamp-dot--undone'}`);
  });
  dupDotElements.forEach((dot, i) => {
    const s = stamps[i];
    const done = collected.has(s.id);
    const r = 17;
    dot.el.setAttribute('d', starPath(dot.x, dot.y, r));
    const color = done ? 'rgba(255, 240, 140, 0.95)' : 'rgba(140, 150, 170, 0.4)';
    dot.el.setAttribute('fill', color);
    dot.el.setAttribute('stroke', 'none');
    dot.el.setAttribute('class', `stamp-dot-visual${done ? ' stamp-dot--done' : ' stamp-dot--undone'}`);
  });
}

let selectedDot = null;
let hoveredDot = null;

export function selectStamp(index, bounce = false) {
  deselectStamp();
  const dot = dotElements[index];
  const dup = dupDotElements[index];
  if (dot) {
    dot.el.classList.add('stamp-selected');
    if (bounce) {
      dot.el.classList.add('stamp-selected-bounce');
      dot.el.addEventListener('animationend', () => dot.el.classList.remove('stamp-selected-bounce'), { once: true });
    }
  }
  if (dup) {
    dup.el.classList.add('stamp-selected');
    if (bounce) {
      dup.el.classList.add('stamp-selected-bounce');
      dup.el.addEventListener('animationend', () => dup.el.classList.remove('stamp-selected-bounce'), { once: true });
    }
  }
  selectedDot = index;
}

export function deselectStamp() {
  if (selectedDot !== null) {
    const dot = dotElements[selectedDot];
    const dup = dupDotElements[selectedDot];
    if (dot) dot.el.classList.remove('stamp-selected', 'stamp-selected-bounce');
    if (dup) dup.el.classList.remove('stamp-selected', 'stamp-selected-bounce');
    selectedDot = null;
  }
}

export function hoverStamp(index) {
  unhoverStamp();
  if (index === selectedDot) return;
  const dot = dotElements[index];
  const dup = dupDotElements[index];
  if (dot) dot.el.classList.add('stamp-selected');
  if (dup) dup.el.classList.add('stamp-selected');
  hoveredDot = index;
}

export function unhoverStamp() {
  if (hoveredDot !== null && hoveredDot !== selectedDot) {
    const dot = dotElements[hoveredDot];
    const dup = dupDotElements[hoveredDot];
    if (dot) dot.el.classList.remove('stamp-selected');
    if (dup) dup.el.classList.remove('stamp-selected');
  }
  hoveredDot = null;
}

export function buildConstellation(c, animate = true) {
  if (builtConstellations.has(c.id)) return;
  builtConstellations.add(c.id);
  constellationGroup.style.display = '';

  const g = document.createElementNS(svgNS, 'g');
  g.setAttribute('data-constellation', c.id);
  if (!animate) g.classList.add('constellation--fadein');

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
        art.style.opacity = getComputedStyle(document.documentElement).getPropertyValue('--art-opacity').trim();
        art.classList.add('constellation-art--breathing');
      }, { once: true });
    }
    g.appendChild(art);
  }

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

export function hideBBoxes() {
  bboxRects.forEach(e => {
    e.rect.style.display = 'none';
    e.dupRect.style.display = 'none';
  });
}

export function showBBoxes() {
  bboxRects.forEach(e => {
    e.rect.style.display = '';
    e.dupRect.style.display = '';
  });
}

export function resetConstellations() {
  builtConstellations.clear();
  constellationGroup.querySelectorAll('g[data-constellation]').forEach(g => g.remove());
  const dupConst = dupSvg.querySelector('.constellation');
  if (dupConst) dupConst.querySelectorAll('g[data-constellation]').forEach(g => g.remove());
}

export function clearHoverGlow(clickedBBox) {
  if (clickedBBox) {
    const ci = parseInt(clickedBBox.dataset.constellation);
    const entry = bboxRects.find(e => e.constellation === constellations[ci]);
    if (entry) {
      entry.rect._hoverLocked = true;
      entry.dupRect._hoverLocked = true;
      setBBoxGlow(entry, false);
    }
  }
}

const PROXIMITY_SCALE = 1.3;

function setBBoxGlow(entry, on, side = 'both') {
  const c = entry.constellation;
  const done = c.stamps.every(i => collected.has(stamps[i].id));
  const cls = done ? 'stamp-dot--hover-glow' : 'stamp-dot--hover-glow-cold';
  const doPrimary = side === 'both' || side === 'primary';
  const doDup = side === 'both' || side === 'dup';
  c.stamps.forEach(si => {
    if (doPrimary) dotElements[si]?.el.classList.toggle(cls, on);
    if (doDup) dupDotElements[si]?.el.classList.toggle(cls, on);
  });
  if (!entry.glowGroups) entry.glowGroups = svg.querySelectorAll(`g[data-constellation="${c.id}"]`);
  if (!entry.glowDupGroups) entry.glowDupGroups = mapLayerDup.querySelectorAll(`g[data-constellation="${c.id}"]`);
  if (doPrimary) entry.glowGroups.forEach(g => g.classList.toggle('constellation--hover-glow', on));
  if (doDup) entry.glowDupGroups.forEach(g => g.classList.toggle('constellation--hover-glow', on));
}

export function updateBBoxProximity(screenX, screenY) {
  if (focus.constellation || cinematic.active) return;
  const scaledW = MAP_W * camera.scale;
  const renderX = ((camera.panX % scaledW) + scaledW) % scaledW - scaledW;

  bboxRects.forEach(entry => {
    const { rect, dupRect, x, y, w, h, bboxRadius } = entry;
    const cx = (x + w / 2) * camera.scale + renderX;
    const cy = (y + h / 2) * camera.scale + camera.panY;
    const threshold = bboxRadius * camera.scale * PROXIMITY_SCALE;

    const dx = screenX - cx;
    const dy = screenY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    rect.classList.toggle('constellation-bbox--near', dist < threshold);

    const cx2 = cx + scaledW;
    const dx2 = screenX - cx2;
    const dist2 = Math.sqrt(dx2 * dx2 + dy * dy);
    dupRect.classList.toggle('constellation-bbox--near', dist2 < threshold);

    // bbox rect 기준 point-in-rect 판정
    const sx = renderX + x * camera.scale;
    const sy = camera.panY + y * camera.scale;
    const sw = w * camera.scale;
    const sh = h * camera.scale;
    const inPrimary = screenX >= sx && screenX <= sx + sw && screenY >= sy && screenY <= sy + sh;
    const inDup = screenX >= sx + scaledW && screenX <= sx + scaledW + sw && screenY >= sy && screenY <= sy + sh;
    const now = inPrimary || inDup;

    const side = inPrimary ? 'primary' : inDup ? 'dup' : null;

    if (now !== entry.inside) {
      entry.inside = now;
      if (now && !rect._hoverLocked && !dupRect._hoverLocked) {
        setBBoxGlow(entry, true, side);
      } else if (!now) {
        rect._hoverLocked = false;
        dupRect._hoverLocked = false;
        setBBoxGlow(entry, false);
      }
    }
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
  const artOpacity = getComputedStyle(document.documentElement).getPropertyValue('--art-opacity').trim();
  document.querySelectorAll('.constellation-art').forEach(el => {
    if (constellationVisible) {
      requestAnimationFrame(() => {
        el.style.transition = 'opacity 0.5s';
        el.style.opacity = artOpacity;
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

export function enterFocus(c) {
  focus.constellation = c;
  document.body.classList.add('focus-active');
  const ci = constellations.indexOf(c);
  const focusStamps = new Set(c.stamps);

  dotElements.forEach((dot, i) => {
    if (focusStamps.has(i)) {
      dot.el.classList.add('stamp-enter-bounce');
      dot.el.addEventListener('animationend', () => dot.el.classList.remove('stamp-enter-bounce'), { once: true });
    } else {
      dot.el.classList.add('focus-dimmed');
    }
  });
  dupDotElements.forEach((dot, i) => {
    if (focusStamps.has(i)) {
      dot.el.classList.add('stamp-enter-bounce');
      dot.el.addEventListener('animationend', () => dot.el.classList.remove('stamp-enter-bounce'), { once: true });
    } else {
      dot.el.classList.add('focus-dimmed');
    }
  });

  bboxRects.forEach((entry, i) => {
    entry.rect.style.display = 'none';
    entry.dupRect.style.display = 'none';
    if (i !== ci) {
      entry.rect.classList.add('focus-dimmed');
      entry.dupRect.classList.add('focus-dimmed');
    }
  });

  svg.querySelectorAll('g[data-constellation]').forEach(g => {
    const match = g.dataset.constellation === c.id;
    g.classList.toggle('focus-dimmed', !match);
    if (match) g.classList.add('constellation--hover-glow');
  });
  dupSvg.querySelectorAll('g[data-constellation]').forEach(g => {
    const match = g.dataset.constellation === c.id;
    g.classList.toggle('focus-dimmed', !match);
    if (match) g.classList.add('constellation--hover-glow');
  });
}

export function exitFocus() {
  focus.constellation = null;
  document.body.classList.remove('focus-active');
  bboxRects.forEach(e => {
    e.rect.style.display = '';
    e.dupRect.style.display = '';
  });
  document.querySelectorAll('.focus-dimmed').forEach(el => {
    el.classList.remove('focus-dimmed');
  });
  document.querySelectorAll('.constellation--hover-glow').forEach(el => {
    el.classList.remove('constellation--hover-glow');
  });
}
