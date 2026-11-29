// Tumbleworks — part factories: everything the player can build or spawn.
// A part is a small bundle of points, sticks and circles that the world owns
// as one unit, so the toolbar, the eraser and the challenges can treat it
// as a single thing the player made.

import { createPoint, createLink, createCircle, pinPoint } from './physics.js';
import { ROPE_SEGMENTS } from './config.js';

let nextPartId = 1;

function registerPart(world, kind, label, points, links, circles) {
  const part = { id: nextPartId++, kind, label, points, links, circles, bornAt: world.time };
  world.parts.push(part);
  return part;
}

function addPoints(world, points) {
  world.points.push(...points);
  return points;
}

function addLinks(world, links) {
  world.links.push(...links);
  return links;
}

function addCircles(world, circles) {
  world.circles.push(...circles);
  return circles;
}

// Join two existing points with a stick, e.g. a rope to a crate it carries,
// or a brace between two crates of the Keep. The link belongs to no part.
export function linkPoints(world, a, b, kind = 'wood') {
  const link = createLink(a, b, kind);
  world.links.push(link);
  return link;
}

// A truss tower: two posts, a horizontal at every storey and one diagonal
// per storey, all sharing points, so the frame stands on its own in RUN
// mode until something knocks it down. Unlike a stack of loose crates,
// every link has a real rest length and no two points share a spot, so
// nothing snaps or sinks on its own.
export function makeTruss(world, x, levels, kind = 'truss', label = 'truss tower', material = 'wood', diagonalStoreys = null) {
  const w = 46;
  const h = 46;
  const baseY = 648; // the base row sits on the ground
  const left = [];
  const right = [];
  const points = [];
  for (let k = 0; k <= levels; k++) {
    const y = baseY - h * k;
    const l = createPoint(x - w / 2, y);
    const r = createPoint(x + w / 2, y);
    left.push(l);
    right.push(r);
    points.push(l, r);
  }
  const links = [];
  for (let k = 0; k < levels; k++) {
    links.push(createLink(left[k], left[k + 1], material));
    links.push(createLink(right[k], right[k + 1], material));
    links.push(createLink(left[k], right[k], material));
    // One diagonal per storey, alternating direction, triangulates the bay.
    // A caller may list only some storeys: the rest rack and shear, so a
    // tower built that way topples when it is hit instead of standing firm.
    if (diagonalStoreys === null || diagonalStoreys.includes(k)) {
      if (k % 2 === 0) links.push(createLink(left[k], right[k + 1], material));
      else links.push(createLink(right[k], left[k + 1], material));
    }
  }
  links.push(createLink(left[levels], right[levels], material));
  addPoints(world, points);
  addLinks(world, links);
  return registerPart(world, kind, label, points, links, []);
}

// A beam is two points joined by one stick. Drag from one end to the other.
export function makeBeam(world, x1, y1, x2, y2, material) {
  const a = createPoint(x1, y1);
  const b = createPoint(x2, y2);
  const link = createLink(a, b, material);
  addPoints(world, [a, b]);
  addLinks(world, [link]);
  return registerPart(world, material === 'steel' ? 'steel' : 'wood', `${material} beam`, [a, b], [link], []);
}

// A rope sags: a chain of short sticks with slack middle points, pinned at
// the ends only by whatever the player attached it to.
export function makeRope(world, x1, y1, x2, y2) {
  const points = [];
  for (let i = 0; i <= ROPE_SEGMENTS; i++) {
    const t = i / ROPE_SEGMENTS;
    const sag = Math.sin(t * Math.PI) * 26;
    points.push(createPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag));
  }
  const links = [];
  for (let i = 0; i < ROPE_SEGMENTS; i++) {
    links.push(createLink(points[i], points[i + 1], 'rope'));
  }
  addPoints(world, points);
  addLinks(world, links);
  return registerPart(world, 'rope', 'rope', points, links, []);
}

// A wheel is a rolling circle. Two wheels plus beams make a cart.
export function makeWheel(world, x, y, radius = 22) {
  const circle = createCircle(x, y, radius, 'wheel', { restitution: 0.25 });
  addCircles(world, [circle]);
  return registerPart(world, 'wheel', 'wheel', [], [], [circle]);
}

// A bouncy ball: the test subject for the Bridge and the Basket.
export function makeBall(world, x, y, radius = 15) {
  const circle = createCircle(x, y, radius, 'ball', { restitution: 0.72 });
  addCircles(world, [circle]);
  return registerPart(world, 'ball', 'ball', [], [], [circle]);
}

// A crate is a square frame: four corner points, four edges, two diagonals.
// It tumbles, stacks and crushes beams when it lands on them.
export function makeCrate(world, x, y, size = 46) {
  const h = size / 2;
  const tl = createPoint(x - h, y - h);
  const tr = createPoint(x + h, y - h);
  const br = createPoint(x + h, y + h);
  const bl = createPoint(x - h, y + h);
  const links = [
    createLink(tl, tr, 'wood'),
    createLink(tr, br, 'wood'),
    createLink(br, bl, 'wood'),
    createLink(bl, tl, 'wood'),
    createLink(tl, br, 'wood'),
    createLink(tr, bl, 'wood'),
  ];
  addPoints(world, [tl, tr, br, bl]);
  addLinks(world, links);
  return registerPart(world, 'crate', 'crate', [tl, tr, br, bl], links, []);
}

// A bomb sits still until it is lit (click it while running, or drop it
// hard); then its fuse burns and it throws everything nearby.
export function makeBomb(world, x, y) {
  const circle = createCircle(x, y, 16, 'bomb', { restitution: 0.3, fuse: 150 });
  addCircles(world, [circle]);
  return registerPart(world, 'bomb', 'bomb', [], [], [circle]);
}

// A pin is a single immovable point in the sky: anchor beams and ropes to it.
export function makePin(world, x, y) {
  const point = pinPoint(createPoint(x, y, 0));
  addPoints(world, [point]);
  return registerPart(world, 'pin', 'pin', [point], [], []);
}

// Remove a whole part (and every point, stick and circle that belonged to it).
export function removePart(world, part) {
  world.parts = world.parts.filter((p) => p !== part);
  const pointSet = new Set(part.points);
  const circleSet = new Set(part.circles);
  world.links = world.links.filter((l) => !pointSet.has(l.a) && !pointSet.has(l.b));
  world.points = world.points.filter((p) => !pointSet.has(p));
  world.circles = world.circles.filter((c) => !circleSet.has(c));
}

// The part whose shape is nearest to a point on screen, for grab and erase.
export function partAt(world, x, y, maxDist = 26) {
  let best = null;
  let bestDist = maxDist;
  for (const part of world.parts) {
    for (const p of part.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = part;
      }
    }
    for (const c of part.circles) {
      const d = Math.hypot(c.x - x, c.y - y) - c.radius;
      if (d < bestDist) {
        bestDist = d;
        best = part;
      }
    }
    for (const l of part.links) {
      if (l.broken) continue;
      const d = distanceToSegment(x, y, l.a.x, l.a.y, l.b.x, l.b.y);
      if (d < bestDist) {
        bestDist = d;
        best = part;
      }
    }
  }
  return best;
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}
