// Tumbleworks — the yard itself: static terrain, the star, the basket and the pit,
// plus the three challenge goals and how each one is checked. The terrain never
// moves; the player's construction is what changes the yard.

import { FIELD, TOOLBAR } from './config.js';
import { makeSegment, setSegmentInside } from './physics.js';

export const GROUND_Y = 612;
export const PIT = { x1: 560, x2: 830, y: GROUND_Y };
export const STAR = { x: 300, y: 92, r: 26 };
export const BASKET = { x: 1060, y: 486, w: 92, h: 76 };
export const TEST_BALL = { x: 470, y: 120 };

/** Lay the yard's static colliders into the physics world. */
export function buildTerrain(physics) {
  const segs = [];
  // Ground left of the pit, the pit floor far below, ground right of the pit.
  // insideSign: which side of each segment the yard is on (-1: the negative side of
  // the segment's fixed normal, +1: the positive side). Every segment here has the
  // yard on its negative side except the right wall.
  const ground = (x1, y1, x2, y2) => setSegmentInside(makeSegment(x1, y1, x2, y2), -1);
  segs.push(ground(0, GROUND_Y, PIT.x1, GROUND_Y));
  segs.push(ground(PIT.x2, GROUND_Y, FIELD.width, GROUND_Y));
  segs.push(ground(PIT.x1, GROUND_Y, PIT.x1, 700));
  segs.push(ground(PIT.x2, 700, PIT.x2, GROUND_Y));
  segs.push(ground(PIT.x1, 700, PIT.x2, 700));
  // Left wall and right wall keep runaway parts inside the yard.
  segs.push(ground(0, 0, 0, GROUND_Y));
  segs.push(setSegmentInside(makeSegment(FIELD.width, 0, FIELD.width, GROUND_Y), 1));
  // The launch ramp on the right, and the high shelf the basket sits on.
  segs.push(ground(880, GROUND_Y, 1010, 520));
  segs.push(ground(1010, 520, 1120, 520));
  // A small step platform on the left for stacking practice.
  segs.push(ground(120, 520, 240, 520));
  segs.push(ground(120, 520, 120, GROUND_Y));
  for (const seg of segs) physics.addSegment(seg);
  return segs;
}

/** Does any ball, wheel or crate centre touch the star? */
export function starTouched(physics) {
  for (const part of physics.parts) {
    for (const p of part.particles) {
      if (Math.hypot(p.x - STAR.x, p.y - STAR.y) < STAR.r + 10) return true;
    }
  }
  return false;
}

/** Has a test ball (or any ball) reached the far side of the pit at ground level? */
export function bridgeCrossed(physics) {
  for (const part of physics.parts) {
    if (part.kind !== 'ball' && part.kind !== 'wheel') continue;
    const p = part.particles[0];
    if (p.x > PIT.x2 + 30 && p.y > GROUND_Y - 60 && Math.abs(p.y - p.py) < 4) return true;
  }
  return false;
}

/** Is a ball resting inside the basket? */
export function basketScored(physics) {
  for (const part of physics.parts) {
    if (part.kind !== 'ball') continue;
    const p = part.particles[0];
    const insideX = p.x > BASKET.x - BASKET.w / 2 && p.x < BASKET.x + BASKET.w / 2;
    const insideY = p.y > BASKET.y - 20 && p.y < BASKET.y + BASKET.h;
    const slow = Math.hypot(p.x - p.px, p.y - p.py) < 3;
    if (insideX && insideY && slow) return true;
  }
  return false;
}

/** The toolbar sits below the field; play happens above it. */
export function isInPlayArea(x, y) {
  return y < TOOLBAR.y && y > 44 && x > 0 && x < FIELD.width;
}
