// Pausen i dagens bana och i matcherna. Bitarna bryts isär i sina rutor, som virvlar in och blir ett halsband runt en urtavla där tiden står still. Ritas på pusslets egen duk.
import { laggBit, prick } from './glas.js';
import { inom, mellan, mjuk } from './minuten.js';
const TAU = Math.PI * 2, RUTA = [[0, 0]], VARV = 30000; // ms för ett varv runt urtavlan
export const IN = 1050, UT = 680; // ms: så lång tid tar det att pausa och att fortsätta
const vinkel = (x, y, m) => Math.atan2(y - m.b, x - m.a), runt = (v) => ((v % TAU) + TAU) % TAU, kortast = (v) => runt(v + Math.PI) - Math.PI;
const matten = (W, H) => ({ a: W / 2, b: H / 2, R: Math.min(W * 0.42, H * 0.36, W > 500 ? 260 : 175) });

// Varje ruta får en plats i ringen. Bitarna tas i den ordning de ligger runt mitten, så att alla virvlar åt samma håll. forst: bitens första plats, antal: rutor i hela ringen.
export function platser(bitar, W, H) {
  const m = matten(W, H), antal = bitar.reduce((n, b) => n + b.celler.length, 0), ut = []; let forst = 0;
  bitar.map((b, i) => [runt(vinkel(b.x, b.y, m) + Math.PI / 2), i]).sort((x, y) => x[0] - y[0]).forEach(([, i]) => { const n = bitar[i].celler.length; ut[i] = { forst, antal, mal: ((forst + (n - 1) / 2) / antal) * TAU - Math.PI / 2, varv: 0 }; forst += n; }); return ut;
}
const resa = (q, b, m, tid) => runt(q.mal - vinkel(b.x, b.y, m) - 0.9) + 0.9 + (tid / VARV) * TAU - q.varv; // så långt biten virvlar
export function vandHem(ring, bitar, W, H, tid) { const m = matten(W, H); ring.forEach((q, i) => { q.varv += Math.floor(resa(q, bitar[i], m, tid) / TAU) * TAU; }); } // stod pausen länge har ringen gått många varv: ta bara det sista på vägen hem

// k: 0 = brädet syns, 1 = pausat. tid: ms sedan pausen började. sek: klockans sekunder. rita(b, s) ritar en bit med hörnet i origo.
// ned: nedräkningen i takter, 0 = trean börjar och 3 = nollan. nu: för andningen, som inte får skynda på när ringen snurrar fortare.
export function ritaPaus(x, { W, H, k, tid, nu: tag, sek, ned = null, ring, bitar, skala, rita }) {
  const m = matten(W, H), { a, b, R } = m, fore = x.globalAlpha, slag = ned === null ? 0 : ned % 1, stot = ned === null ? 0 : 0.075 * Math.exp(-slag * 6) * inom(slag * 14); // ringen slår ut i takt med siffrorna
  { const s = mjuk((k - 0.25) / 0.6) * (0.85 + 0.15 * Math.sin(tag / 1500)) * (1 + stot * 9), r = R * 1.18; x.globalAlpha = s; x.drawImage(prick('paus', [[0, 'rgba(160,215,150,.13)'], [0.5, 'rgba(140,205,160,.07)'], [1, 'rgba(120,190,160,0)']]), a - r, b - r, r * 2, r * 2); }
  x.lineCap = 'round';
  for (let i = 0; i < 60; i++) { // sextio streck tänds medsols, fram till sekunden där klockan stannade
    const q = mjuk((k - 0.3 - (0.42 * i) / 60) / 0.28); if (q <= 0) continue;
    const u = (i / 60) * TAU, s = Math.sin(u), c = -Math.cos(u), stor = i % 5 === 0, tand = i <= sek, sist = i === Math.floor(sek), r1 = R * (stor ? 0.735 : 0.765) - (sist ? R * 0.03 : 0), r2 = R * mellan(0.9, 0.82, q);
    if (ned !== null) { const kvar = ned >= 3 ? 1 - inom((ned - 3) * 4) : inom(1 - (slag - i / 60) * 9), kant = Math.max(0, 1 - Math.abs(slag - i / 60) * 22) * (ned < 3); x.globalAlpha = q * (0.17 + 0.73 * kvar); x.strokeStyle = kant > 0.4 ? '#f6ffdc' : kvar > 0.05 ? '#bad65c' : '#fff'; x.lineWidth = R * (stor ? 0.02 : 0.013) * (1 + kant); x.beginPath(); x.moveTo(a + s * r1, b + c * r1); x.lineTo(a + s * r2, b + c * r2); x.stroke(); continue; } // varje siffra tömmer varvet en gång
    x.globalAlpha = q * (tand ? (sist ? 1 : 0.45 + 0.5 * (i / Math.max(1, sek))) : 0.17); x.strokeStyle = sist ? '#f6ffdc' : tand ? '#bad65c' : '#fff'; x.lineWidth = R * (sist ? 0.026 : stor ? 0.02 : 0.013);
    x.beginPath(); x.moveTo(a + s * r1, b + c * r1); x.lineTo(a + s * r2, b + c * r2); x.stroke();
  }
  bitar.forEach((d, i) => {
    const q = ring[i], ruta = Math.min(22, (TAU * R * 0.66) / q.antal), kb = inom(k * 1.3 - (0.3 * q.forst) / q.antal), hel = 1 - mjuk((kb - 0.08) / 0.2), langt = resa(q, d, m, tid), v = vinkel(d.x, d.y, m);
    const b2 = Math.max(...d.celler.map((c) => c[0])) + 1, h2 = Math.max(...d.celler.map((c) => c[1])) + 1;
    if (hel < 1) d.celler.forEach(([cx, cy], j) => {
      const e = mjuk((kb - 0.06 - 0.03 * j) / (0.94 - 0.03 * d.celler.length)), x0 = d.x + (cx + 0.5 - b2 / 2) * d.s, y0 = d.y + (cy + 0.5 - h2 / 2) * d.s, vc = vinkel(x0, y0, m), mal = ((q.forst + j) / q.antal) * TAU - Math.PI / 2;
      const gar = langt + kortast(mal - vc - (q.mal - v)), nu = vc + gar * e, r = mellan(Math.hypot(x0 - a, y0 - b), R * (1 + stot), mjuk(e * 1.7)), g = mellan(d.s, ruta * (1 + 0.08 * Math.sin(tag / 900 - ((q.forst + j) / q.antal) * TAU * 2)), e); // en lugn våg av andetag går runt ringen
      x.save(); x.globalAlpha = Math.min(1, (1 - hel) * 1.6); const kant = g * 0.62 * e + (g / 2) * (1 - e); x.translate(Math.min(W - kant, Math.max(kant, a + Math.cos(nu) * r)), b + Math.sin(nu) * r); x.rotate((vc + Math.PI / 2 + gar) * e); x.translate(-g / 2, -g / 2); laggBit(x, RUTA, g, d.farg, { r: g > ruta * 1.3 ? Math.max(d.s, ruta) : ruta, skala }); x.restore();
    });
    if (hel > 0) { x.save(); x.globalAlpha = hel; x.translate(d.x - (b2 / 2) * d.s, d.y - (h2 / 2) * d.s); rita(d, d.s); x.restore(); }
  });
  x.globalAlpha = fore;
}

