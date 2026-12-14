// render.js — the lake at every hour: sky that turns from dawn to dusk,
// hills and pines, a dock, an angler, and water you can see into.
// Everything is drawn; there are no image files in this game.

import { VIEW, SPOTS } from './world.js';
import { ZONES, clamp } from './rules.js';
import { drawFish } from './fishart.js';

const SKY_KEYS = [
  { t: 0, top: '#3d5a80', mid: '#e8907c', low: '#f7c873', water: '#2e6f79', deep: '#173f4d', sun: '#ffd97a' },
  { t: 0.25, top: '#5fa8c9', mid: '#a8d4e6', low: '#e8f3e0', water: '#2f8a96', deep: '#1a5568', sun: '#fff3b0' },
  { t: 0.55, top: '#4a9ec4', mid: '#9fd0e8', low: '#eaf6ee', water: '#2b8a94', deep: '#185264', sun: '#fff8c8' },
  { t: 0.8, top: '#4a6fa0', mid: '#e8a06a', low: '#f7b267', water: '#2c6a78', deep: '#173d4e', sun: '#ffb35c' },
  { t: 1, top: '#2c3558', mid: '#8a5a7a', low: '#e87a5a', water: '#274e63', deep: '#122b3d', sun: '#ff8a5c' },
];

function hexRgb(color) {
  if (color.startsWith('rgb')) return color.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a); const B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && dayT > SKY_KEYS[i + 1].t) i++;
  const a = SKY_KEYS[i]; const b = SKY_KEYS[i + 1];
  const t = clamp((dayT - a.t) / (b.t - a.t), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'sun']) out[k] = mix(a[k], b[k], t);
  return out;
}

export function drawScene(ctx, state) {
  const pal = palette(state.dayT);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 9, (Math.random() - 0.5) * state.shake * 7);
  }
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawUnderwater(ctx, state, pal);
  drawSurfaceLife(ctx, state, pal);
  drawDockAndAngler(ctx, state, pal);
  drawLineAndBobber(ctx, state, pal);
  drawParticles(ctx, state);
  ctx.restore();
}

