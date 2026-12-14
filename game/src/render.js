// All drawing: dawn scene, cutaway water, fisher + line, order tickets, HUD, panels.
import { SPOTS, UPGRADES, SPECIES, rp, clock } from './species.js';
import { drawFish } from './fish.js';

export const W = 1280, H = 720, SURFACE = 336;
const FONT = '"Segoe UI", system-ui, sans-serif';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, str, x, y, size, color, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

export function draw(c, st) {
  const spot = SPOTS[st.spot];
  const t = st.t;
  // sky
  const sky = c.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, spot.sky[0]); sky.addColorStop(0.65, spot.sky[1]); sky.addColorStop(1, spot.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, W, SURFACE);
  // sun climbs with the clock
  const sunT = Math.min(1, Math.max(0, (st.mins - 300) / 360));
  const sunX = 880 + sunT * 260, sunY = 318 - sunT * 190;
  const glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,236,180,0.95)'); glow.addColorStop(0.25, 'rgba(255,205,120,0.55)'); glow.addColorStop(1, 'rgba(255,205,120,0)');
  c.fillStyle = glow; c.fillRect(sunX - 160, sunY - 160, 320, 320);
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(sunX, sunY, 34, 0, Math.PI * 2); c.fill();
  // distant headland + birds
  c.fillStyle = 'rgba(43,58,84,0.55)';
  c.beginPath(); c.moveTo(0, SURFACE); c.quadraticCurveTo(300, 250, 560, SURFACE); c.closePath(); c.fill();
  c.fillStyle = 'rgba(30,44,68,0.7)';
  c.beginPath(); c.moveTo(760, SURFACE); c.quadraticCurveTo(1030, 268, 1280, SURFACE); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(30,40,60,0.8)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 620 + i * 90 + Math.sin(t * 0.4 + i) * 14, by = 168 + (i % 3) * 26 + Math.cos(t * 0.7 + i) * 5;
    const flap = Math.sin(t * 6 + i * 1.7) * 6;
    c.beginPath(); c.moveTo(bx - 13, by + flap); c.quadraticCurveTo(bx, by - 5, bx + 13, by + flap); c.stroke();
  }
  // water body (cutaway so fish, line and depth read at a glance)
  const wat = c.createLinearGradient(0, SURFACE, 0, H);
  wat.addColorStop(0, spot.water[0]); wat.addColorStop(1, spot.water[1]);
  c.fillStyle = wat; c.fillRect(0, SURFACE, W, H - SURFACE);
  // sun glitter + light rays
  c.fillStyle = 'rgba(255,220,150,0.20)';
  for (let i = 0; i < 26; i++) {
    const gx = sunX - 130 + ((i * 67 + Math.sin(t * 2 + i) * 18) % 280);
    c.fillRect(gx, SURFACE + 8 + (i % 6) * 13, 22 + (i % 4) * 9, 3);
  }
  c.save(); c.globalAlpha = 0.10; c.fillStyle = '#cfeef2';
  for (let i = 0; i < 5; i++) {
    const rx = 380 + i * 190 + Math.sin(t * 0.5 + i) * 22;
    c.beginPath(); c.moveTo(rx, SURFACE); c.lineTo(rx + 60, SURFACE); c.lineTo(rx + 150, H); c.lineTo(rx + 40, H); c.closePath(); c.fill();
  }
  c.restore();
  drawGround(c, spot, t);
  // ambient fish
  for (const f of st.ambient) drawFish(c, f.x, f.y + Math.sin(t * 1.6 + f.ph) * 5, f.len, f.dir, f.species, t + f.ph, 0.92);
  // surface waves
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3;
  c.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.03 + t * 2.4) * 3.2;
    x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
  drawFisherAndLine(c, st);
  // particles (splash / bubbles / stamp stars)
  for (const p of st.particles) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life));
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  drawHud(c, st);
  if (st.mode === 'caught' && st.lastCatch) drawCatchCard(c, st);
  if (st.panel === 'log') drawLog(c, st);
  if (st.panel === 'shop') drawShop(c, st);
  if (st.mode === 'dayend') drawDayEnd(c, st);
}

