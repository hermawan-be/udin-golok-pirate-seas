// Udin Golok — Pirate Seas: the world state and one simulation step.
// The player sails a charted sea, fights three enemy ships, plunders cargo
// and docks at ports to trade. Wind pushes the ship: sailing with it is fast,
// beating against it is slow, so the wind decides every route.
import { WORLD, SHIP, WIND, ENEMY, ECONOMY } from './config.js';
import { makeRng, range, clamp, lerp, angleDelta, dist } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const STEP = 1 / 60;

function makeIslands(rng) {
  const spots = [
    { x: 420, y: 340, r: 110, name: 'P. Karang' },
    { x: 2050, y: 300, r: 130, name: 'P. Tengkorak' },
    { x: 350, y: 1350, r: 120, name: 'P. Kelapa' },
    { x: 2150, y: 1420, r: 140, name: 'P. Emas' },
    { x: 1300, y: 900, r: 90, name: 'Karang Tajam' },
    { x: 950, y: 420, r: 70, name: 'Batu Apung' },
  ];
  return spots.map((s) => ({
    ...s,
    palms: Math.floor(range(rng, 3, 7)),
    seed: rng(),
  }));
}

function makePorts() {
  return [
    { x: 560, y: 560, name: 'Pelabuhan Udin', r: 90 },
    { x: 1980, y: 1250, name: 'Pelabuhan Golok', r: 90 },
  ];
}

function makeEnemy(kind, x, y, angle) {
  return {
    kind: kind.name,
    name: kind.name,
    x, y, angle,
    speed: 0,
    hull: kind.hull,
    hullMax: kind.hull,
    maxSpeed: kind.speed,
    guns: kind.guns,
    bounty: kind.bounty,
    sail: kind.sail,
    flag: kind.flag,
    reload: range(Math.random, 1, 2),
    patrol: Math.random() * Math.PI * 2,
    patrolTimer: 0,
    alive: true,
    sinking: 0,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed || 20261130);
  const world = {
    seed: seed || 20261130,
    time: 0,
    screen: SCREEN_TITLE,
    wind: { angle: -Math.PI / 4, strength: 0.6, timer: 0 },
    player: {
      x: 1300, y: 1050, angle: -Math.PI / 2, speed: 0,
      hull: SHIP.hullMax, crew: ECONOMY.startCrew,
      gold: ECONOMY.startGold,
      cargo: { rum: ECONOMY.startRum, spice: ECONOMY.startSpice },
      reload: 0, sail: 1, wake: [],
    },
    enemies: [],
    balls: [],
    splashes: [],
    pickups: [],
    islands: makeIslands(rng),
    ports: makePorts(),
    messages: [],
    score: 0,
    kills: 0,
    shotsFired: 0,
    hits: 0,
    best: 0,
    panelFocus: null,
    frozen: false,
    nearPort: null,
  };
  resetWorld(world, world.seed);
  return world;
}

export function resetWorld(world, seed) {
  const rng = makeRng(seed || world.seed);
  world.time = 0;
  world.screen = SCREEN_TITLE;
  world.wind = { angle: -Math.PI / 4, strength: 0.6, timer: 0 };
  world.player = {
    x: 1300, y: 1050, angle: -Math.PI / 2, speed: 0,
    hull: SHIP.hullMax, crew: ECONOMY.startCrew,
    gold: ECONOMY.startGold,
    cargo: { rum: ECONOMY.startRum, spice: ECONOMY.startSpice },
    reload: 0, sail: 1, wake: [],
  };
  world.enemies = [
    makeEnemy(ENEMY.kinds[0], 1850, 700, Math.PI * 0.75),
    makeEnemy(ENEMY.kinds[1], 700, 700, Math.PI * 0.25),
    makeEnemy(ENEMY.kinds[2], 1500, 1500, -Math.PI * 0.5),
  ];
  world.balls = [];
  world.splashes = [];
  world.pickups = [];
  for (let i = 0; i < 6; i += 1) {
    world.pickups.push({
      x: range(rng, 300, WORLD.width - 300),
      y: range(rng, 300, WORLD.height - 300),
      kind: i % 2 === 0 ? 'rum' : 'spice',
      bob: rng() * Math.PI * 2,
    });
  }
  world.messages = [];
  world.score = 0;
  world.kills = 0;
  world.shotsFired = 0;
  world.hits = 0;
  world.panelFocus = null;
  world.nearPort = null;
}

