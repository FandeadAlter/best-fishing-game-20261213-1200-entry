// Warung Order Book — state machine, input, bite/reel simulation, seeded shot states.
import { SPECIES, SPOTS, UPGRADES, makeOrders, pickSpecies, rollWeight, rp, clock } from './species.js';
import { draw, W, H, SURFACE } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7);
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const DEPTH_Y = [392, 478, 584];
const st = {
  t: 0, day: 1, mins: 310, spot: 0, depth: 1, mode: 'idle', panel: null,
  money: 50000, caught: 0, bonuses: 0, soldToday: 0,
  creel: [], log: [], orders: makeOrders(rng), gear: {},
  power: 0, powerDir: 1, lineTarget: null, bobber: null, castAnim: null,
  waitTimer: 0, biteTimer: 0, nibbles: 0, hooked: null, lastCatch: null,
  particles: [], ambient: [], message: 'Hold mouse / SPACE to charge a cast, release to throw.',
  creelCap: 8,
  creelValue() { return this.creel.reduce((a, f) => a + f.value, 0); },
  sellValue() { return Math.round(this.creelValue() * (this.gear.scale ? 1.1 : 1)); },
  dayWorth() { return this.creelValue() + this.bonuses + this.soldToday; },
  tensionLimit() { return 100 + (this.gear.line2 ? 30 : 0) + (this.gear.line3 ? 65 : 0); },
  reelSpeed() { return 1 + (this.gear.rod2 ? 0.25 : 0) + (this.gear.rod3 ? 0.55 : 0); },
};

function spawnAmbient() {
  st.ambient = [];
  for (let i = 0; i < 11; i++) {
    const s = SPECIES[Math.floor(rng() * 10)];
    st.ambient.push({
      species: s, x: 380 + rng() * 840, y: DEPTH_Y[s.depth] + (rng() - 0.5) * 56,
      len: 56 + rng() * 66, dir: rng() > 0.5 ? 1 : -1, speed: 14 + rng() * 26, ph: rng() * 9,
    });
  }
}
spawnAmbient();

function splash(x, y, n = 16, color = '#eaf7ff') {
  for (let i = 0; i < n; i++) {
    st.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 170,
      r: 2 + rng() * 3.6, life: 0.7 + rng() * 0.5, color,
    });
  }
}