function drawGround(c, spot, t) {
  // sand floor
  c.fillStyle = '#8a764f';
  c.beginPath(); c.moveTo(0, H); c.lineTo(0, 668);
  for (let x = 0; x <= W; x += 80) c.quadraticCurveTo(x + 40, 652 + Math.sin(x * 0.02) * 8, x + 80, 666);
  c.lineTo(W, H); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,200,0.25)';
  for (let i = 0; i < 40; i++) c.fillRect((i * 173) % W, 678 + (i * 29) % 34, 7, 3);
  if (spot.ground === 'rocks') {
    c.fillStyle = '#4a4a52';
    for (const [x, y, r] of [[90, 690, 90], [240, 700, 70], [1080, 695, 95], [1230, 688, 70], [640, 706, 60]]) {
      c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, Math.PI, 0); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,0.14)';
    for (const [x, y, r] of [[90, 690, 90], [1080, 695, 95]]) { c.beginPath(); c.ellipse(x - 18, y - 26, r * 0.5, r * 0.22, -0.3, 0, Math.PI * 2); c.fill(); }
  } else if (spot.ground === 'roots') {
    c.strokeStyle = '#3d2c1e'; c.lineWidth = 13; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x = 420 + i * 130;
      c.beginPath(); c.moveTo(x, SURFACE - 6);
      c.quadraticCurveTo(x - 34, 500, x - 58, 676); c.stroke();
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(x, SURFACE - 6); c.quadraticCurveTo(x + 40, 520, x + 64, 676); c.stroke();
      c.lineWidth = 13;
    }
  } else if (spot.ground === 'wall') {
    c.fillStyle = '#5d6068'; c.fillRect(0, SURFACE, 330, H - SURFACE);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = SURFACE + 46; y < H; y += 46) c.fillRect(0, y, 330, 4);
    for (let x = 70; x < 330; x += 86) c.fillRect(x, SURFACE, 4, H - SURFACE);
    c.fillStyle = '#3f7a5e';
    for (let i = 0; i < 26; i++) c.fillRect(318 + (i * 13) % 22, SURFACE + 30 + (i * 47) % 300, 5, 16);
  }
  // seaweed
  c.strokeStyle = 'rgba(46,140,96,0.85)'; c.lineWidth = 6; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 400 + i * 105 + (i % 3) * 22, sway = Math.sin(t * 1.4 + i * 1.3) * 13;
    c.beginPath(); c.moveTo(x, 676);
    c.quadraticCurveTo(x + sway, 612, x + sway * 1.7, 556 - (i % 3) * 26); c.stroke();
  }
  // coral pops
  for (const [x, col] of [[520, '#e8836b'], [900, '#e8a2b8'], [1160, '#f0b26a']]) {
    c.strokeStyle = col; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x, 678); c.lineTo(x, 640);
    c.moveTo(x, 656); c.lineTo(x - 20, 632); c.moveTo(x, 650); c.lineTo(x + 22, 626); c.stroke();
  }
}

function rodTip(st) {
  const bend = st.mode === 'reel' ? 26 + st.hooked.tension * 0.35 : st.mode === 'aim' ? st.power * 0.3 : 8;
  return { x: 318 - bend * 0.5, y: 196 + bend };
}

