// Starfall Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 420,
  drag: 0.86,
  fireInterval: 0.16,
  bulletSpeed: 760,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** Score values. Shard and drone points are multiplied by the live multiplier. */
export const POINTS = {
  shard: 25,
  drone: 150,
  weaver: 200,
  asteroid: 50,
  asteroidSmall: 75,
  nearMiss: 50,
  waveBonus: 250,
};

export const MULTIPLIER = {
  max: 8,
  /** Seconds without a shard pickup before the multiplier starts falling. */
  decayDelay: 4,
  /** How fast it falls once the delay lapses, steps per second. */
  decayRate: 1.5,
};

export const SHARD = {
  radius: 9,
  interval: 1.1,
  intervalJitter: 0.7,
  driftSpeed: 46,
  life: 14,
};

export const DRONE = {
  radius: 15,
  chaserSpeed: 150,
  weaverSpeed: 185,
  /** Drones spawn this far outside the field edge. */
  spawnMargin: 40,
};

export const ASTEROID = {
  bigRadius: 34,
  smallRadius: 16,
  speed: 70,
  speedPerWave: 9,
  maxSpeed: 210,
};

/** How many drones and asteroids a wave fields, and how long the breather lasts. */
export const WAVE = {
  dronesBase: 3,
  dronesPerWave: 2,
  asteroidsBase: 2,
  asteroidsPerWave: 1,
  breatherSeconds: 3,
  max: 12,
};

/** One burst of particles per event; the pool is allocated once, at boot. */
export const POOL_SIZE = 256;

/** Signature palette: deep space, teal skiff, violet drones, orange asteroids, gold shards. */
export const PALETTE = {
  backdrop: '#070b1a',
  nebulaTeal: '#0e2a33',
  nebulaViolet: '#241a3d',
  player: '#2ee6c8',
  playerGlow: '#9ff5e6',
  drone: '#a78bfa',
  weaver: '#c084fc',
  asteroid: '#ff8a3d',
  asteroidSmall: '#ffb37a',
  shard: '#ffd166',
  bullet: '#e8fff9',
  text: '#f2f6ff',
  muted: '#8b93b8',
  danger: '#ff5d73',
  panel: '#121a30',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-run.best';
