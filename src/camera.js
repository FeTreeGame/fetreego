import { stamps } from './stamps.js';
import { camera, toggles, MAP_W } from './state.js';
import { applyTransform, normalizePanX } from './map.js';
import { playSFX } from './sound.js';

function getMinScale() {
  return window.innerWidth / MAP_W;
}

window.addEventListener('resize', () => {
  const min = getMinScale();
  if (camera.scale < min) {
    camera.scale = min;
    applyTransform();
  }
});

let lerpAnim = null;

export function isLerping() {
  return lerpAnim !== null;
}

function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function jumpToConstellation(c, clickedBBox, cinematic) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const padding = 100;

  const xs = c.stamps.map(i => stamps[i].x);
  const ys = c.stamps.map(i => stamps[i].y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const bw = (maxX - minX) || 1;
  const bh = (maxY - minY) || 1;

  const visibleH = cinematic ? vh * 0.76 : vh;
  const targetScale = Math.max(getMinScale(), Math.min(
    (vw - padding * 2) / bw,
    (visibleH - padding * 2) / bh,
    3
  ));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const targetY = vh / 2 - cy * targetScale;

  let targetX;
  if (clickedBBox) {
    // Use the actual screen position of the clicked bbox to determine which copy
    const rect = clickedBBox.getBoundingClientRect();
    const bboxMapX = (rect.left + rect.width / 2 - camera.panX) / camera.scale;
    // bboxMapX tells us which wrap copy was clicked (may be > MAP_W for dup)
    // Round to nearest copy of cx
    const offset = Math.round((bboxMapX - cx) / MAP_W) * MAP_W;
    targetX = vw / 2 - (cx + offset) * targetScale;
  } else {
    // Auto: single deterministic target via circular distance.
    // Tiebreaker: left (primary) wins when equidistant.
    const viewCenterMapX = (vw / 2 - camera.panX) / camera.scale;
    let dx = cx - viewCenterMapX;
    // Normalize to [-MAP_W/2, MAP_W/2) — left-biased tiebreaker
    while (dx >= MAP_W / 2) dx -= MAP_W;
    while (dx < -MAP_W / 2) dx += MAP_W;
    const targetMapX = viewCenterMapX + dx;
    targetX = vw / 2 - targetMapX * targetScale;
  }

  if (!toggles.lerp) {
    camera.panX = targetX;
    camera.panY = targetY;
    camera.scale = targetScale;
    applyTransform();
    normalizePanX();
    return;
  }

  if (lerpAnim) cancelAnimationFrame(lerpAnim);
  const startX = camera.panX;
  const startY = camera.panY;
  const startScale = camera.scale;
  const startTime = performance.now();
  const duration = 800;

  function step(now) {
    const t = Math.min((now - startTime) / duration, 1);
    const e = ease(t);
    camera.panX = startX + (targetX - startX) * e;
    camera.panY = startY + (targetY - startY) * e;
    camera.scale = startScale + (targetScale - startScale) * e;
    applyTransform();
    if (t < 1) {
      lerpAnim = requestAnimationFrame(step);
    } else {
      lerpAnim = null;
      normalizePanX();
    }
  }

  lerpAnim = requestAnimationFrame(step);
}

// Inertia
let velocityX = 0;
let velocityY = 0;
let lastMoveTime = 0;
let inertiaAnim = null;

export function onDragStart(e) {
  velocityX = 0;
  velocityY = 0;
  if (inertiaAnim) { cancelAnimationFrame(inertiaAnim); inertiaAnim = null; }
  lastMoveTime = performance.now();
}

export function onDragMove(e) {
  const now = performance.now();
  const dt = now - lastMoveTime;
  const newPanX = camera._dragStartPanX + (e.clientX - camera._dragStartX);
  const newPanY = camera._dragStartPanY + (e.clientY - camera._dragStartY);
  if (dt > 0) {
    velocityX = (newPanX - camera.panX) / dt * 16;
    velocityY = (newPanY - camera.panY) / dt * 16;
  }
  camera.panX = newPanX;
  camera.panY = newPanY;
  lastMoveTime = now;
  applyTransform();
}

export function onDragEnd() {
  if (!toggles.lerp || (Math.abs(velocityX) < 0.5 && Math.abs(velocityY) < 0.5)) {
    normalizePanX();
    return;
  }

  function inertiaStep() {
    velocityX *= 0.95;
    velocityY *= 0.95;
    camera.panX += velocityX;
    camera.panY += velocityY;
    applyTransform();
    if (Math.abs(velocityX) > 0.3 || Math.abs(velocityY) > 0.3) {
      inertiaAnim = requestAnimationFrame(inertiaStep);
    } else {
      inertiaAnim = null;
      normalizePanX();
    }
  }
  inertiaAnim = requestAnimationFrame(inertiaStep);
}

let lastZoomSfx = 0;

export function onWheel(e) {
  e.preventDefault();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = vw / 2;
  const cy = vh / 2;

  const prevScale = camera.scale;
  camera.scale = Math.max(getMinScale(), Math.min(3, camera.scale * (e.deltaY > 0 ? 0.9 : 1.1)));

  camera.panX = cx - (cx - camera.panX) * (camera.scale / prevScale);
  camera.panY = cy - (cy - camera.panY) * (camera.scale / prevScale);

  applyTransform();

  const now = Date.now();
  if (now - lastZoomSfx > 120) {
    playSFX('zoom');
    lastZoomSfx = now;
  }
}
