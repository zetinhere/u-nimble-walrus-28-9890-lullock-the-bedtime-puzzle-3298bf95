// Keyboard and pointer input. Held arrow keys turn the dial a little at a time;
// dragging the dial by its rim turns it where the hand goes, and the world caps
// how fast it can follow, so the turn stays slow whatever the hand does. One-shot
// presses (start, restart, mute) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.

import { DIAL, FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = 0;
  let dragTarget = null;

  /** Client coordinates into the field's logical coordinates. */
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  /** The angle of a point around the dial's centre, in radians. */
  function angleAround(point) {
    return Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
  }

  function pointerAngle(event) {
    return angleAround(toLogical(event));
  }

  /** Is this point on the dial's rim, where a hand would take hold of it? */
  function onDial(event) {
    const point = toLogical(event);
    const distance = Math.hypot(point.x - DIAL.x, point.y - DIAL.y);
    return distance > DIAL.inner * 0.6 && distance < DIAL.outer + 40;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragTarget = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (onDial(event)) {
      dragging = true;
      dragAngle = pointerAngle(event);
      dragTarget = null;
      canvas.setPointerCapture(event.pointerId);
    } else {
      actions |= ACTION_CONFIRM;
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    let delta = angle - dragAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    dragAngle = angle;
    dragTarget = (dragTarget ?? 0) + delta;
  });
  function endDrag() {
    dragging = false;
    dragTarget = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /**
     * The drag's target angle, or null when the pointer is not dragging: the world
     * takes it as an absolute target and eases the dial toward it. The value is a
     * running total, so the caller adds the world's current angle to it once.
     */
    dragDelta() {
      return dragTarget;
    },
    /** Whether the pointer is holding the dial right now. */
    isDragging() {
      return dragging;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
