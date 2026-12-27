// Pusselbilderna: bitarna man har vunnit i Resan, och bilderna man har lagt.
import { $, el, knapp, minne } from './bas.js';
import { bitKant, duk, ritaBit, ritaMotivbit } from './glas.js';
import { MOTIV, motiv } from './motiv.js';
import { levande } from './levande.js';
import { VARLDAR } from './resa.js';
import { DELNING, SIDA } from './bildbitar.js';
import { slump } from './pussel.js';
import { BITAR, attLagga, kanLaggas, lagda, markeraSedda, osedda, saknas, sparaLagd, vunna } from './framsteg.js';
import { scen, segerregn, splitter, stilla } from './effekter.js';
import { klang, visa } from './skal.js';

// En bilds sexton bitar i blandad ordning, så att bitarna man vinner först inte ligger bredvid varandra.
export function bitarna(bild) {
  const r = slump('album' + bild), kvar = [...'ABCDEFGHIJKLMNOP'], ut = [];
  while (kvar.length) {
    const b = kvar.splice(Math.floor(r() * kvar.length), 1)[0], rutor = [...DELNING[bild]].flatMap((v, i) => (v === b ? [[i % SIDA, Math.floor(i / SIDA)]] : [])), x = Math.min(...rutor.map((c) => c[0])), y = Math.min(...rutor.map((c) => c[1]));
    ut.push({ celler: rutor.map(([a, d]) => [a - x, d - y]), ur: [x, y] });
  }
  return ut;
}
let spela, vald = 0, nylagd = -1, bildruta = 0;
let resVidare;
export const koppla = (f, res) => { spela = f; resVidare = res; };
export const valj = (bild) => { vald = bild; };
export const pusseltext = (bild) => (minne.las('pagar-bild16-' + bild)?.lagen?.some((b) => b.pos) ? 'Fortsätt pusslet' : 'Lägg pusslet');
export function laggBild(bild) { vald = bild; lagg(); }
export function oppna() { const n = attLagga(), pa = MOTIV.findIndex((_, i) => !lagda().includes(i)); vald = n >= 0 ? n : Math.max(0, pa); visa('album'); }

