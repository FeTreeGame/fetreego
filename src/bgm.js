/**
 * BGM Engine — ZzFXM-inspired procedural music
 * Pure Web Audio API + delay reverb + ping-pong delay
 */

let ctx = null;
let bgmSource = null;
let bgmGain = null;
let reverbNode = null;
let pingPongL = null;
let pingPongR = null;
let playing = false;

function getCtx() {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

// --- Reverb: feedback delay network with lowpass ---

function createReverb(c) {
  const input = c.createGain();
  const output = c.createGain();
  const dry = c.createGain();
  const wet = c.createGain();
  dry.gain.value = 0.65;
  wet.gain.value = 0.35;

  const delays = [0.13, 0.23, 0.37, 0.47];
  const feedbacks = delays.map(() => {
    const delay = c.createDelay(1);
    const fb = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    fb.gain.value = 0.4;
    return { delay, fb, lp };
  });

  feedbacks.forEach((node, i) => {
    node.delay.delayTime.value = delays[i];
    input.connect(node.delay);
    node.delay.connect(node.lp);
    node.lp.connect(node.fb);
    node.fb.connect(node.delay);
    node.lp.connect(wet);
  });

  input.connect(dry);
  dry.connect(output);
  wet.connect(output);

  return { input, output };
}

// --- Ping-pong delay for arpeggio sparkle ---

function createPingPong(c) {
  const input = c.createGain();
  const output = c.createGain();
  const merger = c.createChannelMerger(2);

  const delayL = c.createDelay(1);
  const delayR = c.createDelay(1);
  const fbL = c.createGain();
  const fbR = c.createGain();
  const lpL = c.createBiquadFilter();
  const lpR = c.createBiquadFilter();

  delayL.delayTime.value = 0.28;
  delayR.delayTime.value = 0.42;
  fbL.gain.value = 0.35;
  fbR.gain.value = 0.3;
  lpL.type = 'lowpass'; lpL.frequency.value = 3200;
  lpR.type = 'lowpass'; lpR.frequency.value = 3000;

  // ping-pong: L→R→L
  input.connect(delayL);
  delayL.connect(lpL);
  lpL.connect(fbL);
  fbL.connect(delayR);
  delayR.connect(lpR);
  lpR.connect(fbR);
  fbR.connect(delayL);

  // output stereo
  const dryGain = c.createGain();
  const wetGain = c.createGain();
  dryGain.gain.value = 0.7;
  wetGain.gain.value = 0.3;

  input.connect(dryGain);
  lpL.connect(wetGain);
  lpR.connect(wetGain);
  dryGain.connect(output);
  wetGain.connect(output);

  return { input, output };
}

// --- ZzFXM-style micro renderer ---

function buildNote(instrument, note, sampleRate = 44100) {
  if (note <= 0) return [];
  const [, , baseFreq = 220, , attack = 0.01, release = 0.3, shape = 0, , , , , , , , , , , sustainVol = 0.5, decay = 0.05] = instrument;
  const freq = baseFreq * 2 ** ((note - 12) / 12);
  const duration = attack + decay + release;
  const length = (duration * sampleRate) | 0;
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const phase = (t * freq * 2 * Math.PI) % (2 * Math.PI);

    let osc;
    if (shape === 0) osc = Math.sin(phase);
    else if (shape === 1) {
      // soft triangle (less harsh than square)
      osc = (2 * Math.abs(2 * (phase / (2 * Math.PI)) - 1) - 1);
    }
    else osc = Math.sin(phase) * 0.7 + Math.sin(phase * 2) * 0.3; // harmonic sine

    // envelope: attack -> sustain -> release (exponential fade)
    let env;
    if (t < attack) env = t / attack;
    else if (t < attack + decay) env = 1 - (1 - sustainVol) * ((t - attack) / decay);
    else {
      const relProgress = (t - attack - decay) / release;
      env = sustainVol * Math.exp(-3 * relProgress);
    }

    env = Math.max(0, env);
    samples[i] = osc * env;
  }
  return samples;
}

// channel names for readability: [pad, arp, bass, chime]
const channelNames = ['pad', 'arp', 'bass', 'chime'];
let activeChannels = [false, true, false, false]; // arp only

function renderSong(song) {
  const [instruments, patterns, sequence, bpm = 76] = song;
  const sampleRate = 44100;
  const beatLen = ((sampleRate * 60) / bpm / 4) | 0;

  let totalBeats = 0;
  for (const si of sequence) {
    const patLen = patterns[si][0].length - 2;
    totalBeats += patLen;
  }
  const totalSamples = totalBeats * beatLen;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const numChannels = patterns[0].length;
  for (let ch = 0; ch < numChannels; ch++) {
    if (!activeChannels[ch]) { continue; }
    let offset = 0;
    for (const si of sequence) {
      const channel = patterns[si][ch];
      if (!channel) { offset += (patterns[si][0].length - 2) * beatLen; continue; }

      const [instIdx, pan, ...notes] = channel;
      const inst = instruments[instIdx] || instruments[0];

      for (let n = 0; n < notes.length; n++) {
        const note = notes[n];
        if (note > 0) {
          const samples = buildNote(inst, note, sampleRate);
          for (let s = 0; s < samples.length; s++) {
            const pos = offset + n * beatLen + s;
            if (pos >= totalSamples) break;
            const sample = samples[s] * 0.6;
            left[pos] += sample * (1 - Math.max(0, pan));
            right[pos] += sample * (1 + Math.min(0, pan));
          }
        }
      }
      offset += notes.length * beatLen;
    }
  }

  return [left, right];
}

