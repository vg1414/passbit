// Själva pusslandet: en duk med formen överst och bitarna under. Bitarna glider mjukt mot sina mål.
import { $, GAVUPP, klocka, knapp, minne } from './bas.js';
import { bitKant, duk, ritaBit, ritaDis, ritaForm, ritaMotivbit, ritaNitar, ritaSkimmer } from './glas.js';
import { matt, rotera, skapaPussel, vand } from './pussel.js';
import { synligt } from './resa.js';
import { splitter, stilla } from './effekter.js';
import { fira } from './fira.js';
import { klang, visa } from './skal.js';

const c = $('plan');
const VANDKNAPP = new URLSearchParams(location.search).get('vand'); // prov: 'alla' = en liten vändknapp vid varje bit, 'vald' = bara vid den man senast rörde, 'hall' = håll inne biten
let ctx, W = 0, H = 0, g = null, p = null; // g = måtten, p = pågående bana
let dra = null, tryck = null, vrid = null, los = null, vald = -1, igang = false, forra = 0;

// bana: { fro, niva, rubrik, spara: nyckel eller null, klar(ms) -> { text, knappar } }
// Resan skickar i stället med pussel (en färdig bana med specialregler) och lugn (ingen klocka).
export function starta(bana) {
  const pussel = bana.pussel || skapaPussel(bana.fro, bana.niva), sparat = bana.spara && minne.las('pagar-' + bana.spara);
  p = { ...bana, form: pussel.form, losning: pussel.losning, full: new Set(pussel.form.map(String)), start: sparat?.start || Date.now(), slut: 0,
    bitar: pussel.bitar.map((b, i) => ({ celler: sparat?.lagen?.[i]?.celler || b.celler, pos: ((!pussel.minne || sparat?.lagen?.[i]?.fast) && sparat?.lagen?.[i]?.pos) || null, // Minnet börjar om, annars kunde man titta igen gratis
      fast: !!sparat?.lagen?.[i]?.fast, farg: b.farg, ur: b.ur, vink: 0, speg: 1 })),
    dimma: pussel.dimma || null, ordn: sparat?.ordn || [] };
  p.kol = p.bitar.length > 6 ? 4 : 3;
  p.dis = new Map(); p.sedda = null; p.minne = pussel.minne || 0; visaForst(); lattaDimman();
  vald = -1; dra = tryck = vrid = los = null; forraTryck = { i: -1, tid: 0 };
  $('spelRubrik').textContent = bana.rubrik; $('klar').hidden = true; $('verktyg').hidden = false;
  $('klocka').hidden = $('geUpp').hidden = !!bana.lugn; $('vand').hidden = !!bana.motiv; $('tips').hidden = !bana.tips; $('tillKarta').hidden = !bana.karta; $('tillKarta').onclick = bana.karta || null; $('hoppa').hidden = !bana.hoppa; $('hoppa').onclick = bana.hoppa || null; $('tom').textContent = bana.lugn ? 'Töm' : 'Töm formen'; ritaTips();
  $('regelrad').hidden = !bana.regelrad; $('regelrad').textContent = bana.regelrad || '';
  visa('spel'); mata(); efter(); tick();
}
export const slappBana = () => { p = null; };
const spara = () => { if (p.spara && !p.slut) minne.spara('pagar-' + p.spara, { start: p.start, lagen: p.bitar.map((b) => ({ celler: b.celler, pos: b.pos, fast: b.fast })), ordn: p.ordn }); };
function satt(l) { // lägger en bit där lösningen vill ha den, och låser den
  const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), b = p.bitar[l.bit];
  b.celler = l.celler.map(([a, d]) => [a - x, d - y]); b.pos = [x, y]; b.fast = true;
}
const tackta = (b) => (b.pos ? b.celler.map(([x, y]) => [x + b.pos[0], y + b.pos[1]]) : []);
let tittade = 0; // Minnet: formen syns i p.titta ms till och döljs sedan. Klockan står still och formen är dold medan en ruta ligger framför.
function visaForst() { p.titta = p.minne * 1000; tittade = performance.now(); }
function lattaDimman() { // bara rutorna runt den senast lagda biten syns, resten döljs igen
  p.ordn = p.ordn.filter((i) => p.bitar[i].pos); p.bitar.forEach((b, i) => { if (b.pos && !p.ordn.includes(i)) p.ordn.push(i); });
  if (p.minne) { const [b, h] = matt(p.form); p.sedda = new Set(p.titta && $('ark').hidden ? Array.from({ length: b * h }, (_, i) => String([i % b, Math.floor(i / b)])) : []); }
  if (p.dimma) p.sedda = new Set(synligt(p.ordn.length ? tackta(p.bitar[p.ordn.at(-1)]) : [p.dimma]));
}
const fylld = () => p.form.length === upptagna().size;
export const tid = () => Math.min(GAVUPP - 1000, Math.max(300, (p.slut || Date.now()) - p.start));
function tick() {
  if (p?.titta && !p.slut && !$('spel').hidden) {
    const nu = performance.now(); if ($('ark').hidden) p.titta = Math.max(0, p.titta - Math.min(250, nu - tittade)); tittade = nu;
    $('regelrad').textContent = p.titta ? `Lägg formen på minnet: ${Math.ceil(p.titta / 1000)}` : p.regelrad;
    if (!p.titta) efter(); else if (!!p.sedda?.size !== $('ark').hidden) { lattaDimman(); rita(); }
  }
  if (p && !$('spel').hidden) $('klocka').textContent = klocka(tid()); }
