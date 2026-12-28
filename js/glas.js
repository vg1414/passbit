// Ritar bitarna som slipat glas. Varje bit blir en enda form med rundade hörn.
export const FARG = [
  { namn: 'Lime', bas: [186, 214, 92], mork: [92, 122, 20] },
  { namn: 'Rosa', bas: [244, 146, 176], mork: [170, 52, 98] },
  { namn: 'Himmel', bas: [104, 198, 236], mork: [16, 104, 152] },
  { namn: 'Sand', bas: [240, 206, 142], mork: [160, 112, 44] },
  { namn: 'Syren', bas: [178, 160, 244], mork: [88, 66, 178] },
  { namn: 'Mint', bas: [128, 226, 182], mork: [24, 128, 88] },
  { namn: 'Korall', bas: [242, 128, 92], mork: [164, 54, 26] },
  { namn: 'Pärla', bas: [214, 222, 226], mork: [104, 118, 128] },
];
const GRA = { bas: [150, 150, 152], mork: [84, 84, 88] };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Går runt formens ytterkant och ger hörnpunkterna i ordning, medsols.
function kontur(celler) {
  const har = new Set(celler.map(([x, y]) => x + ',' + y)), fran = new Map();
  const kant = (x, y, dx, dy) => fran.set(x + ',' + y, [x + dx, y + dy]);
  for (const [x, y] of celler) {
    if (!har.has(x + ',' + (y - 1))) kant(x, y, 1, 0);
    if (!har.has(x + 1 + ',' + y)) kant(x + 1, y, 0, 1);
    if (!har.has(x + ',' + (y + 1))) kant(x + 1, y + 1, -1, 0);
    if (!har.has(x - 1 + ',' + y)) kant(x, y + 1, 0, -1);
  }
  const start = [...fran.keys()][0], p = [];
  let k = start;
  do { p.push(k.split(',').map(Number)); k = fran.get(k).join(','); } while (k !== start);
  return p.filter((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
    return !((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]));
  });
}

function vag(punkter, r, indrag, radie) {
  const n = punkter.length, q = punkter.map((b, i) => {
    const a = punkter[(i + n - 1) % n], c = punkter[(i + 1) % n];
    const i1 = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], i2 = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
    return [b[0] * r + (-i1[1] - i2[1]) * indrag, b[1] * r + (i1[0] + i2[0]) * indrag];
  });
  const v = new Path2D(), s = q[0], e = q[n - 1];
  v.moveTo((s[0] + e[0]) / 2, (s[1] + e[1]) / 2);
  q.forEach((b, i) => { const c = q[(i + 1) % n]; v.arcTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, radie); });
  v.closePath();
  return v;
}

// celler = rutor, r = rutans storlek. lage: 'lagd' | 'lyft' | 'nej'
export function ritaBit(ctx, celler, r, farg, { lage = 'lagd', ljus = 0 } = {}) {
  const f = lage === 'nej' ? GRA : FARG[farg], punkter = kontur(celler);
  const yttre = vag(punkter, r, r * 0.045, r * 0.24), inre = vag(punkter, r, r * 0.13, r * 0.17);
  const xs = celler.map((c) => c[0]), ys = celler.map((c) => c[1]);
  const x0 = Math.min(...xs) * r, y0 = Math.min(...ys) * r, x1 = (Math.max(...xs) + 1) * r, y1 = (Math.max(...ys) + 1) * r;
  ctx.save();
  if (lage === 'nej') ctx.globalAlpha *= 0.72;

  ctx.save(); // skugga med lite färg, som ljus genom glas
  ctx.shadowColor = rgba(f.mork, 0.55); ctx.shadowBlur = r * 0.35 * ctx.getTransform().a; ctx.shadowOffsetY = r * 0.1 * ctx.getTransform().a;
  ctx.fillStyle = rgba(f.mork, 1); ctx.fill(yttre); ctx.restore();

  let g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(f.bas, 0.98)); g.addColorStop(0.55, rgba(f.bas, 0.74)); g.addColorStop(1, rgba(f.bas, 0.9));
  ctx.fillStyle = g; ctx.fill(yttre);

  ctx.save(); ctx.clip(inre); // slipad ovansida: varje ruta bryter ljuset
  for (const [x, y] of celler) {
    const cx = x * r, cy = y * r;
    g = ctx.createLinearGradient(cx, cy, cx + r, cy + r);
    g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(0.48, 'rgba(255,255,255,.05)');
    g.addColorStop(0.52, rgba(f.mork, 0.10)); g.addColorStop(1, rgba(f.mork, 0.34));
    ctx.fillStyle = g; ctx.fillRect(cx, cy, r, r);
  }
  const har = new Set(celler.map(([x, y]) => x + ',' + y));
  ctx.lineWidth = Math.max(0.5, r * 0.035); ctx.strokeStyle = rgba(f.mork, 0.42); ctx.beginPath();
  for (const [x, y] of celler) {
    if (har.has(x + 1 + ',' + y)) { ctx.moveTo((x + 1) * r, y * r); ctx.lineTo((x + 1) * r, (y + 1) * r); }
    if (har.has(x + ',' + (y + 1))) { ctx.moveTo(x * r, (y + 1) * r); ctx.lineTo((x + 1) * r, (y + 1) * r); }
  }
  ctx.stroke(); ctx.restore();

  g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.3, y1); // blank fasad kant
  g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, rgba(f.mork, 0.75));
  ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, r * 0.055); ctx.stroke(inre);
  if (ljus > 0) { ctx.fillStyle = `rgba(255,255,255,${ljus})`; ctx.fill(yttre); }
  if (lage === 'lyft') { ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.stroke(yttre); }
  if (lage === 'nej') { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([r * 0.2, r * 0.18]); ctx.lineWidth = 1; ctx.stroke(yttre); }
  ctx.restore();
}

