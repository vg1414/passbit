// Pusselbilderna: bitarna man har vunnit i Resan, och bilderna man har lagt.
import { $, el, knapp, minne } from './bas.js';
import { bitKant, duk, ritaBit, ritaMotivbit } from './glas.js';
import { MOTIV, motiv } from './motiv.js';
import { levande } from './levande.js';
import { infoFor } from './resa.js';
import { DELNING } from './bildbitar.js';
import { normera, rotera, vand } from './pussel.js';
import { antalBitar, attLagga, kanLaggas, lagda, markeraSedda, osedda, saknas, sparaLagd, vunna } from './framsteg.js';
import { scen, segerregn, splitter, stilla } from './effekter.js';
import { klang } from './ljud.js';
import { visa } from './skal.js';

// En bilds bitar i den ordning man vinner dem, och fältet i mitten som ligger från början. Varje bit har samma form som en bit i nivån där man vinner den.
const sidan = (bild) => Math.sqrt(DELNING[bild].length); // hur många rutor bilden är bred
const bitAv = (bild, tecken) => { const SIDA = sidan(bild), rutor = [...DELNING[bild]].flatMap((v, i) => (v === tecken ? [[i % SIDA, Math.floor(i / SIDA)]] : [])), x = Math.min(...rutor.map((c) => c[0])), y = Math.min(...rutor.map((c) => c[1])); return { celler: rutor.map(([a, d]) => [a - x, d - y]), ur: [x, y, SIDA] }; };
export const bitarna = (bild) => [...'ABCDEFGHIJKLMNOPQRST'].slice(0, antalBitar(bild)).map((t) => bitAv(bild, t));
// Hur många kvarts varv biten på brädet är vriden jämfört med pusselbiten, och om den är spegelvänd. null om det inte är samma form.
export function passa(glas, bit) { const mal = String(normera(glas)); for (const speg of [false, true]) { let c = speg ? vand(bit) : normera(bit); for (let k = 0; k < 4; k++) { if (String(c) === mal) return { k, speg }; c = rotera(c); } } return null; }
let spela, vald = 0, nylagd = -1, bildruta = 0, smatid = 0;
let resVidare, tjana;
export const koppla = (f, res, tj) => { spela = f; resVidare = res; tjana = tj; };
export const valj = (bild) => { vald = bild; };
export const pusseltext = (bild) => (minne.las('pagar-bild81-' + bild)?.lagen?.some((b, i) => i < antalBitar(bild) && b.pos) ? 'Fortsätt pusslet' : 'Lägg pusslet');
export function laggBild(bild) { vald = bild; lagg(); }
export function oppna() { const n = attLagga(), pa = MOTIV.findIndex((_, i) => !lagda().includes(i)); vald = n >= 0 ? n : Math.max(0, pa); visa('album'); }

