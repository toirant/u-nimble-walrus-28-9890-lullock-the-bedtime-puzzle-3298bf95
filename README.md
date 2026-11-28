# Lullock — the bedtime puzzle that dims you to sleep

A complete, original, playable web app: one slow rotating puzzle that gradually dims and quiets, then closes on a short breathing cue. No score, no timer, no fail state, no fast action — a calm wind-down for an adult who plays to switch off.

![u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)
![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/toirant/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)
![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/toirant/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)

[Lullock on make.fun](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

## How to play

Serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome. No install, no network — every script, sound and image is a file under `game/` or drawn in code.

- Three rings turn around the night dial: a moon ring, a star ring, a cloud ring.
- Click a ring (or press `1`, `2`, `3`, or `Tab`) to choose it, then drag it — or use `←` `→` — to turn it slowly home. Each ring turns at a gentle pace and settles with a soft chime when its shapes line up with the faint resting marks.
- Every settled ring dims the scene a step and quiets the sound a step. When all three rings rest, the session closes on four slow breaths: in for four seconds, out for six, then goodnight.
- Press `R` after the cue to begin again.

## How it is made

- All art is drawn on canvas in `game/src/render.js` — dusky sky, stars, crescent moon, the three rings — and all sound is made with the Web Audio API in `game/src/audio.js` (a slow chord, a low hum, one chime per settled ring). The game ships no image or sound files.
- `game/src/puzzle.js` is the dial: the rings, their targets, the gentle turn cap and the settle snap. `game/src/breath.js` is the closing breathing cue. `game/src/shots.js` stages the three screenshot scenes from the real session.
- `main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