function startAim() {
  if (st.panel || st.mode === 'dayend') return;
  if (st.mode === 'caught') { st.mode = 'idle'; st.lastCatch = null; }
  if (st.mode !== 'idle') return;
  if (st.creel.length >= st.creelCap) { st.message = 'Creel full! Press B to sell at the warung shop.'; return; }
  st.mode = 'aim'; st.power = 0; st.powerDir = 1;
  st.message = 'Release to cast — further casts reach deeper, rarer water.';
}
function releaseCast() {
  if (st.mode !== 'aim') return;
  const dist = 300 + st.power * 6.4; // 300..940 px from rod tip
  const tx = Math.min(1210, 318 + dist);
  st.castAnim = { t: 0, fromX: 318, fromY: 205, toX: tx, toY: DEPTH_Y[st.depth] };
  st.mode = 'cast';
  st.mins += 9; // a cast + wait costs morning minutes
  sfx.cast();
  st.message = 'Cast away… watch the bobber. Nibbles lie; the big dip is real.';
}
function landBobber() {
  st.bobber = { x: st.castAnim.toX, y: st.castAnim.toY };
  st.lineTarget = st.bobber;
  st.castAnim = null;
  st.mode = 'wait';
  const bait = st.gear.bait3 ? 0.45 : st.gear.bait2 ? 0.65 : 1;
  st.waitTimer = (1.6 + rng() * 3.4) * bait;
  st.nibbles = 0;
  splash(st.bobber.x, SURFACE, 14);
  sfx.plop();
}
function startBite() {
  st.mode = 'bite'; st.biteTimer = 0.85;
  st.bobber.y = DEPTH_Y[st.depth] + 16;
  splash(st.bobber.x, SURFACE, 20);
  sfx.bite();
  st.message = 'BITE! Press SPACE / click NOW to hook it!';
}
function hookFish() {
  const species = pickSpecies(rng, st.spot, st.depth, st.mins, st.gear);
  const kg = rollWeight(rng, species);
  const dist = Math.max(4, (st.bobber.x - 330) / 62);
  st.hooked = {
    species, kg, dist, tension: 18, running: false, runTimer: 1.2 + rng() * 1.6,
    x: st.bobber.x, y: st.bobber.y, dir: 1, len: 92 + kg * 26,
    strength: 0.55 + species.rarity * 0.16 + kg * 0.07,
  };
  st.mode = 'reel';
  st.message = `Hooked a ${species.name}! Hold to reel — ease off when it runs.`;
  splash(st.bobber.x, SURFACE, 22);
}
function missBite() {
  st.mode = 'idle'; st.lineTarget = null; st.bobber = null;
  st.message = 'Too slow — it stole the bait. Cast again.';
  checkDayEnd();
}
function landCatch() {
  const h = st.hooked;
  const value = Math.round(h.species.price * h.kg / 500) * 500;
  const order = st.orders.find((o) => !o.done && o.species === h.species.id && h.kg >= o.minKg);
  let bonus = 0;
  if (order) { order.done = true; bonus = order.bonus; st.bonuses += bonus; st.money += bonus; }
  const entry = { species: h.species, kg: h.kg, value, bonus, orderFilled: !!order, time: clock(st.mins) };
  st.creel.push(entry); st.log.push(entry); st.caught++;
  st.lastCatch = entry; st.hooked = null; st.lineTarget = null; st.bobber = null;
  st.mode = 'caught';
  splash(330, SURFACE, 30);
  sfx.catch(); if (order) setTimeout(() => sfx.stamp(), 380);
  st.message = order ? `Ticket filled! Bonus ${rp(bonus)} paid on the spot.` : `${h.species.name} in the creel. ${st.orders.filter((o) => !o.done).length} tickets left.`;
  checkDayEnd(true);
}
function snapLine() {
  st.hooked = null; st.lineTarget = null; st.bobber = null; st.mode = 'idle';
  st.message = 'SNAP! Tension red-lined and the line parted. Ease off during runs.';
  sfx.snap();
  checkDayEnd();
}
function checkDayEnd(afterCatch = false) {
  if (st.mins >= 660 && st.mode !== 'reel') {
    st.soldToday = st.sellValue();
    st.money += st.soldToday;
    st.creel = [];
    st.mode = 'dayend'; st.panel = null;
    sfx.coin();
  } else if (afterCatch) { /* stay on catch card */ }
}
function nextDay() {
  st.day++; st.mins = 310; st.caught = 0; st.bonuses = 0; st.soldToday = 0;
  st.creel = []; st.log = []; st.orders = makeOrders(rng); st.mode = 'idle'; st.lastCatch = null;
  spawnAmbient();
  st.message = `Day ${st.day}. Six new tickets from Grandma. Market closes 11:00.`;
}
function sellCreel() {
  if (!st.creel.length) return;
  const v = st.sellValue();
  st.money += v; st.soldToday += v; st.creel = [];
  sfx.coin();
  st.message = `Sold the creel for ${rp(v)}. Wallet ${rp(st.money)}.`;
}
function buy(i) {
  const u = UPGRADES[i];
  if (!u || st.gear[u.id]) return;
  if (st.money < u.cost) { st.message = `Not enough yet for ${u.name} (${rp(u.cost)}).`; return; }
  st.money -= u.cost; st.gear[u.id] = true;
  if (u.id === 'creel2') st.creelCap = 14;
  sfx.coin();
  st.message = `Bought ${u.name}. ${u.desc}.`;
}

