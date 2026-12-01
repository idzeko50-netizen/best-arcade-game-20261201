// The courier skiff: acceleration with damping, so it answers in the same
// frame but still has weight. It wraps nowhere — the belt is a walled arena —
// and it fires toward the pointer (or straight up on keys alone).
import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireTimer: 0,
    invulnerable: 0,
    alive: true,
  };
}

/** Move the skiff from the steering vector; returns nothing, mutates `player`. */
export function steerPlayer(player, steer, dt) {
  const len = Math.hypot(steer.x, steer.y) || 1;
  player.vx += (steer.x / len) * PLAYER.accel * dt;
  player.vy += (steer.y / len) * PLAYER.accel * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.vx *= Math.pow(PLAYER.drag, dt * 60);
  player.vy *= Math.pow(PLAYER.drag, dt * 60);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  // Bounce softly off the arena walls instead of stopping dead.
  if (player.x < PLAYER.radius) { player.x = PLAYER.radius; player.vx = Math.abs(player.vx) * 0.5; }
  if (player.x > FIELD.width - PLAYER.radius) { player.x = FIELD.width - PLAYER.radius; player.vx = -Math.abs(player.vx) * 0.5; }
  if (player.y < PLAYER.radius) { player.y = PLAYER.radius; player.vy = Math.abs(player.vy) * 0.5; }
  if (player.y > FIELD.height - PLAYER.radius) { player.y = FIELD.height - PLAYER.radius; player.vy = -Math.abs(player.vy) * 0.5; }
}

/** Aim the nose at the pointer; when the pointer sits on the ship, keep the last aim. */
export function aimPlayer(player, aim) {
  const dx = aim.x - player.x;
  const dy = aim.y - player.y;
  if (Math.hypot(dx, dy) > 24) player.angle = Math.atan2(dy, dx);
}
