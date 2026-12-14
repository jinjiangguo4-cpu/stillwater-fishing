// shots.js — screenshot staging (?shot=cover|bite|shop|summary).
// Each frame is a real state reached through the game's own rules
// (landCatch writes the log, coins and collection), then frozen so the
// capture is stable. Nothing is composited; the renderer draws it all.

import { VIEW } from './world.js';
import { speciesById } from './species.js';
import { landCatch, splash, ripple, say } from './rules.js';

function addCatch(state, speciesId, kg, coins, dayT) {
  const species = speciesById(speciesId);
  state.dayT = dayT;
  state.fish = {
    species, kg, cm: Math.round(kg * species.lenPerKg), coins,
    trophy: kg > species.kg[1] * 0.85, x: 300, y: VIEW.surfaceY + 30, wobble: 1,
  };
  landCatch(state);
  state.phase = 'idle';
  state.fish = null;
  state.bobber = null;
}

function setClock(state, dayT) {
  state.dayT = dayT;
  state.dayLeft = (1 - dayT) * 300;
}

export function stageShot(state, name) {
  state.screen = 'play';
  state.frozen = true;
  if (name === 'cover') {
    state.spot = 'reeds';
    state.bait = 'spinner';
    state.gear = { rod: 1, line: 1, lure: 0, reel: 1 };
    addCatch(state, 'perch', 0.6, 20, 0.04);
    addCatch(state, 'bluegill', 0.4, 12, 0.09);
    addCatch(state, 'bass', 1.4, 63, 0.15);
    addCatch(state, 'perch', 0.7, 24, 0.2);
    addCatch(state, 'bass', 2.1, 96, 0.26);
    addCatch(state, 'trout', 1.3, 62, 0.31);
    state.coins -= 90; // the carbon rod, already bought
    setClock(state, 0.34);
    const pike = speciesById('pike');
    state.fish = { species: pike, kg: 3.8, cm: 104, coins: 198, trophy: false, x: 446, y: VIEW.surfaceY + 18, wobble: 2 };
    state.bobber = { x: 560, y: VIEW.surfaceY, landX: 560, zone: 1 };
    state.phase = 'reeling';
    state.reel = { distance: 24, tension: 71, mode: 'surge', modeT: 1, tired: 0.35, snapT: 0, holding: false };
    splash(state, 446, VIEW.surfaceY, 30, '#eaf7fb');
    ripple(state, 446, 4);
    say(state, 'SURGE! Ease off the reel — a big Reed Pike!');
  } else if (name === 'bite') {
    state.spot = 'lily';
    state.bait = 'glow';
    state.gear = { rod: 1, line: 0, lure: 1, reel: 0 };
    addCatch(state, 'bluegill', 0.5, 15, 0.05);
    addCatch(state, 'bass', 1.6, 74, 0.1);
    setClock(state, 0.16);
    const koi = speciesById('koi');
    state.bobber = { x: 648, y: VIEW.surfaceY, landX: 648, zone: 1 };
    state.fish = { species: koi, kg: 1.9, cm: 58, coins: 176, trophy: false, x: 648, y: VIEW.surfaceY + 34, wobble: 3 };
    state.phase = 'bite';
    state.wait = { window: 0.9, dip: 1 };
    splash(state, 648, VIEW.surfaceY, 22, '#eaf7fb');
    ripple(state, 648, 3.6);
    ripple(state, 648, 2.2);
    say(state, 'BITE! Press SPACE / click NOW!');
  } else if (name === 'shop') {
    state.spot = 'channel';
    state.bait = 'worm';
    state.gear = { rod: 1, line: 1, lure: 0, reel: 0 };
    addCatch(state, 'perch', 0.8, 27, 0.1);
    addCatch(state, 'trout', 1.5, 71, 0.22);
    addCatch(state, 'bass', 2.4, 108, 0.34);
    addCatch(state, 'catfish', 3.9, 182, 0.47);
    addCatch(state, 'pike', 2.8, 146, 0.55);
    state.coins -= 175; // rod + line already bought; the rest is spendable
    setClock(state, 0.58);
    state.phase = 'idle';
    state.shopOpen = true;
    say(state, 'The deep channel is waking up. Gear up before dusk.');
  } else if (name === 'summary') {
    state.spot = 'channel';
    state.bait = 'glow';
    state.gear = { rod: 2, line: 1, lure: 1, reel: 1 };
    addCatch(state, 'perch', 0.7, 24, 0.03);
    addCatch(state, 'bluegill', 0.4, 12, 0.08);
    addCatch(state, 'bass', 1.8, 81, 0.14);
    addCatch(state, 'trout', 1.4, 66, 0.22);
    addCatch(state, 'bass', 2.2, 99, 0.3);
    addCatch(state, 'bass', 2.6, 117, 0.38);
    addCatch(state, 'koi', 1.7, 158, 0.5);
    addCatch(state, 'pike', 4.1, 214, 0.62);
    addCatch(state, 'catfish', 5.2, 241, 0.86);
    state.coins -= 290;
    setClock(state, 0.995);
    state.screen = 'dayend';
    state.phase = 'idle';
    say(state, 'Dusk. The lake closes its book for today.');
  }
  // a few ambient shadows so the water is alive in every frame
  for (let i = 0; i < 6; i++) {
    state.ambientFish.push({
      x: 330 + i * 105, y: VIEW.surfaceY + 78 + (i % 3) * 52,
      dir: i % 2 ? -1 : 1, speed: 18, size: 26 + (i % 3) * 9, wobble: i * 1.3,
    });
  }
  return state;
}
