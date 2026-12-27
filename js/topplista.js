// Topplistan för dagens bana: dagsremsan, prispallen och listan.
import { $, GAVUPP, el, klocka, knapp, minne } from './bas.js';
import { duk, ritaBit } from './glas.js';
import { matt, skapaPussel } from './pussel.js';
import { stilla } from './effekter.js';
import { anslut } from './nat.js';
import { stotande, visat } from './namn.js';
import { notis } from './skal.js';

const TEST = new URLSearchParams(location.search).has('testnat');
export const PA = true; // false gömmer topplistan i hela appen
const FORSTA = '2026-12-27', DAGAR = 30, ANTAL = 50; // första dagen med lista, hur långt bak man kan titta, hur många som visas
export const idag = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
const dagnr = (datum) => Date.parse(datum + 'T00:00:00Z') / 864e5, datumFor = (nr) => new Date(nr * 864e5).toISOString().slice(0, 10);
const skriv = (datum, val) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', ...val }).format(new Date(datum + 'T00:00:00Z'));

// Skickar dagens tid. Saknas nät eller namn ligger den kvar i mobilen och skickas nästa gång.
export async function skickaDag() {
  const d = minne.las('dag'), namn = minne.las('namn');
  if (!PA || !d || d.skickad || !namn || stotande(namn) || d.tid >= GAVUPP) return;
  const n = await anslut(), dag = dagnr(d.datum);
  try { await n.skriv({ [`topplista/${dag}/${n.uid}`]: { namn, tid: Math.round(d.tid), dag, nar: n.nu() } }); } catch (e) { if (!/permission/i.test(e.message + e.code)) throw e; } // nekad: redan skickad, eller för gammal
  const nu = minne.las('dag'); if (nu?.datum === d.datum) minne.spara('dag', { ...nu, skickad: true });
}

let vald = null, sluta = null, bild = 0, visad = '';
export function slutaTopp() { sluta?.(); sluta = null; cancelAnimationFrame(bild); visad = ''; vald = null; }

// Formen i en dagruta räknas fram först när rutan syns, annars blir det trögt med trettio dagar.
const seForm = new IntersectionObserver((l) => l.forEach((q) => {
  if (!q.isIntersecting) return;
  seForm.unobserve(q.target); const f = skapaPussel('dag' + q.target.dataset.datum, 1).form, [b, h] = matt(f), r = 36 / Math.max(b, h), x = duk(q.target, 38, 38);
  x.translate((38 - b * r) / 2, (38 - h * r) / 2); x.fillStyle = '#fff';
  for (const [i, j] of f) { x.beginPath(); x.roundRect(i * r + 0.5, j * r + 0.5, r - 1, r - 1, r * 0.2); x.fill(); }
}));

export function ritaTopp() {
  const nu = dagnr(idag()), antal = TEST ? DAGAR : Math.max(1, Math.min(DAGAR, nu - dagnr(FORSTA) + 1)), spelat = minne.las('dag')?.datum === idag();
  $('dagar').replaceChildren(...Array.from({ length: antal }, (_, i) => {
    const datum = datumFor(nu - antal + 1 + i), arIdag = datum === idag(), k = knapp('', 'dag', () => valj(datum));
    k.dataset.datum = datum; k.setAttribute('aria-label', skriv(datum, { weekday: 'long', day: 'numeric', month: 'long' }));
    let form;
    if (arIdag && !spelat) form = el('b', 'gata', '?'); else { form = el('canvas'); form.dataset.datum = datum; seForm.observe(form); }
    k.append(el('span', '', arIdag ? 'Idag' : skriv(datum, { weekday: 'short' })), form, el('span', '', skriv(datum, { day: 'numeric', month: 'short' }).replace('.', ''))); return k;
  }));
  $('dagar').scrollLeft = 1e6; valj(idag());
}

async function valj(datum) {
  slutaTopp(); vald = datum;
  for (const k of $('dagar').children) k.setAttribute('aria-pressed', k.dataset.datum === datum);
  $('pall').hidden = true; $('toppLista').replaceChildren(); $('toppFot').textContent = 'Hämtar listan …'; ritaMed();
  try {
    await skickaDag().catch(() => {});
    const n = await anslut(); if (vald !== datum) return;
    sluta = n.lyssnaTopp(dagnr(datum), ANTAL, (l) => { if (vald === datum) visaLista(n, datum, l); }, () => { if (vald === datum) $('toppFot').textContent = 'Listan gick inte att hämta.'; });
  } catch { if (vald === datum) $('toppFot').textContent = 'Topplistan behöver internet.'; }
}

// Den som har klarat banan men saknar namn kan skriva in det här.
function ritaMed() {
  const d = minne.las('dag'); $('toppMed').replaceChildren();
  if (vald !== idag()) return;
  if (d?.datum !== vald) return $('toppMed').append(knapp('Spela dagens bana', 'knapp ljus sand', () => $('dagens').click()));
  if (d.tid >= GAVUPP || d.skickad || (minne.las('namn') && !stotande(minne.las('namn')))) return;
  const rad = el('div', 'rad'), falt = el('input', 'namnfalt'); falt.maxLength = 14; falt.placeholder = 'Ditt namn'; falt.setAttribute('aria-label', 'Ditt namn');
  rad.append(falt, knapp('Var med', 'knapp ljus', () => { const v = falt.value.trim(); if (!v) return falt.focus(); if (stotande(v)) { falt.select(); return notis('Välj ett annat namn'); } minne.spara('namn', v); valj(vald); }));
  $('toppMed').append(el('p', 'info', `Din tid är ${klocka(d.tid)}. Namnet syns för alla.`), rad);
}