export function duk(canvas, b, h, tak = 3) { // tak: högsta skärpan. Lägre är lättare att rita
  const s = Math.min(tak, window.devicePixelRatio || 1);
  canvas.width = Math.round(b * s); canvas.height = Math.round(h * s);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(s, 0, 0, s, 0, 0);
  return ctx;
}

// Startsidans bild: en form som fylls bit för bit.
const MOTIV = [
  [0, [[0, 1], [0, 2], [0, 3], [1, 3]]], [3, [[1, 1], [1, 2], [2, 2], [2, 3]]], [2, [[1, 0], [2, 0], [2, 1], [3, 1], [3, 0]]],
  [4, [[3, 2], [3, 3], [4, 3], [3, 4], [2, 4]]], [1, [[4, 1], [5, 1], [4, 2], [5, 2]]],
];
export const MOTIVFORM = MOTIV.flatMap((m) => m[1]);
export function ritaForm(ctx, celler, r) { // den tomma formen, som en grund fördjupning
  const v = vag(kontur(celler), r, -r * 0.06, r * 0.26);
  ctx.save();
  ctx.fillStyle = '#0b1211'; ctx.fill(v);
  ctx.save(); ctx.clip(v); ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = r * 0.4 * ctx.getTransform().a; ctx.shadowOffsetY = r * 0.12 * ctx.getTransform().a;
  ctx.strokeStyle = '#000'; ctx.lineWidth = r * 0.12; ctx.stroke(v); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (const [x, y] of celler) { ctx.beginPath(); ctx.roundRect((x + 0.06) * r, (y + 0.06) * r, r * 0.88, r * 0.88, r * 0.16); ctx.fill(); }
  ctx.strokeStyle = 'rgba(226,240,232,.34)'; ctx.lineWidth = Math.max(1, r * 0.035); ctx.stroke(v);
  ctx.restore();
}
export function ritaMotiv(ctx, b, h, tid = 1) {
  const r = Math.min(b / 7, h / 6);
  ctx.translate((b - 6 * r) / 2, (h - 5 * r) / 2);
  ritaForm(ctx, MOTIVFORM, r);
  MOTIV.forEach(([f, c], i) => {
    const t = Math.min(1, Math.max(0, tid * 2.2 - i * 0.28)), e = 1 - (1 - t) ** 3;
    if (t === 0) return;
    // Sista biten stannar strax ovanför sin plats: det är din tur.
    const ovan = i === 4 ? 0.5 : 0;
    ctx.save(); ctx.globalAlpha = Math.min(1, t * 3); ctx.translate(ovan * r * e, ((1 - e) * -2.4 - ovan) * r); ritaBit(ctx, c, r, f, { ljus: 0.45 * (1 - t) }); ctx.restore();
  });
}

// Ikonen: en bit som är på väg in på sin plats.
export function ritaMarke(ctx, s) {
  const r = s / 3.4;
  ctx.save(); ctx.translate(0, 0.4 * r);
  ritaBit(ctx, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], r, 0);
  ctx.translate(0.4 * r, -0.4 * r);
  ritaBit(ctx, [[1, 0], [2, 0], [1, 1], [2, 1]], r, 1);
  ctx.restore();
}

