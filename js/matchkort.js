// Listan Dina matcher. Till vänster motståndarens bit, samma som inne i matchen. Den sneda kanten till höger säger vad som händer nu: grön = din tur, rosa = den andras, guld = du vann.
// Allt ritas en gång. Rörelserna sköts av stilmallen, som bara flyttar och bleker färdiga bilder.
import { $, el, knapp } from './bas.js';
import { duk, ritaBit } from './glas.js';
import { matt } from './pussel.js';
import { figur, lagesrad } from './matchvy.js';

const FORST = 3; let alla = false; // de tre viktigaste syns, resten fälls ut
function bit(namn) {
  const p = el('span', 'pbit'); if (!namn) { p.append(el('i', 'ptom', '?')); return p; }
  const f = figur(namn), [b, h] = matt(f), r = 32 / Math.max(b, h, 2.6), c = el('canvas'), W = (b + 1) * r, H = (h + 1) * r, x = duk(c, W, H); c.style.cssText = `width:${W}px;height:${H}px`;
  x.translate(r / 2 + b * r, r / 2); x.scale(-1, 1); ritaBit(x, f, r, 1); p.append(c); return p;
}
function rutor(s) { // en ruta per rond: vänster halva fylls när du har spelat, höger när motståndaren har det, sedan tar vinnaren hela
  const u = el('span', 'prutor'); u.append(...s.ronder.map((r, i) => el('i', r.klar ? (r.vann > 0 ? 'min' : r.vann < 0 ? 'hans' : 'lika') : `${r.min !== undefined ? 'jag ' : ''}${r.andraKlar ? 'andra ' : ''}${i === s.nasta ? 'nu' : ''}`.trim()))); return u;
}
function kant({ s, pagar, revansch }) { // -> [klass, ikon, rader, uppläst text]
  if (s.nasta >= 0) return ['tur', 'pspel', [pagar ? 'Fortsätt' : `Rond ${s.nasta + 1}`], `Din tur, ${pagar ? 'fortsätt' : 'spela'} rond ${s.nasta + 1}`];
  if (revansch) return ['revansch', 'pspel', ['Revansch'], `${s.andra} vill ha revansch`];
  if (s.slut) return s.vann > 0 ? ['vinst', 'pkrona', ['Du vann'], 'Du vann'] : s.vann < 0 ? ['forlust', 'pkrona', [s.andra, 'vann'], `${s.andra} vann`] : ['oavgjort', '', ['Oavgjort'], 'Oavgjort'];
  if (!s.andra) return ['vantar', '', ['Visa', 'koden'], lagesrad(s)]; // klar, men ingen har gått med än
  const kvar = s.ronder.filter((r) => !r.klar).length; return ['vantar', '', [`${kvar} ${kvar === 1 ? 'rond' : 'ronder'}`, 'kvar'], lagesrad(s)];
}
function skapa(rad, { oppna, bort }) {
  const { kod, s } = rad, [klass, ikon, text, upplast] = kant(rad), kort = el('div', `parti ${klass} ny`), k = knapp('', 'oppna', () => oppna(kod)), t = el('span', 'pkant'), vem = s.andra || 'Ingen motståndare än';
  if (ikon) t.append(el('i', ikon)); const ord = el('span', 'ptext'); ord.append(...text.map((o) => el('span', '', o))); t.append(ord);
  kort.style.setProperty('--n', s.ronder.length); k.setAttribute('aria-label', `${vem}. ${s.poang.join('–')}. ${upplast}`); k.append(bit(s.andra), el('span', 'pnamn', vem), rutor(s), el('b', 'pstall', s.poang.join('–')), t);
  const x = knapp('', 'ikon pbort', () => bort(kod)); x.setAttribute('aria-label', `Ta bort matchen${s.andra ? ' mot ' + s.andra : ''}`); x.innerHTML = '<svg><use href="#i-kryss"/></svg>'; kort.append(k, x);
  kort.addEventListener('animationend', (e) => { if (e.target === kort) kort.classList.remove('ny'); }); return kort; // annars glider raden in igen varje gång startsidan visas
}

// Bara rader där något har hänt byggs om, så att de andra inte börjar om med sina rörelser.
let gamla = new Map();
export function ritaMatchkort(rader, val) {
  const lada = $('matchLista'), mer = $('matchAlla'), nya = new Map(); $('matcher').hidden = !rader.length;
  rader.forEach((r, i) => { const nyckel = JSON.stringify([r.s, r.pagar, !!r.revansch]), g = gamla.get(r.kod), e = g?.nyckel === nyckel ? g.e : skapa(r, val); e.style.setProperty('--i', i); nya.set(r.kod, { nyckel, e }); });
  const e = [...nya.values()].map((n) => n.e); gamla = nya; if (e.length !== lada.children.length || e.some((k, i) => lada.children[i] !== k)) lada.replaceChildren(...e);
  const visa = () => { e.forEach((k, i) => { k.hidden = !alla && i >= FORST; }); mer.hidden = e.length <= FORST; mer.textContent = alla ? 'Visa färre' : `Visa alla ${e.length}`; mer.setAttribute('aria-expanded', alla); };
  mer.onclick = () => { alla = !alla; visa(); }; visa();
}
