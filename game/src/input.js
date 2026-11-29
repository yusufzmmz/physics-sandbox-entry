// Tumbleworks — mouse and keyboard: toolbar clicks, drag-to-build beams, click-to-spawn
// parts, grab-and-drag while the simulation runs, and every keyboard shortcut. The
// canvas is the whole interface, so the toolbar lives on it and shows in screenshots.

import { FIELD, SNAP, SNAP_JOINT, TOOLBAR, TOOLS } from './config.js';
import { isInPlayArea } from './world.js';

/** Toolbar button rectangles, laid out left to right across the bottom bar. */
export function toolbarButtons() {
  const buttons = [];
  const w = 104;
  const gap = 8;
  const x0 = 12;
  TOOLS.forEach((tool, i) => {
    buttons.push({
      tool,
      x: x0 + i * (w + gap),
      y: TOOLBAR.y + 8,
      w,
      h: 48,
    });
  });
  return buttons;
}

/** The challenge tabs along the top bar. */
export function challengeTabs() {
  return [
    { id: 'tower', label: 'TOWER', x: 12, y: 6, w: 92, h: 32 },
    { id: 'bridge', label: 'BRIDGE', x: 112, y: 6, w: 104, h: 32 },
    { id: 'basket', label: 'BASKET', x: 224, y: 6, w: 104, h: 32 },
  ];
}

/** The PLAY / PAUSE and TEST BALL buttons on the top-right of the screen. */
export function controlButtons() {
  return [
    { id: 'run', label: 'RUN', x: FIELD.width - 276, y: 6, w: 84, h: 32 },
    { id: 'test', label: 'TEST BALL', x: FIELD.width - 184, y: 6, w: 116, h: 32 },
    { id: 'clear', label: 'CLEAR', x: FIELD.width - 60, y: 6, w: 52, h: 32 },
  ];
}

function snapToGrid(value) {
  return Math.round(value / SNAP) * SNAP;
}

export function createInput(canvas, game) {
  const input = {
    mouse: { x: 0, y: 0, down: false },
    drag: null, // { kind, x1, y1, joint } while a beam/rope is being drawn
    grabbed: null, // particle held by the mouse while running
    hoverPart: null,
    updateHover() {
      if (!game.running) {
        const { nearestJoint } = game.partsApi;
        input.hoverPart = nearestJoint(game.physics, input.mouse.x, input.mouse.y, 22);
      }
    },
    onPointerMove(event) {
      const rect = canvas.getBoundingClientRect();
      input.mouse.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
      input.mouse.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
      if (input.grabbed) {
        input.grabbed.x = input.mouse.x;
        input.grabbed.y = input.mouse.y;
      }
      input.updateHover();
    },
    onPointerDown(event) {
      game.audio.resume();
      input.mouse.down = true;
      input.onPointerMove(event);
      const { x, y } = input.mouse;
      // Toolbar first: a click there selects a tool.
      for (const button of toolbarButtons()) {
        if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
          game.selectTool(button.tool.id);
          game.audio.click();
          return;
        }
      }
      // Challenge tabs and control buttons along the top.
      for (const tab of challengeTabs()) {
        if (x >= tab.x && x <= tab.x + tab.w && y >= tab.y && y <= tab.y + tab.h) {
          game.selectChallenge(tab.id);
          game.audio.click();
          return;
        }
      }
      for (const button of controlButtons()) {
        if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
          if (button.id === 'run') game.toggleRun();
          if (button.id === 'test') game.dropTestBall();
          if (button.id === 'clear') game.clearBuild();
          game.audio.click();
          return;
        }
      }
      if (!isInPlayArea(x, y)) return;
      game.handleCanvasPress(x, y);
    },
    onPointerUp(event) {
      input.mouse.down = false;
      input.onPointerMove(event);
      if (input.grabbed) {
        input.grabbed.pinned = false;
        input.grabbed.invMass = 1 / input.grabbed.mass;
        input.grabbed = null;
      }
      if (input.drag) {
        game.finishBeamDrag(input.drag);
        input.drag = null;
      }
    },
    onKeyDown(event) {
      const key = event.key.toLowerCase();
      if (key === ' ') { event.preventDefault(); game.toggleRun(); return; }
      if (key === 'r') { game.clearBuild(); return; }
      if (key === 'g') { game.toggleGravity(); return; }
      if (key === 'w') { game.toggleWind(); return; }
      if (key === 't') { game.dropTestBall(); return; }
      const tool = TOOLS.find((t) => t.key === key);
      if (tool) game.selectTool(tool.id);
    },
    snapPoint(x, y) {
      const joint = game.partsApi.nearestJoint(game.physics, x, y, SNAP_JOINT);
      if (joint) return { x: joint.x, y: joint.y, joint };
      return { x: snapToGrid(x), y: snapToGrid(y), joint: null };
    },
  };

  canvas.addEventListener('pointermove', (e) => input.onPointerMove(e));
  canvas.addEventListener('pointerdown', (e) => input.onPointerDown(e));
  window.addEventListener('pointerup', (e) => input.onPointerUp(e));
  window.addEventListener('keydown', (e) => input.onKeyDown(e));
  return input;
}
