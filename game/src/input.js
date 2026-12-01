// Keyboard and pointer input. Held keys give a steering vector; one-shot
// presses (start, restart, pause) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted
// twice. The mouse aims the skiff's blaster; holding Space fires too, but
// the gun auto-fires anyway, so the game is playable on keys alone.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const FIRE = new Set(['Space']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false, fire: false };
  let actions = 0;
  // Aim in playfield coordinates; updated from the pointer, defaulting to
  // straight up so a keyboard-only player still shoots somewhere useful.
  const aim = { x: 640, y: 0 };

  function aimFromEvent(event) {
    const rect = target.getBoundingClientRect();
    // Same letterboxed mapping the renderer uses: the 1280x720 field is
    // scaled by min(w/1280, h/720) and centred in the canvas.
    const s = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * s) / 2;
    const oy = (rect.height - 720 * s) / 2;
    aim.x = (event.clientX - rect.left - ox) / s;
    aim.y = (event.clientY - rect.top - oy) / s;
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (FIRE.has(event.code)) {
      held.fire = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    }
    else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (FIRE.has(event.code)) held.fire = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.up = false;
    held.down = false;
    held.left = false;
    held.right = false;
    held.fire = false;
  });
  target.addEventListener('pointermove', aimFromEvent);
  target.addEventListener('pointerdown', (event) => {
    aimFromEvent(event);
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Steering vector, each axis -1, 0 or 1. */
    steer() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
      };
    },
    firing() {
      return held.fire;
    },
    aimPoint() {
      return aim;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
