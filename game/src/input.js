// Keyboard + mouse, unified: SPACE and mouse-hold are the same "action"
// button; WASD/arrows and the pointer both steer the lure.
import { ensureAudio } from './audio.js';

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),       // keys pressed since last frame
    mouse: { x: 880, y: 360, down: false, clicked: false, released: false },
    actionDown: false,
    actionPressed: false,
    actionReleased: false,
  };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * canvas.width,
      y: (e.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', e => {
    const p = toGame(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', e => {
    ensureAudio();
    const p = toGame(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    if (input.mouse.down) input.mouse.released = true;
    input.mouse.down = false;
  });
  window.addEventListener('keydown', e => {
    ensureAudio();
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) {
      e.preventDefault();
    }
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', e => {
    input.keys.delete(e.key.toLowerCase());
  });
  canvas.addEventListener('touchstart', e => {
    ensureAudio();
    const p = toGame(e.touches[0]);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.down = true; input.mouse.clicked = true;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    const p = toGame(e.touches[0]);
    input.mouse.x = p.x; input.mouse.y = p.y;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', e => {
    input.mouse.released = true; input.mouse.down = false;
    e.preventDefault();
  }, { passive: false });

  input.beginFrame = () => {
    const space = input.keys.has(' ');
    input.actionDown = space || input.mouse.down;
    input.actionPressed = input.pressed.has(' ') || input.mouse.clicked;
    input.actionReleased = input.mouse.released ||
      (input.wasActionDown && !input.actionDown);
    input.wasActionDown = input.actionDown;
  };
  input.endFrame = () => {
    input.pressed.clear();
    input.mouse.clicked = false;
    input.mouse.released = false;
  };
  input.hit = (...keys) => keys.some(k => input.pressed.has(k));
  input.held = (...keys) => keys.some(k => input.keys.has(k));
  return input;
}
