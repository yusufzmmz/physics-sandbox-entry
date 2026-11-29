// Tumbleworks — the game loop: build mode, run mode, and the score.
// In BUILD the world is frozen so the player can place precisely; in RUN
// the physics steps, challenges are checked, and sounds answer every snap
// and boom. The loop runs on a fixed timestep so a scene behaves the same
// on any machine.

import { stepPhysics } from './physics.js';
import { createWorld, resetWorld, checkChallenges, clearPlayerParts } from './world.js';
import { render } from './render.js';
import { createUi, attachInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = createWorld(1);
    this.ui = createUi(this.world);
    this.audio = createAudio();
    this.running = false;
    this.lastTick = 0;
    this.accumulator = 0;
    attachInput(canvas, this.ui, this);
  }

  start() {
    this.running = true;
    this.lastTick = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const elapsed = Math.min(100, now - this.lastTick);
      this.lastTick = now;
      this.accumulator += elapsed;
      const stepMs = 1000 / 60;
      let steps = 0;
      while (this.accumulator >= stepMs && steps < 5) {
        this.update();
        this.accumulator -= stepMs;
        steps += 1;
      }
      if (steps === 5) this.accumulator = 0;
      render(this.ctx, this.world, this.ui);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  update() {
    const world = this.world;
    world.time += 1;
    if (world.mode !== 'run') return;
    stepPhysics(world);
    checkChallenges(world);
    this.playEvents();
    // A slow ambient wind that gusts, so flags and ropes never sit dead.
    if (world.windOn) {
      world.wind = 0.6 + 0.4 * Math.sin(world.time / 90);
    }
  }

  playEvents() {
    const world = this.world;
    for (const event of world.events) {
      if (event.type === 'snap') this.audio.snap(event.strength);
      if (event.type === 'boom') this.audio.boom(event.strength);
    }
    world.events = [];
  }

  toggleMode() {
    const world = this.world;
    world.mode = world.mode === 'run' ? 'build' : 'run';
    if (world.mode === 'run') {
      this.audio.startAmbience();
      // Anything the player built while paused now has to stand on its own.
      for (const p of world.points) {
        p.px = p.x;
        p.py = p.y;
      }
      for (const c of world.circles) {
        c.px = c.x;
        c.py = c.y;
      }
    }
    this.audio.click();
  }

  reset() {
    resetWorld(this.world);
    this.ui.tool = this.ui.tool; // keep the selected tool across a reset
  }

  clear() {
    clearPlayerParts(this.world);
    this.audio.click();
  }

  // A screenshot scene: build it, settle it for a fixed number of steps,
  // draw it once and stop. Deterministic from its seed.
  playShot(name, seed) {
    this.world = createWorld(seed);
    this.ui.world = this.world;
    applyShot(this, name, seed);
    const steps = shotSteps(name);
    for (let i = 0; i < steps; i++) {
      this.world.time += 1;
      stepPhysics(this.world);
      checkChallenges(this.world);
    }
    this.world.events = [];
    render(this.ctx, this.world, this.ui);
    window.__shotReady = true;
  }
}

function shotSteps(name) {
  if (name === 'collapse') return 55;
  if (name === 'flight') return 34;
  if (name === 'build') return 0;
  if (name === 'toolbar') return 0;
  return 60;
}
