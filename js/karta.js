// Resans karta: varje värld är en egen form där klarade nivåer fylls med glas.
import { $, el, knapp, minne } from './bas.js';
import { duk, ritaBit, ritaForm, ritaSkimmer } from './glas.js';
import { medTjanade, LOSPRIS, REGLER, SISTA, VARLDAR, arJatte, arSista, byggNiva, forstaI, infoFor, nivaerI, reglerFor, sistaI, tips, utanRegler, varldFor, varldsform } from './resa.js';
import { segerregn, splitter, stilla } from './effekter.js';
import { klang } from './ljud.js';
import { notis, oppnaArk, stangArk, visa } from './skal.js';
import { idag } from './topplista.js';
import { spelaRegelfilm } from './regelfilm.js';
import { MOTIV, motiv } from './motiv.js';
import { arKlar, arKopt, attLagga, bildFor, bitarFor, kanLaggas, klara, lagda, nagotNytt, sparaKlar, sparaKopt, sparr } from './framsteg.js';
import * as Album from './album.js';
import { franKod, slaIhop, tillKod } from './flytt.js';
import { varldsbyte } from './varldsbyte.js';
import { bakgrund } from './bakgrund.js';
import { lamprad } from './nyledtrad.js';
import { ritaVarldskort, slutaVarldskort, varldskort } from './varldskort.js';
import { kopLoss } from './spel.js';

const nasta = () => klara() + 1, farg = (n) => (n * 7 + 2) % 6, BLOCK = [[0, 0], [1, 0], [0, 1], [1, 1]];
const nivaer = (v) => Array.from({ length: nivaerI(v) }, (_, i) => forstaI(v) + i);
export const status = () => (sparr() ? `${sparr().niva ? `Nivå ${sparr().niva}` : Album.pusseltext(sparr().varld)} · ${infoFor(sparr().varld).namn}` : klara() ? `Nivå ${nasta()} · ${infoFor(varldFor(nasta())).namn}` : 'Nivåer som blir svårare och svårare');
const oppenVarld = () => (sparr()?.varld ?? varldFor(nasta())); // den sista världen man får gå in i
let spela, varld = 0, nyss = 0, bild = 0, g = null, luft = 0, luftOm = null;
export const koppla = (f) => { spela = f; };

// Bakgrunden följer världen, både på kartan och medan man spelar en av dess nivåer.
function farga(v) {
  const s = document.body.style; if (v === null) { s.removeProperty('--ljus'); s.removeProperty('--sida'); return; }
  s.setProperty('--ljus', infoFor(v).ljus); s.setProperty('--sida', infoFor(v).mork);
}
let iResan = false, spelvarld = 0, resFran = null;
export function byt(vy) {
  cancelAnimationFrame(bild); cancelAnimationFrame(luft); slutaVarldskort(); luftOm = null; $('spelLuft').hidden = true;
  if (vy === 'resa') { varld = resFran ?? (nyss ? varldFor(nyss) : oppenVarld()); resFran = null; ritaResa(); } else if (vy === 'spel' && iResan) { $('spelLuft').hidden = false; startaLuft($('spelLuft'), spelvarld); } else if (vy !== 'album') farga(null);
  iResan = false;
}

