// Tumbleworks — the physics core: verlet particles, breakable sticks, slack ropes,
// rolling circles, and collisions against static segments. No library: the whole
// simulation lives in this file, stepped in fixed substeps so a screenshot scene
// replays identically every time.

import { GRAVITY, ITERATIONS, MATERIALS, SUBSTEPS } from './config.js';

let nextParticleId = 1;
let nextStickId = 1;
let nextPartId = 1;

/** A point mass. `pinned` joints never move; `radius` is for circle collision. */
export function makeParticle(x, y, { radius = 3, mass = 1, pinned = false } = {}) {
  return {
    id: nextParticleId,
    x, y, px: x, py: y,
    radius, mass,
    invMass: pinned ? 0 : 1 / mass,
    pinned,
  };
}

/**
 * A distance constraint between two particles. `kind` is wood | steel | rope.
 * Wood and steel hold in both directions; a rope only stops stretching — it goes
 * slack instead of pushing. `strain` is measured each step; past `breakStrain`
 * the stick snaps and is reported in the world's `broken` list.
 */
export function makeStick(a, b, kind = 'wood') {
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  const material = MATERIALS[kind] ?? MATERIALS.wood;
  return {
    id: nextStickId,
    a, b, kind, rest,
    stiffness: material.stiffness,
    breakStrain: material.breakStrain,
    strain: 0,
    broken: false,
    partId: 0,
  };
}

/** A static line the world collides with: ground, platforms, ramps, walls. */
export function makeSegment(x1, y1, x2, y2, { oneWay = false } = {}) {
  return { x1, y1, x2, y2, oneWay };
}

/**
 * Which side of a segment the yard is on, as the sign of the signed distance along
 * the segment's fixed normal (-dy, dx): -1 when the yard is on the negative side,
 * +1 when on the positive side. A particle that starts on the line itself, or just
 * outside it, is pushed to the yard side. Set by buildTerrain, which knows the yard.
 */
export function setSegmentInside(seg, insideSign) {
  seg.insideSign = insideSign;
  return seg;
}

/** A visible thing the player built: a set of particles and sticks with one job. */
export function makePart(kind, particles, sticks, extras = {}) {
  return {
    id: nextPartId,
    kind,
    particles,
    sticks,
    ...extras,
  };
}

/** The world the physics steps: particles, sticks, circles and static segments. */
export function createPhysics() {
  return {
    particles: [],
    sticks: [],
    circles: [], // { particle, radius, restitution }
    segments: [],
    parts: [],
    broken: [], // sticks that snapped this step, for effects + sound
    impacts: [], // {x, y, strength} hard hits this step, for sound + sparks
    addParticle(p) { this.particles.push(p); return p; },
    addStick(s) { this.sticks.push(s); return s; },
    addCircle(particle, radius, restitution = 0.45) {
      const circle = { particle, radius, restitution };
      this.circles.push(circle);
      return circle;
    },
    addSegment(s) { this.segments.push(s); return s; },
    addPart(part) {
      for (const stick of part.sticks) stick.partId = part.id;
      this.parts.push(part);
      return part;
    },
    removePart(part) {
      // Joints are shared between beams: only drop a particle no other part still
      // uses, or the rest of the structure would freeze around a vanished joint.
      const kept = new Set();
      for (const other of this.parts) {
        if (other === part) continue;
        for (const p of other.particles) kept.add(p);
      }
      const particleSet = new Set(part.particles.filter((p) => !kept.has(p)));
      this.particles = this.particles.filter((p) => !particleSet.has(p));
      this.sticks = this.sticks.filter((s) => s.partId !== part.id);
      this.circles = this.circles.filter((c) => !particleSet.has(c.particle));
      this.parts = this.parts.filter((p) => p !== part);
    },
    clearDynamic() {
      this.particles = [];
      this.sticks = [];
      this.circles = [];
      this.parts = [];
      this.broken = [];
      this.impacts = [];
    },
  };
}

function integrate(physics, dt, gravity, wind) {
  for (const p of physics.particles) {
    if (p.pinned) continue;
    const vx = (p.x - p.px) * 0.999;
    const vy = (p.y - p.py) * 0.999;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + wind * dt * dt;
    p.y += vy + gravity * dt * dt;
  }
}

function satisfySticks(physics) {
  for (const stick of physics.sticks) {
    if (stick.broken) continue;
    const { a, b } = stick;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const strain = (dist - stick.rest) / stick.rest;
    stick.strain = strain;
    if (stick.kind === 'rope') {
      if (dist <= stick.rest) continue; // rope goes slack, it never pushes
    } else if (Math.abs(strain) > stick.breakStrain) {
      stick.broken = true;
      physics.broken.push(stick);
      continue;
    }
    const diff = (dist - stick.rest) / dist;
    const totalInv = a.invMass + b.invMass;
    if (totalInv === 0) continue;
    const pull = diff * stick.stiffness;
    const ax = (dx * pull * a.invMass) / totalInv;
    const ay = (dy * pull * a.invMass) / totalInv;
    const bx = (dx * pull * b.invMass) / totalInv;
    const by = (dy * pull * b.invMass) / totalInv;
    a.x += ax; a.y += ay;
    b.x -= bx; b.y -= by;
  }
  physics.sticks = physics.sticks.filter((s) => !s.broken);
}

