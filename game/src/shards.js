// Star shards: the risk-reward spine of the game. Shards drift across the
// field; each pickup raises the score multiplier one step (x1 up to x8).
// Stop collecting and the multiplier decays — standing still is safe and
// poor, chasing shards across the belt is rich and dangerous.
import { FIELD, MULTIPLIER, SHARD } from './config.js';
import { range } from './random.js';

export function spawnShard(random) {
  const fromLeft = random() < 0.5;
  return {
    x: fromLeft ? -20 : FIELD.width + 20,
    y: range(random, 60, FIELD.height - 60),
    vx: (fromLeft ? 1 : -1) * SHARD.driftSpeed * range(random, 0.8, 1.3),
    vy: range(random, -18, 18),
    radius: SHARD.radius,
    age: 0,
    life: SHARD.life,
    twinkle: random() * Math.PI * 2,
  };
}

/** Drift a shard; returns false once it has crossed the field or expired. */
export function driftShard(shard, dt) {
  shard.age += dt;
  shard.twinkle += dt * 5;
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  return shard.age < shard.life && shard.x > -40 && shard.x < FIELD.width + 40;
}

/** Raise the multiplier one step, capped, and restart the decay clock. */
export function raiseMultiplier(state) {
  state.multiplier = Math.min(MULTIPLIER.max, state.multiplier + 1);
  state.multiplierTimer = MULTIPLIER.decayDelay;
}

/** Let the multiplier fall back toward x1 while nothing is collected. */
export function decayMultiplier(state, dt) {
  if (state.multiplier <= 1) return;
  state.multiplierTimer -= dt;
  if (state.multiplierTimer > 0) return;
  state.multiplierFloat -= MULTIPLIER.decayRate * dt;
  if (state.multiplierFloat <= state.multiplier - 1) {
    state.multiplier -= 1;
    state.multiplierFloat = state.multiplier;
    state.multiplierTimer = 0.4;
  }
}
