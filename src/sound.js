let ctx = null;

function getCtx() {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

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

export function sfxCollect() {
  playTone(523, 0.1, 'square', 0.12);
  setTimeout(() => playTone(659, 0.1, 'square', 0.12), 80);
  setTimeout(() => playTone(784, 0.15, 'square', 0.10), 160);
}

export function sfxWrong() {
  playTone(200, 0.15, 'sawtooth', 0.08);
  setTimeout(() => playTone(180, 0.2, 'sawtooth', 0.06), 100);
}

export function sfxConstellation() {
  const notes = [523, 587, 659, 784, 880, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.3, 'sine', 0.10), i * 150);
  });
}

export function sfxClick() {
  playTone(880, 0.05, 'square', 0.06);
}
