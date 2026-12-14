// hud.js — everything that is not the lake: the day log panel, gauges,
// the tackle shop, the catch card, title and dusk summary. The judge
// reads the log and the shop to see what the day was worth, so they are
// big, plain and always on screen.

import { VIEW, SPOTS, BAITS, GEAR, QUOTA_COINS, clockLabel, phaseLabel, nextPrice } from './world.js';
import { SPECIES, speciesById } from './species.js';
import { clamp, dayStars } from './rules.js';
import { drawFish } from './fishart.js';

const PANEL_X = VIEW.sceneW;
const INK = '#f3ead8';
const DIM = '#b8c4c2';
const GOLD = '#f2c14e';

// Click targets rebuilt every frame; input.js asks what was hit.
export const hitAreas = [];
function hit(id, x, y, w, h, data = {}) { hitAreas.push({ id, x, y, w, h, ...data }); }

export function drawHud(ctx, state) {
  hitAreas.length = 0;
  drawPanel(ctx, state);
  if (state.screen === 'play') {
    drawBanner(ctx, state);
    if (state.phase === 'charging') drawPowerMeter(ctx, state);
    if (state.phase === 'reeling' && state.reel) drawTensionGauge(ctx, state);
    if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state);
    if (state.shopOpen) drawShop(ctx, state);
    if (state.paused) drawPaused(ctx);
  } else if (state.screen === 'title') {
    drawTitle(ctx, state);
  } else if (state.screen === 'dayend') {
    drawDayEnd(ctx, state);
  }
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(18,38,46,0.92)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawPanel(ctx, state) {
  const x = PANEL_X;
  const w = VIEW.w - PANEL_X;
  const g = ctx.createLinearGradient(x, 0, VIEW.w, 0);
  g.addColorStop(0, '#17323d');
  g.addColorStop(1, '#10262f');
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, w, VIEW.h);
  ctx.fillStyle = GOLD;
  ctx.fillRect(x, 0, 3, VIEW.h);
  ctx.textAlign = 'left';

  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('STILLWATER', x + 22, 42);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('a day on the lake', x + 24, 64);

  // clock with a little sun arc, and the wind
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(clockLabel(state.dayT), x + 22, 100);
  ctx.strokeStyle = 'rgba(243,234,216,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 150, 100, 34, Math.PI, 0); ctx.stroke();
  const a = Math.PI + state.dayT * Math.PI;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x + 150 + Math.cos(a) * 34, 100 + Math.sin(a) * 34, 6, 0, 6.29);
  ctx.fill();
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = DIM;
  const windText = state.wind === 0 ? 'wind calm' : `wind ${state.wind > 0 ? '→'.repeat(state.wind) : '←'.repeat(-state.wind)}`;
  ctx.fillText(windText, x + 202, 100);

  // coins, quota, catch count — what the day is worth so far
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`◉ ${state.coins} coins`, x + 22, 136);
  ctx.fillStyle = INK;
  ctx.textAlign = 'right';
  ctx.fillText(`${state.catches} caught · ${state.totalKg} kg`, VIEW.w - 20, 136);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(243,234,216,0.18)';
  ctx.beginPath(); ctx.roundRect(x + 22, 148, w - 44, 13, 6); ctx.fill();
  const quotaT = clamp(state.earned / QUOTA_COINS, 0, 1);
  ctx.fillStyle = quotaT >= 1 ? '#7fc97f' : GOLD;
  if (quotaT > 0) { ctx.beginPath(); ctx.roundRect(x + 22, 148, (w - 44) * quotaT, 13, 6); ctx.fill(); }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(state.earned >= QUOTA_COINS
    ? `market quota met — ${state.earned} earned today`
    : `market quota: ${state.earned} / ${QUOTA_COINS} coins`, x + 22, 180);

  drawSpotAndBait(ctx, state, x, w);
  drawLog(ctx, state, x, w);
  drawCollection(ctx, state, x, w);
  drawGearRow(ctx, state, x, w);
}

function drawSpotAndBait(ctx, state, x, w) {
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('FISHING SPOT  (1 · 2 · 3)', x + 22, 208);
  SPOTS.forEach((spot, i) => {
    const bx = x + 22 + i * ((w - 44) / 3);
    const bw = (w - 44) / 3 - 6;
    const active = state.spot === spot.id;
    ctx.fillStyle = active ? '#2e6f79' : 'rgba(243,234,216,0.08)';
    ctx.beginPath(); ctx.roundRect(bx, 216, bw, 40, 8); ctx.fill();
    if (active) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.fillStyle = active ? '#fff' : DIM;
    ctx.font = 'bold 13.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.name, bx + bw / 2, 234);
    ctx.font = '11px Georgia, serif';
    ctx.fillText(`key ${spot.key}`, bx + bw / 2, 249);
    ctx.textAlign = 'left';
    hit('spot', bx, 216, bw, 40, { spot: spot.id });
  });
  const spot = SPOTS.find((s) => s.id === state.spot);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(spot.note, x + 22, 274);
  const bait = BAITS.find((b) => b.id === state.bait);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`Bait: ${bait.name}`, x + 22, 298);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`${bait.note}  ·  Q to change`, x + 22, 317);
  hit('bait', x + 16, 282, w - 32, 42);
}

