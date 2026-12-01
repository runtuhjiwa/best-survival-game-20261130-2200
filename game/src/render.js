// EMBERFALL's look: one canvas, drawn in layers — ground, water, plants, fires,
// creatures, the player, then night light, then the HUD and the screens.
// Nothing here loads anything; every shape is drawn from the palette in config.js.
import { CYCLE, DAY_LENGTH, NIGHT_LENGTH, PALETTE, PLAYER, VIEW, WOLF, WORLD } from './config.js';
import { daylight, isNight, POND } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, state, cam) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  // Mown patches of lighter and darker grass, fixed in the world.
  for (let i = 0; i < 90; i += 1) {
    const gx = ((i * 397) % WORLD.width) - 120;
    const gy = ((i * 211) % WORLD.height) - 80;
    if (gx < cam.x - 160 || gx > cam.x + VIEW.width + 160 || gy < cam.y - 160 || gy > cam.y + VIEW.height + 160) continue;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
    ctx.beginPath();
    ctx.ellipse(gx - cam.x, gy - cam.y, 120, 70, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pond, ringed with sand.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(POND.x - cam.x, POND.y - cam.y, POND.rx + 22, POND.ry + 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pond;
  ctx.beginPath();
  ctx.ellipse(POND.x - cam.x, POND.y - cam.y, POND.rx, POND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pondDeep;
  ctx.beginPath();
  ctx.ellipse(POND.x - cam.x, POND.y - cam.y, POND.rx * 0.55, POND.ry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dirt path from the spawn clearing to the pond.
  ctx.strokeStyle = PALETTE.dirt;
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(WORLD.width / 2 - cam.x, WORLD.height / 2 + 260 - cam.y);
  ctx.quadraticCurveTo(1500 - cam.x, 1100 - cam.y, POND.x - cam.x, POND.y + 120 - cam.y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.dirtDark;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 22]);
  ctx.beginPath();
  ctx.moveTo(WORLD.width / 2 - cam.x, WORLD.height / 2 + 260 - cam.y);
  ctx.quadraticCurveTo(1500 - cam.x, 1100 - cam.y, POND.x - cam.x, POND.y + 120 - cam.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPlants(ctx, state, cam) {
  for (const tuft of state.tufts) {
    const x = tuft.x - cam.x, y = tuft.y - cam.y;
    if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
    ctx.strokeStyle = PALETTE.grassDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + tuft.lean * 10, y - 12);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + 5 + tuft.lean * 8, y - 10);
    ctx.stroke();
  }
  for (const flower of state.flowers) {
    const x = flower.x - cam.x, y = flower.y - cam.y;
    if (x < -10 || x > VIEW.width + 10 || y < -10 || y > VIEW.height + 10) continue;
    ctx.fillStyle = flower.color;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bush of state.bushes) {
    const x = bush.x - cam.x, y = bush.y - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = PALETTE.berryBush;
    ctx.beginPath();
    ctx.arc(x - 9, y, 13, 0, Math.PI * 2);
    ctx.arc(x + 9, y, 13, 0, Math.PI * 2);
    ctx.arc(x, y - 8, 14, 0, Math.PI * 2);
    ctx.fill();
    if (bush.berries > 0) {
      ctx.fillStyle = PALETTE.berry;
      for (let b = 0; b < bush.berries; b += 1) {
        ctx.beginPath();
        ctx.arc(x - 10 + b * 9, y - 4 - (b % 2) * 7, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawTree(ctx, tree, cam, time) {
  const x = tree.x - cam.x;
  const sway = Math.sin(time * 0.7 + tree.sway) * 2;
  const y = tree.y - cam.y;
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 4, y - 8, 8, 22);
  if (tree.kind === 'pine') {
    ctx.fillStyle = PALETTE.pineDark;
    ctx.beginPath();
    ctx.moveTo(x - 24 + sway, y - 6);
    ctx.lineTo(x + sway, y - 62);
    ctx.lineTo(x + 24 + sway, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.pine;
    ctx.beginPath();
    ctx.moveTo(x - 19 + sway, y - 22);
    ctx.lineTo(x + sway, y - 72);
    ctx.lineTo(x + 19 + sway, y - 22);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.oak;
    ctx.beginPath();
    ctx.arc(x - 14 + sway, y - 26, 17, 0, Math.PI * 2);
    ctx.arc(x + 14 + sway, y - 26, 17, 0, Math.PI * 2);
    ctx.arc(x + sway, y - 40, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8a3f';
    ctx.beginPath();
    ctx.arc(x + sway, y - 34, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tree.hits < 3) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - tree.hits), x, y - 76);
  }
}

function drawRock(ctx, rock, cam) {
  const x = rock.x - cam.x, y = rock.y - cam.y;
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, rock.size + 3, rock.size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.ellipse(x, y, rock.size, rock.size * 0.6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9a9b2';
  ctx.beginPath();
  ctx.ellipse(x - rock.size * 0.3, y - rock.size * 0.22, rock.size * 0.4, rock.size * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawFire(ctx, fire, cam) {
  const x = fire.x - cam.x, y = fire.y - cam.y;
  const flick = Math.sin(fire.flicker) * 3 + Math.sin(fire.flicker * 2.7) * 2;
  ctx.fillStyle = '#5d4632';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 4);
  ctx.lineTo(x + 16, y - 2);
  ctx.moveTo(x - 16, y - 2);
  ctx.lineTo(x + 16, y + 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath();
  ctx.moveTo(x - 11, y);
  ctx.quadraticCurveTo(x - 8 + flick, y - 30, x + flick * 0.5, y - 38 - Math.abs(flick));
  ctx.quadraticCurveTo(x + 9 + flick, y - 28, x + 11, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.quadraticCurveTo(x - 4, y - 18, x, y - 24);
  ctx.quadraticCurveTo(x + 5, y - 16, x + 6, y);
  ctx.closePath();
  ctx.fill();
}

function drawWolf(ctx, wolf, cam, time) {
  const x = wolf.x - cam.x, y = wolf.y - cam.y;
  const bob = Math.sin(time * 6 + wolf.x) * 1.5;
  ctx.fillStyle = '#4a4a55';
  ctx.beginPath();
  ctx.ellipse(x, y + 2 + bob, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 16, y - 8 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 15 + bob);
  ctx.lineTo(x + 13, y - 23 + bob);
  ctx.lineTo(x + 16, y - 15 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e6e7c';
  ctx.beginPath();
  ctx.ellipse(x - 16, y + 2 + bob, 9, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(x + 19, y - 10 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (wolf.hp < WOLF.health) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 14, y - 30, 28, 5);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(x - 14, y - 30, (28 * wolf.hp) / WOLF.health, 5);
  }
}

function drawPlayer(ctx, state, cam, time) {
  const p = state.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  const walk = p.moving ? Math.sin(time * 10) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak and hood.
  ctx.fillStyle = p.hurt > 0 ? '#c94f4f' : '#3f6fb4';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 12);
  ctx.quadraticCurveTo(x - 14, y - 8, x, y - 12);
  ctx.quadraticCurveTo(x + 14, y - 8, x + 12, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4f82';
  ctx.beginPath();
  ctx.arc(x, y - 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x + p.facing * 3, y - 11, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe, mid-swing when the player just clicked.
  const swingAngle = p.swing > 0 ? (1 - p.swing / 0.28) * 1.6 : 0.3;
  ctx.save();
  ctx.translate(x + p.facing * 12, y + 2);
  ctx.rotate(p.facing * swingAngle);
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(p.facing * 14, -12);
  ctx.stroke();
  ctx.fillStyle = '#c9ccd4';
  ctx.beginPath();
  ctx.moveTo(p.facing * 14, -16);
  ctx.lineTo(p.facing * 24, -10);
  ctx.lineTo(p.facing * 14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Torch flame, held high when crafted.
  if (p.torch) {
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.arc(x - p.facing * 12, y - 22 + walk * 0.4, 5 + Math.sin(time * 9) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.arc(x - p.facing * 12, y - 22 + walk * 0.4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNight(ctx, state, cam) {
  const light = daylight(state);
  if (light > 0.92) return;
  const night = isNight(state);
  const off = document.createElement('canvas');
  off.width = VIEW.width;
  off.height = VIEW.height;
  const octx = off.getContext('2d');
  if (!night) {
    // Daylight dusk: a light warm wash only, so mornings still read as morning.
    octx.fillStyle = PALETTE.dusk;
    octx.globalAlpha = Math.max(0, 0.92 - light) * 0.35;
    octx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.drawImage(off, 0, 0);
    return;
  }
  const strength = 1 - light;
  octx.fillStyle = PALETTE.night;
  octx.globalAlpha = Math.min(1, strength + 0.25);
  octx.fillRect(0, 0, VIEW.width, VIEW.height);
  octx.globalCompositeOperation = 'destination-out';
  const cut = (x, y, radius) => {
    const g = octx.createRadialGradient(x, y, 8, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(x, y, radius, 0, Math.PI * 2);
    octx.fill();
  };
  const p = state.player;
  cut(p.x - cam.x, p.y - cam.y, p.torch ? 210 : 130);
  for (const fire of state.fires) {
    cut(fire.x - cam.x, fire.y - cam.y, 190 + Math.sin(fire.flicker) * 12);
  }
  ctx.drawImage(off, 0, 0);
}

function bar(ctx, x, y, w, h, fraction, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (fraction > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * fraction), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function drawHud(ctx, state) {
  const p = state.player;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, 10, 360, 64, 10);
  ctx.fill();
  // Health as hearts.
  for (let i = 0; i < 5; i += 1) {
    const filled = p.hp > i * 20;
    const half = !filled && p.hp > i * 20 - 10;
    ctx.fillStyle = filled ? '#e5484d' : half ? '#e5484d' : 'rgba(255,255,255,0.18)';
    ctx.globalAlpha = half ? 0.55 : 1;
    ctx.beginPath();
    const hx = 30 + i * 24, hy = 30;
    ctx.moveTo(hx, hy + 6);
    ctx.bezierCurveTo(hx - 8, hy - 2, hx - 5, hy - 9, hx, hy - 4);
    ctx.bezierCurveTo(hx + 5, hy - 9, hx + 8, hy - 2, hx, hy + 6);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  bar(ctx, 140, 20, 150, 16, p.hunger / 100, '#e8a13c', `Hunger ${Math.ceil(p.hunger)}`);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Day ${state.day}`, 140, 58);
  const cycleT = state.time / CYCLE;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(330, 52, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isNight(state) ? '#cfd6ff' : PALETTE.hudAccent;
  ctx.beginPath();
  ctx.arc(330 + Math.cos(cycleT * Math.PI * 2 - Math.PI / 2) * 0, 52, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(isNight(state) ? 'Night — wolves hunt' : 'Daylight — gather and build', 196, 58);
  // Score, top right.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, VIEW.width - 178, 10, 166, 64, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(state.score)}`, VIEW.width - 26, 38);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('score', VIEW.width - 26, 56);
  ctx.textAlign = 'left';
  // Inventory, bottom left.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, VIEW.height - 52, 300, 40, 10);
  ctx.fill();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(`🪵 ${p.wood}`, 26, VIEW.height - 26);
  ctx.fillStyle = '#d8d8de';
  ctx.fillText(`🪨 ${p.stone}`, 96, VIEW.height - 26);
  ctx.fillStyle = '#ff8fab';
  ctx.fillText(`🫐 ${p.berries}`, 166, VIEW.height - 26);
  ctx.fillStyle = p.torch ? '#ffb347' : 'rgba(255,255,255,0.45)';
  ctx.fillText(p.torch ? '🔥 torch' : 'no torch', 226, VIEW.height - 26);
  // Controls, bottom right.
  ctx.fillStyle = 'rgba(20,24,20,0.6)';
  roundRect(ctx, VIEW.width - 372, VIEW.height - 52, 360, 40, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move · Click chop / gather / fight', VIEW.width - 360, VIEW.height - 32);
  ctx.fillText('B campfire (3🪵 2🪨) · T torch (2🪵) · F eat berry', VIEW.width - 360, VIEW.height - 16);
  // Toast message.
  if (state.messageTime > 0 && state.message) {
    ctx.fillStyle = 'rgba(20,24,20,0.85)';
    const w = ctx.measureText(state.message).width + 28;
    roundRect(ctx, (VIEW.width - w) / 2, 88, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 108);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.38)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBERFALL', VIEW.width / 2, 168);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Survive the ashen wilds. Gather by day,', VIEW.width / 2, 208);
  ctx.fillText('keep the fire lit — the wolves come at night.', VIEW.width / 2, 236);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Click anywhere to begin', VIEW.width / 2, 300);
  ctx.fillStyle = '#d8d8c8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD move · Click chop, mine, pick and fight', VIEW.width / 2, 348);
  ctx.fillText('B build campfire (3 wood, 2 stone) · T craft torch (2 wood) · F eat a berry', VIEW.width / 2, 372);
  ctx.fillText('Hunger falls — eat berries. Health falls — stay near the fire at night.', VIEW.width / 2, 396);
  ctx.textAlign = 'left';
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(12, 6, 6, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(state.overReason === 'wolves' ? 'TORN BY WOLVES' : 'STARVED IN THE DARK', VIEW.width / 2, 190);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(state.overReason === 'wolves'
    ? 'The pack caught you far from the firelight.'
    : 'Hunger won the long night. Eat before you starve.', VIEW.width / 2, 228);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'}  ·  score ${Math.floor(state.score)}`, VIEW.width / 2, 292);
  ctx.fillStyle = '#d8d8c8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${state.gathered} gathered · ${state.kills} wolves driven off · ${state.fires.length} campfires built`, VIEW.width / 2, 326);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW.width / 2, 380);
  ctx.textAlign = 'left';
}

// The camera follows the player, clamped to the island's edge. main.js uses the
// same helper to turn a mouse click into a world point.
export function cameraFor(state) {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2)),
  };
}

export function draw(ctx, state, screen) {
  const cam = cameraFor(state);
  const time = state.elapsed;
  drawGround(ctx, state, cam);
  drawPlants(ctx, state, cam);
  // Trees, rocks, fires, wolves and the player, in depth order (low y first).
  const drawables = [];
  for (const tree of state.trees) drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, cam, time) });
  for (const rock of state.rocks) drawables.push({ y: rock.y, draw: () => drawRock(ctx, rock, cam) });
  for (const fire of state.fires) drawables.push({ y: fire.y, draw: () => drawFire(ctx, fire, cam) });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, cam, time) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state, cam, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
  // Particles and floating numbers.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 0.55);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - cam.x - 2, pt.y - cam.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of state.floats) {
    ctx.globalAlpha = Math.max(0, fl.life / 1.1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x - cam.x, fl.y - cam.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  drawNight(ctx, state, cam);
  if (screen === SCREEN_TITLE) {
    drawHud(ctx, state);
    drawTitle(ctx, state);
  } else if (screen === SCREEN_OVER) {
    drawHud(ctx, state);
    drawOver(ctx, state);
  } else {
    drawHud(ctx, state);
  }
}
