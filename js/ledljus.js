// En ledtråd i Resan och i pusslet: ljuset tar biten till sin plats. Det finns tre animationer och slumpen väljer: en gnista ur lampan, glas som går i skärvor eller en strålkastare. Ritas på pusslets duk, och det som når utanför den på effektduken.
// Allt räknas ut ur tiden, inget sparas mellan bildrutorna. Landningen (vågen, nitarna och skimret) är samma som för en köpt ledtråd i en match, se minuten.js.
import { FARG, duk } from './glas.js';
import { normera, rotera, vand } from './pussel.js';
import { GULD, inom, mellan, mjuk, sken } from './minuten.js';
const TAU = Math.PI * 2, slump = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Hur biten låg innan ledtråden: vinkeln och spegelvändningen som ska bort på vägen, närmaste hållet.
export function vridning(gammal, ny) {
  const mal = String(normera(ny));
  for (const speg of [1, -1]) { let c = speg < 0 ? vand(gammal) : normera(gammal); for (let k = 0; k < 4; k++) { if (String(c) === mal) return { vink: (k === 3 ? 1 : -k) * Math.PI / 2, speg }; c = rotera(c); } }
  return { vink: 0, speg: 1 };
}

const TIDER = { gnistan: { traff: 430, lyft: 430, ram: [330, 950], landar: 1500 }, glaset: { traff: 330, lyft: 540, ram: [520, 1100], landar: 1760 }, stralkastaren: { traff: 1120, lyft: 1180, ram: [1080, 1420], landar: 1980 } };
let forra = '';
export function slumpaSlag() { const kvar = Object.keys(TIDER).filter((s) => s !== forra); return (forra = kvar[Math.floor(Math.random() * kvar.length)]); } // aldrig samma två gånger i rad

// Bitens väg: upp i en båge medan den vrids rätt, stannar till ovanför platsen och trycks ner.
function flyg(o, till, t) {
  const { fran, r, vrid, T } = o, u = inom((t - T.lyft) / (T.landar - T.lyft)), k = mjuk(u / 0.78), j = inom((u - 0.78) / 0.22) ** 2.2, hojd = r * 0.8, hall = till.x < o.mitt[0] ? 1 : -1, bage = Math.sin(Math.PI * k);
  const s = mellan(mellan(fran.s, r * 1.3, k), r, j), vink = vrid.vink * (1 - mjuk(u / 0.66)) + hall * bage * 0.16, c = Math.abs(Math.cos(vink)), d = Math.abs(Math.sin(vink)), bx = ((o.w * c + o.h * d) / 2) * s, by = ((o.w * d + o.h * c) / 2) * s;
  const inne = (v, halv, tot) => (2 * halv > tot ? tot / 2 : Math.min(tot - halv, Math.max(halv, v))); // biten är större i luften än på brädet: den får inte sticka ut utanför duken
  return { x: inne(mellan(fran.x, till.x, k) + hall * bage * r * 1.1, bx, o.W), y: Math.max(by, mellan(fran.y, till.y - hojd, k) + hojd * j), s, vink, speg: mellan(vrid.speg, 1, mjuk(u / 0.6)), ljus: Math.max(0.9 * (1 - u * 1.6), 0.16) };
}
function gnista(x, a, b, r, v) { x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.26 : r, w = v + (i * Math.PI) / 4; x.lineTo(a + Math.cos(w) * q, b + Math.sin(w) * q); } x.fill(); }