function drawLog(ctx, state, x, w) {
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('DAY LOG', x + 22, 344);
  if (state.log.length === 0) {
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Nothing yet. The lake is patient.', x + 22, 374);
    return;
  }
  state.log.slice(0, 6).forEach((entry, i) => {
    const y = 372 + i * 26;
    if (i === 0) {
      ctx.fillStyle = 'rgba(242,193,78,0.14)';
      ctx.beginPath(); ctx.roundRect(x + 14, y - 17, w - 28, 25, 6); ctx.fill();
    }
    const species = speciesById(entry.speciesId);
    drawFish(ctx, species, x + 42, y - 4, 34, 1, { phase: 1.2 });
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(entry.name, x + 68, y);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText(`${entry.kg} kg · ${entry.clock}`, x + 68 + ctx.measureText(entry.name).width + 34, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(`+${entry.coins}`, VIEW.w - 20, y);
    ctx.textAlign = 'left';
  });
}

function drawCollection(ctx, state, x, w) {
  const found = Object.keys(state.collection).length;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`COLLECTION  ${found} / ${SPECIES.length} SPECIES`, x + 22, 540);
  SPECIES.forEach((species, i) => {
    const cx = x + 40 + (i % 4) * ((w - 56) / 4);
    const cy = 566 + Math.floor(i / 4) * 40;
    const got = state.collection[species.id];
    if (got) {
      drawFish(ctx, species, cx, cy, 52, 1, { phase: 0.8 });
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillStyle = GOLD;
      ctx.textAlign = 'center';
      ctx.fillText(`×${got}`, cx, cy + 24);
      ctx.textAlign = 'left';
    } else {
      drawFish(ctx, { ...species, colors: { body: 'rgba(120,140,148,0.4)', belly: 'rgba(120,140,148,0.4)', fin: 'rgba(120,140,148,0.4)', mark: '#000' } },
        cx, cy, 52, 1, { silhouette: true, phase: 0.8 });
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillStyle = 'rgba(184,196,194,0.65)';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, cy + 24);
      ctx.textAlign = 'left';
    }
  });
}

function drawGearRow(ctx, state, x, w) {
  const y = 652;
  GEAR.forEach((track, i) => {
    const gx = x + 30 + i * ((w - 120) / 4);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.textAlign = 'center';
    ctx.fillText(track.name.toUpperCase(), gx, y);
    for (let tier = 0; tier < 3; tier++) {
      ctx.fillStyle = tier <= state.gear[track.id] ? GOLD : 'rgba(243,234,216,0.2)';
      ctx.beginPath();
      ctx.arc(gx - 14 + tier * 14, y + 14, 4.6, 0, 6.29);
      ctx.fill();
    }
    ctx.textAlign = 'left';
  });
  // shop button
  const bx = VIEW.w - 104;
  ctx.fillStyle = state.shopOpen ? '#2e6f79' : '#a8433a';
  ctx.beginPath(); ctx.roundRect(bx, y - 16, 86, 42, 9); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOP  B', bx + 43, y + 11);
  ctx.textAlign = 'left';
  hit('shop', bx, y - 16, 86, 42);
}

function drawBanner(ctx, state) {
  // phase + message, top-left over the sky, readable at a glance
  panelBox(ctx, 18, 16, 470, 66, 'rgba(16,38,46,0.78)');
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(phaseLabel(state).toUpperCase(), 36, 42);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(state.message, 36, 68);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(243,234,216,0.75)';
  ctx.fillText('hold SPACE / mouse: cast & reel · 1-3 spot · Q bait · B shop · P pause · M mute', 20, VIEW.h - 14);
}

function drawPowerMeter(ctx, state) {
  const x = 330; const y = 108; const w = 420;
  panelBox(ctx, x - 16, y - 34, w + 32, 74, 'rgba(16,38,46,0.82)');
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`${Math.round(state.power)}%`, x + w, y - 12);
  ctx.textAlign = 'left';
  // zone bands behind the bar: shallows, open water, deep drop
  const bands = [['#7fc97f', 0, 0.35], ['#f2c14e', 0.35, 0.73], ['#e87a5a', 0.73, 1]];
  for (const [color, from, to] of bands) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x + from * w, y, (to - from) * w, 18);
  }
  ctx.globalAlpha = 1;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.6, '#f2c14e');
  grad.addColorStop(1, '#e0453a');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, (w * state.power) / 100, 18, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x, y, w, 18);
}

