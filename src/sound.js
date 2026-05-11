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
      playTone(1047, 0.15, 'sine', 0.25);
      setTimeout(() => playTone(1319, 0.15, 'sine', 0.22), 80);
      setTimeout(() => playTone(1568, 0.2, 'sine', 0.20), 160);
    },
  },
  wrong: {
    type: 'procedural',
    play: () => {
      playTone(400, 0.15, 'sine', 0.20);
      setTimeout(() => playTone(350, 0.2, 'sine', 0.15), 100);
    },
  },
  constellation: {
    type: 'procedural',
    play: () => {
      const notes = [1047, 1175, 1319, 1568, 1760, 2093];
      notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.4, 'sine', 0.25), i * 150);
      });
    },
  },

  // UI clicks
  click: {
    type: 'procedural',
    play: () => playTone(1760, 0.06, 'sine', 0.18),
  },
  toggle: {
    type: 'procedural',
    play: () => playTone(2093, 0.05, 'sine', 0.15),
  },

  // hover (subtle but audible)
  hover: {
    type: 'procedural',
    play: () => playTone(2637, 0.03, 'sine', 0.08),
  },

  // mouse down/up
  mouseDown: {
    type: 'procedural',
    play: () => playTone(1400, 0.04, 'sine', 0.10),
  },
  mouseUp: {
    type: 'procedural',
    play: () => playTone(1600, 0.04, 'sine', 0.10),
  },

  // constellation bbox
  bboxHover: { type: 'procedural', play: () => {} },
  bboxClick: {
    type: 'procedural',
    play: () => {
      playTone(1568, 0.08, 'sine', 0.18);
      setTimeout(() => playTone(2093, 0.08, 'sine', 0.15), 50);
    },
  },

  // panel open/close
  panelOpen: {
    type: 'procedural',
    play: () => {
      playTone(1319, 0.08, 'sine', 0.18);
      setTimeout(() => playTone(1760, 0.08, 'sine', 0.15), 50);
    },
  },
  panelClose: {
    type: 'procedural',
    play: () => playTone(880, 0.1, 'sine', 0.15),
  },

  // collection overlay
  collectionOpen: {
    type: 'procedural',
    play: () => {
      playTone(1175, 0.1, 'sine', 0.18);
      setTimeout(() => playTone(1568, 0.1, 'sine', 0.15), 60);
      setTimeout(() => playTone(2093, 0.12, 'sine', 0.12), 120);
    },
  },
  collectionClose: {
    type: 'procedural',
    play: () => {
      playTone(1568, 0.08, 'sine', 0.15);
      setTimeout(() => playTone(1047, 0.1, 'sine', 0.12), 60);
    },
  },

  // zoom
  zoom: {
    type: 'procedural',
    play: () => playTone(1200, 0.03, 'sine', 0.08),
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
