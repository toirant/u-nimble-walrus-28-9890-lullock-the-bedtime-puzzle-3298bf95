// Lullock — the night dial's constants: palette, rings, pacing.
// Everything here is a choice about calm: low contrast, slow turns, no surprises.

/** The canvas the game draws on. */
export const VIEW = { width: 1280, height: 800 };

/** Soft night palette: dusky blue-violet, warm moonlight, faint starlight. */
export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#232c52',
  skyBottom: '#2e355e',
  moon: '#f4e8c8',
  moonGlow: 'rgba(244, 232, 200, 0.16)',
  star: '#dfe6ff',
  ringLine: 'rgba(223, 230, 255, 0.35)',
  ringSettled: 'rgba(244, 232, 200, 0.85)',
  text: '#e8e4d8',
  textDim: 'rgba(232, 228, 216, 0.62)',
  breath: '#c9d6ff',
};

/** One ring of the night dial: radius, how many shapes it carries, its target angle. */
export const RINGS = [
  { name: 'moon ring', radius: 118, shapes: 4, target: 0.35, glyph: 'moon' },
  { name: 'star ring', radius: 178, shapes: 6, target: -0.55, glyph: 'star' },
  { name: 'cloud ring', radius: 238, shapes: 5, target: 0.9, glyph: 'cloud' },
];

/** How far a ring may be from its target and still settle, in radians. */
export const SETTLE_WINDOW = 0.09;
/** The gentlest a ring may turn, in radians per second: nothing ever whips around. */
export const MAX_TURN_SPEED = 0.55;
/** How quickly a ring eases into its settled angle once it is close. */
export const SNAP_EASE = 2.2;
/** Seconds the dial rests after a ring settles before anything else happens. */
export const SETTLE_PAUSE = 1.4;

/** The dimming: overlay darkness from the first turn to the last breath. */
export const DIM = { start: 0.0, perRing: 0.16, breathing: 0.62 };
/** The quieting: master volume from the first turn to the last breath. */
export const QUIET = { start: 0.5, perRing: 0.11, breathing: 0.07 };

/** The closing breathing cue: four slow breaths, in for 4s, out for 6s. */
export const BREATH = { breaths: 4, inSeconds: 4, outSeconds: 6, holdSeconds: 0.8 };

/** The seed that lays out the stars and the dial, so every session opens the same. */
export const SEED = 20261128;
