// Everything the player sees, painted on one canvas in a fixed 1280x720 logical
// field that scales to the window. A deep indigo night, a moon dial at its centre,
// stars that fade as the session dims, and a breathing ring that closes the night.
// Nothing flashes, nothing rushes: every change is a slow fade.
import { BREATH, DIAL, FIELD, FONT_BODY, FONT_TITLE, PALETTE, TOP_ANGLE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

/** A four-point star, the marker at the top of the dial and the settled notches' light. */
function drawStar(ctx, x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
}

/** A moon phase: a cream disc with a shadow disc slid across it, so the light waxes and wanes. */
function drawMoon(ctx, x, y, radius, light, dim) {
  const cream = PALETTE.moon;
  ctx.globalAlpha = 0.25 + 0.75 * light;
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  // The shadow: slid fully across for a new moon, clear of the disc for a full one.
  const offset = (1 - light) * radius * 1.7;
  ctx.globalAlpha = (0.35 + 0.65 * dim) * (1 - light * 0.85);
  ctx.fillStyle = PALETTE.dialFace;
  ctx.beginPath();
  ctx.arc(x + offset, y - offset * 0.25, radius * 0.98, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /** Fit the 1280x720 field into the window, letterboxed, and return the transform. */
  function fit() {
    const width = canvas.width;
    const height = canvas.height;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    const offsetX = (width - FIELD.width * scale) / 2;
    const offsetY = (height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function paintSky(dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    void dim;
  }

  function paintStars(state, dim) {
    const time = state.time;
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.twinkle);
      ctx.globalAlpha = twinkle * (1 - dim * 0.55) * 0.9;
      ctx.fillStyle = PALETTE.starSoft;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function paintFireflies(state, dim, progress) {
    if (progress > 0.6) return;
    const fade = 1 - progress / 0.6;
    for (const fly of state.fireflies) {
      const x = fly.x + Math.sin(state.time * fly.speed + fly.phase) * fly.drift;
      const y = fly.y + Math.cos(state.time * fly.speed * 0.7 + fly.phase) * 8;
      const glow = 0.35 + 0.3 * Math.sin(state.time * fly.speed * 2 + fly.phase * 3);
      ctx.globalAlpha = Math.max(0, glow) * fade * (1 - dim * 0.4);
      ctx.fillStyle = PALETTE.firefly;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function paintDial(state, dial, dim) {
    const { x, y, outer, inner, hub } = dial;

    // The moon's halo behind the dial, softening as the room darkens.
    const halo = ctx.createRadialGradient(x, y, inner * 0.4, x, y, outer * 1.5);
    halo.addColorStop(0, 'rgba(236, 229, 207, 0.10)');
    halo.addColorStop(1, 'rgba(236, 229, 207, 0)');
    ctx.globalAlpha = 1 - dim * 0.6;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, outer * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // The dial's face and rim.
    ctx.fillStyle = PALETTE.dialFace;
    ctx.beginPath();
    ctx.arc(x, y, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.dialRim;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, inner, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.dialLine;
    ctx.lineWidth = 1;
    ctx.stroke();

    // The eight notches, each a moon in its phase, around the rim.
    const notchRadius = (outer + inner) / 2;
    for (const notch of dial.notches) {
      const nx = x + Math.cos(notch.angle) * notchRadius;
      const ny = y + Math.sin(notch.angle) * notchRadius;
      drawMoon(ctx, nx, ny, 26, notch.light, dim);
      if (notch.settled) {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = PALETTE.star;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(nx, ny, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawStar(ctx, nx, ny - 40, 5, PALETTE.star);
      }
    }

    // The hub: a quiet crescent at the dial's centre.
    drawMoon(ctx, x, y, hub * 0.62, 0.85, dim);

    // The fixed star at the top, where each notch comes to rest.
    const markerX = x + Math.cos(TOP_ANGLE) * (outer + 34);
    const markerY = y + Math.sin(TOP_ANGLE) * (outer + 34);
    const pulse = 0.75 + 0.25 * Math.sin(state.time * 0.8);
    ctx.globalAlpha = pulse * (1 - dim * 0.3);
    drawStar(ctx, markerX, markerY, 13, PALETTE.star);
    ctx.globalAlpha = 1;
  }

  function paintProgressDots(state) {
    const count = state.settledCount;
    for (let index = 0; index < 8; index += 1) {
      const x = 640 - 84 + index * 24;
      ctx.globalAlpha = index < count ? 0.95 : 0.3;
      ctx.fillStyle = index < count ? PALETTE.star : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(x, 668, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function paintText(text, x, y, font, colour, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }

  function paintTitle(state, dim) {
    paintText('Lullock', 640, 88, `64px ${FONT_TITLE}`, PALETTE.text, 0.95);
    paintText('a slow puzzle for switching off', 640, 132, `19px ${FONT_BODY}`, PALETTE.muted, 0.9);
    paintText('drag the dial · or press ← → · then press space to begin', 640, 640, `16px ${FONT_BODY}`, PALETTE.faint, 0.9);
    paintText('eight moons, one breath — no score, no timer, nothing to win', 640, 666, `15px ${FONT_BODY}`, PALETTE.faint, 0.8);
    void state;
    void dim;
  }

  function paintHint(dim) {
    paintText('turn the dial, slowly', 640, 640, `16px ${FONT_BODY}`, PALETTE.faint, 0.85 * (1 - dim * 0.5));
  }

  function paintBreath(world, dim) {
    const breath = world.breath();
    const cycle = BREATH.in + BREATH.holdIn + BREATH.out + BREATH.holdOut;
    void cycle;
    // The ring breathes: out on the inhale, back on the exhale, resting between.
    // It never grows past the text below it.
    let radius = 84;
    let label = 'breathe in';
    if (breath.stage === 'in') {
      const ease = 1 - Math.pow(1 - breath.through, 2);
      radius = 84 + 56 * ease;
      label = 'breathe in';
    } else if (breath.stage === 'holdIn') {
      radius = 140;
      label = 'hold';
    } else if (breath.stage === 'out') {
      const ease = breath.through * breath.through;
      radius = 140 - 56 * ease;
      label = 'breathe out';
    } else {
      radius = 84;
      label = 'rest';
    }
    const glow = ctx.createRadialGradient(640, 360, 10, 640, 360, radius + 60);
    glow.addColorStop(0, 'rgba(217, 210, 184, 0.16)');
    glow.addColorStop(1, 'rgba(217, 210, 184, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(640, 360, radius + 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(640, 360, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    paintText(label, 640, 360, `34px ${FONT_TITLE}`, PALETTE.text, 0.95);
    paintText(`breath ${breath.index + 1} of ${BREATH.count}`, 640, 524, `16px ${FONT_BODY}`, PALETTE.muted, 0.85);
    paintText('let the day go', 640, 552, `15px ${FONT_BODY}`, PALETTE.faint, 0.7);
    void dim;
  }

  function paintDone() {
    paintText('good night', 640, 300, `56px ${FONT_TITLE}`, PALETTE.text, 0.95);
    paintText('the dial is still · sleep well', 640, 360, `18px ${FONT_BODY}`, PALETTE.muted, 0.9);
    paintText('press R or click to turn the dial again', 640, 640, `15px ${FONT_BODY}`, PALETTE.faint, 0.8);
  }

  function paintSound(muted) {
    paintText(muted ? 'sound off · M to turn it on' : 'sound on · M to mute', 640, 40, `13px ${FONT_BODY}`, PALETTE.faint, 0.7);
  }

  return {
    draw(world, screen, muted) {
      const state = world.state;
      const progress = world.progress();
      const dim = world.dim();
      fit();
      paintSky(dim);
      paintStars(state, dim);
      if (screen === SCREEN_BREATH || screen === SCREEN_DONE) {
        // The closing screens are the darkest of all: the dial has gone quiet.
        ctx.fillStyle = `rgba(4, 6, 14, ${0.25 + dim * 0.5})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      if (screen === SCREEN_TITLE) {
        paintDial(state, world.dial(), dim * 0.4);
        paintFireflies(state, dim, 0);
        paintTitle(state, dim);
      } else if (screen === SCREEN_PLAY) {
        paintDial(state, world.dial(), dim);
        paintFireflies(state, dim, progress);
        paintHint(dim);
        paintProgressDots(state);
      } else if (screen === SCREEN_BREATH) {
        paintBreath(world, dim);
      } else {
        paintDone();
      }
      // The dimming settles over everything last, smooth and even.
      if (dim > 0.01 && screen !== SCREEN_BREATH && screen !== SCREEN_DONE) {
        ctx.fillStyle = `rgba(4, 6, 14, ${dim * 0.7})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      paintSound(muted);
    },
  };
}
