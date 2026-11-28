// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The session moves between four screens: title, play, the breathing
// cue, and good night.
//
// ?seed=N fixes the night sky. ?shot=start|play|dim|breath (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { NOTCHES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH, EVENT_DONE, EVENT_SETTLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// A small handle for smoke tests and debugging: the session's live state.
window.__lullock = { world };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, audio.isMuted());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let dragBase = 0;
  let wasDragging = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each settle.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    world.reset();
    screen = SCREEN_PLAY;
    audio.start();
    announce('Lullock. Turn the dial, slowly. Eight moons, then a breath.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const on = audio.toggleMute();
      announce(on ? 'Sound on.' : 'Sound off.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      beginSession();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.start();
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) beginSession();
    }
  }

  function step() {
    // The drag's running total is relative to where the dial was when the hand
    // took hold of it; the world takes an absolute target angle.
    let drag = null;
    if (input.isDragging()) {
      if (!wasDragging) dragBase = world.state.angle;
      const delta = input.dragDelta();
      drag = delta === null ? world.state.target : dragBase + delta;
      wasDragging = true;
    } else {
      wasDragging = false;
    }
    const events = world.step(STEP, input.direction(), drag);
    audio.setQuiet(world.progress());
    if (events & EVENT_SETTLE) {
      audio.chime();
      announce(
        world.state.settledCount >= NOTCHES
          ? 'The last moon settles. Breathe now.'
          : `Moon ${world.state.settledCount} of ${NOTCHES} settles. The room dims a little.`,
      );
    }
    if (events & EVENT_BREATH) {
      screen = SCREEN_BREATH;
      announce('Breathe in… and out. Three slow breaths.');
    }
    if (events & EVENT_DONE) {
      screen = SCREEN_DONE;
      announce('Good night. The dial is still.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += delta;
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      // Title and good-night screens do not play, but the night still drifts.
      world.tick(delta);
      accumulator = 0;
    }
    renderer.draw(world, screen, audio.isMuted());
  }

  announce('Lullock. A slow puzzle for switching off. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
