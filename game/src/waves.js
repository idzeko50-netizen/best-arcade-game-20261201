// Wave director: how many hunters and rocks each wave fields, and the
// breather between waves. A wave is clear when every drone and asteroid of
// it is gone; the breather pays a bonus, then the next wave is harder.
import { WAVE } from './config.js';

export function waveComposition(wave) {
  const capped = Math.min(wave, WAVE.max);
  return {
    drones: WAVE.dronesBase + (capped - 1) * WAVE.dronesPerWave,
    asteroids: WAVE.asteroidsBase + (capped - 1) * WAVE.asteroidsPerWave,
  };
}

/** True when the field holds no drone and no asteroid of the current wave. */
export function waveIsClear(state) {
  return state.drones.length === 0 && state.asteroids.length === 0
    && state.dronesToSpawn === 0 && state.asteroidsToSpawn === 0;
}
