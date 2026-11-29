// Tumbleworks — configuration: every tunable number of the sandbox in one place.
// Gravity, wind, tool definitions, palette and challenge geometry live here so
// the physics, the renderer and the input layer all agree on the same world.

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 648;
export const TOOLBAR_HEIGHT = 64;

// Verlet integration: one fixed step is 1/60 of a second of game time.
export const STEP_SECONDS = 1 / 60;
export const GRAVITY = 0.42;
export const WIND_MAX = 0.12;
export const CONSTRAINT_ITERATIONS = 12;
export const AIR_DRAG = 0.999;
export const GROUND_FRICTION = 0.86;
export const WALL_BOUNCE = 0.35;

// A beam snaps when it is stretched past this fraction of its rest length,
// or crushed below this fraction. Steel tolerates far more than wood.
export const WOOD_BREAK_STRETCH = 1.22;
export const WOOD_BREAK_CRUSH = 0.62;
export const STEEL_BREAK_STRETCH = 1.45;
export const STEEL_BREAK_CRUSH = 0.45;

// A rope only pulls when it is taut; slack rope hangs loose and holds nothing.
export const ROPE_SEGMENTS = 4;

// The chasm the Bridge challenge must cross, and the star the Tower must touch.
export const CHASM = { x0: 560, x1: 724 };
export const TOWER_STAR = { x: 640, y: 96, radius: 26 };
export const BASKET = { x: 1148, y: 584, width: 96, height: 64 };
export const BRIDGE_TARGET = { x0: 760, x1: 1240 };
// The Bullseye target: a hanging ring the player must hit with a ball.
export const TARGET = { x: 990, y: 280, radius: 40 };
// The Keep: a braced truss tower on the far bank that the Demolition
// challenge asks the player to topple. Its parts are tagged keep:true.
export const KEEP = { x: 960, levels: 4 };
// Demolition counts when the Keep's top has fallen below this height.
export const KEEP_FLAT_Y = 540;

// Points for the scoreboard: finishing a challenge, and a bonus for thrift.
export const SCORE = {
  tower: 300,
  bridge: 300,
  basket: 300,
  demolition: 300,
  bullseye: 300,
  partBonus: 5,
};

export const PALETTE = {
  skyTop: '#1d2b4a',
  skyBottom: '#7fa8c9',
  ground: '#5d4a33',
  groundTop: '#7d9b57',
  wood: '#b07a3e',
  woodDark: '#7d5426',
  steel: '#9fb2c8',
  steelDark: '#5f7288',
  rope: '#d8c49a',
  wheel: '#3a3f4a',
  wheelHub: '#e8b64c',
  ball: '#e4572e',
  crate: '#c98f3d',
  crateDark: '#8a5f22',
  bomb: '#22242c',
  bombFuse: '#f2c14e',
  pin: '#e8e8e8',
  ghost: 'rgba(255, 255, 255, 0.55)',
  star: '#ffd94a',
  text: '#f4f1e6',
  textDim: '#b9c2cc',
  banner: '#ffd94a',
  danger: '#ff5340',
  targetRed: '#e4572e',
  targetWhite: '#f4f1e6',
  sun: '#ffd94a',
};

// The ten tools of the toolbar, in the order they appear on screen.
// `key` is the keyboard shortcut, `kind` is what a click-drag builds.
export const TOOLS = [
  { id: 'wood', key: '1', label: 'Wood', kind: 'beam', material: 'wood', hint: 'Drag to lay a wooden beam — hold Shift to snap 15°' },
  { id: 'steel', key: '2', label: 'Steel', kind: 'beam', material: 'steel', hint: 'Drag to lay a steel beam — hold Shift to snap 15°' },
  { id: 'rope', key: '3', label: 'Rope', kind: 'rope', material: 'rope', hint: 'Drag to hang a rope — hold Shift to snap 15°' },
  { id: 'wheel', key: '4', label: 'Wheel', kind: 'wheel', hint: 'Click to drop a wheel' },
  { id: 'ball', key: '5', label: 'Ball', kind: 'ball', hint: 'Click to drop a bouncy ball' },
  { id: 'crate', key: '6', label: 'Crate', kind: 'crate', hint: 'Click to drop a crate' },
  { id: 'bomb', key: '7', label: 'Bomb', kind: 'bomb', hint: 'Click to plant a bomb' },
  { id: 'pin', key: '8', label: 'Pin', kind: 'pin', hint: 'Click to pin an anchor to the sky' },
  { id: 'grab', key: '9', label: 'Grab', kind: 'grab', hint: 'Drag parts around while running' },
  { id: 'erase', key: '0', label: 'Erase', kind: 'erase', hint: 'Click a part to remove it' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}
