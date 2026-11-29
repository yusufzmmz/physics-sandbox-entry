// Tumbleworks — one place for every number the game agrees on: field size, physics
// tuning, materials, tools, palette and challenges. Tweak a value here and the whole
// sandbox retunes, because nothing else hard-codes a number that lives here.

export const FIELD = { width: 1280, height: 720 };
export const TOOLBAR = { height: 64, y: 720 - 64 };
export const HUD = { height: 44 };

// Physics: verlet integration on a fixed step, two substeps a frame for stability.
export const STEP = 1 / 60;
export const SUBSTEPS = 2;
export const ITERATIONS = 14;
export const GRAVITY = 1500; // px / s^2 — heavy enough that drops feel weighty
export const AIR_DRAG = 0.999;
export const GROUND_FRICTION = 0.82;
export const MAX_PARTICLES = 420;

// How far a stick may stretch before it snaps, and how stiff it is while it holds.
export const MATERIALS = {
  wood: { breakStrain: 0.055, stiffness: 1.0, density: 1.0, color: '#b07a3e', dark: '#8a5c28', label: 'Wood beam' },
  steel: { breakStrain: 0.16, stiffness: 1.0, density: 2.2, color: '#9aa7b5', dark: '#6d7a88', label: 'Steel beam' },
  rope: { breakStrain: 0.35, stiffness: 0.9, density: 0.25, color: '#d8c49a', dark: '#a89468', label: 'Rope' },
  rubber: { breakStrain: 0.3, stiffness: 0.85, density: 0.8, color: '#3f3a44', dark: '#262229', label: 'Ball' },
};

// The toolbar, in order. `key` is the keyboard shortcut for the tool.
export const TOOLS = [
  { id: 'wood', key: '1', label: 'Wood', hint: 'Drag to lay a wood beam' },
  { id: 'steel', key: '2', label: 'Steel', hint: 'Drag to lay a steel beam' },
  { id: 'rope', key: '3', label: 'Rope', hint: 'Drag to hang a rope' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a wheel' },
  { id: 'ball', key: '5', label: 'Ball', hint: 'Click to drop a bouncy ball' },
  { id: 'box', key: '6', label: 'Crate', hint: 'Click to drop a crate' },
  { id: 'bomb', key: '7', label: 'Bomb', hint: 'Click to place a bomb (booms!)' },
  { id: 'pin', key: '8', label: 'Pin', hint: 'Click a joint to pin it in place' },
  { id: 'grab', key: '9', label: 'Grab', hint: 'Drag parts around while it runs' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Click a part to remove it' },
];

// Palette: a dusk workshop — warm wood, slate steel, teal sky.
export const PALETTE = {
  skyTop: '#1d2f45',
  skyMid: '#2c4a63',
  skyBottom: '#4a6b7a',
  ground: '#5d4630',
  groundTop: '#7a5c3d',
  platform: '#6b5a44',
  platformTop: '#8d7a5c',
  star: '#ffd94d',
  basket: '#e2574c',
  text: '#f2ead8',
  textDim: '#b9c4c9',
  toolbar: '#20262e',
  toolbarEdge: '#3a434e',
  accent: '#ffb347',
  danger: '#ff5a4e',
  ghost: 'rgba(255, 255, 255, 0.55)',
};

// Challenge goals: three different jobs the player can finish with what they build.
export const CHALLENGES = [
  {
    id: 'tower',
    name: 'Tower: touch the star',
    short: 'Tower',
    goal: 'Build a tower tall enough to touch the golden star.',
    tip: 'Pin beams to the ground, brace with triangles — wood snaps under strain.',
  },
  {
    id: 'bridge',
    name: 'Bridge: cross the gap',
    short: 'Bridge',
    goal: 'Span the pit, then press TEST BALL and roll it to the far side.',
    tip: 'Steel holds a span; hang the deck from ropes for extra reach.',
  },
  {
    id: 'basket',
    name: 'Basket: launch the ball',
    short: 'Basket',
    goal: 'Build a launcher and lob a ball into the red basket.',
    tip: 'A catapult arm + a bomb, or a ramp + a fast wheel, both work.',
  },
];

export const SNAP = 10; // build grid, px
export const SNAP_JOINT = 20; // snap a beam end to a nearby joint, px
export const BOMB_FUSE = 1.6; // seconds from a hard impact to the boom
export const BOMB_RADIUS = 150;
export const BOMB_POWER = 2600;
