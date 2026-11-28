// Lullock — the night dial puzzle: three rings that turn slowly and settle one by one.
// A ring is settled when its shapes line up with the faint resting marks on the dial.
// There is no score, no timer and no fail: a ring simply waits until it is turned home.

import { RINGS, SETTLE_WINDOW, MAX_TURN_SPEED, SNAP_EASE, SETTLE_PAUSE } from './config.js';

/** A tiny seeded random, so the dial's layout is the same every session. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One ring: its angle, its target, whether it has settled, and its shape offsets. */
export class NightRing {
  constructor(def, random) {
    this.name = def.name;
    this.radius = def.radius;
    this.glyph = def.glyph;
    this.target = def.target;
    // Shapes sit evenly around the ring, each nudged a little so no two rings match.
    this.offsets = [];
    for (let i = 0; i < def.shapes; i += 1) {
      this.offsets.push((i / def.shapes) * Math.PI * 2 + (random() - 0.5) * 0.22);
    }
    // The ring starts turned away from home, by a different amount each ring.
    this.angle = def.target + 1.1 + random() * 0.9;
    this.settled = false;
    this.settling = false;
    this.spin = 0;
  }

  /** How far this ring still is from home, in radians, wrapped to (-PI, PI]. */
  distanceHome() {
    let d = this.target - this.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d <= -Math.PI) d += Math.PI * 2;
    return d;
  }

  /** Turn the ring by `delta` radians, capped at the gentle maximum speed. */
  turn(delta, seconds) {
    if (this.settled || this.settling) return;
    const capped = Math.max(-MAX_TURN_SPEED * seconds, Math.min(MAX_TURN_SPEED * seconds, delta));
    this.angle += capped;
    this.spin = capped / Math.max(seconds, 0.001);
  }

  /** Ease toward home when the ring is close, and lock it when it arrives. */
  update(seconds) {
    if (this.settled) return false;
    if (this.settling) {
      this.angle += this.distanceHome() * Math.min(1, SNAP_EASE * seconds);
      if (Math.abs(this.distanceHome()) < 0.004) {
        this.angle = this.target;
        this.settled = true;
        this.settling = false;
        return true;
      }
      return false;
    }
    if (Math.abs(this.distanceHome()) < SETTLE_WINDOW && Math.abs(this.spin) < 0.4) {
      this.settling = true;
    }
    this.spin *= Math.max(0, 1 - 3 * seconds);
    return false;
  }
}

/** The whole dial: three rings, the count of settled rings, and the dimming it drives. */
export class NightDial {
  constructor(seed) {
    const random = mulberry32(seed);
    this.rings = RINGS.map((def) => new NightRing(def, random));
    this.settledCount = 0;
    this.pauseLeft = 0;
    this.allSettled = false;
  }

  /** The ring nearest to a point on the canvas, or null when the point is off the dial. */
  ringAt(x, y, cx, cy) {
    const d = Math.hypot(x - cx, y - cy);
    let best = null;
    let bestGap = Infinity;
    for (const ring of this.rings) {
      const gap = Math.abs(d - ring.radius);
      if (gap < 34 && gap < bestGap) {
        best = ring;
        bestGap = gap;
      }
    }
    return best;
  }

  /** Step the dial forward; returns true on the frame a ring locks home. */
  update(seconds) {
    if (this.pauseLeft > 0) {
      this.pauseLeft -= seconds;
      return false;
    }
    for (const ring of this.rings) {
      if (ring.update(seconds)) {
        this.settledCount += 1;
        this.pauseLeft = SETTLE_PAUSE;
        if (this.settledCount >= this.rings.length) this.allSettled = true;
        return true;
      }
    }
    return false;
  }

  /** How far the session has wound down, 0 at the first turn and 1 when all rings rest. */
  progress() {
    return this.settledCount / this.rings.length;
  }

  /** Start the session over: rings turn away from home again, the night brightens. */
  reset(seed) {
    const fresh = new NightDial(seed);
    this.rings = fresh.rings;
    this.settledCount = 0;
    this.pauseLeft = 0;
    this.allSettled = false;
  }
}
