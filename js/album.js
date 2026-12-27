// Pusselbilderna: bitarna man har vunnit i Resan, och bilderna man har lagt.
import { $, el, knapp } from './bas.js';
import { duk, ritaMotivbit } from './glas.js';
import { MOTIV, motiv } from './motiv.js';
import { DELNING } from './bildbitar.js';
import { slump } from './pussel.js';
import { arKlar, attLagga, kanLaggas, lagda, nivaerFor, sparaLagd, vunna } from './framsteg.js';
import { segerregn, stilla } from './effekter.js';
import { klang, visa } from './skal.js';

// En bilds åtta bitar i blandad ordning, så att bitarna man vinner först inte ligger bredvid varandra.
export function bitarna(bild) {
  const r = slump('album' + bild), kvar = [...'ABCDEFGH'], ut = [];
  while (kvar.length) {
    const b = kvar.splice(Math.floor(r() * kvar.length), 1)[0], rutor = [...DELNING[bild]].flatMap((v, i) => (v === b ? [[i % 6, Math.floor(i / 6)]] : [])), x = Math.min(...rutor.map((c) => c[0])), y = Math.min(...rutor.map((c) => c[1]));
    ut.push({ celler: rutor.map(([a, d]) => [a - x, d - y]), ur: [x, y] });
  }
  return ut;
}
let spela, vald = 0, nylagd = -1, bildruta = 0;
export const koppla = (f) => { spela = f; };
export const valj = (bild) => { vald = bild; };
export function oppna() { const n = attLagga(), pa = MOTIV.findIndex((_, i) => !lagda().includes(i)); vald = n >= 0 ? n : Math.max(0, pa); visa('album'); }

export function ritaAlbum() {
  const har = vunna(vald), klar = lagda().includes(vald), nasta = nivaerFor(vald).find((n) => !arKlar(n));
  $('albumNamn').textContent = klar ? MOTIV[vald] : `Bild ${vald + 1} av ${MOTIV.length}`;
  $('albumInfo').textContent = klar ? 'Lagd och klar' : har.length === 8 ? 'Du har alla bitar. Lägg pusslet!' : `${har.length} av 8 bitar. Två till på nivå ${nasta}.`;
  const k = $('albumLagg'); k.hidden = !kanLaggas(vald) && !klar; k.className = 'knapp' + (klar ? '' : ' ljus'); k.textContent = klar ? 'Lägg igen' : 'Lägg pusslet'; k.onclick = lagg;
  $('albumRad').replaceChildren(...MOTIV.map((namn, i) => {
    const b = knapp('', 'bildruta', () => { vald = i; nylagd = -1; ritaAlbum(); }), c = el('canvas'), x = duk(c, 54, 54), lagd = lagda().includes(i), n = vunna(i).length;
    b.setAttribute('aria-pressed', i === vald); b.setAttribute('aria-label', lagd ? namn : `Bild ${i + 1}, ${n} av 8 bitar`);
    if (lagd) x.drawImage(motiv(i), 0, 0, 54, 54); else { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = n === 8 ? '#bad65c' : 'rgba(236,244,240,.6)'; x.font = '650 15px system-ui, -apple-system, sans-serif'; x.fillText(`${n}/8`, 27, 28); }
    b.append(c); return b;
  }));
  ritaBild(har, klar);
}
function ritaBild(har, klar) {
  cancelAnimationFrame(bildruta);
  const c = $('albumBild'), W = c.clientWidth, H = c.clientHeight, s = Math.min(W, H, 420), x0 = (W - s) / 2, y0 = (H - s) / 2, ny = nylagd === vald, t0 = performance.now(); if (!s) return;
  c.setAttribute('aria-label', klar ? `Pusselbilden ${MOTIV[vald]}` : `${har.length} av 8 pusselbitar`);
  if (ny) { nylagd = -1; klang([523, 659, 784, 1047, 1319]); segerregn([0, 1, 2, 3, 4, 5]); }
  (function ett(nu) {
    const x = duk(c, W, H), t = ny && !stilla ? Math.min(1, (nu - t0) / 1400) : 1; x.translate(x0, y0);
    if (klar) { // hela bilden med tunn ram. Fogarna mellan bitarna tonar bort när den just har lagts.
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 50; x.shadowOffsetY = 16; x.fillStyle = '#000'; x.beginPath(); x.roundRect(0, 0, s, s, 16); x.fill(); x.restore();
      x.save(); x.beginPath(); x.roundRect(0, 0, s, s, 16); x.clip(); x.drawImage(motiv(vald), 0, 0, s, s);
      if (t < 1) { x.globalAlpha = 1 - t; for (const b of bitarna(vald)) { x.save(); x.translate(b.ur[0] * s / 6, b.ur[1] * s / 6); ritaMotivbit(x, b.celler, s / 6, motiv(vald), b.ur); x.restore(); } x.globalAlpha = 1; const m = -0.4 + t * 1.8, g = x.createLinearGradient((m - 0.25) * s, 0, (m + 0.25) * s, s * 0.5); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
      x.restore(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(0.75, 0.75, s - 1.5, s - 1.5, 16); x.stroke();
    } else { // tre rader med platser: vunna bitar med motiv, övriga som frågetecken
      const bitar = bitarna(vald), kol = 3, q = s / 3;
      bitar.forEach((b, i) => {
        const rad = Math.floor(i / kol), iRad = Math.min(kol, 8 - rad * kol), mx = s / 2 + ((i % kol) - (iRad - 1) / 2) * q, my = (rad + 0.5) * q, w = Math.max(...b.celler.map((p) => p[0])) + 1, h = Math.max(...b.celler.map((p) => p[1])) + 1, r = (q * 0.84) / Math.max(4, w, h);
        x.save(); x.translate(mx, my);
        if (har.includes(i)) { x.translate((-w * r) / 2, (-h * r) / 2); ritaMotivbit(x, b.celler, r, motiv(vald), b.ur); } else { x.strokeStyle = 'rgba(236,244,240,.25)'; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.beginPath(); x.roundRect(-q * 0.36, -q * 0.36, q * 0.72, q * 0.72, 14); x.stroke(); x.fillStyle = 'rgba(236,244,240,.35)'; x.font = `600 ${q * 0.26}px system-ui, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 2); }
        x.restore();
      });
    }
    if (t < 1) bildruta = requestAnimationFrame(ett);
  })(t0);
}
export function slutaAlbum() { cancelAnimationFrame(bildruta); }
addEventListener('resize', () => { if (!$('album').hidden) ritaAlbum(); });

function lagg() { // bitarna behöver inte vridas, bilden visar vad som är upp
  const bild = vald, bitar = bitarna(bild), form = Array.from({ length: 36 }, (_, i) => [i % 6, Math.floor(i / 6)]);
  spela({ pussel: { form, bitar: bitar.map((b, i) => ({ celler: b.celler, ur: b.ur, farg: i % 6 })), losning: bitar.map((b, i) => ({ bit: i, celler: b.celler.map(([a, d]) => [a + b.ur[0], d + b.ur[1]]) })) },
    motiv: motiv(bild), rubrik: 'Lägg bilden', spara: 'bild-' + bild, lugn: true,
    klar() { sparaLagd(bild); return { text: `${MOTIV[bild]} är klar!`, knappar: [['Se bilden', () => { vald = bild; nylagd = bild; visa('album'); }]] }; } });
}
