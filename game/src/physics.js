// Tumbleworks — the physics core: Verlet points, sticks, ropes and circles.
// No library, no engine: points remember where they were, sticks pull them
// back to their rest length, and circles roll, bounce and collide. A beam
// glows with strain and snaps when it is pulled past its limit; a rope only
// holds when it is taut and goes slack when it is not.

import {
  GRAVITY,
  WIND_MAX,
  CONSTRAINT_ITERATIONS,
  AIR_DRAG,
  GROUND_FRICTION,
  WALL_BOUNCE,
  WOOD_BREAK_STRETCH,
  WOOD_BREAK_CRUSH,
  STEEL_BREAK_STRETCH,
  STEEL_BREAK_CRUSH,
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from './config.js';

let nextPointId = 1;
let nextLinkId = 1;
let nextCircleId = 1;

export function createPoint(x, y, invMass = 1) {
  return { id: nextPointId++, x, y, px: x, py: y, invMass, radius: 3 };
}

export function pinPoint(point) {
  point.invMass = 0;
  point.px = point.x;
  point.py = point.y;
  return point;
}

// A stick between two points. `kind` is 'wood', 'steel' or 'rope'.
// `strain` is recomputed every step: 0 at rest, 1 at the breaking point.
export function createLink(a, b, kind) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextLinkId++,
    a,
    b,
    kind,
    rest: Math.hypot(dx, dy),
    strain: 0,
    broken: false,
  };
}

export function createCircle(x, y, radius, kind, options = {}) {
  return {
    id: nextCircleId++,
    x,
    y,
    px: x,
    py: y,
    radius,
    kind, // 'wheel' | 'ball' | 'bomb'
    invMass: options.invMass ?? 1,
    restitution: options.restitution ?? 0.45,
    rolling: options.rolling ?? 0,
    angle: 0,
    fuse: kind === 'bomb' ? options.fuse ?? 240 : 0,
    lit: false,
  };
}

function linkBreakLimits(link) {
  if (link.kind === 'steel') return { stretch: STEEL_BREAK_STRETCH, crush: STEEL_BREAK_CRUSH };
  if (link.kind === 'wood') return { stretch: WOOD_BREAK_STRETCH, crush: WOOD_BREAK_CRUSH };
  return { stretch: Infinity, crush: 0 }; // rope never snaps
}

// One fixed step of the world: integrate, satisfy constraints, collide.
export function stepPhysics(world) {
  const { points, links, circles, ground } = world;
  const gravity = world.gravityOn ? GRAVITY * world.gravityScale : 0;
  const wind = world.windOn ? world.wind * WIND_MAX : 0;

  for (const p of points) {
    if (p.invMass === 0) continue;
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + wind;
    p.y += vy + gravity;
  }

  for (const c of circles) {
    if (c.invMass === 0) continue;
    const vx = (c.x - c.px) * AIR_DRAG;
    const vy = (c.y - c.py) * AIR_DRAG;
    c.px = c.x;
    c.py = c.y;
    c.x += vx + wind;
    c.y += vy + gravity;
    if (c.kind === 'wheel') c.angle += vx / Math.max(6, c.radius);
  }

  for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
    for (const link of links) {
      if (link.broken) continue;
      solveLink(link, world);
    }
    for (const c of circles) collideCircleGround(c, ground, world, iter);
    for (const p of points) collidePointGround(p, ground);
    collideCircles(circles);
    collidePointsWithCircles(points, circles);
  }

  // Strain is measured after the solve so the renderer can glow hot beams.
  for (const link of links) {
    if (link.broken) {
      link.strain = 0;
      continue;
    }
    const dx = link.b.x - link.a.x;
    const dy = link.b.y - link.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const ratio = dist / link.rest;
    const limits = linkBreakLimits(link);
    link.strain = Math.max(0, (ratio - 1) / (limits.stretch - 1));
    if (ratio > limits.stretch || ratio < limits.crush) {
      link.broken = true;
      world.events.push({ type: 'snap', x: (link.a.x + link.b.x) / 2, y: (link.a.y + link.b.y) / 2, strength: 0.7 });
      spawnSplinters(world, link);
    }
  }

  // Bombs tick down once lit and blow apart everything nearby.
  for (const c of circles) {
    if (c.kind !== 'bomb' || !c.lit) continue;
    c.fuse -= 1;
    if (c.fuse <= 0) detonate(world, c);
  }
  circles.splice(0, circles.length, ...circles.filter((c) => !c.gone));

  updateParticles(world);
}

function solveLink(link, world) {
  const { a, b } = link;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  // A rope only pulls when it is stretched past its rest length.
  if (link.kind === 'rope' && dist <= link.rest) return;
  const diff = (dist - link.rest) / dist;
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const stiffness = link.kind === 'steel' ? 1 : 0.9;
  const ax = (dx * diff * stiffness * a.invMass) / totalInv;
  const ay = (dy * diff * stiffness * a.invMass) / totalInv;
  const bx = (dx * diff * stiffness * b.invMass) / totalInv;
  const by = (dy * diff * stiffness * b.invMass) / totalInv;
  a.x += ax;
  a.y += ay;
  b.x -= bx;
  b.y -= by;
  void world;
}

function groundHeightAt(ground, x) {
  for (const seg of ground) {
    if (x >= seg.x0 && x <= seg.x1) return seg.y;
  }
  return Infinity; // over the chasm: nothing to stand on
}

