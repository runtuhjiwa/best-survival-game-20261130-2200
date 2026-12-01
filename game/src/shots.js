// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of seconds, steered by a small
// autopilot, so the frame is what a real game looks like and the same seed always
// gives the same frame. The play pilot gathers, builds a campfire and eats; the end
// pilot is careless — it never eats and walks toward the wolves — so it is caught.
import { CYCLE, DAY_LENGTH, PLAYER } from './config.js';
import { isNight, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 95;
const END_LIMIT_SECONDS = 620;
const STEP = 1 / 30;

function nearest(state, list, maxD) {
  const p = state.player;
  let best = null;
  let bestD = maxD;
  for (const thing of list) {
    const d = Math.hypot(thing.x - p.x, thing.y - p.y);
    if (d < bestD) { bestD = d; best = thing; }
  }
  return best;
}

function pilotInput(state, careful) {
  const p = state.player;
  const input = { moveX: 0, moveY: 0, clicked: false, clickWorldX: 0, clickWorldY: 0, pressed: new Set() };
  const wolf = nearest(state, state.wolves, 9999);
  if (wolf && careful) {
    // Run from the nearest wolf, toward the closest campfire when there is one.
    const fire = nearest(state, state.fires, 9999);
    const tx = fire ? fire.x : p.x + (p.x - wolf.x);
    const ty = fire ? fire.y : p.y + (p.y - wolf.y);
    const d = Math.hypot(tx - p.x, ty - p.y) || 1;
    input.moveX = (tx - p.x) / d;
    input.moveY = (ty - p.y) / d;
    if (Math.hypot(wolf.x - p.x, wolf.y - p.y) < PLAYER.reach + 20) {
      input.clicked = true;
      input.clickWorldX = wolf.x;
      input.clickWorldY = wolf.y;
    }
    return input;
  }
  if (wolf && !careful) {
    // The careless pilot walks straight at the wolves.
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y) || 1;
    input.moveX = (wolf.x - p.x) / d;
    input.moveY = (wolf.y - p.y) / d;
    return input;
  }
  if (careful && p.hunger < 45 && p.berries > 0) input.pressed.add('eat');
  if (careful && p.wood >= 3 && p.stone >= 2 && state.fires.length === 0) input.pressed.add('build');
  if (careful && p.wood >= 2 && !p.torch && state.elapsed > 40) input.pressed.add('torch');
  // Head for the nearest thing worth gathering.
  let target = nearest(state, state.trees, 9999);
  let kind = 'tree';
  const rock = nearest(state, state.rocks, target ? Math.hypot(target.x - p.x, target.y - p.y) : 9999);
  if (rock) { target = rock; kind = 'rock'; }
  const bush = state.bushes.find((b) => b.berries > 0);
  if (bush && (!target || Math.hypot(bush.x - p.x, bush.y - p.y) < Math.hypot(target.x - p.x, target.y - p.y))) {
    target = bush;
    kind = 'bush';
  }
  if (!target) return input;
  const d = Math.hypot(target.x - p.x, target.y - p.y);
  if (d < PLAYER.reach * 0.7) {
    input.clicked = true;
    input.clickWorldX = target.x;
    input.clickWorldY = target.y;
  } else {
    input.moveX = (target.x - p.x) / d;
    input.moveY = (target.y - p.y) / d;
  }
  return input;
}

// Set `state` to the named scene (start, play or end; any other name is start) and
// return the screen to draw over it.
export function stageShot(name, state, seed) {
  resetWorld(state, seed);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(state, { moveX: 0, moveY: 0, clicked: false, pressed: new Set() }, STEP);
    }
    return SCREEN_TITLE;
  }
  const careful = name === 'play';
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (stepWorld(state, pilotInput(state, careful), STEP) !== 0) break;
  }
  if (name === 'end' && !state.over) {
    // The careless pilot should always die before the limit; if it somehow has not,
    // keep walking into the night until it does, so the end frame is a real game over.
    for (let i = 0; i < 900 / STEP && !state.over; i += 1) {
      stepWorld(state, pilotInput(state, false), STEP);
    }
  }
  return state.over ? SCREEN_OVER : SCREEN_PLAY;
}

export { CYCLE, DAY_LENGTH, isNight };
