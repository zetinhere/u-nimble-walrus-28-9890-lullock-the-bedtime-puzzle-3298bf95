// The screenshot scenes behind ?shot=start|play|dim|breath. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot that aims the next unsettled notch at the top star and waits for it to
// settle, so the frame is what a real session looks like and the same seed always
// gives the same frame.
import { STEP, TOP_ANGLE } from './config.js';
import { EVENT_BREATH, EVENT_SETTLE } from './world.js';
import { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE_SECONDS = 2;
const SETTLE_WAIT_SECONDS = 120;

/** The angle the dial must reach for the next unsettled notch to sit on the top star. */
function aimAtNextNotch(world) {
  const state = world.state;
  for (let index = 0; index < state.settled.length; index += 1) {
    if (state.settled[index]) continue;
    const notchAngle = state.angle + index * ((Math.PI * 2) / state.settled.length);
    let delta = TOP_ANGLE - notchAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return state.angle + delta;
  }
  return null;
}

/** Step the world until `count` notches have settled, aiming each one at the top star. */
function settleCount(world, count) {
  for (let index = 0; index < SETTLE_WAIT_SECONDS / STEP; index += 1) {
    if (world.state.settledCount >= count) return;
    const aim = aimAtNextNotch(world);
    world.step(STEP, 0, aim);
  }
}

/** Let the world run on for a few seconds with no input, so stars and fireflies drift. */
function idle(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) world.step(STEP, 0, null);
}

/**
 * Set `world` to the named scene (start, play, dim or breath; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'dim' && name !== 'breath') {
    idle(world, SAMPLE_SECONDS);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    settleCount(world, 3);
    idle(world, SAMPLE_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    settleCount(world, 7);
    idle(world, SAMPLE_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  // Breath: settle all eight, then run the cue to the middle of its first inhale.
  settleCount(world, 8);
  for (let index = 0; index < 2 / STEP; index += 1) {
    world.step(STEP, 0, null);
    if (world.state.breathTime >= 2) break;
  }
  void EVENT_BREATH;
  void EVENT_SETTLE;
  return { screen: world.state.phase === 'done' ? SCREEN_DONE : SCREEN_BREATH };
}
