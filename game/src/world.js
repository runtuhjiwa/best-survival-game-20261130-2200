// EMBERFALL's world: one island, grown from a seed, and every rule that plays on it.
// The player gathers wood, stone and berries, builds campfires, crafts a torch, and
// survives the wolves that come out after dark. Hunger falls; at zero, health falls.
import { BERRY_FOOD, BUSH, COST, COUNTS, CYCLE, DAY_LENGTH, MAX_FIRES, NIGHT_LENGTH, PALETTE, PLAYER, ROCK, SCORE, TREE, WOLF, WORLD } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_OVER = 1;

const POND = { x: 1760, y: 420, rx: 260, ry: 150 };

function farFromPond(x, y, margin) {
  const dx = (x - POND.x) / (POND.rx + margin);
  const dy = (y - POND.y) / (POND.ry + margin);
  return dx * dx + dy * dy > 1;
}

function scatter(rng, count, margin, minGap, placed) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 40) {
    guard += 1;
    const x = rng.range(90, WORLD.width - 90);
    const y = rng.range(90, WORLD.height - 90);
    if (!farFromPond(x, y, margin)) continue;
    let clear = true;
    for (const other of placed) {
      if (Math.hypot(x - other.x, y - other.y) < minGap) { clear = false; break; }
    }
    if (!clear) continue;
    const spot = { x, y };
    spots.push(spot);
    placed.push(spot);
  }
  return spots;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const state = {
    seed,
    rng,
    time: 0, // seconds into the current day/night cycle
    day: 1,
    nightCount: 0, // nights survived so far (wolves grow with this)
    elapsed: 0,
    score: 0,
    gathered: 0,
    kills: 0,
    over: false,
    overReason: '',
    message: '',
    messageTime: 0,
    player: {
      x: WORLD.width / 2, y: WORLD.height / 2 + 260,
      hp: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
      wood: 0, stone: 0, berries: 2,
      torch: false, facing: 1, moving: false,
      swing: 0, swingCooldown: 0, hurt: 0,
    },
    trees: [], rocks: [], bushes: [], flowers: [], tufts: [],
    fires: [], wolves: [], particles: [], floats: [],
    wolvesSpawnedTonight: 0,
  };
  const placed = [];
  state.trees = scatter(rng, COUNTS.trees, 60, 46, placed).map((spot) => ({
    ...spot, kind: rng.next() < 0.6 ? 'pine' : 'oak', hits: TREE.hits, sway: rng.range(0, 6.28),
  }));
  state.rocks = scatter(rng, COUNTS.rocks, 40, 60, placed).map((spot) => ({
    ...spot, hits: ROCK.hits, size: rng.range(15, 24),
  }));
  state.bushes = scatter(rng, COUNTS.bushes, 40, 70, placed).map((spot) => ({
    ...spot, berries: BUSH.berries, regrow: 0,
  }));
  state.flowers = scatter(rng, COUNTS.flowers, 30, 26, placed).map((spot) => ({
    ...spot, color: rng.pick(['#e8a2b4', '#f2d06b', '#c9a2e8', '#f2f2f2']),
  }));
  state.tufts = scatter(rng, COUNTS.tufts, 20, 18, placed).map((spot) => ({
    ...spot, lean: rng.range(-0.4, 0.4),
  }));
  return state;
}

export function resetWorld(state, seed) {
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((key) => { state[key] = fresh[key]; });
}

export function isNight(state) {
  return state.time >= DAY_LENGTH;
}

export function daylight(state) {
  // 1 at noon, 0 at midnight; dusk and dawn pass through a warm middle.
  if (!isNight(state)) {
    const t = state.time / DAY_LENGTH;
    return 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t));
  }
  const t = (state.time - DAY_LENGTH) / NIGHT_LENGTH;
  return 0.12 + 0.18 * Math.sin(Math.PI * Math.min(1, t));
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffffff', life: 1.1 });
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + state.elapsed;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * 60, vy: Math.sin(angle) * 60 - 30,
      life: 0.55, color,
    });
  }
}

function nearestInteractable(state, wx, wy) {
  const p = state.player;
  const px = p.x, py = p.y;
  let best = null;
  let bestD = PLAYER.reach + 40;
  const consider = (thing, kind, x, y, radius) => {
    const d = Math.hypot(wx - x, wy - y) + Math.hypot(px - x, py - y) * 0.15;
    if (d < bestD + radius && Math.hypot(px - x, py - y) < PLAYER.reach + radius) {
      bestD = d;
      best = { thing, kind, x, y };
    }
  };
  for (const wolf of state.wolves) consider(wolf, 'wolf', wolf.x, wolf.y, WOLF.radius);
  for (const tree of state.trees) consider(tree, 'tree', tree.x, tree.y + 8, 16);
  for (const rock of state.rocks) consider(rock, 'rock', rock.x, rock.y, rock.size);
  for (const bush of state.bushes) {
    if (bush.berries > 0) consider(bush, 'bush', bush.x, bush.y, 14);
  }
  return best;
}

