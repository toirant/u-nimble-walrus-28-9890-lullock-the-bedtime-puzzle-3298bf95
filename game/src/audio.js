// Lullock — the sound: a soft pad that plays itself and quiets as the night dims.
// Everything is made with the Web Audio API, so the game ships no sound files at all.
// Nothing starts until the player first touches the page, as browsers require.

import { QUIET } from './config.js';

/** A slow chord of sine tones, a low hum, and one soft chime per settled ring. */
export class LullabySound {
  constructor() {
    this.context = null;
    this.master = null;
    this.padGain = null;
    this.started = false;
    this.volume = QUIET.start;
  }

  /** Build the audio graph on the player's first gesture; safe to call twice. */
  begin() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.context = new Ctx();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
      this.padGain = this.context.createGain();
      this.padGain.gain.value = 0.5;
      this.padGain.connect(this.master);
      // A warm low chord, three sines a fifth apart, each swaying very slowly.
      const chord = [110.0, 164.81, 220.0];
      for (const freq of chord) {
        const osc = this.context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const sway = this.context.createOscillator();
        sway.type = 'sine';
        sway.frequency.value = 0.05 + freq / 4000;
        const swayGain = this.context.createGain();
        swayGain.gain.value = 0.006;
        sway.connect(swayGain);
        swayGain.connect(osc.frequency);
        const tone = this.context.createGain();
        tone.gain.value = 0.16;
        osc.connect(tone);
        tone.connect(this.padGain);
        osc.start();
        sway.start();
      }
      // A low hum under the chord, barely there.
      const hum = this.context.createOscillator();
      hum.type = 'triangle';
      hum.frequency.value = 55;
      const humGain = this.context.createGain();
      humGain.gain.value = 0.05;
      hum.connect(humGain);
      humGain.connect(this.master);
      hum.start();
      this.started = true;
    } catch {
      // No audio on this machine: the game stays silent and still plays.
      this.context = null;
    }
  }

  /** Ease the master volume toward `level` over about two seconds; never a sudden cut. */
  setQuiet(level) {
    this.volume = level;
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(Math.max(0.001, level), now + 2);
  }

  /** One soft chime when a ring settles: two high sines that fade over four seconds. */
  chime() {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    for (const freq of [523.25, 783.99]) {
      const osc = this.context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 4.1);
    }
  }

  /** A single low note that marks the breathing cue beginning. */
  breatheNote() {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 196.0;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 5.1);
  }
}
