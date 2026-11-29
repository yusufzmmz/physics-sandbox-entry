// Tumbleworks — the world: everything that exists in a scene, and the three
// named challenges that give free play a goal. The world owns the ground
// (two banks with a chasm between them), the parts, the particles, the wind,
// and the score. Challenges are checked every step while the game runs.

import { createRng } from './random.js';
import {
  GROUND_Y,
  CHASM,
  TARGET,
  KEEP,
  WORLD_WIDTH,
} from './config.js';
import { makeBall, makePin, makeTruss } from './parts.js';
import { createChallenges, checkChallenges, challengesDoneCount } from './challenges.js';

export { checkChallenges, challengesDoneCount };

export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: createRng(seed),
    time: 0,
    points: [],
    links: [],
    circles: [],
    parts: [],
    particles: [],
    events: [],
    ground: [
      { x0: 0, x1: CHASM.x0, y: GROUND_Y },
      { x0: CHASM.x1, x1: WORLD_WIDTH, y: GROUND_Y },
    ],
    mode: 'build', // 'build' pauses physics, 'run' lets it live
    gravityOn: true,
    gravityScale: 1,
    windOn: false,
    wind: 0,
    shake: 0,
    score: 0,
    partsBuilt: 0,
    challenges: createChallenges(),
    banner: null,
    bannerUntil: 0,
    testBall: null,
  };
  buildKeep(world);
  hangTarget(world);
  return world;
}

// The Keep: a braced truss tower on the far bank, the Demolition
// challenge's target. A truss stands on its own in RUN mode until the
// player knocks it down, and the part is tagged keep:true so Clear never
// removes it.
function buildKeep(world) {
  const keep = makeTruss(world, KEEP.x, KEEP.levels, 'keep', 'the Keep');
  keep.keep = true;
}

// The Bullseye target hangs from a pin in the sky, left of the basket.
// The pin is a real anchor point; the ring itself is drawn fixed under it
// in render.js, so the target never drifts and stays a fair shot.
function hangTarget(world) {
  const pin = makePin(world, TARGET.x, TARGET.y - 90);
  pin.keep = true;
}

// A fresh scene: the chasm, the star, the basket, and nothing built yet.
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
}

export function showBanner(world, text, seconds = 3) {
  world.banner = text;
  world.bannerUntil = world.time + seconds * 60;
}

// The test ball for the Bridge challenge: dropped on the left bank so the
// player can roll it over whatever they built.
export function spawnTestBall(world) {
  if (world.testBall && !world.testBall.circles[0]?.gone) return world.testBall;
  const ball = makeBall(world, 120, 120, 16);
  world.testBall = ball;
  return ball;
}

export function clearPlayerParts(world) {
  // The Keep and the target pin stay: only the player's own work goes.
  const keepPoints = new Set();
  const keepCircles = new Set();
  for (const part of world.parts) {
    if (!part.keep) continue;
    for (const p of part.points) keepPoints.add(p);
    for (const c of part.circles) keepCircles.add(c);
  }
  world.points = world.points.filter((p) => keepPoints.has(p));
  world.links = world.links.filter((l) => keepPoints.has(l.a) && keepPoints.has(l.b));
  world.circles = world.circles.filter((c) => keepCircles.has(c));
  world.parts = world.parts.filter((p) => p.keep);
  world.particles = [];
  world.testBall = null;
  world.score = 0;
  world.partsBuilt = 0;
  for (const c of Object.values(world.challenges)) c.done = false;
}
