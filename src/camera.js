import { stamps, getConstellationBBox } from './stamps.js';
import { camera, toggles, MAP_W, focus } from './state.js';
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
  if (focus.constellation) {
    jumpToConstellation(focus.constellation, null, false, true);
  }
});

let lerpAnim = null;

export function isLerping() {
  return lerpAnim !== null;
}

function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// --- Viewport alignment presets ---
// region: viewport fraction available for bbox fit (left, top, width, height)
// anchor sits at center of region
const ALIGN = {
  center:    { left: 0, top: 0, width: 1, height: 1 },
  leftFit:   { left: 0, top: 0, width: 0.65, height: 1 },
};

let currentAlign = 'leftFit';

export function setAlign(name) {
  if (ALIGN[name]) currentAlign = name;
}

export function getAlign() {
  return currentAlign;
}

export function jumpToConstellation(c, clickedBBox, cinematic, instant) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const letterboxH = cinematic ? vh * 0.12 : 0;
  const effectiveVh = vh - letterboxH * 2;
  const bb = getConstellationBBox(c);
  const region = ALIGN[currentAlign];
  const regionW = vw * region.width;
  const regionH = effectiveVh * region.height;
  const ax = vw * region.left + regionW / 2;
  const ay = vh * region.top + (effectiveVh * region.height) / 2 + letterboxH;

  const targetScale = Math.max(getMinScale(), Math.min(
    regionW / bb.w,
    regionH / bb.h,
    3
  ));
  const cx = bb.cx;
  const cy = bb.cy;
  const targetY = ay - cy * targetScale;

  let targetX;
  if (clickedBBox) {
    const rect = clickedBBox.getBoundingClientRect();
    const bboxMapX = (rect.left + rect.width / 2 - camera.panX) / camera.scale;
    const offset = Math.round((bboxMapX - cx) / MAP_W) * MAP_W;
    targetX = ax - (cx + offset) * targetScale;
  } else {
    const viewCenterMapX = (ax - camera.panX) / camera.scale;
    let dx = cx - viewCenterMapX;
    while (dx >= MAP_W / 2) dx -= MAP_W;
    while (dx < -MAP_W / 2) dx += MAP_W;
    const targetMapX = viewCenterMapX + dx;
    targetX = ax - targetMapX * targetScale;
  }

  if (instant) {
    camera.panX = targetX;
    camera.panY = targetY;
    camera.scale = targetScale;
    applyTransform();
    normalizePanX();
  } else {
    lerpTo(targetX, targetY, targetScale);
  }
}

let savedViewport = null;

export function clearSavedViewport() {
  savedViewport = null;
}

export function saveViewport() {
  const vw = window.innerWidth;
  const region = ALIGN[currentAlign];
  const ax = vw * region.left + vw * region.width / 2;
  const mapX = (ax - camera.panX) / camera.scale;
  savedViewport = { mapX, panY: camera.panY, scale: camera.scale };
}

export function restoreViewport() {
  if (!savedViewport) return;
  const { mapX: savedMapX, panY: targetY, scale: targetScale } = savedViewport;
  savedViewport = null;

  const vw = window.innerWidth;
  const region = ALIGN[currentAlign];
  const ax = vw * region.left + vw * region.width / 2;

  const currentMapX = (ax - camera.panX) / camera.scale;
  let dx = savedMapX - currentMapX;
  while (dx >= MAP_W / 2) dx -= MAP_W;
  while (dx < -MAP_W / 2) dx += MAP_W;
  const targetMapX = currentMapX + dx;
  const targetX = ax - targetMapX * targetScale;

  lerpTo(targetX, targetY, targetScale);
}

function lerpTo(targetX, targetY, targetScale) {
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
  camera.scale = Math.max(getMinScale(), Math.min(2, camera.scale * (e.deltaY > 0 ? 0.9 : 1.1)));

  camera.panX = cx - (cx - camera.panX) * (camera.scale / prevScale);
  camera.panY = cy - (cy - camera.panY) * (camera.scale / prevScale);

  applyTransform();

  const now = Date.now();
  if (now - lastZoomSfx > 120) {
    playSFX('zoom');
    lastZoomSfx = now;
  }
}
