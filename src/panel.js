import { stamps } from './stamps.js';
import { collected, saveCollected, hashAnswer, interaction, cinematic } from './state.js';
import { updateDots, checkConstellation, buildConstellation, selectStamp, deselectStamp, hoverStamp, unhoverStamp, exitFocus, hideBBoxes, showBBoxes } from './map.js';
import { jumpToConstellation, setAlign, clearSavedViewport } from './camera.js';
import { playSFX } from './sound.js';

let countEl = null;
let focusPanelEl = null;

export function createCounter(container) {
  countEl = document.createElement('div');
  countEl.id = 'count';
  container.appendChild(countEl);
}

export function updateCount() {
  countEl.innerHTML = `${collected.size}<span>/${stamps.length}</span>`;
}


let focusHintEl = null;
let focusConstellation = null;

export function showFocusPanel(container, c) {
  removeFocusPanel();
  focusConstellation = c;

  focusPanelEl = document.createElement('div');
  focusPanelEl.id = 'focus-panel';

  const inner = document.createElement('div');
  inner.className = 'focus-inner';

  const allDone = c.stamps.every(i => collected.has(stamps[i].id));
  const nameEl = document.createElement('div');
  nameEl.className = 'focus-name' + (allDone ? ' focus-name--revealed' : '');
  nameEl.textContent = allDone ? c.name : '???';
  inner.appendChild(nameEl);

  focusHintEl = document.createElement('div');
  focusHintEl.className = 'focus-hint';
  inner.appendChild(focusHintEl);

  const stampWrap = document.createElement('div');
  stampWrap.className = 'focus-stamp-wrap';

  const stampList = document.createElement('div');
  stampList.className = 'focus-stamp-list';

  buildFocusStampList(stampList, c);

  stampWrap.appendChild(stampList);
  inner.appendChild(stampWrap);

  const exitRow = document.createElement('div');
  exitRow.className = 'focus-exit-row';
  const exitBtn = document.createElement('button');
  exitBtn.className = 'focus-exit-btn';
  exitBtn.textContent = '×';
  exitBtn.addEventListener('click', () => {
    playSFX('toggle');
    if (onFocusExit) onFocusExit();
  });
  exitRow.appendChild(exitBtn);
  inner.appendChild(exitRow);

  focusPanelEl.appendChild(inner);
  container.appendChild(focusPanelEl);
  requestAnimationFrame(() => focusPanelEl.classList.add('focus-panel--visible'));
}

function buildFocusStampList(stampList, c) {
  stampList.innerHTML = '';
  c.stamps.forEach((si) => {
    const s = stamps[si];
    const done = collected.has(s.id);
    const active = interaction.activeStamp === si;

    const item = document.createElement('div');
    item.className = 'focus-stamp' + (done ? ' focus-stamp--done' : '') + (active ? ' focus-stamp--active' : '');
    item.dataset.stampIndex = si;

    if (s.image) {
      const img = document.createElement('img');
      img.className = 'focus-stamp-image';
      img.src = s.image;
      img.draggable = false;
      item.appendChild(img);
    }

    const clueEl = document.createElement('div');
    clueEl.className = 'focus-stamp-clue';
    clueEl.textContent = done ? s.clue : '???';
    item.appendChild(clueEl);

    if (done) {
      const mark = document.createElement('div');
      mark.className = 'focus-stamp-mark';
      mark.innerHTML = '&#10003;';
      item.appendChild(mark);
    }

    item.addEventListener('mouseenter', () => {
      hoverStamp(si);
      playSFX('hover');
    });
    item.addEventListener('mouseleave', () => {
      unhoverStamp();
    });

    item.addEventListener('click', () => {
      interaction.activeStamp = si;
      updateDots(interaction.activeStamp);
      selectStamp(si, true);
      showFocusHint(si);
    });

    stampList.appendChild(item);
  });
}

function refreshFocusStampList() {
  if (!focusPanelEl || !focusConstellation) return;
  const stampList = focusPanelEl.querySelector('.focus-stamp-list');
  if (stampList) buildFocusStampList(stampList, focusConstellation);
  refreshFocusName();
}

function refreshFocusName() {
  if (!focusPanelEl || !focusConstellation) return;
  const nameEl = focusPanelEl.querySelector('.focus-name');
  if (!nameEl) return;
  const allDone = focusConstellation.stamps.every(i => collected.has(stamps[i].id));
  if (allDone && !nameEl.classList.contains('focus-name--revealed')) {
    nameEl.textContent = focusConstellation.name;
    nameEl.classList.add('focus-name--revealed');
  }
}

