// Udin Golok — Pirate Seas: everything drawn on one canvas.
// The sea is a chart: graticule lines, coordinates, a compass rose and a
// minimap. The player's ship flies Lek's flag — black, tattered by wind and
// time, an octopus above the words "udin golok".
import { WORLD, SHIP, ECONOMY } from './config.js';
import { clamp, lerp, dist } from './rng.js';
import { SCREEN_TITLE, SCREEN_OVER, SCREEN_WIN } from './world.js';

const SEA_DEEP = '#0e3a52';
const SEA_SHALLOW = '#14607e';
const SAND = '#d9b96a';
const PALM = '#2f7a3d';

/** Draw the black tattered flag: torn fly edge, an octopus, "udin golok" below it. */
export function drawTatteredFlag(ctx, x, y, w, h, t, big) {
  ctx.save();
  ctx.translate(x, y);
  // A gentle wave along the flag, stronger at the torn fly end.
  const wave = (px) => Math.sin(px * 0.09 + t * 3.2) * (px / w) * h * 0.09;
  // Torn edge: fixed notches, so the tears are the same every frame.
  const notches = [0.16, 0.34, 0.52, 0.68, 0.86];
  const depths = [0.16, 0.26, 0.12, 0.3, 0.18];
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  for (let i = notches.length - 1; i >= 0; i -= 1) {
    const ny = notches[i] * h;
    const nd = depths[i] * w;
    ctx.lineTo(w - nd * 0.4, ny - h * 0.045 + wave(w));
    ctx.lineTo(w - nd, ny + wave(w));
    ctx.lineTo(w - nd * 0.4, ny + h * 0.045 + wave(w));
  }
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = '#101014';
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Moth-eaten holes near the hoist.
  ctx.fillStyle = '#0e3a52';
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.2);
  ctx.lineTo(w * 0.16, h * 0.26);
  ctx.lineTo(w * 0.11, h * 0.3);
  ctx.closePath();
  ctx.fill();
  // The octopus, bone-white on black.
  const cx = w * 0.42;
  const cy = h * 0.34;
  const r = h * 0.2;
  ctx.strokeStyle = '#e8dfc4';
  ctx.fillStyle = '#e8dfc4';
  ctx.lineWidth = Math.max(1.4, h * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.95, r * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#101014';
  ctx.beginPath();
  ctx.arc(cx - r * 0.38, cy - r * 0.15, r * 0.16, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.38, cy - r * 0.15, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  // Eight curling tentacles.
  ctx.strokeStyle = '#e8dfc4';
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI * (0.12 + (i / 7) * 0.76);
    const x0 = cx + Math.cos(a) * r * 0.8;
    const y0 = cy + Math.sin(a) * r * 0.9;
    const sway = Math.sin(t * 2 + i * 1.3) * r * 0.18;
    const len = r * (1.5 + (i % 3) * 0.22);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(
      x0 + Math.cos(a) * len * 0.6 + sway,
      y0 + Math.sin(a) * len * 0.6,
      x0 + Math.cos(a) * len + sway * 1.6,
      y0 + Math.sin(a) * len,
    );
    ctx.stroke();
  }
  // "udin golok" under the octopus, letterspaced, bone-white.
  ctx.fillStyle = '#f2e9cf';
  ctx.font = `bold ${Math.max(9, h * 0.17)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = 'udin golok';
  const ls = big ? 2 : 1;
  let total = 0;
  for (const ch of label) total += ctx.measureText(ch).width + ls;
  let lx = cx - total / 2;
  for (const ch of label) {
    const cw = ctx.measureText(ch).width;
    ctx.fillText(ch, lx + cw / 2, h * 0.8);
    lx += cw + ls;
  }
  ctx.restore();
}

function drawShip(ctx, x, y, angle, opts, t) {
  const { hull, sail, flag, scale, name, hullFrac, sinking } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (sinking > 0) {
    ctx.rotate(Math.sin(t * 2) * 0.12 * sinking);
    ctx.globalAlpha = clamp(1 - (2.5 - sinking) / 2.5, 0.15, 1);
    ctx.translate(0, (2.5 - sinking) * 14);
  }
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(scale, scale);
  // Hull.
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(13, -18, 12, 8);
  ctx.quadraticCurveTo(11, 30, 0, 34);
  ctx.quadraticCurveTo(-11, 30, -12, 8);
  ctx.quadraticCurveTo(-13, -18, 0, -34);
  ctx.fill();
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Deck planks.
  ctx.strokeStyle = 'rgba(42,26,12,0.55)';
  ctx.lineWidth = 1;
  for (let i = -20; i <= 24; i += 11) {
    ctx.beginPath();
    ctx.moveTo(-9, i);
    ctx.lineTo(9, i);
    ctx.stroke();
  }
  // Stern castle + bow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-10, 18, 20, 12);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(0, -34, 3, 0, Math.PI * 2);
  ctx.fill();
  // Mast + sails.
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(0, -30);
  ctx.stroke();
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(15, -14, 13, 2);
  ctx.quadraticCurveTo(6, 6, 0, 2);
  ctx.quadraticCurveTo(-6, 6, -13, 2);
  ctx.quadraticCurveTo(-15, -14, 0, -28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Yard.
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -26);
  ctx.lineTo(14, -26);
  ctx.stroke();
  // Flag on the masthead: it streams sideways from the mast top, horizontal
  // so the torn cloth, the octopus and "udin golok" read at a glance.
  const flagW = opts.flagW || 34;
  const flagH = opts.flagH || 22;
  ctx.save();
  ctx.translate(2, -30 - flagH);
  if (flag === '#101014') {
    drawTatteredFlag(ctx, 0, 0, flagW, flagH, t, scale > 1.3);
  } else {
    // Enemy pennant: a plain swallowtail in the enemy's colour.
    ctx.fillStyle = flag;
    ctx.beginPath();
    ctx.moveTo(0, -flagH / 2);
    ctx.lineTo(flagW, 0);
    ctx.lineTo(0, flagH / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  // Name + hull bar above the ship, in world space.
  if (name) {
    ctx.save();
    ctx.translate(x, y - 52 * scale);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(name, 1, 1);
    ctx.fillStyle = '#fff3d0';
    ctx.fillText(name, 0, 0);
    if (hullFrac !== undefined) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-26, 3, 52, 6);
      ctx.fillStyle = hullFrac > 0.5 ? '#5ec95e' : hullFrac > 0.25 ? '#e0a83c' : '#d84a3c';
      ctx.fillRect(-25, 4, 50 * clamp(hullFrac, 0, 1), 4);
    }
    ctx.restore();
  }
}

function drawSea(ctx, cam, w, h, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, SEA_DEEP);
  grad.addColorStop(0.55, '#0f4a66');
  grad.addColorStop(1, SEA_SHALLOW);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Swell: long slow wave bands.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 40) {
      const wx = x + cam.x;
      const wy = ((i * 173 + 90) % h) + Math.sin((wx * 0.008) + t * 0.7 + i * 1.7) * 26;
      if (x === -20) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  // Sparkle flecks.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 60; i += 1) {
    const fx = ((i * 197.3) % WORLD.width) - cam.x;
    const fy = ((i * 311.7) % WORLD.height) - cam.y;
    if (fx < -10 || fy < -10 || fx > w + 10 || fy > h + 10) continue;
    const s = 1 + Math.sin(t * 2 + i) * 0.8;
    ctx.fillRect(fx, fy, s, s);
  }
}

function drawChart(ctx, cam, w, h) {
  ctx.strokeStyle = 'rgba(242,233,207,0.13)';
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(242,233,207,0.55)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const startX = Math.floor(cam.x / WORLD.chartStep) * WORLD.chartStep;
  const startY = Math.floor(cam.y / WORLD.chartStep) * WORLD.chartStep;
  for (let gx = startX; gx < cam.x + w + WORLD.chartStep; gx += WORLD.chartStep) {
    const sx = gx - cam.x;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
    const col = String.fromCharCode(65 + Math.floor(gx / WORLD.chartStep));
    ctx.fillText(col, sx + 4, 52);
  }
  for (let gy = startY; gy < cam.y + h + WORLD.chartStep; gy += WORLD.chartStep) {
    const sy = gy - cam.y;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();
    // Row numbers keep clear of the crew panel on the left.
    if (sy < 80 || sy > 336) ctx.fillText(String(Math.floor(gy / WORLD.chartStep) + 1), 4, sy + 4);
  }
  // World border: the chart's edge.
  ctx.strokeStyle = 'rgba(242,233,207,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-cam.x, -cam.y, WORLD.width, WORLD.height);
}

function drawIsland(ctx, island, cam, t) {
  const x = island.x - cam.x;
  const y = island.y - cam.y;
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.ellipse(x, y, island.r, island.r * 0.78, island.seed * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, island.r * 0.72, island.r * 0.5, island.seed * 2, 0, Math.PI * 2);
  ctx.fill();
  // Palms.
  for (let i = 0; i < island.palms; i += 1) {
    const a = island.seed * 9 + (i / island.palms) * Math.PI * 2;
    const px = x + Math.cos(a) * island.r * 0.45;
    const py = y - 6 + Math.sin(a) * island.r * 0.3;
    const sway = Math.sin(t * 1.4 + i) * 3;
    ctx.strokeStyle = '#5a3a1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + sway, py - 16);
    ctx.stroke();
    ctx.fillStyle = PALM;
    for (let f = 0; f < 5; f += 1) {
      const fa = -Math.PI / 2 + (f - 2) * 0.5;
      ctx.beginPath();
      ctx.ellipse(px + sway + Math.cos(fa) * 9, py - 16 + Math.sin(fa) * 5, 9, 3, fa, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(20,30,40,0.75)';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(island.name, x, y + island.r * 0.55);
}

function drawPort(ctx, port, cam, t) {
  const x = port.x - cam.x;
  const y = port.y - cam.y;
  ctx.fillStyle = '#8a6a3c';
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8824e';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1c';
  ctx.fillRect(x - 18, y - 8, 36, 16);
  ctx.fillStyle = '#d84a3c';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 8);
  ctx.lineTo(x, y - 20);
  ctx.lineTo(x + 18, y - 8);
  ctx.closePath();
  ctx.fill();
  // Docking ring, pulsing.
  ctx.strokeStyle = `rgba(242,193,78,${0.5 + Math.sin(t * 3) * 0.25})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(x, y, port.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(port.name, x, y - 44);
}

/** The dotted cannon arc on the water: from the broadside to the aim point. */
export function drawCannonArc(ctx, fromX, fromY, toX, toY, flight, t) {
  const steps = 26;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps;
    const px = lerp(fromX, toX, k);
    const py = lerp(fromY, toY, k) - 46 * 4 * k * (1 - k) * 0.45;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Splash ring at the landing point.
  const pulse = 10 + Math.sin(t * 5) * 4;
  ctx.strokeStyle = 'rgba(255,240,200,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(toX, toY, 26 + pulse, 10 + pulse * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIAM!', toX, toY - 26);
  ctx.restore();
}

