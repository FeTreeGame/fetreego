import { stamps } from './stamps.js';
import { collected, saveCollected, hashAnswer, interaction, cinematic, focus } from './state.js';
import { updateDots, checkConstellation, buildConstellation } from './map.js';
import { jumpToConstellation } from './camera.js';
import { playSFX } from './sound.js';

let panelEl = null;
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

export function showPanel(container) {
  const wasOpen = !!panelEl;
  removePanel(wasOpen);
  if (interaction.activeStamp === null) return;
  playSFX('panelOpen');

  const s = stamps[interaction.activeStamp];
  const done = collected.has(s.id);

  panelEl = document.createElement('div');
  panelEl.id = 'panel';

  if (s.image) {
    const img = document.createElement('img');
    img.className = 'clue-image';
    img.src = s.image;
    img.draggable = false;
    panelEl.appendChild(img);
  }

  const clueEl = document.createElement('div');
  clueEl.className = 'clue';
  clueEl.textContent = s.clue;
  panelEl.appendChild(clueEl);

  if (done) {
    const mark = document.createElement('div');
    mark.className = 'done-mark';
    mark.innerHTML = '&#10003;';
    panelEl.appendChild(mark);

    const ts = collected.get(s.id);
    if (ts) {
      const dateEl = document.createElement('div');
      dateEl.className = 'done-date';
      const d = new Date(ts);
      dateEl.textContent = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      panelEl.appendChild(dateEl);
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
    panelEl.appendChild(row);

    const wrongEl = document.createElement('div');
    wrongEl.id = 'wrong';
    wrongEl.className = 'wrong';
    panelEl.appendChild(wrongEl);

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
          playConstellationCinematic(completedConst, container);
        } else {
          playSFX('collect');
          showPanel(container);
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

  container.appendChild(panelEl);
}

export function removePanel(silent = false) {
  if (panelEl) {
    if (!silent) playSFX('panelClose');
    panelEl.remove();
    panelEl = null;
  }
}

export function playConstellationCinematic(c, container) {
  cinematic.active = true;
  removePanel();

  // Phase 1: viewport alignment + letterbox in (simultaneous)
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

  // Phase 2: draw constellation after alignment completes (800ms lerp)
  setTimeout(() => {
    buildConstellation(c, true);
  }, 850);

  // Phase 3: letterbox out + re-align to full viewport (simultaneous)
  // line draw 2s + art fade 2s delay + 1.5s = 3.5s after build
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
    showPanel(container);
  }, 5350);
}

export function showFocusPanel(container, c) {
  removeFocusPanel();

  focusPanelEl = document.createElement('div');
  focusPanelEl.id = 'focus-panel';

  const stampList = document.createElement('div');
  stampList.className = 'focus-stamp-list';

  c.stamps.forEach((si) => {
    const s = stamps[si];
    const done = collected.has(s.id);

    const item = document.createElement('div');
    item.className = 'focus-stamp' + (done ? ' focus-stamp--done' : '');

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

      const ts = collected.get(s.id);
      if (ts) {
        const dateEl = document.createElement('div');
        dateEl.className = 'focus-stamp-date';
        const d = new Date(ts);
        dateEl.textContent = d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });
        item.appendChild(dateEl);
      }
    }

    item.addEventListener('click', () => {
      interaction.activeStamp = si;
      updateDots(interaction.activeStamp);
      showPanel(container);
    });

    stampList.appendChild(item);
  });

  focusPanelEl.appendChild(stampList);
  container.appendChild(focusPanelEl);
}

export function removeFocusPanel() {
  if (focusPanelEl) {
    focusPanelEl.remove();
    focusPanelEl = null;
  }
}