function updateFocusActiveClass() {
  if (!focusPanelEl) return;
  focusPanelEl.querySelectorAll('.focus-stamp').forEach(el => {
    const si = parseInt(el.dataset.stampIndex);
    el.classList.toggle('focus-stamp--active', interaction.activeStamp === si);
  });
}

export function showFocusHint(si) {
  if (!focusHintEl) return;
  playSFX('panelOpen');
  focusHintEl.innerHTML = '';
  updateFocusActiveClass();

  const s = stamps[si];
  const done = collected.has(s.id);

  if (s.image) {
    const img = document.createElement('img');
    img.className = 'clue-image';
    img.src = s.image;
    img.draggable = false;
    focusHintEl.appendChild(img);
  }

  const clueEl = document.createElement('div');
  clueEl.className = 'clue';
  clueEl.textContent = s.clue;
  focusHintEl.appendChild(clueEl);

  if (done) {
    const mark = document.createElement('div');
    mark.className = 'done-mark';
    mark.innerHTML = '&#10003;';
    focusHintEl.appendChild(mark);

    const ts = collected.get(s.id);
    if (ts) {
      const dateEl = document.createElement('div');
      dateEl.className = 'done-date';
      const d = new Date(ts);
      dateEl.textContent = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      focusHintEl.appendChild(dateEl);
    }
  } else {
    const row = document.createElement('div');
    row.className = 'input-row';

    const input = document.createElement('input');
    input.id = 'answer';
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;

    const btn = document.createElement('button');
    btn.id = 'submit';
    btn.innerHTML = '&rarr;';

    row.appendChild(input);
    row.appendChild(btn);
    focusHintEl.appendChild(row);

    const wrongEl = document.createElement('div');
    wrongEl.id = 'wrong';
    wrongEl.className = 'wrong';
    focusHintEl.appendChild(wrongEl);

    const doSubmit = async () => {
      const val = input.value.trim();
      if (!val) return;
      const hashed = await hashAnswer(val);
      if (hashed === s.hash) {
        collected.set(s.id, Date.now());
        saveCollected();
        updateDots(interaction.activeStamp);
        updateCount();
        const completedConst = checkConstellation();
        if (completedConst) {
          playSFX('constellation');
          playFocusCinematic(completedConst, document.getElementById('app'));
        } else {
          playSFX('collect');
          showFocusHint(si);
          refreshFocusStampList();
        }
      } else {
        playSFX('wrong');
        wrongEl.textContent = '...';
        setTimeout(() => { wrongEl.textContent = ''; }, 1500);
      }
    };

    btn.addEventListener('click', doSubmit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doSubmit();
    });

    setTimeout(() => input.focus(), 0);
  }
}

let onFocusExit = null;

export function setFocusExitCallback(cb) {
  onFocusExit = cb;
}

export function playFocusCinematic(c, container) {
  cinematic.active = true;
  const prevAlign = 'leftFit';
  setAlign('center');
  removeFocusPanel();
  interaction.activeStamp = null;
  updateDots(interaction.activeStamp);
  deselectStamp();
  exitFocus();
  hideBBoxes();

  const topBar = document.createElement('div');
  topBar.className = 'letterbox letterbox--top';
  const bottomBar = document.createElement('div');
  bottomBar.className = 'letterbox letterbox--bottom';
  container.appendChild(topBar);
  container.appendChild(bottomBar);

  topBar.offsetHeight;
  topBar.classList.add('letterbox--in');
  bottomBar.classList.add('letterbox--in');
  jumpToConstellation(c, null, true);

  setTimeout(() => {
    buildConstellation(c, true);
  }, 850);

  setTimeout(() => {
    topBar.classList.remove('letterbox--in');
    topBar.classList.add('letterbox--out');
    bottomBar.classList.remove('letterbox--in');
    bottomBar.classList.add('letterbox--out');
    jumpToConstellation(c);
  }, 4500);

  setTimeout(() => {
    topBar.remove();
    bottomBar.remove();
    cinematic.active = false;
    showBBoxes();
    setAlign(prevAlign);
    clearSavedViewport();
    if (onFocusExit) onFocusExit();
  }, 5350);
}

export function removeFocusPanel(animate = false) {
  if (!focusPanelEl) return;
  if (animate) {
    const el = focusPanelEl;
    el.classList.remove('focus-panel--visible');
    el.addEventListener('transitionend', () => el.remove(), { once: true });
  } else {
    focusPanelEl.remove();
  }
  focusPanelEl = null;
  focusHintEl = null;
  focusConstellation = null;
}
