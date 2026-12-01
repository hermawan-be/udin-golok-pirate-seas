// Keyboard + mouse input: held keys, aim point in world space, and edge-triggered actions.
import { KEYS } from './config.js';

export function createInput(canvas) {
  const input = {
    held: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    // Edge-triggered flags, consumed by the game loop each step.
    pressedFire: false,
    pressedDock: false,
    pressedStart: false,
    pressedRestart: false,
    pressedMute: false,
    // Aim in screen pixels; main.js converts it to world space.
    aimScreenX: 0,
    aimScreenY: 0,
  };

  function isKey(list, code) {
    return list.indexOf(code) !== -1;
  }

  window.addEventListener('keydown', (event) => {
    if (isKey(KEYS.fire, event.code)) {
      if (!event.repeat) input.pressedFire = true;
      event.preventDefault();
    }
    if (isKey(KEYS.dock, event.code) && !event.repeat) input.pressedDock = true;
    if (isKey(KEYS.start, event.code) && !event.repeat) input.pressedStart = true;
    if (isKey(KEYS.restart, event.code) && !event.repeat) input.pressedRestart = true;
    if (isKey(KEYS.mute, event.code) && !event.repeat) input.pressedMute = true;
    input.held.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(event.code) !== -1) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.aimScreenX = input.mouseX;
    input.aimScreenY = input.mouseY;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    if (event.button === 0) input.pressedFire = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.aimScreenX = input.mouseX;
    input.aimScreenY = input.mouseY;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  input.axis = function axis(neg, pos) {
    const n = neg.some((c) => input.held.has(c)) ? 1 : 0;
    const p = pos.some((c) => input.held.has(c)) ? 1 : 0;
    return p - n;
  };

  input.consume = function consume() {
    input.pressedFire = false;
    input.pressedDock = false;
    input.pressedStart = false;
    input.pressedRestart = false;
    input.pressedMute = false;
  };

  return input;
}
