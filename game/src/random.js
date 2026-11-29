// Tumbleworks — a tiny seeded random generator (mulberry32) so the screenshot scenes
// and the demo builds play out the same way on every run for the same seed.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max). */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min));
}

/** Pick one element of a list. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