// Den senast lagda biten: kanten andas och ett ljusstråk glider genom glaset. sek = null ger bara en stilla kant.
export function ritaSkimmer(ctx, celler, r, sek, skala) { // med skala används ett färdigt sken, det är mycket lättare
  const punkter = kontur(celler), kant = vag(punkter, r, r * 0.08, r * 0.2), v = sek === null ? 0.6 : 0.5 - 0.5 * Math.cos(sek * Math.PI * 2 / 2.4);
  ctx.save();
  if (sek !== null) {
    const summor = celler.map(([x, y]) => x + y), fran = Math.min(...summor) - 2, till = Math.max(...summor) + 4;
    const m = (fran + (till - fran) * ((sek / 2.4) % 1)) * r / 2, b = r * 0.75, g = ctx.createLinearGradient(m - b, m - b, m + b, m + b);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill(kant);
  }
  ctx.strokeStyle = `rgba(255,255,255,${0.3 + 0.55 * v})`; ctx.lineWidth = r * 0.1;
  if (skala) { ctx.stroke(kant); laggSken(ctx, celler, r, skala, '255,255,255', 0.1, 0.45, 0.8 * (0.3 + 0.55 * v) * Math.min(1, v * 1.3)); ctx.restore(); return; }
  ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = r * 0.45 * v * ctx.getTransform().a; ctx.stroke(kant);
  ctx.restore();
}

// Bitens ytterkant som Path2D, för den som vill rita något inuti den.
export const bitKant = (celler, r) => vag(kontur(celler), r, r * 0.045, r * 0.24);

// En rund toning som färdig bild, en per namn. Att förstora och bleka den kostar nästan inget.
const prickar = new Map();
export function prick(namn, stopp) {
  let c = prickar.get(namn); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), m = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  stopp.forEach(([p, f]) => m.addColorStop(p, f)); x.fillStyle = m; x.fillRect(0, 0, 256, 256); prickar.set(namn, c); return c;
}
// Dimma över rutor. dis: 'x,y' -> täthet 0–1
export function ritaDis(ctx, dis, r) {
  const moln = (mx, my, l, bild, styrka) => { ctx.globalAlpha = fore * styrka; ctx.drawImage(bild, mx - l, my - l, l * 2, l * 2); }, fore = ctx.globalAlpha;
  const rutor = [...dis].filter(([, a]) => a > 0).map(([k, a]) => [...k.split(',').map(Number), a]);
  for (const [x, y, a] of rutor) moln((x + 0.5) * r, (y + 0.5) * r, r * 1.12, prick('dis', [[0, 'rgb(92,112,117)'], [0.66, 'rgb(88,108,113)'], [1, 'rgba(88,108,113,0)']]), a); // tät över hela rutan, mjuk utanför
  for (const [x, y, a] of rutor) { const v = (x * 7 + y * 13) % 5; moln((x + 0.2 + v * 0.15) * r, (y + 0.3 + ((v * 3) % 5) * 0.1) * r, r * (0.8 + v * 0.12), prick('sloja', [[0, 'rgb(190,208,211)'], [1, 'rgba(190,208,211,0)']]), 0.26 * a); } ctx.globalAlpha = fore; // ljusare slöjor, olika stora
}
let nitbild;
function nit() { // 128 punkter = 0,4 av en ruta
  if (nitbild) return nitbild; nitbild = document.createElement('canvas'); nitbild.width = nitbild.height = 128; const x = nitbild.getContext('2d'), q = 320, a = 64, m = x.createRadialGradient(a - q * 0.04, a - q * 0.05, 0, a, a, q * 0.13); m.addColorStop(0, '#fbfdfc'); m.addColorStop(0.55, '#a9b5b3'); m.addColorStop(1, '#4a5755');
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(a, a + q * 0.03, q * 0.14, 0, 7); x.fill(); x.fillStyle = m; x.beginPath(); x.arc(a, a, q * 0.12, 0, 7); x.fill(); return nitbild;
}
// Små metallnitar: biten sitter fast.
export function ritaNitar(ctx, celler, s, storlek = 1) {
  if (storlek <= 0) return; const q = s * storlek;
  for (const [x, y] of celler) {
    const l = q * 0.2; ctx.drawImage(nit(), (x + 0.5) * s - l, (y + 0.5) * s - l, l * 2, l * 2);
  }
}
// En pusselbit med motiv. ur = bitens plats i bilden, som är 8 x 8 rutor.
export function ritaMotivbit(ctx, celler, r, bild, ur, lyft) { // ur: bitens plats i bilden och hur många rutor bilden är bred
  const v = bitKant(celler, r), q = ctx.getTransform().a;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = r * 0.25 * q; ctx.shadowOffsetY = r * 0.08 * q; ctx.fillStyle = '#1a2422'; ctx.fill(v); ctx.restore();
  ctx.save(); ctx.clip(v); ctx.drawImage(bild, -ur[0] * r, -ur[1] * r, ur[2] * r, ur[2] * r); ctx.restore();
  ctx.save(); ctx.strokeStyle = lyft ? '#fff' : 'rgba(255,255,255,.5)'; ctx.lineWidth = lyft ? Math.max(1.5, r * 0.07) : Math.max(0.8, r * 0.035); ctx.stroke(v); ctx.restore();
}