function collidePointGround(p, ground) {
  if (p.invMass === 0) return;
  const gy = groundHeightAt(ground, p.x);
  if (p.y + p.radius > gy) {
    p.y = gy - p.radius;
    const vx = p.x - p.px;
    p.px = p.x - vx * GROUND_FRICTION;
  }
  if (p.x < p.radius) p.x = p.radius;
  if (p.x > WORLD_WIDTH - p.radius) p.x = WORLD_WIDTH - p.radius;
  if (p.y < p.radius) p.y = p.radius;
}

function collideCircleGround(c, ground, world, iter) {
  if (c.invMass === 0) return;
  const gy = groundHeightAt(ground, c.x);
  if (c.y + c.radius > gy) {
    const impact = c.y - c.py;
    c.y = gy - c.radius;
    const vx = c.x - c.px;
    c.py = c.y + impact * c.restitution;
    c.px = c.x - vx * GROUND_FRICTION;
    if (c.kind === 'wheel') c.rolling = vx;
    // A hard landing kicks up dust, so weight reads on screen. Only the
    // first constraint pass of the step counts, or one landing puffs twelve.
    if (world && iter === 0 && impact > 4) spawnDust(world, c.x, gy - 2, Math.min(10, Math.round(impact)));
  }
  if (c.x - c.radius < 0) {
    c.x = c.radius;
    c.px = c.x + (c.x - c.px) * WALL_BOUNCE;
  }
  if (c.x + c.radius > WORLD_WIDTH) {
    c.x = WORLD_WIDTH - c.radius;
    c.px = c.x + (c.x - c.px) * WALL_BOUNCE;
  }
  if (c.y - c.radius < 0) {
    c.y = c.radius;
    c.py = c.y + (c.y - c.py) * WALL_BOUNCE;
  }
}

function collideCircles(circles) {
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i];
      const b = circles[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.radius + b.radius;
      if (dist === 0 || dist >= min) continue;
      const push = (min - dist) / dist;
      const totalInv = a.invMass + b.invMass;
      if (totalInv === 0) continue;
      const ax = (dx * push * a.invMass) / totalInv;
      const ay = (dy * push * a.invMass) / totalInv;
      const bx = (dx * push * b.invMass) / totalInv;
      const by = (dy * push * b.invMass) / totalInv;
      a.x -= ax;
      a.y -= ay;
      b.x += bx;
      b.y += by;
    }
  }
}

function collidePointsWithCircles(points, circles) {
  for (const p of points) {
    if (p.invMass === 0) continue;
    for (const c of circles) {
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      const min = c.radius + p.radius;
      if (dist === 0 || dist >= min) continue;
      const push = (min - dist) / dist;
      p.x += dx * push;
      p.y += dy * push;
    }
  }
}

function spawnDust(world, x, y, count) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 24,
      y: y - world.rng() * 4,
      vx: (world.rng() - 0.5) * 2.4,
      vy: -world.rng() * 1.6,
      life: 14 + world.rng() * 14,
      maxLife: 28,
      size: 2 + world.rng() * 3,
      color: '#c9b18a',
    });
  }
}

function spawnSplinters(world, link) {
  const mx = (link.a.x + link.b.x) / 2;
  const my = (link.a.y + link.b.y) / 2;
  for (let i = 0; i < 8; i++) {
    world.particles.push({
      x: mx,
      y: my,
      vx: (world.rng() - 0.5) * 5,
      vy: (world.rng() - 0.7) * 4,
      life: 30 + world.rng() * 20,
      maxLife: 50,
      size: 2 + world.rng() * 3,
      color: link.kind === 'steel' ? '#9fb2c8' : '#b07a3e',
    });
  }
}

export function detonate(world, bomb) {
  bomb.gone = true;
  const radius = 190;
  const blast = 16;
  for (const p of world.points) {
    if (p.invMass === 0) continue;
    const dx = p.x - bomb.x;
    const dy = p.y - bomb.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius) continue;
    const force = blast * (1 - dist / radius);
    p.px = p.x - (dx / dist) * force;
    p.py = p.y - (dy / dist) * force - force * 0.4;
  }
  for (const c of world.circles) {
    if (c === bomb || c.invMass === 0) continue;
    const dx = c.x - bomb.x;
    const dy = c.y - bomb.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius) continue;
    const force = blast * (1 - dist / radius);
    c.px = c.x - (dx / dist) * force;
    c.py = c.y - (dy / dist) * force - force * 0.4;
  }
  // The shockwave snaps weak beams outright.
  for (const link of world.links) {
    if (link.broken) continue;
    const mx = (link.a.x + link.b.x) / 2;
    const my = (link.a.y + link.b.y) / 2;
    const dist = Math.hypot(mx - bomb.x, my - bomb.y);
    if (dist < radius * 0.55 && link.kind === 'wood') link.broken = true;
  }
  for (let i = 0; i < 42; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 2 + world.rng() * 9;
    world.particles.push({
      x: bomb.x,
      y: bomb.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 26 + world.rng() * 26,
      maxLife: 52,
      size: 3 + world.rng() * 5,
      color: world.rng() < 0.5 ? '#ff8c2e' : '#ffd94a',
    });
  }
  world.events.push({ type: 'boom', x: bomb.x, y: bomb.y, strength: 1 });
  world.shake = 14;
}

function updateParticles(world) {
  for (const pt of world.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.25;
    pt.life -= 1;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0 && pt.y < WORLD_HEIGHT + 40);
  if (world.shake > 0) world.shake *= 0.86;
}
