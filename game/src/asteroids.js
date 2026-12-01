// The belt itself: big asteroids that drift and tumble, and split into two
// fast small ones when shot. Small ones are worth more — finishing a split
// is the clean-up that pays.
import { ASTEROID, FIELD } from './config.js';
import { range } from './random.js';

export const KIND_BIG = 'big';
export const KIND_SMALL = 'small';

export function spawnAsteroid(random, wave, big) {
  const edge = Math.floor(random() * 4);
  let x = 0;
  let y = 0;
  if (edge === 0) { x = range(random, 0, FIELD.width); y = -50; }
  else if (edge === 1) { x = FIELD.width + 50; y = range(random, 0, FIELD.height); }
  else if (edge === 2) { x = range(random, 0, FIELD.width); y = FIELD.height + 50; }
  else { x = -50; y = range(random, 0, FIELD.height); }
  const angle = Math.atan2(FIELD.height / 2 - y, FIELD.width / 2 - x)
    + range(random, -0.6, 0.6);
  const speed = Math.min(
    ASTEROID.maxSpeed,
    (big ? ASTEROID.speed : ASTEROID.speed * 1.7) + (wave - 1) * ASTEROID.speedPerWave,
  );
  return makeAsteroid(x, y, angle, speed, big, random);
}

export function makeAsteroid(x, y, angle, speed, big, random) {
  const radius = big ? ASTEROID.bigRadius : ASTEROID.smallRadius;
  // A fixed jagged outline per rock, so each one reads as its own shape.
  const bumps = [];
  const count = big ? 11 : 8;
  for (let i = 0; i < count; i += 1) bumps.push(0.72 + random() * 0.5);
  return {
    kind: big ? KIND_BIG : KIND_SMALL,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rotation: random() * Math.PI * 2,
    spin: range(random, -1.2, 1.2),
    bumps,
    nearMissed: false,
  };
}

/** Drift and tumble; rocks wrap around the field edges like the belt does. */
export function driftAsteroid(rock, dt) {
  rock.x += rock.vx * dt;
  rock.y += rock.vy * dt;
  rock.rotation += rock.spin * dt;
  const m = rock.radius + 8;
  if (rock.x < -m) rock.x = FIELD.width + m;
  if (rock.x > FIELD.width + m) rock.x = -m;
  if (rock.y < -m) rock.y = FIELD.height + m;
  if (rock.y > FIELD.height + m) rock.y = -m;
}