function rad(plats, namn, tid, jag) {
  const r = el('div', 'topprad' + (jag ? ' jag' : '')); r.append(el('span', 'p', plats), el('span', 'n', namn), el('span', 't', klocka(tid))); return r;
}
async function visaLista(n, datum, l) {
  l = l.filter((q) => q.namn && q.tid > 0).sort((a, b) => a.tid - b.tid || a.nar - b.nar).map((q) => ({ ...q, jag: q.uid === n.uid, visas: q.uid === n.uid ? 'Du' : visat(q.namn) }));
  ritaMed();
  $('toppFot').textContent = !l.length ? (datum === idag() ? 'Ingen har klarat dagens bana än. Bli först!' : 'Ingen klarade banan den här dagen.') : (l.length < ANTAL ? `${l.length} har klarat banan` : `De ${ANTAL} snabbaste`) + ' · ' + skriv(datum, { weekday: 'long', day: 'numeric', month: 'long' });
  $('pall').hidden = !l.length;
  const topp = l.slice(0, 3), nyckel = datum + topp.map((q) => q.uid + q.tid);
  if (topp.length && nyckel !== visad) { const forsta = !visad; visad = nyckel; byggPall(topp, forsta); }
  $('toppLista').replaceChildren(...l.slice(3).map((q, i) => rad(i + 4, q.visas, q.tid, q.jag)));
  if (l.length === ANTAL && !l.some((q) => q.jag)) { // jag ligger längre ner: hämta bara min egen placering
    const m = await n.minTopp(dagnr(datum)).catch(() => null); if (m && vald === datum) $('toppLista').append(rad(m.plats, 'Du', m.tid, true));
  }
}

// Pallen byggs rad för rad: trean först, vinnaren sist.
const PLATSER = [{ rader: 3, farg: 3, start: 520 }, { rader: 2, farg: 2, start: 260 }, { rader: 1, farg: 1, start: 0 }];
function byggPall(topp, rorlig) {
  const c = $('pall'), W = c.clientWidth, H = c.clientHeight, s = Math.min(49, W / 6.9), b = 2 * s, mitt = [W / 2, W / 2 - b - s * 0.3, W / 2 + b + s * 0.3], golv = H - 12, t0 = performance.now(), FALL = 380, MELLAN = 120;
  c.setAttribute('aria-label', topp.map((q, i) => `${i + 1}: ${q.visas}, ${klocka(q.tid)}`).join('. '));
  const text = (x, t, storlek, vikt, farg, mx, y) => {
    let px = storlek, v = t; const satt = () => { x.font = `${vikt} ${px}px system-ui, -apple-system, sans-serif`; };
    satt(); while (px > 12 && x.measureText(v).width > b + 6) { px--; satt(); }
    while (v.length > 2 && x.measureText(v).width > b + 6) v = v.slice(0, -2).trimEnd() + '…';
    x.fillStyle = farg; x.fillText(v, mx, y);
  };
  cancelAnimationFrame(bild);
  (function rita(nu) {
    const t = rorlig && !stilla ? Math.max(0, nu - t0) : 1e6, x = duk(c, W, H); let ror = false; x.textAlign = 'center';
    topp.forEach((q, i) => {
      const { rader, farg, start } = PLATSER[i], x0 = mitt[i] - s, uppe = golv - rader * s, klar = start + (rader - 1) * MELLAN + FALL;
      if (t < klar) {
        for (let r = 0; r < rader; r++) {
          const k = Math.min(1, Math.max(0, (t - start - r * MELLAN) / FALL)); if (!k) continue;
          x.save(); x.globalAlpha = Math.min(1, k * 2.5); x.translate(x0, golv - (r + 1) * s - (1 - k * k) * s * 2.6); ritaBit(x, [[0, 0], [1, 0]], s, farg); x.restore();
        }
      } else {
        const ljus = Math.max(0, 0.55 * (1 - (t - klar) / 420));
        x.save(); x.translate(x0, uppe); ritaBit(x, Array.from({ length: rader * 2 }, (_, j) => [j % 2, j >> 1]), s, farg, { ljus }); x.restore();
        x.globalAlpha = Math.min(1, (t - klar) / 260);
        x.fillStyle = 'rgba(16,22,15,.8)'; x.font = `720 ${s * 0.8}px system-ui, -apple-system, sans-serif`; x.textBaseline = 'middle'; x.fillText(i + 1, mitt[i], uppe + rader * s / 2 + 2); x.textBaseline = 'alphabetic';
        text(x, q.visas, 17, 640, '#eef2ec', mitt[i], uppe - 31); text(x, klocka(q.tid), 15, 600, q.jag ? '#bad65c' : '#9fada7', mitt[i], uppe - 11);
        x.globalAlpha = 1;
      }
      if (t < klar + 420) ror = true;
    });
    if (ror) bild = requestAnimationFrame(rita);
  })(t0);
}
addEventListener('resize', () => { visad = ''; if (vald && !$('topp').hidden) valj(vald); });