function ritaResa() { for (const f of resaSteg()) f(); }
// Kartan i fem delar. När man reser till en ny värld görs en del per bildruta, så att flygningen inte stannar upp.
function resaSteg() { let kor; return [ritaRubrik, () => { kor = startaLuft($('resaLuft'), varld, true); }, ritaVarldar, ritaKarta, () => kor?.()]; }
function ritaRubrik() {
  const v = infoFor(varld), antal = nivaer(varld).filter(arKlar).length; farga(varld);
  $('resaNamn').textContent = v.namn; $('resaInfo').textContent = `Värld ${varld + 1} · ${antal} av ${nivaerI(varld)} klara`;
  $('tillAlbum').classList.toggle('nytt', nagotNytt()); $('tillAlbum').onclick = Album.oppna;
  const n = nasta(), knappen = $('resaSpela'), stopp = sparr(), vantar = stopp && !stopp.niva ? stopp.varld : attLagga(), pusslet = $('resaPussel'); // ett pussel som väntar eller är påbörjat går före nästa nivå
  pusslet.hidden = vantar < 0; pusslet.classList.toggle('ljus', !stopp?.niva); knappen.hidden = !!stopp && !stopp.niva; knappen.classList.toggle('ljus', vantar < 0 || !!stopp?.niva); if (vantar >= 0) { pusslet.textContent = Album.pusseltext(vantar); pusslet.onclick = () => Album.laggBild(vantar); }
  const mot = stopp?.niva || n; // en överhoppad nivå måste tas innan nästa värld öppnas
  knappen.textContent = varldFor(mot) === varld ? `Spela nivå ${mot}` : `Till ${infoFor(varldFor(mot)).namn}`;
  knappen.onclick = () => { if (varldFor(mot) === varld) startaNiva(mot); else bytVarld(varldFor(mot), !stopp && n === forstaI(varldFor(n))); }; // första gången man kommer till världen får resan ta lite tid
}
function ritaVarldar() {
  const k = klara(), n = nasta(), stopp = sparr(), antalVarldar = k < SISTA ? VARLDAR.length : varldFor(n) + 2; // efter den sista egna världen syns alltid en till
  const helt = []; $('varldar').replaceChildren(...Array.from({ length: antalVarldar }, (_, i) => {
    const q = infoFor(i), oppen = i <= oppenVarld(), b = knapp('', 'varld' + (oppen ? '' : ' stangd'), () => { if (!oppen) return notis(stopp && i === varldFor(n) ? (stopp.niva ? `Klara nivå ${stopp.niva} först` : 'Öppnas när du har lagt pusslet') : `Öppnas när du har klarat nivå ${sistaI(i - 1)}`); if (i !== varld) bytVarld(i, false); }), c = el('canvas');
    b.setAttribute('aria-pressed', i === varld); b.setAttribute('aria-label', `Värld ${i + 1}, ${q.namn}${oppen ? '' : ', låst'}`); if (nivaer(i).every(arKlar)) { b.classList.add('helklar'); b.setAttribute('aria-label', `Värld ${i + 1}, ${q.namn}, klar`); b.append(varldskort(i), el('span', '', q.namn)); helt.push(i); return b; }
    b.append(c, el('span', '', q.namn));
    const f = varldsform(i), r = Math.min(56 / f.b, 50 / f.h), x = duk(c, 56, 50), l = r > 7 ? 0.5 : 0.35; x.translate((56 - f.b * r) / 2, (50 - f.h * r) / 2);
    nivaer(i).forEach((nr, j) => { const [a, d, s] = f.platser[j]; x.fillStyle = arKlar(nr) ? ['#bad65c', '#f492b0', '#68c6ec', '#f0ce8e', '#b2a0f4', '#80e2b6'][farg(nr)] : 'rgba(255,255,255,.2)'; x.beginPath(); for (const [p, q2] of s === 2 ? BLOCK : [[0, 0]]) x.roundRect((a + p) * r + l, (d + q2) * r + l, r - l * 2, r - l * 2, r * 0.22); x.fill(); });
    return b;
  }));
  const vald = $('varldar').children[varld]; $('varldar').scrollLeft = vald.offsetLeft - ($('varldar').clientWidth - vald.clientWidth) / 2; ritaVarldskort(helt, varld, farg);
}

