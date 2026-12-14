// main.js — boots Stillwater, wires input to rules, runs the frame loop,
// and keeps the aria-live status line honest for screen readers.

import { newDay, BAITS, phaseLabel } from './world.js';
import {
  startCharge, releaseCast, pressAction, dismissCatch, buyGear,
  updateDay, say, rollWind, dayStars,
} from './rules.js';
import { seedFromQuery } from './random.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);

let state = newDay(seed);
rollWind(state);
if (params.get('shot')) stageShot(state, params.get('shot'));

let lastPhase = state.phase;
let lastScreen = state.screen;
let reelClickT = 0;

function announce() {
  statusEl.textContent = `${phaseLabel(state)}. ${state.message} `
    + `${state.catches} caught, ${state.coins} coins.`;
}

function sound(name, arg) {
  if (!state.muted) sfx[name](arg);
}

function startDay(keepGear) {
  const gear = keepGear ? state.gear : { rod: 0, line: 0, lure: 0, reel: 0 };
  const coins = keepGear ? state.coins : 0;
  state = newDay(seed + state.catches + Math.floor(state.t));
  state.gear = gear;
  state.coins = coins;
  state.screen = 'play';
  rollWind(state);
  say(state, 'Dawn. Hold SPACE to charge your first cast.');
  announce();
}

const actions = {
  press() {
    ensureAudio();
    if (state.screen === 'title') { startDay(false); return; }
    if (state.screen === 'dayend') { startDay(true); return; }
    if (state.shopOpen || state.paused) return;
    if (state.phase === 'caught') { dismissCatch(state); announce(); return; }
    if (state.phase === 'idle') { if (startCharge(state)) announce(); return; }
    if (state.phase === 'bite') { if (pressAction(state)) { sound('hook'); announce(); } return; }
    if (state.phase === 'waiting') { pressAction(state); sound('escape'); announce(); }
    // reeling: holding is read every frame from the input state
  },
  release() {
    if (state.screen !== 'play' || state.shopOpen) return;
    if (state.phase === 'charging') { releaseCast(state); sound('cast'); announce(); }
  },
  confirm() {
    ensureAudio();
    if (state.screen === 'title') startDay(false);
    else if (state.screen === 'dayend') startDay(true);
    else if (state.phase === 'caught') { dismissCatch(state); announce(); }
  },
  spot(id) {
    if (state.screen !== 'play' || state.phase !== 'idle' || state.shopOpen) return;
    state.spot = id;
    say(state, 'New water. Cast when ready.');
    announce();
  },
  cycleBait() {
    if (state.screen !== 'play' || state.phase !== 'idle' || state.shopOpen) return;
    const i = BAITS.findIndex((b) => b.id === state.bait);
    state.bait = BAITS[(i + 1) % BAITS.length].id;
    say(state, `Bait: ${BAITS[(i + 1) % BAITS.length].name}.`);
    announce();
  },
  toggleShop() {
    if (state.screen !== 'play') return;
    if (!state.shopOpen && state.phase !== 'idle' && state.phase !== 'caught') {
      say(state, 'Land this one first — the shop will wait.');
      return;
    }
    state.shopOpen = !state.shopOpen;
    announce();
  },
  closeShop() { state.shopOpen = false; },
  togglePause() { if (state.screen === 'play') state.paused = !state.paused; },
  toggleMute() { state.muted = !state.muted; },
  hit(area) {
    ensureAudio();
    if (area.id === 'spot') actions.spot(area.spot);
    else if (area.id === 'bait') actions.cycleBait();
    else if (area.id === 'shop') actions.toggleShop();
    else if (area.id === 'buy') {
      if (buyGear(state, area.track)) sound('buy');
      else sound('denied');
      announce();
    }
  },
};

const input = attachInput(canvas, actions);
canvas.focus();
announce();

// Debug/testing handle: the play-test drives real keys and reads this.
window.__stillwater = { get state() { return state; }, actions };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.t += dt;
  if (state.phase === 'reeling' && state.reel) {
    state.reel.holding = input.isHolding();
    if (state.reel.holding) {
      reelClickT -= dt;
      if (reelClickT <= 0) { sound('reelClick'); reelClickT = 0.09; }
    }
  }
  updateDay(state, dt);
  if (state.nibbled) { state.nibbled = false; sound('nibble'); }
  if (state.bit) { state.bit = false; sound('bite'); }
  if (state.phase !== lastPhase) {
    if (state.phase === 'waiting' && lastPhase === 'casting') sound('plop');
    if (state.phase === 'caught') sound('catchFanfare', state.lastCatch ? state.lastCatch.rarity : 1);
    if (state.phase === 'idle' && lastPhase === 'reeling') sound('snap');
    lastPhase = state.phase;
    announce();
  }
  if (state.screen !== lastScreen) {
    if (state.screen === 'dayend') sound('dayEnd', dayStars(state));
    lastScreen = state.screen;
    announce();
  }
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
