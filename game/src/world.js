// The world: one state object, one fixed step. Spawning, movement,
// collisions, scoring, the multiplier, waves, particles, floating text and
// screen shake all live here; render.js only paints what is here.

import { ASTEROID, DRONE, FIELD, LIVES, MULTIPLIER, POINTS, PLAYER, SHARD, STEP, WAVE } from './config.js';
import { createPlayer, steerPlayer, aimPlayer } from './player.js';
import { spawnDrone, steerDrone, droneKindFor, KIND_WEAVER } from './drones.js';
import { spawnAsteroid, driftAsteroid, makeAsteroid, KIND_BIG } from './asteroids.js';
import { spawnShard, driftShard, raiseMultiplier, decayMultiplier } from './shards.js';
import { waveComposition, waveIsClear } from './waves.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_PICKUP = 8;
export const EVENT_KILL = 16;
export const EVENT_NEAR_MISS = 32;
export const EVENT_SHOOT = 64;

const BULLET_RADIUS = 4;
const BULLET_LIFE = 0.9;
const NEAR_MISS_RADIUS = 64;
const PARTICLE_LIFE = 0.7;

export function createWorld(random) {
  const world = {
    random,
    state: null,
  };
  world.reset = function reset() {
    world.state = freshState(random);
    beginWave(world.state, random);
  };
  world.reset();
  return world;
}

function freshState(random) {
  return {
    player: createPlayer(),
    bullets: [],
    drones: [],
    asteroids: [],
    shards: [],
    particles: [],
    floaters: [],
    stars: makeStars(random),
    score: 0,
    lives: LIVES,
    wave: 1,
    multiplier: 1,
    multiplierFloat: 1,
    multiplierTimer: MULTIPLIER.decayDelay,
    dronesToSpawn: 0,
    asteroidsToSpawn: 0,
    spawnTimer: 0,
    spawnDroneNext: true,
    shardTimer: 0.5,
    breather: 0,
    shake: 0,
    time: 0,
    kills: 0,
    shardsCollected: 0,
    over: false,
  };
}

/** Three layers of background stars, seeded so the sky never changes mid-game. */
function makeStars(random) {
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 34 + layer * 22;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        size: 0.8 + layer * 0.7 + random() * 0.9,
        twinkle: random() * Math.PI * 2,
        layer,
      });
    }
  }
  return stars;
}

function beginWave(state, random) {
  const comp = waveComposition(state.wave);
  state.dronesToSpawn = comp.drones;
  state.asteroidsToSpawn = comp.asteroids;
  state.spawnTimer = 0.4;
  state.breather = 0;
}

export function burst(state, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    if (state.particles.length >= 256) return;
    const angle = Math.random() * Math.PI * 2;
    const vel = speed * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * vel,
      vy: Math.sin(angle) * vel,
      life: PARTICLE_LIFE * (0.5 + Math.random() * 0.5),
      maxLife: PARTICLE_LIFE,
      size: 2 + Math.random() * 3,
      colour,
    });
  }
}

function addFloater(state, x, y, text, colour) {
  state.floaters.push({ x, y, text, colour, life: 1.1, maxLife: 1.1 });
}

function addScore(state, base, x, y, label) {
  const gained = base * state.multiplier;
  state.score += gained;
  addFloater(state, x, y, `+${gained}${label ? ` ${label}` : ''}`, '#f2f6ff');
  return gained;
}

function fireBullet(state) {
  const p = state.player;
  state.bullets.push({
    x: p.x + Math.cos(p.angle) * (PLAYER.radius + 6),
    y: p.y + Math.sin(p.angle) * (PLAYER.radius + 6),
    vx: Math.cos(p.angle) * PLAYER.bulletSpeed + p.vx * 0.4,
    vy: Math.sin(p.angle) * PLAYER.bulletSpeed + p.vy * 0.4,
    life: BULLET_LIFE,
  });
}

