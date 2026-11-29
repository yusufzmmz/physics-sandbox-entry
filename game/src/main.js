// Tumbleworks — boot: build the game, wire the input, and run the fixed-step loop.
// With ?shot=<name> in the URL the game stages one deterministic screenshot scene,
// steps it forward, draws a single frame and stops — that is how the screenshots in
// screenshots/ were taken, straight from this code.

import { FIELD, STEP } from './config.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shot = params.get('shot');

// Keep the canvas at the field's own size; CSS scales it to the window. Set it before
// anything draws: resizing a canvas wipes it.
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const game = createGame(canvas);
game.input = createInput(canvas, game);
game.reset(seed);

if (shot) {
  stageShot(shot, game);
  game.draw();
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      game.step(STEP);
      accumulator -= STEP;
    }
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
