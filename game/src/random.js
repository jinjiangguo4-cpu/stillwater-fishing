// random.js — one seeded stream for the whole lake, so a seed is a day
// you can replay: same seed, same fish, same wind, same surges.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    // mulberry32: tiny, fast, good enough for fish.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

// Weighted pick over [value, weight] pairs; weights need not sum to 1.
export function weightedPick(rng, pairs) {
  let total = 0;
  for (const [, w] of pairs) total += Math.max(0, w);
  if (total <= 0) return pairs[0][0];
  let roll = rng.next() * total;
  for (const [value, w] of pairs) {
    roll -= Math.max(0, w);
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}

export function seedFromQuery(search) {
  const raw = new URLSearchParams(search || '').get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 20261214;
}
