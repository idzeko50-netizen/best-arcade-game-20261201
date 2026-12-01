// Synthesised WebAudio bleeps — no audio files, no network. The context is
// created lazily on the first user gesture (browsers block audio before one),
// and every call is a no-op until then, so screenshot scenes stay silent.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** One short oscillator blip: frequency slides from `from` to `to` Hz. */
  function blip(from, to, seconds, type) {
    if (!ensure() || context.state === 'suspended') return;
    try {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
      gain.gain.setValueAtTime(1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  /** A burst of filtered noise for explosions. */
  function noise(seconds) {
    if (!ensure() || context.state === 'suspended') return;
    try {
      const now = context.currentTime;
      const length = Math.floor(context.sampleRate * seconds);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(now);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  return {
    /** Call from a user gesture so the browser lets audio start. */
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    shoot() {
      blip(880, 320, 0.07, 'square');
    },
    pickup(step) {
      // The pitch climbs with the multiplier step: collecting feels like a ladder.
      blip(520 + step * 70, 780 + step * 70, 0.09, 'sine');
    },
    explosion() {
      noise(0.35);
      blip(160, 40, 0.3, 'sawtooth');
    },
    hit() {
      noise(0.5);
      blip(220, 30, 0.45, 'sawtooth');
    },
    waveClear() {
      blip(523, 523, 0.1, 'triangle');
      setTimeout(() => blip(659, 659, 0.1, 'triangle'), 90);
      setTimeout(() => blip(784, 784, 0.18, 'triangle'), 180);
    },
    nearMiss() {
      blip(1200, 1800, 0.08, 'sine');
    },
  };
}