// ---------- Färdiga bilder ----------
// Skuggor och toningar är dyra att räkna ut. Under pusslandet ritas därför varje bit en gång på en egen liten duk, och sedan läggs bara den färdiga bilden ut, 60 gånger i sekunden.
const lager = new Map(), namn = new WeakMap(), TAK = 110, MINNE = 16e6; let punkter = 0; // de som inte har använts på länge kastas, när de är för många eller tillsammans har fler än 16 miljoner bildpunkter (64 MB)
const form = (celler) => { let n = namn.get(celler); if (!n) namn.set(celler, (n = celler.join(' '))); return n; };
export function slappBilder() { for (const b of lager.values()) b.c.width = 0; lager.clear(); punkter = 0; }
function fardig(nyckel, celler, r, skala, luft, rita) { // luft: hur långt skuggan når utanför rutorna
  const k = `${nyckel}|${form(celler)}|${r}|${skala}`; let b = lager.get(k); if (b) { lager.delete(k); lager.set(k, b); return b; }
  const kant = Math.ceil(luft * r * skala), w = Math.ceil((Math.max(...celler.map((c) => c[0])) + 1) * r * skala) + kant * 2, h = Math.ceil((Math.max(...celler.map((c) => c[1])) + 1) * r * skala) + kant * 2, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.setTransform(skala, 0, 0, skala, kant, kant); rita(x); b = { c, kant, w: w / skala, h: h / skala, x: kant / skala, yta: bitKant(celler, r) }; lager.set(k, b); punkter += w * h;
  while (lager.size > TAK || (punkter > MINNE && lager.size > 24)) { const [gammal, g] = lager.entries().next().value; punkter -= g.c.width * g.c.height; g.c.width = 0; lager.delete(gammal); }
  return b;
}
function laggUt(ctx, b, skala) {
  const m = ctx.getTransform(); if (m.b || m.c || Math.abs(m.a - skala) > 1e-4 || Math.abs(m.d - skala) > 1e-4) return ctx.drawImage(b.c, -b.x, -b.x, b.w, b.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b.c, Math.round(m.e) - b.kant, Math.round(m.f) - b.kant); ctx.setTransform(m); // ligger den rakt: pixel mot pixel, så att den blir helt skarp
}
// En bit i storleken s. r är storleken på den färdiga bilden, som sedan förminskas eller förstoras till s.
export function laggBit(ctx, celler, s, farg, { r = s, skala = 1, lyft = false, ljus = 0, bild = null, ur = null } = {}) {
  const b = bild ? fardig(`m${ur}${lyft}`, celler, r, skala, 0.55, (x) => ritaMotivbit(x, celler, r, bild, ur, lyft)) : fardig(`b${farg}${lyft}`, celler, r, skala, 0.75, (x) => ritaBit(x, celler, r, farg, { lage: lyft ? 'lyft' : 'lagd' }));
  ctx.save(); if (ctx.globalAlpha < 1) ctx.globalAlpha = 1 - (1 - ctx.globalAlpha) ** 1.35; /* en halvt genomskinlig bit får samma mättnad som när lagren ritades vart för sig */ if (r !== s) ctx.scale(s / r, s / r); laggUt(ctx, b, skala); if (ljus > 0) { ctx.fillStyle = `rgba(255,255,255,${ljus})`; ctx.fill(b.yta); } ctx.restore();
}
export const laggForm = (ctx, celler, r, skala) => laggUt(ctx, fardig('form', celler, r, skala, 0.3, (x) => ritaForm(x, celler, r)), skala);
// Bara det suddiga skenet runt bitens kant, inte själva linjen. Bilden har full styrka, sedan bleks den med styrka.
export function laggSken(ctx, celler, r, skala, farg, bredd, sudd, styrka) {
  if (styrka <= 0) return; const b = fardig(`s${farg}${bredd}${sudd}`, celler, r, skala, sudd * 1.6 + 0.1, (x) => { const bort = 5000; x.shadowColor = `rgb(${farg})`; x.shadowBlur = r * sudd * skala; x.shadowOffsetX = bort * skala; x.translate(-bort, 0); x.strokeStyle = '#000'; x.lineWidth = r * bredd; x.stroke(bitKant(celler, r)); }); // linjen ritas utanför duken, bara skuggan hamnar på den
  ctx.save(); ctx.globalAlpha *= Math.min(1, styrka); laggUt(ctx, b, skala); ctx.restore();
}
