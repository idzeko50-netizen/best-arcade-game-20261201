// The painter: one canvas, one fixed 1280x720 logical field scaled to the
// window. Everything is drawn shapes — no images, no fonts fetched — in the
// teal / violet / orange signature palette on deep space.
import { FIELD, PALETTE } from './config.js';
import { KIND_WEAVER } from './drones.js';
import { KIND_BIG } from './asteroids.js';
import { drawHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawBackground(state) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    const ox = (w - FIELD.width * scale) / 2;
    const oy = (h - FIELD.height * scale) / 2;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    // Two soft nebulae, drawn once a frame from fixed positions.
    nebula(240, 150, 340, PALETTE.nebulaTeal);
    nebula(1020, 560, 380, PALETTE.nebulaViolet);
    nebula(980, 110, 200, '#1a2b4d');
    for (const star of state.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = tw * (0.35 + star.layer * 0.25);
      ctx.fillStyle = star.layer === 2 ? '#cfe8ff' : '#e8ecff';
      ctx.fillRect(star.x - star.size / 2, star.y - star.size / 2, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    return { scale, ox, oy };
  }

  function nebula(x, y, r, colour) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(7, 11, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShard(shard) {
    const pulse = 0.75 + 0.25 * Math.sin(shard.twinkle);
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(Math.PI / 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.shard;
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 12;
    const s = shard.radius * 0.9;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawAsteroid(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);
    ctx.beginPath();
    const n = rock.bumps.length;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const r = rock.radius * rock.bumps[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = rock.kind === KIND_BIG ? '#3a2417' : '#4a2c14';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = rock.kind === KIND_BIG ? PALETTE.asteroid : PALETTE.asteroidSmall;
    ctx.shadowColor = PALETTE.asteroid;
    ctx.shadowBlur = 10;
    ctx.stroke();
    // A crater dot so each rock has a face.
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 138, 61, 0.35)';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.15, rock.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDrone(drone) {
    const violet = drone.kind === KIND_WEAVER ? PALETTE.weaver : PALETTE.drone;
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.atan2(drone.vy, drone.vx) + Math.PI / 2);
    ctx.shadowColor = violet;
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#241a3d';
    ctx.strokeStyle = violet;
    ctx.lineWidth = 2.5;
    // A dart: pointed nose, swept wings, a glowing eye.
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 8);
    ctx.lineTo(0, 13);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(player) {
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle + Math.PI / 2);
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 18;
    // The courier skiff: a slim hull, swept wings, a gold cockpit stripe.
    ctx.fillStyle = '#0e3a34';
    ctx.strokeStyle = PALETTE.player;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(14, 12);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(-6, 7);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(3.5, -2);
    ctx.lineTo(-3.5, -2);
    ctx.closePath();
    ctx.fill();
    // Engine flare, brighter when the skiff is moving fast.
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 40) {
      ctx.fillStyle = 'rgba(46, 230, 200, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(0, 12 + 8 + speed * 0.03);
      ctx.lineTo(4, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 20px ' + 'system-ui, sans-serif';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld(state) {
    for (const shard of state.shards) drawShard(shard);
    for (const rock of state.asteroids) drawAsteroid(rock);
    for (const drone of state.drones) drawDrone(drone);
    ctx.fillStyle = PALETTE.bullet;
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 8;
    for (const b of state.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    drawPlayer(state.player);
    drawParticles(state);
    drawFloaters(state);
  }

  return {
    draw(state, screen, best) {
      const view = drawBackground(state);
      ctx.save();
      ctx.translate(view.ox, view.oy);
      ctx.scale(view.scale, view.scale);
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      drawWorld(state);
      drawHud(ctx, state, best);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      else if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
      else if (state.breather > 0) drawBreather(ctx, state);
      ctx.restore();
    },
  };
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(7, 11, 26, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, state) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.shard;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A COURIER RUN THROUGH THE BELT', FIELD.width / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 92px system-ui, sans-serif';
  ctx.fillText('STARFALL', FIELD.width / 2, 258);
  ctx.fillStyle = PALETTE.player;
  ctx.fillText('RUN', FIELD.width / 2, 348);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '400 19px system-ui, sans-serif';
  ctx.fillText('Fly with WASD or arrows. Your blaster fires on its own — aim with the mouse.', FIELD.width / 2, 408);
  ctx.fillText('Catch star shards to raise your multiplier. Drones hunt you. Rocks split when shot.', FIELD.width / 2, 438);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('PRESS SPACE TO LAUNCH', FIELD.width / 2, 512);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('P pauses · R restarts after game over', FIELD.width / 2, 548);
}

function drawPaused(ctx) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '400 19px system-ui, sans-serif';
  ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, FIELD.height / 2 + 34);
}

function drawGameOver(ctx, state, best) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 218);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 292);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 378);
  ctx.fillStyle = PALETTE.shard;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  ·  BEST ${best}`, FIELD.width / 2, 436);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText(`${state.kills} drones and rocks destroyed · ${state.shardsCollected} shards collected`, FIELD.width / 2, 478);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 548);
}

function drawBreather(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.player;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave + 1} INCOMING`, FIELD.width / 2, FIELD.height / 2 - 40);
}
