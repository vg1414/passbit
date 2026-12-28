// Resan mellan två världar: man flyger genom en port som har den nya världens egen form. Lång första gången, kort när man bläddrar.
import { $ } from './bas.js';
import { bitKant, duk, laggBit } from './glas.js';
import { infoFor, varldsform } from './resa.js';
import { partikel } from './fira.js';
import { stilla } from './effekter.js';
import { klang } from './ljud.js';

const TAU = Math.PI * 2, del = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const TYP = 'system-ui, -apple-system, sans-serif';
let ruta = 0, avsluta = null;
// Allt som är dyrt (skuggor, toningar, text) ritas en gång på egna dukar. I varje bildruta läggs bara de färdiga bilderna ut.
function bild(b, h, skala, rita) { const c = document.createElement('canvas'); c.width = Math.ceil(b * skala); c.height = Math.ceil(h * skala); const x = c.getContext('2d'); x.scale(skala, skala); rita(x); return c; }
export function avbryt() { cancelAnimationFrame(ruta); $('varldsbyte').hidden = true; avsluta = null; }

// brickor: den gamla kartans klarade nivåer på skärmen, [{ x, y, r, celler, farg }]. steg: det som ska göras bakom animationen, ett steg per bildruta så att inget blir en lång paus. Det sista sätter igång den nya kartan när den börjar synas.
export function varldsbyte(till, brickor, lang, steg) {
  if (avsluta) avsluta(); steg = [...steg]; if (stilla) return steg.forEach((f) => f());
  const c = $('varldsbyte'); c.hidden = false; const W = innerWidth, H = innerHeight, x = duk(c, W, H, 2), ny = infoFor(till), P = partikel(till), ms = lang ? 3000 : 760, mx = W / 2, my = H * 0.44, t0 = performance.now();
  const f = varldsform(till), { form } = f, cx = f.b / 2, cy = f.h / 2;
  const mitt = form.reduce((m, q) => (Math.hypot(q[0] + 0.5 - cx, q[1] + 0.5 - cy) < Math.hypot(m[0] + 0.5 - cx, m[1] + 0.5 - cy) ? q : m)), fyllt = Math.hypot(W, H) * 1.5; // så stor blir en ruta när porten täcker hela skärmen
  const korn = Array.from({ length: lang ? 46 : 16 }, (_, i) => ({ v: Math.random() * TAU, d: Math.random(), fart: 0.6 + Math.random() * 0.8, s: 0.5 + Math.random() * 0.9, i }));
  const snurr = brickor.map(() => ({ v: (Math.random() - 0.5) * 5, d: Math.random() * 0.22 }));
  const lagg = () => { while (steg.length) steg.shift()(); }, port = (r) => { // porten växer kring rutan närmast mitten, så att den till slut fyller skärmen
    x.translate(mx - (mitt[0] + 0.5) * r, my - (mitt[1] + 0.5) * r); return bitKant(form, r);
  };
  const DPR = Math.min(2, window.devicePixelRatio || 1), nyvarld = bild(W, H, 0.5, (q) => { const g = q.createRadialGradient(mx, my, 0, mx, my, Math.max(W, H) * 0.8); g.addColorStop(0, ny.ljus); g.addColorStop(1, ny.mork); q.fillStyle = g; q.fillRect(0, 0, W, H); });
  const mittljus = bild(420, 420, 0.5, (q) => { const s = q.createRadialGradient(210, 210, 0, 210, 210, 210); s.addColorStop(0, ny.glans + (lang ? 'cc' : '77')); s.addColorStop(1, ny.glans + '00'); q.fillStyle = s; q.fillRect(0, 0, 420, 420); });
  const NH = 130, namn = lang && bild(W, NH, DPR, (q) => { q.translate(mx, NH / 2); q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = 'rgba(0,0,0,.45)'; q.shadowBlur = 10 * DPR; q.fillStyle = 'rgba(255,255,255,.85)'; q.font = `580 17px ${TYP}`; q.fillText(`Värld ${till + 1}`, 0, -36); q.fillStyle = '#fff'; let px = 58; q.font = `700 ${px}px ${TYP}`; px = Math.min(px, (px * (W - 56)) / q.measureText(ny.namn).width); q.font = `700 ${px}px ${TYP}`; q.fillText(ny.namn, 0, 8); });
  klang(lang ? [262, 330, 392, 494, 587, 784, 988] : [392, 587], lang ? 0.05 : 0.03);
  avsluta = () => { lagg(); avbryt(); };
  function rita(t) { // t går från 0 till 1
    x.clearRect(0, 0, W, H); const ut = 1 - del(t, lang ? 0.86 : 0.62, 1); x.globalAlpha = ut;
    if (lang) { // den gamla världen mörknar och bitarna dras in mot mitten
      x.fillStyle = `rgba(4,8,10,${0.86 * del(t, 0.02, 0.2)})`; x.fillRect(0, 0, W, H);
      brickor.forEach((b, i) => { const k = del(t, 0.01 + snurr[i].d * 0.5, 0.27 + snurr[i].d * 0.5); if (k >= 1) return; const v = k * 2.4, dx = b.x - mx, dy = b.y - my, kvar = 1 - k * k; x.save(); x.globalAlpha = ut * Math.min(1, (1 - k) * 3); x.translate(mx + (dx * Math.cos(v) - dy * Math.sin(v)) * kvar, my + (dx * Math.sin(v) + dy * Math.cos(v)) * kvar - Math.sin(k * Math.PI) * 26); x.rotate(snurr[i].v * k); const s = b.r * (1 - 0.72 * k), m = b.celler.length > 1 ? 1 : 0.5; x.translate(-m * s, -m * s); laggBit(x, b.celler, s, b.farg, { r: b.r, skala: DPR }); x.restore(); });
    }
    const a = lang ? 0.13 : 0, b = lang ? 0.56 : 0.6, k = Math.min(1, Math.max(0, (t - a) / (b - a))), r = k > 0 ? (lang ? 9 * (fyllt / 9) ** (k * k) * Math.min(1, k * 7) : 3 * (fyllt / 3) ** (k * k * (0.55 + 0.45 * k))) : 0; // långsamt först, sedan rakt igenom
    if (r) {
      if (k < 1) for (let i = 3; i > 0; i--) { x.save(); x.globalAlpha = ut * 0.2 * (1 - k); x.strokeStyle = ny.glans; const s = r * (1 + i * 0.3); x.lineWidth = Math.min(16, s * 0.12); x.stroke(port(s)); x.restore(); }
      x.save(); if (k < 1) { const m = x.getTransform(); x.clip(port(r)); x.setTransform(m); } x.drawImage(nyvarld, 0, 0, W, H); // när porten täcker hela skärmen behövs ingen mask
      x.globalAlpha = ut * (1 - del(t, 0.55, 0.85) * 0.75); x.drawImage(mittljus, mx - 210, my - 210, 420, 420);
      for (const q of korn) { // världens partiklar rusar förbi
        const d = (q.d + Math.max(0, t - a) * q.fart * (lang ? 2.3 : 1.1)) % 1, dist = d * d * Math.hypot(W, H) * 0.62, st = q.s * (0.25 + d * 1.7); x.save(); x.globalAlpha = ut * Math.min(1, d * 4) * Math.min(1, (1 - d) * 4); x.translate(mx + Math.cos(q.v) * dist, my + Math.sin(q.v) * dist); x.rotate(q.v + d * 2); x.scale(st, st); P.rita(x, q.i, t * 3); x.restore();
      }
      x.restore();
      if (k < 1) { x.save(); x.strokeStyle = '#fff'; x.globalAlpha = ut * 0.9; x.lineWidth = Math.min(7, r * 0.07); const v = port(r), l = x.lineWidth; if (r < W * 1.4) { x.save(); x.strokeStyle = ny.glans; for (const [m, a] of [[22, 0.07], [15, 0.1], [9, 0.16], [4, 0.3]]) { /* skenet: fyra breda, svaga linjer i stället för en skugga */ x.globalAlpha = ut * a; x.lineWidth = l + m; x.stroke(v); } x.restore(); } x.stroke(v); x.restore(); }
    }
    if (lang) { // namnet
      const n = del(t, 0.44, 0.6); if (n > 0) { x.save(); x.globalAlpha = ut * n; x.translate(mx, my); const s = 0.72 + 0.28 * n + 0.05 * del(t, 0.6, 1); x.scale(s, s); x.drawImage(namn, -mx, -NH / 2, W, NH); x.restore(); }
    }
    x.globalAlpha = 1;
  }
  (function ett(nu) {
    const t = Math.min(1, Math.max(0, nu - t0) / ms); rita(t); if (t >= (lang ? 0.84 : 0.61)) lagg(); else if (steg.length > 1 && t >= (lang ? 0.58 : 0.56)) steg.shift()(); // allt är klart innan den nya kartan börjar synas
    if (t < 1) ruta = requestAnimationFrame(ett); else { lagg(); avbryt(); }
  })(t0);
}
$('varldsbyte').addEventListener('pointerdown', (e) => { e.preventDefault(); avsluta?.(); }); // ett tryck hoppar över
addEventListener('vy', () => { if (avsluta) avbryt(); });
