// Lullock — the drawing: a dusky sky, a slow moon, the night dial, and the darkening.
// All art is drawn on the canvas in this file, so the game ships no image files.
// The dimming is one overlay whose darkness grows with the session, never a jump.

import { PALETTE, VIEW, DIM } from './config.js';
import { mulberry32 } from './puzzle.js';
import { BREATH_PHASES } from './breath.js';

const CENTRE = { x: VIEW.width / 2, y: VIEW.height / 2 + 24 };

/** The stars above the dial, laid out once from the seed so they never twinkle away. */
function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * VIEW.width,
      y: random() * VIEW.height * 0.92,
      r: 0.6 + random() * 1.4,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
}

/** A soft crescent moon drawn from two circles. */
function drawMoon(ctx, x, y, r) {
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.4);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(244, 232, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.skyMid;
  ctx.beginPath();
  ctx.arc(x + r * 0.42, y - r * 0.18, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
}

/** One glyph on a ring: a small moon, a four-point star, or a soft cloud. */
function drawGlyph(ctx, glyph, x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  if (glyph === 'moon') {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(27, 35, 64, 0.9)';
    ctx.beginPath();
    ctx.arc(x + size * 0.4, y - size * 0.15, size * 0.82, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? size * 1.5 : size * 0.55;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.lineWidth = size * 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - size * 1.4, y);
    ctx.quadraticCurveTo(x - size * 0.7, y - size * 1.1, x, y - size * 0.4);
    ctx.quadraticCurveTo(x + size * 0.8, y - size * 1.2, x + size * 1.4, y);
    ctx.stroke();
  }
}

/** The whole scene: sky, stars, moon, dial, dimming, and the words that guide the player. */
export class NightRenderer {
  constructor() {
    this.stars = makeStars(mulberry32(20261128));
    this.time = 0;
  }

  draw(ctx, session, selected) {
    const { dial, dimLevel, cue, done } = session;
    this.time += 1 / 60;

    // The sky, a slow vertical dusk.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Stars, breathing almost too slowly to notice.
    for (const star of this.stars) {
      const glow = 0.45 + 0.35 * Math.sin(this.time * 0.25 + star.twinkle);
      ctx.globalAlpha = Math.max(0.12, glow * (1 - dimLevel * 0.7));
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, high and quiet, dimming with the rest of the sky.
    ctx.globalAlpha = Math.max(0.25, 1 - dimLevel * 0.55);
    drawMoon(ctx, VIEW.width - 170, 128, 46);
    ctx.globalAlpha = 1;

    this.drawDial(ctx, dial, selected, dimLevel);

    // The dimming itself: one smooth overlay, darker as the rings settle.
    if (dimLevel > 0.01) {
      ctx.fillStyle = `rgba(8, 10, 26, ${dimLevel.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    if (cue.active) this.drawBreathing(ctx, cue, dimLevel);
    else this.drawGuidance(ctx, session, selected);

    if (done) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = '300 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('goodnight.', VIEW.width / 2, VIEW.height - 64);
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = '16px Georgia, serif';
      ctx.fillText('press R to begin again, whenever you like', VIEW.width / 2, VIEW.height - 34);
    }
  }

  /** The dial: three rings, their resting marks, and the shapes riding each ring. */
  drawDial(ctx, dial, selected, dimLevel) {
    const light = 1 - dimLevel * 0.5;
    for (const ring of dial.rings) {
      const isSelected = selected === ring;
      // The ring's own circle.
      ctx.strokeStyle = ring.settled ? PALETTE.ringSettled : PALETTE.ringLine;
      ctx.globalAlpha = (ring.settled ? 0.9 : 0.6) * light;
      ctx.lineWidth = isSelected ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      // The faint resting marks: where each shape belongs when the ring is home.
      ctx.globalAlpha = 0.35 * light;
      ctx.lineWidth = 1;
      for (const offset of ring.offsets) {
        const a = ring.target + offset;
        const x = CENTRE.x + Math.cos(a) * ring.radius;
        const y = CENTRE.y + Math.sin(a) * ring.radius;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // The shapes themselves, riding the ring as it turns.
      ctx.globalAlpha = (ring.settled ? 0.95 : 0.8) * light;
      for (const offset of ring.offsets) {
        const a = ring.angle + offset;
        const x = CENTRE.x + Math.cos(a) * ring.radius;
        const y = CENTRE.y + Math.sin(a) * ring.radius;
        const colour = ring.settled ? PALETTE.ringSettled : PALETTE.star;
        drawGlyph(ctx, ring.glyph, x, y, 9, colour);
      }
      ctx.globalAlpha = 1;
    }
    // The dial's still centre: a small moon that never turns.
    ctx.globalAlpha = 0.9 * light;
    drawGlyph(ctx, 'moon', CENTRE.x, CENTRE.y, 16, PALETTE.moon);
    ctx.globalAlpha = 1;
  }

  /** The words above and below the dial, guiding without hurrying. */
  drawGuidance(ctx, session, selected) {
    const { dial } = session;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '300 44px Georgia, serif';
    ctx.fillText('Lullock', VIEW.width / 2, 84);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('turn each ring gently home, and let the night dim', VIEW.width / 2, 116);

    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px Georgia, serif';
    if (dial.allSettled) {
      ctx.fillText('all three rings rest — close your eyes, breathe…', VIEW.width / 2, VIEW.height - 96);
    } else if (selected) {
      const left = dial.rings.length - dial.settledCount;
      ctx.fillText(
        `${selected.name} — drag it, or use ← → · ${left} ring${left === 1 ? '' : 's'} still to settle`,
        VIEW.width / 2,
        VIEW.height - 96,
      );
    } else {
      ctx.fillText('click a ring to choose it · drag, or use ← → to turn it · 1 2 3 choose a ring', VIEW.width / 2, VIEW.height - 96);
    }

    // Three small dots: the rings settled so far, nothing like a score.
    for (let i = 0; i < dial.rings.length; i += 1) {
      const x = VIEW.width / 2 + (i - 1) * 26;
      const y = VIEW.height - 66;
      ctx.fillStyle = i < dial.settledCount ? PALETTE.ringSettled : 'rgba(223, 230, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The breathing cue: one slow circle, growing and shrinking with the breath. */
  drawBreathing(ctx, cue, dimLevel) {
    const full = cue.fullness();
    const radius = 62 + full * 78;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2 + 24;
    ctx.strokeStyle = PALETTE.breath;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(201, 214, 255, 0.10)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '300 40px Georgia, serif';
    ctx.fillText(cue.words(), cx, cy + 12);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '16px Georgia, serif';
    if (cue.phase !== BREATH_PHASES.DONE) {
      ctx.fillText(cue.countText(), cx, cy + radius + 44);
    }
  }
}

/** The dimming target for a session: deeper with every settled ring, deepest at the cue. */
export function dimTargetFor(session) {
  if (session.cue.active) return DIM.breathing;
  return DIM.start + DIM.perRing * session.dial.settledCount;
}