function drawFisherAndLine(c, st) {
  const t = st.t;
  // jetty / rock platform
  c.fillStyle = '#5b4632';
  c.fillRect(28, SURFACE - 8, 300, 16);
  c.fillStyle = '#46351f';
  for (const x of [52, 150, 248, 312]) c.fillRect(x, SURFACE + 6, 14, 130);
  c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(28, SURFACE - 8, 300, 4);
  // creel basket beside fisher, fish tails poking out as it fills
  c.fillStyle = '#a87c3f';
  c.beginPath(); c.moveTo(66, SURFACE - 8); c.lineTo(78, SURFACE - 52); c.lineTo(138, SURFACE - 52); c.lineTo(150, SURFACE - 8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,60,20,0.6)'; c.lineWidth = 3;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(72 + i * 4, SURFACE - 20 - i * 12); c.lineTo(144 - i * 4, SURFACE - 20 - i * 12); c.stroke(); }
  const shown = Math.min(4, st.creel.length);
  for (let i = 0; i < shown; i++) {
    const f = st.creel[st.creel.length - 1 - i];
    drawFish(c, 92 + i * 16, SURFACE - 58, 44, i % 2 ? -1 : 1, f.species, t + i, 1);
  }
  text(c, `CREEL ${st.creel.length}/${st.creelCap}`, 108, SURFACE + 22, 15, '#ffffff', 'center', 800);
  // fisher: hat, shirt, legs, arm to rod
  const fx = 196, fy = SURFACE - 8;
  const lean = st.mode === 'reel' ? -7 : st.mode === 'aim' ? 4 : 0;
  c.strokeStyle = '#2e3a4a'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(fx, fy - 62); c.lineTo(fx - 16, fy); c.moveTo(fx, fy - 62); c.lineTo(fx + 22, fy); c.stroke();
  c.strokeStyle = '#d95f43'; c.lineWidth = 21;
  c.beginPath(); c.moveTo(fx + lean, fy - 118); c.lineTo(fx, fy - 60); c.stroke();
  c.fillStyle = '#c98a5e'; c.beginPath(); c.arc(fx + lean + 3, fy - 136, 17, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e8c96a';
  c.beginPath(); c.ellipse(fx + lean + 3, fy - 148, 34, 9, -0.08, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(fx + lean + 3, fy - 154, 19, 12, 0, Math.PI, 0); c.fill();
  if (st.gear.lamp) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(fx + lean + 20, fy - 150, 6, 0, Math.PI * 2); c.fill(); }
  const tip = rodTip(st);
  const hand = { x: fx + lean + 34, y: fy - 104 };
  c.strokeStyle = '#c98a5e'; c.lineWidth = 11;
  c.beginPath(); c.moveTo(fx + lean + 4, fy - 112); c.quadraticCurveTo(fx + lean + 30, fy - 96, hand.x, hand.y); c.stroke();
  // rod
  c.strokeStyle = '#3a2c1c'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(hand.x - 26, hand.y + 20);
  c.quadraticCurveTo((hand.x + tip.x) / 2 + 16, (hand.y + tip.y) / 2 - 14, tip.x, tip.y); c.stroke();
  c.fillStyle = '#222'; c.beginPath(); c.arc(hand.x + 4, hand.y + 12, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9a94e'; c.beginPath(); c.arc(hand.x + 4, hand.y + 12, 4.5, 0, Math.PI * 2); c.fill();

  // line + bobber / hooked fish
  const target = st.lineTarget;
  if (target) {
    const taut = st.mode === 'reel' || st.mode === 'bite';
    const vib = taut ? Math.sin(t * 46) * (st.mode === 'reel' ? st.hooked.tension * 0.03 : 1.6) : 0;
    c.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.75)';
    c.lineWidth = taut ? 2.6 : 2;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    if (taut) c.lineTo(target.x, target.y + vib);
    else c.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + 46, target.x, target.y);
    c.stroke();
    if (st.mode !== 'reel') {
      // bobber
      c.fillStyle = '#e8402f'; c.beginPath(); c.arc(target.x, target.y, 11, Math.PI, 0); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(target.x, target.y, 11, 0, Math.PI); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(target.x, target.y, 11, 0, Math.PI * 2); c.stroke();
      if (st.mode === 'wait' || st.mode === 'bite') {
        c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.4;
        for (let i = 0; i < 3; i++) {
          const r = 20 + ((t * 26 + i * 17) % 46);
          c.globalAlpha = 0.65 - r / 130;
          c.beginPath(); c.ellipse(target.x, SURFACE + 3, r, r * 0.24, 0, 0, Math.PI * 2); c.stroke();
        }
        c.globalAlpha = 1;
      }
    }
  }
  if (st.mode === 'reel' && st.hooked) {
    const h = st.hooked;
    drawFish(c, h.x, h.y, h.len, h.dir, h.species, t * 1.7, 1);
    // hook sparkle at mouth
    c.fillStyle = '#ffe27a';
    c.beginPath(); c.arc(h.x + h.dir * h.len * 0.5, h.y, 5, 0, Math.PI * 2); c.fill();
    if (h.running) { c.fillStyle='rgba(122,32,18,0.88)'; rr(c, h.x-112, h.y-h.len*0.55-17, 224, 34, 9); c.fill(); text(c, h.dir > 0 ? 'RUNNING >> ease off!' : '<< RUNNING ease off!', h.x, h.y - h.len * 0.55, 16, '#ffd34d', 'center', 900); }
  }
  if (st.mode === 'bite') {
    const b = st.lineTarget;
    c.fillStyle = '#ffd34d'; c.strokeStyle = '#8a5a00'; c.lineWidth = 3;
    c.beginPath(); c.arc(b.x + 34, b.y - 58, 25, 0, Math.PI * 2); c.fill(); c.stroke();
    text(c, '!', b.x + 34, b.y - 57, 36, '#7a4a00', 'center', 900);
    c.fillStyle='rgba(122,32,18,0.9)'; rr(c, b.x-52, b.y-122, 172, 36, 9); c.fill(); text(c, 'HOOK!  SPACE', b.x + 34, b.y - 104, 21, '#ffffff', 'center', 900);
  }
}

