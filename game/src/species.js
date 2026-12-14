// Data: 12 species, 4 dawn spots with tide windows, 9 upgrades, warung orders.
export const SPECIES = [
  { id:'belanak', name:'Belanak', en:'Mullet', kg:[0.2,0.9], price:28000, depth:0, rarity:1, body:'#b8c4c9', belly:'#eef3f2', fin:'#7d929c', pattern:'plain', spots:[3,2,1,2] },
  { id:'kembung', name:'Kembung', en:'Indian Mackerel', kg:[0.3,1.1], price:34000, depth:0, rarity:1, body:'#5f8fa8', belly:'#e8f0ee', fin:'#38657e', pattern:'stripes', spots:[2,1,1,3] },
  { id:'bandeng', name:'Bandeng', en:'Milkfish', kg:[0.8,2.6], price:42000, depth:1, rarity:2, body:'#a9bdb4', belly:'#f2f4ea', fin:'#6e8a7c', pattern:'plain', spots:[1,3,2,1] },
  { id:'baronang', name:'Baronang', en:'Rabbitfish', kg:[0.4,1.4], price:55000, depth:1, rarity:2, body:'#c9a94e', belly:'#f3e5b8', fin:'#8a6d2a', pattern:'spots', spots:[3,2,0,1] },
  { id:'nila', name:'Nila', en:'Tilapia', kg:[0.5,1.8], price:38000, depth:1, rarity:1, body:'#8a7f72', belly:'#ddd3c2', fin:'#5d5348', pattern:'bands', spots:[0,2,3,0] },
  { id:'lele', name:'Lele Muara', en:'Estuary Catfish', kg:[0.7,3.2], price:46000, depth:2, rarity:2, body:'#4c4a55', belly:'#9a97a3', fin:'#2e2c36', pattern:'whiskers', spots:[0,3,2,1] },
  { id:'tongkol', name:'Tongkol', en:'Eastern Little Tuna', kg:[1.2,4.5], price:62000, depth:0, rarity:3, body:'#33566e', belly:'#dfe9ec', fin:'#1d3648', pattern:'stripes', spots:[2,0,0,3] },
  { id:'kakap', name:'Kakap Merah', en:'Red Snapper', kg:[1.0,5.0], price:98000, depth:2, rarity:3, body:'#c94f43', belly:'#f6c9a8', fin:'#93302a', pattern:'plain', spots:[3,1,0,2] },
  { id:'kerapu', name:'Kerapu', en:'Grouper', kg:[1.5,6.5], price:115000, depth:2, rarity:4, body:'#7a5a3d', belly:'#d9bd93', fin:'#543d27', pattern:'spots', spots:[3,2,0,1] },
  { id:'bawal', name:'Bawal', en:'Pomfret', kg:[0.6,2.2], price:88000, depth:1, rarity:3, body:'#c7ccd1', belly:'#f4f6f7', fin:'#8d979f', pattern:'disc', spots:[2,1,1,2] },
  { id:'tenggiri', name:'Tenggiri', en:'Spanish Mackerel', kg:[1.8,7.0], price:105000, depth:0, rarity:4, body:'#6d93a5', belly:'#eef2ee', fin:'#3f6478', pattern:'spots', spots:[3,0,0,2] },
  { id:'emas', name:'Ikan Emas Krakal', en:'Golden Krakal Fish', kg:[0.9,2.4], price:350000, depth:1, rarity:6, body:'#f2b63c', belly:'#ffe9a8', fin:'#c47f16', pattern:'glow', spots:[2,1,1,1] },
];

export const SPOTS = [
  { name:'Krakal Dawn Rocks', tide:[300,480], sky:['#2b3a67','#e8875a','#ffd9a0'], water:['#1d6f7a','#0b3548'], ground:'rocks', note:'Best 05:00-08:00, falling tide' },
  { name:'Mangrove Roots', tide:[420,600], sky:['#274b5e','#d9a05b','#f7dfae'], water:['#2a7a6b','#0d4038'], ground:'roots', note:'Best 07:00-10:00, rising tide' },
  { name:'River Mouth', tide:[360,660], sky:['#3a4a7a','#e8a06a','#ffe3b0'], water:['#3d7f8c','#173f52'], ground:'sand', note:'Steady all morning' },
  { name:'Harbour Wall', tide:[480,660], sky:['#2e4470','#f0b26a','#fff0c0'], water:['#1f6f8f','#0a3049'], ground:'wall', note:'Best 08:00-11:00, high tide' },
];

export const UPGRADES = [
  { id:'rod2', name:'Bamboo Rod Mk II', cost:120000, desc:'Reels 25% faster' },
  { id:'rod3', name:'Carbon Rod "Subuh"', cost:380000, desc:'Reels 55% faster' },
  { id:'line2', name:'Braided Line 20lb', cost:90000, desc:'Tension limit +30' },
  { id:'line3', name:'Braided Line 40lb', cost:260000, desc:'Tension limit +65' },
  { id:'bait2', name:'Fresh Shrimp Bait', cost:60000, desc:'Bites come sooner' },
  { id:'bait3', name:'Squid + Secret Paste', cost:190000, desc:'Bites sooner, rarer fish' },
  { id:'creel2', name:'Big Woven Creel', cost:80000, desc:'Creel holds 14 (was 8)' },
  { id:'lamp', name:'Headlamp', cost:150000, desc:'Golden fish odds up at dawn' },
  { id:'scale', name:'Brass Market Scale', cost:110000, desc:'+10% on every sale' },
];

export const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
export const clock = (mins) => String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');

// Six warung tickets for the day: species + minimum weight + bonus over market price.
export function makeOrders(rng) {
  const dishes = ['Sambal Matah', 'Bakar Rica', 'Kuah Kuning', 'Goreng Kunyit', 'Pepes Daun', 'Asam Pedas'];
  const pool = SPECIES.filter((s) => s.rarity <= 4);
  const orders = [];
  const used = new Set();
  while (orders.length < 6) {
    const s = pool[Math.floor(rng() * pool.length)];
    if (used.has(s.id)) continue;
    used.add(s.id);
    const minKg = +(s.kg[0] + (s.kg[1] - s.kg[0]) * (0.35 + rng() * 0.3)).toFixed(1);
    orders.push({
      species: s.id, name: s.name, dish: dishes[orders.length], minKg,
      bonus: Math.round(s.price * minKg * 0.9 / 1000) * 1000, done: false,
    });
  }
  return orders;
}

// Weighted pick for a spot + depth + tide + gear.
export function pickSpecies(rng, spotIdx, depth, mins, gear) {
  const spot = SPOTS[spotIdx];
  const inTide = mins >= spot.tide[0] && mins <= spot.tide[1];
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.spots[spotIdx] * (s.depth === depth ? 3 : 0.7) / s.rarity;
    if (!inTide) w *= 0.55;
    if (s.id === 'emas') w *= gear.lamp && mins < 420 ? 6 : 0.35;
    if (gear.bait3 && s.rarity >= 3) w *= 1.8;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, s) {
  const t = Math.pow(rng(), 1.6); // small fish common, trophies rare
  return +(s.kg[0] + (s.kg[1] - s.kg[0]) * t).toFixed(2);
}
