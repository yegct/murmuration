// Seeded PRNG (mulberry32). All randomness in the demo goes through this, so
// the same seed and the same steps always give the same scene.

export function createRng(seed = 1) {
  let a = seed >>> 0;

  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    range(min, max) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(array) {
      return array[this.int(0, array.length - 1)];
    },
  };
}