function drawHud(c, st) {
  // top bar
  c.fillStyle = 'rgba(12,26,40,0.82)'; c.fillRect(0, 0, W, 50);
  text(c, 'WARUNG ORDER BOOK', 18, 26, 21, '#ffd98a', 'left', 900);
  text(c, `Day ${st.day}   ${clock(st.mins)} / 11:00 market`, 300, 26, 19, '#ffffff');
  text(c, `CAUGHT  ${st.caught}`, 640, 26, 22, '#8ef0b0', 'left', 900);
  text(c, `Creel ${rp(st.creelValue())}`, 800, 26, 19, '#ffffff');
  text(c, `Wallet ${rp(st.money)}`, 1010, 26, 19, '#ffd98a');
  // order tickets
  st.orders.forEach((o, i) => {
    const x = 14 + i * 210, y = 60, w = 198, h = 74;
    c.save();
    c.translate(x + w / 2, y + h / 2); c.rotate((i % 2 ? 1 : -1) * 0.012); c.translate(-w / 2, -h / 2);
    c.fillStyle = o.done ? '#d8ecd2' : '#fdf3d8';
    rr(c, 0, 0, w, h, 7); c.fill();
    c.strokeStyle = 'rgba(120,90,40,0.55)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#c94f43'; c.beginPath(); c.arc(w / 2, 2, 7, 0, Math.PI * 2); c.fill();
    const sp = SPECIES.find((s) => s.id === o.species);
    drawFish(c, 36, 30, 52, 1, sp, st.t + i, 1);
    text(c, o.name, 68, 20, 16, '#3a2c14', 'left', 900);
    text(c, `${o.dish}`, 68, 40, 12.5, '#6b5732', 'left', 700);
    text(c, `≥ ${o.minKg} kg`, 68, 55, 12.5, '#6b5732', 'left', 700);
    text(c, `bonus ${rp(o.bonus)}`, 10, 66, 12.5, '#8a5a00', 'left', 800);
    if (o.done) {
      c.save(); c.translate(w - 50, 58); c.rotate(-0.18);
      c.strokeStyle = '#2e8a4a'; c.lineWidth = 3.4; c.fillStyle='rgba(216,236,210,0.88)'; rr(c, -44, -14, 88, 28, 6); c.fill(); rr(c, -44, -14, 88, 28, 6); c.stroke();
      text(c, 'FILLED ✓', 0, 1, 15, '#2e8a4a', 'center', 900);
      c.restore();
    }
    c.restore();
  });
  // spot tabs + depth, left under tickets
  SPOTS.forEach((s, i) => {
    const x = 356 + i * 228, y = 144;
    c.fillStyle = i === st.spot ? 'rgba(255,217,138,0.95)' : 'rgba(12,26,40,0.62)';
    rr(c, x, y, 216, 34, 8); c.fill();
    text(c, `${i + 1}  ${s.name}`, x + 108, y + 18, 15.5, i === st.spot ? '#3a2c14' : '#eaf2f5', 'center', 800);
  });
  const depthNames = ['SHALLOW', 'MID', 'DEEP'];
  text(c, `Bait depth: ${depthNames[st.depth]}  (W/S)`, 358, 198, 16, '#ffffff', 'left', 800);
  text(c, SPOTS[st.spot].note, 358, 222, 14.5, 'rgba(255,255,255,0.85)', 'left', 600);
  // bottom bar: message + controls
  c.fillStyle = 'rgba(12,26,40,0.82)'; c.fillRect(0, H - 46, W, 46);
  text(c, st.message, 18, H - 23, 18, '#ffffff', 'left', 800);
  text(c, 'Hold+release cast · SPACE hook/reel · 1-4 spots · L log · B shop', W - 18, H - 23, 15.5, 'rgba(255,255,255,0.85)', 'right', 600);
  // power meter
  if (st.mode === 'aim') {
    const x = 470, y = 600, w = 340;
    c.fillStyle = 'rgba(12,26,40,0.8)'; rr(c, x - 14, y - 34, w + 28, 74, 12); c.fill();
    text(c, 'CAST POWER', x + w / 2, y - 16, 16, '#ffd98a', 'center', 900);
    c.fillStyle = '#23384c'; rr(c, x, y, w, 20, 9); c.fill();
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57c785'); grad.addColorStop(0.7, '#ffd34d'); grad.addColorStop(1, '#e8402f');
    c.fillStyle = grad; rr(c, x, y, w * st.power / 100, 20, 9); c.fill();
  }
  // tension + distance while reeling
  if (st.mode === 'reel' && st.hooked) {
    const h = st.hooked, x = 390, y = 596, w = 500;
    c.fillStyle = 'rgba(12,26,40,0.85)'; rr(c, x - 16, y - 40, w + 32, 92, 12); c.fill();
    text(c, `${h.species.name} ${h.kg}kg — hold SPACE to reel, ease off when it runs!`, x + w / 2, y - 20, 17, '#ffffff', 'center', 900);
    c.fillStyle = '#23384c'; rr(c, x, y, w, 18, 8); c.fill();
    const frac = Math.min(1, h.tension / st.tensionLimit());
    c.fillStyle = frac < 0.55 ? '#57c785' : frac < 0.82 ? '#ffd34d' : '#e8402f';
    rr(c, x, y, w * frac, 18, 8); c.fill();
    text(c, 'LINE TENSION', x, y + 34, 13.5, 'rgba(255,255,255,0.85)', 'left', 800);
    text(c, `${Math.max(0, h.dist).toFixed(1)} m to the creel`, x + w, y + 34, 15, '#8ef0b0', 'right', 900);
  }
}

