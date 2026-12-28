// Själva pusslandet: en duk med formen överst och bitarna under. Bitarna glider mjukt mot sina mål.
import { $, GAVUPP, klocka, knapp, minne } from './bas.js';
import { bitKant, duk, laggBit, laggForm, ritaBit, ritaDis, ritaMotivbit, ritaNitar, ritaSkimmer, slappBilder } from './glas.js';
import { matt, rotera, skapaPussel, vand } from './pussel.js';
import { synligt, utanRegler } from './resa.js';
import { scen, slackEffekter, splitter, stilla } from './effekter.js';
import { fira } from './fira.js';
import { LANDAR, SLUT, TRAFF, andel, flygning, nitstorlek, ritaSlag, ritaUr, ritaVag, skak, stot } from './minuten.js';
import { ledljus, ritaLjusvag, slumpaSlag, vridning } from './ledljus.js';
import { klang, pausaMusik, tapp } from './ljud.js';
import { IN, NOLLA, TAKT, UT, platser, ritaPaus, ritaTal, snurr, vandHem } from './paus.js';
import { visa } from './skal.js';

const c = $('plan');
let ctx, W = 0, H = 0, g = null, p = null; // g = måtten, p = pågående bana
let dra = null, tryck = null, vrid = null, los = null, vald = -1, igang = false, forra = 0;

// bana: { fro, niva, rubrik, spara: nyckel eller null, klar(ms) -> { text, knappar } }
// pausbar: klockan går att pausa. Då göms bitarna och formen, så att man inte kan fundera vidare gratis.
// Resan skickar i stället med pussel (en färdig bana med specialregler) och lugn (ingen klocka).
export function starta(bana) {
  const pussel = bana.pussel || skapaPussel(bana.fro, bana.niva), sparat = bana.spara && minne.las('pagar-' + bana.spara);
  p = { ...bana, form: pussel.form, losning: pussel.losning, full: new Set(pussel.form.map(String)), start: sparat?.start || Date.now(), slut: 0, paus: (bana.pausbar && sparat?.paus) || 0,
    bitar: pussel.bitar.map((b, i) => ({ celler: sparat?.lagen?.[i]?.celler || b.celler, pos: ((!pussel.minne || sparat?.lagen?.[i]?.fast) && sparat?.lagen?.[i]?.pos) || null, // Minnet börjar om, annars kunde man titta igen gratis
      fast: !!sparat?.lagen?.[i]?.fast, farg: b.farg, ur: b.ur, vink: 0, speg: 1 })),
    dimma: pussel.dimma || null, ordn: sparat?.ordn || [] };
  p.kol = kolumner();
  for (const l of pussel.last || []) satt(l);
  p.dis = new Map(); p.sedda = null; p.minne = pussel.minne || 0; visaForst(); lattaDimman();
  vald = -1; dra = tryck = vrid = los = null;
  $('spelRubrik').textContent = bana.rubrik; $('klar').hidden = true; $('verktyg').hidden = false;
  $('klocka').hidden = $('geUpp').hidden = !!bana.lugn; $('vand').hidden = !!bana.motiv; $('tips').hidden = !bana.tips; $('tillKarta').hidden = !bana.karta; $('tillKarta').onclick = bana.karta || null; $('tom').textContent = bana.lugn || bana.tips ? 'Töm' : 'Töm formen'; ritaTips();
  $('regelbox').hidden = !bana.regelrad; $('regelrad').textContent = bana.regelrad || ''; $('kop').hidden = !bana.kop; $('kop').onclick = bana.kop || null;
  p.inn = stilla ? 0 : performance.now(); $('tidknapp').hidden = !!bana.lugn; visaPaus(); if (p.paus) p.pausad = { fran: 1, nar: performance.now(), t0: performance.now() };
  visa('spel'); mata(); efter(); tick(); if (fylld()) klart(tid()); // man gick härifrån medan sista ledtråden var på väg
  if (!stilla) $('spelRubrik').animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
const kolumner = () => (p.bitar.length > 18 ? 7 : p.bitar.length > 8 ? 6 : p.bitar.length > 6 ? 4 : 3); // en pusselbild har sexton eller tjugo bitar
function lamna(vidare) { // bitarna faller bort innan nästa bana kommer fram
  if (stilla || !p) return vidare(); if (p.ut) return; const bana = p; p.ut = performance.now(); slackEffekter(); klang([523, 392], 0.03); rita(); setTimeout(() => { if (p === bana) vidare(); }, 430);
}
export const slappBana = () => { p = null; pausaMusik(false); };
const spara = () => { if (p.spara && !p.slut) minne.spara('pagar-' + p.spara, { start: p.start, ...(p.paus && { paus: p.paus }), lagen: p.bitar.map((b) => ({ celler: b.celler, pos: b.pos, fast: b.fast })), ordn: p.ordn }); };
function satt(l) { // lägger en bit där lösningen vill ha den, och låser den
  const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), b = p.bitar[l.bit];
  b.celler = l.celler.map(([a, d]) => [a - x, d - y]); b.pos = [x, y]; b.fast = true;
}
const tackta = (b) => (b.pos ? b.celler.map(([x, y]) => [x + b.pos[0], y + b.pos[1]]) : []);
let tittade = 0; // Minnet: formen syns i p.titta ms till och döljs sedan. Klockan står still och formen är dold medan en ruta ligger framför.
function visaForst() { p.titta = p.minne * 1000; tittade = performance.now(); }
const allaRutor = () => { const [b, h] = matt(p.form); return Array.from({ length: b * h }, (_, i) => String([i % b, Math.floor(i / b)])); };
function lattaDimman() { // bara rutorna runt den senast lagda biten syns, resten döljs igen
  p.ordn = p.ordn.filter((i) => p.bitar[i].pos); p.bitar.forEach((b, i) => { if (b.pos && !p.ordn.includes(i)) p.ordn.push(i); });
  if (p.minne) p.sedda = new Set(p.titta && $('ark').hidden ? allaRutor() : []);
  if (p.dimma) p.sedda = new Set(synligt(p.ordn.length ? tackta(p.bitar[p.ordn.at(-1)]) : [p.dimma]));
}
const fylld = () => (p.motiv ? p.bitar.every((b) => b.fast) : p.form.length === upptagna().size);
const iMinuten = () => !!p.minut && p.minut.steg < 2; // en ledtråd är på väg: bitarna är låsta, och i en match visar klockan bara minuten som läggs på
export const tid = () => Math.min(GAVUPP - 1000, Math.max(300, iMinuten() && !p.minut.led ? p.minut.tid + p.tips.straff * andel(performance.now() - p.minut.t0) : (p.slut || p.paus || Date.now()) - p.start));
function tick() {
  if (p?.titta && !p.slut && !$('spel').hidden) {
    const nu = performance.now(); if ($('ark').hidden) p.titta = Math.max(0, p.titta - Math.min(250, nu - tittade)); tittade = nu;
    $('regelrad').textContent = p.titta ? `Lägg formen på minnet: ${Math.ceil(p.titta / 1000)}` : p.regelrad;
    if (!p.titta) efter(); else if (!!p.sedda?.size !== $('ark').hidden) { lattaDimman(); rita(); }
  }
  if (p && !$('spel').hidden) $('klocka').textContent = $('pausTid').textContent = klocka(tid()); }