function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.62, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.surfaceY + 2);
  // the sun walks its arc; at dusk it touches the hills
  const sunX = 120 + state.dayT * 700;
  const sunY = 392 - Math.sin(state.dayT * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.22, pal.sun + '');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 6.29); ctx.fill();
  // drifting clouds, two layers
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + state.t * (4 + i)) % 1080) - 80;
    const cy = 52 + (i % 3) * 44;
    cloud(ctx, cx, cy, 46 + (i % 3) * 16);
  }
  // birds at the ends of the day
  if (state.dayT < 0.3 || state.dayT > 0.75) {
    ctx.strokeStyle = 'rgba(30,45,60,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const bx = ((state.t * 26 + i * 90) % 1050) - 60;
      const by = 96 + i * 26 + Math.sin(state.t * 2 + i) * 5;
      const flap = Math.sin(state.t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, state, pal) {
  // far ridge, then the pine shore
  ctx.fillStyle = mix(pal.top, '#2c4a52', 0.55);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.surfaceY);
  for (let x = 0; x <= VIEW.sceneW; x += 32) {
    ctx.lineTo(x, VIEW.surfaceY - 96 - Math.sin(x * 0.006 + 1.3) * 42 - Math.sin(x * 0.017) * 14);
  }
  ctx.lineTo(VIEW.sceneW, VIEW.surfaceY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(pal.deep, '#1d3a34', 0.5);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.surfaceY);
  for (let x = 0; x <= VIEW.sceneW; x += 32) {
    ctx.lineTo(x, VIEW.surfaceY - 34 - Math.sin(x * 0.009 + 4) * 20);
  }
  ctx.lineTo(VIEW.sceneW, VIEW.surfaceY);
  ctx.closePath();
  ctx.fill();
  // pines along the shore, fixed places from a lattice
  for (let i = 0; i < 34; i++) {
    const x = 18 + ((i * 173) % 900);
    const base = VIEW.surfaceY - 26 - Math.sin(x * 0.009 + 4) * 20;
    const h = 34 + ((i * 41) % 40);
    pine(ctx, x, base, h, mix(pal.deep, '#16302a', 0.65));
  }
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.22, 4, h * 0.22);
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.42 - tier * 0.1);
    const y = baseY - h * 0.16 - tier * h * 0.27;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, VIEW.surfaceY, 0, VIEW.h);
  g.addColorStop(0, pal.water);
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.surfaceY, VIEW.sceneW, VIEW.h - VIEW.surfaceY);
  // sun glitter path
  const sunX = 120 + state.dayT * 700;
  ctx.fillStyle = 'rgba(255,230,160,0.20)';
  for (let i = 0; i < 26; i++) {
    const y = VIEW.surfaceY + 8 + i * 10;
    const w = 26 + i * 5 + Math.sin(state.t * 2.4 + i * 1.9) * 16;
    const x = sunX + Math.sin(i * 2.7 + state.t) * 22;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(6, w / 2), 2.2, 0, 0, 6.29);
    ctx.fill();
  }
  // cast zones, named on the water so distance is a choice you can read
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ZONES.forEach((zone, i) => {
    const mid = (zone.from + Math.min(zone.to, VIEW.sceneW)) / 2;
    const active = state.bobber && state.bobber.zone === i && state.phase !== 'idle';
    ctx.fillStyle = active ? 'rgba(255,240,190,0.95)' : 'rgba(230,245,248,0.5)';
    ctx.fillText(zone.name.toUpperCase(), mid, VIEW.surfaceY + 24);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(230,245,248,0.22)';
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.moveTo(zone.from, VIEW.surfaceY + 6);
      ctx.lineTo(zone.from, VIEW.h - 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.34, 0, 0, 6.29);
  ctx.ellipse(x - r * 0.45, y + r * 0.1, r * 0.55, r * 0.26, 0, 0, 6.29);
  ctx.ellipse(x + r * 0.48, y + r * 0.08, r * 0.6, r * 0.28, 0, 0, 6.29);
  ctx.fill();
}

function drawUnderwater(ctx, state, pal) {
  // lake bed, rocks, weeds; the spot changes what grows here
  ctx.fillStyle = mix(pal.deep, '#0e2430', 0.6);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.sceneW; x += 40) {
    const drop = state.spot === 'channel' && x > 640 ? (x - 640) * 0.05 : 0;
    ctx.lineTo(x, VIEW.h - 26 - Math.sin(x * 0.011 + 2) * 12 + drop);
  }
  ctx.lineTo(VIEW.sceneW, VIEW.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(16,38,48,0.85)';
  for (let i = 0; i < 9; i++) {
    const x = 250 + ((i * 149) % 640);
    const y = VIEW.h - 30 - ((i * 37) % 26);
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + (i % 3) * 14, 13 + (i % 4) * 4, 0, 0, 6.29);
    ctx.fill();
  }
  // weed beds sway; reeds stand taller, lilies float (drawn on the surface)
  const weedCount = state.spot === 'reeds' ? 26 : state.spot === 'lily' ? 16 : 10;
  ctx.strokeStyle = 'rgba(46,110,80,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < weedCount; i++) {
    const x = 240 + ((i * 131) % 660);
    const h = 60 + ((i * 47) % 90);
    const sway = Math.sin(state.t * 1.3 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h - 18);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.h - 18 - h * 0.6, x + sway, VIEW.h - 18 - h);
    ctx.stroke();
  }
  // light rays from the surface
  ctx.fillStyle = 'rgba(255,244,200,0.06)';
  for (let i = 0; i < 4; i++) {
    const x = 330 + i * 170 + Math.sin(state.t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY);
    ctx.lineTo(x + 54, VIEW.surfaceY);
    ctx.lineTo(x + 130, VIEW.h);
    ctx.lineTo(x + 30, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  // ambient shadows drifting by
  for (const a of state.ambientFish) {
    drawFish(ctx, { id: 'shadow', pattern: 'plain', colors: { body: 'rgba(14,40,54,0.55)', belly: 'rgba(14,40,54,0.55)', fin: 'rgba(14,40,54,0.55)', mark: '#000' } },
      a.x, a.y + Math.sin(a.wobble) * 3, a.size, a.dir, { silhouette: true, phase: a.wobble * 2 });
  }
  // the fish that matters: circling the bobber, or fighting on the line
  const f = state.fish;
  if (f && (state.phase === 'waiting' || state.phase === 'bite')) {
    const len = 44 + f.kg * 13;
    const dir = state.bobber && f.x < state.bobber.x ? 1 : -1;
    drawFish(ctx, f.species, f.x, f.y, len, dir, { alpha: 0.82, phase: f.wobble * 2.2 });
  }
  if (f && state.phase === 'reeling') {
    const len = 58 + f.kg * 16;
    const leaping = state.reel && state.reel.distance < 34;
    const y = leaping ? VIEW.surfaceY - 26 + Math.sin(state.t * 5.2) * 20 : f.y;
    drawFish(ctx, f.species, f.x, y, len, -1, {
      phase: state.t * 14, tilt: leaping ? Math.sin(state.t * 5.2) * 0.5 : 0.08,
    });
    if (leaping && Math.sin(state.t * 5.2) > 0.55) {
      ctx.fillStyle = 'rgba(234,247,251,0.9)';
      for (let i = 0; i < 7; i++) {
        const px = f.x + Math.sin(i * 2.4 + state.t * 9) * 42;
        ctx.beginPath();
        ctx.arc(px, VIEW.surfaceY + 2 - Math.abs(Math.sin(i * 3.1)) * 20, 2.6, 0, 6.29);
        ctx.fill();
      }
    }
  }
}

function drawSurfaceLife(ctx, state, pal) {
  // surface shimmer lines
  ctx.strokeStyle = 'rgba(240,250,252,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.sceneW; x += 14) {
    const y = VIEW.surfaceY + Math.sin(x * 0.05 + state.t * 2.6) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // reeds at the water's edge / lily pads, by spot
  if (state.spot === 'reeds') {
    ctx.strokeStyle = '#3d6b45';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 15; i++) {
      const x = 848 + ((i * 23) % 74);
      const h = 66 + ((i * 31) % 56);
      const sway = Math.sin(state.t * 1.1 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.surfaceY + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.surfaceY - h * 0.5, x + sway, VIEW.surfaceY - h);
      ctx.stroke();
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x + sway, VIEW.surfaceY - h - 7, 3.4, 10, sway * 0.03, 0, 6.29);
      ctx.fill();
    }
  } else if (state.spot === 'lily') {
    for (let i = 0; i < 11; i++) {
      const x = 430 + ((i * 97) % 470);
      const y = VIEW.surfaceY + 12 + ((i * 41) % 58);
      const r = 17 + ((i * 29) % 15);
      ctx.fillStyle = i % 3 ? '#3f7d4e' : '#4c8a58';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.32, 0, 0.35, 5.95);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      if (i % 4 === 0) {
        ctx.fillStyle = '#f2b8c6';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * 6.29;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 5, y - 4 + Math.sin(a) * 2.4, 5, 3, a, 0, 6.29);
          ctx.fill();
        }
        ctx.fillStyle = '#f7c873';
        ctx.beginPath(); ctx.arc(x, y - 4, 3, 0, 6.29); ctx.fill();
      }
    }
  }
  // ripples
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,248,250,${0.55 * Math.max(0, r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, VIEW.surfaceY + 3, r.r, r.r * 0.26, 0, 0, 6.29);
    ctx.stroke();
  }
}