function panel(c, w, h, title) {
  const x = (W - w) / 2, y = (H - h) / 2 + 16;
  c.fillStyle = 'rgba(8,18,30,0.55)'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fdf6e0'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = '#a87c3f'; c.lineWidth = 4; c.stroke();
  text(c, title, x + w / 2, y + 34, 27, '#3a2c14', 'center', 900);
  return { x, y };
}

function drawCatchCard(c, st) {
  const f = st.lastCatch;
  const { x, y } = panel(c, 560, 330, f.orderFilled ? 'TICKET FILLED!' : 'CAUGHT!');
  drawFish(c, x + 280, y + 128, 300, 1, f.species, st.t * 1.4, 1);
  text(c, `${f.species.name} · ${f.species.en}`, x + 280, y + 208, 27, '#3a2c14', 'center', 900);
  text(c, `${f.kg} kg   ·   worth ${rp(f.value)}${f.bonus ? `   +  ticket bonus ${rp(f.bonus)}` : ''}`, x + 280, y + 244, 20, '#6b5732', 'center', 800);
  text(c, `Catch #${st.caught} today · creel ${st.creel.length}/${st.creelCap} · day worth ${rp(st.dayWorth())}`, x + 280, y + 278, 17, '#3a2c14', 'center', 700);
  text(c, 'SPACE / click to cast again', x + 280, y + 306, 15, '#8a7a55', 'center', 600);
}

