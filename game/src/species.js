// species.js — the lake's eight fish: where they live, what they take,
// how hard they fight, and what the market pays. Art colours live here too,
// so a fish looks like itself in the water, on the line and in the log.

import { weightedPick } from './random.js';

// zones: 0 shallows, 1 open water, 2 the deep drop (by cast distance)
// spots: reeds / lily / channel multipliers; baits: worm / spinner / glow
export const SPECIES = [
  { id: 'bluegill', name: 'Sun Bluegill', rarity: 1, kg: [0.1, 0.6], lenPerKg: 34,
    coinsPerKg: 26, strength: 0.25, zones: [3, 1, 0.2], spots: { reeds: 3, lily: 2, channel: 0.6 },
    baits: { worm: 2, spinner: 0.6, glow: 0.8 }, pattern: 'bands',
    colors: { body: '#4d8fb8', belly: '#f2c14e', fin: '#2e5f7d', mark: '#274b63' },
    blurb: 'A pocket of sunrise that bites first and asks later.' },
  { id: 'perch', name: 'Amber Perch', rarity: 1, kg: [0.2, 0.9], lenPerKg: 30,
    coinsPerKg: 30, strength: 0.35, zones: [2, 2, 0.6], spots: { reeds: 2, lily: 1, channel: 1.4 },
    baits: { worm: 1.8, spinner: 1.4, glow: 0.7 }, pattern: 'bands',
    colors: { body: '#d99a3d', belly: '#f7e3b0', fin: '#b85c2e', mark: '#6e4420' },
    blurb: 'Striped, spiny and always in a hurry.' },
  { id: 'trout', name: 'Brook Trout', rarity: 2, kg: [0.4, 1.8], lenPerKg: 36,
    coinsPerKg: 44, strength: 0.55, zones: [0.8, 2.4, 1.6], spots: { reeds: 0.7, lily: 0.8, channel: 2.2 },
    baits: { worm: 1, spinner: 2, glow: 0.9 }, pattern: 'spots',
    colors: { body: '#5d7d5a', belly: '#e8b48a', fin: '#c96f4a', mark: '#f4d35e' },
    blurb: 'Cold-water jewel; it jumps twice before it believes you.' },
  { id: 'bass', name: 'Largemouth Bass', rarity: 2, kg: [0.8, 3.2], lenPerKg: 27,
    coinsPerKg: 42, strength: 0.7, zones: [1.6, 2.2, 1], spots: { reeds: 1.6, lily: 2.2, channel: 1 },
    baits: { worm: 1.2, spinner: 2, glow: 0.8 }, pattern: 'stripe',
    colors: { body: '#6d8f4e', belly: '#eef0d0', fin: '#4c6b34', mark: '#33482a' },
    blurb: 'All mouth and opinion. Hits like a dropped bucket.' },
  { id: 'pike', name: 'Reed Pike', rarity: 3, kg: [1.5, 5.5], lenPerKg: 30,
    coinsPerKg: 52, strength: 0.95, zones: [1, 2, 2], spots: { reeds: 2.6, lily: 1.2, channel: 1.2 },
    baits: { worm: 0.6, spinner: 2.4, glow: 0.7 }, pattern: 'spots',
    colors: { body: '#7a9a52', belly: '#e6e8c8', fin: '#8a5a33', mark: '#eef3d8' },
    blurb: 'A green torpedo with a grudge against spinners.' },
  { id: 'catfish', name: 'Dusk Catfish', rarity: 3, kg: [2, 7], lenPerKg: 24,
    coinsPerKg: 46, strength: 1.05, zones: [0.4, 1.4, 2.6], spots: { reeds: 0.8, lily: 1, channel: 2.4 },
    baits: { worm: 2, spinner: 0.5, glow: 1.6 }, pattern: 'plain',
    colors: { body: '#5b6472', belly: '#c9ccd4', fin: '#454d59', mark: '#39414c' },
    blurb: 'Whiskers first. Wakes up as the light goes down.' },
  { id: 'koi', name: 'Moon Koi', rarity: 4, kg: [1, 3], lenPerKg: 30,
    coinsPerKg: 95, strength: 0.8, zones: [1.4, 1.6, 0.5], spots: { reeds: 0.5, lily: 3, channel: 0.5 },
    baits: { worm: 0.7, spinner: 0.5, glow: 2.6 }, pattern: 'patches',
    colors: { body: '#f2ede2', belly: '#ffffff', fin: '#e8b4b8', mark: '#d64541' },
    blurb: 'Nobody stocked it. Nobody admits to feeding it either.' },
  { id: 'lantern', name: 'Old Lanternfish', rarity: 5, kg: [4, 9], lenPerKg: 22,
    coinsPerKg: 130, strength: 1.35, zones: [0, 0.4, 3], spots: { reeds: 0.2, lily: 0.4, channel: 3 },
    baits: { worm: 0.4, spinner: 0.6, glow: 3 }, pattern: 'glow',
    colors: { body: '#2c4a63', belly: '#7fb3c8', fin: '#1e3547', mark: '#ffd97a' },
    blurb: 'It carries its own light into the deep. So should you.' },
];

export const BOOT = { id: 'boot', name: 'Old Boot', rarity: 1, kg: [0.8, 0.8], lenPerKg: 38,
  coinsPerKg: 2, strength: 0.1, pattern: 'plain',
  colors: { body: '#6b4a2f', belly: '#54381f', fin: '#3f2a16', mark: '#2e1f10' },
  blurb: 'Left foot. The lake keeps the other one.' };

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || BOOT;
}

// How much the hour favours a species: catfish and the lanternfish wake at
// dusk, trout like the cool morning, koi show at both ends of the day.
export function hourWeight(species, dayT) {
  const dusk = Math.max(0, (dayT - 0.68) / 0.32);
  const dawn = Math.max(0, 1 - dayT / 0.3);
  switch (species.id) {
    case 'catfish': return 0.35 + 2.2 * dusk;
    case 'lantern': return 0.1 + 2.1 * dusk;
    case 'koi': return 0.5 + 1.1 * Math.max(dawn, dusk);
    case 'trout': return 0.6 + 1.2 * dawn;
    case 'bluegill': return 1.2 - 0.5 * dusk;
    default: return 1;
  }
}

// Pick who is down there, given where and how you cast. lureTier lifts the
// rare end of the table; a boot is always possible and never welcome.
export function pickSpecies(rng, { spot, zone, bait, dayT, lureTier }) {
  if (rng.chance(0.035)) return BOOT;
  const pairs = SPECIES.map((s) => {
    let w = s.zones[zone] * (s.spots[spot] ?? 1) * (s.baits[bait] ?? 1) * hourWeight(s, dayT);
    if (s.rarity >= 3) w *= 1 + 0.45 * lureTier;
    if (s.rarity === 5) w *= 0.2; // the old one stays old and rare
    return [s, w];
  });
  return weightedPick(rng, pairs);
}

// Roll an individual: weight skews small, length follows, coins follow both.
export function rollFish(rng, species) {
  const skew = Math.pow(rng.next(), 1.35);
  const kg = species.kg[0] + skew * (species.kg[1] - species.kg[0]);
  const cm = Math.round(kg * species.lenPerKg * rng.range(0.94, 1.06));
  const coins = Math.max(1, Math.round(kg * species.coinsPerKg * (0.9 + 0.2 * skew)));
  return { species, kg: Math.round(kg * 10) / 10, cm, coins, trophy: skew > 0.88 };
}