// ---- input ----
let holding = false;
function press() {
  if (st.mode === 'dayend') { nextDay(); return; }
  if (st.panel) return;
  holding = true;
  if (st.mode === 'idle' || st.mode === 'caught') startAim();
  else if (st.mode === 'bite') hookFish();
}
function release() {
  holding = false;
  if (st.mode === 'aim') releaseCast();
}
canvas.addEventListener('mousedown', press);
window.addEventListener('mouseup', release);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); press(); }, { passive: false });
window.addEventListener('touchend', release);
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (!e.repeat) press(); }
  else if (k === 'l') st.panel = st.panel === 'log' ? null : 'log';
  else if (k === 'b') st.panel = st.panel === 'shop' ? null : 'shop';
  else if (k === 'escape') st.panel = null;
  else if (k === 'enter' && st.panel === 'shop') sellCreel();
  else if (k === 'w' || k === 'arrowup') { st.depth = Math.max(0, st.depth - 1); st.message = `Bait depth: ${['SHALLOW','MID','DEEP'][st.depth]}.`; }
  else if (k === 's' || k === 'arrowdown') { st.depth = Math.min(2, st.depth + 1); st.message = `Bait depth: ${['SHALLOW','MID','DEEP'][st.depth]}.`; }
  else if (/^[1-9]$/.test(k)) {
    const n = Number(k);
    if (st.panel === 'shop') buy(n - 1);
    else if (n <= 4 && st.mode === 'idle') {
      st.spot = n - 1; st.mins += 6; spawnAmbient();
      st.message = `${SPOTS[st.spot].name}. ${SPOTS[st.spot].note}.`;
      checkDayEnd();
    }
  }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') release(); });

// ---- simulation ----
let reelClick = 0;
function step(dt) {
  st.t += dt;
  for (const f of st.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 360) f.dir = 1;
  }
  st.particles = st.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }

  if (st.mode === 'aim') {
    st.power += st.powerDir * dt * 95;
    if (st.power >= 100) { st.power = 100; st.powerDir = -1; }
    if (st.power <= 0) { st.power = 0; st.powerDir = 1; }
  } else if (st.mode === 'cast' && st.castAnim) {
    const a = st.castAnim; a.t += dt * 1.7;
    const t = Math.min(1, a.t);
    st.lineTarget = {
      x: a.fromX + (a.toX - a.fromX) * t,
      y: a.fromY + (a.toY - a.fromY) * t - Math.sin(t * Math.PI) * 150,
    };
    if (t >= 1) landBobber();
  } else if (st.mode === 'wait') {
    st.bobber.y = DEPTH_Y[st.depth] + Math.sin(st.t * 2.2) * 4;
    st.waitTimer -= dt;
    // a curious fish drifts toward the bobber; nibbles are decoys
    const curious = st.ambient[0];
    curious.x += Math.sign(st.bobber.x - curious.x) * 46 * dt;
    curious.y += Math.sign(st.bobber.y - curious.y) * 30 * dt;
    curious.dir = st.bobber.x >= curious.x ? 1 : -1;
    if (st.waitTimer < 1.4 && st.nibbles < 2 && rng() < dt * 1.6) {
      st.nibbles++; st.bobber.y += 9; sfx.nibble();
      st.message = 'Nibble… not yet. Wait for the big dip.';
    }
    if (st.waitTimer <= 0) startBite();
  } else if (st.mode === 'bite') {
    st.biteTimer -= dt;
    if (st.biteTimer <= 0) missBite();
  } else if (st.mode === 'reel' && st.hooked) {
    const h = st.hooked;
    h.runTimer -= dt;
    if (h.runTimer <= 0) {
      h.running = !h.running;
      h.runTimer = h.running ? 0.8 + rng() * 0.9 : 1.1 + rng() * 1.5;
      h.dir = rng() > 0.45 ? 1 : -1;
      if (h.running) splash(h.x, SURFACE, 10);
    }
    if (holding) {
      h.dist -= dt * 2.6 * st.reelSpeed() / h.strength;
      h.tension += dt * (h.running ? 52 : 17) * h.strength;
      reelClick -= dt;
      if (reelClick <= 0) { sfx.reel(); reelClick = 0.09; }
    } else {
      h.tension -= dt * 46;
      if (h.running) h.dist += dt * 1.15 * h.strength;
    }
    h.tension = Math.max(0, h.tension);
    const targetX = 345 + h.dist * 62;
    h.x += (targetX - h.x) * Math.min(1, dt * 3.2);
    h.y += ((DEPTH_Y[st.depth] - 26 + Math.sin(st.t * 5) * 16) - h.y) * Math.min(1, dt * 2.4);
    if (h.y < SURFACE + 42 && rng() < dt * 7) splash(h.x, SURFACE, 7);
    st.lineTarget = { x: h.x + h.dir * h.len * 0.5, y: h.y };
    if (h.tension >= st.tensionLimit()) snapLine();
    else if (h.dist <= 0.4) landCatch();
  }
}

