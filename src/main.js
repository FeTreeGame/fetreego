import { camera, interaction, collected, saveCollected, cinematic, focus } from './state.js';
import { stamps, constellations } from './stamps.js';
import { createMap, mapContainer, updateDots, applyTransform, checkConstellation, restoreConstellations, onTransform, clearHoverGlow, updateBBoxProximity, enterFocus, exitFocus, selectStamp, deselectStamp } from './map.js';
import { onDragStart, onDragMove, onDragEnd, onWheel, jumpToConstellation, isLerping, saveViewport, restoreViewport } from './camera.js';
import { createCounter, updateCount, removePanel, playConstellationCinematic, showFocusPanel, removeFocusPanel, showFocusHint, setFocusExitCallback, playFocusCinematic } from './panel.js';
import { createCollection } from './collection.js';
import { createParticles } from './particles.js';
import { createControls, showExitButton, hideExitButton } from './controls.js';
import { playSFX } from './sound.js';
import { initDebug, updateDebug } from './debug.js';

const app = document.getElementById('app');

// --- Build UI ---
createMap(app);
initDebug();
onTransform(updateDebug);
createControls(app);
createCounter(app);
createCollection(app);
createParticles(app);

// --- Events ---
let pointerDownTarget = null;

mapContainer.addEventListener('pointerdown', (e) => {
  if (cinematic.active || isLerping()) return;
  pointerDownTarget = e.target;
  const dot = e.target.closest('.stamp-dot');
  if (dot) {
    if (!focus.constellation) return;
    interaction.activeStamp = parseInt(dot.dataset.index);
    updateDots(interaction.activeStamp);
    selectStamp(interaction.activeStamp, true);
    showFocusHint(interaction.activeStamp);
    return;
  }
  if (e.target.closest('#panel')) return;

  playSFX('mouseDown');
  camera._dragStartX = e.clientX;
  camera._dragStartY = e.clientY;
  if (focus.constellation) return;
  interaction.isDragging = true;
  camera._dragStartPanX = camera.panX;
  camera._dragStartPanY = camera.panY;
  onDragStart(e);
  mapContainer.setPointerCapture(e.pointerId);
});

mapContainer.addEventListener('pointermove', (e) => {
  updateBBoxProximity(e.clientX, e.clientY);
  if (cinematic.active || isLerping() || !interaction.isDragging) return;
  onDragMove(e);
});

mapContainer.addEventListener('pointerup', (e) => {
  if (cinematic.active || isLerping()) { interaction.isDragging = false; return; }
  const dx = e.clientX - (camera._dragStartX || e.clientX);
  const dy = e.clientY - (camera._dragStartY || e.clientY);
  const wasClick = Math.abs(dx) + Math.abs(dy) <= 10;

  if (wasClick && pointerDownTarget) {
    const bbox = pointerDownTarget.closest('.constellation-bbox');
    if (bbox) {
      playSFX('bboxClick');
      clearHoverGlow(bbox);
      const ci = parseInt(bbox.dataset.constellation);
      const c = constellations[ci];
      saveViewport();
      jumpToConstellation(c, bbox);
      enterFocus(c);
      showFocusPanel(app, c);
      const doExit = () => {
        removeFocusPanel();
        removePanel(true);
        interaction.activeStamp = null;
        updateDots(interaction.activeStamp);
        deselectStamp();
        exitFocus();
        restoreViewport();
        hideExitButton();
        setFocusExitCallback(null);
      };
      setFocusExitCallback(doExit);
      showExitButton(doExit);
    } else if (!pointerDownTarget.closest('.stamp-dot') && !pointerDownTarget.closest('#focus-panel')) {
      interaction.activeStamp = null;
      updateDots(interaction.activeStamp);
      deselectStamp();
      removePanel();
    }
  }

  if (interaction.isDragging && !wasClick) playSFX('mouseUp');
  interaction.isDragging = false;
  onDragEnd();
  pointerDownTarget = null;
});

mapContainer.addEventListener('wheel', (e) => {
  if (cinematic.active || isLerping() || focus.constellation) { e.preventDefault(); return; }
  onWheel(e);
}, { passive: false });


// --- Debug keys ---
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;

  // T: fill all stamps of focused constellation
  if (e.key === 't' || e.key === 'T') {
    if (!focus.constellation) return;
    const c = focus.constellation;
    c.stamps.forEach(i => {
      if (!collected.has(stamps[i].id)) collected.set(stamps[i].id, Date.now());
    });
    saveCollected();
    updateDots(interaction.activeStamp);
    updateCount();
    const completedConst = checkConstellation();
    if (completedConst) { playSFX('constellation'); playFocusCinematic(completedConst, app); }
    return;
  }

  // 1/2/3: complete constellation instantly (outside focus)
  const idx = parseInt(e.key) - 1;
  if (idx < 0 || idx >= constellations.length) return;
  const c = constellations[idx];
  c.stamps.forEach(i => {
    if (!collected.has(stamps[i].id)) collected.set(stamps[i].id, Date.now());
  });
  saveCollected();
  updateDots(interaction.activeStamp);
  updateCount();
  const completedConst = checkConstellation();
  if (completedConst) { playSFX('constellation'); playConstellationCinematic(completedConst, app); }
});

// --- Init ---
applyTransform();
updateDots(interaction.activeStamp);
updateCount();
restoreConstellations();
