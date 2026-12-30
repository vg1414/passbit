// Korten på Spela själv: Resan visar världen man är i, Dagens bana ett kalenderblad med svävande glasbitar.
import { $, GAVUPP, el, klocka, knapp, minne } from './bas.js';
import { duk, ritaBit, ritaForm } from './glas.js';
import { NIVAER, matt, skapaPussel } from './pussel.js';
import { forstaI, infoFor, nivaerI, varldFor, varldsform } from './resa.js';
import { arKlar, klara, sparr } from './framsteg.js';
import { partikel } from './fira.js';
import { stilla } from './effekter.js';
import { idag } from './topplista.js';
import { lobbyluft } from './lobbyluft.js';

const BLOCK = [[0, 0], [1, 0], [0, 1], [1, 1]], TRE = [[[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]]];
function bild(b, h, rita) { const c = document.createElement('canvas'), x = duk(c, b, h); rita(x); return { c, b, h }; } // ritas en gång, sedan flyttas bara den färdiga bilden
const lagg = (x, s, a, b) => x.drawImage(s.c, a, b, s.b, s.h);
let ruta = 0;
export const slutaSjalv = () => cancelAnimationFrame(ruta);

const framme = () => { const s = sparr(); return s ? s.niva || klara() : klara() + 1; }; // fattas en nivå eller pusslet är man kvar i den gamla världen
function resan(c) {
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), n = framme(), v = varldFor(n), varld = infoFor(v), f = varldsform(v), r = Math.min((H - 26) / f.h, 30), fx = W - f.b * r - 26, fy = (H - f.h * r) / 2, { form } = f;
  const [na, nd, ns] = f.platser[n - forstaI(v)], plats = [na + ns / 2, nd + ns / 2];
  const botten = bild(W, H, (q) => {
    const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, varld.mork); g.addColorStop(1, varld.ljus); q.fillStyle = g; q.fillRect(0, 0, W, H); const sk = q.createRadialGradient(W * 0.82, 0, 0, W * 0.82, 0, W * 0.7); sk.addColorStop(0, varld.glans + '66'); sk.addColorStop(1, varld.glans + '00'); q.fillStyle = sk; q.fillRect(0, 0, W, H);
    [[0.74, 13, 62, 0.09], [0.87, 10, 44, 0.13]].forEach(([y, hojd, l, a], i) => { q.fillStyle = varld.glans; q.globalAlpha = a; q.beginPath(); q.moveTo(0, H); for (let k = 0; k <= W; k += 6) q.lineTo(k, H * y - hojd * Math.sin(k / l + v + i * 2)); q.lineTo(W, H); q.fill(); }); q.globalAlpha = 1;
    q.translate(fx, fy); ritaForm(q, form, r);
    f.platser.forEach(([a, d, s], i) => { const k = forstaI(v) + i; if (!arKlar(k)) return; q.save(); q.translate(a * r, d * r); ritaBit(q, s === 2 ? BLOCK : [[0, 0]], r, (k * 7 + 2) % 6); q.restore(); });
  });
  const korn = Array.from({ length: 9 }, (_, i) => ({ a: Math.random(), b: Math.random(), s: 0.55 + Math.random() * 0.4, f: Math.random() * 6, i }));
  return (t) => {
    lagg(x, botten, 0, 0);
    for (const k of korn) { const p = (k.b + t * 0.03 * k.s) % 1; x.save(); x.globalAlpha = 0.75 * Math.sin(p * Math.PI); x.translate(k.a * W + Math.sin(t * 0.8 + k.f) * 9, partikel(v).upp ? H * (1.1 - p * 1.2) : H * (p * 1.2 - 0.1)); x.rotate(Math.sin(t * 0.5 + k.f) * 0.6); x.scale(k.s, k.s); partikel(v).rita(x, k.i, t); x.restore(); }
    const puls = 0.5 + 0.5 * Math.sin(t * 3), a = fx + plats[0] * r, b = fy + plats[1] * r; // nästa nivå blinkar
    const g = x.createRadialGradient(a, b, 0, a, b, r * 1.7); g.addColorStop(0, varld.glans + 'aa'); g.addColorStop(1, varld.glans + '00'); x.globalAlpha = 0.45 + 0.55 * puls; x.fillStyle = g; x.fillRect(a - r * 1.7, b - r * 1.7, r * 3.4, r * 3.4); x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, r * (0.15 + 0.05 * puls), 0, 7); x.fill();
  };
}

