import { stamps, constellations } from './stamps.js';
import { MAP_W, MAP_H, camera } from './state.js';
import { mapLayer, mapLayerDup, svg } from './map.js';

const svgNS = 'http://www.w3.org/2000/svg';
const COLORS = ['#ff6b6b', '#4ecdc4', '#ffe66d'];

let centers = [];
let elements = [];
let visible = false;
let initialized = false;

export function initDebug() {
  const dupSvg = mapLayerDup.querySelector('svg');
  const BB_PAD = 80;

  // Wrap boundary
  const boundary = document.createElementNS(svgNS, 'line');
  boundary.setAttribute('x1', MAP_W);
  boundary.setAttribute('y1', 0);
  boundary.setAttribute('x2', MAP_W);
  boundary.setAttribute('y2', MAP_H);
  boundary.setAttribute('stroke', 'rgba(255, 80, 80, 0.4)');
  boundary.setAttribute('stroke-width', '2');
  boundary.setAttribute('stroke-dasharray', '12 8');
  svg.appendChild(boundary);
  elements.push(boundary);

  const boundaryDup = boundary.cloneNode();
  boundaryDup.setAttribute('x1', 0);
  boundaryDup.setAttribute('x2', 0);
  dupSvg.appendChild(boundaryDup);
  elements.push(boundaryDup);

  // Per-constellation debug overlays
  constellations.forEach((c, ci) => {
    const xs = c.stamps.map(i => stamps[i].x);
    const ys = c.stamps.map(i => stamps[i].y);
    const x = Math.min(...xs) - BB_PAD;
    const y = Math.min(...ys) - BB_PAD;
    const w = Math.max(...xs) - Math.min(...xs) + BB_PAD * 2;
    const h = Math.max(...ys) - Math.min(...ys) + BB_PAD * 2;
    const centerX = x + w / 2;
    const centerY = y + h / 2;
    const color = COLORS[ci % COLORS.length];

    const debugRect = document.createElementNS(svgNS, 'rect');
    debugRect.setAttribute('x', x);
    debugRect.setAttribute('y', y);
    debugRect.setAttribute('width', w);
    debugRect.setAttribute('height', h);
    debugRect.setAttribute('fill', 'none');
    debugRect.setAttribute('stroke', color);
    debugRect.setAttribute('stroke-width', '2');
    debugRect.setAttribute('stroke-dasharray', '8 4');
    debugRect.setAttribute('opacity', '0.7');
    debugRect.style.pointerEvents = 'none';
    svg.appendChild(debugRect);
    elements.push(debugRect);

    const debugDup = debugRect.cloneNode();
    dupSvg.appendChild(debugDup);
    elements.push(debugDup);

    const center = document.createElementNS(svgNS, 'circle');
    center.setAttribute('cx', centerX);
    center.setAttribute('cy', centerY);
    center.setAttribute('r', '8');
    center.setAttribute('fill', color);
    center.setAttribute('opacity', '0.9');
    center.style.pointerEvents = 'none';
    svg.appendChild(center);

    const centerDup = center.cloneNode();
    dupSvg.appendChild(centerDup);

    centers.push({ primary: center, dup: centerDup, mapX: centerX });
    elements.push(center, centerDup);
  });

  initialized = true;
  setDebugVisible(false);
}

export function toggleDebug() {
  if (!initialized) return;
  setDebugVisible(!visible);
}

export function isDebugVisible() {
  return visible;
}

function setDebugVisible(v) {
  visible = v;
  // Debug elements
  for (const el of elements) el.style.display = v ? '' : 'none';
  // Grid
  document.querySelectorAll('.grid-group').forEach(g => g.classList.toggle('grid-hidden', !v));
}

export function updateDebug() {
  if (!visible) return;
  const scaledW = MAP_W * camera.scale;
  const vw = window.innerWidth;
  const renderX = ((camera.panX % scaledW) + scaledW) % scaledW - scaledW;

  for (const dc of centers) {
    const primaryScreenX = renderX + dc.mapX * camera.scale;
    const dupScreenX = primaryScreenX + scaledW;
    const primaryInView = primaryScreenX >= 0 && primaryScreenX <= vw;
    const dupInView = dupScreenX >= 0 && dupScreenX <= vw;

    if (primaryInView && dupInView) {
      if (primaryScreenX <= dupScreenX) {
        dc.primary.style.display = '';
        dc.dup.style.display = 'none';
      } else {
        dc.primary.style.display = 'none';
        dc.dup.style.display = '';
      }
    } else if (primaryInView) {
      dc.primary.style.display = '';
      dc.dup.style.display = 'none';
    } else if (dupInView) {
      dc.primary.style.display = 'none';
      dc.dup.style.display = '';
    } else {
      const primaryDist = Math.min(Math.abs(primaryScreenX), Math.abs(primaryScreenX - vw));
      const dupDist = Math.min(Math.abs(dupScreenX), Math.abs(dupScreenX - vw));
      if (primaryDist <= dupDist) {
        dc.primary.style.display = '';
        dc.dup.style.display = 'none';
      } else {
        dc.primary.style.display = 'none';
        dc.dup.style.display = '';
      }
    }
  }
}
