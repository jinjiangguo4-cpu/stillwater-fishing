// rules.js — how a cast becomes a catch: charge, flight, nibbles, the
// bite window, and the tension game on the reel. No DOM, no drawing;
// every function takes the day state and moves it honestly.

import { VIEW, DAY_SECONDS, QUOTA_COINS, nextPrice, GEAR, clockLabel } from './world.js';
import { pickSpecies, rollFish } from './species.js';

export const ZONES = [
  { name: 'Shallows', from: 300, to: 505 },
  { name: 'Open Water', from: 505, to: 715 },
  { name: 'Deep Drop', from: 715, to: 905 },
];
export function zoneForX(x) {
  if (x < ZONES[1].from) return 0;
  if (x < ZONES[2].from) return 1;
  return 2;
}

export function say(state, text) {
  state.message = text;
  state.messageT = 0;
}

export function rollWind(state) {
  state.wind = state.rng.int(-2, 2);
}

// --- casting -------------------------------------------------------------
export function startCharge(state) {
  if (state.phase !== 'idle' || state.shopOpen) return false;
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
  say(state, 'Release to cast — farther water, bigger fish.');
  return true;
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return false;
  const rodReach = 1 + 0.09 * state.gear.rod;
  const landX = clamp(315 + (state.power / 100) * 545 * rodReach + state.wind * 17, 305, 898);
  state.bobber = { x: 258, y: 300, t: 0, fromX: 258, fromY: 300, landX, zone: zoneForX(landX) };
  state.phase = 'casting';
  say(state, `Cast to the ${ZONES[state.bobber.zone].name.toLowerCase()}…`);
  return true;
}

function landBobber(state) {
  const b = state.bobber;
  b.x = b.landX;
  b.y = VIEW.surfaceY;
  splash(state, b.x, VIEW.surfaceY, 10, '#cfeef5');
  ripple(state, b.x, 3);
  scheduleFish(state);
  state.phase = 'waiting';
  say(state, `${ZONES[b.zone].name}. Watch the bobber — nibbles are not bites.`);
}

// Whoever lives where the bobber landed starts circling it.
function scheduleFish(state) {
  const species = pickSpecies(state.rng, {
    spot: state.spot, zone: state.bobber.zone, bait: state.bait,
    dayT: state.dayT, lureTier: state.gear.lure,
  });
  const biteIn = state.rng.range(4.5, 10) * (1 - 0.14 * state.gear.lure)
    * (species.rarity >= 4 ? 1.35 : 1);
  state.fish = {
    ...rollFish(state.rng, species),
    x: state.bobber.x + state.rng.range(-190, 190),
    y: VIEW.surfaceY + state.rng.range(46, 150),
    dir: state.rng.chance(0.5) ? 1 : -1,
    wobble: state.rng.range(0, 6.28),
  };
  state.wait = { biteIn, nibblesLeft: state.rng.int(1, 3), nibbleIn: biteIn * state.rng.range(0.3, 0.55), dip: 0 };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function splash(state, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-70, 70), vy: state.rng.range(-190, -40),
      life: state.rng.range(0.35, 0.8), maxLife: 0.8, color, size: state.rng.range(1.6, 3.6),
    });
  }
}

export function ripple(state, x, strength = 1) {
  state.ripples.push({ x, r: 4, strength, life: 1 });
}

// --- waiting, nibbles, the bite ------------------------------------------
export function pressAction(state) {
  // One button does the moment's job: hook on the bite, flinch on a nibble.
  if (state.phase === 'bite') return hookFish(state);
  if (state.phase === 'waiting') {
    say(state, 'Too soon! That was only a nibble — the fish bolted.');
    splash(state, state.bobber.x, VIEW.surfaceY, 8, '#cfeef5');
    return loseFish(state, 'scared');
  }
  return false;
}

function hookFish(state) {
  const f = state.fish;
  state.phase = 'reeling';
  state.reel = {
    distance: 34 + (state.bobber.x - 305) / 12,   // farther cast, longer fight
    tension: 34,
    mode: 'calm',                                  // calm | telegraph | surge
    modeT: state.rng.range(1.4, 2.6),
    tired: 0,                                      // 0 fresh .. 1 spent
    snapT: 0,
    holding: false,
  };
  f.x = state.bobber.x;
  f.y = VIEW.surfaceY + 26;
  splash(state, f.x, VIEW.surfaceY, 26, '#eaf7fb');
  ripple(state, f.x, 4);
  state.shake = Math.max(state.shake, 0.25);
  say(state, f.species.id === 'boot'
    ? 'Something heavy and… rectangular?'
    : 'Hooked! Hold to reel — ease off when it surges.');
  return true;
}

