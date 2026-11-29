// Tumbleworks — screenshot scenes behind ?shot=build|collapse|flight|toolbar. Each one
// builds a real yard with the same part factories the player uses, then steps the real
// simulation forward a fixed number of frames, so every screenshot is a genuine frame
// of play and the same seed always gives the same frame.

import { STEP } from './config.js';
import { makeRandom } from './random.js';
import {
  buildBeam,
  buildRope,
  spawnBall,
  spawnBomb,
  spawnBox,
  spawnWheel,
} from './parts.js';
import { makeStick } from './physics.js';
import { GROUND_Y, PIT } from './world.js';

function fling(part, vx, vy) {
  if (!part) return;
  // Give a part an initial velocity by offsetting where it was last frame.
  for (const p of part.particles) {
    p.px = p.x - vx * STEP;
    p.py = p.y - vy * STEP;
  }
}

/** A tall, narrow tower of crates and beams, ready to be knocked over. */
function buildTallTower(game) {
  const physics = game.physics;
  const base = 300;
  for (let level = 0; level < 4; level += 1) {
    const y = GROUND_Y - 22 - level * 46;
    spawnBox(physics, base, y, 44);
  }
  buildBeam(physics, base - 60, GROUND_Y, base - 22, GROUND_Y - 180, 'wood');
  buildBeam(physics, base + 60, GROUND_Y, base + 22, GROUND_Y - 180, 'wood');
  buildBeam(physics, base - 22, GROUND_Y - 180, base + 22, GROUND_Y - 180, 'wood');
  buildBeam(physics, base - 22, GROUND_Y - 180, base, GROUND_Y - 240, 'wood');
  buildBeam(physics, base + 22, GROUND_Y - 180, base, GROUND_Y - 240, 'wood');
}

/** A two-wheel cart with a crate on top, the kind of vehicle players build. */
function buildCart(game, x, y) {
  const physics = game.physics;
  const parts = [];
  const front = spawnWheel(physics, x + 52, y, 24);
  const rear = spawnWheel(physics, x - 52, y, 24);
  parts.push(front, rear);
  const deckA = front.particles[0];
  const deckB = rear.particles[0];
  const crate = spawnBox(physics, x, y - 74, 40);
  parts.push(crate);
  // The deck and the braces meet the wheel centres and the crate's bottom corners
  // exactly, so getJoint shares those joints and the cart holds together as one
  // vehicle. An endpoint a few pixels off would leave the deck floating free.
  parts.push(buildBeam(physics, deckA.x, deckA.y, deckB.x, deckB.y, 'steel'));
  parts.push(buildBeam(physics, deckA.x, deckA.y, crate.particles[2].x, crate.particles[2].y, 'wood'));
  parts.push(buildBeam(physics, deckB.x, deckB.y, crate.particles[3].x, crate.particles[3].y, 'wood'));
  return parts;
}

/**
 * Stage the named scene on `game` (already reset with the seed) and leave it
 * drawn-ready. Returns nothing; the caller renders one frame.
 */
export function stageShot(name, game) {
  const physics = game.physics;
  const random = makeRandom(game.seed);
  void random;
  if (name === 'collapse') {
    game.selectChallenge('tower');
    game.selectTool('ball');
    buildTallTower(game);
    // The wrecking ball arcs in from the right and smashes the tower's middle.
    const wrecking = spawnBall(physics, 520, 280, 26);
    fling(wrecking, -320, -60);
    const second = spawnBall(physics, 480, 160, 20);
    fling(second, -220, 0);
    game.running = true;
    // Capture mid-collapse: the tower is toppling and debris is still in the air.
    for (let i = 0; i < 55; i += 1) game.step(STEP);
    return;
  }
  if (name === 'flight') {
    game.selectChallenge('basket');
    game.selectTool('wheel');
    // Clear the demo wheel and ball from the launch zone, or they tangle the cart.
    for (const part of [...game.physics.parts]) {
      const centre = part.particles[0];
      if ((part.kind === 'wheel' || part.kind === 'ball') && centre.x > 300 && centre.x < 500) {
        game.physics.removePart(part);
      }
    }
    // Launched from the left, the cart sails over the pit mid-flight.
    const cart = buildCart(game, 400, 588);
    for (const part of cart) fling(part, 620, -520);
    const ball = spawnBall(physics, 400, 470, 15);
    fling(ball, 500, -420);
    game.running = true;
    for (let i = 0; i < 22; i += 1) game.step(STEP);
    return;
  }
  if (name === 'toolbar') {
    game.selectChallenge('bridge');
    game.selectTool('steel');
    // A bridge half across the pit, with the player mid-drag on the next beam.
    buildBeam(physics, PIT.x1 - 40, GROUND_Y, PIT.x1 + 60, GROUND_Y - 8, 'steel');
    buildBeam(physics, PIT.x1 + 60, GROUND_Y - 8, PIT.x1 + 140, GROUND_Y - 4, 'steel');
    buildBeam(physics, PIT.x1 - 40, GROUND_Y, PIT.x1 + 60, GROUND_Y - 46, 'wood');
    buildRope(physics, PIT.x1 - 40, GROUND_Y - 46, PIT.x1 + 140, GROUND_Y - 4);
    spawnWheel(physics, 460, 580);
    spawnBall(physics, 380, 540, 14);
    game.input.drag = { kind: 'steel', x1: PIT.x1 + 140, y1: GROUND_Y - 4, joint: null };
    game.input.mouse.x = PIT.x1 + 220;
    game.input.mouse.y = GROUND_Y - 6;
    game.running = false;
    game.draw();
    return;
  }
  // Default: the cover — a busy yard in motion. Crane, tower, bridge, rolling wheel.
  game.selectChallenge('tower');
  game.selectTool('wood');
  const mast = buildBeam(physics, 480, GROUND_Y, 480, 420, 'steel');
  mast.particles[0].pinned = true;
  mast.particles[0].invMass = 0;
  // A back-stay triangulates the mast: one pin at its foot cannot hold a leaning load.
  const stay = buildBeam(physics, 480, 420, 360, GROUND_Y, 'steel');
  stay.particles[1].pinned = true;
  stay.particles[1].invMass = 0;
  // A proper jib truss: apex above the pivot, tie-bar down to the jib tip, jib level.
  // (A rope on the jib's third side would sag — the triangle must be beams.)
  buildBeam(physics, 480, 420, 480, 340, 'steel');
  buildBeam(physics, 480, 340, 620, 420, 'steel');
  buildBeam(physics, 480, 420, 620, 420, 'steel');
  // A second back-stay from the apex: the jib triangle hangs off the pivot alone
  // otherwise, and the whole crane would swing around it like a pendulum.
  const stay2 = buildBeam(physics, 480, 340, 300, GROUND_Y, 'steel');
  stay2.particles[1].pinned = true;
  stay2.particles[1].invMass = 0;
  const craneRope = buildRope(physics, 620, 420, 620, 520);
  const crate = spawnBox(physics, 620, 545, 44);
  // Tie the rope's end to the crate's top corner so the crane really holds it.
  const tie = makeStick(craneRope.particles[craneRope.particles.length - 1], crate.particles[0], 'rope');
  physics.addStick(tie);
  buildBeam(physics, 860, GROUND_Y, 980, GROUND_Y - 10, 'wood');
  const wheel = spawnWheel(physics, 1020, 560);
  fling(wheel, 260, 0);
  const ball = spawnBall(physics, 420, 300, 16);
  fling(ball, 120, 0);
  const bomb = spawnBomb(physics, 180, 560);
  void bomb;
  game.running = true;
  for (let i = 0; i < 150; i += 1) game.step(STEP);
}
