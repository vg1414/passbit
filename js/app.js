// Startar appen och kopplar ihop vyerna: ensam, matcher och spelet.
import { $, GAVUPP, el, klocka, knapp, minne } from './bas.js';
import { NIVAER } from './pussel.js';
import { MATCHNIVAER, rondniva, stallning as rakna } from './match.js';
import * as Nat from './nat.js';
import * as Notis from './notis.js';
import * as Topp from './topplista.js';
import { ritaStat, slutaStat } from './statistik.js';
import './guide.js';
import './finger.js';
import * as Karta from './karta.js';
import { svitledtrad } from './resa.js';
import { svitrad } from './svit.js';
import * as Album from './album.js';
import { ritaKort, ritaStart, slutaSjalv, tillMidnatt, traningskort } from './sjalv.js';
import { besok } from './besok.js';
import { stotande, visat } from './namn.js';
import { arena, kodkort, lagesrad, rondlista, slutaArena } from './matchvy.js';
import { ritaMatchkort } from './matchkort.js';
import { ritaKontakt } from './kontakt.js';
import { startaLobbyluft } from './lobbyluft.js';
import { duk, ritaMotiv } from './glas.js';
import { segerregn, stilla } from './effekter.js';
import { klang } from './ljud.js';
import { notis, oppnaArk, stangArk, visa } from './skal.js';
import { geUpp, slappBana, starta } from './spel.js';

const fel = (e) => (/permission/i.test(e.message + e.code) ? 'Servern sa nej. Prova igen.' : /import|fetch|network|module/i.test(e.message) ? 'Ingen kontakt med servern. Kolla nätet.' : e.message);
let bakat = () => visa('start');

// ---------- Startsidan ----------
function ritaHjalte() {
  const h = $('hjalte'), t0 = performance.now();
  (function bild(nu) {
    if ($('start').hidden) return;
    const r = h.getBoundingClientRect(); // mäts varje gång, listan kan ha ändrat höjden
    const t = stilla ? 1 : Math.min(1, Math.max(0, nu - t0) / 1500); ritaMotiv(duk(h, r.width, r.height), r.width, r.height, t);
    if (t < 1) requestAnimationFrame(bild);
  })(t0);
}

// Listan med matcher kan krympa bilden: rita om den i rätt storlek.
new ResizeObserver(() => { const h = $('hjalte'), r = h.getBoundingClientRect(); if (r.width && h.width) ritaMotiv(duk(h, r.width, r.height), r.width, r.height); }).observe($('hjalte'));

