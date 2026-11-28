# u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/zetinhere/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/zetinhere/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** — one slow rotating puzzle for switching off. Drag the moon dial (or press ← →) to turn it at a gentle pace and settle its eight moons, one by one, onto the star at the top. Each settled moon dims the room and quiets the night hum a little more, until a short breathing cue — three slow breaths in and out — closes the session. No score, no timer, no fail state, no fast action: a calm wind-down for an adult who plays to switch off.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests, no install. The sound is made by the browser itself (WebAudio); press M to mute, R to start the dial again.

## How a session goes

- **Title** — the night, the dial, eight dark moons. Press Space or click to begin.
- **Play** — drag the dial's rim or hold ← →. It turns slowly, however fast your hand moves, and a moon settles only when it comes to rest on the top star. Eight moons, eight small softenings of light and sound.
- **Breathing** — after the eighth moon, the dial goes quiet and a ring breathes with you: in for four, hold, out for five, three times.
- **Good night** — the session ends still. Press R or click to turn the dial again.

## Layout

- `game/` — the playable app (plain static files, no library, no network)
- `game/src/` — one file per job: `config.js` tuning and palette, `random.js` seeded night sky, `world.js` the dial and the wind-down, `input.js` drag and keys, `audio.js` the night hum and the settle chime, `render.js` the night sky and the breathing ring, `shots.js` the staged screenshot scenes, `main.js` the loop
- `screenshots/` — real renders of the app, staged with `?shot=…` (see `shots.json`)
- `main.ts` — the make.fun hand-in program

---

<sub>Entered on [make.fun](https://make.fun/?ref=jc69fpy6&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