function collideParticleSegment(p, seg, friction, impacts, speedBefore) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lenSq = dx * dx + dy * dy || 1;
  // The segment's fixed unit normal, and the particle's signed distance to its line.
  const lineX = -dy;
  const lineY = dx;
  const len = Math.hypot(lineX, lineY) || 1;
  const nx0 = lineX / len;
  const ny0 = lineY / len;
  const sideNow = (p.x - seg.x1) * nx0 + (p.y - seg.y1) * ny0;
  const sideBefore = (p.px - seg.x1) * nx0 + (p.py - seg.y1) * ny0;
  // Closest point on the segment to the particle's current position.
  let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  const dist = Math.hypot(p.x - cx, p.y - cy);
  const r = p.radius;
  if (dist < r) {
    // One-way platforms only catch a particle coming from the yard side.
    if (seg.oneWay && sideBefore * (seg.insideSign ?? -1) <= 0) return;
    // Push out on the side the particle came from. Pushing along the shortest path
    // would shove a particle that just crossed the line through to the far side —
    // a box falling onto the floor would sink halfway into it and stay there. When
    // the particle starts on the line itself, the yard side breaks the tie.
    let sign;
    if (Math.abs(sideBefore) > 0.5) sign = sideBefore > 0 ? 1 : -1;
    else sign = seg.insideSign ?? (sideNow >= 0 ? 1 : -1);
    p.x = cx + nx0 * sign * r;
    p.y = cy + ny0 * sign * r;
    applySurfaceFriction(p, nx0 * sign, ny0 * sign, friction, impacts, speedBefore);
    return;
  }
  // A joint placed just outside the yard (a beam end dragged under the floor line)
  // is eased back inside instead of being left under the floor.
  if (
    seg.insideSign !== undefined &&
    sideNow * seg.insideSign < 0 &&
    dist < 16 &&
    t > 0.02 &&
    t < 0.98
  ) {
    p.x = cx + nx0 * seg.insideSign * r;
    p.y = cy + ny0 * seg.insideSign * r;
    applySurfaceFriction(p, nx0 * seg.insideSign, ny0 * seg.insideSign, friction, impacts, speedBefore);
    return;
  }
  // Swept check: a fast particle can jump clean over the thin collision band in one
  // substep, so if it crossed the segment's line since last frame, push it back out
  // on the side it came from. The crossing only counts inside the segment's span. A
  // particle that starts exactly on the line (side zero) has not crossed it — pushing
  // it then would shove it to the wrong side and trap it under the floor.
  if (sideNow * sideBefore >= 0) return;
  if (t <= 0.001 || t >= 0.999) return;
  const sign = sideBefore >= 0 ? 1 : -1;
  const ux = nx0 * sign;
  const uy = ny0 * sign;
  p.x = cx + ux * r;
  p.y = cy + uy * r;
  applySurfaceFriction(p, ux, uy, friction, impacts, speedBefore);
}

function applySurfaceFriction(p, nx, ny, friction, impacts, speedBefore) {
  // Friction along the surface: kill some of the tangential velocity.
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const normalSpeed = vx * nx + vy * ny;
  const tx = -ny;
  const ty = nx;
  const tangentSpeed = vx * tx + vy * ty;
  const kept = tangentSpeed * friction;
  p.px = p.x - (nx * Math.min(0, normalSpeed) + tx * kept);
  p.py = p.y - (ny * Math.min(0, normalSpeed) + ty * kept);
  const impact = Math.abs(normalSpeed);
  if (impact > 260 && speedBefore !== undefined) {
    impacts.push({ x: p.x, y: p.y, strength: Math.min(1, impact / 900) });
  }
}

function collideCircles(physics) {
  const circles = physics.circles;
  for (let i = 0; i < circles.length; i += 1) {
    for (let j = i + 1; j < circles.length; j += 1) {
      const a = circles[i];
      const b = circles[j];
      const dx = b.particle.x - a.particle.x;
      const dy = b.particle.y - a.particle.y;
      const minDist = a.radius + b.radius;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist || dist < 0.0001) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      const totalInv = a.particle.invMass + b.particle.invMass;
      if (totalInv === 0) continue;
      const pushA = overlap * (a.particle.invMass / totalInv) * 2;
      const pushB = overlap * (b.particle.invMass / totalInv) * 2;
      a.particle.x -= nx * pushA;
      a.particle.y -= ny * pushA;
      b.particle.x += nx * pushB;
      b.particle.y += ny * pushB;
    }
  }
}

function collideParticlesWithSegments(physics, friction) {
  for (const p of physics.particles) {
    if (p.pinned) continue;
    const speedBefore = Math.hypot(p.x - p.px, p.y - p.py);
    for (const seg of physics.segments) {
      collideParticleSegment(p, seg, friction, physics.impacts, speedBefore);
    }
  }
}

/** Advance the world by `dt` seconds (one fixed frame). The caller reads `broken` and `impacts` after. */
export function stepPhysics(physics, dt, { gravity = GRAVITY, wind = 0, friction = 0.86 } = {}) {
  physics.broken = [];
  physics.impacts = [];
  const sub = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s += 1) {
    integrate(physics, sub, gravity, wind);
    for (let i = 0; i < ITERATIONS; i += 1) satisfySticks(physics);
    collideParticlesWithSegments(physics, friction);
    collideCircles(physics);
  }
}

/** The centre of a part, for labels, goals and framing. */
export function partCentre(part) {
  let x = 0;
  let y = 0;
  for (const p of part.particles) { x += p.x; y += p.y; }
  const n = Math.max(1, part.particles.length);
  return { x: x / n, y: y / n };
}

/** Apply a radial blast: particles near (x, y) are shoved away from it. */
export function explode(physics, x, y, radius, power) {
  for (const p of physics.particles) {
    if (p.pinned) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius || dist < 1) continue;
    const falloff = 1 - dist / radius;
    const force = (power * falloff) / 60;
    p.px -= (dx / dist) * force;
    p.py -= (dy / dist) * force - force * 0.35;
  }
}
