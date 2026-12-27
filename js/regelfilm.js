// Korta filmer som visar Resans specialregler, ritade med spelets egna bitar på ett litet bräde.
import { duk, ritaBit, ritaDis, ritaForm, ritaLucka, ritaSkimmer } from './glas.js';
import { matt } from './pussel.js';
import { stilla } from './effekter.js';

const LILLA = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [2, 0], [2, 1], [1, 1]], [[3, 1], [3, 2], [2, 2]]], S = 17; // S = rutans storlek i hyllan
// bitar: var de hamnar, i den ordning de läggs. fack: deras platser i hyllan. tider: när varje bit dras.
const SCEN = {
  roran: { bitar: LILLA, fack: [1, 3, 4], antal: 5, r: 36, tider: [[0.7, 1.4], [1.9, 2.6], [3.1, 3.8]], langd: 6.4, over: [[[[0, 0], [1, 0], [2, 0], [3, 0]], 0], [[[0, 0], [1, 0], [2, 0], [1, 1]], 2]] },
  dimma: { bitar: [[[2, 0], [3, 0], [4, 0], [2, 1], [3, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[5, 0], [6, 0], [4, 1], [5, 1], [6, 1]]], fack: [1, 0, 2], antal: 3, r: 34, tider: [[1, 1.8], [3, 3.8], [5.4, 6.2]], langd: 8, start: [3, 0] },
  dubbel: { bitar: [[[0, 0], [0, 1], [0, 2], [1, 2]], [[4, 0], [5, 0], [4, 1], [5, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]], [[6, 1], [6, 2], [5, 2]]], fack: [2, 0, 3, 1], antal: 4, r: 34, tider: [[0.7, 1.4], [1.9, 2.6], [3.1, 3.8], [4.3, 5]], langd: 7 },
  sten: { bitar: [...LILLA, [[3, 0]]], fack: [1, 0, 2, 3], antal: 4, r: 36, tider: [[0.7, 1.4], [1.8, 2.5], [2.9, 3.6], [4.2, 4.9]], langd: 7, farger: [0, 1, 2, 7] },
  minne: { bitar: LILLA, fack: [0, 1, 2], antal: 3, r: 36, tider: [[2.7, 3.4], [3.8, 4.5], [4.9, 5.6]], langd: 8, minne: true },
  lucka: { bitar: LILLA, fack: [1, 0, 2], antal: 3, r: 36, tider: [[0.7, 1.4], [1.9, 2.6], [3.1, 3.8]], langd: 6.4, lucka: [3, 0] },
};
const mjuk = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, del = (t, a, b) => mjuk((t - a) / (b - a));

export function spelaRegelfilm(c, regel) {
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), t0 = performance.now(), { langd } = SCEN[regel];
  (function bild(nu) {
    if (!c.isConnected || document.getElementById('ark').hidden) return;
    const t = stilla ? langd * 0.6 : ((nu - t0) / 1000) % langd; x.clearRect(0, 0, W, H);
    x.save(); x.globalAlpha = stilla ? 1 : Math.min(del(t, 0, 0.3), 1 - del(t, langd - 0.35, langd)); rita(x, W, SCEN[regel], t); x.restore();
    if (!stilla) requestAnimationFrame(bild);
  })(t0);
}

function rita(x, W, { bitar, fack, antal, r, tider, over = [], start, lucka, farger = [0, 1, 2, 4, 3], minne }, t) {
  const form = [...bitar.flat(), ...(lucka ? [lucka] : [])], [bredd, hojd] = matt(form), bx = W / 2 - (bredd / 2) * r, by = 74 - (hojd / 2) * r, steg = antal === 5 ? Math.min(66, W / 5.2) : antal === 4 ? 78 : 92, plats = (i) => [W / 2 + (i - (antal - 1) / 2) * steg, 186], klar = tider.at(-1)[1] + 0.1;
  x.save(); x.translate(bx, by); ritaForm(x, form, r); if (lucka) ritaLucka(x, lucka, r, del(t, klar, klar + 0.4) * (0.75 + 0.25 * Math.sin(t * 5)));
  if (start) { // dimman: bara rutorna runt den senast lagda biten syns
    const lagen = [[start], ...bitar], dis = new Map();
    for (let b = 0; b < hojd; b++) for (let a = 0; a < bredd; a++) {
      const syns = lagen.map((l) => (l.some(([i, j]) => Math.abs(i - a) < 2 && Math.abs(j - b) < 2) ? 0 : 1)); let v = syns[0];
      tider.forEach(([, slut], i) => { v += (syns[i + 1] - v) * del(t, slut, slut + 0.7); }); dis.set(String([a, b]), v * (1 - del(t, klar, klar + 0.5)));
    }
    ritaDis(x, dis, r);
  }
  if (minne) { // formen döljs, men syns igen runt varje bit som läggs
    const dis = new Map(); for (let b = 0; b < hojd; b++) for (let a = 0; a < bredd; a++) { let v = del(t, 1.6, 2.3); bitar.forEach((l, i) => { if (l.some(([p, q]) => Math.abs(p - a) < 2 && Math.abs(q - b) < 2)) v *= 1 - del(t, tider[i][1], tider[i][1] + 0.5); }); dis.set(String([a, b]), v); }
    ritaDis(x, dis, r);
  }
  x.restore();
  let finger = null; const rita_ = [];
  bitar.forEach((lagd, i) => {
    const a = Math.min(...lagd.map((q) => q[0])), b = Math.min(...lagd.map((q) => q[1])), celler = lagd.map(([p, q]) => [p - a, q - b]), [w, h] = matt(celler), [fx, fy] = plats(fack[i]), [d0, d1] = tider[i], k = del(t, d0, d1);
    const px = fx + (bx + (a + w / 2) * r - fx) * k, py = fy + (by + (b + h / 2) * r - fy) * k;
    if (t > d0 - 0.45 && t < d1 + 0.15) finger = [px, py + (k > 0 ? 10 : 0), t > d0 - 0.1 && t < d1, del(t, d0 - 0.45, d0 - 0.2) * (1 - del(t, d1, d1 + 0.15))];
    rita_.push({ celler, w, h, px, py, s: S + (r - S) * del(t, d0, d0 + 0.25), i, lyft: t > d0 && t < d1 });
  });
  over.forEach(([celler, f], j) => { const [w, h] = matt(celler), [fx, fy] = plats(f); rita_.push({ celler, w, h, px: fx + Math.sin(t * 30) * 2 * del(t, 4, 4.15) * (1 - del(t, 4.5, 4.7)), py: fy, s: w === 4 ? S * 0.8 : S, i: 3 + j, over: true, matt: 0.62 * del(t, 4.4, 4.8) }); });
  for (const q of rita_.sort((a, b) => !!a.lyft - !!b.lyft)) {
    x.save(); x.translate(q.px, q.py);
    x.translate((-q.w / 2) * q.s, (-q.h / 2) * q.s); x.globalAlpha *= 1 - (q.matt || 0); ritaBit(x, q.celler, q.s, farger[q.i], { lage: q.lyft ? 'lyft' : 'lagd' });
    if (!q.over && t > klar) ritaSkimmer(x, q.celler, q.s, t - klar); x.restore();
  }
  if (finger) { const [a, b, tryck, syns] = finger; x.save(); x.globalAlpha *= syns; x.fillStyle = 'rgba(255,255,255,.6)'; x.strokeStyle = 'rgba(12,19,18,.5)'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, tryck ? 10 : 13, 0, 7); x.fill(); x.stroke(); x.restore(); }
}
