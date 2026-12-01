// GARDEN BLOOM — keyboard and mouse. The game reads the input once a
// frame: a movement direction, the actions pressed since last read, and the
// clicks since last read (already in the playfield's logical coordinates).

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SELECT_RADISH = 4;
export const ACTION_SELECT_CARROT = 8;
export const ACTION_SELECT_PUMPKIN = 16;

/** A click on a bed plants, waters or harvests; a click on a seed slot buys it. */
const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const pressed = new Set();
  let pending = 0;
  let clicks = [];
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };

  /** The renderer's uniform fit: scale the 1280x720 field into the canvas box. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  function onKeyDown(event) {
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    pressed.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') pending |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') pending |= ACTION_PAUSE;
    else if (event.code === 'Digit1') pending |= ACTION_SELECT_RADISH;
    else if (event.code === 'Digit2') pending |= ACTION_SELECT_CARROT;
    else if (event.code === 'Digit3') pending |= ACTION_SELECT_PUMPKIN;
  }

  function onKeyUp(event) {
    pressed.delete(event.code);
  }

  function onPointerDown(event) {
    const point = toLogical(event.clientX, event.clientY);
    clicks.push(point);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  }

  function onPointerMove(event) {
    const point = toLogical(event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('mousemove', onPointerMove);
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    if (touch) {
      event.preventDefault();
      onPointerDown({ clientX: touch.clientX, clientY: touch.clientY });
    }
  }, { passive: false });

  return {
    /** The wished walk direction, -1/0/1 on each axis. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of pressed) {
        const d = MOVE_KEYS[code];
        if (d) {
          x += d[0];
          y += d[1];
        }
      }
      return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    },
    /** The actions pressed since the last read, then cleared. */
    takeActions() {
      const actions = pending;
      pending = 0;
      return actions;
    },
    /** The clicks since the last read, then cleared. */
    takeClicks() {
      const list = clicks;
      clicks = [];
      return list;
    },
    mouse,
  };
}
