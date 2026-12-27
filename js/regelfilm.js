// Korta filmer som visar Resans specialregler, ritade med spelets egna bitar på ett litet bräde.
import { duk, ritaBit, ritaDis, ritaForm, ritaNitar, ritaSkimmer } from './glas.js';
import { matt } from './pussel.js';
import { stilla } from './effekter.js';

const LAGDA = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [2, 0], [2, 1], [1, 1]], [[3, 1], [3, 2], [2, 2]]], FORM = LAGDA.flat(), R = 36, S = 17; // R och S = rutans storlek på brädet och i hyllan
const OVER = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [1, 1]]];
const mjuk = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, del = (t, a, b) => mjuk((t - a) / (b - a));
const noll = (c) => { const x = Math.min(...c.map((q) => q[0])), y = Math.min(...c.map((q) => q[1])); return [c.map(([a, b]) => [a - x, b - y]), x, y]; };
const LANGD = { roran: 6.4, dimma: 6.4, lim: 7.2, virvel: 6.6 };

export function spelaRegelfilm(c, regel) {
  const W = c.clientWidth, H = c.clientHeight, x = duk(c, W, H), t0 = performance.now(), langd = LANGD[regel];
  (function bild(nu) {
    if (!c.isConnected || document.getElementById('ark').hidden) return;
    const t = stilla ? langd * 0.6 : ((nu - t0) / 1000) % langd; x.clearRect(0, 0, W, H);
    x.save(); x.globalAlpha = Math.min(del(t, 0, 0.3), 1 - del(t, langd - 0.35, langd)) || (stilla ? 1 : 0); rita(x, W, regel, t); x.restore();
    if (!stilla) requestAnimationFrame(bild);
  })(t0);
}