export function loseFish(state, why) {
  state.fish = null;
  state.wait = null;
  state.reel = null;
  if (why === 'missed') {
    // The bobber stays out; another fish will find it.
    scheduleFish(state);
    state.phase = 'waiting';
  } else {
    state.phase = 'idle';
    state.bobber = null;
    rollWind(state);
  }
  return true;
}

// --- the reel: tension is the whole game ---------------------------------
export function updateReel(state, dt) {
  const r = state.reel;
  const f = state.fish;
  if (!r || !f) return;
  const strength = f.species.strength * (0.75 + Math.min(1, f.kg / 5) * 0.55) * (1 - 0.45 * r.tired);
  r.modeT -= dt;
  if (r.modeT <= 0) {
    if (r.mode === 'calm') { r.mode = 'telegraph'; r.modeT = 0.45; say(state, 'It is gathering itself…'); }
    else if (r.mode === 'telegraph') {
      r.mode = 'surge'; r.modeT = state.rng.range(0.8, 1.5);
      say(state, 'SURGE! Ease off the reel!');
      splash(state, f.x, VIEW.surfaceY, 14, '#eaf7fb');
    } else { r.mode = 'calm'; r.modeT = state.rng.range(1.5, 3) * (1 + r.tired); }
  }
  const lineFactor = 1 + 0.35 * state.gear.line;
  if (r.holding) {
    const gain = (r.mode === 'surge' ? 64 : 24) * strength / lineFactor;
    r.tension += gain * dt;
    const windIn = (13 + 3.5 * state.gear.reel) * (r.mode === 'surge' ? 0.25 : 1) / (0.6 + strength);
    r.distance -= windIn * dt;
    if (r.tension > 42 && r.tension < 88) r.tired = clamp(r.tired + dt * 0.05, 0, 1);
  } else {
    r.tension -= 46 * dt;
    r.distance += (r.mode === 'surge' ? 7.5 * strength : 1.1) * dt;
  }
  r.tension = clamp(r.tension, 0, 118);
  f.x = 292 + r.distance * 6.4;
  f.y = VIEW.surfaceY + 30 + Math.sin(state.t * 3.1) * 12 - (r.distance < 30 ? 16 : 0);
  if (r.tension >= 100) {
    r.snapT += dt;
    if (r.snapT > 0.4) {
      say(state, 'The line snapped! A stronger line would have held.');
      state.shake = 0.5;
      return loseFish(state, 'snapped');
    }
  } else r.snapT = Math.max(0, r.snapT - dt * 2);
  if (r.distance >= 112) {
    say(state, 'It ran the spool empty and was gone.');
    return loseFish(state, 'ran');
  }
  if (r.distance <= 3.5) landCatch(state);
}

// --- landing, the log, the shop ------------------------------------------
export function landCatch(state) {
  const f = state.fish;
  const isNew = !state.collection[f.species.id] && f.species.id !== 'boot';
  const record = {
    speciesId: f.species.id, name: f.species.name, rarity: f.species.rarity,
    kg: f.kg, cm: f.cm, coins: f.coins, trophy: f.trophy, isNew,
    clock: clockLabel(state.dayT),
  };
  state.coins += f.coins;
  state.earned += f.coins;
  state.catches += 1;
  state.totalKg = Math.round((state.totalKg + f.kg) * 10) / 10;
  if (f.species.id !== 'boot') {
    state.collection[f.species.id] = (state.collection[f.species.id] || 0) + 1;
    if (!state.best || f.kg > state.best.kg) state.best = record;
  }
  state.log.unshift(record);
  state.lastCatch = record;
  state.phase = 'caught';
  state.reel = null;
  splash(state, 300, VIEW.surfaceY, 34, '#eaf7fb');
  ripple(state, 300, 5);
  say(state, isNew ? `New species for the log: ${f.species.name}!`
    : `${f.species.name}, ${f.kg} kg — ${f.coins} coins.`);
  return record;
}

export function dismissCatch(state) {
  if (state.phase !== 'caught') return false;
  state.fish = null;
  state.bobber = null;
  state.phase = 'idle';
  rollWind(state);
  say(state, state.earned >= QUOTA_COINS
    ? 'Quota met — everything now is gravy. Cast again!'
    : 'Cast again. The light is changing…');
  return true;
}