export function ritaAlbum() {
  const har = vunna(vald), klar = lagda().includes(vald), nasta = saknas(vald);
  $('albumNamn').textContent = klar ? MOTIV[vald] : `Bild ${vald + 1} av ${MOTIV.length}`;
  $('albumInfo').textContent = klar ? 'Lagd och klar' : har.length === BITAR ? 'Du har alla bitar. Lägg pusslet!' : `${har.length} av ${BITAR} bitar. Nästa på nivå ${nasta}.`;
  const k = $('albumLagg'); k.hidden = !kanLaggas(vald) && !klar; k.className = 'knapp' + (klar ? '' : ' ljus'); k.textContent = klar ? 'Lägg igen' : pusseltext(vald); k.onclick = lagg;
  $('albumRad').replaceChildren(...MOTIV.map((namn, i) => {
    const b = knapp('', 'bildruta', () => { vald = i; nylagd = -1; ritaAlbum(); }), c = el('canvas'), x = duk(c, 54, 54), lagd = lagda().includes(i), n = vunna(i).length;
    b.setAttribute('aria-pressed', i === vald); b.setAttribute('aria-label', lagd ? namn : `Bild ${i + 1}, ${n} av ${BITAR} bitar`);
    if (lagd) x.drawImage(motiv(i), 0, 0, 54, 54); else { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = n === BITAR ? '#bad65c' : 'rgba(236,244,240,.6)'; x.font = '650 14px system-ui, -apple-system, sans-serif'; x.fillText(`${n}/${BITAR}`, 27, 28); }
    b.append(c); return b;
  }));
  const vald_ = $('albumRad').children[vald]; $('albumRad').scrollLeft = vald_.offsetLeft - ($('albumRad').clientWidth - vald_.clientWidth) / 2;
  ritaBild(har, klar);
}
const storlek = (b) => [Math.max(...b.celler.map((p) => p[0])) + 1, Math.max(...b.celler.map((p) => p[1])) + 1];
function tomPlats(x, q, styrka = 1) { x.save(); x.globalAlpha *= styrka; x.strokeStyle = 'rgba(236,244,240,.25)'; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.beginPath(); x.roundRect(-q * 0.36, -q * 0.36, q * 0.72, q * 0.72, q * 0.13); x.stroke(); x.fillStyle = 'rgba(236,244,240,.35)'; x.font = `600 ${q * 0.26}px system-ui, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 2); x.restore(); }
function baksida(x, celler, r) { const v = bitKant(celler, r), [b, h] = storlek({ celler }), g = x.createLinearGradient(0, 0, b * r, h * r); g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.5, '#f0b94e'); g.addColorStop(1, '#c98327'); x.fillStyle = g; x.fill(v); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = Math.max(1, r * 0.06); x.stroke(v); }
function ritaBild(har, klar) {
  cancelAnimationFrame(bildruta);
  const c = $('albumBild'), W = c.clientWidth, H = c.clientHeight, s = Math.min(W, H, 420), x0 = (W - s) / 2, y0 = (H - s) / 2, ny = nylagd === vald, t0 = performance.now(); if (!s) return;
  c.setAttribute('aria-label', klar ? `Pusselbilden ${MOTIV[vald]}` : `${har.length} av ${BITAR} pusselbitar`);
  const nya = klar || stilla ? [] : osedda(vald), landat = new Set(); if (!klar) markeraSedda(vald);
  if (ny) { nylagd = -1; klang([523, 659, 784, 1047, 1319]); segerregn([0, 1, 2, 3, 4, 5]); }
  (function ett(nu) {
    const x = duk(c, W, H), t = ny && !stilla ? Math.min(1, (nu - t0) / 1400) : 1; x.translate(x0, y0);
    if (klar) { // hela bilden med tunn ram. Fogarna mellan bitarna tonar bort när den just har lagts.
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 50; x.shadowOffsetY = 16; x.fillStyle = '#000'; x.beginPath(); x.roundRect(0, 0, s, s, 16); x.fill(); x.restore();
      x.save(); x.beginPath(); x.roundRect(0, 0, s, s, 16); x.clip(); x.drawImage(motiv(vald), 0, 0, s, s); levande(vald)(x, s, stilla ? 2 : (nu - t0) / 1000);
      if (t < 1) { x.globalAlpha = 1 - t; for (const b of bitarna(vald)) { x.save(); x.translate(b.ur[0] * s / SIDA, b.ur[1] * s / SIDA); ritaMotivbit(x, b.celler, s / SIDA, motiv(vald), b.ur); x.restore(); } x.globalAlpha = 1; const m = -0.4 + t * 1.8, g = x.createLinearGradient((m - 0.25) * s, 0, (m + 0.25) * s, s * 0.5); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
      x.restore(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(0.75, 0.75, s - 1.5, s - 1.5, 16); x.stroke();
    } else { // fyra rader med platser: vunna bitar med motiv, övriga som frågetecken
      const bitar = bitarna(vald), kol = 4, q = s / 4, ms = nu - t0, plats = (i) => { const rad = Math.floor(i / kol), iRad = Math.min(kol, BITAR - rad * kol); return [s / 2 + ((i % kol) - (iRad - 1) / 2) * q, (rad + 0.5) * q]; };
      const rita = (i, skala, vand, sida) => { const b = bitar[i], [w, h] = storlek(b), r = (q * 0.84) / Math.max(4, w, h); x.scale(skala * Math.max(0.03, Math.abs(vand)), skala); x.translate((-w * r) / 2, (-h * r) / 2); if (sida) ritaMotivbit(x, b.celler, r, motiv(vald), b.ur); else baksida(x, b.celler, r); };
      bitar.forEach((b, i) => { const n = nya.indexOf(i), framme = n < 0 || ms > 250 + n * 330 + 1150; x.save(); x.translate(...plats(i)); if (har.includes(i) && framme) { const e = n < 0 ? 1 : Math.min(1, (ms - 250 - n * 330 - 1150) / 260); rita(i, 1 + 0.13 * Math.sin(e * Math.PI), 1, true); } else tomPlats(x, q); x.restore(); });
      nya.forEach((i, n) => { // den nya biten stiger fram ur mitten som guld, vänder sig så att motivet syns och landar
        const k = (ms - 250 - n * 330) / 1150, [px, py] = plats(i); if (k <= 0) return;
        const efter = (k - 1) * 1150; if (efter > 0 && efter < 650) { const e = efter / 650, g = x.createRadialGradient(px, py, 0, px, py, q * (0.4 + 0.5 * e)); g.addColorStop(0, `rgba(255,232,160,${0.75 * (1 - e)})`); g.addColorStop(1, 'rgba(255,232,160,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2); x.restore(); }
        if (k >= 1) { if (!landat.has(i)) { landat.add(i); klang([659, 988].map((hz) => hz * (1 + n * 0.12)), 0.05); const o = c.getBoundingClientRect(); splitter(o.left + x0 + px, o.top + y0 + py, 3, 16); } return; }
        const in_ = Math.min(1, k / 0.35), ner = k < 0.55 ? 0 : ((k - 0.55) / 0.45) ** 2, sx = s / 2 + (n % 2 ? 1 : -1) * q * 0.75, sy = s * 0.5 + (n % 4 < 2 ? -0.5 : 0.5) * q, a = sx + (px - sx) * ner, d = sy + (py - sy) * ner - Math.sin(ner * Math.PI) * q * 0.25, v = Math.cos(Math.min(1, k / 0.6) * Math.PI * 3); // ett och ett halvt varv: slutar med motivet uppåt
        x.save(); x.translate(a, d); x.rotate((1 - in_) * 0.9 * (n % 2 ? 1 : -1)); const g = x.createRadialGradient(0, 0, 0, 0, 0, q * 0.95); g.addColorStop(0, `rgba(255,214,110,${0.5 * in_ * (1 - ner)})`); g.addColorStop(1, 'rgba(255,214,110,0)'); x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); rita(i, (1 - (1 - in_) ** 3) * (1.9 - 0.9 * ner), v, v < 0 || k >= 0.6); x.restore();
      });
    }
    if (nya.length && nu - t0 < 250 + nya.length * 330 + 1150 + 700) { bildruta = requestAnimationFrame(ett); return; }
    if (klar && !stilla) bildruta = requestAnimationFrame(ett); // en lagd bild lever så länge man tittar på den
  })(t0);
}
export function slutaAlbum() { cancelAnimationFrame(bildruta); }
addEventListener('resize', () => { if (!$('album').hidden) ritaAlbum(); });

function lagg() { // bitarna behöver inte vridas, bilden visar vad som är upp
  const bild = vald, bitar = bitarna(bild), form = Array.from({ length: SIDA * SIDA }, (_, i) => [i % SIDA, Math.floor(i / SIDA)]);
  spela({ pussel: { form, bitar: bitar.map((b, i) => ({ celler: b.celler, ur: b.ur, farg: i % 6 })), losning: bitar.map((b, i) => ({ bit: i, celler: b.celler.map(([a, d]) => [a + b.ur[0], d + b.ur[1]]) })) },
    motiv: motiv(bild), levande: levande(bild), fest: { varld: Math.min(9, bild + 1), stor: true, ljus: VARLDAR[Math.min(9, bild + 1)].glans }, rubrik: 'Lägg bilden', spara: 'bild16-' + bild, lugn: true,
    klar() {
      const forsta = !lagda().includes(bild), sista = bild === MOTIV.length - 1, se = ['Se bilden', () => { vald = bild; nylagd = bild; visa('album'); }]; sparaLagd(bild);
      return { text: sista ? 'Du är hemma igen. Vilken resa!' : `Så här ser ${MOTIV[bild]} ut!`, knappar: forsta ? [[sista ? 'Res vidare' : `Res till ${MOTIV[bild]}`, () => resVidare(bild + 1), 'zooma'], se] : [se] };
    } });
}

// Raderna i segerrutan: bildens sexton platser. De nya bitarna lyfter från brädet, vänder sig i luften så att motivet syns och landar bland dem man redan har.
const LYFT = (n) => 1000 + n * 260, FLYG = 1700, mjuk = (k) => k * k * (3 - 2 * k);
export function bitrad(bild, nya) {
  const c = el('canvas', 'bitrad'), bitar = bitarna(bild), har = vunna(bild), t0 = performance.now(), landat = new Set(); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${har.length} av ${BITAR} pusselbitar`);
  const matten = () => { const W = c.clientWidth, H = c.clientHeight, q = Math.min(W / 8, H / 2); return { W, H, q, x0: (W - q * 8) / 2 }; }, plats = (i, { q, x0 }) => [x0 + ((i % 8) + 0.5) * q, (Math.floor(i / 8) + 0.5) * q], sida = (b, q) => (q * 0.8) / Math.max(4, ...storlek(b));
  requestAnimationFrame(() => {
    const m = matten(), { W, H, q } = m; if (!W) return;
    (function ett(nu) {
      const x = duk(c, W, H), ms = stilla ? 1e6 : nu - t0;
      bitar.forEach((b, i) => {
        const n = nya.indexOf(i), efter = n < 0 ? 1e6 : ms - LYFT(n) - FLYG, [w, h] = storlek(b), r = sida(b, q); x.save(); x.translate(...plats(i, m));
        if (!har.includes(i) || efter < 0) { tomPlats(x, q * 1.12); if (n >= 0 && ms > LYFT(n)) { x.strokeStyle = `rgba(255,226,140,${0.5 + 0.4 * Math.sin(ms / 90)})`; x.lineWidth = 2; x.beginPath(); x.roundRect(-q * 0.42, -q * 0.42, q * 0.84, q * 0.84, q * 0.2); x.stroke(); } } // platsen lyser medan biten är på väg
        else {
          const k = Math.min(1, efter / 420), sk = 1 + 0.32 * Math.sin(k * Math.PI); x.scale(sk, sk);
          if (k < 1) { const g = x.createRadialGradient(0, 0, 0, 0, 0, q * 0.8); g.addColorStop(0, `rgba(255,226,140,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(255,226,140,0)'); x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); }
          x.translate((-w * r) / 2, (-h * r) / 2); ritaMotivbit(x, b.celler, r, motiv(bild), b.ur);
        }
        x.restore();
      });
      if (!stilla && c.isConnected && ms < LYFT(nya.length - 1) + FLYG + 600) requestAnimationFrame(ett);
    })(t0);
  });
  // fran: bitarna på brädet, [{ lage() -> { x, y, r } i skärmens mått, celler, farg, tas(tid) }]
  c.flyg = (fran) => {
    if (stilla || !fran.length) return;
    nya.forEach((i, n) => { const f = fran[n % fran.length]; f.tas(t0 + LYFT(n)); });
    scen(LYFT(nya.length - 1) + FLYG + 60, (x) => {
      const ms = performance.now() - t0; if (!c.isConnected || !c.clientWidth) return; const m = matten(), o = c.getBoundingClientRect();
      nya.forEach((i, n) => {
        const k = (ms - LYFT(n)) / FLYG; if (k <= 0) return; const b = bitar[i], kalla = fran[n % fran.length], l = kalla.lage(); if (!l) return; const f = { ...kalla, ...l }, [px, py] = plats(i, m), mx = o.left + px, my = o.top + py;
        if (k >= 1) { if (!landat.has(i)) { landat.add(i); klang([[659, 784, 988, 1175][n % 4]], 0.05); splitter(mx, my, 3, 14); } return; }
        const upp = mjuk(Math.min(1, k / 0.2)), vand = mjuk(Math.min(1, Math.max(0, (k - 0.18) / 0.32))), e = k < 0.42 ? 0 : mjuk((k - 0.42) / 0.58), bage = (f.x < innerWidth / 2 ? 1 : -1) * 46, vid = (e2) => [f.x + (mx - f.x) * e2 + Math.sin(e2 * Math.PI) * bage, f.y - 16 * upp * (1 - e2) + (my - f.y) * e2];
        const [a, d] = vid(e), v = Math.cos(vand * Math.PI), glas = v > 0, rut = glas ? f.r : f.r * 0.9, slutR = sida(b, m.q), s = rut * (1 + 0.16 * upp) * (1 - e) + slutR * e, form = glas ? f.celler : b.celler, [w, h] = storlek({ celler: form });
        if (e) for (let j = 1; j < 9; j++) { const [sx, sy] = vid(Math.max(0, e - j * 0.03)); x.fillStyle = `rgba(255,226,140,${0.45 * (1 - j / 9)})`; x.beginPath(); x.arc(sx + Math.sin(j * 5 + n) * 7, sy + Math.cos(j * 4) * 7, 4.2 * (1 - j / 10), 0, 7); x.fill(); } // en svans av guld
        const R = 20 + s * 2.4, g = x.createRadialGradient(a, d, 0, a, d, R); g.addColorStop(0, `rgba(255,220,120,${0.65 * upp})`); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(a - R, d - R, R * 2, R * 2);
        x.save(); x.translate(a, d); x.scale(Math.max(0.04, Math.abs(v)), 1); x.translate((-w * s) / 2, (-h * s) / 2); if (glas) ritaBit(x, form, s, f.farg, { lage: 'lyft', ljus: 0.35 * upp }); else ritaMotivbit(x, form, s, motiv(bild), b.ur, true); x.restore();
      });
    });
  };
  c.onclick = () => { vald = bild; visa('album'); }; return c;
}
