// Tumbleworks — input: mouse tools and keyboard shortcuts.
// Click-drag builds beams and ropes; a click spawns wheels, balls, crates,
// bombs and pins. In RUN mode the Grab tool drags live parts around, and a
// click on a bomb lights its fuse. The toolbar lives on the canvas, so a
// click in its strip selects a tool instead of touching the world.

import { TOOLBAR_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, TOOLS } from './config.js';
import { toolById } from './config.js';
import {
  makeBeam,
  makeRope,
  makeWheel,
  makeBall,
  makeCrate,
  makeBomb,
  makePin,
  removePart,
  partAt,
} from './parts.js';
import { spawnTestBall } from './world.js';

export function createUi(world) {
  return {
    world,
    tool: toolById('wood'),
    mouse: { x: 0, y: 0, down: false },
    dragging: false,
    dragStart: null,
    shiftHeld: false,
    grabbed: null,
    grabbedPoint: null,
  };
}

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = WORLD_WIDTH / rect.width;
  const scaleY = WORLD_HEIGHT / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

// With Shift held, a beam or rope snaps to the nearest 15 degrees, so the
// player can place precisely instead of eyeballing an angle.
export function snapPoint(from, to, shiftHeld) {
  if (!shiftHeld) return to;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return to;
  const step = Math.PI / 12;
  const angle = Math.round(Math.atan2(dy, dx) / step) * step;
  return { x: from.x + Math.cos(angle) * len, y: from.y + Math.sin(angle) * len };
}

function inToolbar(y) {
  return y < TOOLBAR_HEIGHT;
}

function toolbarToolAt(x) {
  const slotW = 104;
  const startX = 12;
  const index = Math.floor((x - startX) / slotW);
  if (index < 0 || index >= TOOLS.length) return null;
  return index;
}

export function attachInput(canvas, ui, game) {
  const world = ui.world;

  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(canvas, event);
    ui.mouse = { ...pos, down: true };
    ui.shiftHeld = event.shiftKey;
    if (inToolbar(pos.y)) {
      const index = toolbarToolAt(pos.x);
      if (index !== null) ui.tool = TOOLS[index];
      // The RUN/STOP button on the right of the toolbar.
      if (pos.x > WORLD_WIDTH - 132 && pos.x < WORLD_WIDTH - 12) game.toggleMode();
      return;
    }
    if (ui.tool.kind === 'grab') {
      const part = partAt(world, pos.x, pos.y, 30);
      if (part) {
        ui.grabbed = part;
        ui.grabbedPoint = nearestPointOf(part, pos.x, pos.y);
      }
      return;
    }
    if (ui.tool.kind === 'erase') {
      const part = partAt(world, pos.x, pos.y, 30);
      if (part) {
        removePart(world, part);
        game.audio.click();
      }
      return;
    }
    if (ui.tool.kind === 'bomb' && world.mode === 'run') {
      const part = partAt(world, pos.x, pos.y, 30);
      if (part && part.kind === 'bomb') {
        part.circles[0].lit = true;
        game.audio.click();
        return;
      }
    }
    if (ui.tool.kind === 'beam' || ui.tool.kind === 'rope') {
      ui.dragging = true;
      ui.dragStart = { ...pos };
      return;
    }
    // Single-click spawns.
    spawnAt(ui, pos);
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(canvas, event);
    ui.shiftHeld = event.shiftKey;
    ui.mouse = { ...pos, down: ui.mouse.down };
    if (ui.grabbed && ui.grabbedPoint) {
      const p = ui.grabbedPoint;
      p.px = p.x;
      p.py = p.y;
      p.x = pos.x;
      p.y = pos.y;
    }
  });

  window.addEventListener('mouseup', (event) => {
    ui.mouse.down = false;
    if (ui.dragging && ui.dragStart) {
      const pos = canvasPos(canvas, event);
      finishDrag(ui, ui.dragStart, pos);
    }
    ui.dragging = false;
    ui.dragStart = null;
    ui.grabbed = null;
    ui.grabbedPoint = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      game.toggleMode();
      return;
    }
    if (key === 'g') {
      world.gravityOn = !world.gravityOn;
      return;
    }
    if (key === 'w') {
      world.windOn = !world.windOn;
      world.wind = world.windOn ? 0.6 : 0;
      return;
    }
    if (key === 'r') {
      game.reset();
      return;
    }
    if (key === 'c') {
      game.clear();
      return;
    }
    if (key === 't') {
      spawnTestBall(world);
      return;
    }
    if (key === 'b') {
      const ball = makeBall(world, 120, 110, 15);
      world.partsBuilt += 1;
      void ball;
      return;
    }
    const tool = toolByKey(key);
    if (tool) ui.tool = tool;
  });
}

function toolByKey(key) {
  return TOOLS.find((t) => t.key === key) ?? null;
}

function nearestPointOf(part, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of part.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best) return best;
  for (const c of part.circles) {
    if (c.invMass === 0) continue;
    return c;
  }
  return null;
}

function finishDrag(ui, from, to) {
  const world = ui.world;
  const end = snapPoint(from, to, ui.shiftHeld);
  const dist = Math.hypot(end.x - from.x, end.y - from.y);
  if (dist < 12) return;
  if (ui.tool.kind === 'beam') {
    makeBeam(world, from.x, from.y, end.x, end.y, ui.tool.material);
    world.partsBuilt += 1;
  } else if (ui.tool.kind === 'rope') {
    makeRope(world, from.x, from.y, end.x, end.y);
    world.partsBuilt += 1;
  }
}

function spawnAt(ui, pos) {
  const world = ui.world;
  const tool = ui.tool;
  if (tool.kind === 'wheel') makeWheel(world, pos.x, pos.y);
  else if (tool.kind === 'ball') makeBall(world, pos.x, pos.y);
  else if (tool.kind === 'crate') makeCrate(world, pos.x, pos.y);
  else if (tool.kind === 'bomb') makeBomb(world, pos.x, pos.y);
  else if (tool.kind === 'pin') makePin(world, pos.x, pos.y);
  else return;
  world.partsBuilt += 1;
}
