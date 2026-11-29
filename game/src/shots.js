// Tumbleworks — deterministic screenshot scenes.
// Each shot is a fixed recipe: the same seed always builds the same scene,
// and the game then settles it for a fixed number of steps, so the captured
// frame is identical on every machine. The four shots are the game's cover
// (a crane, a tower touching the star, the Keep and the target), a collapse
// (a wrecking ball smashing a crate tower mid-impact), a flight (a wheeled
// cart sailing over the chasm) and a build (a half-finished suspension
// bridge with a ghost beam mid-drag).

import { linkPoints, makeTruss } from './parts.js';
import {
  makeBeam,
  makeRope,
  makeWheel,
  makeBall,
  makeCrate,
  makeBomb,
  makePin,
} from './parts.js';
import { toolById } from './config.js';
import { checkChallenges } from './world.js';

// Give a point or a circle a velocity in Verlet terms: where it was last
// step is where it is now, minus the velocity.
function fling(body, vx, vy) {
  body.px = body.x - vx;
  body.py = body.y - vy;
}

function flingPart(part, vx, vy) {
  for (const p of part.points) fling(p, vx, vy);
  for (const c of part.circles) fling(c, vx, vy);
}

// 1-cover: a crane lifts a crate on a rope beside a tower that reaches the
// golden star, with the Keep standing and the target hanging on the far bank.
// The tower really does touch the star, so the game's own challenge check
// pays the 300 points and raises the banner in the frame.
function shotBuild(game) {
  const world = game.world;
  world.mode = 'build';
  const pin = makePin(world, 280, 170);
  const arm = makeBeam(world, 280, 170, 500, 270, 'steel');
  linkPoints(world, pin.points[0], arm.points[0], 'steel');
  const jib = makeBeam(world, 500, 270, 350, 380, 'steel');
  linkPoints(world, arm.points[1], jib.points[0], 'steel');
  const rope = makeRope(world, 500, 270, 500, 400);
  linkPoints(world, arm.points[1], rope.points[0], 'rope');
  const crate = makeCrate(world, 500, 445, 46);
  linkPoints(world, rope.points[rope.points.length - 1], crate.points[0], 'rope');

  // The tower stands on the right bank and leans a steel mast up to the
  // star: a real structure on solid ground, not a stack over the chasm.
  const tower = makeTruss(world, 780, 6, 'truss', 'tower');
  const top = tower.points.slice(-2);
  const mast = makeBeam(world, 780, 372, 655, 105, 'steel');
  linkPoints(world, mast.points[0], top[0], 'steel');
  linkPoints(world, mast.points[0], top[1], 'steel');

  makeWheel(world, 880, 626, 22);
  makeBall(world, 830, 620, 15);
  makeBomb(world, 1060, 630);
  world.partsBuilt = 15;

  // The tower touches the star, so the game itself completes the challenge.
  checkChallenges(world);
}

// 2-collapse: a wrecking ball arcs into a truss tower on the far bank.
// The tower is braced only at its foot and its crown, so the middle bays
// rack when the ball hits high: the frame is caught leaning hard, beams
// glowing red with strain, a few links snapped, the ball buried in it.
function shotCollapse(game) {
  const world = game.world;
  world.mode = 'run';
  makeTruss(world, 790, 5, 'truss', 'tower', 'wood', [0, 3]);
  makeCrate(world, 700, 625, 46);
  makeCrate(world, 900, 625, 46);
  makeBeam(world, 420, 560, 520, 620, 'wood');
  const ball = makeBall(world, 500, 180, 34);
  flingPart(ball, 6.5, -1);
  world.partsBuilt = 9;
}

// 3-flight: a two-wheeled cart with a crate aboard, launched off the left
// bank so it sails over the chasm. The cart is one connected assembly — a
// steel chassis ties the wheels together and the crate is braced to it —
// so it flies as a vehicle, not as loose parts.
function shotFlight(game) {
  const world = game.world;
  world.mode = 'run';
  const wheelA = makeWheel(world, 500, 566, 22);
  const wheelB = makeWheel(world, 584, 566, 22);
  const crate = makeCrate(world, 542, 512, 46);
  const chassis = makeBeam(world, 500, 566, 584, 566, 'steel');
  linkPoints(world, crate.points[2], chassis.points[0], 'wood');
  linkPoints(world, crate.points[3], chassis.points[1], 'wood');
  flingPart(wheelA, 5.0, -7);
  flingPart(wheelB, 5.0, -7);
  flingPart(crate, 5.0, -7);
  flingPart(chassis, 5.0, -7);
  makeCrate(world, 300, 625, 46);
  makeCrate(world, 346, 625, 46);
  makeBall(world, 180, 600, 15);
  makeBeam(world, 380, 600, 470, 640, 'wood');
  world.partsBuilt = 8;
}

// 4-build: a half-finished suspension bridge across the chasm, a ghost beam
// mid-drag, and the wood tool selected in the toolbar. A pin above the gap
// hangs a rope down to the bridge's midpoint, so the rope tool shows too.
function shotToolbar(game) {
  const world = game.world;
  world.mode = 'build';
  game.ui.tool = toolById('wood');
  makeBeam(world, 470, 612, 560, 600, 'wood');
  makeBeam(world, 560, 600, 640, 596, 'wood');
  makeBeam(world, 640, 596, 706, 612, 'wood');
  const pin = makePin(world, 640, 300);
  const rope = makeRope(world, 640, 300, 640, 596);
  linkPoints(world, pin.points[0], rope.points[0], 'rope');
  makeCrate(world, 420, 625, 46);
  makeCrate(world, 466, 625, 46);
  makeBall(world, 340, 620, 15);
  makeWheel(world, 880, 626, 22);
  // The ghost preview: the player is dragging the next beam right now.
  game.ui.dragging = true;
  game.ui.dragStart = { x: 706, y: 612 };
  game.ui.mouse = { x: 812, y: 596, down: true };
  world.partsBuilt = 9;
}

const SHOTS = {
  build: shotBuild,
  collapse: shotCollapse,
  flight: shotFlight,
  toolbar: shotToolbar,
};

export function applyShot(game, name, seed) {
  const build = SHOTS[name] ?? SHOTS.build;
  void seed;
  build(game);
}

export function shotNames() {
  return Object.keys(SHOTS);
}
