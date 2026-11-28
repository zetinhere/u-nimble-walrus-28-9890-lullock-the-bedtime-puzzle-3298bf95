// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Lullock is one slow session: eight moon-phase notches around a
// dial, turned at a gentle pace, each settled notch dimming the room and quieting
// the hum a little more, until a short breathing cue closes the night.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The playfield is a fixed 1280x720 logical area; the renderer scales it to the window. */
export const FIELD = { width: 1280, height: 720 };

/** The dial: eight notches, one for each moon phase from new to full and back. */
export const NOTCHES = 8;

/** How fast the dial is ever allowed to turn, radians per second: a slow hand, never a spin. */
export const MAX_TURN = 0.38;

/** How quickly the dial catches up to where the hand asks it to be (per second). */
export const EASE = 1.6;

/** Within this angle of the top marker, a slow dial settles into its notch. */
export const SNAP_ANGLE = 0.16;

/** Within this wider angle, the dial is drawn toward the top star and the hand's turning is set aside until it settles. */
export const CATCH_ANGLE = 0.3;

/** The dial only settles when it is turning slower than this (radians per second). */
export const SNAP_SPEED = 0.06;

/** Seconds the dial rests after a settle before the next notch can settle. */
export const SETTLE_REST = 0.9;

/** How much of the light is gone by the last notch (1 = pitch black; 0.78 leaves a glow). */
export const DIM_DEPTH = 0.78;

/** How much of the sound is gone by the last notch. */
export const QUIET_DEPTH = 0.78;

/** The breathing cue: three slow breaths, in / hold / out / hold, in seconds. */
export const BREATH = { in: 4, holdIn: 1, out: 5, holdOut: 1, count: 3 };

/** The dial's centre and size on the 1280x720 field. */
export const DIAL = { x: 640, y: 390, outer: 200, inner: 136, hub: 42 };

/** The top of the dial, where the fixed star marker sits. */
export const TOP_ANGLE = -Math.PI / 2;

export const PALETTE = {
  skyTop: '#1b2242',
  skyMid: '#12172e',
  skyLow: '#0a0d1d',
  dialFace: '#232a4a',
  dialRim: '#4a5480',
  dialLine: '#6d77a8',
  moon: '#ece5cf',
  moonDim: '#b9b39e',
  star: '#e8c98a',
  starSoft: '#cbb98e',
  firefly: '#d8c98a',
  text: '#ece5cf',
  muted: '#a9a58f',
  faint: '#7d7a6c',
  breathRing: '#d9d2b8',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Stars and fireflies: counts and the seed that places them. */
export const STARS = 110;
export const FIREFLIES = 14;

/** The night hum: two low sines a fifth apart, and the chime that marks a settle. */
export const DRONE = { low: 98, high: 147, baseGain: 0.05 };
export const CHIME = { from: 660, to: 440, seconds: 2.4, gain: 0.12 };