setInterval(tick, 100);

// ---------- Pausen ----------
// p.paus: klockslaget då man pausade, det sparas så att pausen ligger kvar om appen stängs. p.pausad: rörelsen in i och ut ur pausen, finns tills brädet är tillbaka.
let flyg = null; // siffrorna på väg mellan toppen och urtavlan
function visaPaus() {
  const pa = !!p.paus, ned = !!p.raknar, forra = flyg; flyg = null; forra?.cancel(); pausaMusik(pa);
  $('spel').classList.toggle('pausad', pa); $('spel').classList.toggle('vilar', pa); $('spel').classList.toggle('pausbar', !!p.pausbar); $('spel').classList.remove('atervander');
  $('verktyg').hidden = pa; $('fortsatt').hidden = !pa || ned; $('avbryt').hidden = !ned; $('pausruta').hidden = !pa; $('geUpp').disabled = pa; $('tidknapp').disabled = !p.pausbar || pa || !!p.slut;
}
const pausgrad = (nu) => { const q = p.pausad; return stilla ? +!!p.paus : Math.min(1, Math.max(0, q.fran + (p.paus ? (nu - q.nar) / IN : (q.nar - nu) / UT))); };
function flygTid(ms, ut) {
  const a = $('klocka').getBoundingClientRect(), b = $('pausTid').getBoundingClientRect(), uppe = { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` }, mitt = { transform: 'none' };
  return (flyg = $('pausTid').animate(ut ? [mitt, uppe] : [uppe, mitt], { duration: ms, easing: 'cubic-bezier(.5,0,.15,1)', fill: ut ? 'forwards' : 'none' }));
}
export function pausa() {
  if (!p?.pausbar || p.paus || p.slut || p.ut || iMinuten()) return; const nu = performance.now(), k = p.pausad ? pausgrad(nu) : 0;
  if (dra) p.bitar[dra.i].pos = tryck?.vridit ? null : dra.fran; tryck = dra = vrid = los = null; vald = -1; // en bit man håller i åker tillbaka dit den låg
  p.minut = null; p.paus = Date.now(); p.pausad = { fran: k, nar: nu, t0: p.pausad?.t0 ?? nu, ring: p.pausad?.ring }; efter(); tick(); visaPaus(); klang([784, 587, 392], 0.045); if (!stilla) flygTid(IN * 0.75);
}
// Fortsätt räknar ner först. Tiden står still och bitarna är gömda ända till nollan, då startar klockan.
export function raknaNer() {
  if (!p?.paus || p.raknar) return; p.raknar = { nar: performance.now(), takt: -1 }; visaPaus(); rita();
  const klar = () => { $('spel').classList.remove('atervander', 'pausad'); $('pausruta').hidden = true; }; if (stilla) return klar();
  $('spel').classList.add('atervander'); const a = flygTid(420, true); a.onfinish = () => { if (flyg === a) klar(); };
}
const takter = (nu) => (p.raknar ? Math.max(0, nu - p.raknar.nar) / TAKT : null);
export function avbrytNer() { // tillbaka till pausen
  if (!p?.raknar) return; p.pausad.t0 -= snurr(takter(performance.now())); p.raknar = null; visaPaus(); rita(); if (!stilla) flygTid(420);
}
export function fortsatt() {
  if (!p?.paus) return; const nu = performance.now(), k = pausgrad(nu); if (p.raknar) p.pausad.t0 -= snurr(takter(nu));
  p.start += Math.max(0, Date.now() - p.paus); p.paus = 0; p.raknar = null; p.pausad.fran = k; p.pausad.nar = nu; if (p.pausad.ring) vandHem(p.pausad.ring, p.bitar, W, H, nu - p.pausad.t0);
  tick(); visaPaus(); efter();
}
$('tidknapp').onclick = pausa; $('fortsatt').onclick = raknaNer; $('avbryt').onclick = avbrytNer;
document.addEventListener('visibilitychange', () => { if (document.hidden) avbrytNer(); }); // lämnar man appen under nedräkningen är det paus igen
function pausbild(nu) { // ritar pausen i stället för brädet. Falskt när brädet är tillbaka
  let ned = takter(nu); if (ned !== null) {
    const n = Math.min(3, Math.floor(ned)); if (n !== p.raknar.takt) { p.raknar.takt = n; klang([[523], [587], [659], [784, 1047, 1319]][n], 0.05); navigator.vibrate?.(n === 3 ? 18 : 8); }
    if (ned >= NOLLA) { p.pausad.slappt = nu; fortsatt(); ned = null; }
  }
  const q = p.pausad, k = pausgrad(nu); if (!k && !p.paus) { p.pausad = null; return false; }
  if (k === 1 && !stilla && ned === null && p.paus && q.ring && nu - ritad < 30) { rita(); return true; } // när allt har lagt sig räcker 30 bilder i sekunden
  ritad = nu; if (k === 1) p.bitar.forEach((b, i) => Object.assign(b, mal(i), { vink: 0, speg: 1 }));
  q.ring ??= platser(p.bitar, W, H); ctx.clearRect(0, 0, W, H); const syns = Math.max(0, 1 - k / 0.42) ** 1.5, still = ned !== null && stilla ? Math.floor(ned) + 0.5 : ned;
  if (syns) { const s = 0.9 + 0.1 * syns, a = (g.b * g.r) / 2, d = (g.h * g.r) / 2; ctx.save(); ctx.translate(g.x + a, g.y + d); ctx.scale(s, s); ctx.translate(-a, -d); ctx.globalAlpha = syns; laggForm(ctx, p.form, g.r, g.skala); ctx.restore(); }
  ritaPaus(ctx, { W, H, k, tid: stilla ? 0 : nu - q.t0 + (ned === null ? 0 : snurr(ned)), nu: stilla ? 0 : nu, sek: (tid() / 1000) % 60, ned: still, ring: q.ring, bitar: p.bitar, skala: g.skala, rita: (b, s) => laggBit(ctx, b.celler, s, b.farg, { r: b.s <= g.liten ? g.liten : g.r, skala: g.skala }) });
  if (ned !== null) ritaTal(ctx, { W, H, ned: still, skala: g.skala }); else if (!p.paus && nu - q.slappt < 420) ritaTal(ctx, { W, H, ned: 3.5, bort: (nu - q.slappt) / 420, skala: g.skala });
  if (!stilla || ned !== null) rita(); return true;
}

// Två sätt att lägga ut banan. Surfplattor (duken är bredare än 500) får större rutor och bitar, mobilen har sina fasta mått.
const rutH = (h) => (p.fest ? h + 0.55 : h), mittY = (hojd, h, s) => (p.fest ? Math.max((hojd - h * s) / 2, 0.45 * s) : (hojd - h * s) / 2); // plats för hoppet när nivån är klar
function under(b, h) { // stående skärm: bitarna ligger under brädet
  const m = Math.min(W, H), kol = p.kol, rader = Math.ceil(p.bitar.length / kol), fackH = Math.min(W / kol, W > 500 ? m * 0.2 : 104, H * 0.42 / rader), fackB = W > 500 ? Math.min(W / kol, fackH * 1.4) : W / kol, brH = H - rader * fackH - 10;
  const s = Math.min((W - (W > 500 ? 60 : 12)) / b, (brH - 12) / rutH(h), W > 500 ? m * 0.128 : 58);
  return { r: s, x: (W - b * s) / 2, y: mittY(brH, h, s), kol, fackB, fackH, hyllX: W / 2, hyllY: H - rader * fackH, brB: W, brH, liten: Math.min(fackB, fackH) / 4.5 };
}
function bredvid(b, h) { // liggande skärm: bitarna ligger till höger om brädet, i så många kolumner som ger störst rutor
  let bast = null;
  for (let kol = 1; kol <= 5; kol++) {
    const rader = Math.ceil(p.bitar.length / kol), fack = Math.min(H * 0.27, H / rader, (W * 0.42) / kol), s = Math.min((W - kol * fack - 108) / b, (H - 12) / rutH(h), H * 0.17), varde = s + fack * 0.2;
    if (!bast || varde > bast.varde + 0.5) bast = { varde, kol, rader, fack, s };
  }
  const { kol, rader, fack, s } = bast, luft = Math.min(100, W - 48 - b * s - kol * fack), x = (W - b * s - luft - kol * fack) / 2;
  return { r: s, x, y: mittY(H, h, s), kol, fackB: fack, fackH: fack, hyllX: x + b * s + luft + (kol * fack) / 2, hyllY: (H - rader * fack) / 2, brB: b * s + 2 * x, brH: H, liten: fack / 4.5 };
}
export function mata() {
  const r = c.parentElement.getBoundingClientRect(); if (!p || !r.width) return;
  W = r.width; H = r.height; c.style.width = W + 'px'; c.style.height = H + 'px'; ctx = duk(c, W, H, W > 500 ? 2 : 3); slappBilder();
  const [b, h] = matt(p.form); g = { ...(W > 500 && W > H * 1.1 ? bredvid(b, h) : under(b, h)), b, h, skala: ctx.getTransform().a };
  p.bitar.forEach((_, i) => { const m = mal(i); const b = p.bitar[i]; if (stilla || (b.x === undefined && (b.pos || !p.inn))) Object.assign(b, m); else if (b.x === undefined) Object.assign(b, { x: m.x, y: H + 50 + i * 38, s: m.s * 0.7, vink: i % 2 ? 0.7 : -0.7 }); }); // bitarna kommer upp en efter en
  rita();
}
addEventListener('resize', () => { if (!$('spel').hidden) mata(); });

function mal(i) { // dit biten är på väg
  const b = p.bitar[i], [w, h] = matt(b.celler);
  if (p.ut && !p.motiv && b.x !== undefined && performance.now() - p.ut > i * 28) return { x: b.x + (b.x - W / 2) * 0.12, y: H + 190, s: b.s * 0.94 };
  if (dra?.i === i && dra.flyttat) return { x: dra.x, y: dra.y, s: g.r };
  if (b.pos) return { x: g.x + (b.pos[0] + w / 2) * g.r, y: g.y + (b.pos[1] + h / 2) * g.r, s: g.r };
  const rad = Math.floor(i / g.kol), iRad = Math.min(g.kol, p.bitar.length - rad * g.kol);
  return { x: g.hyllX + ((i % g.kol) - (iRad - 1) / 2) * g.fackB, y: g.hyllY + (rad + 0.5) * g.fackH, s: g.liten };
}
const upptagna = (utom) => new Set(p.bitar.flatMap((b, i) => (b.pos && i !== utom ? b.celler.map(([x, y]) => String([x + b.pos[0], y + b.pos[1]])) : [])));
function narmaste(i) { // närmaste plats där biten får ligga, högst tre fjärdedels ruta bort
  const b = p.bitar[i], [w, h] = matt(b.celler), fx = (dra.x - g.x) / g.r - w / 2, fy = (dra.y - g.y) / g.r - h / 2, tagna = upptagna(i);
  let bast = null, langd = 0.75;
  for (let y = Math.floor(fy); y <= Math.ceil(fy); y++) for (let x = Math.floor(fx); x <= Math.ceil(fx); x++) {
    const l = Math.hypot(x - fx, y - fy);
    if (l < langd && b.celler.every(([a, d]) => { const k = String([a + x, d + y]); return p.full.has(k) && !tagna.has(k); })) { bast = [x, y]; langd = l; }
  }
  return bast;
}

function rita() { if (!igang) { igang = true; forra = performance.now(); requestAnimationFrame(steg); } }
let ritad = 0;
function steg(nu) {
  igang = false; if (!p || !g || $('spel').hidden || p.zoom) return; // p.zoom: bilden står still medan man flyger in i den
  if (p.pausad && pausbild(nu)) return;
  if (p.slut && p.motiv && nu - p.slutNu > 2000 && nu - ritad < 30) return rita(); // den levande bilden nöjer sig med 30 bilder i sekunden, så att knapparna svarar direkt
  ritad = nu; if (p.minut) minuten(nu); const m = p.minut;
  const k = stilla ? 1 : 1 - Math.exp(-Math.min(0.05, Math.max(0, (nu - forra) / 1000)) * 20); let ror = !!dra || !!m; forra = nu;
  ctx.clearRect(0, 0, W, H); ctx.save(); if (m) ctx.translate(...skak(m.t));
  const in_ = p.inn ? Math.min(1, (nu - p.inn) / 420) : 1, bort = p.ut && !p.motiv ? Math.max(0, 1 - (nu - p.ut) / 300) : 1, syns = Math.max(0, Math.min(1 - (1 - in_) ** 3, bort)); if (syns < 1 || p.ut) ror = true;
  ctx.save(); ctx.translate(g.x, g.y); if (syns < 1) { const q = 0.84 + 0.16 * syns, a = (g.b * g.r) / 2, d = (g.h * g.r) / 2; ctx.globalAlpha = syns; ctx.translate(a, d); ctx.scale(q, q); ctx.translate(-a, -d); } laggForm(ctx, p.form, g.r, g.skala);
  if (p.sedda && ritaDimma(k)) ror = true;
  if (dra?.plats && !(p.sedda && p.bitar[dra.i].celler.some(([a, d]) => !p.sedda.has(String([a + dra.plats[0], d + dra.plats[1]]))))) { // i dimman avslöjas inget i förväg
    // visar var biten hamnar om man släpper
    const b = p.bitar[dra.i]; ctx.translate(dra.plats[0] * g.r, dra.plats[1] * g.r); ctx.globalAlpha = 0.38; ritaEn(b, g.r);
  }
  ctx.restore();
  if (vald >= 0 && !p.bitar[vald].pos && dra?.i !== vald && !p.slut) {
    const m = mal(vald), q = Math.min(g.fackB, g.fackH) - 6;
    ctx.fillStyle = 'rgba(255,255,255,.055)'; ctx.beginPath(); ctx.roundRect(m.x - q / 2, m.y - q / 2, q, q, 16); ctx.fill();
  }
  const overst = dra ? dra.i : m?.i, ordning = p.bitar.map((_, i) => i).sort((a, b) => (overst === a) - (overst === b));
  const heltTackt = p.slut && p.motiv && (stilla || nu - p.slutNu > 2000); // den levande bilden ligger över allt: rita inte bitarna under
  if (!heltTackt) for (const i of ordning) {
    const b = p.bitar[i], dit = mal(i), [w, h] = matt(b.celler), flyger = m?.i === i && m.steg === 1 ? (m.led ? m.led.bit(m.t - m.fore, dit) : flygning(m.fran, dit, m.t)) : null, { ljus = 0, ...lage } = flyger || {};
    if (m?.i === i && m.steg === 0) ritaUr(ctx, [g.x + (g.b * g.r) / 2, g.y + (g.h * g.r) / 2], Math.min(g.brB * 0.43, (g.brH - 16) / 2), [b.x, b.y], m.t);
    if (m?.led && m.i === i && m.steg === 1) { m.led.under(ctx, m.t - m.fore, dit); if (!flyger) { Object.assign(b, dit, { vink: 0, speg: 1 }); continue; } } // i skärvor: de ritas efter bitarna
    if (flyger) Object.assign(b, lage); else for (const [f, till] of [['x', dit.x], ['y', dit.y], ['s', dit.s], ['vink', vrid?.i === i ? vrid.rest : p.ut && !p.motiv ? (i % 2 ? 0.9 : -0.9) : 0], ['speg', 1]]) {
      const d = till - b[f]; if (Math.abs(d) < (f === 'x' || f === 'y' ? 0.2 : 0.004)) b[f] = till; else { b[f] += d * ((f === 'vink' ? vrid?.i === i : dra?.i === i) ? Math.min(1, k * 1.8) : k); ror = true; }
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(Math.abs(b.speg) < 0.03 ? 0.03 : b.speg, 1); ctx.rotate(b.vink); ctx.translate(-w / 2 * b.s, -h / 2 * b.s);
    if ((p.slut || p.titta) && !b.pos) ctx.globalAlpha = 0.35;
    if (p.lyft && b.tagen !== undefined && nu > b.tagen) { ctx.restore(); continue; } // biten har lyft och blivit en pusselbit: kvar är hålet i formen
    if (p.lyft && b.pos) ctx.globalAlpha = 1 - (b.tagen === undefined ? 0.62 : 0) * Math.min(1, Math.max(0, (nu - p.lyft) / 380)) * Math.min(1, Math.max(0, 1 - (nu - p.lyft - 1900) / 500)); // de andra mörknar, så att man ser vilken bit det är
    const hopp = p.slut && b.pos && !stilla ? Math.sin(Math.PI * Math.min(1, Math.max(0, (nu - p.slutNu - (b.vag || 0)) / 560))) : m?.steg === 2 && b.pos && i !== m.i && dra?.i !== i ? stot(Math.hypot(b.x - p.bitar[m.i].x, b.y - p.bitar[m.i].y) / g.r, m.t) : 0; // en våg av hopp när banan är klar, och en liten när en köpt bit slår ner
    if (hopp > 0) { ctx.translate((w / 2) * b.s, (h / 2 - 0.3 * hopp) * b.s); ctx.scale(1 + 0.09 * hopp, 1 + 0.09 * hopp); ctx.translate((-w / 2) * b.s, (-h / 2) * b.s); }
    ritaEn(b, b.s, (dra?.i === i && dra.flyttat) || !!flyger || nu - (b.landad || 0) < 260, Math.max(0.5 * hopp, ljus, m?.led && m.i === i && m.steg === 2 ? 0.85 * (1 - (m.t - LANDAR) / 340) : 0)); if (nu - (b.landad || 0) < 260) ror = true;
    if (b.fast && !p.slut && !p.motiv && !flyger && b.s > g.r * 0.9) ritaNitar(ctx, b.celler, b.s, m?.i === i ? nitstorlek(m.t) : 1);
    if (m?.i === i && m.steg === 2 && !p.slut && m.t - LANDAR > 180) ritaSkimmer(ctx, b.celler, b.s, (m.t - LANDAR - 180) / 420, g.skala);
    if (p.slut && b.pos && nu - p.slutNu < 4800 && !stilla) { if (nu - p.slutNu > 1000 && !p.motiv) ritaSkimmer(ctx, b.celler, b.s, (nu - p.slutNu - 1000) / 1000, g.skala); ror = true; }
    ctx.restore();
  }
  if (m?.led) m.led.over(ctx, m.t - m.fore, mal(m.i));
  if (m?.steg) { const b = p.bitar[m.i], dit = mal(m.i), [w, h] = matt(b.celler); ritaSlag(ctx, m.led ? null : m.fran, dit, g.r, b.celler, [dit.x - (w / 2) * g.r, dit.y - (h / 2) * g.r], m.t, g.skala); }
  ctx.restore();
  if (p.slut && p.motiv && (stilla || nu - p.slutNu > 700)) { ritaLevande(stilla ? 1e5 : nu - p.slutNu - 700); if (!stilla) ror = true; }
  if (p.slut && !p.ut && !p.motiv && !stilla && nu - p.slutNu < 3600) { ritaVarv(nu - p.slutNu); ror = true; }
  if (ror) rita();
}
let glod = null; // skenet runt den färdiga bilden ritas en gång. Att sudda en så stor yta i varje bildruta gjorde hela spelet trögt.
function skenet(s, ljus) {
  if (glod?.s === s && glod.ljus === ljus) return glod.c; const k = document.createElement('canvas'), x = duk(k, s + 120, s + 120), q = x.getTransform().a;
  x.shadowColor = ljus; x.shadowBlur = 34 * q; x.fillStyle = '#000'; x.beginPath(); x.roundRect(61, 61, s - 2, s - 2, 14); x.fill(); glod = { s, ljus, c: k }; return k;
}
function ritaLevande(t) { // pusselbilden: fogarna smälter ihop i en ljusring från den sista biten, och sedan rör sig bilden
  const s = g.b * g.r, k = Math.min(1, t / 1300), e = k * k * (3 - 2 * k), b = p.bitar[p.ordn.at(-1)], l = b ? tackta(b) : [[g.b / 2, g.b / 2]], a = (l.reduce((q, c) => q + c[0] + 0.5, 0) / l.length) * g.r, d = (l.reduce((q, c) => q + c[1] + 0.5, 0) / l.length) * g.r, R = e * s * 1.5, puls = 1 + 0.035 * Math.sin(Math.min(1, Math.max(0, (t - 900) / 700)) * Math.PI), ljus = p.fest?.ljus || '#fff';
  ctx.save(); ctx.translate(g.x + s / 2, g.y + s / 2); ctx.scale(puls, puls); ctx.translate(-s / 2, -s / 2); if (k >= 1) { ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t / 420); ctx.drawImage(skenet(s, ljus), -60, -60, s + 120, s + 120); ctx.globalAlpha = 1; }
  ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, s, s, 14); ctx.clip(); ctx.save(); if (k < 1) { ctx.beginPath(); ctx.arc(a, d, R, 0, 7); ctx.clip(); } ctx.drawImage(p.motiv, 0, 0, s, s); p.levande(ctx, s, t / 1000); ctx.restore();
  if (k < 1) { ctx.globalCompositeOperation = 'lighter'; for (const [w, f] of [[26, 0.25], [12, 0.5], [4, 1]]) { ctx.strokeStyle = ljus; ctx.globalAlpha = f * (1 - k * k); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(a, d, R, 0, 7); ctx.stroke(); } }
  ctx.restore(); if (k >= 1) { const v = t / 700, r = ctx.createConicGradient(v, s / 2, s / 2); r.addColorStop(0, ljus); r.addColorStop(0.16, 'rgba(255,255,255,.35)'); r.addColorStop(0.5, '#fff'); r.addColorStop(0.66, 'rgba(255,255,255,.35)'); r.addColorStop(1, ljus); ctx.strokeStyle = r; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(1, 1, s - 2, s - 2, 14); ctx.stroke(); } ctx.restore();
}
function zooma(vidare) { // rakt in i bilden, på väg till världen
  if (stilla) return vidare(); if (p.ut) return; p.ut = 1e12; p.zoom = true; klang([392, 523, 659, 784], 0.04); $('klar').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  c.style.transformOrigin = `${W / 2}px ${g.y + (g.b * g.r) / 2}px`; const a = c.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.2)', opacity: 1, offset: 0.7 }, { transform: 'scale(3.6)', opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.6,0,.85,.4)' }); a.onfinish = () => { $('klar').getAnimations().forEach((q) => q.cancel()); vidare(); };
}
function ritaVarv(t) { // ett ljus löper runt hela formen och bleknar sedan
  const k = Math.min(1, Math.max(0, (t - 250) / 1350)), syns = Math.min(1, (3600 - t) / 1100); if (!k) return;
  const kant = p.form.reduce((n, [x, y]) => n + [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter((c) => !p.full.has(String(c))).length, 0) * g.r;
  ctx.save(); ctx.translate(g.x, g.y); ctx.lineCap = 'round'; ctx.setLineDash([kant * (k * k * (3 - 2 * k)) * 1.02, kant * 2]); const v = bitKant(p.form, g.r); ctx.strokeStyle = p.fest ? p.fest.ljus : '#bad65c'; ctx.globalCompositeOperation = 'lighter';
  for (const [b, a] of [[0.95, 0.07], [0.7, 0.1], [0.48, 0.14], [0.3, 0.22], [0.18, 0.4]]) { ctx.globalAlpha = syns * a; ctx.lineWidth = g.r * b; ctx.stroke(v); } // skenet byggs av bredare och svagare linjer, det är mycket lättare för mobilen än suddade skuggor
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = syns; ctx.strokeStyle = '#fff'; ctx.lineWidth = g.r * 0.085; ctx.stroke(v); ctx.restore();
}

// Dimman täcker hela rektangeln runt formen, så att den inte avslöjar vilka rutor som finns.
function ritaDimma(k) {
  let ror = false;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.b; x++) {
    const n = String([x, y]), vill = p.sedda.has(n) || p.slut ? 0 : 1; let a = p.dis.get(n) ?? vill;
    if (Math.abs(a - vill) > 0.01) { a += (vill - a) * k * 0.35; ror = true; } else a = vill;
    p.dis.set(n, a);
  }
  ritaDis(ctx, p.dis, g.r); return ror;
}

// En ledtråd lägger nästa bit rätt och låser den. Bitar som ligger i vägen åker tillbaka till hyllan.
function ritaTips() { if (p.tips) { const n = p.tips.antal(); $('tipsAntal').textContent = n; $('tips').disabled = !n || !!p.slut || iMinuten(); } }
$('tips').onclick = () => { if (p?.tips?.fraga && !p.slut) p.tips.fraga(() => ledtrad(true)); else ledtrad(); }; // i en match kostar den tid, då frågar vi först
function ledtrad(betalt) {
  if (!p?.tips || p.slut || p.titta || iMinuten() || !p.tips.antal()) return;
  tryck = dra = vrid = los = null;
  const ratt = (l) => String(tackta(p.bitar[l.bit]).map(String).sort()) === String(l.celler.map(String).sort()), kvar = p.losning.filter((q) => !p.bitar[q.bit].fast), l = kvar.find((q) => !ratt(q)) || kvar[0];
  if (!l) return;
  if (betalt && !stilla) { // urtavlan sveper först, se minuten()
    vald = -1; p.minut = { l, i: l.bit, t0: performance.now(), tid: tid(), steg: 0 }; efter(); ritaTips(); klang(Array.from({ length: 12 }, (_, i) => 620 + i * 45), 0.022);
    $('klocka').animate([{ transform: 'none' }, { transform: 'scale(1.32)', color: '#ffd98a', textShadow: '0 0 16px rgba(255,206,120,.9)', offset: 0.12 }, { transform: 'scale(1.32)', color: '#ffd98a', textShadow: '0 0 16px rgba(255,206,120,.9)', offset: 0.75 }, { transform: 'none' }], { duration: 1450, easing: 'ease-out' }); return;
  }
  if (betalt) p.start -= p.tips.straff; else p.tips.dra();
  const b = p.bitar[l.bit], fore = b.celler; rojOchSatt(l); vald = -1; // sparas direkt, resten är bara till för ögat
  if (!stilla) return lys(l.bit, fore);
  klang([587, 880]); efter(); ritaTips(); if (fylld()) klart(tid());
}
function lys(i, fore) { // biten ligger redan rätt, men ritas från där den låg. Landningen sker vid LANDAR, samma steg som en köpt ledtråd i en match
  const b = p.bitar[i], bana = p, [w, h] = matt(b.celler), har = new Set(b.celler.map(String)), k = $('tips').querySelector('svg').getBoundingClientRect();
  const led = ledljus(slumpaSlag(), { fran: { x: b.x, y: b.y, s: b.s }, celler: b.celler, farg: p.motiv ? undefined : b.farg, r: g.r, w, h, W, kant: bitKant(b.celler, g.r), varv: b.celler.reduce((n, [x, y]) => n + [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter((q) => !har.has(String(q))).length, 0),
    vrid: vridning(fore, b.celler), mitt: [g.x + (g.b * g.r) / 2, g.y + (g.h * g.r) / 2], bradet: { x: g.x, y: g.y, b: g.b * g.r, h: g.h * g.r }, knapp: [k.x + k.width / 2, k.y + k.height / 2], skala: g.skala, rita: (x, r) => ritaNoga(x, b, r) });
  p.minut = { i, led, steg: 1, t0: performance.now() - (LANDAR - led.landar), fore: LANDAR - led.landar };
  scen(led.ms, (x, t) => { if (p === bana) led.ovanpa(x, t, mal(i), c.getBoundingClientRect()); }); klang(led.toner, 0.03); efter(); ritaTips();
}
// Ledtråden och straffet sparas i samma ögonblick, när ljuset träffar biten. Lämnar man banan före det har inget köpts.
function minuten(nu) {
  const m = p.minut, b = p.bitar[m.i]; m.t = Math.max(0, nu - m.t0); if (m.steg < 2 && !m.led) $('klocka').textContent = klocka(tid());
  if (m.steg === 0 && m.t >= TRAFF) { m.steg = 1; m.fran = { x: b.x, y: b.y, s: b.s }; rojOchSatt(m.l); p.start += LANDAR - p.tips.straff; efter(); klang([880, 1319], 0.05); } // animationen kostar ingen tid, bara straffet
  if (m.steg === 1 && m.t >= LANDAR) {
    m.steg = 2; Object.assign(b, mal(m.i), { vink: 0 }); const r = c.getBoundingClientRect(), x = r.left + b.x, y = r.top + b.y, s = g.r; splitter(x, y, b.farg, 22); splitter(x, y, 3, 16); scen(800, (d, t) => (m.led ? ritaLjusvag : ritaVag)(d, x, y, s, t)); klang([147, 392, 587, 784, 1175], 0.07); navigator.vibrate?.([18, 40, 10]);
    efter(); ritaTips(); if (fylld()) klart(tid());
  }
  if (m.t >= SLUT) p.minut = null;
}
function rojOchSatt(l) { const dit = new Set(l.celler.map(String)); p.bitar.forEach((b) => { if (!b.fast && tackta(b).some((q) => dit.has(String(q)))) b.pos = null; }); satt(l); }
// Regeln är köpt loss mitt i banan: extra bitar går i kras, stenen läggs rätt, och dimman eller Minnets slöja tonas bort. Allt annat ligger kvar.
export function kopLoss() {
  if (!p || p.slut) return; tryck = dra = vrid = los = null; vald = -1;
  const forr = p.bitar, lagen = forr.map((_, i) => mal(i)), r = c.getBoundingClientRect(); Object.assign(p, utanRegler(p), { kop: null, titta: 0 });
  forr.forEach((b, i) => { if (!p.bitar.includes(b)) splitter(r.left + lagen[i].x, r.top + lagen[i].y, b.farg, 22); });
  p.ordn = p.ordn.map((i) => p.bitar.indexOf(forr[i])).filter((i) => i >= 0); p.kol = kolumner(); p.last.forEach(rojOchSatt);
  if (p.sedda) p.sedda = new Set(allaRutor());
  $('regelbox').hidden = true; klang([392, 523, 659, 784]); efter(); ritaTips(); mata(); if (fylld()) klart(tid());
}

// Under pusslandet läggs färdiga bilder ut i tre storlekar: hyllans, brädets och en större för biten som flyger. Däremellan förminskas de.
function ritaEn(b, s, lyft, ljus = 0) { // pusselbilder har motiv i stället för glas
  laggBit(ctx, b.celler, s, b.farg, { r: s === g.liten ? s : s > g.r * 1.001 ? g.r * 1.3 : g.r, skala: g.skala, lyft: !!lyft, ljus, bild: p.motiv, ur: b.ur });
}
const ritaNoga = (x, b, r) => (p.motiv ? ritaMotivbit(x, b.celler, r, p.motiv, b.ur) : ritaBit(x, b.celler, r, b.farg)); // på en annan duk, till skärvorna

function snurra(i, satt) {
  if (p.motiv) return; // bilden visar redan vad som är upp
  const b = p.bitar[i]; b.celler = satt(b.celler); if (dra?.i !== i) b.pos = null;
  if (satt === vand) b.speg = -1; else b.vink = -Math.PI / 2;
  if (dra?.i === i) dra.plats = narmaste(i);
  vald = i; tapp(1.2, 0.035); efter();
}
function efter() { $('vand').disabled = vald < 0 || !!p.titta; $('tom').disabled = !!p.titta || iMinuten() || !p.bitar.some((b) => b.pos && !b.fast); lattaDimman(); spara(); rita(); }

function traff(x, y, finger) {
  for (let i = 0; i < p.bitar.length; i++) {
    const b = p.bitar[i], m = mal(i); if (b.fast) continue;
    if (b.pos) { const rx = Math.floor((x - g.x) / g.r) - b.pos[0], ry = Math.floor((y - g.y) / g.r) - b.pos[1]; if (b.celler.some(([a, d]) => a === rx && d === ry)) return i; } else if (Math.abs(x - m.x) < g.fackB / 2 && Math.abs(y - m.y) < g.fackH / 2) return i;
  }
  return -1;
}
export const paBit = (x, y) => { const r = c.getBoundingClientRect(); return !!p && !p.slut && !p.paus && traff(x - r.left, y - r.top) >= 0; }; // börjar man på en bit ska den dras, inte sidan
const punkt = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// Två fingrar vrider biten. Den följer fingrarna och byter läge för varje kvarts varv.
// tryck = fingret som håller biten, vrid = det andra fingret, los = ett finger som landade bredvid alla bitar.
const vinkel = () => Math.atan2(vrid.y - tryck.ny, vrid.x - tryck.nx);
function borjaVrid(id, x, y) {
  if (p.motiv) return;
  if (!dra) {
    const mitt = traff((x + tryck.nx) / 2, (y + tryck.ny) / 2); if (mitt >= 0) tryck.i = mitt; // biten mellan fingrarna
    if (tryck.i < 0) { tryck = null; return; }
    const b = p.bitar[tryck.i], m = mal(tryck.i);
    if (b.pos) { dra = { i: tryck.i, flyttat: true, fran: b.pos, plats: b.pos, x: m.x, y: m.y, fast: true }; b.pos = null; } // en lagd bit vrids där den ligger
  }
  vrid = { id, x, y, i: tryck.i, rest: 0 }; vrid.forra = vinkel(); tryck.vridit = true; vald = tryck.i; rita();
}
function kvart(at) { // at: 1 medsols, -1 motsols
  const b = p.bitar[vrid.i];
  for (let n = at > 0 ? 1 : 3; n; n--) b.celler = rotera(b.celler);
  b.vink -= at * Math.PI / 2; vrid.rest -= at * Math.PI / 2;
  if (dra) dra.plats = narmaste(dra.i);
  tapp(1.2, 0.035); navigator.vibrate?.(8);
}
function vridVidare() {
  const nu = vinkel(); let d = nu - vrid.forra; vrid.forra = nu;
  if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
  vrid.rest += d; while (Math.abs(vrid.rest) > 0.9) kvart(Math.sign(vrid.rest));
  rita();
}
function slutaVrida() { // en påbörjad vridning räcker, man behöver inte vrida hela kvarten
  if (Math.abs(vrid.rest) > 0.4) kvart(Math.sign(vrid.rest));
  vrid = null; tryck.x = tryck.nx; tryck.y = tryck.ny; efter();
}
c.addEventListener('pointerdown', (e) => {
  if (!p || p.slut || p.pausad || p.titta || iMinuten() || e.button > 0 || vrid) return; // p.titta: i Minnet är bitarna låsta medan man tittar
  const [x, y] = punkt(e), finger = e.pointerType === 'touch';
  if (tryck) { if (finger && tryck.finger) { c.setPointerCapture(e.pointerId); borjaVrid(e.pointerId, x, y); } return; }
  const i = traff(x, y); if (i < 0 && !finger) return;
  c.setPointerCapture(e.pointerId);
  if (i < 0 && !los) { los = { id: e.pointerId, x, y }; return; }
  tryck = { id: e.pointerId, i, x, y, nx: x, ny: y, finger, tid: e.timeStamp }; hallInne(tryck);
  if (los) { const l = los; los = null; borjaVrid(l.id, l.x, l.y); }
});
c.addEventListener('pointermove', (e) => {
  if (!p || p.slut) return;
  const [x, y] = punkt(e);
  if (los?.id === e.pointerId) { los.x = x; los.y = y; return; }
  if (vrid?.id === e.pointerId) { vrid.x = x; vrid.y = y; vridVidare(); return; }
  if (tryck?.id !== e.pointerId) return;
  tryck.nx = x; tryck.ny = y;
  if (vrid) { vridVidare(); if (!dra || dra.fast) return; }
  if (dra?.fast) { if (Math.hypot(x - tryck.x, y - tryck.y) < 7) return; dra.fast = false; }
  if (!dra) {
    if (Math.hypot(x - tryck.x, y - tryck.y) < 7) return;
    angraVand(e); const b = p.bitar[tryck.i]; dra = { i: tryck.i, flyttat: true, fran: b.pos }; b.pos = null; vald = tryck.i; tapp(1.1, 0.025); $('vand').disabled = false;
  }
  const h = matt(p.bitar[dra.i].celler)[1];
  dra.x = x; dra.y = y - (tryck.finger ? (h / 2) * g.r + 0.8 * Math.min(g.r, 58) : 0); // biten hålls ovanför fingret så att den syns
  dra.plats = narmaste(dra.i); rita();
});
// Håll inne en bit i hyllan för att vända den. Börjar man dra eller vrida innan tiden har gått händer inget, och efteråt kan man dra direkt.
const HALLTID = 380;
function hallInne(t) {
  if (t.i < 0 || p.motiv || p.bitar[t.i].pos) return; const bana = p;
  setTimeout(() => { if (tryck !== t || dra || vrid || p !== bana || p.slut || p.titta) return; t.vridit = t.vande = true; snurra(t.i, vand); navigator.vibrate?.(12); }, HALLTID);
}
// Hackar mobilen kan tiden gå ut innan den hinner märka att fingret redan har rört sig eller släppt. Då ångras vändningen.
function angraVand(e) {
  if (!tryck?.vande) return; tryck.vande = false; if (e.timeStamp - tryck.tid >= HALLTID) return;
  const b = p.bitar[tryck.i]; b.celler = vand(b.celler); b.speg = 1; tryck.vridit = false;
}
function slapp(e, avbruten) {
  if (los?.id === e.pointerId) los = null;
  if (vrid && p && !p.slut && (vrid.id === e.pointerId || tryck?.id === e.pointerId)) slutaVrida();
  if (tryck?.id !== e.pointerId) return;
  if (p && !p.slut && !dra) angraVand(e);
  const t = tryck, d = dra; tryck = dra = null; if (!p || p.slut) return;
  if (!d) { if (!avbruten && !t.vridit) { if (p.bitar[t.i].pos) { p.bitar[t.i].pos = null; vald = t.i; efter(); } else snurra(t.i, rotera); } return; }
  const b = p.bitar[d.i]; b.pos = avbruten && !t.vridit ? d.fran : d.plats;
  if (!avbruten) p.ordn = p.ordn.filter((i) => i !== d.i); // en flyttad bit räknas som den senast lagda, så att dimman lättar runt den
  if (b.pos) { klang([[523, 587, 659, 784, 880][d.i % 5]], 0.05); tapp(0.9, 0.05); if (!avbruten) navigator.vibrate?.(8); } else tapp(0.8, 0.035); // varje bit har sin egen ton
  if (p.motiv && b.pos && String(b.pos) === String(b.ur.slice(0, 2))) { b.fast = true; b.landad = performance.now(); klang([784, 1175], 0.05); } // rätt plats i bilden: biten klickar fast
  efter();
  if (fylld()) klart(tid());
}
c.addEventListener('pointerup', (e) => slapp(e, false)); c.addEventListener('pointercancel', (e) => slapp(e, true));
c.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { // på dator: R roterar och F vänder, även medan man drar
  if (!p || p.slut || p.pausad || p.titta || $('spel').hidden || !$('ark').hidden || vald < 0) return;
  if (e.key.toLowerCase() === 'r') snurra(vald, rotera); if (e.key.toLowerCase() === 'f') snurra(vald, vand);
});
$('vand').onclick = () => { if (vald >= 0) snurra(vald, vand); };
$('tom').onclick = () => { tryck = dra = vrid = los = null; vald = -1; p.bitar.forEach((b) => { if (!b.fast) b.pos = null; }); visaForst(); efter(); };

export function geUpp() { // visar en lösning
  if (!p || p.slut) return;
  tryck = dra = vrid = los = p.minut = null; p.bitar.forEach((b) => { b.pos = null; });
  for (const l of p.losning) {
    const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), b = p.bitar[l.bit];
    b.celler = l.celler.map(([a, d]) => [a - x, d - y]); b.pos = [x, y];
  }
  klart(GAVUPP);
}
function klart(ms) {
  p.slut = Date.now(); p.slutNu = ms < GAVUPP ? performance.now() : -1e9; vald = -1;
  if (p.spara) minne.bort('pagar-' + p.spara);
  $('klocka').textContent = klocka(ms);
  if (ms < GAVUPP) {
    const r = c.getBoundingClientRect(), mittAv = (b) => { const l = tackta(b); return [l.reduce((s, q) => s + q[0] + 0.5, 0) / l.length, l.reduce((s, q) => s + q[1] + 0.5, 0) / l.length]; }, lagda = p.bitar.filter((b) => b.pos), fran = mittAv(p.bitar[p.ordn.at(-1)] || lagda[0]);
    for (const b of lagda) { const [x, y] = mittAv(b); b.vag = Math.hypot(x - fran[0], y - fran[1]) * 125; } // vågen börjar i biten som lades sist
    const skala = 2 ** ((p.fest?.varld || 0) / 12); klang([523, 587, 659, 784, 880, 1047, 1175, 1319].slice(0, Math.max(4, Math.min(8, lagda.length + 1))).map((hz) => hz * skala)); // en ton per bit, och varje värld klingar lite högre
    if (p.fest) fira(p.fest.varld, p.form.map(([x, y]) => [r.left + g.x + (x + 0.5) * g.r, r.top + g.y + (y + 0.5) * g.r]), [r.left + g.x + fran[0] * g.r, r.top + g.y + fran[1] * g.r], g.r, p.fest.stor);
    if (!p.fest) p.bitar.forEach((b) => { if (b.pos) splitter(r.left + g.x + (b.pos[0] + 1) * g.r, r.top + g.y + (b.pos[1] + 1) * g.r, b.farg, 9); });
  }
  const { text, knappar, extra, vinst } = p.klar(ms); // vinst: raden om intjänade ledtrådar
  $('klarText').textContent = text; $('klarExtra').replaceChildren(...[extra, vinst].filter(Boolean)); $('klarKnappar').replaceChildren(...knappar.map(([t, f, byt], i) => knapp(t, 'knapp' + (i ? '' : ' ljus'), byt === 'zooma' ? () => zooma(f) : byt ? () => lamna(f) : f)));
  if (extra?.flyg && ms < GAVUPP) { // en vunnen pusselbit lyfter från en av bitarna man lade, den sista först
    const bana = p, lagda = [...new Set([...p.ordn].reverse().map((i) => p.bitar[i]).concat(p.bitar))].filter((b) => b?.celler.length > 1);
    extra.flyg(lagda.map((b) => { const lage = () => { const r = c.getBoundingClientRect(), q = mal(p.bitar.indexOf(b)); return { x: r.left + q.x, y: r.top + q.y, r: q.s }; }; return { lage: () => (p === bana ? lage() : null), celler: b.celler, farg: b.farg, tas: (tid, tand) => { p.lyft ??= tid; b.tagen ??= tid + tand; } }; })); // läget läses hela tiden, för brädet krymper när segerrutan kommer fram
  }
  if (vinst) { const bana = p; vinst.flyg(() => { if (p !== bana || $('spel').hidden) return null; const r = c.getBoundingClientRect(); return p.form.map(([x, y]) => [r.left + g.x + (x + 0.5) * g.r, r.top + g.y + (y + 0.5) * g.r]); }, extra ? extra.framme - 350 : p.motiv ? 2300 : 900); } // efter pusselbitarna, när den lagda bilden har visat sig eller när vågen har gått över brädet
  $('verktyg').hidden = $('kop').hidden = $('tidknapp').disabled = true; $('klar').hidden = false; $('klar').classList.toggle('fest', !!p.fest); mata();
}
// Bara för testerna: var bitarna och formen ligger på skärmen.
export const testlage = () => ({ slut: p.slut, paus: p.paus, pausad: !!p.pausad, raknar: takter(performance.now()), tid: tid(), g, kopt: p.minut?.tid, titta: p.titta, sedda: p.sedda ? [...p.sedda] : null, bitar: p.bitar, losning: p.losning, mal: p.bitar.map((_, i) => mal(i)), ruta: c.getBoundingClientRect().toJSON() });