function drawBall(ctx, ball, cam) {
  const x = ball.x - cam.x;
  const y = ball.y - cam.y - ball.z;
  // Shadow on the water, then the ball above it.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x - cam.x, ball.y - cam.y, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,200,120,0.8)';
  ctx.beginPath();
  ctx.arc(x - 1.5, y - 1.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawSplash(ctx, s, cam) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  const k = s.t / 0.9;
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, 8 + k * 30, 4 + k * 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, 4 + k * 16, 2 + k * 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPickup(ctx, pk, cam, t) {
  const x = pk.x - cam.x;
  const y = pk.y - cam.y + Math.sin(t * 2 + pk.bob) * 3;
  ctx.fillStyle = pk.kind === 'rum' ? '#7a4a1e' : '#c9a13b';
  ctx.fillRect(x - 9, y - 7, 18, 14);
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 9, y - 7, 18, 14);
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pk.kind === 'rum' ? 'RUM' : 'REMPAH', x, y);
}

function drawWake(ctx, player, cam) {
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (const w of player.wake) {
    const a = 0.3 * (1 - w.t / 1.6);
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(w.x - cam.x, w.y - cam.y, 4 + w.t * 9, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- HUD ----------

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(12,26,38,0.88)';
  ctx.strokeStyle = '#c9a13b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, x + 12, y + 10);
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(frac, 0, 1), 8);
}

function drawHud(ctx, world, w, h, t) {
  const p = world.player;
  // Top bar.
  ctx.fillStyle = 'rgba(12,26,38,0.85)';
  ctx.fillRect(0, 0, w, 46);
  ctx.strokeStyle = '#c9a13b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(w, 46);
  ctx.stroke();
  ctx.fillStyle = '#f2e9cf';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚓ UDIN GOLOK — PIRATE SEAS', 14, 24);
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#f2c14e';
  ctx.fillText(`EMAS ${p.gold}  •  SKOR ${world.score}  •  MUSUH KARAM ${world.kills}/3`, w - 14, 24);
  // Hull bar under the top bar.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#f2e9cf';
  ctx.fillText('LAMBUNG', 14, 60);
  bar(ctx, 84, 55, 180, p.hull / SHIP.hullMax, p.hull > 50 ? '#5ec95e' : '#d84a3c');
  ctx.fillText(`${Math.round(p.hull)}/100`, 272, 60);
  ctx.fillText(`ANGIN ${Math.round(world.wind.strength * 100)}%`, 360, 60);
  // Wind arrow.
  ctx.save();
  ctx.translate(452, 60);
  ctx.rotate(world.wind.angle);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2e9cf';
  ctx.fillText(`arah ${Math.round(((world.wind.angle * 180) / Math.PI + 360) % 360)}°`, 470, 60);

  // Crew & cargo panel (left).
  const px = 14;
  const py = 84;
  const pw = 218;
  const ph = 252;
  const focus = world.panelFocus === 'crew';
  if (focus) {
    ctx.save();
    ctx.shadowColor = '#f2c14e';
    ctx.shadowBlur = 18;
    panel(ctx, px, py, pw, ph, '⛵ KRU & KARGO');
    ctx.restore();
  } else {
    panel(ctx, px, py, pw, ph, '⛵ KRU & KARGO');
  }
  let ly = py + 40;
  ctx.fillStyle = '#f2e9cf';
  ctx.font = '13px Georgia, serif';
  const rows = [
    [`Kru`, `${p.crew} / ${SHIP.crewMax} orang`],
    [`Semangat`, p.crew >= 16 ? 'Tinggi — layar penuh!' : p.crew >= 8 ? 'Cukup' : 'Rendah — lambat!'],
    [`Rum`, `${p.cargo.rum} barel  •  jual ${ECONOMY.rumPrice} emas`],
    [`Rempah`, `${p.cargo.spice} peti  •  jual ${ECONOMY.spicePrice} emas`],
    [`Meriam`, `${Math.max(2, Math.min(6, 2 + Math.floor(p.crew / 6)))} laras (ikut kru)`],
    [`Layar`, p.crew < 4 ? 'Kru kurang — kapal lambat' : 'Penuh, siap tempur'],
  ];
  for (const [k, v] of rows) {
    ctx.fillStyle = '#c9a13b';
    ctx.fillText(k, px + 12, ly);
    ctx.fillStyle = '#f2e9cf';
    ctx.fillText(v, px + 12, ly + 15);
    ly += 31;
  }
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(`Target: ${ECONOMY.winGold} emas atau karamkan 3 musuh`, px + 12, py + ph - 22);

  // Compass rose + minimap (bottom right).
  const mx = w - 214;
  const my = h - 214;
  ctx.fillStyle = 'rgba(12,26,38,0.88)';
  ctx.strokeStyle = '#c9a13b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mx, my, 200, 200, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA LAUT', mx + 10, my + 8);
  // Minimap sea.
  const mapX = mx + 10;
  const mapY = my + 30;
  const mapW = 180;
  const mapH = 150;
  const sx = mapW / WORLD.width;
  const sy = mapH / WORLD.height;
  ctx.fillStyle = '#0f4a66';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.fillStyle = SAND;
  for (const island of world.islands) {
    ctx.beginPath();
    ctx.arc(mapX + island.x * sx, mapY + island.y * sy, Math.max(3, island.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f2c14e';
  for (const port of world.ports) {
    ctx.beginPath();
    ctx.arc(mapX + port.x * sx, mapY + port.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d84a3c';
  for (const e of world.enemies) {
    if (!e.alive) continue;
    ctx.beginPath();
    ctx.arc(mapX + e.x * sx, mapY + e.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Player arrow on the minimap.
  ctx.save();
  ctx.translate(mapX + p.x * sx, mapY + p.y * sy);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Compass rose.
  ctx.save();
  ctx.translate(mx + 100, my + 188);
  ctx.fillStyle = '#f2e9cf';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -8);
  ctx.fillText('S', 0, 12);
  ctx.restore();

  // Dock prompt, centred just under the top bar.
  if (world.nearPort) {
    ctx.fillStyle = 'rgba(12,26,38,0.9)';
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    const bw = 560;
    ctx.beginPath();
    ctx.roundRect((w - bw) / 2, 56, bw, 40, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Tekan E — dagang di ${world.nearPort.name} (jual kargo, rekrut kru, perbaiki)`, w / 2, 76);
  }

  // Messages.
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  let msgY = h - 84;
  for (const m of world.messages) {
    ctx.fillStyle = `rgba(12,26,38,${clamp(1 - m.t / 5, 0, 1) * 0.9})`;
    const mw = ctx.measureText(m.text).width + 20;
    ctx.fillRect(14, msgY - 18, mw, 24);
    ctx.fillStyle = '#f2e9cf';
    ctx.fillText(m.text, 24, msgY - 6);
    msgY -= 30;
  }

  // Controls hint, bottom-left so the minimap never covers it.
  ctx.fillStyle = 'rgba(242,233,207,0.75)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('W/S layar • A/D kemudi • Klik/Spasi meriam • E dagang • M suara', 14, h - 10);
}

function drawTitle(ctx, world, w, h, t) {
  ctx.fillStyle = 'rgba(6,18,28,0.72)';
  ctx.fillRect(0, 0, w, h);
  // Big tattered flag as the title emblem.
  const fw = 420;
  const fh = 260;
  ctx.save();
  ctx.translate(w / 2 - fw / 2, 84);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  drawTatteredFlag(ctx, 0, 0, fw, fh, t, true);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('UDIN GOLOK', w / 2, 430);
  ctx.fillStyle = '#f2e9cf';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('— Pirate Seas —', w / 2, 466);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Berlayarlah di laut terpetakan, lawan tiga kapal musuh, dan kumpulkan 500 emas.', w / 2, 510);
  ctx.fillText('Angin menentukan kecepatanmu — berlayarlah searah angin untuk melaju kencang.', w / 2, 536);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 19px Georgia, serif';
  const blink = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.fillStyle = `rgba(242,193,78,${blink})`;
  ctx.fillText('Tekan ENTER untuk berlayar', w / 2, 596);
  ctx.fillStyle = '#f2e9cf';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('W/S layar  •  A/D kemudi  •  Klik / Spasi tembak meriam  •  E dagang di pelabuhan', w / 2, 636);
  ctx.fillText(`Skor terbaik: ${world.best}`, w / 2, 664);
}

function drawEnd(ctx, world, w, h, won) {
  ctx.fillStyle = won ? 'rgba(20,50,20,0.78)' : 'rgba(40,10,10,0.78)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(won ? '🏴‍☠️ KEMENANGAN!' : 'KAPAL KARAM!', w / 2, 250);
  ctx.fillStyle = '#f2e9cf';
  ctx.font = '20px Georgia, serif';
  if (won) {
    ctx.fillText(`Kau menguasai Laut Udin Golok dengan ${world.player.gold} emas dan ${world.kills} kapal musuh karam.`, w / 2, 310);
  } else {
    ctx.fillText('Lambung kapal hancur. Laut menelan bendera hitammu… untuk kali ini.', w / 2, 310);
  }
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Skor: ${world.score}   •   Tembakan: ${world.shotsFired}   •   Kena: ${world.hits}   •   Skor terbaik: ${world.best}`, w / 2, 360);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Tekan R untuk berlayar lagi', w / 2, 430);
}

// ---------- main render ----------

export function renderGame(ctx, world, w, h, aimWorld) {
  const t = world.time;
  const p = world.player;
  const cam = {
    x: clamp(p.x - w / 2, 0, Math.max(0, WORLD.width - w)),
    y: clamp(p.y - h / 2, 0, Math.max(0, WORLD.height - h)),
  };
  drawSea(ctx, cam, w, h, t);
  drawChart(ctx, cam, w, h);
  for (const island of world.islands) drawIsland(ctx, island, cam, t);
  for (const port of world.ports) drawPort(ctx, port, cam, t);
  for (const pk of world.pickups) drawPickup(ctx, pk, cam, t);
  drawWake(ctx, p, cam);
  // Enemies, farthest first so the horizon reads.
  const sorted = [...world.enemies].sort((a, b) => dist(b.x, b.y, p.x, p.y) - dist(a.x, a.y, p.x, p.y));
  for (const e of sorted) {
    if (!e.alive && e.sinking <= 0) continue;
    drawShip(ctx, e.x - cam.x, e.y - cam.y, e.angle, {
      hull: '#5a3a22', sail: e.sail, flag: e.flag, scale: 1,
      name: e.name, hullFrac: e.hull / e.hullMax, sinking: e.sinking,
    }, t);
  }
  // Player ship, bigger and centred.
  drawShip(ctx, p.x - cam.x, p.y - cam.y, p.angle, {
    hull: '#4a2c14', sail: '#efe6c8', flag: '#101014', scale: 1.5,
    flagW: 58, flagH: 38,
    name: 'Udin Golok', hullFrac: p.hull / SHIP.hullMax, sinking: 0,
  }, t);
  // Cannon arc: live aim while playing, or the staged arc in a screenshot.
  if (world.screen === 'play' && aimWorld) {
    const side = Math.abs(Math.sin(p.angle - Math.atan2(aimWorld.y - p.y, aimWorld.x - p.x))) > 0.2;
    if (side || true) {
      const bx = p.x + Math.cos(p.angle + Math.PI / 2) * 16;
      const by = p.y + Math.sin(p.angle + Math.PI / 2) * 16;
      const d = clamp(dist(p.x, p.y, aimWorld.x, aimWorld.y), 60, SHIP.cannonRange);
      const a = Math.atan2(aimWorld.y - p.y, aimWorld.x - p.x);
      const tx = p.x + Math.cos(a) * d;
      const ty = p.y + Math.sin(a) * d;
      drawCannonArc(ctx, bx - cam.x, by - cam.y, tx - cam.x, ty - cam.y, 1, t);
    }
  }
  for (const ball of world.balls) drawBall(ctx, ball, cam);
  for (const s of world.splashes) drawSplash(ctx, s, cam);
  // "Enemy on the horizon" label for the nearest enemy far away.
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const d = dist(e.x, e.y, p.x, p.y);
    if (d > 420) {
      const ex = e.x - cam.x;
      const ey = e.y - cam.y;
      if (ex > 20 && ex < w - 20 && ey > 100 && ey < h - 20) {
        ctx.fillStyle = 'rgba(242,233,207,0.9)';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`☠ ${e.name} di cakrawala`, ex, ey - 80);
      }
    }
  }
  drawHud(ctx, world, w, h, t);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world, w, h, t);
  if (world.screen === SCREEN_OVER) drawEnd(ctx, world, w, h, false);
  if (world.screen === SCREEN_WIN) drawEnd(ctx, world, w, h, true);
}
