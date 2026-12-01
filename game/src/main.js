// EMBERFALL boot: opens the canvas, runs the loop, and stages a screenshot scene
// when the page is opened with ?shot=start|play|end. In shot mode the scene is
// simulated synchronously, one frame is drawn, and window.__shotReady is set so a
// screenshot tool knows the frame is final.
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, cameraFor } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const state = createWorld(seed);
const input = createInput(canvas);
let screen = SCREEN_TITLE;
let last = performance.now();
let shotDone = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === SCREEN_TITLE) {
    input.poll();
    if (input.clicked || input.pressed.size > 0) {
      screen = SCREEN_PLAY;
    }
    // The title screen still shows the world breathing behind it.
    stepWorld(state, { moveX: 0, moveY: 0, clicked: false, pressed: new Set() }, dt);
    input.endFrame();
  } else if (screen === SCREEN_PLAY) {
    input.poll();
    const cam = cameraFor(state);
    const worldInput = {
      moveX: input.moveX,
      moveY: input.moveY,
      clicked: input.clicked,
      clickWorldX: cam.x + input.clickX,
      clickWorldY: cam.y + input.clickY,
      pressed: input.pressed,
    };
    if (stepWorld(state, worldInput, dt) !== 0) screen = SCREEN_OVER;
    if (input.pressed.has('restart')) {
      resetWorld(state, seed);
      screen = SCREEN_TITLE;
    }
    input.endFrame();
  } else if (screen === SCREEN_OVER) {
    input.poll();
    if (input.pressed.has('restart') || input.clicked) {
      resetWorld(state, seed);
      screen = SCREEN_TITLE;
    }
    input.endFrame();
  }
  draw(ctx, state, screen);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage the scene now, draw one frame, and stop.
  screen = stageShot(shotName, state, seed);
  draw(ctx, state, screen);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
