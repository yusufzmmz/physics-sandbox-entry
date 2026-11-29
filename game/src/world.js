// Tumbleworks — the world: everything that exists in a scene, and the three
// named challenges that give free play a goal. The world owns the ground
// (two banks with a chasm between them), the parts, the particles, the wind,
// and the score. Challenges are checked every step while the game runs.

import { createRng } from './random.js';
import {
  GROUND_Y,
  CHASM,
  TOWER_STAR,
  BASKET,
  BRIDGE_TARGET,
  SCORE,
  WORLD_WIDTH,
} from './config.js';
import { makeBall } from './parts.js';

export function createWorld(seed = 1) {
  return {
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
    challenges: {
      tower: { name: 'Tower', done: false, hint: 'Touch the golden star' },
      bridge: { name: 'Bridge', done: false, hint: 'Roll the test ball across' },
      basket: { name: 'Basket', done: false, hint: 'Land a ball in the basket' },
    },
    banner: null,
    bannerUntil: 0,
    testBall: null,
  };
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

function highestBuiltPoint(world) {
  let top = Infinity;
  for (const p of world.points) {
    if (p.invMass === 0) continue;
    if (p.y < top) top = p.y;
  }
  return top;
}

function ballInBasket(world) {
  for (const c of world.circles) {
    if (c.kind !== 'ball') continue;
    if (
      c.x > BASKET.x - BASKET.width / 2 &&
      c.x < BASKET.x + BASKET.width / 2 &&
      c.y > BASKET.y - 10 &&
      c.y < BASKET.y + BASKET.height
    ) {
      return true;
    }
  }
  return false;
}

function testBallCrossed(world) {
  const ball = world.testBall?.circles[0];
  if (!ball || ball.gone) return false;
  return ball.x > BRIDGE_TARGET.x0 && ball.y > GROUND_Y - 80;
}

// Checked every step while running. A finished challenge pays points once
// and raises a banner, so the player sees the result of their construction.
export function checkChallenges(world) {
  const done = [];
  const ch = world.challenges;
  if (!ch.tower.done && highestBuiltPoint(world) <= TOWER_STAR.y + TOWER_STAR.radius) {
    ch.tower.done = true;
    world.score += SCORE.tower;
    showBanner(world, 'TOWER COMPLETE! Your tower touched the golden star  +300');
    done.push('tower');
  }
  if (!ch.bridge.done && testBallCrossed(world)) {
    ch.bridge.done = true;
    world.score += SCORE.bridge;
    showBanner(world, 'BRIDGE COMPLETE! The test ball rolled across the chasm  +300');
    done.push('bridge');
  }
  if (!ch.basket.done && ballInBasket(world)) {
    ch.basket.done = true;
    world.score += SCORE.basket;
    showBanner(world, 'BASKET! Nothing but net  +300');
    done.push('basket');
  }
  return done;
}

export function challengesDoneCount(world) {
  return Object.values(world.challenges).filter((c) => c.done).length;
}

export function clearPlayerParts(world) {
  world.points = [];
  world.links = [];
  world.circles = [];
  world.parts = [];
  world.particles = [];
  world.testBall = null;
  world.score = 0;
  world.partsBuilt = 0;
  for (const c of Object.values(world.challenges)) c.done = false;
}