// --- Constellation BGM: "Starfield" ---
// A major / F# minor modal mix, 78 BPM
// Brighter, more luminous — open sky rather than overcast

const constellationBGM = [
  // instruments
  [
    // 0: pad — sine, very long attack+release (light wash fading in/out)
    [, 0, 220, , 0.5, 2.0, 0, , , , , , , , , , , 0.25, 0.2],
    // 1: arpeggio — soft triangle, sparkle with tail
    [, 0, 440, , 0.02, 0.5, 1, , , , , , , , , , , 0.3, 0.05],
    // 2: bass — sine, on-beat but with breath for reverb to catch
    [, 0, 110, , 0.1, 0.9, 0, , , , , , , , , , , 0.3, 0.1],
    // 3: chime — harmonic sine, brief bright accent
    [, 0, 880, , 0.005, 0.4, 2, , , , , , , , , , , 0.2, 0.01],
  ],
  // patterns (A major pentatonic: A B C# E F#  → semitones from A: 0 2 4 7 9)
  [
    // pattern 0: dawn — open, ascending, hopeful
    [
      // ch0: pad — long notes, A major chord tones
      [0, -0.2,
        12, , , , , , 16, , , , , , 19, , , ,],
      // ch1: arpeggio — pentatonic sparkle
      [1, 0.3,
        24, , 28, , 31, , 28, , 24, , 26, , 28, , 31, ,],
      // ch2: bass — downbeat only: A, E
      [2, 0,
        0, , , , , , , , 7, , , , , , , ,],
      // ch3: chime — occasional bright accent
      [3, -0.1,
        , , , , 36, , , , , , , , , , 33, ,],
    ],
    // pattern 1: journey — movement, wider melody
    [
      [0, -0.2,
        16, , , , , , 19, , , , , , 21, , , ,],
      [1, 0.3,
        31, , 28, , 26, , 24, , 28, , 31, , 33, , 31, ,],
      // ch2: bass — downbeat only: C#, F#
      [2, 0,
        4, , , , , , , , 9, , , , , , , ,],
      [3, -0.1,
        , , 36, , , , , , , , , , 36, , , ,],
    ],
    // pattern 2: constellation — peak brightness, major resolution
    [
      [0, -0.2,
        19, , , , , , 21, , , , , , 24, , , ,],
      [1, 0.3,
        33, , 36, , 33, , 31, , 28, , 31, , 33, , 36, ,],
      // ch2: bass — downbeat only: E, A
      [2, 0,
        7, , , , , , , , 0, , , , , , , ,],
      [3, -0.1,
        , , , , , , 40, , , , , , , , , ,],
    ],
    // pattern 3: drift — gentle descent, reflective but still bright
    [
      [0, -0.2,
        21, , , , , , 19, , , , , , 16, , , ,],
      [1, 0.3,
        28, , 26, , 24, , 21, , 24, , 26, , 28, , 26, ,],
      // ch2: bass — downbeat only: F#, C#
      [2, 0,
        9, , , , , , , , 4, , , , , , , ,],
      [3, -0.1,
        33, , , , , , , , , , , , , , 31, ,],
    ],
  ],
  // sequence: dawn → dawn → journey → constellation → drift → dawn → journey → drift
  [0, 0, 1, 2, 3, 0, 1, 3],
  // BPM — slightly flowing
  78,
];

export function startBGM(volume = 0.4) {
  if (playing) return;
  const c = getCtx();

  const [leftData, rightData] = renderSong(constellationBGM);
  const buffer = c.createBuffer(2, leftData.length, 44100);
  buffer.getChannelData(0).set(leftData);
  buffer.getChannelData(1).set(rightData);

  bgmSource = c.createBufferSource();
  bgmSource.buffer = buffer;
  bgmSource.loop = true;

  bgmGain = c.createGain();
  bgmGain.gain.value = 0;

  // FX chain: source → gain → pingPong → reverb → destination
  const reverb = createReverb(c);
  const pingPong = createPingPong(c);

  bgmSource.connect(bgmGain);
  bgmGain.connect(pingPong.input);
  pingPong.output.connect(reverb.input);
  reverb.output.connect(c.destination);

  reverbNode = reverb;
  pingPongL = pingPong;

  bgmSource.start();
  playing = true;

  // fade in over 2 seconds
  bgmGain.gain.setValueAtTime(0, c.currentTime);
  bgmGain.gain.linearRampToValueAtTime(volume, c.currentTime + 2);
}

export function stopBGM() {
  if (!playing) return;
  const c = getCtx();

  // fade out over 1.5 seconds
  bgmGain.gain.setValueAtTime(bgmGain.gain.value, c.currentTime);
  bgmGain.gain.linearRampToValueAtTime(0, c.currentTime + 1.5);

  setTimeout(() => {
    try { bgmSource.stop(); } catch {}
    bgmSource.disconnect();
    bgmGain.disconnect();
    if (reverbNode) reverbNode.output.disconnect();
    if (pingPongL) pingPongL.output.disconnect();
    bgmSource = null;
    bgmGain = null;
    reverbNode = null;
    pingPongL = null;
    playing = false;
  }, 1600);
}

export function setBGMVolume(v) {
  if (bgmGain) {
    const c = getCtx();
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, c.currentTime);
    bgmGain.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, v)), c.currentTime + 0.1);
  }
}

export function isBGMPlaying() {
  return playing;
}
