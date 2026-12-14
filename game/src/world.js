// world.js — the day itself: spots, baits, gear, the clock, the log.
// Pure state and constants; rules.js moves it, render.js draws it.

import { makeRng } from './random.js';

export const VIEW = { w: 1280, h: 720, sceneW: 928, surfaceY: 452, dockX: 212 };
export const DAY_SECONDS = 300;          // five real minutes, dawn to dusk
export const QUOTA_COINS = 1000;         // what the market stall asked for

export const SPOTS = [
  { id: 'reeds', name: 'Reed Beds', key: '1', note: 'pike & bluegill in the stems' },
  { id: 'lily', name: 'Lily Cove', key: '2', note: 'bass shade, koi at first light' },
  { id: 'channel', name: 'Deep Channel', key: '3', note: 'trout, catfish, the old one' },
];

export const BAITS = [
  { id: 'worm', name: 'Earthworm', note: 'honest all-rounder' },
  { id: 'spinner', name: 'Copper Spinner', note: 'predators cannot resist' },
  { id: 'glow', name: 'Glow Grub', note: 'for dusk and deep water' },
];

// Four tackle tracks, three tiers each. Tier 0 is what you start with.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod', tiers: ['Willow Rod', 'Carbon Rod', 'Master Rod'],
    prices: [0, 90, 230], blurb: 'farther casts, wider hook window' },
  { id: 'line', name: 'Line', icon: 'line', tiers: ['Cotton Line', 'Braided Line', 'Silksteel Line'],
    prices: [0, 85, 210], blurb: 'tension climbs slower, snaps later' },
  { id: 'lure', name: 'Lure Box', icon: 'lure', tiers: ['Tin Lures', 'Painted Lures', 'Jeweller Lures'],
    prices: [0, 80, 200], blurb: 'quicker bites, rarer fish' },
  { id: 'reel', name: 'Reel', icon: 'reel', tiers: ['Wooden Reel', 'Brass Reel', 'Tournament Reel'],
    prices: [0, 85, 220], blurb: 'winds fish in faster' },
];

export function gearTier(state, id) { return state.gear[id]; }
export function nextPrice(state, track) {
  const tier = state.gear[track.id];
  return tier >= 2 ? null : track.prices[tier + 1];
}

export function newDay(seed) {
  return {
    seed,
    rng: makeRng(seed),
    screen: 'title',           // title | play | dayend
    phase: 'idle',             // idle|charging|casting|waiting|bite|reeling|caught
    shopOpen: false,
    paused: false,
    muted: false,
    frozen: false,             // screenshot staging holds the rules still
    t: 0,                      // visual clock, always runs
    dayT: 0,                   // 0 dawn .. 1 dusk
    dayLeft: DAY_SECONDS,
    spot: 'reeds',
    bait: 'worm',
    wind: 0,                   // -2..2, drifts the cast
    coins: 0,
    earned: 0,
    catches: 0,
    totalKg: 0,
    best: null,                // biggest catch record
    log: [],                   // newest first: {speciesId,name,kg,cm,coins,clock}
    collection: {},            // speciesId -> count
    gear: { rod: 0, line: 0, lure: 0, reel: 0 },
    power: 0,
    powerDir: 1,
    bobber: null,              // {x,y,vx,vy,landX,zone}
    fish: null,                // the one down there / on the line
    wait: null,                // bite scheduling
    reel: null,                // tension mini-game state
    lastCatch: null,
    message: 'Hold SPACE to charge your cast.',
    messageT: 0,
    particles: [],
    ripples: [],
    ambientFish: [],           // decorative shadows under the surface
    shake: 0,
  };
}

export function clockLabel(dayT) {
  const minutes = 6 * 60 + dayT * 14 * 60; // 06:00 .. 20:00
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phaseLabel(state) {
  if (state.shopOpen) return 'Tackle shop';
  switch (state.phase) {
    case 'idle': return 'Choose a spot, then cast';
    case 'charging': return 'Release to cast!';
    case 'casting': return 'Cast away…';
    case 'waiting': return 'Watch the bobber…';
    case 'bite': return 'NOW! Hook it!';
    case 'reeling': return 'Play the tension!';
    case 'caught': return 'Landed!';
    default: return '';
  }
}
