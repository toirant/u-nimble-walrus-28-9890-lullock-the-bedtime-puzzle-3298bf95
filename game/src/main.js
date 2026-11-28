// Lullock — the session: one slow rotating puzzle that dims and quiets to a breath.
// The loop steps the dial, eases the dimming and the sound toward their targets, and
// hands the breathing cue the stage once the last ring settles. No score, no timer.

import { VIEW, SEED, DIM, QUIET, SETTLE_PAUSE } from './config.js';
import { NightDial } from './puzzle.js';
import { LullabySound } from './audio.js';
import { BreathingCue } from './breath.js';
import { NightRenderer, dimTargetFor } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

/** Everything one session holds: the dial, the sound, the cue, and how dark it has grown. */
const session = {
  dial: new NightDial(SEED),
  sound: new LullabySound(),
  cue: new BreathingCue(),
  dimLevel: DIM.start,
  volume: QUIET.start,
  done: false,
  cueTimer: 0,
  cueStarted: false,
};

const renderer = new NightRenderer();
let selected = session.dial.rings[0];
let dragging = false;
let lastPointerAngle = 0;
let lastFrame = performance.now();

/** The canvas is always the view size, scaled for crisp drawing on any screen. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function pointerToCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function angleOf(point) {
  return Math.atan2(point.y - (VIEW.height / 2 + 24), point.x - VIEW.width / 2);
}

/** A short wrapped difference between two angles, so dragging never jumps across the seam. */
function angleDelta(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

function announce(text) {
  status.textContent = text;
}

/** Wake the sound on the first touch, as browsers ask, and settle nothing by force. */
function wakeSound() {
  session.sound.begin();
}

canvas.addEventListener('pointerdown', (event) => {
  wakeSound();
  const point = pointerToCanvas(event);
  const ring = session.dial.ringAt(point.x, point.y, VIEW.width / 2, VIEW.height / 2 + 24);
  if (ring && !ring.settled) {
    selected = ring;
    dragging = true;
    lastPointerAngle = angleOf(point);
    canvas.setPointerCapture(event.pointerId);
    announce(`${ring.name} chosen — drag slowly to turn it home.`);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging || !selected) return;
  const point = pointerToCanvas(event);
  const angle = angleOf(point);
  const delta = angleDelta(lastPointerAngle, angle);
  selected.turn(delta, 1 / 60);
  lastPointerAngle = angle;
});

canvas.addEventListener('pointerup', () => {
  dragging = false;
});

window.addEventListener('keydown', (event) => {
  wakeSound();
  const rings = session.dial.rings;
  if (event.key === '1' || event.key === '2' || event.key === '3') {
    const ring = rings[Number(event.key) - 1];
    if (ring && !ring.settled) {
      selected = ring;
      announce(`${ring.name} chosen.`);
    }
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    if (!selected || selected.settled) return;
    const dir = event.key === 'ArrowLeft' ? -1 : 1;
    selected.turn(dir * 0.35 * (1 / 30), 1 / 30);
    event.preventDefault();
    return;
  }
  if (event.key === 'Tab') {
    const open = rings.filter((r) => !r.settled);
    if (open.length > 0) {
      const index = open.indexOf(selected);
      selected = open[(index + 1) % open.length];
      announce(`${selected.name} chosen.`);
    }
    event.preventDefault();
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && session.done) {
    restart();
  }
});

/** Begin again: a fresh dial, the light back up, the sound back to its first softness. */
function restart() {
  session.dial.reset(SEED);
  session.cue = new BreathingCue();
  session.done = false;
  session.cueStarted = false;
  session.cueTimer = 0;
  selected = session.dial.rings[0];
  session.sound.setQuiet(QUIET.start);
  announce('Lullock begins again. Turn each ring gently home.');
}

/** Ease one value toward another at a calm rate, so light and sound never jump. */
function easeToward(value, target, seconds, rate) {
  const step = 1 - Math.exp(-rate * seconds);
  return value + (target - value) * step;
}

/** One frame: step the dial, the cue and the dimming, then draw. */
function frame(now) {
  const seconds = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  const settled = session.dial.update(seconds);
  if (settled) {
    session.sound.chime();
    const left = session.dial.rings.length - session.dial.settledCount;
    announce(
      left === 0
        ? 'All three rings rest. The breathing cue begins.'
        : `A ring settles. ${left} ring${left === 1 ? '' : 's'} still to turn home.`,
    );
  }

  if (session.dial.allSettled && !session.cueStarted) {
    session.cueTimer += seconds;
    if (session.cueTimer > SETTLE_PAUSE) {
      session.cueStarted = true;
      session.cue.start();
      session.sound.breatheNote();
      announce('Breathe in… and out… four slow breaths.');
    }
  }

  if (session.cue.active && !session.done) {
    if (session.cue.update(seconds)) session.done = true;
  }

  const dimTarget = dimTargetFor(session);
  session.dimLevel = easeToward(session.dimLevel, dimTarget, seconds, 0.5);
  const volumeTarget = session.cue.active
    ? QUIET.breathing
    : QUIET.start - QUIET.perRing * session.dial.settledCount;
  session.volume = easeToward(session.volume, volumeTarget, seconds, 0.5);
  session.sound.setQuiet(session.volume);

  renderer.draw(ctx, session, selected);
  requestAnimationFrame(frame);
}

// A screenshot scene stages the session, then draws one still frame instead of looping.
// The guidance names the ring still to turn, never one already home.
if (shot) {
  stageShot(shot, session);
  selected = session.dial.rings.find((ring) => !ring.settled) ?? selected;
  session.dimLevel = dimTargetFor(session);
  session.volume = session.cue.active ? QUIET.breathing : QUIET.start - QUIET.perRing * session.dial.settledCount;
  renderer.draw(ctx, session, selected);
  document.title = `Lullock — ${shot}`;
} else {
  announce('Lullock. Turn each ring gently home, and let the night dim.');
  requestAnimationFrame(frame);
}