// ---------- Nedräkningen ----------
// Siffrorna är byggda av glasrutor. Rutorna i trean glider till sina platser i tvåan, och så vidare. Vid nollan sprängs de utåt och brädet kommer tillbaka.
export const TAKT = 900, NOLLA = 3.55; // ms per siffra, och takten då klockan startar
const TAL = [['111', '001', '111', '001', '111'], ['111', '001', '111', '100', '111'], ['010', '110', '010', '010', '111'], ['111', '101', '101', '101', '111']].map((t) => t.flatMap((r, y) => [...r].flatMap((q, c) => (q === '1' ? [[c - 1, y - 2]] : [])))), TALFARG = [4, 2, 5, 0];
const VAGAR = (() => { // för varje siffra: var de tolv rutorna ligger. Är siffran mindre göms de som blir över bakom en annan ruta.
  let forra = TAL[3].map(() => [0, 0]); return TAL.map((tal) => {
    const lediga = forra.map((_, i) => i), ut = [], nara = (c, i) => Math.hypot(forra[i][0] - c[0], forra[i][1] - c[1]);
    for (const c of tal) { const i = lediga.reduce((x, y) => (nara(c, y) < nara(c, x) ? y : x)); lediga.splice(lediga.indexOf(i), 1); ut[i] = [...c, 1]; }
    for (const i of lediga) ut[i] = [...tal.reduce((x, y) => (nara(y, i) < nara(x, i) ? y : x)), 0]; return (forra = ut);
  });
})();
export const snurr = (ned) => { const n = Math.min(3, Math.floor(ned)); return ((n + (ned < 3 ? mjuk((ned - n) / 0.6) : 0)) * VARV) / 9; }; // ringen tar ett kliv per siffra. Svaret är i samma ms som tid
export function ritaTal(x, { W, H, ned, bort = 0, skala }) { // bort: 0–1 när nollan sprängs
  const { a, b, R } = matten(W, H), n = Math.min(3, Math.floor(ned)), u = ned - n, r = R * 0.185, fore = x.globalAlpha, till = VAGAR[n], fran = n ? VAGAR[n - 1] : till;
  till.forEach(([tx, ty, ta], i) => {
    const e = mjuk((u - 0.012 * i) / (n === 3 ? 0.24 : 0.34)), [fx, fy, fa] = fran[i], studs = 1 + 0.16 * Math.sin(Math.PI * inom((u - 0.012 * i) / 0.4)), in_ = n ? 1 : e, ut = 1 - (1 - bort) ** 2, langt = 1 + 1.5 * ut;
    const s = r * studs * mellan(0.4, 1, in_) * (1 - 0.35 * ut), px = a + mellan(fx, tx, e) * r * langt * mellan(0.5, 1, in_), py = b + mellan(fy, ty, e) * r * langt * mellan(0.5, 1, in_), syns = mellan(n ? fa : 0, ta, e) * (1 - mjuk(bort)); if (syns <= 0) return;
    x.save(); x.translate(px, py); x.rotate((fx - tx || fy - ty ? Math.sin(Math.PI * e) * 0.5 : 0) + ut * (i % 2 ? 1 : -1) * 0.9); x.translate(-s / 2, -s / 2);
    if (n && e < 1) { x.globalAlpha = syns; laggBit(x, RUTA, s, TALFARG[n - 1], { r, skala }); }
    if (e > 0) { x.globalAlpha = syns * (n ? e : 1); laggBit(x, RUTA, s, TALFARG[n], { r, skala }); } x.restore();
  });
  x.globalAlpha = fore;
}
