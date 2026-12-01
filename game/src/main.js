// Udin Golok — Pirate Seas: boot, game loop, screens and screenshot mode.
// Opens ?shot=cover|crew|enemy|cannon to stage a frozen scene for screenshots.
import { VIEW, KEYS, SHIP } from './config.js';
import { createWorld, resetWorld, stepWorld, playerFire, tradeAtPort, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN, STEP } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(20261130);

let shotAim = null;
let shotMode = false;

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function aimWorld() {
  // In a staged screenshot the aim is fixed (or null: no arc at all).
  if (shotMode) return shotAim;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const p = world.player;
  const camX = Math.max(0, Math.min(2600 - w, p.x - w / 2));
  const camY = Math.max(0, Math.min(1800 - h, p.y - h / 2));
  return { x: camX + input.aimScreenX, y: camY + input.aimScreenY };
}

function announce(text) {
  if (status) status.textContent = text;
}

function startGame() {
  resetWorld(world, (Math.random() * 1e9) | 0);
  world.screen = SCREEN_PLAY;
  addMessageSafe('Berlayar! Cari musuh, jarah kargo, kumpulkan 500 emas.');
  announce('Game dimulai. Berlayarlah dan lawan kapal musuh.');
}

function addMessageSafe(text) {
  world.messages.push({ text, t: 0 });
  if (world.messages.length > 4) world.messages.shift();
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const w = window.innerWidth;
  const h = window.innerHeight;

  if (!world.frozen) {
    if (world.screen === SCREEN_TITLE && (input.pressedStart || input.mouseDown)) {
      audio.ensure();
      startGame();
    } else if ((world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) && input.pressedRestart) {
      startGame();
    }
    if (input.pressedMute) {
      audio.muted = !audio.muted;
    }
    if (world.screen === SCREEN_PLAY) {
      const steer = input.axis(KEYS.left, KEYS.right);
      const sail = input.axis(KEYS.down, KEYS.up);
      if (input.pressedDock && world.nearPort) tradeAtPort(world);
      if (input.pressedFire || input.mouseDown) {
        const aim = aimWorld();
        playerFire(world, aim.x, aim.y, audio);
      }
      acc += dt;
      while (acc >= STEP) {
        stepWorld(world, STEP, steer, sail, aimWorld(), audio);
        acc -= STEP;
      }
      if (world.screen === SCREEN_PLAY && Math.random() < dt * 0.05) audio.creak();
    }
  }
  input.consume();

  renderGame(ctx, world, w, h, world.screen === SCREEN_PLAY ? aimWorld() : null);
  requestAnimationFrame(frame);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    shotMode = true;
    const staged = stageShot(shot, world);
    shotAim = staged.aim;
    // Size the viewport for screenshots: 1280x720 is the capture size.
    announce(`Screenshot scene: ${shot}`);
  }
  requestAnimationFrame(frame);
}

boot();
