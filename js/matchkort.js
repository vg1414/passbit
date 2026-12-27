// Korten under Dina matcher: varje match är en liten arena. Du är lime till vänster, motståndaren rosa till höger, precis som inne i matchen.
// Allt ritas en gång. Rörelserna sköts av stilmallen, som bara flyttar färdiga bilder, så mobilen behöver inte rita om något.
import { $, el, knapp } from './bas.js';
import { duk, ritaBit } from './glas.js';
import { matt } from './pussel.js';
import { arenabotten, figur, krona, lagesrad } from './matchvy.js';

const VARIANT = new URLSearchParams(location.search).get('kort') || 'C'; // tillfälligt, för att jämföra förslagen
const antalRonder = (n) => `${n} ${n === 1 ? 'rond' : 'ronder'}`;

function bit(namn, hoger, storlek, vinst) { // en glasbit, med krona om den vann
  const p = el('span', `pbit ${hoger ? 'h' : 'v'}`); if (!namn) { p.append(el('i', 'ptom', '?')); return p; }
  const f = figur(namn), [b, h] = matt(f), r = storlek / Math.max(b, h, 2.6), c = el('canvas'), W = (b + 1) * r, H = (h + 1) * r, x = duk(c, W, H); c.style.cssText = `width:${W}px;height:${H}px`;
  x.translate(r / 2, r / 2); if (hoger) { x.translate(b * r, 0); x.scale(-1, 1); } ritaBit(x, f, r, hoger ? 1 : 0); p.append(c);
  if (vinst) { const k = el('canvas', 'pkrona'), s = storlek * 0.23, q = duk(k, s * 5, s * 4); k.style.cssText = `width:${s * 5}px;height:${s * 4}px;margin:${-s * 2}px 0 0 ${-s * 2.5}px;top:calc(50% - ${(h * r) / 2 + s * 0.75}px)`; krona(q, s * 2.5, s * 2, s); p.append(k); }
  return p;
}
function rutor(s) { // en ruta per rond: vänster halva fylls när du har spelat, höger när motståndaren har det, sedan tar vinnaren hela
  const u = el('span', 'prutor'); u.append(...s.ronder.map((r, i) => el('i', r.klar ? (r.vann > 0 ? 'min' : r.vann < 0 ? 'hans' : 'lika') : `${r.min !== undefined ? 'jag ' : ''}${r.andraKlar ? 'andra ' : ''}${i === s.nasta ? 'nu' : ''}`.trim()))); return u;
}
function skapa({ kod, s, jag, pagar }, stor, { oppna, bort }) {
  const tur = s.nasta >= 0, kvar = s.ronder.filter((r) => !r.klar).length, vem = s.andra || 'Ingen motståndare än', knapptext = `${pagar ? 'Fortsätt' : 'Spela'} rond ${s.nasta + 1}`, vinnare = s.vann > 0 ? 'Du vann' : s.vann < 0 ? `${s.andra} vann` : 'Oavgjort';
  const kort = el('div', `parti ${stor ? 'stor' : 'liten'} ${s.slut ? 'slut' : tur ? 'tur' : 'vantar'}${s.vann > 0 ? ' vinst' : s.vann < 0 ? ' forlust' : ''} ny`), k = knapp('', 'oppna', () => oppna(kod)), botten = el('canvas', 'pbotten'), storlek = stor ? (VARIANT === 'A' ? 44 : 54) : 40;
  const lage = s.slut ? vinnare : tur ? knapptext : stor ? lagesrad(s) : s.andra ? `${antalRonder(kvar)} kvar` : 'Du är klar';
  k.setAttribute('aria-label', `${vem}. ${s.poang.join('–')}. ${tur ? `Din tur, ${knapptext.toLowerCase()}` : s.slut ? vinnare : lagesrad(s)}`);
  k.append(botten, el('i', 'pskarv'), bit(jag, false, storlek, s.slut && s.vann > 0), bit(s.andra, true, storlek, s.slut && s.vann < 0), el('i', 'pgnista'), el('b', 'pstall', s.poang.join('–')), rutor(s), el('span', 'pnamn v', 'Du'), el('span', 'pnamn h', s.andra || 'Väntar'), el('span', 'plage', lage)); if (!stor && s.vann < 0) k.lastChild.replaceChildren(el('span', '', s.andra), 'vann'); // långa namn kortas, men aldrig ordet vann
  const x = knapp('', 'ikon pbort', () => bort(kod)); x.setAttribute('aria-label', 'Ta bort matchen'); x.innerHTML = '<svg><use href="#i-kryss"/></svg>'; kort.append(k, x);
  kort.addEventListener('animationend', (e) => { if (e.target === kort) kort.classList.remove('ny'); }); // annars studsar korten in igen varje gång startsidan visas
  kort.rita = () => { const W = k.clientWidth, H = k.clientHeight; if (W) { arenabotten(duk(botten, W, H), W, H); kort.style.setProperty('--sned', `${-Math.atan((W * 0.14) / H)}rad`); } }; return kort;
}

// Bara kort där något har hänt byggs om, så att de andra inte börjar om med sina rörelser.
let gamla = new Map();
export function ritaMatchkort(rader, val) {
  $('matcher').hidden = !rader.length; $('matchLista').dataset.v = VARIANT;
  const nya = new Map(), turer = rader.filter((r) => r.s.nasta >= 0).length; $('matchTurer').textContent = turer > 1 ? `Din tur i ${turer}` : '';
  rader.forEach((r, i) => { const stor = VARIANT === 'A' || (VARIANT === 'C' && i === 0), nyckel = JSON.stringify([stor, r.s, r.pagar, r.jag]), g = gamla.get(r.kod); const e = g?.nyckel === nyckel ? g.e : skapa(r, stor, val); e.style.setProperty('--i', i); nya.set(r.kod, { nyckel, e }); });
  const e = [...nya.values()].map((n) => n.e), resten = VARIANT === 'C' ? e.slice(1) : VARIANT === 'B' ? e : [], fore = VARIANT === 'C' ? e.slice(0, 1) : VARIANT === 'A' ? e : [];
  byt($('matchStora'), fore); byt($('matchLista'), resten); gamla = nya; e.forEach((k) => { if (!k.ritad) { k.ritad = true; k.rita(); } });
}
function byt(lada, e) { lada.hidden = !e.length; if (e.length !== lada.children.length || e.some((k, i) => lada.children[i] !== k)) lada.replaceChildren(...e); }
addEventListener('resize', () => gamla.forEach(({ e }) => e.rita()));
