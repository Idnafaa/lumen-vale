'use strict';
/* Lumen Vale sound, all synthesized: a plucked-string loop whose
   scale follows the biome under Wren's feet, plus small effects.
   No audio files, no network — WebAudio oscillators only. */
LV.audio = (function makeAudio() {
  let context = null;
  let masterGain = null;
  let stepIndex = 0;
  let clock = null;
  let muted = false;
  let biome = 'meadow';

  const SCALES = {
    meadow: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3],
    forest: [220.0, 261.6, 293.7, 329.6, 392.0, 440.0],
    coast: [293.7, 329.6, 370.0, 440.0, 493.9, 587.3],
    temple: [196.0, 233.1, 261.6, 311.1, 392.0, 466.2],
  };
  const MELODY = [0, 2, 4, 3, 2, 4, 5, 4, 2, 1, 2, 3, 4, 2, 1, 0];

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      context = new AudioCtor();
      masterGain = context.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(context.destination);
    } catch (err) {
      return false;
    }
    clock = setInterval(playStep, 340);
    return true;
  }

  /* One enveloped oscillator note, optionally sliding in pitch. */
  function note(freq, seconds, wave, volume, slideTo) {
    if (!context || muted) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function playStep() {
    if (!context || muted) return;
    const scale = SCALES[biome] || SCALES.meadow;
    const degree = MELODY[stepIndex % MELODY.length];
    note(scale[degree], 0.55, 'triangle', 0.10);
    if (stepIndex % 4 === 0) note(scale[0] / 2, 1.3, 'sine', 0.12);
    if (stepIndex % 8 === 6) note(scale[4] * 2, 0.4, 'sine', 0.035);
    stepIndex++;
  }

  const arpeggio = (freqs, gapMs, seconds, wave) =>
    freqs.forEach((freq, i) => setTimeout(() => note(freq, seconds, wave, 0.11), i * gapMs));

  return {
    start: ensureContext,
    setBiome(next) { biome = next; },
    toggleMute() { muted = !muted; return muted; },

    swing() { note(720, 0.14, 'sawtooth', 0.05, 180); },
    shoot() { note(980, 0.16, 'square', 0.04, 320); },
    hit() { note(160, 0.16, 'square', 0.10, 70); },
    hurt() { note(220, 0.24, 'sawtooth', 0.10, 110); },
    coin() {
      note(1318, 0.12, 'sine', 0.09);
      setTimeout(() => note(1760, 0.18, 'sine', 0.09), 70);
    },
    pickup() {
      note(659, 0.14, 'triangle', 0.10);
      setTimeout(() => note(988, 0.2, 'triangle', 0.10), 90);
    },
    talk() { note(523, 0.12, 'triangle', 0.08); },
    quest() { arpeggio([523, 659, 784, 1047], 120, 0.4, 'triangle'); },
    beacon() { arpeggio([392, 523, 659, 784, 1047], 160, 0.8, 'sine'); },
    level() { arpeggio([440, 554, 659, 880], 110, 0.5, 'triangle'); },
    splash() { note(300, 0.3, 'sine', 0.07, 90); },
    gallop() { note(95, 0.09, 'sine', 0.10, 60); },
  };
})();