function swingAt(state, wx, wy) {
  const p = state.player;
  if (p.swingCooldown > 0) return;
  p.swing = PLAYER.swingTime;
  p.swingCooldown = PLAYER.swingCooldown;
  p.facing = wx >= p.x ? 1 : -1;
  const target = nearestInteractable(state, wx, wy);
  if (!target) return;
  const { thing, kind, x, y } = target;
  if (kind === 'tree') {
    thing.hits -= 1;
    p.wood += TREE.woodPerHit;
    state.score += SCORE.perWood * TREE.woodPerHit;
    state.gathered += TREE.woodPerHit;
    burst(state, x, y - 20, '#8a6b48', 6);
    addFloat(state, x, y - 44, `+${TREE.woodPerHit} wood`, '#ffd23c');
    if (thing.hits <= 0) {
      state.trees.splice(state.trees.indexOf(thing), 1);
      burst(state, x, y - 10, '#5d8a4a', 12);
    }
  } else if (kind === 'rock') {
    thing.hits -= 1;
    p.stone += ROCK.stonePerHit;
    state.score += SCORE.perStone;
    state.gathered += ROCK.stonePerHit;
    burst(state, x, y - 8, '#b9b9c0', 6);
    addFloat(state, x, y - 30, `+${ROCK.stonePerHit} stone`, '#d8d8de');
    if (thing.hits <= 0) state.rocks.splice(state.rocks.indexOf(thing), 1);
  } else if (kind === 'bush') {
    const got = thing.berries;
    thing.berries = 0;
    thing.regrow = BUSH.regrow;
    p.berries += got;
    state.score += SCORE.perBerry * got;
    state.gathered += got;
    burst(state, x, y - 6, PALETTE.berry, 8);
    addFloat(state, x, y - 30, `+${got} berries`, '#ff8fab');
  } else if (kind === 'wolf') {
    thing.hp -= 1;
    burst(state, x, y - 8, '#e5484d', 8);
    if (thing.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(thing), 1);
      state.kills += 1;
      state.score += SCORE.perWolf;
      addFloat(state, x, y - 30, 'Wolf driven off! +25', '#ffd23c');
      burst(state, x, y, '#ffd23c', 10);
    }
  }
}

function buildCampfire(state) {
  const p = state.player;
  if (state.fires.length >= MAX_FIRES) {
    state.message = 'No more room for campfires — three is the most.';
  } else if (p.wood < COST.campfire.wood || p.stone < COST.campfire.stone) {
    state.message = `A campfire needs ${COST.campfire.wood} wood and ${COST.campfire.stone} stone.`;
  } else {
    p.wood -= COST.campfire.wood;
    p.stone -= COST.campfire.stone;
    state.fires.push({ x: p.x + p.facing * 34, y: p.y + 22, flicker: 0 });
    state.score += SCORE.perFire;
    state.message = 'Campfire built — its light keeps the wolves back.';
    burst(state, p.x + p.facing * 34, p.y + 10, PALETTE.fire, 14);
  }
  state.messageTime = 2.5;
}

function craftTorch(state) {
  const p = state.player;
  if (p.torch) {
    state.message = 'You already carry a torch.';
  } else if (p.wood < COST.torch.wood) {
    state.message = `A torch needs ${COST.torch.wood} wood.`;
  } else {
    p.wood -= COST.torch.wood;
    p.torch = true;
    state.message = 'Torch lit — wolves keep their distance now.';
    burst(state, p.x, p.y - 20, PALETTE.fireCore, 10);
  }
  state.messageTime = 2.5;
}

function eatBerry(state) {
  const p = state.player;
  if (p.berries <= 0) {
    state.message = 'No berries — pick some from a bush.';
  } else if (p.hunger >= PLAYER.maxHunger) {
    state.message = 'Already full.';
  } else {
    p.berries -= 1;
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + BERRY_FOOD);
    state.message = 'Ate a berry. Sweet and a little sour.';
    addFloat(state, p.x, p.y - 40, `+${BERRY_FOOD} hunger`, '#ff8fab');
  }
  state.messageTime = 2.5;
}

function spawnWolf(state) {
  const side = Math.floor(state.rng.next() * 4);
  const p = state.player;
  let x = p.x, y = p.y;
  if (side === 0) { x = p.x - 620; y = p.y + (state.rng.next() - 0.5) * 500; }
  if (side === 1) { x = p.x + 620; y = p.y + (state.rng.next() - 0.5) * 500; }
  if (side === 2) { y = p.y - 620; x = p.x + (state.rng.next() - 0.5) * 500; }
  if (side === 3) { y = p.y + 620; x = p.x + (state.rng.next() - 0.5) * 500; }
  x = Math.max(60, Math.min(WORLD.width - 60, x));
  y = Math.max(60, Math.min(WORLD.height - 60, y));
  state.wolves.push({ x, y, hp: WOLF.health, bite: 0, howl: 0.6 });
}

function nearFire(state, x, y, radius) {
  for (const fire of state.fires) {
    if (Math.hypot(x - fire.x, y - fire.y) < radius) return true;
  }
  return false;
}

