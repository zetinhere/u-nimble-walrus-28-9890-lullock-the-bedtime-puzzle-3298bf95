// The night sound, made by the browser itself: a low two-note drone that hums under
// the whole session and a soft chime each time a notch settles. No audio files, no
// network. The drone starts only after the first gesture (browsers require one) and
// its loudness follows the session's quieting: as the scene dims, the hum fades too.
import { CHIME, DRONE, QUIET_DEPTH } from './config.js';

/** A slow swell that keeps the drone from sitting dead flat. */
const SWELL_SECONDS = 9;

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let started = false;
  let quiet = 0;

  /** Build the drone graph the first time the player touches anything. */
  function start() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(master);
      master.connect(context.destination);
      for (const frequency of [DRONE.low, DRONE.high]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        voice.detune.value = (frequency === DRONE.low ? -4 : 3);
        const voiceGain = context.createGain();
        voiceGain.gain.value = 0.5;
        voice.connect(voiceGain);
        voiceGain.connect(filter);
        voice.start();
      }
      // A slow swell in and out, so the hum breathes with the room.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 1 / SWELL_SECONDS;
      const swellGain = context.createGain();
      swellGain.gain.value = DRONE.baseGain * 0.35;
      swell.connect(swellGain);
      swellGain.connect(master.gain);
      swell.start();
      master.gain.setTargetAtTime(
        muted ? 0 : DRONE.baseGain * (1 - QUIET_DEPTH * quiet),
        context.currentTime,
        1.5,
      );
    } catch {
      context = null;
      master = null;
    }
  }

  return {
    /** Call on any gesture; harmless when already started. */
    start() {
      start();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    /** The session's quieting, 0 (full hum) to 1 (nearly silent): fades the master gain. */
    setQuiet(value) {
      quiet = Math.max(0, Math.min(1, value));
      if (context && master) {
        master.gain.setTargetAtTime(
          muted ? 0 : DRONE.baseGain * (1 - QUIET_DEPTH * quiet),
          context.currentTime,
          1.2,
        );
      }
    },
    /** One soft chime when a notch settles: a high sine falling to a lower one. */
    chime() {
      if (!context || !master || muted) return;
      try {
        const now = context.currentTime;
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.setValueAtTime(CHIME.from, now);
        voice.frequency.exponentialRampToValueAtTime(CHIME.to, now + CHIME.seconds);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(CHIME.gain, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + CHIME.seconds);
        voice.connect(gain);
        gain.connect(master);
        voice.start(now);
        voice.stop(now + CHIME.seconds + 0.1);
      } catch {
        // A chime that cannot sound is a missed chime, never a broken session.
      }
    },
    /** M toggles the sound; returns whether sound is on now. */
    toggleMute() {
      muted = !muted;
      if (context && master) {
        master.gain.setTargetAtTime(
          muted ? 0 : DRONE.baseGain * (1 - QUIET_DEPTH * quiet),
          context.currentTime,
          0.4,
        );
      }
      return !muted;
    },
    isMuted() {
      return muted;
    },
  };
}
