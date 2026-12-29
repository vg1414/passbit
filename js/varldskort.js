// Korten under kartan för världar man har klarat: världens egen bild, kartan i glas framför, guldram och bock.
// Varje kort ritas en gång och behålls. Bara de som syns eller är nära ritas, ett i taget och närmast den valda världen först, så att kartan öppnas direkt.
import { $, el } from './bas.js';
import { duk, ritaBit } from './glas.js';
import { ritaVarldsbild } from './motiv.js';
import { forstaI, varldsform } from './resa.js';

const BLOCK = [[0, 0], [1, 0], [0, 1], [1, 1]], HORN = 15, kort = new Map(); let tid = 0, syn = null;
export function slutaVarldskort() { clearTimeout(tid); syn?.disconnect(); }
export function varldskort(v) { if (!kort.has(v)) kort.set(v, el('canvas')); return kort.get(v); }
export function ritaVarldskort(varldar, vald, farg) {
  slutaVarldskort(); const ko = []; let igang = false;
  const en = () => { const v = ko.pop(); igang = v !== undefined; if (!igang) return; const c = kort.get(v); if (!c.dataset.klar && c.clientWidth) { rita(c, v, farg); c.dataset.klar = 1; } tid = setTimeout(en, 16); };
  syn = new IntersectionObserver((l) => { ko.push(...l.filter((q) => q.isIntersecting).map((q) => +q.target.dataset.varld)); ko.sort((a, b) => Math.abs(b - vald) - Math.abs(a - vald)); if (!igang) en(); }, { root: $('varldar'), rootMargin: '0px 160px' });
  for (const v of varldar) { const c = kort.get(v); if (!c.dataset.klar) { c.dataset.varld = v; syn.observe(c); } }
}
function rita(c, v, farg) {
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H, 2), f = varldsform(v), r = Math.min(56 / f.b, 50 / f.h), sida = Math.max(W, H), ram = (m) => { x.beginPath(); x.roundRect(m, m, W - 2 * m, H - 2 * m, HORN - m); };
  x.save(); ram(0); x.clip(); ritaVarldsbild(x, v, (W - sida) / 2, (H - sida) / 2, sida);
  let g = x.createLinearGradient(0, 0, 0, H); [[0, 0.18], [0.5, 0.22], [0.72, 0.7], [1, 0.88]].forEach(([p, a]) => g.addColorStop(p, `rgba(8,14,12,${a})`)); x.fillStyle = g; x.fillRect(0, 0, W, H); // mörkare nertill, så att namnet går att läsa
  x.translate((W - f.b * r) / 2, 8 + (50 - f.h * r) / 2); f.platser.forEach(([a, b, s], j) => { x.save(); x.translate(a * r, b * r); ritaBit(x, s === 2 ? BLOCK : [[0, 0]], r, farg(forstaI(v) + j)); x.restore(); }); x.restore();
  g = x.createLinearGradient(0, 0, W * 0.6, H); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.45, '#c98f35'); g.addColorStop(1, '#ffdf94'); x.strokeStyle = g; x.lineWidth = 2; ram(1); x.stroke();
  x.translate(W - 15.5, 15.5); x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; x.fillStyle = '#bad65c'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); // bocken
  x.strokeStyle = '#1b2a10'; x.lineWidth = 2.1; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-3.6, 0.2); x.lineTo(-1, 3); x.lineTo(3.8, -2.8); x.stroke();
}