// One fixed step of the simulation. `input` carries moveX/moveY (-1..1), an optional
// click in world coordinates, and edge-triggered keys (build/torch/eat).
// Returns EVENT_OVER when the run just ended.
export function stepWorld(state, input, dt) {
  if (state.over) return 0;
  const p = state.player;
  state.elapsed += dt;
  state.time += dt;
  state.score += SCORE.perSecond * dt;
  if (state.time >= CYCLE) {
    state.time -= CYCLE;
    state.day += 1;
    state.wolvesSpawnedTonight = 0;
  }
  const night = isNight(state);

  // Movement, kept on the island and out of the pond.
  p.moving = input.moveX !== 0 || input.moveY !== 0;
  if (p.moving) {
    p.facing = input.moveX !== 0 ? Math.sign(input.moveX) : p.facing;
    const nx = p.x + input.moveX * PLAYER.speed * dt;
    const ny = p.y + input.moveY * PLAYER.speed * dt;
    const inPond = ((nx - POND.x) / POND.rx) ** 2 + ((ny - POND.y) / POND.ry) ** 2 < 1;
    if (!inPond) {
      p.x = Math.max(30, Math.min(WORLD.width - 30, nx));
      p.y = Math.max(30, Math.min(WORLD.height - 30, ny));
    }
  }

  // Hunger, slower by a campfire; starvation eats health.
  const byFire = nearFire(state, p.x, p.y, 170);
  p.hunger -= (night && byFire ? PLAYER.hungerDrainByFire : PLAYER.hungerDrain) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.hp -= PLAYER.starveDamage * dt;
    if (p.hp <= 0) {
      p.hp = 0;
      state.over = true;
      state.overReason = 'hunger';
      return EVENT_OVER;
    }
  }
  if (p.hurt > 0) p.hurt -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.swingCooldown > 0) p.swingCooldown -= dt;
  if (state.messageTime > 0) state.messageTime -= dt;

  // Actions.
  if (input.clicked) swingAt(state, input.clickWorldX, input.clickWorldY);
  if (input.pressed && input.pressed.has('build')) buildCampfire(state);
  if (input.pressed && input.pressed.has('torch')) craftTorch(state);
  if (input.pressed && input.pressed.has('eat')) eatBerry(state);

  // Berry bushes regrow.
  for (const bush of state.bushes) {
    if (bush.berries === 0) {
      bush.regrow -= dt;
      if (bush.regrow <= 0) bush.berries = BUSH.berries;
    }
  }

  // Wolves: they arrive after dark, hunt the player, and will not step into firelight.
  const wanted = night ? WOLF.spawnPerNight + Math.min(3, state.nightCount) : 0;
  if (night && state.wolvesSpawnedTonight < wanted) {
    spawnWolf(state);
    state.wolvesSpawnedTonight += 1;
  }
  if (!night && state.wolves.length > 0 && state.time > 2) {
    state.wolves.length = 0; // dawn scatters the pack
  }
  for (const wolf of state.wolves) {
    if (wolf.howl > 0) wolf.howl -= dt;
    if (wolf.bite > 0) wolf.bite -= dt;
    const dx = p.x - wolf.x;
    const dy = p.y - wolf.y;
    const d = Math.hypot(dx, dy) || 1;
    const fireNear = nearFire(state, wolf.x, wolf.y, WOLF.fireKeepOut);
    const torchNear = p.torch && d < WOLF.torchKeepOut;
    if (fireNear || torchNear) {
      // Back away from the light instead of closing in.
      wolf.x -= (dx / d) * WOLF.speed * 0.7 * dt;
      wolf.y -= (dy / d) * WOLF.speed * 0.7 * dt;
    } else {
      wolf.x += (dx / d) * WOLF.speed * dt;
      wolf.y += (dy / d) * WOLF.speed * dt;
      if (d < PLAYER.radius + WOLF.radius + 4 && wolf.bite <= 0) {
        wolf.bite = WOLF.biteCooldown;
        p.hp -= WOLF.bite;
        p.hurt = 0.5;
        burst(state, p.x, p.y - 10, '#e5484d', 8);
        addFloat(state, p.x, p.y - 44, `-${WOLF.bite} health`, '#ff6b6b');
        if (p.hp <= 0) {
          p.hp = 0;
          state.over = true;
          state.overReason = 'wolves';
          return EVENT_OVER;
        }
      }
    }
  }
  if (night && state.wolves.length === 0 && state.wolvesSpawnedTonight > 0) {
    state.nightCount = Math.max(state.nightCount, state.day - 1);
  }

  // Campfire flicker, particles and floating text age out.
  for (const fire of state.fires) fire.flicker += dt * 9;
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 120 * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floats.length - 1; i >= 0; i -= 1) {
    const fl = state.floats[i];
    fl.y -= 26 * dt;
    fl.life -= dt;
    if (fl.life <= 0) state.floats.splice(i, 1);
  }
  return 0;
}

export { POND };
