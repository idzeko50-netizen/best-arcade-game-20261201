// The HUD: score top centre, skiffs top left, wave and best top right, and
// the multiplier meter under the score. Canvas-drawn in the same art as the
// world, so a screenshot always shows the full arcade frame.
import { FIELD, PALETTE } from './config.js';

export function drawHud(ctx, state, best) {
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, large and tabular so it never jitters as it grows.
  ctx.textAlign = 'center';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 52);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('S C O R E', FIELD.width / 2, 72);
  // Multiplier meter under the score: eight pips, filled as it climbs.
  const pipW = 22;
  const pipGap = 6;
  const totalW = 8 * pipW + 7 * pipGap;
  let x = FIELD.width / 2 - totalW / 2;
  const y = 84;
  for (let i = 1; i <= 8; i += 1) {
    ctx.fillStyle = i <= state.multiplier ? PALETTE.shard : 'rgba(139, 147, 184, 0.25)';
    ctx.fillRect(x, y, pipW, 7);
    x += pipW + pipGap;
  }
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = state.multiplier > 1 ? PALETTE.shard : PALETTE.muted;
  ctx.fillText(`x${state.multiplier}`, FIELD.width / 2, y + 26);
  // Lives, top left, as little skiffs.
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('S K I F F S', 28, 34);
  for (let i = 0; i < state.lives; i += 1) {
    const sx = 40 + i * 30;
    ctx.save();
    ctx.translate(sx, 56);
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Wave and best, top right.
  ctx.textAlign = 'right';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 40);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`BEST ${best}`, FIELD.width - 28, 62);
}