export function addMessage(world, text) {
  world.messages.push({ text, t: 0 });
  if (world.messages.length > 4) world.messages.shift();
}

/** Wind factor for a heading: 1 = dead downwind, ~0.45 = straight into the wind. */
export function windFactor(heading, wind) {
  const d = Math.abs(angleDelta(heading, wind.angle));
  const withWind = Math.cos(d); // 1 downwind, -1 headwind
  return clamp(0.72 + 0.38 * withWind * wind.strength, 0.42, 1.12);
}

function collideIslands(world, ship, radius) {
  for (const island of world.islands) {
    const d = dist(ship.x, ship.y, island.x, island.y);
    const min = island.r + radius;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      ship.x += (ship.x - island.x) * push;
      ship.y += (ship.y - island.y) * push;
      ship.speed *= 0.55;
      return island;
    }
  }
  return null;
}

function fireBroadside(world, ship, targetX, targetY, isPlayer) {
  const guns = isPlayer ? Math.max(2, Math.min(6, 2 + Math.floor(ship.crew / 6))) : ship.guns;
  const side = angleDelta(ship.angle, Math.atan2(targetY - ship.y, targetX - ship.x)) > 0 ? 1 : -1;
  const baseAngle = ship.angle + (side * Math.PI) / 2;
  for (let i = 0; i < guns; i += 1) {
    const spread = (i - (guns - 1) / 2) * 0.07;
    const along = (i - (guns - 1) / 2) * 14;
    const sx = ship.x + Math.cos(ship.angle) * along + Math.cos(baseAngle) * 14;
    const sy = ship.y + Math.sin(ship.angle) * along + Math.sin(baseAngle) * 14;
    const aim = Math.atan2(targetY - sy, targetX - sx) + spread;
    const flight = clamp(dist(sx, sy, targetX, targetY) / SHIP.ballSpeed, 0.35, SHIP.ballFlight);
    world.balls.push({
      x: sx, y: sy, z: 0,
      vx: Math.cos(aim) * SHIP.ballSpeed,
      vy: Math.sin(aim) * SHIP.ballSpeed,
      t: 0, flight, fromPlayer: isPlayer,
      targetX, targetY,
    });
  }
  return guns;
}

export function playerFire(world, targetX, targetY, audio) {
  const p = world.player;
  if (p.reload > 0 || world.screen !== SCREEN_PLAY) return false;
  p.reload = SHIP.cannonReload;
  const guns = fireBroadside(world, p, targetX, targetY, true);
  world.shotsFired += guns;
  if (audio) audio.cannon();
  return true;
}

function enemyFire(world, enemy, audio) {
  if (enemy.reload > 0) return;
  enemy.reload = ENEMY.fireReload;
  fireBroadside(world, enemy, world.player.x, world.player.y, false);
  if (audio) audio.cannon();
}

function damageEnemy(world, enemy, dmg, audio) {
  enemy.hull -= dmg;
  world.hits += 1;
  world.score += 5;
  if (audio) audio.hit();
  if (enemy.hull <= 0 && enemy.alive) {
    enemy.alive = false;
    enemy.sinking = 2.5;
    world.kills += 1;
    world.score += enemy.bounty;
    world.player.gold += enemy.bounty;
    world.player.cargo.rum += 2;
    addMessage(world, `${enemy.name} karam! +${enemy.bounty} emas, +2 rum`);
    if (audio) audio.coin();
    if (world.kills >= ENEMY.count) {
      world.screen = SCREEN_WIN;
      world.best = Math.max(world.best, world.score);
    }
  }
}

