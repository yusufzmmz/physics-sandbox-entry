// Tumbleworks — the game itself: build mode vs run mode, tools, challenges, scoring,
// bombs, splinters and the fixed-step loop. It owns the physics world and hands the
// renderer everything it needs to draw one frame.

import {
  BOMB_FUSE,
  BOMB_POWER,
  BOMB_RADIUS,
  CHALLENGES,
  GRAVITY,
  STEP,
  TOOLS,
} from './config.js';
import { createAudio } from './audio.js';
import { makeRandom } from './random.js';
import {
  buildBeam,
  buildRope,
  nearestJoint,
  partAt,
  pinJoint,
  spawnBall,
  spawnBomb,
  spawnBox,
  spawnWheel,
} from './parts.js';
import { createPhysics, explode, stepPhysics } from './physics.js';
import { render } from './render.js';
import {
  TEST_BALL,
  basketScored,
  bridgeCrossed,
  buildTerrain,
  starTouched,
} from './world.js';
import * as partsApi from './parts.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const game = {
    canvas,
    ctx,
    physics: createPhysics(),
    audio: createAudio(),
    partsApi,
    time: 0,
    running: false,
    toolId: 'wood',
    challengeId: 'tower',
    stars: [false, false, false],
    gravityOn: true,
    wind: 0,
    banner: null,
    bannerUntil: 0,
    effects: [],
    seed: 1,
    input: null, // set by main.js after createInput
    tool() {
      return TOOLS.find((t) => t.id === this.toolId) ?? TOOLS[0];
    },
    selectTool(id) {
      this.toolId = id;
    },
    selectChallenge(id) {
      this.challengeId = id;
      this.banner = CHALLENGES.find((c) => c.id === id).tip;
      this.bannerUntil = this.time + 5;
    },
    toggleRun() {
      this.running = !this.running;
      if (this.running) this.banner = null;
    },
    toggleGravity() {
      this.gravityOn = !this.gravityOn;
    },
    toggleWind() {
      this.wind = this.wind === 0 ? 120 : 0;
    },
    dropTestBall() {
      spawnBall(this.physics, TEST_BALL.x, TEST_BALL.y, 15);
      this.audio.pop();
      if (!this.running) this.running = true;
    },
    clearBuild() {
      this.physics.clearDynamic();
      this.effects = [];
      this.running = false;
    },
    /** A click or drag-start on the play area, with the active tool. */
    handleCanvasPress(x, y) {
      const tool = this.toolId;
      if (tool === 'wood' || tool === 'steel') {
        const snapped = this.input.snapPoint(x, y);
        this.input.drag = { kind: tool, x1: snapped.x, y1: snapped.y, joint: snapped.joint };
        return;
      }
      if (tool === 'rope') {
        const snapped = this.input.snapPoint(x, y);
        this.input.drag = { kind: 'rope', x1: snapped.x, y1: snapped.y, joint: snapped.joint };
        return;
      }
      if (tool === 'wheel') { spawnWheel(this.physics, x, y); this.audio.pop(); return; }
      if (tool === 'ball') { spawnBall(this.physics, x, y); this.audio.pop(); return; }
      if (tool === 'box') { spawnBox(this.physics, x, y); this.audio.pop(); return; }
      if (tool === 'bomb') {
        const bomb = spawnBomb(this.physics, x, y);
        bomb.fuse = BOMB_FUSE;
        bomb.lit = true;
        this.audio.pop();
        return;
      }
      if (tool === 'pin') {
        const joint = pinJoint(this.physics, x, y);
        if (joint) this.audio.click();
        return;
      }
      if (tool === 'grab') {
        const joint = nearestJoint(this.physics, x, y, 26);
        if (joint && !joint.pinned) {
          joint.pinned = true;
          joint.invMass = 0;
          joint.px = joint.x;
          joint.py = joint.y;
          this.input.grabbed = joint;
        }
        return;
      }
      if (tool === 'erase') {
        const part = partAt(this.physics, x, y);
        if (part) {
          this.physics.removePart(part);
          this.audio.click();
        }
      }
    },
    /** Finish a beam/rope drag: build it between the drag start and the snapped end. */
    finishBeamDrag(drag) {
      const snapped = this.input.snapPoint(this.input.mouse.x, this.input.mouse.y);
      const length = Math.hypot(snapped.x - drag.x1, snapped.y - drag.y1);
      if (length < 18) return;
      if (drag.kind === 'rope') {
        buildRope(this.physics, drag.x1, drag.y1, snapped.x, snapped.y);
      } else {
        buildBeam(this.physics, drag.x1, drag.y1, snapped.x, snapped.y, drag.kind);
      }
      this.audio.thud(0.5);
    },
    burst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.6);
        this.effects.push({
          x, y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - 60,
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
          color,
        });
      }
    },
    stepEffects(dt) {
      for (const e of this.effects) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 900 * dt;
        e.life -= dt;
      }
      this.effects = this.effects.filter((e) => e.life > 0);
    },
    /** One fixed frame: step the sim, handle breaks, bombs, goals and effects. */
    step(dt) {
      this.time += dt;
      if (this.banner && this.time > this.bannerUntil) this.banner = null;
      if (this.running) {
        stepPhysics(this.physics, dt, {
          gravity: this.gravityOn ? GRAVITY : 0,
          wind: this.wind,
        });
        for (const stick of this.physics.broken) {
          const mx = (stick.a.x + stick.b.x) / 2;
          const my = (stick.a.y + stick.b.y) / 2;
          this.burst(mx, my, '#d8a05e', 8, 160);
          this.audio.snap();
        }
        for (const hit of this.physics.impacts) {
          if (hit.strength > 0.45) this.audio.thud(hit.strength);
        }
        // Bombs: a hard hit lights the fuse; a lit fuse booms.
        for (const part of [...this.physics.parts]) {
          if (part.kind !== 'bomb') continue;
          const p = part.particles[0];
          const speed = Math.hypot(p.x - p.px, p.y - p.py);
          if (!part.lit && speed > 14) { part.lit = true; part.fuse = BOMB_FUSE; }
          if (part.lit) {
            part.fuse -= dt;
            if (part.fuse <= 0) {
              explode(this.physics, p.x, p.y, BOMB_RADIUS, BOMB_POWER);
              this.burst(p.x, p.y, '#ff7a2a', 26, 420);
              this.burst(p.x, p.y, '#5a5a66', 14, 200);
              this.audio.boom();
              this.physics.removePart(part);
            }
          }
        }
        this.checkGoals();
      }
      this.stepEffects(dt);
    },
    checkGoals() {
      const index = CHALLENGES.findIndex((c) => c.id === this.challengeId);
      if (index < 0 || this.stars[index]) return;
      let done = false;
      if (this.challengeId === 'tower') done = starTouched(this.physics);
      if (this.challengeId === 'bridge') done = bridgeCrossed(this.physics);
      if (this.challengeId === 'basket') done = basketScored(this.physics);
      if (done) {
        this.stars[index] = true;
        this.banner = `★ ${CHALLENGES[index].name} — complete!`;
        this.bannerUntil = this.time + 5;
        this.audio.win();
      }
    },
    /** A small starter yard so first-time players see something built, not empty sky. */
    seedDemo() {
      // A braced truss tower on the left, pinned at its feet so it stands: two base
      // verticals, a braced box, then a zig-zag of triangles climbing to the star.
      const left = buildBeam(this.physics, 120, 612, 120, 520, 'wood');
      const right = buildBeam(this.physics, 200, 612, 200, 520, 'wood');
      left.particles[0].pinned = true;
      left.particles[0].invMass = 0;
      right.particles[0].pinned = true;
      right.particles[0].invMass = 0;
      buildBeam(this.physics, 120, 520, 200, 520, 'wood');
      buildBeam(this.physics, 120, 520, 200, 612, 'wood');
      buildBeam(this.physics, 120, 520, 260, 440, 'wood');
      buildBeam(this.physics, 260, 440, 200, 520, 'wood');
      buildBeam(this.physics, 260, 440, 300, 360, 'wood');
      buildBeam(this.physics, 300, 360, 200, 520, 'wood');
      spawnWheel(this.physics, 420, 580);
      spawnBall(this.physics, 340, 560, 14);
    },
    draw() {
      render(this.ctx, this);
    },
    /** Reset the world: terrain, demo build, fresh score. */
    reset(seed = 1) {
      this.seed = seed;
      this.physics.clearDynamic();
      this.physics.segments = [];
      buildTerrain(this.physics);
      this.effects = [];
      this.stars = [false, false, false];
      this.banner = null;
      this.running = false;
      this.time = 0;
      void makeRandom(seed);
      this.seedDemo();
    },
  };
  return game;
}
