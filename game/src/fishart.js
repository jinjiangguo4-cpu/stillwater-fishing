// fishart.js — every fish drawn from its species data: body shape, fins,
// pattern and colours, so a pike never looks like a bluegill. One painter
// serves the underwater shadow, the fight at the surface and the catch card.

export function drawFish(ctx, species, x, y, length, dir = 1, opts = {}) {
  const c = species.colors;
  const h = length * (species.id === 'pike' ? 0.2 : species.id === 'bluegill' ? 0.52 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.tilt || 0) * dir);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const L = length / 2;

  // tail fin, forked, wagging with the swim phase
  const wag = Math.sin(opts.phase || 0) * h * 0.22;
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.82, 0);
  ctx.lineTo(-L * 1.28, -h * 0.62 + wag);
  ctx.lineTo(-L * 1.12, wag * 0.4);
  ctx.lineTo(-L * 1.28, h * 0.62 + wag);
  ctx.closePath();
  ctx.fill();

  // body: a smooth lens, deeper at the shoulder
  const body = new Path2D();
  body.moveTo(L, 0);
  body.bezierCurveTo(L * 0.55, -h * 0.72, -L * 0.35, -h * 0.66, -L * 0.92, -h * 0.1);
  body.bezierCurveTo(-L * 0.98, 0, -L * 0.98, 0, -L * 0.92, h * 0.12);
  body.bezierCurveTo(-L * 0.3, h * 0.68, L * 0.55, h * 0.66, L, 0);
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, c.body);
  grad.addColorStop(0.62, c.body);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = opts.silhouette ? c.body : grad;
  ctx.fill(body);

  if (!opts.silhouette) {
    ctx.save();
    ctx.clip(body);
    paintPattern(ctx, species, L, h);
    // gill curve and a soft top-light
    ctx.strokeStyle = 'rgba(20,40,50,0.35)';
    ctx.lineWidth = Math.max(1, length * 0.018);
    ctx.beginPath();
    ctx.arc(L * 0.42, 0, h * 0.52, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(L * 0.05, -h * 0.34, L * 0.62, h * 0.2, -0.08, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }

  // dorsal + pectoral fins
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.28, -h * 0.52);
  ctx.quadraticCurveTo(-L * 0.1, -h * 1.02, -L * 0.52, -h * 0.44);
  ctx.quadraticCurveTo(-L * 0.1, -h * 0.5, L * 0.28, -h * 0.52);
  ctx.fill();
  ctx.save();
  ctx.translate(L * 0.3, h * 0.3);
  ctx.rotate(0.7 + Math.sin((opts.phase || 0) * 1.6) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, h * 0.22, length * 0.09, h * 0.3, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();

  if (species.id === 'catfish' && !opts.silhouette) drawWhiskers(ctx, L, h, c);
  if (species.id === 'lantern' && !opts.silhouette) drawLantern(ctx, L, h, opts);
  if (species.id === 'boot') drawBoot(ctx, L, h, c);

  // eye and mouth
  if (!opts.silhouette && species.id !== 'boot') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.68, -h * 0.16, Math.max(2, length * 0.045), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14242e';
    ctx.beginPath(); ctx.arc(L * 0.7, -h * 0.16, Math.max(1.2, length * 0.026), 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,50,0.55)';
    ctx.lineWidth = Math.max(1, length * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.94, h * 0.08, length * 0.055, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintPattern(ctx, species, L, h) {
  const c = species.colors;
  ctx.fillStyle = c.mark;
  if (species.pattern === 'bands') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.45 - i * L * 0.3;
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.07, h * 0.66, 0.18, 0, 6.29);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(-L * 0.05, 0, L * 0.95, h * 0.13, 0, 0, 6.29);
    ctx.fill();
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha = 0.75;
    // deterministic speckle from a fixed lattice, no RNG in the painter
    for (let i = 0; i < 26; i++) {
      const fx = ((i * 37) % 100) / 100;
      const fy = ((i * 53) % 100) / 100;
      const x = L * 0.75 - fx * L * 1.6;
      const y = -h * 0.45 + fy * h * 0.8;
      ctx.beginPath();
      ctx.arc(x, y, h * (0.05 + ((i * 29) % 10) / 130), 0, 6.29);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.globalAlpha = 0.9;
    const blobs = [[0.35, -0.2, 0.3], [-0.15, 0.12, 0.36], [-0.62, -0.14, 0.24], [0.62, 0.16, 0.18]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * L, by * h, br * L, br * h * 1.5, 0.4, 0, 6.29);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 7; i++) {
      const x = L * 0.55 - i * L * 0.22;
      ctx.beginPath();
      ctx.arc(x, Math.sin(i * 1.7) * h * 0.16, h * 0.07, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWhiskers(ctx, L, h, c) {
  ctx.strokeStyle = c.mark;
  ctx.lineWidth = Math.max(1.2, h * 0.05);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(L * 0.92, s * h * 0.1);
    ctx.quadraticCurveTo(L * 1.25, s * h * 0.42, L * 1.05, s * h * 0.78);
    ctx.stroke();
  }
}

function drawLantern(ctx, L, h, opts) {
  // the lure it carries: a stalk from the brow and a warm bead of light
  ctx.strokeStyle = '#1e3547';
  ctx.lineWidth = Math.max(1.4, h * 0.06);
  ctx.beginPath();
  ctx.moveTo(L * 0.55, -h * 0.5);
  ctx.quadraticCurveTo(L * 0.95, -h * 1.15, L * 1.22, -h * 0.72);
  ctx.stroke();
  const pulse = 0.75 + 0.25 * Math.sin((opts.phase || 0) * 2.2);
  const glow = ctx.createRadialGradient(L * 1.24, -h * 0.68, 0, L * 1.24, -h * 0.68, h * 0.85);
  glow.addColorStop(0, `rgba(255,217,122,${0.95 * pulse})`);
  glow.addColorStop(0.35, `rgba(255,190,90,${0.45 * pulse})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(L * 1.24, -h * 0.68, h * 0.85, 0, 6.29);
  ctx.fill();
}

function drawBoot(ctx, L, h, c) {
  ctx.fillStyle = c.body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, -h * 1.15);
  ctx.lineTo(L * 0.18, -h * 1.15);
  ctx.lineTo(L * 0.18, h * 0.1);
  ctx.quadraticCurveTo(L * 0.95, h * 0.25, L * 0.95, h * 0.62);
  ctx.lineTo(-L * 0.5, h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.mark;
  ctx.fillRect(-L * 0.55, h * 0.55, L * 1.55, h * 0.22);
}
