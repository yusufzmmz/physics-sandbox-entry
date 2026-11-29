// Tumbleworks — bootstrap: find the canvas, build the game, and either play
// it live or render one deterministic screenshot scene.
// A screenshot scene is picked with ?shot=<name>&seed=<n>; the game builds
// it, settles it for a fixed number of steps, draws it once and stops, then
// sets window.__shotReady so a capture script knows the frame is final.

import { Game } from './game.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

const canvas = document.getElementById('game');
canvas.width = WORLD_WIDTH;
canvas.height = WORLD_HEIGHT;

const game = new Game(canvas);
window.__tumbleworks = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // A screenshot frame is exactly the canvas: no footer, no scrollbars.
  const footer = document.querySelector('footer');
  if (footer) footer.remove();
  document.body.style.minHeight = 'auto';
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
  game.playShot(shot, seed);
} else {
  game.start();
}
