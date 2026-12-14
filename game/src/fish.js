// Procedural fish: body, tail wag, fins, eye, species pattern. dir=1 faces right.
export function drawFish(c, x, y, len, dir, s, t, alpha = 1) {
  const h = len * (s.pattern === 'disc' ? 0.72 : 0.42);
  const wag = Math.sin(t * 9 + x * 0.02) * len * 0.09;
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.globalAlpha = alpha;
  if (s.pattern === 'glow') { c.shadowColor = '#ffcf5e'; c.shadowBlur = 26; }
  // tail
  c.fillStyle = s.fin;
  c.beginPath();
  c.moveTo(-len * 0.42, 0);
  c.lineTo(-len * 0.66, -h * 0.62 + wag);
  c.quadraticCurveTo(-len * 0.56, wag * 0.4, -len * 0.66, h * 0.62 + wag);
  c.closePath(); c.fill();
  // body
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, s.body); g.addColorStop(0.62, s.body); g.addColorStop(1, s.belly);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(len * 0.5, 0);
  c.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.18, -h * 0.42);
  c.quadraticCurveTo(-len * 0.46, -h * 0.2, -len * 0.46, 0);
  c.quadraticCurveTo(-len * 0.46, h * 0.24, -len * 0.14, h * 0.44);
  c.quadraticCurveTo(len * 0.3, h * 0.56, len * 0.5, 0);
  c.fill();
  c.shadowBlur = 0;
  // dorsal + pectoral fins
  c.fillStyle = s.fin;
  c.beginPath();
  c.moveTo(-len * 0.05, -h * 0.44);
  c.quadraticCurveTo(len * 0.08, -h * 0.85, len * 0.24, -h * 0.4);
  c.closePath(); c.fill();
  c.globalAlpha = alpha * 0.85;
  c.beginPath();
  c.moveTo(len * 0.14, h * 0.16);
  c.quadraticCurveTo(len * 0.02, h * 0.62 + wag * 0.3, -len * 0.14, h * 0.3);
  c.closePath(); c.fill();
  c.globalAlpha = alpha;
  // patterns, clipped to body silhouette roughly via ellipse clip
  c.save();
  c.beginPath(); c.ellipse(0, 0, len * 0.48, h * 0.5, 0, 0, Math.PI * 2); c.clip();
  if (s.pattern === 'stripes') {
    c.strokeStyle = 'rgba(20,40,55,0.45)'; c.lineWidth = len * 0.045;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(len * (0.34 - i * 0.16), -h * 0.55);
      c.quadraticCurveTo(len * (0.26 - i * 0.16), 0, len * (0.34 - i * 0.16), h * 0.55);
      c.stroke();
    }
  } else if (s.pattern === 'spots' || s.pattern === 'glow') {
    c.fillStyle = s.pattern === 'glow' ? 'rgba(255,255,255,0.75)' : 'rgba(40,30,18,0.4)';
    const pts = [[0.3,-0.2],[0.12,0.12],[-0.05,-0.28],[-0.22,0.05],[0.22,0.3],[-0.3,-0.18],[0.02,-0.05]];
    for (const [px, py] of pts) { c.beginPath(); c.arc(len * px, h * py, len * 0.045, 0, Math.PI * 2); c.fill(); }
  } else if (s.pattern === 'bands') {
    c.fillStyle = 'rgba(50,42,34,0.35)';
    for (let i = 0; i < 4; i++) c.fillRect(len * (0.22 - i * 0.18), -h / 2, len * 0.07, h);
  }
  // gill curve
  c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = Math.max(1.5, len * 0.02);
  c.beginPath(); c.arc(len * 0.3, 0, h * 0.36, -1.1, 1.1); c.stroke();
  c.restore();
  if (s.pattern === 'whiskers') {
    c.strokeStyle = s.belly; c.lineWidth = Math.max(1.5, len * 0.018);
    for (const dy of [-0.08, 0.1]) {
      c.beginPath(); c.moveTo(len * 0.48, h * dy);
      c.quadraticCurveTo(len * 0.68, h * (dy + 0.12), len * 0.8, h * (dy + 0.3)); c.stroke();
    }
  }
  // eye + mouth
  c.fillStyle = '#fff'; c.beginPath(); c.arc(len * 0.36, -h * 0.14, len * 0.055, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#14202a'; c.beginPath(); c.arc(len * 0.375, -h * 0.14, len * 0.032, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = Math.max(1.5, len * 0.02);
  c.beginPath(); c.arc(len * 0.47, h * 0.06, len * 0.05, 0.4, 2.2); c.stroke();
  c.restore();
}
