// Matchens arena och ronder. Du är alltid lime till vänster, motståndaren rosa till höger.
import { GAVUPP, el, klocka } from './bas.js';
import { FARG, duk, ritaBit } from './glas.js';
import { matt } from './pussel.js';
import { stilla } from './effekter.js';

const FIGUR = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]]]; // varje namn får sin egen bit. Inget L, det läses lätt som förlust
export const figur = (namn) => FIGUR[[...String(namn)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7) % FIGUR.length];
const LJUS = ['#c9e56c', '#ffb0cb'];
let ruta = 0;
export const slutaArena = () => cancelAnimationFrame(ruta);

function bild(b, h, rita) { const c = document.createElement('canvas'), x = duk(c, b, h); rita(x); return { c, b, h }; }
export function krona(x, a, b, s) { x.save(); x.translate(a, b); x.fillStyle = '#ffd978'; x.shadowColor = 'rgba(255,205,90,.9)'; x.shadowBlur = 26; x.lineJoin = 'round'; x.beginPath(); [[-1, 0.62], [-1.08, -0.45], [-0.5, 0.05], [0, -0.75], [0.5, 0.05], [1.08, -0.45], [1, 0.62]].forEach(([i, j], n) => (n ? x.lineTo(i * s, j * s) : x.moveTo(i * s, j * s))); x.closePath(); x.fill(); x.restore(); }

// Två halvor med en sned skarv av ljus. Används även av korten på startsidan.
export function arenabotten(q, W, H) {
  const topp = W * 0.57, bas = W * 0.43, halva = (vanster, a, b) => { const g = q.createLinearGradient(vanster ? 0 : W, 0, W / 2, H); g.addColorStop(0, a); g.addColorStop(1, b); q.fillStyle = g; q.beginPath(); if (vanster) { q.moveTo(0, 0); q.lineTo(topp, 0); q.lineTo(bas, H); q.lineTo(0, H); } else { q.moveTo(W, 0); q.lineTo(topp, 0); q.lineTo(bas, H); q.lineTo(W, H); } q.closePath(); q.save(); q.clip(); q.fillRect(0, 0, W, H); q.translate(W / 2, H / 2); q.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 18; i++) { q.rotate(Math.PI / 9); q.beginPath(); q.moveTo(0, 0); q.lineTo(W, -W * 0.055); q.lineTo(W, W * 0.055); q.fill(); } q.restore(); };
  halva(true, '#7fae3f', '#1f4a3a'); halva(false, '#d0588f', '#4a2450');
  q.save(); q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = 2; q.shadowColor = '#fff'; q.shadowBlur = 34; q.beginPath(); q.moveTo(topp, -4); q.lineTo(bas, H + 4); q.stroke(); q.stroke(); q.restore();
  const g = q.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, W * 0.32); g.addColorStop(0, 'rgba(8,16,16,.62)'); g.addColorStop(1, 'rgba(8,16,16,0)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
}
function spelaArena(c, { jag, andra, vann, slut }) {
  const W = c.clientWidth, H = c.clientHeight; if (!W) return; const x = duk(c, W, H), py = H * 0.4;
  const botten = bild(W, H, (q) => arenabotten(q, W, H));
  const spelare = [[jag, 0, -1, 0.17], [andra, 1, 1, 0.83]].map(([namn, farg, h, a]) => { if (!namn) return { h, a, tom: true }; const f = figur(namn), [b, d] = matt(f), r = 62 / Math.max(b, d, 2.6); return { h, a, vinst: slut && vann === -h, s: bild((b + 2) * r, (d + 2) * r, (q) => { q.translate(r, r); if (h > 0) { q.translate(b * r, 0); q.scale(-1, 1); } ritaBit(q, f, r, farg); }) }; });
  const korn = Array.from({ length: 16 }, (_, i) => ({ y: Math.random(), f: Math.random() * 6, v: 0.05 + Math.random() * 0.07, r: 0.8 + Math.random() * 1.7, i })), t0 = performance.now(); let forra = 0;
  function rita(t) {
    x.drawImage(botten.c, 0, 0, W, H);
    for (const k of korn) { const p = (k.y + t * k.v) % 1, a = W * (0.57 - 0.14 * (1 - p)) + Math.sin(t * 1.4 + k.f) * 11; x.globalAlpha = Math.sin(p * Math.PI) * 0.85; x.fillStyle = LJUS[k.i % 2]; x.beginPath(); x.arc(a, H * (1 - p), k.r, 0, 7); x.fill(); } x.globalAlpha = 1; // gnistor stiger längs skarven
    for (const p of spelare) {
      const inn = 1 - (1 - Math.min(1, t / 0.55)) ** 3, a = p.a * W + p.h * (1 - inn) * 90, b = py + Math.sin(t * 1.5 + p.a * 5) * 4 - (p.vinst ? Math.abs(Math.sin(t * 3.2)) * 7 : 0);
      if (p.tom) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.setLineDash([7, 7]); x.lineDashOffset = -t * 9; x.beginPath(); x.roundRect(a - 28, b - 28, 56, 56, 15); x.stroke(); x.setLineDash([]); x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '680 27px system-ui, -apple-system, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', a, b + 1); continue; }
      x.save(); x.translate(a, b); x.rotate(p.h * -0.1 + Math.sin(t * 1.1 + p.a * 3) * 0.05); x.drawImage(p.s.c, -p.s.b / 2, -p.s.h / 2, p.s.b, p.s.h); x.restore(); if (p.vinst) krona(x, a, b - 47, 13);
    }
  }
  if (stilla) return rita(2); rita(0);
  (function ett(nu) { ruta = requestAnimationFrame(ett); if (!c.isConnected) return slutaArena(); if (nu - forra < 30) return; forra = nu; rita(Math.max(0, nu - t0) / 1000); })(t0);
}

