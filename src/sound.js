/**
 * SFX Engine — registry-based sound system
 * Supports procedural (Web Audio) and file-based assets.
 * All callsites use playSFX(key) — swap implementations without changing consumers.
 */

let ctx = null;

function getCtx() {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

// --- Low-level tone player ---

function playTone(freq, duration, type = 'square', volume = 0.15) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

// --- SFX Registry ---
// Each entry: { type: 'procedural', play: fn } or { type: 'file', src: url, buffer: null }

const registry = {
  // stamp interactions
  collect: {
    type: 'procedural',
    play: () => {
      playTone(523, 0.1, 'square', 0.12);
      setTimeout(() => playTone(659, 0.1, 'square', 0.12), 80);
      setTimeout(() => playTone(784, 0.15, 'square', 0.10), 160);
    },
  },
  wrong: {
    type: 'procedural',
    play: () => {
      playTone(200, 0.15, 'sawtooth', 0.08);
      setTimeout(() => playTone(180, 0.2, 'sawtooth', 0.06), 100);
    },
  },
  constellation: {
    type: 'procedural',
    play: () => {
      const notes = [523, 587, 659, 784, 880, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.3, 'sine', 0.10), i * 150);
      });
    },
  },

  // UI clicks
  click: {
    type: 'procedural',
    play: () => playTone(880, 0.05, 'square', 0.06),
  },
  toggle: {
    type: 'procedural',
    play: () => playTone(1100, 0.04, 'square', 0.05),
  },

  // hover (very subtle)
  hover: {
    type: 'procedural',
    play: () => playTone(1400, 0.025, 'sine', 0.03),
  },

  // panel open/close
  panelOpen: {
    type: 'procedural',
    play: () => {
      playTone(660, 0.06, 'sine', 0.07);
      setTimeout(() => playTone(880, 0.06, 'sine', 0.06), 50);
    },
  },
  panelClose: {
    type: 'procedural',
    play: () => playTone(440, 0.08, 'sine', 0.05),
  },

  // collection overlay
  collectionOpen: {
    type: 'procedural',
    play: () => {
      playTone(587, 0.08, 'sine', 0.07);
      setTimeout(() => playTone(784, 0.08, 'sine', 0.06), 60);
      setTimeout(() => playTone(1047, 0.1, 'sine', 0.05), 120);
    },
  },
  collectionClose: {
    type: 'procedural',
    play: () => {
      playTone(784, 0.06, 'sine', 0.05);
      setTimeout(() => playTone(523, 0.08, 'sine', 0.04), 60);
    },
  },

  // zoom
  zoom: {
    type: 'procedural',
    play: () => playTone(1200, 0.03, 'sine', 0.025),
  },
};

// --- File asset cache (for future use) ---
const bufferCache = new Map();

async function loadFileAsset(src) {
  if (bufferCache.has(src)) return bufferCache.get(src);
  const c = getCtx();
  const res = await fetch(src);
  const arrayBuf = await res.arrayBuffer();
  const audioBuf = await c.decodeAudioData(arrayBuf);
  bufferCache.set(src, audioBuf);
  return audioBuf;
}

function playBuffer(buffer, volume = 0.5) {
  const c = getCtx();
  const source = c.createBufferSource();
  const gain = c.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(c.destination);
  source.start();
}

// --- Public API ---

export function playSFX(key) {
  const entry = registry[key];
  if (!entry) return;

  if (entry.type === 'procedural') {
    entry.play();
  } else if (entry.type === 'file') {
    loadFileAsset(entry.src).then(buf => playBuffer(buf, entry.volume || 0.5));
  }
}

/**
 * Register or override an SFX entry at runtime.
 * For file: registerSFX('collect', { type: 'file', src: '/audio/collect.wav', volume: 0.6 })
 * For procedural: registerSFX('custom', { type: 'procedural', play: () => { ... } })
 */
export function registerSFX(key, entry) {
  registry[key] = entry;
}

// --- Legacy named exports (backward compat during transition) ---
export function sfxCollect() { playSFX('collect'); }
export function sfxWrong() { playSFX('wrong'); }
export function sfxConstellation() { playSFX('constellation'); }
export function sfxClick() { playSFX('click'); }