// ---- seeded screenshot states (same code renders them) ----
function seedShot(name) {
  const kakap = SPECIES.find((s) => s.id === 'kakap');
  const fillCreel = (n) => {
    const picks = ['kembung', 'bandeng', 'baronang', 'belanak', 'bawal', 'nila', 'tongkol'];
    for (let i = 0; i < n; i++) {
      const s = SPECIES.find((x) => x.id === picks[i % picks.length]);
      const kg = +(s.kg[0] + (s.kg[1] - s.kg[0]) * 0.55).toFixed(2);
      const e = { species: s, kg, value: Math.round(s.price * kg / 500) * 500, bonus: 0, orderFilled: i < 2, time: clock(340 + i * 24) };
      st.creel.push(e); st.log.push(e);
    }
    st.caught = n; st.bonuses = 148000; st.money = 236500;
    st.orders[0].done = true; st.orders[1].done = true; st.orders[3].done = true;
  };
  if (name === 'cover') {
    st.mins = 392; st.spot = 0; st.depth = 2; fillCreel(7);
    st.mode = 'reel';
    st.hooked = { species: kakap, kg: 3.84, dist: 6.2, tension: 58, running: true, runTimer: 9, x: 760, y: 404, dir: 1, len: 196, strength: 1.2 };
    st.lineTarget = { x: 858, y: 404 };
    st.message = 'Hooked a Kakap Merah! Hold to reel — ease off when it runs.';
    splash(760, SURFACE, 26); splash(700, SURFACE, 14);
  } else if (name === 'bite') {
    st.mins = 468; st.spot = 1; st.depth = 1; fillCreel(4);
    st.mode = 'bite'; st.biteTimer = 9;
    st.bobber = { x: 880, y: DEPTH_Y[1] + 16 }; st.lineTarget = st.bobber;
    st.ambient[0].x = 812; st.ambient[0].y = DEPTH_Y[1] + 6; st.ambient[0].dir = 1;
    st.ambient[0].species = SPECIES.find((s) => s.id === 'bandeng'); st.ambient[0].len = 128;
    st.message = 'BITE! Press SPACE / click NOW to hook it!';
    splash(880, SURFACE, 22);
  } else if (name === 'log') {
    st.mins = 574; st.spot = 3; fillCreel(7); st.panel = 'log';
    st.message = 'The day so far, in Grandma\'s ledger.';
  } else if (name === 'shop') {
    st.mins = 602; st.spot = 3; fillCreel(6);
    st.gear = { rod2: true, bait2: true, creel2: true }; st.creelCap = 14;
    st.panel = 'shop';
    st.message = 'Sell the creel, gear up for tomorrow\'s tickets.';
  }
  st.t = 2.4;
}
const shot = params.get('shot');
if (shot) seedShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt); else { st.t += dt * 0.35; st.particles = st.particles.filter((p) => (p.life -= dt * 0.4) > 0); for (const p of st.particles) { p.x += p.vx * dt * 0.4; p.y += p.vy * dt * 0.4; p.vy += 300 * dt * 0.4; } }
  draw(c, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.getElementById('status').textContent =
  'Warung Order Book: fill six warung order tickets before the 11:00 market. Hold and release to cast, space to hook and reel, keys 1-4 change spot, L log, B shop.';
