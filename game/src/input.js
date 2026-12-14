// input.js — keyboard and mouse speak the same language: press, hold,
// release. Spot/bait/shop keys and panel clicks are routed to actions
// the main loop supplies, so this file knows no game rules.

import { hitAreas } from './hud.js';

export function attachInput(canvas, actions) {
  const held = new Set();
  let mouseHeld = false;

  const press = () => actions.press();
  const release = () => actions.release();

  window.addEventListener('keydown', (ev) => {
    const code = ev.code;
    if (code === 'Space') ev.preventDefault();
    if (ev.repeat) return;
    if (code === 'Space') { if (!held.has(code)) { held.add(code); press(); } }
    else if (code === 'Enter') actions.confirm();
    else if (code === 'Digit1') actions.spot('reeds');
    else if (code === 'Digit2') actions.spot('lily');
    else if (code === 'Digit3') actions.spot('channel');
    else if (code === 'KeyQ') actions.cycleBait();
    else if (code === 'KeyB') actions.toggleShop();
    else if (code === 'Escape') actions.closeShop();
    else if (code === 'KeyP') actions.togglePause();
    else if (code === 'KeyM') actions.toggleMute();
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') { ev.preventDefault(); held.delete(ev.code); release(); }
  });

  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.focus();
    const p = toGame(ev);
    const hit = [...hitAreas].reverse().find(
      (a) => p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h,
    );
    if (hit) { actions.hit(hit); return; }
    mouseHeld = true;
    press();
  });
  window.addEventListener('pointerup', () => {
    if (mouseHeld) { mouseHeld = false; release(); }
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  // Losing focus mid-hold must not leave the reel winding forever.
  window.addEventListener('blur', () => {
    held.clear();
    if (mouseHeld) { mouseHeld = false; release(); }
  });

  return {
    isHolding: () => held.has('Space') || mouseHeld,
  };
}