// Platsen ritas av två ljus som löper åt var sitt håll och möts.
function ritaRam(x, o, till, t) {
  const [a, b] = o.T.ram, k = mjuk((t - a) / (b - a)); if (!k || t > o.T.landar) return; const { r } = o, L = o.varv * r * 0.96, puls = 0.8 + 0.2 * Math.sin((t - b) / 95);
  x.save(); x.translate(till.x - (o.w / 2) * r, till.y - (o.h / 2) * r); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(${GULD},${0.16 * k * puls})`; x.fill(o.kant); x.lineCap = 'round';
  if (k < 1) { x.setLineDash([L * k, L * 1.2]); x.lineDashOffset = 0; }
  for (const [bredd, styrka] of [[0.74, 0.025], [0.62, 0.035], [0.5, 0.05], [0.39, 0.065], [0.29, 0.09], [0.2, 0.13], [0.13, 0.2]]) { x.strokeStyle = `rgba(${GULD},${styrka * puls})`; x.lineWidth = r * bredd; x.stroke(o.kant); }
  x.strokeStyle = 'rgba(255,250,235,.95)'; x.lineWidth = r * 0.06; x.stroke(o.kant); x.restore();
}
function ritaSvans(x, o, till, t) { // ljuset och glasdammet efter biten
  const { r, T } = o; x.save(); x.globalCompositeOperation = 'lighter'; let forra = flyg(o, till, t);
  for (let i = 1; i < 22; i++) { const s = t - i * 17; if (s < T.lyft) break; const q = flyg(o, till, s), l = Math.min(1, Math.hypot(q.x - forra.x, q.y - forra.y) / (r * 0.16)); forra = q; if (l > 0.04) sken(x, q.x, q.y, r * 1.25 * (1 - i / 25), o.ton, 0.2 * l * (1 - i / 22)); }
  for (let i = 0; i < 40; i++) {
    const fodd = T.lyft + (i / 40) * (T.landar - T.lyft) * 0.8, alder = (t - fodd) / (520 + 420 * slump(i)); if (alder <= 0 || alder >= 1) continue; const q = flyg(o, till, fodd), v = slump(i + 60) * TAU, ut = r * (0.35 + 0.8 * slump(i + 90));
    x.fillStyle = i % 3 ? `rgba(${o.ton},${1 - alder})` : `rgba(255,248,225,${1 - alder})`; gnista(x, q.x + Math.cos(v) * ut * (0.5 + alder), q.y + Math.sin(v) * ut * (0.5 + alder) + r * 0.9 * alder * alder, r * (0.07 + 0.13 * slump(i + 30)) * (0.6 + 0.4 * Math.sin(t / 60 + i)), v);
  }
  x.restore();
}
function ritaTraff(x, [a, b], r, q) { if (q < 0 || q >= 1) return; x.globalCompositeOperation = 'lighter'; sken(x, a, b, r * (1.1 + 1.5 * q), GULD, 0.9 * (1 - q)); x.strokeStyle = `rgba(${GULD},${0.8 * (1 - q)})`; x.lineWidth = r * 0.1 * (1 - q); x.beginPath(); x.arc(a, b, r * (0.4 + 1.6 * (1 - (1 - q) ** 3)), 0, TAU); x.stroke(); }

// Från lampan i knappen till biten i hyllan. a och b är punkter på skärmen.
function ritaLampljus(x, a, b, r, t, framme) {
  x.globalCompositeOperation = 'lighter'; const g = t / (framme + 260); if (g < 1) sken(x, ...a, r * (0.8 + 0.9 * Math.sin(Math.PI * g)), GULD, 0.85 * Math.sin(Math.PI * g));
  const f = inom((t - 70) / (framme - 70)), vag = (u) => { const e = u * u * (1.7 - 0.7 * u), n = 1 - e, m = [a[0] + (b[0] - a[0]) * 0.35, Math.min(a[1], b[1]) - r * 2.1]; return [n * n * a[0] + 2 * n * e * m[0] + e * e * b[0], n * n * a[1] + 2 * n * e * m[1] + e * e * b[1]]; }; if (f <= 0 || t > framme + 40) return;
  for (let i = 16; i > 0; i--) { const u = f - i * 0.03; if (u > 0) sken(x, ...vag(u), r * 0.42 * (1 - i / 19), GULD, 0.36 * (1 - i / 17)); }
  sken(x, ...vag(f), r * 0.85, GULD, 0.8); sken(x, ...vag(f), r * 0.28, '255,255,255', 1);
}

// ---------- Glaset: biten går i skärvor ----------
function skarvor(o) { // varje ruta blir åtta trianglar. Hörn inne i biten flyttas lite, så att skärvorna blir olika
  const { celler, r, w, h } = o, har = new Set(celler.flatMap(([a, d]) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => `${a * 2 + i},${d * 2 + j}`))), ut = [];
  const horn = (i, j) => { const inne = [[0, 0], [-1, 0], [0, -1], [-1, -1]].every(([a, d]) => har.has(`${i + a},${j + d}`)), n = i * 31 + j * 17, q = inne ? 0.26 : 0; return [(i / 2 - w / 2 + (slump(n) - 0.5) * q * 1.5) * r, (j / 2 - h / 2 + (slump(n + 5) - 0.5) * q * 1.5) * r]; };
  for (const n of har) { const [i, j] = n.split(',').map(Number), [a, b, c, d] = [horn(i, j), horn(i + 1, j), horn(i + 1, j + 1), horn(i, j + 1)]; ut.push(...((i + j) % 2 ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]])); }
  return ut.map((tri, n) => ({ tri, c: [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3], vanta: slump(n + 3) * 0.6 + (n / ut.length) * 0.4, fas: (n % 2) * Math.PI + slump(n + 40) * 0.9, varv: slump(n + 70) < 0.5 ? 1 : -1, ut: 0.7 + 0.6 * slump(n + 80) }));
}
const triangel = (x, t) => { x.beginPath(); x.moveTo(...t[0]); x.lineTo(...t[1]); x.lineTo(...t[2]); x.closePath(); };
function glasmonster(x, o) { // biten ritas en gång, och varje skärva fylls med sin del av den
  if (!o.monster) { const k = document.createElement('canvas'), q = duk(k, (o.w + 1) * o.r, (o.h + 1) * o.r), s = q.getTransform().a; q.translate(o.r / 2, o.r / 2); o.rita(q, o.r); o.monster = x.createPattern(k, 'no-repeat'); o.monster.setTransform(new DOMMatrix([1 / s, 0, 0, 1 / s, -(o.w / 2 + 0.5) * o.r, -(o.h / 2 + 0.5) * o.r])); }
  return o.monster;
}
function ritaSkarvor(x, o, till, t) {
  const { fran, r, vrid, T } = o; o.skarvor ??= skarvor(o);
  if (t < T.lyft) { const k = inom((t - T.traff) / (T.lyft - T.traff - 40)); if (!k) return; x.save(); x.translate(fran.x, fran.y); x.scale(vrid.speg * fran.s / r, fran.s / r); x.rotate(vrid.vink); x.strokeStyle = `rgba(255,252,240,${0.95 * k})`; x.lineWidth = r * 0.05; x.lineJoin = 'round'; for (const q of o.skarvor) if (q.vanta < k) { triangel(x, q.tri); x.stroke(); } x.restore(); return; } // sprickorna
  const LANGD = 800, SPRID = T.landar - T.lyft - LANGD - 40, dx = till.x - fran.x, dy = till.y - fran.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, vidd = Math.min(r * 1.5, l * 0.45), fyll = glasmonster(x, o), lista = [];
  for (const q of o.skarvor) {
    const u = inom((t - T.lyft - q.vanta * SPRID) / LANGD), e = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2, b = Math.sin(Math.PI * e), v = q.fas + e * TAU * 1.15, djup = Math.sin(v) * b, sida = Math.cos(v) * b * vidd * q.ut;
    const c0 = Math.cos(vrid.vink), s0 = Math.sin(vrid.vink), f = fran.s / r, a0 = fran.x + (q.c[0] * c0 - q.c[1] * s0) * f * vrid.speg, d0 = fran.y + (q.c[0] * s0 + q.c[1] * c0) * f; // där skärvan satt i biten i hyllan
    const spr = Math.sin(Math.PI * inom(u * 2.2)) * r * 0.5; lista.push({ q, u, e, djup, a: Math.min(o.W - r * 0.12, Math.max(r * 0.12, mellan(a0, till.x + q.c[0], e) + nx * sida + (a0 - fran.x) / r * spr)), d: mellan(d0, till.y + q.c[1], e) + ny * sida + (d0 - fran.y) / r * spr, landade: t - T.lyft - q.vanta * SPRID - LANGD });
  }
  lista.sort((a, b) => a.djup - b.djup); x.save(); x.globalCompositeOperation = 'lighter';
  for (const s of lista) if (s.u > 0 && s.u < 1) sken(x, s.a, s.d, r * 0.62, o.ton, 0.17 * Math.sin(Math.PI * s.u)); // ljuset runt strömmen
  x.globalCompositeOperation = 'source-over';
  for (const { q, u, e, djup, a, d, landade } of lista) {
    const n = vrid.speg < 0 ? 3 : 2, tipp = Math.cos(Math.PI * n * (1 - e)), sk = mellan(fran.s / r, 1, e) * (1 + 0.4 * djup), glimt = landade >= 0 ? Math.max(0, 0.85 * (1 - landade / 200)) : u > 0 ? 0.75 * Math.abs(tipp) ** 14 * Math.sin(Math.PI * u) + 0.12 : 0.12;
    x.save(); x.translate(a, d); x.scale(sk * (Math.abs(tipp) < 0.08 ? 0.08 : tipp), sk); x.rotate((vrid.vink + q.varv * TAU) * (1 - e)); x.translate(-q.c[0], -q.c[1]); triangel(x, q.tri); x.fillStyle = fyll; x.fill(); x.fillStyle = `rgba(255,253,244,${glimt})`; x.fill();
    if (u > 0 && u < 1) { x.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(Math.PI * u)})`; x.lineWidth = r * 0.03; x.stroke(); } x.restore();
  }
  x.restore();
}

