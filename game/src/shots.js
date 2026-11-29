// Tumbleworks — deterministic screenshot scenes.
// Each shot is a fixed recipe: the same seed always builds the same scene,
// and the game then settles it for a fixed number of steps, so the captured
// frame is identical on every machine. The four shots are the game's cover
// (a crane, a tower and a crate on a rope), a collapse (a wrecking ball
// smashing a crate tower), a flight (a wheeled cart sailing over the chasm)
// and a build (a half-finished bridge with a ghost beam mid-drag).

import { createLink } from './physics.js';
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

// Join two existing points with a stick, e.g. a rope to a crate it carries.
function tie(world, a, b, kind = 'wood') {
  const link = createLink(a, b, kind);
  world.links.push(link);
  return link;
}

// 1-cover: a crane lifts a crate on a rope beside a tower reaching for the
// star, with a wheel and a ball waiting on the ground.
function shotBuild(game) {
  const world = game.world;
  world.mode = 'build';
  const pin = makePin(world, 280, 170);
  const arm = makeBeam(world, 280, 170, 500, 270, 'steel');
  tie(world, pin.points[0], arm.points[0], 'steel');
  const jib = makeBeam(world, 500, 270, 350, 380, 'steel');
  tie(world, arm.points[1], jib.points[0], 'steel');
  const rope = makeRope(world, 500, 270, 500, 400);
  tie(world, arm.points[1], rope.points[0], 'rope');
  const crate = makeCrate(world, 500, 445, 46);
  tie(world, rope.points[rope.points.length - 1], crate.points[0], 'rope');

  // The tower: a stack of crates braced with wood, topped by a steel mast.
  let y = 625;
  for (let i = 0; i < 5; i++) {
    makeCrate(world, 640, y, 46);
    y -= 46;
  }
  makeBeam(world, 596, 602, 684, 510, 'wood');
  makeBeam(world, 684, 602, 596, 510, 'wood');
  const mast = makeBeam(world, 640, 418, 640, 140, 'steel');
  void mast;
  makeWheel(world, 880, 626, 22);
  makeBall(world, 960, 620, 15);
  makeBomb(world, 1060, 630);
  world.partsBuilt = 12;
}

// 2-collapse: a wrecking ball arcs into a crate tower on the far bank.
function shotCollapse(game) {
  const world = game.world;
  world.mode = 'run';
  let y = 625;
  for (let i = 0; i < 5; i++) {
    makeCrate(world, 790, y, 46);
    y -= 46;
  }
  makeBeam(world, 746, 602, 834, 510, 'wood');
  makeCrate(world, 700, 625, 46);
  makeCrate(world, 900, 625, 46);
  makeBeam(world, 420, 560, 520, 620, 'wood');
  const ball = makeBall(world, 540, 220, 26);
  flingPart(ball, 5.2, 1.2);
  world.partsBuilt = 9;
}

// 3-flight: a two-wheeled cart with a crate aboard, launched off the left
// bank so it sails over the chasm.
function shotFlight(game) {
  const world = game.world;
  world.mode = 'run';
  const wheelA = makeWheel(world, 500, 566, 22);
  const wheelB = makeWheel(world, 584, 566, 22);
  const crate = makeCrate(world, 542, 520, 46);
  flingPart(wheelA, 4.5, -7);
  flingPart(wheelB, 4.5, -7);
  flingPart(crate, 4.5, -7);
  makeCrate(world, 300, 625, 46);
  makeCrate(world, 346, 625, 46);
  makeBall(world, 180, 600, 15);
  makeBeam(world, 380, 600, 470, 640, 'wood');
  world.partsBuilt = 7;
}

// 4-build: a half-finished bridge across the chasm, a ghost beam mid-drag,
// and the wood tool selected in the toolbar.
function shotToolbar(game) {
  const world = game.world;
  world.mode = 'build';
  game.ui.tool = toolById('wood');
  makeBeam(world, 470, 612, 560, 648, 'wood');
  makeBeam(world, 560, 648, 640, 618, 'wood');
  makeBeam(world, 640, 618, 706, 640, 'wood');
  makeCrate(world, 420, 625, 46);
  makeCrate(world, 466, 625, 46);
  makeBall(world, 340, 620, 15);
  makeWheel(world, 980, 626, 22);
  // The ghost preview: the player is dragging the next beam right now.
  game.ui.dragging = true;
  game.ui.dragStart = { x: 706, y: 640 };
  game.ui.mouse = { x: 812, y: 596, down: true };
  world.partsBuilt = 6;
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
