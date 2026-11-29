// Tumbleworks — the challenges: five named goals that give free play a point.
// Each challenge is one definition (its name, its hint, its points) plus one
// small checker that reads the world and says whether it is done. The game
// calls checkChallenges every step while running; a finished challenge pays
// once and raises a banner, so the player sees the result of their build.

import {
  TOWER_STAR,
  BASKET,
  BRIDGE_TARGET,
  TARGET,
  KEEP_FLAT_Y,
  SCORE,
} from './config.js';

// A finished challenge raises its banner for three seconds of game time.
function raiseBanner(world, text) {
  world.banner = text;
  world.bannerUntil = world.time + 3 * 60;
}

// The five challenges, in the order the HUD lists them.
export function createChallenges() {
  return {
    tower: { name: 'Tower', done: false, hint: 'Touch the golden star' },
    bridge: { name: 'Bridge', done: false, hint: 'Roll the test ball across' },
    basket: { name: 'Basket', done: false, hint: 'Land a ball in the basket' },
    demolition: { name: 'Demolition', done: false, hint: 'Topple the Keep' },
    bullseye: { name: 'Bullseye', done: false, hint: 'Hit the hanging target' },
  };
}

export function challengesDoneCount(world) {
  return Object.values(world.challenges).filter((c) => c.done).length;
}

// The highest point of anything the player (or the Keep) built: the Tower
// counts when any built point reaches the star.
function highestBuiltPoint(world) {
  let top = Infinity;
  for (const p of world.points) {
    if (p.invMass === 0) continue;
    if (p.y < top) top = p.y;
  }
  return top;
}

function checkTower(world) {
  return highestBuiltPoint(world) <= TOWER_STAR.y + TOWER_STAR.radius;
}

function checkBridge(world) {
  const ball = world.testBall?.circles[0];
  if (!ball || ball.gone) return false;
  return ball.x > BRIDGE_TARGET.x0 && ball.y > world.ground[0].y - 80;
}

function checkBasket(world) {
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

// The Keep is done for when its top has fallen below the flat line: a tower
// standing four storeys high keeps its top well above it, a flattened
// pile does not. Only the Keep's own truss counts, never the player's
// builds and never the target pin (which also carries keep:true).
function checkDemolition(world) {
  let top = Infinity;
  let found = false;
  for (const part of world.parts) {
    if (!part.keep || part.kind !== 'keep') continue;
    for (const p of part.points) {
      found = true;
      if (p.y < top) top = p.y;
    }
  }
  return found && top > KEEP_FLAT_Y;
}

// A ball within the target's ring counts as a hit.
function checkBullseye(world) {
  for (const c of world.circles) {
    if (c.kind !== 'ball') continue;
    if (Math.hypot(c.x - TARGET.x, c.y - TARGET.y) <= TARGET.radius) return true;
  }
  return false;
}

const CHECKERS = {
  tower: { check: checkTower, score: SCORE.tower, banner: 'TOWER COMPLETE! Your tower touched the golden star  +300' },
  bridge: { check: checkBridge, score: SCORE.bridge, banner: 'BRIDGE COMPLETE! The test ball rolled across the chasm  +300' },
  basket: { check: checkBasket, score: SCORE.basket, banner: 'BASKET! Nothing but net  +300' },
  demolition: { check: checkDemolition, score: SCORE.demolition, banner: 'DEMOLITION! The Keep is down  +300' },
  bullseye: { check: checkBullseye, score: SCORE.bullseye, banner: 'BULLSEYE! Right through the ring  +300' },
};

// Checked every step while running. A finished challenge pays points once
// and raises a banner, so the player sees the result of their construction.
export function checkChallenges(world) {
  const done = [];
  for (const [key, rule] of Object.entries(CHECKERS)) {
    const challenge = world.challenges[key];
    if (!challenge || challenge.done) continue;
    if (!rule.check(world)) continue;
    challenge.done = true;
    world.score += rule.score;
    raiseBanner(world, rule.banner);
    done.push(key);
  }
  return done;
}
