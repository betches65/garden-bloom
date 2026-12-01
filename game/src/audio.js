// GARDEN BLOOM — every sound is made, not loaded: a pluck for planting,
// a splash for watering, a chime for harvesting, and a soft pad underneath.
// The Web Audio context starts only after a gesture, so the page stays
// silent (and error-free) in a headless screenshot run.

export function createAudio() {
  let context = null;
  let master = null;
  let padStarted = false;
  let muted = false;

  /** Create (or wake) the context. Call from a user gesture. */
  function ensure() {
    try {
      if (typeof window === 'undefined' || !window.AudioContext) return false;
      if (!context) {
        context = new window.AudioContext();
        master = context.createGain();
        master.gain.value = 0.5;
        master.connect(context.destination);
      }
      if (context.state === 'suspended') void context.resume();
      return context.state === 'running';
    } catch {
      return false;
    }
  }

  /** One oscillator note with a quick attack and a decay. */
  function tone(freq, dur, type, volume, when = 0, slideTo = null) {
    if (!context || !master || muted) return;
    try {
      const t0 = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  /** A short burst of filtered noise, for water. */
  function noise(dur, volume, filterFreq) {
    if (!context || !master || muted) return;
    try {
      const t0 = context.currentTime;
      const length = Math.max(1, Math.floor(context.sampleRate * dur));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, t0);
      filter.frequency.exponentialRampToValueAtTime(Math.max(200, filterFreq / 3), t0 + dur);
      const gain = context.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(t0);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  /** The soft pad: two detuned voices on a major chord, very quiet. */
  function startPad() {
    if (!context || !master || padStarted || muted) return;
    try {
      padStarted = true;
      const padGain = context.createGain();
      padGain.gain.value = 0.05;
      padGain.connect(master);
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      for (const [freq, detune] of [
        [130.81, -4],
        [164.81, 3],
        [196.0, -2],
        [261.63, 5],
      ]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        osc.connect(padGain);
        osc.start();
      }
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  return {
    ensure,
    startPad,
    /** A seed going into the soil. */
    pluck() {
      tone(520, 0.14, 'triangle', 0.22, 0, 360);
      tone(780, 0.1, 'sine', 0.1, 0.02);
    },
    /** Water on soil. */
    splash() {
      noise(0.28, 0.3, 2400);
      tone(300, 0.12, 'sine', 0.08, 0, 180);
    },
    /** A ripe crop coming up. */
    chime() {
      tone(659.25, 0.35, 'sine', 0.2);
      tone(880, 0.4, 'sine', 0.16, 0.09);
      tone(1318.5, 0.3, 'sine', 0.08, 0.18);
    },
    /** A button, a seed bought, a panel dismissed. */
    click() {
      tone(760, 0.06, 'square', 0.08);
    },
    /** The day's little closing arpeggio. */
    dayEnd() {
      tone(523.25, 0.22, 'triangle', 0.16);
      tone(659.25, 0.22, 'triangle', 0.16, 0.12);
      tone(783.99, 0.22, 'triangle', 0.16, 0.24);
      tone(1046.5, 0.4, 'triangle', 0.14, 0.36);
    },
    setMuted(value) {
      muted = value;
    },
  };
}