// Where the rod tip is right now: raised to cast, bent double on a surge.
export function rodTip(state) {
  const hand = { x: 176, y: 356 };
  let angle = -0.72; // resting, tip up and out over the water
  let bend = 0;
  if (state.phase === 'charging') angle = -0.72 - (state.power / 100) * 0.55;
  if (state.phase === 'casting') angle = -0.25;
  if (state.phase === 'reeling' && state.reel) {
    bend = clamp(state.reel.tension / 100, 0, 1);
    angle = -0.55 + bend * 0.34;
  }
  if (state.phase === 'bite') angle = -0.9;
  const len = 168;
  return {
    hand,
    tip: { x: hand.x + Math.cos(angle) * len, y: hand.y + Math.sin(angle) * len + bend * 26 },
    bend,
  };
}

function drawDockAndAngler(ctx, state, pal) {
  // dock planks and posts
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(0, VIEW.surfaceY - 16, VIEW.dockX + 26, 14);
  ctx.fillStyle = '#8d6a46';
  for (let x = 4; x < VIEW.dockX + 20; x += 30) ctx.fillRect(x, VIEW.surfaceY - 16, 25, 5);
  ctx.fillStyle = '#5d432b';
  for (const x of [26, 108, 196]) ctx.fillRect(x, VIEW.surfaceY - 4, 13, 92);
  // tackle box and bucket of the day's catch beside the angler
  ctx.fillStyle = '#a8433a';
  ctx.fillRect(52, VIEW.surfaceY - 42, 46, 27);
  ctx.fillStyle = '#c4554a';
  ctx.fillRect(52, VIEW.surfaceY - 48, 46, 8);
  ctx.strokeStyle = '#7c2f28';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(75, VIEW.surfaceY - 48, 13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#4a6b74';
  ctx.beginPath();
  ctx.moveTo(196, VIEW.surfaceY - 44);
  ctx.lineTo(232, VIEW.surfaceY - 44);
  ctx.lineTo(227, VIEW.surfaceY - 15);
  ctx.lineTo(201, VIEW.surfaceY - 15);
  ctx.closePath(); ctx.fill();
  if (state.catches > 0) {
    ctx.fillStyle = '#9fc6cf';
    ctx.beginPath();
    ctx.ellipse(214, VIEW.surfaceY - 45, 15, 4.5, 0, 0, 6.29);
    ctx.fill();
  }

  const { hand, tip, bend } = rodTip(state);
  const bob = Math.sin(state.t * 1.8) * 1.6;
  const hip = { x: 148, y: VIEW.surfaceY - 66 + bob };
  // legs, seated on the dock edge with boots over the water
  ctx.strokeStyle = '#3c4a56';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(hip.x + 34, hip.y + 4); ctx.lineTo(hip.x + 36, VIEW.surfaceY - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hip.x - 4, hip.y + 2); ctx.lineTo(hip.x + 22, hip.y + 10); ctx.lineTo(hip.x + 20, VIEW.surfaceY - 12); ctx.stroke();
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(hip.x + 26, VIEW.surfaceY - 18, 22, 9);
  ctx.fillRect(hip.x + 10, VIEW.surfaceY - 16, 22, 9);
  // torso in a mustard sweater, leaning into the fight
  const lean = bend * 12 + (state.phase === 'charging' ? -6 : 0);
  const shoulder = { x: hip.x + 6 + lean, y: hip.y - 52 };
  ctx.strokeStyle = '#d99a3d';
  ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y); ctx.stroke();
  // arms to the rod handle
  ctx.strokeStyle = '#c98a34';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 4); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 8); ctx.lineTo(hand.x - 22, hand.y + 18); ctx.stroke();
  // head, cap, scarf
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(shoulder.x + 3, shoulder.y - 24, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#38618c';
  ctx.beginPath(); ctx.arc(shoulder.x + 3, shoulder.y - 29, 15.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(shoulder.x + 8, shoulder.y - 31, 24, 5);
  ctx.strokeStyle = '#a8433a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(shoulder.x - 6, shoulder.y - 8); ctx.lineTo(shoulder.x - 20, shoulder.y + 16 + Math.sin(state.t * 2.4) * 3); ctx.stroke();
  // the rod, curved by the bend
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 34, hand.y + 24);
  ctx.quadraticCurveTo(hand.x + (tip.x - hand.x) * 0.55, hand.y + (tip.y - hand.y) * 0.55 - bend * 22, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9ccd4';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 14, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a929c';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 14, 3, 0, 6.29); ctx.fill();
}

