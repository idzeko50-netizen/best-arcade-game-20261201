// The screenshot scenes behind ?shot=start|action|risk|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (chase the nearest shard, dodge the nearest
// threat, keep firing), so the frame is what a real game looks like and the
// same seed always gives the same frame. The end scene's pilot is careless:
// it never dodges, so it is caught out once the belt speeds up, as a hurried
// player is.
import { FIELD, STEP } from './config.js';
import { stepWorld, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const SAMPLE = 1 / 30;

/** Steer toward the nearest shard while keeping clear of the nearest threat. */
function autopilot(state, careless) {
  const player = state.player;
  let threat = null;
  let threatDist = Infinity;
  const consider = (x, y, r) => {
    const d = Math.hypot(x - player.x, y - player.y) - r;
    if (d < threatDist) {
      threatDist = d;
      threat = { x, y };
    }
  };
  for (const d of state.drones) consider(d.x, d.y, d.radius);
  for (const rock of state.asteroids) consider(rock.x, rock.y, rock.radius);
  let steer = { x: 0, y: 0 };
  if (!careless && threat && threatDist < 150) {
    // Run directly away from the threat.
    const dx = player.x - threat.x;
    const dy = player.y - threat.y;
    const len = Math.hypot(dx, dy) || 1;
    steer = { x: dx / len, y: dy / len };
  } else {
    // Chase the nearest shard; else drift toward the centre.
    let shard = null;
    let shardDist = Infinity;
    for (const s of state.shards) {
      const d = Math.hypot(s.x - player.x, s.y - player.y);
      if (d < shardDist) {
        shardDist = d;
        shard = s;
      }
    }
    const target = shard ?? { x: FIELD.width / 2, y: FIELD.height / 2 };
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const len = Math.hypot(dx, dy);
    if (len > 12) steer = { x: dx / len, y: dy / len };
  }
  // Aim at the nearest threat so the auto-fire has something to hit.
  let aim = { x: player.x, y: player.y - 100 };
  let aimDist = Infinity;
  for (const d of state.drones) {
    const dist = Math.hypot(d.x - player.x, d.y - player.y);
    if (dist < aimDist) { aimDist = dist; aim = { x: d.x, y: d.y }; }
  }
  for (const rock of state.asteroids) {
    const dist = Math.hypot(rock.x - player.x, rock.y - player.y);
    if (dist < aimDist) { aimDist = dist; aim = { x: rock.x, y: rock.y }; }
  }
  return { steer, aim };
}

function simulate(world, seconds, careless) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { steer, aim } = autopilot(world.state, careless);
    if (stepWorld(world, STEP, steer, aim, false) & EVENT_OVER) break;
  }
}

/** Play in 2 s chunks until `wanted(state)` holds, or `maxSeconds` elapse. */
function simulateUntil(world, wanted, maxSeconds, careless) {
  let elapsed = 0;
  while (elapsed < maxSeconds) {
    if (wanted(world.state) || world.state.over) return;
    simulate(world, 2, careless);
    elapsed += 2;
  }
}

/** Force a genuine game over through the real collision path: put the skiff
 * on the nearest threat, unshielded, and step until the last life goes. */
function forceGameOver(world) {
  for (let attempt = 0; attempt < 40 && !world.state.over; attempt += 1) {
    const state = world.state;
    const threat = state.drones[0] ?? state.asteroids[0];
    if (!threat) {
      // Nothing left to hit: wait for the next spawn, then try again.
      simulate(world, 1, true);
      continue;
    }
    state.player.x = threat.x;
    state.player.y = threat.y;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invulnerable = 0;
    for (let i = 0; i < 6 && !state.over; i += 1) {
      stepWorld(world, STEP, { x: 0, y: 0 }, { x: 640, y: 0 }, false);
    }
  }
}

/**
 * Set `world` to the named scene (start, action, risk or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'action' && name !== 'risk' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { x: 0, y: 0 }, { x: 640, y: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A careless pilot rarely dies on its own (the auto-fire is generous),
    // so play a short careless run, then finish the run the honest way:
    // real collisions until the last skiff is gone.
    simulate(world, 60, true);
    forceGameOver(world);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'action') {
    // The cover: mid-wave chaos — at least two drones closing in, shards
    // on the field, the multiplier already climbing.
    simulateUntil(world, (s) => s.wave >= 2 && s.drones.length >= 3 && s.asteroids.length >= 2 && s.multiplier >= 3, 45, false);
  } else {
    // Risk: a high multiplier with threats nearby.
    simulateUntil(world, (s) => s.multiplier >= 6 && (s.drones.length + s.asteroids.length) >= 2, 45, false);
  }
  // The cover must show a live game: if the pilot died mid-simulation, play
  // a shorter, safer run instead so the frame is mid-wave, not game over.
  if (world.state.over) {
    world.reset();
    simulate(world, 12, false);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