function loseLife(state) {
  state.lives -= 1;
  state.shake = 14;
  state.multiplier = 1;
  state.multiplierFloat = 1;
  const p = state.player;
  burst(state, p.x, p.y, '#2ee6c8', 42, 320);
  burst(state, p.x, p.y, '#ff5d73', 24, 220);
  if (state.lives <= 0) {
    state.over = true;
    return EVENT_OVER;
  }
  p.x = FIELD.width / 2;
  p.y = FIELD.height / 2 + 120;
  p.vx = 0;
  p.vy = 0;
  p.invulnerable = PLAYER.invulnerable;
  return EVENT_HIT;
}

function hitTest(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

/**
 * Advance the world one fixed step. `steer` is {x, y}, `aim` a playfield
 * point, `demo` true on the title screen (the belt drifts, nothing dies).
 * Returns an EVENT_* bitmask.
 */
export function stepWorld(world, dt, steer, aim, demo) {
  const state = world.state;
  const random = world.random;
  let events = EVENT_NONE;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 30);

  for (const star of state.stars) star.twinkle += dt * 2;

  // Particles and floating text always animate, even on the title screen.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
    const f = state.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) state.floaters.splice(i, 1);
  }

  const player = state.player;
  if (player.invulnerable > 0) player.invulnerable -= dt;

  if (demo) {
    // Title screen: a living belt behind the name, no scoring, no deaths.
    if (state.asteroids.length < 5) state.asteroids.push(spawnAsteroid(random, 1, true));
    for (const rock of state.asteroids) driftAsteroid(rock, dt);
    return EVENT_NONE;
  }
  if (state.over) return EVENT_NONE;

  // --- spawning ------------------------------------------------------------
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && (state.dronesToSpawn > 0 || state.asteroidsToSpawn > 0)) {
    // Interleave hunters and rocks so the field is mixed from the first seconds.
    const wantDrone = state.dronesToSpawn > 0
      && (state.asteroidsToSpawn === 0 || state.spawnDroneNext);
    if (wantDrone) {
      state.drones.push(spawnDrone(random, droneKindFor(random, state.wave), state.wave));
      state.dronesToSpawn -= 1;
    } else {
      state.asteroids.push(spawnAsteroid(random, state.wave, true));
      state.asteroidsToSpawn -= 1;
    }
    state.spawnDroneNext = !state.spawnDroneNext;
    state.spawnTimer = 0.55;
  }
  state.shardTimer -= dt;
  if (state.shardTimer <= 0) {
    state.shards.push(spawnShard(random));
    state.shardTimer = SHARD.interval + random() * SHARD.intervalJitter;
  }

  // --- player --------------------------------------------------------------
  steerPlayer(player, steer, dt);
  aimPlayer(player, aim);
  player.fireTimer -= dt;
  if (player.fireTimer <= 0) {
    fireBullet(state);
    player.fireTimer = PLAYER.fireInterval;
    events |= EVENT_SHOOT;
  }

  decayMultiplier(state, dt);

  // --- bullets --------------------------------------------------------------
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      state.bullets.splice(i, 1);
    }
  }

  // --- drones ----------------------------------------------------------------
  for (const drone of state.drones) steerDrone(drone, player, dt);

  // --- asteroids & shards drift ----------------------------------------------
  for (const rock of state.asteroids) driftAsteroid(rock, dt);
  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    if (!driftShard(state.shards[i], dt)) state.shards.splice(i, 1);
  }

  // --- bullets vs drones / asteroids ------------------------------------------
  for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = state.bullets[bi];
    let spent = false;
    for (let di = state.drones.length - 1; di >= 0; di -= 1) {
      const d = state.drones[di];
      if (hitTest(b.x, b.y, BULLET_RADIUS, d.x, d.y, d.radius)) {
        burst(state, d.x, d.y, '#a78bfa', 26, 280);
        addScore(state, d.kind === KIND_WEAVER ? POINTS.weaver : POINTS.drone, d.x, d.y, '');
        state.kills += 1;
        state.drones.splice(di, 1);
        state.bullets.splice(bi, 1);
        spent = true;
        events |= EVENT_KILL;
        break;
      }
    }
    if (spent) continue;
    for (let ai = state.asteroids.length - 1; ai >= 0; ai -= 1) {
      const rock = state.asteroids[ai];
      if (hitTest(b.x, b.y, BULLET_RADIUS, rock.x, rock.y, rock.radius)) {
        burst(state, rock.x, rock.y, '#ff8a3d', 22, 260);
        if (rock.kind === KIND_BIG) {
          addScore(state, POINTS.asteroid, rock.x, rock.y, '');
          for (let s = 0; s < 2; s += 1) {
            const angle = random() * Math.PI * 2;
            state.asteroids.push(makeAsteroid(
              rock.x, rock.y, angle,
              Math.min(ASTEROID.maxSpeed, 130 + state.wave * 8), false, random,
            ));
          }
        } else {
          addScore(state, POINTS.asteroidSmall, rock.x, rock.y, '');
        }
        state.kills += 1;
        state.asteroids.splice(ai, 1);
        state.bullets.splice(bi, 1);
        events |= EVENT_KILL;
        break;
      }
    }
  }

  // --- player vs shards --------------------------------------------------------
  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    const shard = state.shards[i];
    if (hitTest(player.x, player.y, PLAYER.radius, shard.x, shard.y, shard.radius + 4)) {
      raiseMultiplier(state);
      state.shardsCollected += 1;
      addScore(state, POINTS.shard, shard.x, shard.y, `x${state.multiplier}`);
      burst(state, shard.x, shard.y, '#ffd166', 14, 180);
      state.shards.splice(i, 1);
      events |= EVENT_PICKUP;
    }
  }

  // --- near misses: a threat that brushes past pays for the scare --------------
  function nearMiss(entity, radius, colour) {
    if (entity.nearMissed || player.invulnerable > 0) return;
    const d = Math.hypot(entity.x - player.x, entity.y - player.y);
    if (d < NEAR_MISS_RADIUS + radius && d > PLAYER.radius + radius) {
      entity.nearMissed = true;
      state.score += POINTS.nearMiss;
      addFloater(state, player.x, player.y - 30, `CLOSE! +${POINTS.nearMiss}`, colour);
      events |= EVENT_NEAR_MISS;
    }
  }
  for (const d of state.drones) nearMiss(d, d.radius, '#c084fc');
  for (const rock of state.asteroids) nearMiss(rock, rock.radius, '#ffb37a');

  // --- player vs threats ---------------------------------------------------------
  if (player.invulnerable <= 0) {
    let dead = false;
    for (const d of state.drones) {
      if (hitTest(player.x, player.y, PLAYER.radius - 2, d.x, d.y, d.radius - 2)) { dead = true; break; }
    }
    if (!dead) {
      for (const rock of state.asteroids) {
        if (hitTest(player.x, player.y, PLAYER.radius - 2, rock.x, rock.y, rock.radius - 4)) { dead = true; break; }
      }
    }
    if (dead) events |= loseLife(state);
  }

  // --- wave clear / breather -------------------------------------------------------
  if (state.breather > 0) {
    state.breather -= dt;
    if (state.breather <= 0) {
      state.wave += 1;
      beginWave(state, random);
    }
  } else if (waveIsClear(state) && !state.over) {
    const bonus = POINTS.waveBonus * state.wave;
    state.score += bonus;
    addFloater(state, FIELD.width / 2, FIELD.height / 2 - 60, `WAVE ${state.wave} CLEAR  +${bonus}`, '#2ee6c8');
    state.breather = WAVE.breatherSeconds;
    events |= EVENT_WAVE_CLEAR;
  }

  return events;
}

export { STEP };