// ---------- Spela själv ----------
const { idag } = Topp;
const igar = (d) => new Date(Date.parse(d + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
const svitNu = (d, datum) => (d.tid < GAVUPP && (d.datum === datum || d.datum === igar(datum)) ? d.svit || 0 : 0); // dagar i rad man har klarat dagens bana. Ger man upp eller missar en dag börjar det om
function ritaSjalv() {
  const d = minne.las('dag') || {}, gjord = d.datum === idag(), pagar = minne.las('pagar-dag' + idag()), svit = svitNu(d, idag());
  $('dagText').textContent = gjord ? `${d.tid < GAVUPP ? 'Klar på ' + klocka(d.tid) : 'Uppgiven'}\nNy bana om ${tillMidnatt()}` : pagar?.paus ? `Pausad på ${klocka(pagar.paus - pagar.start)}` : 'Samma bana för alla';
  $('dagSvit').textContent = `${svit} dagar i rad`; $('dagSvit').hidden = svit < 2;
  $('dagens').disabled = gjord; $('tillTopp').hidden = !Topp.PA;
  $('resaText').textContent = Karta.status();
  const rek = minne.las('rekord') || {};
  $('nivaer').replaceChildren(...NIVAER.map((n, i) => traningskort(i, rek[i], () => traning(i))));
  ritaKort(gjord, d.tid);
}
$('dagens').onclick = () => {
  const datum = idag(); bakat = () => visa('sjalv');
  starta({ pausbar: true, fro: 'dag' + datum, niva: 1, rubrik: `${new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(datum + 'T12:00:00Z'))}`, spara: 'dag' + datum, klar(ms) {
    const klarad = ms < GAVUPP, svit = klarad ? svitNu(minne.las('dag') || {}, datum) + 1 : 0;
    minne.spara('dag', { datum, tid: ms, svit });
    Topp.skickaDag().catch(() => {}); // utan nät skickas tiden nästa gång
    return { vinst: klarad ? Karta.tjana(1 + svitledtrad(svit), svitrad(svit, datum)) : null, text: klarad ? `Dagens bana klar på ${klocka(ms)}` : 'Så här kunde den läggas. Ny bana i morgon.', knappar: [...(Topp.PA ? [['Topplista', () => visa('topp')]] : []), ['Klar', () => visa('sjalv')]] };
  } });
};
Album.koppla((bana) => { bakat = () => visa('album'); starta({ ...bana, tips: Karta.ledtrad }); }, (v) => Karta.resTill(v), Karta.tjana);
Karta.koppla((bana) => { bakat = () => visa('resa'); starta(bana); });
function traning(niva) {
  bakat = () => visa('sjalv');
  starta({ fro: 't' + Date.now() + Math.random(), niva, rubrik: NIVAER[niva].namn, spara: null, klar(ms) {
    const rek = minne.las('rekord') || {}, nytt = ms < GAVUPP && !(rek[niva] <= ms);
    if (nytt) { rek[niva] = ms; minne.spara('rekord', rek); }
    return { text: ms >= GAVUPP ? 'Så här kunde den läggas' : nytt ? 'Nytt rekord!' : `Rekord ${klocka(rek[niva])}`, knappar: [['Ny bana', () => traning(niva), true], ['Tillbaka', () => visa('sjalv')]] };
  } });
}

// ---------- Ny match ----------
const val = { niva: minne.las('valNiva') ?? 1, antal: minne.las('valAntal') ?? 5 };
function segment(id, alt, falt, spara) {
  const rita = () => $(id).replaceChildren(...alt.map(([v, t]) => { const k = knapp(t, '', () => { val[falt] = v; minne.spara(spara, v); rita(); }); k.setAttribute('aria-pressed', val[falt] === v); return k; }));
  rita();
}
segment('valNiva', MATCHNIVAER.map((n, i) => [i, n]), 'niva', 'valNiva'); segment('valAntal', [3, 5, 7].map((n) => [n, n]), 'antal', 'valAntal');
const stallning = (...a) => { const s = rakna(...a); if (s?.andra) s.andra = visat(s.andra); return s; }; // motståndarens namn genom filtret
function lasNamn(falt) {
  const n = $(falt).value.trim(); if (!n) { $(falt).focus(); notis('Skriv ditt namn först'); return null; }
  if (stotande(n)) { $(falt).focus(); notis('Välj ett annat namn'); return null; }
  minne.spara('namn', n); return n;
}
const upptagen = async (k, f) => { k.disabled = true; try { await f(); } catch (e) { notis(fel(e)); } k.disabled = false; };
$('skapa').onclick = () => { const n = lasNamn('namn'); if (n) upptagen($('skapa'), async () => { const kod = await Nat.skapaMatch(n, val.niva, val.antal); oppnaMatch(kod); }); };
$('gaMed').onclick = () => { const kod = $('kod').value.trim().toUpperCase(); if (!/^[A-Z]{6}$/.test(kod)) return notis('Koden är sex bokstäver'); const n = lasNamn('namn'); if (n) upptagen($('gaMed'), () => franLank(kod)); };
async function bjudIn(kod) {
  const u = new URL(location.href); u.hash = kod; const text = `${minne.las('namn')} utmanar dig i Passbit! Kod ${kod}`;
  if (navigator.share) { try { await navigator.share({ text, url: u.href }); } catch { /* stängde rutan */ } return; }
  try { await navigator.clipboard.writeText(`${text}\n${u.href}`); notis('Länken är kopierad'); } catch { prompt('Kopiera länken:', u.href); }
}

// ---------- Matchen ----------
let oppen = null, senaste = null, slutaMatch = null;
async function oppnaMatch(kod) {
  slutaMatch?.(); oppen = kod; senaste = null; $('matchInnehall').replaceChildren(el('p', 'info', 'Hämtar matchen …')); visa('match');
  try {
    const n = await Nat.anslut(); if (oppen !== kod) return;
    slutaMatch = n.lyssna('matcher/' + kod, (m) => { if (oppen === kod) { senaste = m; ritaMatch(n.uid); } });
    Notis.fornya();
  } catch (e) { $('matchInnehall').replaceChildren(el('p', 'info', fel(e))); }
}
let visadMatch = null;
function ritaMatch(uid) {
  const kod = oppen, m = senaste, plats = Nat.minPlats(m, uid), s = plats === undefined ? null : stallning(m, plats, Nat.osant(kod));
  if (!s) return $('matchInnehall').replaceChildren(el('p', 'info', 'Matchen finns inte längre.'));
  const ny = visadMatch !== kod, a = arena(s, m.spelare[plats].namn), ut = [a, el('p', 'lagesrad', lagesrad(s)), ...(s.andra ? [] : [kodkort(kod, () => bjudIn(kod), () => notis('Koden är kopierad'))]), rondlista(s, ny)]; visadMatch = kod; // rörelserna spelas bara när vyn öppnas, inte när en ny tid kommer in
  $('matchRubrik').textContent = `${MATCHNIVAER[m.info.niva]} · ${m.info.antal} ronder`;
  if (s.nasta >= 0) ut.push(knapp(minne.las(`pagar-${kod}-${s.nasta}`) ? `Fortsätt rond ${s.nasta + 1}` : `Spela rond ${s.nasta + 1}`, 'knapp ljus', () => rond(kod, m, plats, s.nasta)));
  if (s.slut) {
    const k = knapp(m.revansch ? 'Till revanschen' : 'Revansch', 'knapp ljus', () => upptagen(k, async () => {
      if (m.revansch) return franLank(m.revansch, true);
      oppnaMatch(await Nat.skapaMatch(m.spelare[plats].namn, m.info.niva, m.info.antal, kod));
    })); ut.push(k);
  }
  $('matchInnehall').replaceChildren(...ut); a.visa();
  if (s.slut && s.vann > 0 && !(minne.las('firade') || []).includes(kod)) { minne.spara('firade', [...(minne.las('firade') || []).slice(-30), kod]); segerregn([0, 1, 2, 3, 4, 5]); klang([523, 659, 784, 1047, 1319]); } // en gång per vunnen match
}
// I en match köper man ledtrådar med tid. Straffet ingår i tiden som sparas, så servern behöver inte veta något.
const matchtips = { antal: () => '+1 min', straff: 60000, fraga(kop) {
  const d = el('div', 'knappar'); d.append(el('h3', '', 'Köpa en ledtråd?'), el('p', 'info', 'En bit läggs på rätt plats, och du får en minut extra på tiden.'), knapp('Köp för 1 minut', 'knapp ljus', () => { stangArk(); kop(); }), knapp('Fortsätt pussla', 'knapp', stangArk)); oppnaArk(d);
} };
function rond(kod, m, plats, r) {
  bakat = () => oppnaMatch(kod);
  starta({ fro: `${m.info.fro}:${r}`, niva: rondniva(m.info.niva, r, m.info.antal), rubrik: `Rond ${r + 1} av ${m.info.antal}`, spara: `${kod}-${r}`, pausbar: true, tips: matchtips, klar(ms) {
    Nat.sparaTid(kod, plats, r, ms).catch(() => notis('Tiden är sparad här och skickas när nätet är tillbaka'));
    const nu = senaste || m, s = stallning(nu, plats, { ...Nat.osant(kod), [r]: ms }), x = s.ronder[r], namn = s.andra || 'Motståndaren';
    const text = !x.klar ? `${namn} har inte spelat ronden än` : `${namn}: ${klocka(x.andra)}. ` + (x.vann > 0 ? 'Du tog ronden!' : x.vann < 0 ? `Ronden går till ${namn}.` : 'Lika!');
    return { text, knappar: [...(s.nasta >= 0 ? [['Nästa rond', () => rond(kod, nu, plats, s.nasta), true]] : []), ['Till matchen', () => oppnaMatch(kod)]] };
  } });
}

// ---------- Inbjudan ----------
async function franLank(kod, direkt = false) {
  const n = await Nat.anslut(), m = await n.las('matcher/' + kod);
  if (!m?.info) throw new Error('Det finns ingen match med den koden.');
  if (Nat.minPlats(m, n.uid) !== undefined) return oppnaMatch(kod);
  if (m.spelare[1]) throw new Error('Matchen har redan två spelare.');
  if (direkt) { await Nat.gaMed(kod, visat(minne.las('namn') || 'Spelare 2')); return oppnaMatch(kod); }
  $('bjudenText').textContent = `${visat(m.spelare[0].namn)} utmanar dig: ${m.info.antal} ronder, ${MATCHNIVAER[m.info.niva].toLowerCase()}. Ni får samma banor och spelar när ni vill. Snabbast vinner ronden.`;
  $('bjudenNamn').value = minne.las('namn') || '';
  $('anta').onclick = () => { const namn = lasNamn('bjudenNamn'); if (namn) upptagen($('anta'), async () => { await Nat.gaMed(kod, namn); oppnaMatch(kod); }); };
  visa('bjuden');
}
function kollaLank() {
  const kod = location.hash.slice(1).toUpperCase(); if (!/^[A-Z]{6}$/.test(kod)) return;
  history.replaceState(null, '', location.pathname + location.search); franLank(kod).catch((e) => notis(fel(e)));
}
addEventListener('hashchange', kollaLank);

// ---------- Listan med matcher ----------
let slutaLista = [], mina = {}, lagen = {};
async function foljMatcher() {
  slutaFolja(); if (!minne.las('namn')) return; // har aldrig spelat match: ingen anledning att ansluta
  try {
    const n = await Nat.anslut(); if ($('start').hidden) return; slutaFolja();
    const foljda = new Set();
    slutaLista.push(n.lyssna(`mina/${n.uid}`, (v) => {
      mina = v || {};
      for (const kod of Object.keys(mina).sort((a, b) => mina[b] - mina[a]).slice(0, 15)) if (!foljda.has(kod)) { foljda.add(kod); slutaLista.push(n.lyssna('matcher/' + kod, (m) => { lagen[kod] = m; ritaLista(n); })); }
      ritaLista(n);
    }));
  } catch { /* utan nät visas ingen lista */ }
}
function slutaFolja() { slutaLista.forEach((f) => f()); slutaLista = []; }
function ritaLista(n) {
  const rader = Object.keys(mina).map((kod) => { const m = lagen[kod], plats = Nat.minPlats(m, n.uid), s = plats === undefined ? null : stallning(m, plats, Nat.osant(kod)); return s && { kod, s, pagar: s.nasta >= 0 && !!minne.las(`pagar-${kod}-${s.nasta}`), revansch: s.slut && m.revansch && !mina[m.revansch] }; }).filter(Boolean);
  rader.sort((a, b) => (b.s.nasta >= 0) - (a.s.nasta >= 0) || !!b.revansch - !!a.revansch || a.s.slut - b.s.slut || mina[b.kod] - mina[a.kod]);
  ritaMatchkort(rader, { oppna: oppnaMatch, bort(kod) {
    const d = el('div', 'knappar'); d.append(el('h3', '', 'Ta bort matchen?'), el('p', 'info', 'Den försvinner bara ur din lista.'), knapp('Ta bort', 'knapp ljus', () => { stangArk(); n.skriv({ [`mina/${n.uid}/${kod}`]: null }).catch((e) => notis(fel(e))); }), knapp('Avbryt', 'knapp', stangArk)); oppnaArk(d);
  } });
}

// ---------- Gemensamt ----------
let toppFran = 'start'; // tillbakapilen i topplistan går dit man kom ifrån
addEventListener('vy', ({ detail: vy }) => {
  if (vy === 'start' || vy === 'sjalv') toppFran = vy;
  if (vy !== 'spel') slappBana();
  slutaArena(); if (vy !== 'match') visadMatch = null;
  if (vy !== 'match' && vy !== 'spel') { slutaMatch?.(); slutaMatch = null; oppen = null; }
  if (vy === 'start') { startaLobbyluft(); ritaHjalte(); foljMatcher(); } else slutaFolja();
  Topp.slutaTopp(); if (vy === 'topp') Topp.ritaTopp();
  slutaStat(); if (vy === 'stat') ritaStat();
  Karta.byt(vy); Album.slutaAlbum(); if (vy === 'album') Album.ritaAlbum();
  if (vy === 'kontakt') ritaKontakt();
  if (vy === 'sjalv') ritaSjalv(); else if (vy === 'start') ritaStart(); else slutaSjalv();
  if (vy === 'match' || vy === 'ny') Notis.ritaVal($(vy).querySelector('.notisval'));
  if (vy === 'ny') $('namn').value = minne.las('namn') || '';
});
document.addEventListener('click', (e) => { const k = e.target.closest('[data-till],[data-ark]'); if (k?.dataset.till) visa(k.dataset.till); if (k?.dataset.ark) oppnaArk(k.dataset.ark); });
$('startTopp').hidden = !Topp.PA;
$('toppBak').onclick = () => visa(toppFran);
$('spelBak').onclick = () => bakat();
$('geUpp').onclick = () => {
  if (!$('klar').hidden) return;
  const d = el('div', 'knappar'); d.append(el('h3', '', 'Visa lösningen?'), el('p', 'info', 'Då räknas banan som uppgiven.'), knapp('Visa lösningen', 'knapp ljus', () => { stangArk(); geUpp(); }), knapp('Fortsätt pussla', 'knapp', stangArk)); oppnaArk(d);
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { Karta.ledtrad.antal(); Nat.vakna().catch(() => {}); Nat.skickaOsant().catch(() => {}); Topp.skickaDag().catch(() => {}); besok().catch(() => {}); } });
addEventListener('online', () => Nat.skickaOsant().catch(() => {}));
Nat.skickaOsant().catch(() => {}); Topp.skickaDag().catch(() => {});
Karta.ledtrad.antal(); // dagens ledtråd, för att man öppnade spelet
visa('start'); kollaLank();
setTimeout(() => besok().catch(() => {}), 4000); // räknar spelaren när spelet har hunnit starta
// Testsidan för specialregler, bara med ?regeltest i adressen.
if (new URLSearchParams(location.search).has('trycklogg')) import('../test/trycklogg.js');
if (new URLSearchParams(location.search).has('regeltest')) import('../test/regeltest.js').then((m) => m.default((bana) => { bakat = () => visa('regeltest'); starta(bana); }));
// Ett tryck på en notis när appen redan är öppen.
navigator.serviceWorker?.addEventListener('message', ({ data }) => { if (/^[A-Z]{6}$/.test(data?.kod)) franLank(data.kod).catch((e) => notis(fel(e))); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