function drawLineAndBobber(ctx, state, pal) {
  const { tip } = rodTip(state);
  const b = state.bobber;
  const f = state.fish;
  ctx.lineWidth = 1.8;
  if (state.phase === 'idle' || state.phase === 'charging') {
    // lure dangling from the tip, swaying; aim marker shows the landing zone
    const sway = Math.sin(state.t * 2.2) * 7;
    const lure = { x: tip.x + sway, y: tip.y + 62 };
    ctx.strokeStyle = 'rgba(240,248,250,0.85)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(lure.x, lure.y); ctx.stroke();
    ctx.fillStyle = state.bait === 'glow' ? '#ffd97a' : state.bait === 'spinner' ? '#d98a4a' : '#b85c6e';
    ctx.beginPath(); ctx.ellipse(lure.x, lure.y + 5, 4.5, 8, sway * 0.02, 0, 6.29); ctx.fill();
    if (state.phase === 'charging') drawAimMarker(ctx, state);
    return;
  }
  if (!b) return;
  let end = { x: b.x, y: b.y };
  let taut = false;
  if (state.phase === 'reeling' && f) {
    const leaping = state.reel && state.reel.distance < 34;
    end = { x: f.x - 6, y: leaping ? VIEW.surfaceY - 30 + Math.sin(state.t * 5.2) * 20 : f.y - 6 };
    taut = true;
  }
  const tension = state.reel ? state.reel.tension : 0;
  ctx.strokeStyle = tension > 82 ? '#ff6b5c' : tension > 62 ? '#ffb35c' : 'rgba(240,248,250,0.92)';
  ctx.lineWidth = taut ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) {
    const vib = state.reel && state.reel.mode !== 'calm' ? Math.sin(state.t * 46) * 2.4 : 0;
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + 12 + vib, end.x, end.y);
  } else {
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + 34, end.x, end.y);
  }
  ctx.stroke();

  if (state.phase === 'casting' || state.phase === 'waiting' || state.phase === 'bite') {
    const dip = state.phase === 'bite' ? 13 : (state.wait ? state.wait.dip * 6 : 0);
    const bobY = b.y + Math.sin(state.t * 3) * 2 + dip;
    // bobber: red top, white belly, stem
    ctx.strokeStyle = '#e8e2d4';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, bobY - 17); ctx.lineTo(b.x, bobY + 3); ctx.stroke();
    ctx.fillStyle = '#e0453a';
    ctx.beginPath(); ctx.arc(b.x, bobY, 8.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(b.x, bobY, 8.5, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(b.x, bobY - 18, 3.2, 0, 6.29); ctx.fill();
    if (state.phase === 'bite') {
      // the bite reads in the frame: a bold mark and radiating rings
      ctx.font = 'bold 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#c73e33';
      ctx.lineWidth = 7;
      const pop = 1 + Math.sin(state.t * 16) * 0.08;
      ctx.save();
      ctx.translate(b.x, bobY - 58);
      ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }
}

function drawAimMarker(ctx, state) {
  const rodReach = 1 + 0.09 * state.gear.rod;
  const x = clamp(315 + (state.power / 100) * 545 * rodReach + state.wind * 17, 305, 898);
  ctx.strokeStyle = 'rgba(255,240,190,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x, VIEW.surfaceY + 4, 30, 8, 0, 0, 6.29);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, VIEW.surfaceY - 26);
  ctx.lineTo(x, VIEW.surfaceY - 10);
  ctx.stroke();
  ctx.font = '600 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  const zone = ZONES[x < ZONES[1].from ? 0 : x < ZONES[2].from ? 1 : 2];
  ctx.fillText(zone.name, x, VIEW.surfaceY - 34);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