setInterval(tick, 100);

export function mata() {
  const r = c.parentElement.getBoundingClientRect(); if (!p || !r.width) return;
  W = r.width; H = r.height; c.style.width = W + 'px'; c.style.height = H + 'px'; ctx = duk(c, W, H);
  const [b, h] = matt(p.form), rader = Math.ceil(p.bitar.length / p.kol), fackB = W / p.kol, fackH = Math.min(fackB, 104, H * 0.42 / rader), brH = H - rader * fackH - 10;
  const s = Math.min((W - 12) / b, (brH - 12) / (p.fest ? h + 0.55 : h), 58); // plats för hoppet när nivån är klar
  g = { r: s, x: (W - b * s) / 2, y: p.fest ? Math.max((brH - h * s) / 2, 0.45 * s) : (brH - h * s) / 2, b, h, fackB, fackH, hyllY: H - rader * fackH, liten: Math.min(fackB, fackH) / 4.5 };
  p.bitar.forEach((_, i) => { const m = mal(i); if (p.bitar[i].x === undefined || stilla) Object.assign(p.bitar[i], m); });
  rita();
}
addEventListener('resize', () => { if (!$('spel').hidden) mata(); });

function mal(i) { // dit biten är på väg
  const b = p.bitar[i], [w, h] = matt(b.celler);
  if (dra?.i === i && dra.flyttat) return { x: dra.x, y: dra.y, s: g.r };
  if (b.pos) return { x: g.x + (b.pos[0] + w / 2) * g.r, y: g.y + (b.pos[1] + h / 2) * g.r, s: g.r };
  const rad = Math.floor(i / p.kol), iRad = Math.min(p.kol, p.bitar.length - rad * p.kol);
  return { x: W / 2 + ((i % p.kol) - (iRad - 1) / 2) * g.fackB, y: g.hyllY + (rad + 0.5) * g.fackH, s: g.liten };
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
function steg(nu) {
  igang = false; if (!p || !g || $('spel').hidden) return;
  const k = stilla ? 1 : 1 - Math.exp(-Math.min(0.05, Math.max(0, (nu - forra) / 1000)) * 20); let ror = !!dra; forra = nu;
  ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.translate(g.x, g.y); ritaForm(ctx, p.form, g.r);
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
  const ordning = p.bitar.map((_, i) => i).sort((a, b) => (dra?.i === a) - (dra?.i === b));
  for (const i of ordning) {
    const b = p.bitar[i], m = mal(i), [w, h] = matt(b.celler);
    for (const [f, till] of [['x', m.x], ['y', m.y], ['s', m.s], ['vink', vrid?.i === i ? vrid.rest : 0], ['speg', 1]]) {
      const d = till - b[f]; if (Math.abs(d) < (f === 'x' || f === 'y' ? 0.2 : 0.004)) b[f] = till; else { b[f] += d * ((f === 'vink' ? vrid?.i === i : dra?.i === i) ? Math.min(1, k * 1.8) : k); ror = true; }
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(Math.abs(b.speg) < 0.03 ? 0.03 : b.speg, 1); ctx.rotate(b.vink); ctx.translate(-w / 2 * b.s, -h / 2 * b.s);
    if ((p.slut || p.titta) && !b.pos) ctx.globalAlpha = 0.35;
    const hopp = p.slut && b.pos && !stilla ? Math.sin(Math.PI * Math.min(1, Math.max(0, (nu - p.slutNu - (b.vag || 0)) / 430))) : 0; // en våg av hopp när banan är klar
    if (hopp > 0) { ctx.translate((w / 2) * b.s, (h / 2 - 0.3 * hopp) * b.s); ctx.scale(1 + 0.09 * hopp, 1 + 0.09 * hopp); ctx.translate((-w / 2) * b.s, (-h / 2) * b.s); }
    ritaEn(b, b.s, dra?.i === i && dra.flyttat, 0.5 * hopp);
    if (b.fast && !p.slut && b.s > g.r * 0.9) ritaNitar(ctx, b.celler, b.s);
    if (p.slut && b.pos && nu - p.slutNu < 2900 && !stilla) { if (nu - p.slutNu > 650) ritaSkimmer(ctx, b.celler, b.s, (nu - p.slutNu - 650) / 1000); ror = true; }
    ctx.restore();
  }
  if (VANDKNAPP) for (let i = 0; i < p.bitar.length; i++) if (harVandknapp(i)) ritaVandknapp(...vandknappen(i));
  if (p.slut && !stilla && nu - p.slutNu < 2100) { ritaVarv(nu - p.slutNu); ror = true; }
  if (ror) rita();
}
const harVandknapp = (i) => !p.slut && !p.titta && !p.motiv && !p.bitar[i].pos && dra?.i !== i && (VANDKNAPP === 'alla' || (VANDKNAPP === 'vald' && vald === i));
const vandknappen = (i) => { const m = mal(i); return [m.x + g.fackB / 2 - 16, m.y - g.fackH / 2 + 15]; }; // uppe till höger i bitens fack
function ritaVandknapp(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(38,54,50,.94)'; ctx.strokeStyle = 'rgba(226,240,232,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#eef2ec'; ctx.lineWidth = 1.4; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.moveTo(-3, -4); ctx.lineTo(-7, 4); ctx.lineTo(-3, 4); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#eef2ec'; ctx.beginPath(); ctx.moveTo(3, -4); ctx.lineTo(7, 4); ctx.lineTo(3, 4); ctx.closePath(); ctx.fill(); ctx.restore();
}
function ritaVarv(t) { // ett ljus löper runt hela formen och bleknar sedan
  const k = Math.min(1, Math.max(0, (t - 180) / 850)), syns = Math.min(1, (2100 - t) / 700); if (!k) return;
  const kant = p.form.reduce((n, [x, y]) => n + [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter((c) => !p.full.has(String(c))).length, 0) * g.r, q = ctx.getTransform().a;
  ctx.save(); ctx.translate(g.x, g.y); ctx.globalAlpha = syns; ctx.lineCap = 'round'; ctx.setLineDash([kant * (k * k * (3 - 2 * k)) * 1.02, kant * 2]); ctx.strokeStyle = '#fff'; ctx.lineWidth = g.r * 0.085; ctx.shadowColor = p.fest ? p.fest.ljus : '#bad65c'; ctx.shadowBlur = g.r * 0.6 * q; const v = bitKant(p.form, g.r); ctx.stroke(v); ctx.stroke(v); ctx.restore();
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
function ritaTips() { if (p.tips) { const n = p.tips.antal(); $('tipsAntal').textContent = n; $('tips').disabled = !n || !!p.slut; } }
$('tips').onclick = () => {
  if (!p?.tips || p.slut || p.titta || !p.tips.antal()) return;
  tryck = dra = vrid = los = null;
  const ratt = (l) => String(tackta(p.bitar[l.bit]).map(String).sort()) === String(l.celler.map(String).sort()), kvar = p.losning.filter((q) => !p.bitar[q.bit].fast), l = kvar.find((q) => !ratt(q)) || kvar[0];
  if (!l) return;
  const dit = new Set(l.celler.map(String)); p.bitar.forEach((b) => { if (!b.fast && tackta(b).some((q) => dit.has(String(q)))) b.pos = null; });
  satt(l); p.tips.dra(); vald = -1; klang([587, 880]); efter(); ritaTips();
  if (fylld()) klart(tid());
};

const ritaEn = (b, s, lyft, ljus = 0) => (p.motiv ? ritaMotivbit(ctx, b.celler, s, p.motiv, b.ur, lyft) : ritaBit(ctx, b.celler, s, b.farg, { lage: lyft ? 'lyft' : 'lagd', ljus })); // pusselbilder har motiv i stället för glas

function snurra(i, satt) {
  if (p.motiv) return; // bilden visar redan vad som är upp
  const b = p.bitar[i]; b.celler = satt(b.celler); if (dra?.i !== i) b.pos = null;
  if (satt === vand) b.speg = -1; else b.vink = -Math.PI / 2;
  if (dra?.i === i) dra.plats = narmaste(i);
  vald = i; klang([520], 0.025); efter();
}
function efter() { $('vand').disabled = vald < 0 || !!p.titta; $('tom').disabled = !!p.titta || !p.bitar.some((b) => b.pos && !b.fast); lattaDimman(); spara(); rita(); }

function traff(x, y, finger) {
  for (let i = 0; i < p.bitar.length; i++) {
    const b = p.bitar[i], m = mal(i); if (b.fast) continue;
    if (b.pos) { const rx = Math.floor((x - g.x) / g.r) - b.pos[0], ry = Math.floor((y - g.y) / g.r) - b.pos[1]; if (b.celler.some(([a, d]) => a === rx && d === ry)) return i; } else if (Math.abs(x - m.x) < g.fackB / 2 && Math.abs(y - m.y) < g.fackH / 2) return i;
  }
  return -1;
}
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
  klang([520], 0.025); navigator.vibrate?.(8);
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
  if (!p || p.slut || p.titta || e.button > 0 || vrid) return; // p.titta: i Minnet är bitarna låsta medan man tittar
  const [x, y] = punkt(e), finger = e.pointerType === 'touch';
  if (tryck) { if (finger && tryck.finger) { c.setPointerCapture(e.pointerId); borjaVrid(e.pointerId, x, y); } return; }
  const i = traff(x, y); if (i < 0 && !finger) return;
  c.setPointerCapture(e.pointerId);
  if (i < 0 && !los) { los = { id: e.pointerId, x, y }; return; }
  tryck = { id: e.pointerId, i, x, y, nx: x, ny: y, finger }; if (VANDKNAPP === 'hall') hallInne(tryck);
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
    const b = p.bitar[tryck.i]; dra = { i: tryck.i, flyttat: true, fran: b.pos }; b.pos = null; vald = tryck.i; $('vand').disabled = false;
  }
  const h = matt(p.bitar[dra.i].celler)[1];
  dra.x = x; dra.y = y - (tryck.finger ? (h / 2 + 0.8) * g.r : 0); // biten hålls ovanför fingret så att den syns
  dra.plats = narmaste(dra.i); rita();
});
// Håll inne en bit i hyllan för att vända den. Börjar man dra eller vrida innan tiden har gått händer inget, och efteråt kan man dra direkt.
const HALLTID = 380;
function hallInne(t) {
  if (t.i < 0 || p.motiv || p.bitar[t.i].pos) return; const bana = p;
  setTimeout(() => { if (tryck !== t || dra || vrid || p !== bana || p.slut || p.titta) return; t.vridit = true; snurra(t.i, vand); navigator.vibrate?.(12); }, HALLTID);
}
// Ett tryck roterar direkt. Kommer ett till väldigt snabbt på samma bit ångras rotationen och biten vänds i stället.
const DUBBELT = VANDKNAPP ? 0 : minne.las('dubbeltryck') ?? 260; let forraTryck = { i: -1, tid: 0 }; // ms mellan trycken, 0 = av
function tryckPa(i, tid) {
  if (p.motiv || forraTryck.i !== i || tid - forraTryck.tid > DUBBELT) { forraTryck = { i, tid }; return snurra(i, rotera); }
  forraTryck = { i: -1, tid: 0 }; const b = p.bitar[i]; for (let n = 0; n < 3; n++) b.celler = rotera(b.celler);
  b.vink = 0; snurra(i, vand);
}
function slapp(e, avbruten) {
  if (los?.id === e.pointerId) los = null;
  if (vrid && p && !p.slut && (vrid.id === e.pointerId || tryck?.id === e.pointerId)) slutaVrida();
  if (tryck?.id !== e.pointerId) return;
  const t = tryck, d = dra; tryck = dra = null; if (!p || p.slut) return;
  if (!d) { if (!avbruten && !t.vridit) { if (p.bitar[t.i].pos) { p.bitar[t.i].pos = null; vald = t.i; efter(); } else if (VANDKNAPP && harVandknapp(t.i) && Math.hypot(t.x - vandknappen(t.i)[0], t.y - vandknappen(t.i)[1]) < 22) snurra(t.i, vand); else tryckPa(t.i, e.timeStamp); } return; }
  const b = p.bitar[d.i]; b.pos = avbruten && !t.vridit ? d.fran : d.plats;
  if (!avbruten) p.ordn = p.ordn.filter((i) => i !== d.i); // en flyttad bit räknas som den senast lagda, så att dimman lättar runt den
  if (b.pos) { klang([392 + 40 * d.i]); if (!avbruten) navigator.vibrate?.(8); }
  efter();
  if (fylld()) klart(tid());
}
c.addEventListener('pointerup', (e) => slapp(e, false)); c.addEventListener('pointercancel', (e) => slapp(e, true));
c.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { // på dator: R roterar och F vänder, även medan man drar
  if (!p || p.slut || p.titta || $('spel').hidden || !$('ark').hidden || vald < 0) return;
  if (e.key.toLowerCase() === 'r') snurra(vald, rotera); if (e.key.toLowerCase() === 'f') snurra(vald, vand);
});
$('vand').onclick = () => { if (vald >= 0) snurra(vald, vand); };
$('tom').onclick = () => { tryck = dra = vrid = los = null; vald = -1; p.bitar.forEach((b) => { if (!b.fast) b.pos = null; }); visaForst(); efter(); };

export function geUpp() { // visar en lösning
  if (!p || p.slut) return;
  tryck = dra = vrid = los = null; p.bitar.forEach((b) => { b.pos = null; });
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
    for (const b of lagda) { const [x, y] = mittAv(b); b.vag = Math.hypot(x - fran[0], y - fran[1]) * 85; } // vågen börjar i biten som lades sist
    const skala = 2 ** ((p.fest?.varld || 0) / 12); klang([523, 587, 659, 784, 880, 1047, 1175, 1319].slice(0, Math.max(4, Math.min(8, lagda.length + 1))).map((hz) => hz * skala)); // en ton per bit, och varje värld klingar lite högre
    if (p.fest) fira(p.fest.varld, p.form.map(([x, y]) => [r.left + g.x + (x + 0.5) * g.r, r.top + g.y + (y + 0.5) * g.r]), [r.left + g.x + fran[0] * g.r, r.top + g.y + fran[1] * g.r], g.r, p.fest.stor);
    if (!p.fest) p.bitar.forEach((b) => { if (b.pos) splitter(r.left + g.x + (b.pos[0] + 1) * g.r, r.top + g.y + (b.pos[1] + 1) * g.r, b.farg, 9); });
  }
  const { text, knappar } = p.klar(ms);
  $('klarText').textContent = text; $('klarKnappar').replaceChildren(...knappar.map(([t, f], i) => knapp(t, 'knapp' + (i ? '' : ' ljus'), f)));
  $('verktyg').hidden = $('hoppa').hidden = true; $('klar').hidden = false; $('klar').classList.toggle('fest', !!p.fest); mata();
}
// Bara för testerna: var bitarna och formen ligger på skärmen.
export const testlage = () => ({ g, titta: p.titta, sedda: p.sedda ? [...p.sedda] : null, bitar: p.bitar, losning: p.losning, mal: p.bitar.map((_, i) => mal(i)), ruta: c.getBoundingClientRect().toJSON() });