export function ritaAlbum() {
  const har = vunna(vald), klar = lagda().includes(vald), nasta = saknas(vald), BITAR = antalBitar(vald);
  $('albumNamn').textContent = klar ? MOTIV[vald] : `Bild ${vald + 1} av ${MOTIV.length}`;
  $('albumInfo').textContent = klar ? 'Lagd och klar' : har.length === BITAR ? 'Du har alla bitar. Lägg pusslet!' : `${har.length} av ${BITAR} bitar. Nästa på nivå ${nasta}.`;
  const k = $('albumLagg'); k.hidden = !kanLaggas(vald) && !klar; k.className = 'knapp' + (klar ? '' : ' ljus'); k.textContent = klar ? 'Lägg igen' : pusseltext(vald); k.onclick = lagg;
  const smabilder = []; $('albumRad').replaceChildren(...MOTIV.map((namn, i) => {
    const b = knapp('', 'bildruta', () => { vald = i; nylagd = -1; ritaAlbum(); }), c = el('canvas'), x = duk(c, 54, 54), lagd = lagda().includes(i), n = vunna(i).length, alla = antalBitar(i);
    b.setAttribute('aria-pressed', i === vald); b.setAttribute('aria-label', lagd ? namn : `Bild ${i + 1}, ${n} av ${alla} bitar`);
    if (lagd) smabilder.push([Math.abs(i - vald), () => x.drawImage(motiv(i), 0, 0, 54, 54)]); else { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = n === alla ? '#bad65c' : 'rgba(236,244,240,.6)'; x.font = '650 14px system-ui, -apple-system, sans-serif'; x.fillText(`${n}/${alla}`, 27, 28); }
    b.append(c); return b;
  }));
  const vald_ = $('albumRad').children[vald]; $('albumRad').scrollLeft = vald_.offsetLeft - ($('albumRad').clientWidth - vald_.clientWidth) / 2;
  ritaBild(har, klar);
  smabilder.sort((a, b) => b[0] - a[0]); clearTimeout(smatid); (function en() { const q = smabilder.pop(); if (!q) return; q[1](); smatid = setTimeout(en, 0); })(); // en i taget, närmast den valda först, så att albumet öppnas direkt
}
const storlek = (b) => [Math.max(...b.celler.map((p) => p[0])) + 1, Math.max(...b.celler.map((p) => p[1])) + 1];
function tomPlats(x, q, styrka = 1) { x.save(); x.globalAlpha *= styrka; x.strokeStyle = 'rgba(236,244,240,.25)'; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.beginPath(); x.roundRect(-q * 0.36, -q * 0.36, q * 0.72, q * 0.72, q * 0.13); x.stroke(); x.fillStyle = 'rgba(236,244,240,.35)'; x.font = `600 ${q * 0.26}px system-ui, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 2); x.restore(); }
function baksida(x, celler, r) { const v = bitKant(celler, r), [b, h] = storlek({ celler }), g = x.createLinearGradient(0, 0, b * r, h * r); g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.5, '#f0b94e'); g.addColorStop(1, '#c98327'); x.fillStyle = g; x.fill(v); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = Math.max(1, r * 0.06); x.stroke(v); }
function ritaBild(har, klar) {
  cancelAnimationFrame(bildruta);
  const c = $('albumBild'), W = c.clientWidth, H = c.clientHeight, s = Math.min(W, H, 420), x0 = (W - s) / 2, y0 = (H - s) / 2, ny = nylagd === vald, t0 = performance.now(), BITAR = antalBitar(vald), SIDA = sidan(vald); if (!s) return;
  c.setAttribute('aria-label', klar ? `Pusselbilden ${MOTIV[vald]}` : `${har.length} av ${BITAR} pusselbitar`);
  const nya = klar || stilla ? [] : osedda(vald), landat = new Set(); if (!klar) markeraSedda(vald);
  if (ny) { nylagd = -1; klang([523, 659, 784, 1047, 1319]); segerregn([0, 1, 2, 3, 4, 5]); }
  let forra = 0; (function ett(nu) {
    if (klar && nu - t0 > 1400 && nu - forra < 30) { bildruta = requestAnimationFrame(ett); return; } forra = nu; // en färdig bild ritas 30 gånger i sekunden
    const x = duk(c, W, H), t = ny && !stilla ? Math.min(1, (nu - t0) / 1400) : 1; x.translate(x0, y0);
    if (klar) { // hela bilden med tunn ram. Fogarna mellan bitarna tonar bort när den just har lagts.
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 50; x.shadowOffsetY = 16; x.fillStyle = '#000'; x.beginPath(); x.roundRect(0, 0, s, s, 16); x.fill(); x.restore();
      x.save(); x.beginPath(); x.roundRect(0, 0, s, s, 16); x.clip(); x.drawImage(motiv(vald), 0, 0, s, s); levande(vald)(x, s, stilla ? 2 : (nu - t0) / 1000);
      if (t < 1) { x.globalAlpha = 1 - t; for (const b of bitarna(vald)) { x.save(); x.translate(b.ur[0] * s / SIDA, b.ur[1] * s / SIDA); ritaMotivbit(x, b.celler, s / SIDA, motiv(vald), b.ur); x.restore(); } x.globalAlpha = 1; const m = -0.4 + t * 1.8, g = x.createLinearGradient((m - 0.25) * s, 0, (m + 0.25) * s, s * 0.5); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
      x.restore(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(0.75, 0.75, s - 1.5, s - 1.5, 16); x.stroke();
    } else { // fyra rader med fyra eller fem platser: vunna bitar med motiv, övriga som frågetecken
      const bitar = bitarna(vald), kol = BITAR / 4, q = s / kol, ms = nu - t0, plats = (i) => [((i % kol) + 0.5) * q, s / 2 + (Math.floor(i / kol) - 1.5) * q];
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
  const bild = vald, BITAR = antalBitar(bild), SIDA = sidan(bild), bitar = [...bitarna(bild), bitAv(bild, '.')], losning = bitar.map((b, i) => ({ bit: i, celler: b.celler.map(([a, d]) => [a + b.ur[0], d + b.ur[1]]) })), form = Array.from({ length: SIDA * SIDA }, (_, i) => [i % SIDA, Math.floor(i / SIDA)]), nasta = Math.min(MOTIV.length - 1, bild + 1);
  spela({ pussel: { form, bitar: bitar.map((b, i) => ({ celler: b.celler, ur: b.ur, farg: i % 6 })), losning, last: [losning[BITAR]] }, // mitten ligger från början
    motiv: motiv(bild), levande: levande(bild), fest: { varld: nasta, stor: true, ljus: infoFor(nasta).glans }, rubrik: 'Lägg bilden', spara: 'bild81-' + bild, lugn: true,
    klar() {
      const forsta = !lagda().includes(bild), slut = { 9: 'Du är hemma igen. Vilken resa!', 29: 'Du har nått Världsträdet. Vilken resa!' }[bild], se = ['Se bilden', () => { vald = bild; nylagd = bild; visa('album'); }]; sparaLagd(bild);
      return { vinst: forsta ? tjana(2) : null, text: slut || `Så här ser ${MOTIV[bild]} ut!`, knappar: forsta ? [[slut ? 'Res vidare' : `Res till ${MOTIV[bild]}`, () => resVidare(bild + 1), 'zooma'], se] : [se] };
    } });
}

// Raderna i segerrutan: bildens platser på två rader. De nya bitarna lyfter från brädet, vänder sig i luften så att motivet syns och landar bland dem man redan har.
const LYFT = (n) => 750 + n * 420, TAND = 520, UPPE = 1000, VAND = 1850, FLYG = 2650, mjuk = (k) => k * k * (3 - 2 * k);
export function bitrad(bild, nya) {
  const c = el('canvas', 'bitrad'), bitar = bitarna(bild), har = vunna(bild), BITAR = antalBitar(bild), kol = BITAR / 2, t0 = performance.now(), landat = new Set(); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${har.length} av ${BITAR} pusselbitar`);
  const matten = () => { const W = c.clientWidth, H = c.clientHeight, q = Math.min(W / kol, H / 2); return { W, H, q, x0: (W - q * kol) / 2 }; }, plats = (i, { q, x0, H }) => [x0 + ((i % kol) + 0.5) * q, H / 2 + (Math.floor(i / kol) - 0.5) * q], sida = (b, q) => (q * 0.8) / Math.max(4, ...storlek(b));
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
  // fran: bitarna på brädet, [{ lage() -> { x, y, r } i skärmens mått, celler, farg, tas(tid) }]. Biten med samma form som pusselbiten tänds, lyfter och lämnar ett hål, vänder sig så att bilden syns och flyger till sin plats.
  c.flyg = (fran) => {
    if (stilla || !fran.length) return; const anv = new Set(), stor = nya.length > 1 ? 1.3 : 1.75;
    const par = nya.map((i, n) => { const lika = fran.filter((f) => passa(f.celler, bitar[i].celler)), f = lika.find((q) => !anv.has(q)) || lika[0] || fran[n % fran.length]; anv.add(f); f.tas(t0 + LYFT(n), TAND); return { f, b: bitar[i], pass: passa(f.celler, bitar[i].celler) || { k: 0, speg: false } }; });
    scen(LYFT(nya.length - 1) + FLYG + 60, (x) => {
      const nu = performance.now() - t0; if (!c.isConnected || !c.clientWidth) return; const m = matten(), o = c.getBoundingClientRect();
      par.forEach(({ f, b, pass }, n) => {
        const ms = nu - LYFT(n); if (ms <= 0) return; const l = f.lage(); if (!l) return; const [px, py] = plats(nya[n], m), mx = o.left + px, my = o.top + py, [w, h] = storlek({ celler: f.celler });
        if (ms >= FLYG) { if (!landat.has(nya[n])) { landat.add(nya[n]); klang([[659, 784, 988, 1175][n % 4]], 0.05); splitter(mx, my, 3, 14); } return; }
        const tand = mjuk(Math.min(1, ms / TAND)), upp = mjuk(Math.min(1, Math.max(0, (ms - TAND) / (UPPE - TAND)))), e = mjuk(Math.min(1, Math.max(0, (ms - VAND) / (FLYG - VAND)))), v = Math.min(1, Math.max(0, (ms - UPPE) / (VAND - UPPE - 90))), varv = mjuk(v) * (pass.speg ? 1 : 2), cos = Math.cos(varv * Math.PI); // ett halvt varv om biten är spegelvänd, annars ett helt
        const skala = 1 + (stor - 1) * upp, halv = (w * l.r * skala) / 2 + 8, a0 = l.x + (Math.min(innerWidth - halv, Math.max(halv, l.x)) - l.x) * upp, d0 = l.y - l.r * 0.95 * upp, bage = (l.x < innerWidth / 2 ? 1 : -1) * 40, vid = (q) => [a0 + (mx - a0) * q + Math.sin(q * Math.PI) * bage, d0 + (my - d0) * q], [a, d] = vid(e), s = l.r * skala * (1 - e) + sida(b, m.q) * e;
        if (e) for (let j = 1; j < 9; j++) { const [sx, sy] = vid(Math.max(0, e - j * 0.03)); x.fillStyle = `rgba(255,226,140,${0.45 * (1 - j / 9)})`; x.beginPath(); x.arc(sx + Math.sin(j * 5 + n) * 7, sy + Math.cos(j * 4) * 7, 4.2 * (1 - j / 10), 0, 7); x.fill(); } // en svans av guld
        const R = Math.max(w, h) * s * 0.95, g = x.createRadialGradient(a, d, 0, a, d, R); g.addColorStop(0, `rgba(255,220,120,${0.55 * tand})`); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(a - R, d - R, R * 2, R * 2);
        x.save(); x.translate(a, d); x.scale(Math.max(0.04, Math.abs(cos)), 1);
        const motivet = varv > (pass.speg ? 0.5 : 1.5), baksidan = !motivet && varv > 0.5;
        if (motivet) { const k = pass.speg ? -pass.k : pass.k; x.rotate((((((k + 1) % 4) + 4) % 4) - 1) * (Math.PI / 2) * (1 - e)); const [bw, bh] = storlek(b); x.translate((-bw * s) / 2, (-bh * s) / 2); ritaMotivbit(x, b.celler, s, motiv(bild), b.ur, true); } // samma kontur, nu med bilden på. Den vrids rätt på vägen
        else { if (baksidan) x.scale(-1, 1); x.translate((-w * s) / 2, (-h * s) / 2); if (baksidan) baksida(x, f.celler, s); else ritaBit(x, f.celler, s, f.farg, { lage: 'lyft', ljus: 0.45 * Math.sin(Math.min(1, ms / UPPE) * Math.PI) }); const k = bitKant(f.celler, s), puls = tand * (0.75 + 0.25 * Math.sin(ms / 70)); x.strokeStyle = '#ffe9a8'; for (const [q, i2] of [[0.34, 0.16], [0.18, 0.3], [0.07, 1]]) { x.globalAlpha = puls * i2; x.lineWidth = s * q; x.stroke(k); } x.globalAlpha = 1; }
        x.restore();
      });
    });
  };
  c.framme = LYFT(nya.length - 1) + FLYG; c.onclick = () => { vald = bild; visa('album'); }; return c;
}