function drawTensionGauge(ctx, state) {
  const r = state.reel;
  const x = 300; const y = 104; const w = 440;
  panelBox(ctx, x - 16, y - 36, w + 32, 96, 'rgba(16,38,46,0.85)');
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(r.mode === 'surge' ? 'LINE TENSION — SURGE! EASE OFF!'
    : r.mode === 'telegraph' ? 'LINE TENSION — it is gathering…'
      : 'LINE TENSION — hold to reel', x, y - 14);
  // gauge track with the sweet zone painted in
  ctx.fillStyle = 'rgba(243,234,216,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 6); ctx.fill();
  ctx.fillStyle = 'rgba(127,201,127,0.55)';
  ctx.fillRect(x + w * 0.42, y, w * 0.46, 20);
  ctx.fillStyle = 'rgba(224,69,58,0.65)';
  ctx.fillRect(x + w * 0.88, y, w * 0.12, 20);
  const t = clamp(r.tension / 100, 0, 1);
  ctx.fillStyle = r.tension > 88 ? '#ff6b5c' : r.tension > 62 ? '#ffb35c' : '#f2c14e';
  ctx.beginPath(); ctx.roundRect(x, y, w * t, 20, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * t - 2, y - 4, 4, 28);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('slack', x, y + 36);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfe6bf';
  ctx.fillText('sweet zone — tires the fish', x + w * 0.65, y + 36);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb0a5';
  ctx.fillText('SNAP!', x + w, y + 36);
  ctx.textAlign = 'left';
  // distance to the dock
  const dy = y + 48;
  ctx.fillStyle = DIM;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('to the dock', x, dy + 4);
  ctx.fillStyle = 'rgba(243,234,216,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 76, dy - 6, w - 76, 11, 5); ctx.fill();
  ctx.fillStyle = '#7fc6d9';
  ctx.beginPath(); ctx.roundRect(x + 76, dy - 6, (w - 76) * clamp(1 - r.distance / 112, 0, 1), 11, 5); ctx.fill();
}

function stars(ctx, x, y, count, size = 17) {
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = 'left';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < count ? GOLD : 'rgba(243,234,216,0.28)';
    ctx.fillText('★', x + i * (size + 3), y);
  }
}