export function buyGear(state, trackId) {
  const track = GEAR.find((g) => g.id === trackId);
  if (!track) return false;
  const price = nextPrice(state, track);
  if (price === null || state.coins < price) return false;
  state.coins -= price;
  state.gear[trackId] += 1;
  say(state, `${track.tiers[state.gear[trackId]]} — ${track.blurb}.`);
  return true;
}

// --- one tick of the whole day --------------------------------------------
export function updateDay(state, dt) {
  state.messageT += dt;
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < VIEW.surfaceY + 26);
  for (const r of state.ripples) { r.r += 30 * dt * r.strength; r.life -= dt * 0.85; }
  state.ripples = state.ripples.filter((r) => r.life > 0);
  state.shake = Math.max(0, state.shake - dt * 1.6);
  updateAmbient(state, dt);
  if (state.frozen || state.paused || state.screen !== 'play' || state.shopOpen) return;

  state.dayLeft -= dt;
  state.dayT = clamp(1 - state.dayLeft / DAY_SECONDS, 0, 1);
  if (state.dayLeft <= 0) {
    state.screen = 'dayend';
    state.phase = 'idle';
    say(state, 'Dusk. The lake closes its book for today.');
    return;
  }

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 118;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    const b = state.bobber;
    b.t += dt / 0.85;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.landX - b.fromX) * t;
    b.y = b.fromY + (VIEW.surfaceY - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) landBobber(state);
  } else if (state.phase === 'waiting' && state.wait) {
    const w = state.wait;
    const f = state.fish;
    // The shadow circles in toward the bobber as the bite nears.
    const pull = clamp(1 - w.biteIn / 6.5, 0, 1);
    f.x += (state.bobber.x - f.x) * dt * (0.25 + pull * 0.9);
    f.y += (VIEW.surfaceY + 52 - f.y) * dt * 0.5;
    f.wobble += dt * 6;
    w.dip = Math.max(0, w.dip - dt * 2.4);
    w.biteIn -= dt;
    w.nibbleIn -= dt;
    if (w.nibblesLeft > 0 && w.nibbleIn <= 0 && w.biteIn > 0.55) {
      w.nibblesLeft -= 1;
      w.nibbleIn = state.rng.range(0.7, 1.5);
      w.dip = 1;
      ripple(state, state.bobber.x, 1.4);
      say(state, '…a nibble. Not yet.');
      state.nibbled = true;
    }
    if (w.biteIn <= 0) {
      state.phase = 'bite';
      state.wait = { window: 0.85 + 0.16 * state.gear.rod, dip: 1 };
      f.x = state.bobber.x;
      f.y = VIEW.surfaceY + 30;
      splash(state, state.bobber.x, VIEW.surfaceY, 18, '#eaf7fb');
      ripple(state, state.bobber.x, 3.4);
      say(state, 'BITE! Press SPACE / click NOW!');
      state.bit = true;
    }
  } else if (state.phase === 'bite' && state.wait) {
    state.wait.window -= dt;
    if (state.wait.window <= 0) {
      say(state, 'It spat the hook and melted away. Wait for the next.');
      loseFish(state, 'missed');
    }
  } else if (state.phase === 'reeling') {
    updateReel(state, dt);
  }
}

function updateAmbient(state, dt) {
  if (state.ambientFish.length < 7 && state.rng.chance(dt * 0.7)) {
    const dir = state.rng.chance(0.5) ? 1 : -1;
    state.ambientFish.push({
      x: dir > 0 ? 240 : 920, y: VIEW.surfaceY + state.rng.range(50, 210),
      dir, speed: state.rng.range(14, 34), size: state.rng.range(16, 42),
      wobble: state.rng.range(0, 6.28),
    });
  }
  for (const a of state.ambientFish) {
    a.x += a.dir * a.speed * dt;
    a.wobble += dt * 5;
  }
  state.ambientFish = state.ambientFish.filter((a) => a.x > 210 && a.x < 950);
}

export function dayStars(state) {
  const species = Object.keys(state.collection).length;
  let stars = 0;
  if (state.earned >= QUOTA_COINS * 0.45) stars += 1;
  if (state.earned >= QUOTA_COINS) stars += 1;
  if (state.earned >= QUOTA_COINS * 1.7 || species >= 7) stars += 1;
  return stars;
}


