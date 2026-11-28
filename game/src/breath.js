// Lullock — the closing breathing cue: four slow breaths that end the session.
// In for four seconds, a short hold, out for six, then the night says goodnight.

import { BREATH } from './config.js';

/** The cue's phases, in order: in, hold, out, then done. */
export const BREATH_PHASES = {
  IN: 'in',
  HOLD: 'hold',
  OUT: 'out',
  DONE: 'done',
};

export class BreathingCue {
  constructor() {
    this.active = false;
    this.breath = 0;
    this.phase = BREATH_PHASES.IN;
    this.phaseLeft = BREATH.inSeconds;
  }

  /** Start the cue from the first breath in. */
  start() {
    this.active = true;
    this.breath = 1;
    this.phase = BREATH_PHASES.IN;
    this.phaseLeft = BREATH.inSeconds;
  }

  /** Step the cue forward; returns true on the frame the last breath ends. */
  update(seconds) {
    if (!this.active || this.phase === BREATH_PHASES.DONE) return false;
    this.phaseLeft -= seconds;
    if (this.phaseLeft > 0) return false;
    if (this.phase === BREATH_PHASES.IN) {
      this.phase = BREATH_PHASES.HOLD;
      this.phaseLeft = BREATH.holdSeconds;
    } else if (this.phase === BREATH_PHASES.HOLD) {
      this.phase = BREATH_PHASES.OUT;
      this.phaseLeft = BREATH.outSeconds;
    } else {
      if (this.breath >= BREATH.breaths) {
        this.phase = BREATH_PHASES.DONE;
        return true;
      }
      this.breath += 1;
      this.phase = BREATH_PHASES.IN;
      this.phaseLeft = BREATH.inSeconds;
    }
    return false;
  }

  /** How full the breathing circle should be, 0 at empty lungs, 1 at full. */
  fullness() {
    if (this.phase === BREATH_PHASES.IN) {
      return 1 - this.phaseLeft / BREATH.inSeconds;
    }
    if (this.phase === BREATH_PHASES.HOLD) return 1;
    if (this.phase === BREATH_PHASES.OUT) {
      return this.phaseLeft / BREATH.outSeconds;
    }
    return 0.15;
  }

  /** The words the cue shows right now. */
  words() {
    if (this.phase === BREATH_PHASES.IN) return 'breathe in…';
    if (this.phase === BREATH_PHASES.HOLD) return 'hold, softly…';
    if (this.phase === BREATH_PHASES.OUT) return 'breathe out…';
    return 'goodnight.';
  }

  /** Which breath of the set the player is on, as a gentle "one of four". */
  countText() {
    return `breath ${Math.min(this.breath, BREATH.breaths)} of ${BREATH.breaths}`;
  }
}
