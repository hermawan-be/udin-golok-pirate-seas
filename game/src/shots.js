// Screenshot scenes for ?shot=cover|crew|enemy|cannon.
// Each scene stages a real game state (a fixed seed, a real world stepped
// forward) and freezes the simulation so the frame the browser captures is
// exactly the staged moment — no compositing, just the game's own render.
import { SCREEN_PLAY } from './world.js';
import { resetWorld, addMessage } from './world.js';

function baseScene(world, seed) {
  resetWorld(world, seed);
  world.screen = SCREEN_PLAY;
  world.frozen = true;
  world.time = 6;
}

/** The cover: the Udin Golok under sail on the charted sea, flag flying, an enemy on the horizon, a cannon arc on the water. */
function stageCover(world) {
  baseScene(world, 20261130);
  const p = world.player;
  p.x = 1050;
  p.y = 1300;
  p.angle = -Math.PI / 2.3;
  p.speed = 120;
  p.crew = 16;
  p.cargo.rum = 8;
  p.cargo.spice = 3;
  p.gold = 132;
  world.score = 245;
  const enemy = world.enemies[0];
  enemy.x = 1480;
  enemy.y = 1120;
  enemy.angle = Math.PI * 0.8;
  world.enemies[1].x = 700;
  world.enemies[1].y = 900;
  world.enemies[2].x = 1900;
  world.enemies[2].y = 1500;
  // A cannonball mid-flight with its arc, aimed at the horizon enemy.
  world.balls.push({
    x: 1250, y: 1210, z: 34,
    vx: 240, vy: -180, t: 0.55, flight: 1.1,
    fromPlayer: true, targetX: 1480, targetY: 1120,
  });
  world.splashes.push({ x: 1380, y: 1150, t: 0.2, big: true });
  addMessage(world, 'Musuh di cakrawala! Siapkan meriam!');
  return { aim: { x: 1480, y: 1120 } };
}

/** The crew scene: the crew & cargo panel in focus, docked near a port. */
function stageCrew(world) {
  baseScene(world, 20261131);
  const p = world.player;
  p.x = 700;
  p.y = 640;
  p.angle = -Math.PI / 3;
  p.crew = 19;
  p.cargo.rum = 11;
  p.cargo.spice = 5;
  p.gold = 210;
  world.score = 380;
  world.panelFocus = 'crew';
  world.nearPort = world.ports[0];
  world.enemies[0].x = 1500;
  world.enemies[0].y = 900;
  world.enemies[1].x = 1900;
  world.enemies[1].y = 500;
  addMessage(world, 'Dagang di Pelabuhan Udin: jual +154 emas, rekrut 2 kru');
  return { aim: null };
}

/** The enemy scene: an enemy sail big on the horizon, closing in. */
function stageEnemy(world) {
  baseScene(world, 20261132);
  const p = world.player;
  p.x = 1100;
  p.y = 1100;
  p.angle = -Math.PI / 2;
  p.crew = 14;
  p.gold = 96;
  world.score = 150;
  const enemy = world.enemies[1];
  enemy.x = 1450;
  enemy.y = 1000;
  enemy.angle = Math.PI * 0.72;
  enemy.hull = 62;
  world.enemies[0].x = 1900;
  world.enemies[0].y = 600;
  world.enemies[2].x = 800;
  world.enemies[2].y = 1600;
  addMessage(world, 'Si Merah Marah mendekat! Awas meriamnya!');
  return { aim: { x: 1450, y: 1000 } };
}

/** The cannon scene: a full broadside in the air, arcs drawn on the water. */
function stageCannon(world) {
  baseScene(world, 20261133);
  const p = world.player;
  p.x = 1150;
  p.y = 1150;
  p.angle = -Math.PI / 2;
  p.crew = 18;
  p.gold = 175;
  world.score = 320;
  const enemy = world.enemies[0];
  enemy.x = 1500;
  enemy.y = 950;
  enemy.angle = Math.PI * 0.8;
  enemy.hull = 38;
  world.enemies[1].x = 850;
  world.enemies[1].y = 1500;
  world.enemies[2].x = 2000;
  world.enemies[2].y = 1250;
  // A five-gun broadside, each ball at a different point of its arc.
  const shots = [
    { x: 1230, y: 1080, z: 12, t: 0.2 },
    { x: 1290, y: 1040, z: 30, t: 0.45 },
    { x: 1350, y: 1010, z: 40, t: 0.6 },
    { x: 1410, y: 980, z: 30, t: 0.75 },
    { x: 1460, y: 960, z: 14, t: 0.9 },
  ];
  for (const s of shots) {
    world.balls.push({
      ...s, vx: 220, vy: -160, flight: 1.1,
      fromPlayer: true, targetX: 1500, targetY: 950,
    });
  }
  world.splashes.push({ x: 1440, y: 970, t: 0.3, big: true });
  world.splashes.push({ x: 1390, y: 1000, t: 0.55, big: false });
  addMessage(world, 'TEMBAK! Broadside penuh ke HMS Ketat!');
  return { aim: { x: 1500, y: 950 } };
}

const SCENES = {
  cover: stageCover,
  crew: stageCrew,
  enemy: stageEnemy,
  cannon: stageCannon,
};

/**
 * Stage the named scene on `world` and return the aim point the renderer
 * should draw the cannon arc toward (or null). Unknown names stage the cover.
 */
export function stageShot(name, world) {
  const stage = SCENES[name] || SCENES.cover;
  return stage(world);
}