function dagen(c, gjord, tid) {
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), datum = new Date(idag() + 'T12:00:00Z'), F = (val) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', ...val }).format(datum), klarad = gjord && tid < GAVUPP;
  const botten = bild(W, H, (q) => { const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f7dca0'); g.addColorStop(0.55, '#f4b47e'); g.addColorStop(1, '#e9829a'); q.fillStyle = g; q.fillRect(0, 0, W, H); q.translate(W - 82, H / 2 + 6); q.fillStyle = 'rgba(255,250,225,.2)'; for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(W, -W * 0.09); q.lineTo(W, W * 0.09); q.fill(); } });
  const blad = bild(112, 122, (q) => { // kalenderbladet
    q.translate(10, 8); q.save(); q.shadowColor = 'rgba(110,40,50,.45)'; q.shadowBlur = 26; q.shadowOffsetY = 9; q.fillStyle = '#fffaf0'; q.beginPath(); q.roundRect(0, 0, 92, 100, 15); q.fill(); q.restore(); q.save(); q.beginPath(); q.roundRect(0, 0, 92, 100, 15); q.clip(); q.fillStyle = '#d9536f'; q.fillRect(0, 0, 92, 27); q.restore();
    q.textAlign = 'center'; q.textBaseline = 'middle'; const skriv = (t, y, px, f, w = 700) => { q.font = `${w} ${px}px system-ui, -apple-system, sans-serif`; q.fillStyle = f; q.fillText(t, 46, y); }; skriv(F({ month: 'long' }), 14.5, 13, '#fff'); 
    skriv(F({ day: 'numeric' }), 59, 44, '#3a2030'); skriv(F({ weekday: 'long' }), 86, 12, '#a3707c', 560);
  });
  const marke = klarad && bild(84, 76, (q) => { // den färdiga formen, som ett litet märke intill datumet
    const p = skapaPussel('dag' + idag(), 1), [b, h] = matt(p.form), r = Math.min(46 / b, 38 / h); q.save(); q.shadowColor = 'rgba(90,30,40,.5)'; q.shadowBlur = 18; q.shadowOffsetY = 6; q.fillStyle = '#24403a'; q.beginPath(); q.roundRect(10, 8, 62, 56, 14); q.fill(); q.restore();
    q.save(); q.translate(41 - (b * r) / 2, 36 - (h * r) / 2); p.losning.forEach((l) => ritaBit(q, l.celler, r, p.bitar[l.bit].farg)); q.restore();
    q.fillStyle = '#bad65c'; q.beginPath(); q.arc(69, 13, 10, 0, 7); q.fill(); q.strokeStyle = '#1b2a10'; q.lineWidth = 2.4; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.moveTo(64.5, 13.5); q.lineTo(68, 17); q.lineTo(74, 9.5); q.stroke();
  });
  const bitar = TRE.map((f, i) => { const [b, h] = matt(f), r = 13 + (i % 3) * 2; return { s: bild((b + 2) * r, (h + 2) * r, (q) => { q.translate(r, r); ritaBit(q, f, r, i); }), a: [0.6, 0.955, 0.6, 0.95, 0.78][i], b: [0.13, 0.2, 0.9, 0.83, 0.02][i], f: i * 1.7 }; });
  return (t) => {
    lagg(x, botten, 0, 0); const cx = W - 74, cy = H / 2;
    for (const [i, q] of bitar.entries()) { if (marke && i === 2) continue; // där sitter märket
      x.save(); x.translate(q.a * W, q.b * H + Math.sin(t * 1.1 + q.f) * 5); x.rotate(Math.sin(t * 0.6 + q.f) * 0.28); lagg(x, q.s, -q.s.b / 2, -q.s.h / 2); x.restore(); }
    x.save(); x.translate(cx, cy + Math.sin(t * 1.3) * 2); x.rotate(0.07 + Math.sin(t * 0.7) * 0.025); lagg(x, blad, -56, -58); x.restore();
    if (marke) { x.save(); x.translate(cx - 62, cy + 43 + Math.sin(t * 1.3 + 0.7) * 2); x.rotate(-0.1 + Math.sin(t * 0.8) * 0.03); x.scale(0.8, 0.8); lagg(x, marke, -42, -38); x.restore(); }
  };
}
export function tillMidnatt() { // hur länge det är till nästa bana, svensk tid
  const [h, m] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number), kvar = 1440 - h * 60 - m; return kvar >= 60 ? `${Math.floor(kvar / 60)} tim` : `${kvar} min`;
}
// Startsidans två kort.
function sjalvkort(c) { // en bit i taget svävar ner på sin plats i en liten form
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), delar = [[[[0, 0], [0, 1], [1, 1]], 1], [[[1, 0], [2, 0], [3, 0]], 2], [[[2, 1], [3, 1]], 4]], r = 23, fx = W - 4 * r - 22, fy = H / 2 - r;
  const botten = bild(W, H, (q) => { const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#d9ec8c'); g.addColorStop(0.5, '#b4d35a'); g.addColorStop(1, '#5fae7c'); q.fillStyle = g; q.fillRect(0, 0, W, H); q.fillStyle = 'rgba(255,255,255,.13)'; [[0.5, 1.15, 70], [0.98, -0.1, 62], [0.1, -0.35, 60]].forEach(([a, b, s]) => { q.beginPath(); q.arc(a * W, b * H, s, 0, 7); q.fill(); }); q.translate(fx, fy); ritaForm(q, delar.flatMap((d) => d[0]), r); });
  const s = delar.map(([f, farg]) => bild(6 * r, 4 * r, (q) => { q.translate(r, r); ritaBit(q, f, r, farg); }));
  return (t) => { lagg(x, botten, 0, 0); const q = t % 6.4; s.forEach((b, i) => { const k = Math.min(1, Math.max(0, (q - 0.4 - i * 0.75) / 0.7)), e = 1 - (1 - k) ** 3, ut = Math.max(0, (q - 5.7) / 0.7); x.save(); x.globalAlpha = Math.min(1, k * 3) * (1 - Math.min(1, ut)); lagg(x, b, fx - r, fy - r - (1 - e) * 52); x.restore(); }); };
}
function utmankort(c) { // två bitar möts och det slår gnistor
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), r = 20, mx = W - 66, my = H / 2 + 1;
  const botten = bild(W, H, (q) => { const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ffd0a0'); g.addColorStop(0.45, '#f79a9b'); g.addColorStop(1, '#b57be0'); q.fillStyle = g; q.fillRect(0, 0, W, H); q.translate(mx, my); q.fillStyle = 'rgba(255,255,255,.15)'; for (let i = 0; i < 14; i++) { q.rotate(Math.PI / 7); q.beginPath(); q.moveTo(0, 0); q.lineTo(W, -W * 0.07); q.lineTo(W, W * 0.07); q.fill(); } });
  const A = bild(4 * r, 5 * r, (q) => { q.translate(r, r); ritaBit(q, [[1, 0], [0, 1], [1, 1], [0, 2]], r, 2); }), B = bild(4 * r, 5 * r, (q) => { q.translate(r, r); ritaBit(q, [[0, 0], [0, 1], [1, 1], [0, 2]], r, 0); });
  return (t) => {
    lagg(x, botten, 0, 0); const q = t % 2.6, slag = q < 0.5 ? q / 0.5 : q < 0.62 ? 1 : Math.max(0, 1 - (q - 0.62) / 0.7), d = 13 * (1 - slag * slag), vrid = 0.16 * (1 - slag);
    for (const [s, h] of [[A, -1], [B, 1]]) { x.save(); x.translate(mx + h * (r + 3 + d), my); x.rotate(h * vrid); lagg(x, s, -s.b / 2, -s.h / 2); x.restore(); }
    const g = (q - 0.48) / 0.6; if (g > 0 && g < 1) { x.save(); x.translate(mx, my); x.strokeStyle = '#fffbe2'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.rotate((Math.PI * 2) / 9); x.lineWidth = 3.4 * (1 - g); x.beginPath(); x.moveTo(0, -(9 + 30 * g)); x.lineTo(0, -(16 + 38 * g)); x.stroke(); } x.globalAlpha = 1 - g; x.fillStyle = '#fffbe2'; x.beginPath(); x.arc(0, 0, 9 * (1 - g), 0, 7); x.fill(); x.restore(); }
  };
}
function toppkort(c) { // en liten prispall i guld, silverblått och koppar, med stjärnor som glimmar
  const W = c.clientWidth, H = c.clientHeight; if (!W) return () => {}; const x = duk(c, W, H), r = (H - 13) / 3, smal = W < 220, px = W - 3 * r - (smal ? 13 : 24);
  const botten = bild(W, H, (q) => {
    const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a2f7a'); g.addColorStop(0.6, '#5a45b4'); g.addColorStop(1, '#9a5cc4'); q.fillStyle = g; q.fillRect(0, 0, W, H); const s = q.createRadialGradient(px + 1.5 * r, H * 0.3, 0, px + 1.5 * r, H * 0.3, H * 1.5); s.addColorStop(0, 'rgba(255,214,120,.55)'); s.addColorStop(1, 'rgba(255,214,120,0)'); q.fillStyle = s; q.fillRect(0, 0, W, H);
    [[0, 2, 2], [1, 3, 3], [2, 1, 6]].forEach(([i, h, f]) => { q.save(); q.translate(px + i * r, H - 6 - h * r); ritaBit(q, Array.from({ length: h }, (_, k) => [0, k]), r, f); q.restore(); });
  });
  const stjarnor = (smal ? [[-0.5, 0.3, 0.36], [2.7, 0.24, 0.42]] : [[-0.8, 0.32, 0.45], [2.75, 0.26, 0.5], [-3.2, 0.7, 0.32], [-5.4, 0.26, 0.38], [3.5, 0.72, 0.3]]);
  return (t) => { lagg(x, botten, 0, 0); stjarnor.forEach(([a, b, s], i) => { const k = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.3); x.save(); x.translate(px + a * r, b * H); x.scale(s * (0.6 + 0.4 * k), s * (0.6 + 0.4 * k)); x.globalAlpha = 0.35 + 0.65 * k; partikel(8).rita(x, 0, 0); x.restore(); }); };
}
function statkort(c) { // en ring i glas som fylls, som andelen vunna dueller
  const W = c.clientWidth, H = c.clientHeight; if (!W) return () => {}; const x = duk(c, W, H), mx = W - 31, my = H / 2, R = 13.5;
  const botten = bild(W, H, (q) => {
    const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#7e3320'); g.addColorStop(0.55, '#c8622f'); g.addColorStop(1, '#f0a950'); q.fillStyle = g; q.fillRect(0, 0, W, H); const s = q.createRadialGradient(mx, my, 0, mx, my, H * 1.2); s.addColorStop(0, 'rgba(255,240,205,.45)'); s.addColorStop(1, 'rgba(255,240,205,0)'); q.fillStyle = s; q.fillRect(0, 0, W, H);
    q.beginPath(); q.arc(mx, my, R, 0, 7); q.strokeStyle = 'rgba(90,30,12,.5)'; q.lineWidth = 9.5; q.stroke(); q.strokeStyle = 'rgba(255,235,205,.22)'; q.lineWidth = 7; q.stroke();
  });
  const glas = x.createLinearGradient(mx - R, my - R, mx + R, my + R); glas.addColorStop(0, '#f2fbc8'); glas.addColorStop(0.5, '#cfe67c'); glas.addColorStop(1, '#93b548');
  return (t) => {
    lagg(x, botten, 0, 0); const q = t % 6, k = Math.min(1, Math.max(0, (q - 0.4) / 1.5)), a = -Math.PI / 2, v = a + Math.PI * 2 * 0.72 * (1 - (1 - k) ** 3); if (k <= 0) return;
    x.save(); x.globalAlpha = 1 - Math.min(1, Math.max(0, (q - 5.5) / 0.45)); x.lineCap = 'round'; x.beginPath(); x.arc(mx, my, R, a, v); x.strokeStyle = '#5f7a26'; x.lineWidth = 8.6; x.stroke(); x.strokeStyle = glas; x.lineWidth = 7; x.stroke(); x.beginPath(); x.arc(mx, my, R + 1.9, a, v); x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 1.2; x.stroke(); x.restore();
  };
}
function hjalpkort(c) { // ett frågetecken i glas där pricken faller på plats, och svaga frågetecken som svävar i bakgrunden
  const W = c.clientWidth, H = c.clientHeight; if (!W) return () => {}; const x = duk(c, W, H), mx = W - (W < 220 ? 20 : 34), my = H / 2 - 7, r = 8.4;
  const botten = bild(W, H, (q) => { const g = q.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d5870'); g.addColorStop(0.55, '#1c8b99'); g.addColorStop(1, '#5cc9a4'); q.fillStyle = g; q.fillRect(0, 0, W, H); const s = q.createRadialGradient(mx, H / 2, 0, mx, H / 2, H * 1.2); s.addColorStop(0, 'rgba(225,255,240,.42)'); s.addColorStop(1, 'rgba(225,255,240,0)'); q.fillStyle = s; q.fillRect(0, 0, W, H); });
  const tecken = bild(60, 60, (q) => { q.font = '760 50px system-ui, -apple-system, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#e9fff8'; q.fillText('?', 30, 32); });
  const bage = bild(48, 48, (q) => { // bågen dras tre gånger: mörk kant, färgat glas och en blank strimma
    q.translate(24, 24); q.lineCap = q.lineJoin = 'round'; const v = (d) => { q.beginPath(); q.arc(0, -3, 8.2 + d, Math.PI * 0.98, Math.PI * 0.2); q.quadraticCurveTo(0.6 + d, 5.5, 0.2 + d, 10.5); }, g = q.createLinearGradient(-12, -14, 10, 12); g.addColorStop(0, '#fff0c9'); g.addColorStop(0.5, '#f3cd86'); g.addColorStop(1, '#d99a4a');
    q.save(); q.shadowColor = 'rgba(0,45,50,.55)'; q.shadowBlur = 12; q.shadowOffsetY = 4; q.strokeStyle = '#a56f2c'; q.lineWidth = 8.8; v(0); q.stroke(); q.restore(); q.strokeStyle = g; q.lineWidth = 7.2; v(0); q.stroke(); q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 1.5; q.beginPath(); q.arc(0, -3, 9.9, Math.PI * 1.02, Math.PI * 1.75); q.stroke();
  }), prickbit = bild(3 * r, 3 * r, (q) => { q.translate(r, r); ritaBit(q, [[0, 0]], r, 1); });
  const svaga = [[0.04, 0.3, 0.62, 0.13], [0.2, 0.86, 0.9, 0.1], [0.36, 0.2, 0.6, 0.12], [0.48, 0.78, 0.8, 0.13], [0.6, 0.22, 0.75, 0.13], [0.72, 0.84, 0.7, 0.12], [0.8, 0.2, 0.55, 0.13]];
  return (t) => {
    lagg(x, botten, 0, 0); svaga.forEach(([a, b, s, ljus], i) => { x.save(); x.globalAlpha = ljus; x.translate(a * W, b * H + Math.sin(t * 0.8 + i * 1.9) * 4); x.rotate(Math.sin(t * 0.5 + i * 2.4) * 0.3); x.scale(s, s); lagg(x, tecken, -30, -30); x.restore(); });
    const q = t % 5.2, k = Math.min(1, Math.max(0, (q - 0.5) / 0.55)), fall = k * k, studs = q > 1.05 && q < 1.4 ? Math.sin(((q - 1.05) / 0.35) * Math.PI) * 3 : 0, ut = Math.min(1, Math.max(0, (q - 4.8) / 0.4)); // pricken faller, studsar till och tonar bort till nästa varv
    x.save(); x.translate(mx, my); x.rotate(0.1 + Math.sin(t * 1.1) * 0.05); lagg(x, bage, -24, -24 - studs * 0.5); x.globalAlpha = Math.min(1, k * 4) * (1 - ut); lagg(x, prickbit, -1.5 * r, 21.5 - 1.5 * r - (1 - fall) * 48 - studs); x.restore();
  };
}
function rulla(...ritare) { // 30 bilder i sekunden räcker
  slutaSjalv(); if (stilla) { ritare.forEach((f) => f(4)); return; } const t0 = performance.now(); let forra = 0; ritare.forEach((f) => f(0));
  (function ett(nu) { ruta = requestAnimationFrame(ett); if (nu - forra < 30) return; forra = nu; const t = Math.max(0, nu - t0) / 1000; ritare.forEach((f) => f(t)); })(t0);
}
export const ritaStart = () => rulla(sjalvkort($('kortSjalv')), utmankort($('kortUtmana')), toppkort($('kortStartTopp')), statkort($('kortStat')), hjalpkort($('kortHjalp')), lobbyluft());
export function ritaKort(gjord, tid) {
  const n = framme(), v = varldFor(n);
  $('resaSteg').replaceChildren(...Array.from({ length: nivaerI(v) }, (_, i) => { const k = forstaI(v) + i, s = el('i', arKlar(k) ? 'klar' : k === n ? 'nu' : ''); return s; })); $('kortResa').parentElement.style.setProperty('--glans', infoFor(v).glans);
  rulla(resan($('kortResa')), dagen($('kortDag'), gjord, tid), toppkort($('kortTopp')));
}
// Träningen: ett litet kort per nivå, med lika många glasbitar som banan har.
const EXEMPEL = [[[[0, 0], [0, 1], [1, 1]], 0], [[[1, 0], [2, 0]], 1], [[[2, 1], [3, 1], [3, 0]], 2], [[[4, 0], [4, 1]], 3], [[[0, 2], [1, 2], [2, 2]], 4]];
export function traningskort(i, rekord, tryck) {
  const n = NIVAER[i], k = knapp('', 'trana', tryck), c = el('canvas'), delar = EXEMPEL.slice(0, n.antal), [b, h] = matt(delar.flatMap((d) => d[0])), r = Math.min(62 / b, 40 / h), x = duk(c, 66, 46); c.style.cssText = 'width:66px;height:46px';
  x.translate((66 - b * r) / 2, (46 - h * r) / 2); delar.forEach(([f, farg]) => ritaBit(x, f, r, farg)); k.append(c, el('b', '', n.namn), el('small', '', i === 2 ? '5 + 1 bitar' : n.text), el('span', 'tid', rekord ? klocka(rekord) : 'Inget rekord')); return k;
}