function damagePlayer(world, dmg, audio) {
  const p = world.player;
  p.hull -= dmg;
  p.crew = Math.max(0, p.crew - (Math.random() < 0.35 ? 1 : 0));
  if (audio) audio.hit();
  addMessage(world, `Kapal kena meriam! Lambung -${dmg}`);
  if (p.hull <= 0) {
    p.hull = 0;
    world.screen = SCREEN_OVER;
    world.best = Math.max(world.best, world.score);
  }
}

function stepBalls(world, dt, audio) {
  for (const ball of world.balls) {
    ball.t += dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    // Parabolic arc: rises, then falls back to the water.
    const k = ball.t / ball.flight;
    ball.z = 46 * 4 * k * (1 - k);
    if (ball.t >= ball.flight) {
      ball.dead = true;
      world.splashes.push({ x: ball.x, y: ball.y, t: 0, big: ball.fromPlayer });
      if (audio) audio.splash();
      const target = ball.fromPlayer ? null : world.player;
      if (ball.fromPlayer) {
        for (const e of world.enemies) {
          if (e.alive && dist(ball.x, ball.y, e.x, e.y) < 34) damageEnemy(world, e, 12, audio);
        }
      } else if (target && dist(ball.x, ball.y, target.x, target.y) < 34) {
        damagePlayer(world, 8, audio);
      }
    }
  }
  world.balls = world.balls.filter((b) => !b.dead);
  for (const s of world.splashes) s.t += dt;
  world.splashes = world.splashes.filter((s) => s.t < 0.9);
}

function stepEnemies(world, dt, audio) {
  const p = world.player;
  for (const e of world.enemies) {
    if (!e.alive) {
      if (e.sinking > 0) e.sinking -= dt;
      continue;
    }
    e.reload = Math.max(0, e.reload - dt);
    const d = dist(e.x, e.y, p.x, p.y);
    let wantAngle = e.patrol;
    let wantSpeed = e.maxSpeed * 0.55;
    if (d < ENEMY.aggroRange) {
      // Chase, but keep a firing distance: circle the player at cannon range.
      const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);
      wantAngle = d > ENEMY.fireRange + 60 ? toPlayer : toPlayer + Math.PI / 2.4;
      wantSpeed = e.maxSpeed;
      if (d < ENEMY.fireRange && Math.abs(angleDelta(e.angle, toPlayer)) > 1.1) {
        enemyFire(world, e, audio);
      }
    } else {
      e.patrolTimer -= dt;
      if (e.patrolTimer <= 0) {
        e.patrolTimer = range(Math.random, 4, 9);
        e.patrol += range(Math.random, -1.2, 1.2);
      }
    }
    e.angle += clamp(angleDelta(e.angle, wantAngle), -1.4 * dt, 1.4 * dt);
    e.speed = lerp(e.speed, wantSpeed, dt * 0.8);
    e.x += Math.cos(e.angle) * e.speed * dt;
    e.y += Math.sin(e.angle) * e.speed * dt;
    e.x = clamp(e.x, 60, WORLD.width - 60);
    e.y = clamp(e.y, 60, WORLD.height - 60);
    collideIslands(world, e, 26);
  }
}

function stepPlayer(world, dt, steer, sail, audio) {
  const p = world.player;
  p.reload = Math.max(0, p.reload - dt);
  p.angle += steer * SHIP.turnRate * dt * (0.5 + Math.abs(p.speed) / SHIP.maxSpeed);
  const target = sail * SHIP.maxSpeed * windFactor(p.angle, world.wind) * (p.crew < 4 ? 0.55 : 1);
  p.speed = lerp(p.speed, target, dt * 0.9);
  p.x += Math.cos(p.angle) * p.speed * dt;
  p.y += Math.sin(p.angle) * p.speed * dt;
  p.x = clamp(p.x, 40, WORLD.width - 40);
  p.y = clamp(p.y, 40, WORLD.height - 40);
  const hit = collideIslands(world, p, 26);
  if (hit && Math.abs(p.speed) > 60) {
    addMessage(world, `Kandas di ${hit.name}! Lambung -4`);
    p.hull = Math.max(0, p.hull - 4);
    if (audio) audio.hit();
    if (p.hull <= 0) {
      world.screen = SCREEN_OVER;
      world.best = Math.max(world.best, world.score);
    }
  }
  p.wake.push({ x: p.x, y: p.y, t: 0 });
  if (p.wake.length > 40) p.wake.shift();
  for (const w of p.wake) w.t += dt;
  p.wake = p.wake.filter((w) => w.t < 1.6);
  // Pick up floating cargo.
  for (const pk of world.pickups) {
    if (dist(p.x, p.y, pk.x, pk.y) < 44) {
      pk.taken = true;
      if (pk.kind === 'rum') { p.cargo.rum += 2; addMessage(world, 'Nemu 2 barel rum mengambang!'); }
      else { p.cargo.spice += 1; addMessage(world, 'Nemu 1 peti rempah mengambang!'); }
      world.score += 10;
      if (audio) audio.coin();
    }
  }
  world.pickups = world.pickups.filter((pk) => !pk.taken);
  // Near a port?
  world.nearPort = null;
  for (const port of world.ports) {
    if (dist(p.x, p.y, port.x, port.y) < port.r + 40) world.nearPort = port;
  }
}