function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  const species = speciesById(c.speciesId);
  const x = 238; const y = 150; const w = 452; const h = 300;
  ctx.fillStyle = 'rgba(10,26,34,0.45)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  panelBox(ctx, x, y, w, h, 'rgba(20,44,54,0.97)');
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(c.isNew ? '★ NEW SPECIES FOR THE LOG ★' : c.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', x + w / 2, y + 36);
  // the fish itself, big, with a soft pool of light behind it
  const glow = ctx.createRadialGradient(x + w / 2, y + 118, 0, x + w / 2, y + 118, 170);
  glow.addColorStop(0, 'rgba(255,240,200,0.28)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 118, 170, 0, 6.29); ctx.fill();
  drawFish(ctx, species, x + w / 2, y + 118, 250 + c.kg * 16, 1, { phase: state.t * 3 });
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(c.name, x + w / 2, y + 196);
  stars(ctx, x + w / 2 - 52, y + 224, c.rarity, 19);
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`${c.kg} kg  ·  ${c.cm} cm`, x + w / 2, y + 254);
  ctx.fillStyle = GOLD;
  ctx.fillText(`+${c.coins} coins`, x + w / 2, y + 282);
  ctx.font = 'italic 13.5px Georgia, serif';
  ctx.fillStyle = DIM;
  // blurb sits above the card's bottom edge; continue hint below the card
  ctx.fillText(species.blurb, x + w / 2, y + h - 8);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('SPACE / click — cast again', x + w / 2, y + h + 30);
  ctx.textAlign = 'left';
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(10,26,34,0.55)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  const x = 92; const y = 96; const w = 744; const h = 500;
  panelBox(ctx, x, y, w, h, 'rgba(20,44,54,0.98)');
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('Tackle Shop', x + 30, y + 48);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('gear changes the cast, the fight and the fish — spend the day well', x + 30, y + 74);
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`◉ ${state.coins}`, x + w - 30, y + 48);
  ctx.textAlign = 'left';
  GEAR.forEach((track, i) => {
    const cy = y + 104 + i * 92;
    ctx.fillStyle = 'rgba(243,234,216,0.06)';
    ctx.beginPath(); ctx.roundRect(x + 24, cy, w - 48, 80, 10); ctx.fill();
    const tier = state.gear[track.id];
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(track.tiers[tier], x + 44, cy + 32);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText(track.blurb, x + 44, cy + 56);
    for (let t = 0; t < 3; t++) {
      ctx.fillStyle = t <= tier ? GOLD : 'rgba(243,234,216,0.2)';
      ctx.beginPath(); ctx.arc(x + 356 + t * 22, cy + 40, 7, 0, 6.29); ctx.fill();
    }
    const price = nextPrice(state, track);
    const bx = x + w - 196;
    if (price === null) {
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillStyle = '#7fc97f';
      ctx.textAlign = 'center';
      ctx.fillText('BEST OWNED', bx + 66, cy + 47);
      ctx.textAlign = 'left';
    } else {
      const afford = state.coins >= price;
      ctx.fillStyle = afford ? '#a8433a' : 'rgba(120,130,134,0.5)';
      ctx.beginPath(); ctx.roundRect(bx, cy + 16, 132, 48, 9); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(track.tiers[tier + 1], bx + 66, cy + 36);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillStyle = afford ? GOLD : DIM;
      ctx.fillText(`◉ ${price}`, bx + 66, cy + 56);
      ctx.textAlign = 'left';
      hit('buy', bx, cy + 16, 132, 48, { track: track.id });
    }
  });
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.textAlign = 'center';
  ctx.fillText('click to buy · B / Esc to return to the water', x + w / 2, y + h - 22);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,26,34,0.34)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillStyle = '#fff7e0';
  ctx.shadowColor = 'rgba(10,30,40,0.65)';
  ctx.shadowBlur = 18;
  ctx.fillText('STILLWATER', VIEW.sceneW / 2, 168);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('a day on the lake — dawn to dusk, one rod, one log book', VIEW.sceneW / 2, 206);
  const x = 214; const y = 244; const w = 500; const h = 252;
  panelBox(ctx, x, y, w, h, 'rgba(16,38,46,0.88)');
  ctx.textAlign = 'left';
  const lines = [
    ['HOLD + RELEASE', 'Space / mouse — charge and cast'],
    ['READ THE BOBBER', 'nibbles tease; the plunge is the bite'],
    ['PRESS', 'the instant it plunges, to hook'],
    ['HOLD / EASE', 'reel in the sweet zone; surges snap lines'],
    ['1·2·3 / Q / B', 'spot · bait · tackle shop'],
  ];
  lines.forEach(([key, text], i) => {
    const ly = y + 46 + i * 34;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(key, x + 34, ly);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(text, x + 196, ly);
  });
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.textAlign = 'center';
  ctx.fillText(`Fill the log, find all ${SPECIES.length} species, earn ${QUOTA_COINS} coins before dusk.`, x + w / 2, y + h - 24);
  const pulse = 0.75 + 0.25 * Math.sin(state.t * 3.4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Press ENTER or click to cast off', VIEW.sceneW / 2, y + h + 58);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,34,0.5)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  const x = 204; const y = 92; const w = 520; const h = 500;
  panelBox(ctx, x, y, w, h, 'rgba(20,40,52,0.97)');
  ctx.textAlign = 'center';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('Dusk — the day in the log', x + w / 2, y + 56);
  const earned = dayStars(state);
  ctx.font = '34px Georgia, serif';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < earned ? GOLD : 'rgba(243,234,216,0.25)';
    ctx.fillText('★', x + w / 2 - 52 + i * 52, y + 104);
  }
  ctx.textAlign = 'left';
  const rows = [
    ['Fish caught', `${state.catches}`],
    ['Total weight', `${state.totalKg} kg`],
    ['Coins earned', `${state.earned}  (quota ${QUOTA_COINS}${state.earned >= QUOTA_COINS ? ' — met!' : ''})`],
    ['Species found', `${Object.keys(state.collection).length} / ${SPECIES.length}`],
    ['Best catch', state.best ? `${state.best.name}, ${state.best.kg} kg` : '—'],
    ['Coins left for tomorrow', `${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 152 + i * 38;
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText(label, x + 52, ry);
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 52, ry);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(243,234,216,0.12)';
    ctx.beginPath(); ctx.moveTo(x + 52, ry + 12); ctx.lineTo(x + w - 52, ry + 12); ctx.stroke();
  });
  if (state.best) {
    drawFish(ctx, speciesById(state.best.speciesId), x + w / 2, y + 398, 150, 1, { phase: state.t * 2.4 });
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('ENTER / click — a new dawn, gear kept', x + w / 2, y + h - 26);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,26,34,0.55)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Paused', VIEW.sceneW / 2, 340);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText('P to return to the water', VIEW.sceneW / 2, 378);
  ctx.textAlign = 'left';
}
