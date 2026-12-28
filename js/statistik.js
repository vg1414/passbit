// Statistiken över dueller. Tjänsten på servern räknar in en duell när båda har spelat klart (tjanst/statistik.js), här visas bara det som är sparat.
import { $, el, klocka, minne } from './bas.js';
import { duk, ritaBit } from './glas.js';
import { matt, NIVAER } from './pussel.js';
import { figur } from './matchvy.js';
import { visat } from './namn.js';
import { anslut } from './nat.js';

const MOT = 20; // så många motståndare visas, de man har mött mest först
let sluta = null, oppen = 0, visad = '';
export function slutaStat() { sluta?.(); sluta = null; oppen++; visad = ''; }
export async function ritaStat() {
  slutaStat(); const nr = oppen, sparad = minne.las('stats'); $('statVy').replaceChildren(); $('statFot').textContent = '';
  if (sparad) rita(sparad); else $('statFot').textContent = 'Hämtar statistiken …'; // det sparade syns direkt, det nya fylls på när det kommer
  try {
    const n = await anslut(); if (nr !== oppen) return;
    sluta = n.lyssna('stats/' + n.uid, (d) => { if (nr !== oppen) return; minne.spara('stats', d); rita(d); });
  } catch { if (nr === oppen) $('statFot').textContent = sparad ? 'Så här såg det ut senast. Nya dueller syns när du har internet.' : 'Statistiken behöver internet.'; }
}

export function speltid(ms) { const m = Math.floor(ms / 60000); return m < 1 ? `${Math.floor(ms / 1000)} sek` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} tim${m % 60 && m < 600 ? ` ${m % 60} min` : ''}`; }
// Stapeln: vunna, oavgjorda och förlorade. Antalen står alltid i text bredvid, så att inget hänger på färgen.
function stapel(v, o, f, klass) { const s = el('span', 'stapel ' + klass); s.setAttribute('aria-hidden', 'true'); s.append(...[[v, 'sv'], [o, 'so'], [f, 'sf']].filter(([n]) => n).map(([n, k]) => { const i = el('i', k); i.style.flexGrow = n; return i; })); return s; }
const ruta = (varde, text) => { const r = el('div', 'sruta'); r.append(el('b', '', varde), el('span', '', text)); return r; };
function bit(namn) { // motståndarens bit, samma som i matchlistan
  const p = el('span', 'sbit'), f = figur(namn), [b, h] = matt(f), r = 28 / Math.max(b, h, 2.6), c = el('canvas'), W = (b + 1) * r, H = (h + 1) * r, x = duk(c, W, H);
  c.style.cssText = `width:${W}px;height:${H}px`; x.translate(r / 2 + b * r, r / 2); x.scale(-1, 1); ritaBit(x, f, r, 1); p.append(c); return p;
}
function motrad(m) {
  const { v = 0, f = 0, o = 0 } = m, r = el('div', 'smot'), namn = visat(m.namn), mitt = el('span', 'smitt'), topp = el('span', 'snamn'); topp.append(el('b', '', namn)); if (o) topp.append(el('small', '', `${o} ${o === 1 ? 'oavgjord' : 'oavgjorda'}`));
  mitt.append(topp, stapel(v, o, f, 'liten')); r.append(bit(namn), mitt, el('b', 'sstall', `${v}–${f}`)); r.setAttribute('role', 'img'); r.setAttribute('aria-label', `${namn}: ${v} vunna, ${f} förlorade${o ? `, ${o} oavgjorda` : ''}`); return r;
}

function rita(d) {
  const nyckel = JSON.stringify(d); if (nyckel === visad) return; const forst = !visad; visad = nyckel;
  if (!d?.spelade) {
    const tom = el('div', 'stom'), k = el('button', 'knapp ljus', 'Utmana någon'); k.dataset.till = 'ny'; tom.append(stapel(5, 2, 3, 'stor'), el('h3', '', 'Ingen färdigspelad duell än'), el('p', 'info', 'När du och någon annan har spelat alla ronder i en duell räknas den här.'), k); $('statVy').replaceChildren(tom); $('statFot').textContent = ''; return;
  }
  const { spelade, vunna = 0, forlorade = 0, oavgjorda = 0 } = d, topp = el('section', 'shuvud'), rad = el('div', 'srad'), andel = el('div', 'sandel'), antal = el('div', 'sandel'), tal = el('div', 'stal');
  andel.append(el('b', '', `${Math.round((vunna / spelade) * 100)} %`), el('span', '', 'vunna dueller')); antal.append(el('b', '', spelade), el('span', '', `${spelade === 1 ? 'spelad' : 'spelade'}${vunna ? '' : spelade === 1 ? ' duell' : ' dueller'}`)); rad.append(...(vunna ? [andel] : []), antal); // utan vinster står bara antalet, en stor nolla är inget roligt att mötas av
  tal.append(...[[vunna, 'Vunna', 'sv'], [oavgjorda, 'Oavgjorda', 'so'], [forlorade, 'Förlorade', 'sf']].map(([n, text, k]) => { const p = el('span'); p.append(el('i', k), el('b', '', n), el('em', '', text)); return p; }));
  topp.append(rad, stapel(vunna, oavgjorda, forlorade, 'stor'), tal);
  const rutor = el('div', 'srutor'); rutor.append(ruta(d.svit || 0, 'vinster i rad nu'), ruta(d.langsta || 0, 'flest vinster i rad'), ruta(`${d.rondvinster || 0} av ${d.ronder}`, 'vunna ronder'), ruta(speltid(d.tid || 0), 'speltid i dueller'));
  const rekord = el('div', 'srutor tre'); rekord.append(...NIVAER.map((n, i) => ruta(d.rekord?.['n' + i] ? klocka(d.rekord['n' + i]) : '–', n.namn)));
  const mot = Object.values(d.mot || {}).sort((a, b) => summa(b) - summa(a) || b.senast - a.senast), lista = el('div', 'smotar'); lista.append(...mot.slice(0, MOT).map(motrad));
  $('statVy').replaceChildren(topp, rutor, el('h4', '', 'Snabbaste rond'), rekord, el('h4', '', 'Mot varandra'), lista); $('statVy').classList.toggle('vaxer', forst); // staplarna växer fram bara när sidan öppnas
  $('statFot').textContent = `Räknat sedan ${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'long', year: 'numeric' }).format(d.forsta)}. Bara dueller som båda har spelat klart räknas, och bara du ser din statistik.`;
}
const summa = (m) => (m.v || 0) + (m.f || 0) + (m.o || 0);