function drawLog(c, st) {
  const { x, y } = panel(c, 760, 520, `CATCH LOG — Day ${st.day}, ${clock(st.mins)}`);
  const rows = st.log.slice(-9);
  if (!rows.length) text(c, 'Nothing yet. The warung is waiting…', x + 380, y + 140, 20, '#6b5732', 'center');
  rows.forEach((f, i) => {
    const ry = y + 92 + i * 38;
    drawFish(c, x + 96, ry, 68, 1, f.species, st.t + i, 1);
    text(c, `${f.time}  ${f.species.name}`, x + 148, ry, 19, '#3a2c14', 'left', 800);
    text(c, `${f.kg} kg`, x + 430, ry, 18, '#6b5732');
    text(c, rp(f.value), x + 540, ry, 18, '#3a2c14');
    if (f.orderFilled) text(c, '✓ ticket', x + 660, ry, 16, '#2e8a4a', 'left', 900);
  });
  const ly = y + 436;
  c.strokeStyle = '#a87c3f'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + 40, ly - 22); c.lineTo(x + 720, ly - 22); c.stroke();
  text(c, `Caught ${st.caught} · tickets ${st.orders.filter((o) => o.done).length}/6 · creel ${rp(st.creelValue())} · bonuses ${rp(st.bonuses)}`, x + 380, ly + 4, 18, '#3a2c14', 'center', 800);
  text(c, `WHAT TODAY IS WORTH SO FAR:  ${rp(st.dayWorth())}`, x + 380, ly + 36, 23, '#8a5a00', 'center', 900);
  text(c, 'L / Esc to close', x + 380, y + 503, 14, '#8a7a55', 'center', 600);
}

function drawShop(c, st) {
  const { x, y } = panel(c, 860, 540, 'WARUNG SHOP — sell the creel, buy gear');
  text(c, `Wallet ${rp(st.money)}   ·   creel ${st.creel.length} fish worth ${rp(st.creelValue())}`, x + 430, y + 72, 20, '#6b5732', 'center', 800);
  // sell button
  const sell = st.creel.length > 0;
  c.fillStyle = sell ? '#2e8a4a' : '#b9ac8e'; rr(c, x + 250, y + 92, 360, 46, 10); c.fill();
  text(c, sell ? `SELL CREEL  [Enter]  ${rp(st.sellValue())}` : 'CREEL EMPTY', x + 430, y + 116, 20, '#ffffff', 'center', 900);
  UPGRADES.forEach((u, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const bx = x + 34 + col * 272, by = y + 158 + row * 104, bw = 256, bh = 92;
    const owned = st.gear[u.id];
    const afford = st.money >= u.cost;
    c.fillStyle = owned ? '#d8ecd2' : afford ? '#ffffff' : '#efe6cf';
    rr(c, bx, by, bw, bh, 10); c.fill();
    c.strokeStyle = owned ? '#2e8a4a' : '#c9b586'; c.lineWidth = 2.4; c.stroke();
    text(c, `${i + 1}. ${u.name}`, bx + 14, by + 24, 16.5, '#3a2c14', 'left', 900);
    text(c, u.desc, bx + 14, by + 48, 14, '#6b5732', 'left', 600);
    text(c, owned ? 'OWNED ✓' : rp(u.cost), bx + 14, by + 73, 16, owned ? '#2e8a4a' : afford ? '#8a5a00' : '#b09a6a', 'left', 900);
  });
  text(c, 'Number keys buy · B / Esc to close', x + 430, y + 512, 14.5, '#8a7a55', 'center', 600);
}

function drawDayEnd(c, st) {
  const { x, y } = panel(c, 680, 440, `MARKET CLOSED — Day ${st.day} done`);
  const done = st.orders.filter((o) => o.done).length;
  const lines = [
    [`Fish caught`, `${st.caught}`],
    [`Warung tickets filled`, `${done} / 6`],
    [`Ticket bonuses`, rp(st.bonuses)],
    [`Creel sold at close`, rp(st.soldToday)],
    [`Wallet`, rp(st.money)],
  ];
  lines.forEach(([k, v], i) => {
    text(c, k, x + 120, y + 116 + i * 46, 21, '#3a2c14', 'left', 700);
    text(c, v, x + 560, y + 116 + i * 46, 21, '#8a5a00', 'right', 900);
  });
  text(c, done === 6 ? 'Grandma is beaming. Every ticket filled!' : done >= 4 ? 'A good morning. Grandma nods approvingly.' : 'The warung makes do. Tomorrow, earlier casts.', x + 340, y + 362, 18, '#6b5732', 'center', 700);
  text(c, 'SPACE — start tomorrow at dawn', x + 340, y + 402, 17, '#3a2c14', 'center', 900);
}