export function resTill(till) { nyss = 0; resFran = till - 1; visa('resa'); bytVarld(till, true); } // när bilden av nästa värld är lagd
function bytVarld(till, lang) {
  const q = $('resaKarta').getBoundingClientRect(), brickor = []; // de klarade nivåerna lossnar från kartan
  if (g) for (const n of nivaer(varld)) if (arKlar(n)) { const [[a, d], st] = mal(n); brickor.push({ x: q.left + g.x + (a + st / 2) * g.r, y: q.top + g.y + (d + st / 2) * g.r, r: g.r, celler: st === 2 ? BLOCK : [[0, 0]], farg: farg(n) }); }
  if (lang && !stilla) $('resaKarta').style.opacity = 0; // bitarna flyger iväg, de ska inte ligga kvar också
  const l = $('resaLuft'); if (!stilla) { cancelAnimationFrame(luft); stillaBild(till, l.clientWidth, l.clientHeight); } // den gamla världens bakgrund står still medan man flyger, all kraft går till resan
  varldsbyte(till, brickor, lang, [() => { nyss = 0; varld = till; }, ...resaSteg()]);
}
const mal = (n) => { const v = varldFor(n), [a, d, s] = varldsform(v).platser[n - forstaI(v)]; return [[a, d], s]; };
function ritaKarta() {
  cancelAnimationFrame(bild); $('resaKarta').style.opacity = '';
  const c = $('resaKarta'), W = c.clientWidth, H = c.clientHeight, f = varldsform(varld), r = Math.min((W - 56) / f.b, (H - 96) / f.h, 74), nu = sparr()?.niva || nasta(), k = klara(), ny = nyss, t0 = performance.now(); if (!W || !H) return;
  g = { r, x: (W - f.b * r) / 2, y: (H - f.h * r) / 2 };
  c.setAttribute('aria-label', `${infoFor(varld).namn}, nivå ${forstaI(varld)} till ${sistaI(varld)}. Klarade: ${$('resaInfo').textContent.match(/(\d+) av/)[1]}.`);
  const { form } = f, helt = ny && arJatte(ny), slut = helt ? 2600 : 700; let ringt = false;
  (function ett(tid) {
    const x = duk(c, W, H), t = ny && !stilla ? Math.max(0, tid - t0) : 1e6; x.translate(g.x, g.y); ritaForm(x, form, r);
    for (const n of nivaer(varld)) {
      const [[a, d], st] = mal(n), s = st * r, celler = st === 2 ? BLOCK : [[0, 0]], klar = arKlar(n), denna = n === nu;
      const fall = n === ny ? Math.min(1, t / 420) : 1; x.save(); x.translate(a * r, d * r);
      if (denna) { const gl = x.createRadialGradient(s / 2, s / 2, r * 0.3, s / 2, s / 2, s * 1.1); gl.addColorStop(0, 'rgba(214,236,130,.42)'); gl.addColorStop(1, 'rgba(214,236,130,0)'); x.fillStyle = gl; x.fillRect(-s * 0.6, -s * 0.6, s * 2.2, s * 2.2); }
      if (klar || denna) {
        x.save(); x.globalAlpha = Math.min(1, fall * 2.5); x.translate(0, -(1 - fall * fall) * r * 2.4); ritaBit(x, celler, r, denna ? 0 : farg(n), { lage: denna ? 'lyft' : 'lagd', ljus: n === ny ? Math.max(0, 0.55 * (1 - (t - 420) / 280)) * (fall === 1) : 0 });
        if (helt && t > 700 && t < slut) ritaSkimmer(x, celler, r, (t - 700) / 1000);
        x.restore();
      }
      if (n !== ny || fall === 1) siffra(x, n, s, klar || denna);
      x.restore();
    }
    if (ny && !ringt && t >= 420) { ringt = true; klang(helt ? [523, 659, 784, 1047, 1319] : [523, 784]); if (t < 1e5) { const q = c.getBoundingClientRect(), [[a, d], st] = mal(ny); splitter(q.left + g.x + (a + st / 2) * r, q.top + g.y + (d + st / 2) * r, farg(ny), helt ? 40 : 16); if (helt) segerregn([0, 1, 2, 3, 4, 5]); } }
    if (t < slut) bild = requestAnimationFrame(ett); else nyss = 0;
  })(t0);
}
function siffra(x, n, s, ljus) { // alla siffror är lika stora. Stjärnan (egen regel) och kronan (jättenivå) ligger svagt bakom.
  const m = s / 2, r = arJatte(n) ? s / 2 : s; x.save(); x.fillStyle = ljus ? 'rgba(16,22,15,.2)' : 'rgba(240,206,142,.3)'; x.lineJoin = 'round'; x.beginPath();
  if (arJatte(n)) { const b = s * 0.31, y = m - s * 0.02; x.moveTo(m - b, y + b * 0.72); [[-1, -0.5], [-0.45, 0.05], [0, -0.8], [0.45, 0.05], [1, -0.5], [1, 0.72]].forEach(([i, j]) => x.lineTo(m + b * i, y + b * j)); x.closePath(); x.fill(); }
  else if (reglerFor(n).length) { const b = s * 0.44; for (let i = 0; i < 8; i++) { const v = (i * Math.PI) / 4 - Math.PI / 2, l = i % 2 ? b * 0.4 : b; x.lineTo(m + Math.cos(v) * l, m + Math.sin(v) * l); } x.closePath(); x.fill(); }
  x.restore(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ljus ? 'rgba(16,22,15,.88)' : 'rgba(236,244,240,.62)'; x.font = `700 ${r * (n > 999 ? 0.29 : 0.36)}px system-ui, -apple-system, sans-serif`; x.fillText(n, m, m + 1 + (arJatte(n) ? s * 0.045 : 0));
}
$('resaKarta').parentElement.addEventListener('click', (e) => { // duken sticker ut 40 och 20 pixlar så att skenet får plats, trycken tas av rutan den ligger i
  if (!g) return; const q = $('resaKarta').getBoundingClientRect(), a = (e.clientX - q.left - g.x) / g.r, d = (e.clientY - q.top - g.y) / g.r;
  for (const n of nivaer(varld)) { const [[i, j], st] = mal(n); if (a >= i && a < i + st && d >= j && d < j + st) { if (n <= nasta()) startaNiva(n); else notis(`Klara nivå ${nasta()} först`); return; } }
});
addEventListener('resize', () => { if (!$('resa').hidden) { nyss = 0; ritaKarta(); } luftOm?.(); });

// Världens levande bakgrund, bakom kartan och bakom pusslet. Det stilla ritas en gång, sedan bara det som rör sig, 30 bilder i sekunden.
let botten = {}; // den stilla delen av världens bakgrund, den dyraste. Ritas innan resan börjar
function stillaBild(v, W, H) { const k = `${v}|${W}|${H}`; if (botten.k !== k) { const c = el('canvas'); bakgrund(v).botten(duk(c, W, H, 2), W, H); botten = { k, c }; } return botten.c; }
function startaLuft(c, v, vanta) { // vanta: förbered och rita en bild, men ge tillbaka en funktion som sätter igång rörelsen
  cancelAnimationFrame(luft); $('spelLuft').hidden = c.id !== 'spelLuft'; const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
  const x = duk(c, W, H, 2), b = bakgrund(v), stilla_ = stillaBild(v, W, H); let forra = 0;
  const rita = (nu) => { x.clearRect(0, 0, W, H); x.drawImage(stilla_, 0, 0, W, H); b.rita(x, W, H, nu / 1000); };
  luftOm = () => startaLuft(c, v); if (stilla) return rita(2000); const kor = () => (function ett(nu) { luft = requestAnimationFrame(ett); if (nu - forra < 30 || (c.id === 'spelLuft' && !$('klar').hidden)) return; forra = nu; rita(nu); })(performance.now()); if (!vanta) return kor(); rita(performance.now()); return kor; // står still under segern, då behövs kraften till den
}

// ---------- En nivå ----------
$('flytta').onclick = () => {
  oppnaArk('flytt'); const har = () => ({ klara: klara(), hoppade: minne.las('resa')?.hoppade || [], bilder: lagda() }), kod = tillKod(har()); $('flyttKod').textContent = kod.length === 7 ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod.match(/.{1,4}/g).join(' '); $('flyttKod').classList.toggle('lang', kod.length > 7);
  $('flyttKod').onclick = async () => { try { await navigator.clipboard.writeText(kod); $('flyttInfo').textContent = 'Koden är kopierad'; } catch { $('flyttInfo').textContent = 'Skriv av koden på den andra enheten'; } };
  $('flyttHamta').onclick = () => {
    const ny = franKod($('flyttIn').value); if (!ny) { $('flyttInfo').textContent = 'Koden stämmer inte. Kolla att alla tecken är rätt.'; return; }
    const { bilder, ...resa } = slaIhop(har(), ny); minne.spara('resa', resa); minne.spara('varldsbilder', bilder); nyss = 0; stangArk(); visa('resa'); notis(resa.klara ? `Klart! Du har kommit till nivå ${resa.klara + 1}` : 'Klart!');
  };
};
const lador = () => { const t = tips(minne.las('tips'), idag()); minne.spara('tips', t); return t; };
export const ledtrad = { antal: () => lador().antal, dra(antal = 1) { const t = lador(); minne.spara('tips', { ...t, antal: t.antal - antal }); } }; // samma ledtrådar i nivåerna och i pusslet
export function tjana(nya, svit) { // intjänade ledtrådar sparas direkt. Ger raden till segerrutan. svit: kalenderbladen från dagens bana
  const t = lador(), antal = medTjanade(t.antal, nya); minne.spara('tips', { ...t, antal }); return lamprad(t.antal, antal, svit);
}
function startaNiva(n) {
  const stopp = n > klara() && sparr(); if (stopp) return stopp.niva ? startaNiva(stopp.niva) : Album.laggBild(stopp.varld); // det som fattas i världen först
  const kopt = arKopt(n), pussel = kopt ? utanRegler(byggNiva(n)) : byggNiva(n), regler = kopt ? [] : reglerFor(n), v = varldFor(n); farga(v); iResan = true; spelvarld = v; if (!arKlar(n) && bildFor(n) < MOTIV.length) setTimeout(() => motiv(bildFor(n)), 900); /* bilden ritas i förväg, så att segern inte hackar */
  spela({ pussel, rubrik: (arJatte(n) ? 'Jättenivå ' : 'Nivå ') + n, spara: 'resa-' + n, lugn: true, karta: () => { nyss = 0; visa('resa'); }, fest: { varld: v, stor: arJatte(n), ljus: infoFor(v).glans }, regelrad: regler.map((r) => REGLER[r][0]).join(' + '),
    tips: ledtrad,
    kop: regler.length && !arKlar(n) ? () => visaKop(n, regler) : null, // fastnar man på en specialnivå
    klar() {
      const forsta = !arKlar(n); if (forsta) { sparaKlar(n); nyss = n; }
      const s = sparr(), text = s?.niva && n === klara() ? `Nivå ${n} klar! Nu fattas bara nivå ${s.niva}.` : n === 100 ? 'Hundra nivåer klara!' : n === SISTA ? 'Femhundra nivåer klara!' : arSista(n) ? `${infoFor(v).namn} är klar!` : `Nivå ${n} klar!`;
      const efter = forsta && n < klara() ? s?.niva || nasta() : n + 1, fri = v >= MOTIV.length && !s && klara() === sistaI(v); // efter: har man tagit igen en överhoppad nivå fortsätter man där man var
      const vinst = forsta && arJatte(n) ? tjana(1) : null;
      const karta = ['Till kartan', () => visa('resa')], spelaKnapp = (t, m) => [[t, () => { nyss = 0; startaNiva(m); }, true]], nastaKnapp = s && n >= klara() ? (s.niva ? spelaKnapp(`Spela nivå ${s.niva}`, s.niva) : []) : forsta && arSista(n) ? [] : spelaKnapp('Nästa nivå', efter);
      if (!forsta) return { text, knappar: [...nastaKnapp, karta] };
      if (bildFor(n) >= MOTIV.length) return { text, vinst, knappar: fri ? [[`Res till ${infoFor(v + 1).namn}`, () => resTill(v + 1)], karta] : [...nastaKnapp, karta] }; // efter nivå 500 finns inga fler bilder att samla
      const b = bildFor(n), nya = bitarFor(n), extra = Album.bitrad(b, nya); // bitarna till bilden av nästa värld
      if (kanLaggas(b)) return { extra, vinst, text: `${text} Du har alla bitar till bilden.`, knappar: [['Pussla ihop bilden', () => { Album.valj(b); visa('album'); }], karta] };
      return { extra, vinst, text: `${text} +${nya.length}\u00a0pusselbit${nya.length > 1 ? 'ar' : ''}`, knappar: [...nastaKnapp, karta] };
    } });
  const nya = regler.filter((r) => !(minne.las('regler') || []).includes(r)); if (!nya.length) return;
  minne.spara('regler', [...(minne.las('regler') || []), ...nya]); // varje regel förklaras en gång
  visaRegler(nya, true);
}
function visaRegler(regler, forsta) {
  const d = el('div', 'knappar'), filmer = [];
  for (const r of regler) { const c = el('canvas', 'regelfilm'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', REGLER[r][1]); filmer.push([c, r]); d.append(el('h3', '', REGLER[r][0]), c, el('p', 'info', REGLER[r][1])); }
  d.append(knapp(forsta ? 'Nu kör vi' : 'Fortsätt', 'knapp ljus', stangArk)); oppnaArk(d); filmer.forEach(([c, r]) => spelaRegelfilm(c, r));
}
function visaKop(n, regler) { // köpet görs först på knappen i rutan, eftersom ledtrådarna inte går att få tillbaka
  const d = el('div', 'knappar'), har = ledtrad.antal(), racker = har >= LOSPRIS;
  const kop = knapp(`Köp loss för ${LOSPRIS} ledtrådar`, 'knapp ljus', () => { ledtrad.dra(LOSPRIS); sparaKopt(n); stangArk(); kopLoss(); }); kop.id = 'kopNu'; kop.disabled = !racker;
  d.append(el('h3', '', regler.length > 1 ? 'Köp loss reglerna' : 'Köp loss regeln'), el('p', '', regler.map((r) => REGLER[r][2]).join(' ')), el('p', 'info', `Sedan löser du banan som en vanlig nivå.${bildFor(n) >= MOTIV.length ? '' : bitarFor(n).length > 1 ? ' Du får ändå alla fyra pusselbitar.' : ' Du får ändå pusselbiten.'}`),
    el('p', 'info', `Du har ${har || 'inga'} ledtråd${har === 1 ? '' : 'ar'}.${racker ? '' : ' Du får en ny varje dag du öppnar spelet, och en när du klarar dagens bana.'}`), kop, knapp('Avbryt', 'knapp', stangArk)); oppnaArk(d);
}
$('regelrad').onclick = () => visaRegler(reglerFor(+$('spelRubrik').textContent.replace(/\D/g, '')));