function rita(x, W, regel, t) {
  const bx = W / 2 - 2 * R, by = 18, hy = 186, antal = regel === 'roran' ? 5 : 3, plats = (i) => [W / 2 + (i - (antal - 1) / 2) * (antal === 5 ? Math.min(66, W / 5.2) : 92), hy];
  const ordning = regel === 'roran' ? [1, 3, 4] : [0, 1, 2]; // vilket fack bitarna börjar i
  const drag = { roran: [[0.7, 1.4], [1.9, 2.6], [3.1, 3.8]], dimma: [[0.8, 1.6], [2.4, 3.2], [4, 4.8]], lim: [[0.7, 1.5], [9, 9], [9, 9]], virvel: [[0.7, 1.4], [2.5, 3.2], [4.3, 5]] }[regel];
  x.save(); x.translate(bx, by); ritaForm(x, FORM, R); x.restore();
  let finger = null;
  const rest = LAGDA.map((lagd, i) => {
    const [celler, a, b] = noll(lagd), [w, h] = matt(celler), [fx, fy] = plats(ordning[i]), [d0, d1] = drag[i], k = del(t, d0, d1);
    const mal = [bx + (a + w / 2) * R, by + (b + h / 2) * R]; let px = fx + (mal[0] - fx) * k, py = fy + (mal[1] - fy) * k, s = S + (R - S) * del(t, d0, d0 + 0.25), vink = 0, nit = 0;
    if (regel === 'virvel' && i) for (let j = 0; j < i; j++) vink -= (Math.PI / 2) * (1 - del(t, drag[j][1] + 0.1, drag[j][1] + 0.65)); // ett kvarts varv för varje bit som läggs före
    if (regel === 'lim' && i === 0) {
      nit = del(t, 1.6, 1.85) * (1 - del(t, 5.1, 5.3)); // sitter fast tills man börjar om
      if (t > 2.4 && t < 4) px += Math.sin(t * 34) * 2.6 * del(t, 2.5, 2.7) * (1 - del(t, 3.6, 3.9));
      const hem = del(t, 5.3, 6); px += (fx - px) * hem; py += (fy - py) * hem; s += (S - s) * hem;
    }
    if (t > d0 - 0.45 && t < d1 + 0.15) finger = [px, py + (k > 0 ? 10 : 0), t > d0 - 0.1 && t < d1, del(t, d0 - 0.45, d0 - 0.2) * (1 - del(t, d1, d1 + 0.15))];
    return { celler, w, h, px, py, s, vink, nit, i, lyft: t > d0 && t < d1 };
  });
  if (regel === 'roran') OVER.forEach((celler, j) => { const [w, h] = matt(celler), [fx, fy] = plats([0, 2][j]); rest.push({ celler, w, h, px: fx + Math.sin(t * 30) * 2 * del(t, 4, 4.15) * (1 - del(t, 4.5, 4.7)), py: fy, s: w === 4 ? S * 0.8 : S, vink: 0, nit: 0, i: 3 + j, matt: 0.62 * del(t, 4.4, 4.8) }); });
  if (regel === 'dimma') { // rutorna runt varje lagd bit blir synliga
    const dis = new Map(); for (let b = 0; b < 3; b++) for (let a = 0; a < 4; a++) { let v = a < 2 && b > 0 ? 0 : 1; LAGDA.forEach((l, i) => { if (l.some(([i2, j2]) => Math.abs(i2 - a) < 2 && Math.abs(j2 - b) < 2)) v *= 1 - del(t, drag[i][1], drag[i][1] + 0.7); }); dis.set(String([a, b]), v); }
    x.save(); x.translate(bx, by); ritaDis(x, dis, R); x.restore();
  }
  for (const q of rest.sort((a, b) => !!a.lyft - !!b.lyft)) {
    x.save(); x.translate(q.px, q.py); x.rotate(q.vink); x.translate((-q.w / 2) * q.s, (-q.h / 2) * q.s); x.globalAlpha *= 1 - (q.matt || 0);
    ritaBit(x, q.celler, q.s, [0, 1, 2, 4, 3][q.i], { lage: q.lyft ? 'lyft' : 'lagd' }); ritaNitar(x, q.celler, q.s, q.nit);
    const klar = drag[2][1] + 0.1; if (q.i < 3 && t > klar && regel !== 'lim') ritaSkimmer(x, q.celler, q.s, t - klar); x.restore();
  }
  if (regel === 'lim') { // fingret försöker dra loss biten, och trycker sedan på Börja om
    const [mx, my] = [bx + R * 0.6, by + R * 1.9], kx = W / 2; knappen(x, kx + 79, 30 + by, t > 4.85 && t < 5.1);
    if (t > 2 && t < 4) { const d = del(t, 2.5, 2.8) * (1 - del(t, 3.5, 3.8)); finger = [mx + 26 * d * Math.sin(t * 5), my + 34 * d, t > 2.4 && t < 3.8, del(t, 2, 2.3) * (1 - del(t, 3.8, 4))]; }
    if (t > 4.2 && t < 5.4) finger = [mx + (kx + 115 - mx) * del(t, 4.25, 4.75), my + (by + 44 - my) * del(t, 4.25, 4.75), t > 4.85 && t < 5.1, del(t, 4.2, 4.4) * (1 - del(t, 5.2, 5.4))];
  }
  if (finger) { const [a, b, tryck, syns] = finger; x.save(); x.globalAlpha *= syns; x.fillStyle = 'rgba(255,255,255,.6)'; x.strokeStyle = 'rgba(12,19,18,.5)'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, tryck ? 10 : 13, 0, 7); x.fill(); x.stroke(); x.restore(); }
}
function knappen(x, a, b, nere) {
  x.save(); x.fillStyle = nere ? 'rgba(186,214,92,.5)' : 'rgba(226,240,232,.12)'; x.strokeStyle = 'rgba(226,240,232,.28)'; x.beginPath(); x.roundRect(a, b, 72, 28, 9); x.fill(); x.stroke();
  x.fillStyle = '#eef2ec'; x.font = '600 12.5px system-ui, -apple-system, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Börja om', a + 36, b + 14.5); x.restore();
}
