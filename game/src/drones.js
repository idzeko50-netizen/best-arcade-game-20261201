// The hunters: chaser drones that steer straight at the skiff, and weaver
// drones that sine-weave across their approach so a straight shot misses.
// Both spawn at a field edge and are worth more than anything else — the
// risk that pays, because chasing one leaves the skiff exposed.
import { DRONE, FIELD } from './config.js';
import { pick, range } from './random.js';

export const KIND_CHASER = 'chaser';
export const KIND_WEAVER = 'weaver';

export function spawnDrone(random, kind, wave) {
  const edge = Math.floor(random() * 4);
  const margin = DRONE.spawnMargin;
  let x = 0;
  let y = 0;
  if (edge === 0) { x = range(random, 0, FIELD.width); y = -margin; }
  else if (edge === 1) { x = FIELD.width + margin; y = range(random, 0, FIELD.height); }
  else if (edge === 2) { x = range(random, 0, FIELD.width); y = FIELD.height + margin; }
  else { x = -margin; y = range(random, 0, FIELD.height); }
  const speed = (kind === KIND_WEAVER ? DRONE.weaverSpeed : DRONE.chaserSpeed)
    * (1 + (wave - 1) * 0.06);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: DRONE.radius,
    speed,
    phase: random() * Math.PI * 2,
    age: 0,
    nearMissed: false,
  };
}

/** Pick the drone kind for a wave: weavers join from wave 2 onward. */
export function droneKindFor(random, wave) {
  if (wave < 2) return KIND_CHASER;
  return pick(random, [KIND_CHASER, KIND_CHASER, KIND_WEAVER]);
}

/** Steer a drone toward the skiff; weavers add a perpendicular sine wobble. */
export function steerDrone(drone, player, dt) {
  drone.age += dt;
  const dx = player.x - drone.x;
  const dy = player.y - drone.y;
  const dist = Math.hypot(dx, dy) || 1;
  let ax = dx / dist;
  let ay = dy / dist;
  if (drone.kind === KIND_WEAVER) {
    const wobble = Math.sin(drone.age * 3.2 + drone.phase) * 0.85;
    const px = -ay;
    const py = ax;
    ax += px * wobble;
    ay += py * wobble;
    const len = Math.hypot(ax, ay) || 1;
    ax /= len;
    ay /= len;
  }
  drone.vx = ax * drone.speed;
  drone.vy = ay * drone.speed;
  drone.x += drone.vx * dt;
  drone.y += drone.vy * dt;
}