// s = ställningen, jag = mitt namn, ny = första gången vyn visas (då spelas rörelserna upp)
export function arena(s, jag) {
  const a = el('div', 'arena'), c = el('canvas'), st = el('div', 'arenatal'), namn = el('div', 'arenanamn'); c.setAttribute('aria-hidden', 'true');
  st.append(el('b', '', s.poang[0]), el('i', '', '–'), el('b', '', s.poang[1])); namn.append(el('span', '', 'Du'), el('span', '', s.andra || 'Väntar')); a.append(c, st, namn);
  a.visa = () => { slutaArena(); spelaArena(c, { jag, andra: s.andra, vann: s.vann, slut: s.slut }); }; return a;
}
const ANTAL = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju'], ronder = (n) => `${ANTAL[n]} ${n === 1 ? 'rond' : 'ronder'}`;
export function lagesrad(s) { // vad som händer nu, i en mening
  const kvar = s.ronder.filter((r) => !r.klar).length, behover = Math.floor(s.ronder.length / 2) + 1 - s.poang[0];
  if (s.slut) return (s.vann > 0 ? 'Du vann matchen!' : s.vann < 0 ? `${s.andra} vann matchen` : 'Oavgjort') + (s.pasaTid ? ' på sammanlagd tid' : '');
  if (!s.andra) return s.jagKlar ? 'Du är klar. Nu saknas bara en motståndare.' : 'Du kan spela dina ronder redan nu.';
  if (!s.jagKlar) return s.ronder.every((r) => r.min === undefined) ? 'Spela när du vill. Snabbast vinner ronden.' : `Du har ${ronder(s.ronder.filter((r) => r.min === undefined).length)} kvar`;
  return `${s.andra} har ${ronder(kvar)} kvar` + (behover > 0 && behover <= kvar ? `. Du behöver vinna ${ANTAL[behover]}.` : '');
}
export function rondlista(s, ny) { // staplarna växer ut från mitten: ju snabbare, desto längre
  const l = el('div', 'duell' + (ny ? ' ny' : ''));
  s.ronder.forEach((r, i) => {
    const bast = Math.min(r.min ?? Infinity, r.andra ?? Infinity), langd = (t) => (t === undefined ? 0 : t >= GAVUPP ? 0.05 : r.klar ? Math.max(0.14, bast / t) : 0.5), rad = el('div', `rond${r.klar ? ' klar' : ''}${r.vann > 0 ? ' min' : r.vann < 0 ? ' hans' : ''}${i === s.nasta ? ' nasta' : ''}`), stapel = (sida, t) => { const u = el('i', 'stapel ' + sida), f = el('i'); f.style.setProperty('--l', langd(t)); u.append(f); return u; };
    const min = r.min === undefined ? '' : klocka(r.min), hans = r.andra !== undefined ? klocka(r.andra) : r.andraKlar ? 'Klar' : ''; rad.style.setProperty('--i', i);
    rad.append(el('span', 'tidv', min), stapel('v', r.min), el('b', 'nr', i + 1), stapel('h', r.andra), el('span', 'tidh', hans)); rad.setAttribute('role', 'img');
    rad.setAttribute('aria-label', `Rond ${i + 1}. Du: ${min || 'inte spelad'}. ${s.andra || 'Motståndaren'}: ${hans || 'inte spelad'}.${r.klar ? (r.vann > 0 ? ' Du vann.' : r.vann < 0 ? ` ${s.andra} vann.` : ' Lika.') : ''}`); l.append(rad);
  });
  return l;
}
// Koden, stor nog att läsa upp för någon. Ett tryck kopierar den.
export function kodkort(kod, dela, kopierad) {
  const k = el('div', 'kodkort'), rutor = el('button', 'kodrutor'), lank = el('button', 'knapp', 'Dela som länk');
  [...kod].forEach((t, i) => { const r = el('b', '', t), [bas, mork] = [FARG[i % 6].bas, FARG[i % 6].mork]; r.style.setProperty('--i', i); r.style.setProperty('--k', `rgb(${bas})`); r.style.setProperty('--m', `rgb(${mork})`); rutor.append(r); }); rutor.setAttribute('aria-label', `Matchkod ${[...kod].join(' ')}. Tryck för att kopiera`);
  rutor.onclick = async () => { try { await navigator.clipboard.writeText(kod); kopierad(); } catch { /* koden går att läsa ändå */ } }; lank.onclick = dela;
  const p = el('p', 'info'); p.append('Säg koden till den du vill möta. Hen öppnar Passbit, trycker på ', el('b', '', 'Utmana någon'), ' och skriver in den.'); k.append(el('h3', '', 'Matchkod'), rutor, p, lank); return k;
}
