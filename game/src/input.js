// Keyboard and mouse, read by the loop as one plain object each frame.
// Clicks are reported in canvas pixels; the loop turns them into world points.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    clickX: 0,
    clickY: 0,
    clicked: false, // set true for one frame when the mouse is pressed
    mouseX: 0,
    mouseY: 0,
    pressed: new Set(), // keys pressed this frame (edge-triggered)
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyB: 'build', KeyT: 'torch', KeyF: 'eat', KeyR: 'restart',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      if (!keys.has(action)) input.pressed.add(action);
      keys.add(action);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(KEYMAP[event.code]);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseX = input.clickX;
    input.mouseY = input.clickY;
    input.clicked = true;
    event.preventDefault();
  });

  input.poll = () => {
    input.moveX = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.moveY = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    const length = Math.hypot(input.moveX, input.moveY) || 1;
    input.moveX /= length;
    input.moveY /= length;
  };
  input.endFrame = () => {
    input.clicked = false;
    input.pressed.clear();
  };
  return input;
}