// ---------- Strålkastaren letar över brädet ----------
function kaglan(o, till, t) { // ljuskäglans mitt och storlek på brädet
  const { x: a, y: b, b: B, h: H } = o.bradet, P = [[a + B * 0.12, b + H * 0.8], [a + B * 0.9, b + H * 0.62], [a + B * 0.14, b + H * 0.24], [till.x, till.y]], u = mjuk((t - 60) / 1020) * 3, i = Math.min(2, Math.floor(u)), f = u - i, q = (n) => P[Math.max(0, Math.min(3, n))];
  const cr = (k) => { const [p0, p1, p2, p3] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3); }, las = inom((t - 1060) / 260), stor = (Math.max(o.w, o.h) / 2 + 0.75) * o.r;
  return [cr(0), cr(1), mellan(o.r * 1.75, stor, mjuk(las)) + Math.sin(Math.PI * las) * o.r * 0.35];
}
function ritaStralkastare(x, o, till, t, { left, top }) {
  const pa = mjuk(t / 260) * (1 - mjuk((t - o.T.landar) / 420)); if (pa <= 0) return; const [a, b, R] = kaglan(o, till, t), k = [a + left, b + top], bit = t < o.T.landar ? flyg(o, till, t) : till, hal = (p, q, r1, styrka) => { const g = x.createRadialGradient(p, q, 0, p, q, r1); g.addColorStop(0, `rgba(0,0,0,${styrka})`); g.addColorStop(0.62, `rgba(0,0,0,${styrka})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(p - r1, q - r1, r1 * 2, r1 * 2); };
  x.fillStyle = `rgba(4,8,8,${0.76 * pa})`; x.fillRect(0, 0, innerWidth, innerHeight); x.globalCompositeOperation = 'destination-out'; hal(...k, R * 1.25, 1); { const s = mjuk((t - 700) / 420); if (s) hal(bit.x + left, bit.y + top, bit.s * (Math.max(o.w, o.h) / 2 + 1), s); }
  x.globalCompositeOperation = 'lighter'; const kalla = [innerWidth / 2 + (k[0] - innerWidth / 2) * 0.25, -70], l = Math.hypot(k[0] - kalla[0], k[1] - kalla[1]), v = Math.atan2(k[1] - kalla[1], k[0] - kalla[0]);
  { // käglan: mjuk åt sidorna (konisk toning) och svagare ju längre ner den når. Ritas liten och förstoras, då blir den ännu mjukare
    const q = 0.4, d = (o.kagla ??= document.createElement('canvas')); d.width = innerWidth * q; d.height = innerHeight * q; const y = d.getContext('2d'); y.scale(q, q);
    const w = Math.asin(Math.min(0.9, (R * 1.12) / l)), c = y.createConicGradient(v - Math.PI, ...kalla); for (let i = -10; i <= 10; i++) c.addColorStop(0.5 + (i / 10) * (w / TAU), `rgba(255,232,186,${(1 - (i / 10) ** 2) ** 1.5})`); y.fillStyle = c; y.fillRect(0, 0, innerWidth, innerHeight);
    y.globalCompositeOperation = 'destination-in'; const g = y.createRadialGradient(...kalla, 0, ...kalla, l + R); for (const [p, f] of [[0, 0.62], [0.35, 0.36], [0.7, 0.2], [0.88, 0.1], [1, 0]]) g.addColorStop(p, `rgba(0,0,0,${f})`); y.fillStyle = g; y.fillRect(0, 0, innerWidth, innerHeight);
    x.globalAlpha = pa; x.drawImage(d, 0, 0, innerWidth, innerHeight); x.globalAlpha = 1; const p = x.createRadialGradient(...k, 0, ...k, R * 1.2); for (const [e, f] of [[0, 0.2], [0.55, 0.15], [0.8, 0.07], [1, 0]]) p.addColorStop(e, `rgba(255,226,170,${f * pa})`); x.fillStyle = p; x.beginPath(); x.arc(...k, R * 1.2, 0, TAU); x.fill();
  }
  for (let i = 0; i < 34; i++) { const f = (slump(i) + t / (5200 + 3000 * slump(i + 9))) % 1, w = (slump(i + 20) - 0.5) * 1.7 * Math.asin(Math.min(0.9, R / l)), q = l * (0.25 + 0.75 * f); x.fillStyle = `rgba(255,240,208,${pa * 0.75 * Math.sin(Math.PI * f) * (0.5 + 0.5 * Math.sin(t / 170 + i * 2))})`; x.beginPath(); x.arc(kalla[0] + Math.cos(v + w) * q, kalla[1] + Math.sin(v + w) * q, 0.8 + 1.3 * slump(i + 33), 0, TAU); x.fill(); } // damm i ljuset
}

export function ritaLjusvag(x, a, b, r, s) { // ljuset och tryckvågen vid nedslaget, ovanpå hela skärmen så att inget klipps vid dukens kant. s = ms sedan nedslaget
  x.globalCompositeOperation = 'lighter'; if (s < 300) sken(x, a, b, r * 3.6, GULD, 0.75 * (1 - s / 300) ** 1.4);
  for (const [start, langd, bredd, langt, styrka] of [[0, 640, 1.5, 6.2, 0.34], [100, 700, 0.8, 7.4, 0.16]]) { // mjuk våg: tunn och ljus i framkanten, tonar ut bakåt
    const k = (s - start) / langd; if (k <= 0 || k >= 1) continue; const R = r * (0.6 + langt * (1 - (1 - k) ** 3)), in_ = Math.max(0, R - r * bredd), f = styrka * (1 - k) ** 1.6, g = x.createRadialGradient(a, b, in_, a, b, R + r * 0.12); g.addColorStop(0, `rgba(${GULD},0)`); g.addColorStop(0.6, `rgba(${GULD},${f * 0.35})`); g.addColorStop(0.9, `rgba(255,244,214,${f * 1.7})`); g.addColorStop(1, 'rgba(255,244,214,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, R + r * 0.12, 0, TAU); x.arc(a, b, in_, TAU, 0, true); x.fill();
  }
}

// o: fran { x, y, s }, celler, farg, r, w, h, W (dukens bredd), varv (antal kantsidor), kant, vrid, mitt, bradet, knapp [x, y] på skärmen, rita(x, r)
export function ledljus(slag, o) {
  const T = o.T = TIDER[slag]; o.ton = o.farg === undefined ? GULD : String(FARG[o.farg].bas);
  return { landar: T.landar, toner: { gnistan: [587, 784, 1175], glaset: [1568, 1319, 1760, 2093, 1976, 2349], stralkastaren: [196, 247, 294, 370, 440, 587] }[slag],
    bit(t, till) { // var och hur biten ska ritas, eller null när den är i skärvor
      if (slag === 'glaset' && t >= T.lyft) return null; if (t >= T.lyft) return flyg(o, till, t); const n = inom((t - T.traff + 90) / 200), d = slag === 'glaset' ? n * o.fran.s * 0.06 : 0; return { ...o.fran, x: o.fran.x + Math.sin(t / 9) * d, y: o.fran.y + Math.cos(t / 11) * d, vink: o.vrid.vink, speg: o.vrid.speg, ljus: (slag === 'glaset' ? 0.45 : 0.9) * n };
    },
    under(x, t, till) { ritaRam(x, o, till, t); if (slag !== 'glaset' && t > T.lyft) ritaSvans(x, o, till, t); },
    over(x, t, till) { if (slag === 'glaset' && t < T.landar) ritaSkarvor(x, o, till, t); },
    ovanpa(x, t, till, ruta) { if (slag === 'stralkastaren') return ritaStralkastare(x, o, till, t, ruta); const dit = [ruta.left + o.fran.x, ruta.top + o.fran.y], r = Math.max(24, o.r); ritaLampljus(x, o.knapp, dit, r, t, T.traff); ritaTraff(x, dit, r, (t - T.traff) / 380); },
    ms: slag === 'stralkastaren' ? T.landar + 430 : T.traff + 380 };
}
