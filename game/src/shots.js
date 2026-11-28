// Lullock — the screenshot scenes behind ?shot=start|play|end.
// Each scene sets the real session to a point in its own arc and renders one frame,
// so the pictures are the game itself at the start, mid-dim, and the breathing cue.

import { SEED } from './config.js';

/** Put `session` at the named point of the session and return nothing; the loop draws it. */
export function stageShot(name, session) {
  const { dial, cue } = session;
  if (name === 'play') {
    // Two rings home, the third still turning: the scene half dimmed.
    settleRings(dial, 2);
    return;
  }
  if (name === 'end') {
    // All rings home and the breathing cue mid-breath: the dimmest, quietest frame.
    settleRings(dial, 3);
    cue.start();
    cue.phase = 'in';
    cue.phaseLeft = 2;
    return;
  }
  // start: a fresh dial, nothing settled, the night at its brightest.
  dial.reset(SEED);
}

/** Settle the first `count` rings exactly home, as if the player had turned them there. */
function settleRings(dial, count) {
  dial.reset(SEED);
  for (let i = 0; i < count && i < dial.rings.length; i += 1) {
    const ring = dial.rings[i];
    ring.angle = ring.target;
    ring.settled = true;
    dial.settledCount += 1;
  }
  dial.allSettled = dial.settledCount >= dial.rings.length;
}