/** Dock trade: sell all cargo, hire crew, repair the hull. Returns a summary line. */
export function tradeAtPort(world) {
  const p = world.player;
  if (!world.nearPort) return null;
  const rumGold = p.cargo.rum * ECONOMY.rumPrice;
  const spiceGold = p.cargo.spice * ECONOMY.spicePrice;
  const earned = rumGold + spiceGold;
  let hired = 0;
  let repaired = 0;
  if (earned > 0) {
    p.gold += earned;
    world.score += earned;
    p.cargo.rum = 0;
    p.cargo.spice = 0;
  }
  while (p.crew < SHIP.crewMax && p.gold >= ECONOMY.hireCost) {
    p.gold -= ECONOMY.hireCost;
    p.crew += 1;
    hired += 1;
  }
  while (p.hull < SHIP.hullMax && p.gold >= ECONOMY.repairCost) {
    p.gold -= ECONOMY.repairCost;
    p.hull = Math.min(SHIP.hullMax, p.hull + 2);
    repaired += 2;
  }
  const line = `Dagang di ${world.nearPort.name}: jual +${earned} emas, rekrut ${hired} kru, perbaiki ${repaired} lambung`;
  addMessage(world, line);
  return line;
}

/** One fixed simulation step. `steer` -1..1, `sail` -1..1, `aim` world coords or null. */
export function stepWorld(world, dt, steer, sail, aim, audio) {
  world.time += dt;
  // Wind veers slowly; a new gust every WIND.changeEvery seconds.
  world.wind.timer -= dt;
  if (world.wind.timer <= 0) {
    world.wind.timer = WIND.changeEvery;
    world.wind.angle += range(Math.random, -0.7, 0.7);
    world.wind.strength = range(Math.random, WIND.minStrength, WIND.maxStrength);
  }
  for (const m of world.messages) m.t += dt;
  world.messages = world.messages.filter((m) => m.t < 5);
  stepPlayer(world, dt, steer, sail, audio);
  stepEnemies(world, dt, audio);
  stepBalls(world, dt, audio);
  // The sea keeps giving: a fresh floating barrel drifts in now and then,
  // so there is always a reason to keep exploring.
  world.pickupTimer = (world.pickupTimer || 0) + dt;
  if (world.pickupTimer > 22 && world.pickups.length < 6) {
    world.pickupTimer = 0;
    world.pickups.push({
      x: range(Math.random, 300, WORLD.width - 300),
      y: range(Math.random, 300, WORLD.height - 300),
      kind: Math.random() < 0.5 ? 'rum' : 'spice',
      bob: Math.random() * Math.PI * 2,
    });
  }
  if (world.player.gold >= ECONOMY.winGold && world.screen === SCREEN_PLAY) {
    world.screen = SCREEN_WIN;
    world.best = Math.max(world.best, world.score);
  }
}

export function chartCoords(x, y) {
  const col = String.fromCharCode(65 + Math.floor(x / WORLD.chartStep));
  const row = Math.floor(y / WORLD.chartStep) + 1;
  return `${col}${row}`;
}
