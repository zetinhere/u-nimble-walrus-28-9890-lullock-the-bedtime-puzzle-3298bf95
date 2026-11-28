// The session's state: one dial, eight moon-phase notches, and the slow wind-down
// they drive. The dial turns only at a gentle pace, settles one notch at a time
// onto the star at the top, and each settled notch dims the room and quiets the
// hum a little more. After the eighth notch the session closes on a breathing cue.
import {
  BREATH, CATCH_ANGLE, DIAL, DIM_DEPTH, EASE, FIREFLIES, MAX_TURN, NOTCHES,
  SETTLE_REST, SNAP_ANGLE, SNAP_SPEED, STARS, TOP_ANGLE,
} from './config.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_DONE = 4;

const NOTCH_STEP = (Math.PI * 2) / NOTCHES;

/** Moonlight on each notch, waxing to full and waning back: new, crescent, half, gibbous, full... */
export const PHASE_LIGHT = [0.06, 0.3, 0.55, 0.8, 1, 0.8, 0.55, 0.3];

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function createWorld(random) {
  // The night sky, placed once from the seed: stars that twinkle slowly, fireflies
  // that drift low over the field. Both fade as the session dims.
  const stars = [];
  for (let index = 0; index < STARS; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 560,
      size: 0.6 + random() * 1.7,
      twinkle: random() * Math.PI * 2,
      speed: 0.25 + random() * 0.5,
    });
  }
  const fireflies = [];
  for (let index = 0; index < FIREFLIES; index += 1) {
    fireflies.push({
      x: random() * 1280,
      y: 520 + random() * 160,
      drift: 6 + random() * 14,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.35,
    });
  }

  // The dial starts half a notch off the top star, so the first moon is a short
  // turn away and nothing settles before the player touches it.
  const START_ANGLE = Math.PI / NOTCHES;

  const state = {
    angle: START_ANGLE,
    target: START_ANGLE,
    velocity: 0,
    settled: new Array(NOTCHES).fill(false),
    settledCount: 0,
    rest: 0,
    time: 0,
    phase: 'title',
    breathTime: 0,
    stars,
    fireflies,
  };

  /** The angle of notch `index` on the dial right now. */
  function notchAngle(index) {
    return state.angle + index * NOTCH_STEP;
  }

  /** How far notch `index` sits from the top marker, in radians. */
  function distanceToTop(index) {
    return Math.abs(wrapAngle(notchAngle(index) - TOP_ANGLE));
  }

  /** The unsettled notch nearest the top, or null when all eight have settled. */
  function nextNotch() {
    let best = null;
    let bestDistance = Infinity;
    for (let index = 0; index < NOTCHES; index += 1) {
      if (state.settled[index]) continue;
      const distance = distanceToTop(index);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    return best === null ? null : { index: best, distance: bestDistance };
  }

  return {
    state,

    /** A fresh session: the dial back at the start, no notch settled, the room lit. */
    reset() {
      state.angle = START_ANGLE;
      state.target = START_ANGLE;
      state.velocity = 0;
      state.settled.fill(false);
      state.settledCount = 0;
      state.rest = 0;
      state.time = 0;
      state.phase = 'play';
      state.breathTime = 0;
    },

    /** Begin the closing breathing cue. */
    startBreath() {
      state.phase = 'breath';
      state.breathTime = 0;
    },

    /** Let the night drift on a screen with no play: stars twinkle, fireflies wander. */
    tick(dt) {
      state.time += dt;
    },

    /** 0 at the first turn, 1 when the last notch settles: drives dimming and quieting. */
    progress() {
      const whole = state.settledCount / NOTCHES;
      if (state.settledCount >= NOTCHES) return 1;
      const next = nextNotch();
      if (next === null) return 1;
      const approach = Math.max(0, 1 - next.distance / NOTCH_STEP);
      return whole + approach / NOTCHES;
    },

    /** How much light the room has lost, 0 (first turn) to DIM_DEPTH (last notch). */
    dim() {
      return DIM_DEPTH * this.progress();
    },

    /** Where the breathing cue is: which breath, which part of it, and how far through. */
    breath() {
      const cycle = BREATH.in + BREATH.holdIn + BREATH.out + BREATH.holdOut;
      const total = BREATH.count * cycle;
      const time = Math.min(state.breathTime, total);
      const index = Math.min(BREATH.count - 1, Math.floor(time / cycle));
      const within = time - index * cycle;
      let stage = 'in';
      let through = within / BREATH.in;
      if (within >= BREATH.in + BREATH.holdIn + BREATH.out) {
        stage = 'holdOut';
        through = (within - BREATH.in - BREATH.holdIn - BREATH.out) / BREATH.holdOut;
      } else if (within >= BREATH.in + BREATH.holdIn) {
        stage = 'out';
        through = (within - BREATH.in - BREATH.holdIn) / BREATH.out;
      } else if (within >= BREATH.in) {
        stage = 'holdIn';
        through = (within - BREATH.in) / BREATH.holdIn;
      }
      return { index, stage, through, done: state.breathTime >= total };
    },

    /**
     * Advance the session one fixed step. `turn` is -1, 0 or 1 from the keys, and
     * `drag` is a target angle in radians when the pointer is dragging the dial.
     * Returns EVENT_* flags: a settle, the start of the breathing cue, its end.
     */
    step(dt, turn, drag) {
      let events = 0;
      state.time += dt;
      if (state.phase === 'breath') {
        state.breathTime += dt;
        if (this.breath().done) {
          state.phase = 'done';
          events |= EVENT_DONE;
        }
        return events;
      }
      if (state.phase !== 'play') return events;

      // The magnetic catch: when an unsettled notch nears the top star, the dial
      // is drawn to it and the hand's turning is set aside until it settles, so a
      // held key cannot spin the dial past a notch without settling it.
      const approaching = nextNotch();
      if (state.rest <= 0 && approaching !== null && approaching.distance < CATCH_ANGLE) {
        state.target = state.angle + wrapAngle(TOP_ANGLE - notchAngle(approaching.index));
      } else if (drag !== null && drag !== undefined) state.target = drag;
      else if (turn !== 0) state.target += turn * MAX_TURN * dt;

      // The dial follows the hand like turning through honey: it speeds up gently
      // and never faster than the cap, so a fast drag cannot spin it.
      const wanted = Math.max(-MAX_TURN, Math.min(MAX_TURN, (state.target - state.angle) * 2));
      state.velocity += (wanted - state.velocity) * Math.min(1, EASE * dt);
      state.angle += state.velocity * dt;
      if (state.rest > 0) state.rest -= dt;

      // Settle: a slow dial with an unsettled notch near the top eases it into place.
      if (state.rest <= 0 && Math.abs(state.velocity) < SNAP_SPEED) {
        const next = nextNotch();
        if (next !== null && next.distance < SNAP_ANGLE) {
          state.angle += wrapAngle(TOP_ANGLE - notchAngle(next.index));
          state.velocity = 0;
          state.settled[next.index] = true;
          state.settledCount += 1;
          state.rest = SETTLE_REST;
          events |= EVENT_SETTLE;
          if (state.settledCount >= NOTCHES) {
            this.startBreath();
            events |= EVENT_BREATH;
          }
        }
      }
      return events;
    },

    /** The dial's face, for the renderer: centre, notches with their moonlight. */
    dial() {
      return {
        x: DIAL.x,
        y: DIAL.y,
        outer: DIAL.outer,
        inner: DIAL.inner,
        hub: DIAL.hub,
        notches: Array.from({ length: NOTCHES }, (_, index) => ({
          angle: notchAngle(index),
          light: PHASE_LIGHT[index],
          settled: state.settled[index],
        })),
      };
    },
  };
}
