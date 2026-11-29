// Tumbleworks — part factories: everything the player can build or spawn, each one a
// small bundle of particles and sticks the physics core already knows how to move.
// A beam is two joints + one stick; a crate is four joints + six sticks; a wheel is a
// rolling circle on an axle; a rope is a chain of slack-only sticks.

import { MATERIALS } from './config.js';
import { makePart, makeParticle, makeStick } from './physics.js';

function register(physics, part) {
  // Joints may already live in the world (getJoint reuses them across beams), so only
  // add a particle once; a particle listed twice would be integrated twice per step.
  for (const p of part.particles) {
    if (!physics.particles.includes(p)) physics.addParticle(p);
  }
  for (const s of part.sticks) physics.addStick(s);
  return physics.addPart(part);
}

/**
 * The joint at (x, y): an existing particle there is reused, so beams that meet at a
 * point share one joint and the structure holds together; otherwise a new joint is
 * made. Without shared joints a "tower" is just loose sticks that fall apart.
 */
export function getJoint(physics, x, y, radius = 8) {
  for (const p of physics.particles) {
    if (Math.hypot(p.x - x, p.y - y) < radius) return p;
  }
  const joint = makeParticle(x, y, { mass: 1 });
  physics.addParticle(joint);
  return joint;
}

/** A beam between two points. `kind` is wood or steel; beams snap under strain. */
export function buildBeam(physics, x1, y1, x2, y2, kind = 'wood') {
  const a = getJoint(physics, x1, y1);
  const b = getJoint(physics, x2, y2);
  if (a === b) return null;
  const stick = makeStick(a, b, kind);
  const part = makePart('beam', [a, b], [stick], { material: kind, width: kind === 'steel' ? 5 : 8 });
  return register(physics, part);
}

/** A rope between two points: a chain of short links that only resist stretching. */
export function buildRope(physics, x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const links = Math.max(2, Math.round(length / 14));
  const particles = [getJoint(physics, x1, y1)];
  for (let i = 1; i < links; i += 1) {
    const t = i / links;
    particles.push(makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { radius: 2, mass: 0.25 }));
  }
  particles.push(getJoint(physics, x2, y2));
  const sticks = [];
  for (let i = 0; i < links; i += 1) sticks.push(makeStick(particles[i], particles[i + 1], 'rope'));
  const part = makePart('rope', particles, sticks, { material: 'rope' });
  return register(physics, part);
}

/** A wheel: a rolling circle with an axle joint the player can pin or rope to. */
export function spawnWheel(physics, x, y, radius = 26) {
  const centre = makeParticle(x, y, { radius, mass: 2.5 });
  const rim = makeParticle(x + radius, y, { radius: 4, mass: 0.6 });
  const hub = makeParticle(x - radius, y, { radius: 4, mass: 0.6 });
  const top = makeParticle(x, y - radius, { radius: 4, mass: 0.6 });
  const bottom = makeParticle(x, y + radius, { radius: 4, mass: 0.6 });
  const sticks = [
    makeStick(centre, rim, 'steel'),
    makeStick(centre, hub, 'steel'),
    makeStick(centre, top, 'steel'),
    makeStick(centre, bottom, 'steel'),
    makeStick(rim, top, 'steel'),
    makeStick(top, hub, 'steel'),
    makeStick(hub, bottom, 'steel'),
    makeStick(bottom, rim, 'steel'),
  ];
  for (const s of sticks) s.breakStrain = 0.5; // wheels do not snap apart
  const part = makePart('wheel', [centre, rim, hub, top, bottom], sticks, { radius });
  physics.addCircle(centre, radius, 0.35);
  return register(physics, part);
}

/** A bouncy ball. */
export function spawnBall(physics, x, y, radius = 16) {
  const p = makeParticle(x, y, { radius, mass: 1.2 });
  const part = makePart('ball', [p], [], { radius });
  physics.addCircle(p, radius, 0.62);
  return register(physics, part);
}

/** A crate: four corner joints braced edge to edge and corner to corner. */
export function spawnBox(physics, x, y, size = 44) {
  const half = size / 2;
  const corners = [
    makeParticle(x - half, y - half, { radius: 4, mass: 1.4 }),
    makeParticle(x + half, y - half, { radius: 4, mass: 1.4 }),
    makeParticle(x + half, y + half, { radius: 4, mass: 1.4 }),
    makeParticle(x - half, y + half, { radius: 4, mass: 1.4 }),
  ];
  const sticks = [
    makeStick(corners[0], corners[1], 'wood'),
    makeStick(corners[1], corners[2], 'wood'),
    makeStick(corners[2], corners[3], 'wood'),
    makeStick(corners[3], corners[0], 'wood'),
    makeStick(corners[0], corners[2], 'wood'),
    makeStick(corners[1], corners[3], 'wood'),
  ];
  for (const s of sticks) s.breakStrain = 0.09;
  const part = makePart('box', corners, sticks, { size });
  return register(physics, part);
}

/** A bomb: a heavy ball with a fuse. It booms on a hard hit or when its fuse runs out. */
export function spawnBomb(physics, x, y) {
  const p = makeParticle(x, y, { radius: 13, mass: 3 });
  const part = makePart('bomb', [p], [], { radius: 13, fuse: -1, lit: false });
  physics.addCircle(p, 13, 0.3);
  return register(physics, part);
}

/** Pin a joint in place: the nearest particle becomes fixed to the world. */
export function pinJoint(physics, x, y) {
  let best = null;
  let bestDist = 26;
  for (const p of physics.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  if (best) {
    best.pinned = true;
    best.invMass = 0;
    best.px = best.x;
    best.py = best.y;
    return best;
  }
  return null;
}

/** Find the part whose nearest joint or stick lies within `radius` of (x, y). */
export function partAt(physics, x, y, radius = 18) {
  let best = null;
  let bestDist = radius;
  for (const part of physics.parts) {
    for (const p of part.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) { best = part; bestDist = d; }
    }
    for (const s of part.sticks) {
      const mx = (s.a.x + s.b.x) / 2;
      const my = (s.a.y + s.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestDist) { best = part; bestDist = d; }
    }
  }
  return best;
}

/** Find the nearest free joint to snap a beam end onto. */
export function nearestJoint(physics, x, y, radius = 20) {
  let best = null;
  let bestDist = radius;
  for (const p of physics.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  return best;
}
