// Resan mellan två världar: man flyger genom en port som har den nya världens egen form. Lång första gången, kort när man bläddrar.
import { $ } from './bas.js';
import { bitKant, duk, ritaBit } from './glas.js';
import { infoFor, varldsform } from './resa.js';
import { partikel } from './fira.js';
import { stilla } from './effekter.js';
import { klang } from './skal.js';

const TAU = Math.PI * 2, del = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const TYP = 'system-ui, -apple-system, sans-serif';
let ruta = 0, avsluta = null;
export function avbryt() { cancelAnimationFrame(ruta); $('varldsbyte').hidden = true; avsluta = null; }

// brickor: den gamla kartans klarade nivåer på skärmen, [{ x, y, r, celler, farg }]. byt() ritar om kartan bakom animationen.
export function varldsbyte(till, brickor, lang, byt) {
  if (avsluta) avsluta(); if (stilla) return byt();
  const c = $('varldsbyte'); c.hidden = false; const W = innerWidth, H = innerHeight, x = duk(c, W, H), ny = infoFor(till), P = partikel(till), ms = lang ? 3000 : 760, mx = W / 2, my = H * 0.44, t0 = performance.now(); let bytt = false;
  const f = varldsform(till), form = [...f.rutor, ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [f.jatte[0] + a, f.jatte[1] + b])], cx = f.b / 2, cy = f.h / 2;
  const mitt = form.reduce((m, q) => (Math.hypot(q[0] + 0.5 - cx, q[1] + 0.5 - cy) < Math.hypot(m[0] + 0.5 - cx, m[1] + 0.5 - cy) ? q : m)), fyllt = Math.hypot(W, H) * 1.5; // så stor blir en ruta när porten täcker hela skärmen
  const korn = Array.from({ length: lang ? 46 : 16 }, (_, i) => ({ v: Math.random() * TAU, d: Math.random(), fart: 0.6 + Math.random() * 0.8, s: 0.5 + Math.random() * 0.9, i }));
  const snurr = brickor.map(() => ({ v: (Math.random() - 0.5) * 5, d: Math.random() * 0.22 }));
  const lagg = () => { if (!bytt) { bytt = true; byt(); } }, port = (r) => { // porten växer kring rutan närmast mitten, så att den till slut fyller skärmen
    x.translate(mx - (mitt[0] + 0.5) * r, my - (mitt[1] + 0.5) * r); return bitKant(form, r);
  };
  klang(lang ? [262, 330, 392, 494, 587, 784, 988] : [392, 587], lang ? 0.05 : 0.03);
  avsluta = () => { lagg(); avbryt(); };
  function rita(t) { // t går från 0 till 1
    x.clearRect(0, 0, W, H); const ut = 1 - del(t, lang ? 0.86 : 0.62, 1); x.globalAlpha = ut;
    if (lang) { // den gamla världen mörknar och bitarna dras in mot mitten
      x.fillStyle = `rgba(4,8,10,${0.86 * del(t, 0.02, 0.2)})`; x.fillRect(0, 0, W, H);
      brickor.forEach((b, i) => { const k = del(t, 0.01 + snurr[i].d * 0.5, 0.27 + snurr[i].d * 0.5); if (k >= 1) return; const v = k * 2.4, dx = b.x - mx, dy = b.y - my, kvar = 1 - k * k; x.save(); x.globalAlpha = ut * Math.min(1, (1 - k) * 3); x.translate(mx + (dx * Math.cos(v) - dy * Math.sin(v)) * kvar, my + (dx * Math.sin(v) + dy * Math.cos(v)) * kvar - Math.sin(k * Math.PI) * 26); x.rotate(snurr[i].v * k); const s = b.r * (1 - 0.72 * k), m = b.celler.length > 1 ? 1 : 0.5; x.translate(-m * s, -m * s); ritaBit(x, b.celler, s, b.farg); x.restore(); });
    }
    const a = lang ? 0.13 : 0, b = lang ? 0.56 : 0.6, k = Math.min(1, Math.max(0, (t - a) / (b - a))), r = k > 0 ? (lang ? 9 * (fyllt / 9) ** (k * k) * Math.min(1, k * 7) : 3 * (fyllt / 3) ** (k * k * (0.55 + 0.45 * k))) : 0; // långsamt först, sedan rakt igenom
    if (r) {
      if (k < 1) for (let i = 3; i > 0; i--) { x.save(); x.globalAlpha = ut * 0.2 * (1 - k); x.strokeStyle = ny.glans; const s = r * (1 + i * 0.3); x.lineWidth = Math.min(16, s * 0.12); x.stroke(port(s)); x.restore(); }
      x.save(); const v = port(r); x.clip(v); x.setTransform(x.getTransform().a, 0, 0, x.getTransform().d, 0, 0); const g = x.createRadialGradient(mx, my, 0, mx, my, Math.max(W, H) * 0.8); g.addColorStop(0, ny.ljus); g.addColorStop(1, ny.mork); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const s = x.createRadialGradient(mx, my, 0, mx, my, 210); s.addColorStop(0, ny.glans + (lang ? 'cc' : '77')); s.addColorStop(1, ny.glans + '00'); x.fillStyle = s; x.globalAlpha = ut * (1 - del(t, 0.55, 0.85) * 0.75); x.fillRect(0, 0, W, H);
      for (const q of korn) { // världens partiklar rusar förbi
        const d = (q.d + Math.max(0, t - a) * q.fart * (lang ? 2.3 : 1.1)) % 1, dist = d * d * Math.hypot(W, H) * 0.62, st = q.s * (0.25 + d * 1.7); x.save(); x.globalAlpha = ut * Math.min(1, d * 4) * Math.min(1, (1 - d) * 4); x.translate(mx + Math.cos(q.v) * dist, my + Math.sin(q.v) * dist); x.rotate(q.v + d * 2); x.scale(st, st); P.rita(x, q.i, t * 3); x.restore();
      }
      x.restore();
      if (k < 1) { x.save(); x.strokeStyle = '#fff'; x.globalAlpha = ut * 0.9; x.lineWidth = Math.min(7, r * 0.07); if (r < W * 1.4) { x.shadowColor = ny.glans; x.shadowBlur = 40; } x.stroke(port(r)); x.restore(); }
    }
    if (lang) { // namnet
      const n = del(t, 0.44, 0.6); if (n > 0) { x.save(); x.globalAlpha = ut * n; x.translate(mx, my); const s = 0.72 + 0.28 * n + 0.05 * del(t, 0.6, 1); x.scale(s, s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `580 17px ${TYP}`; x.fillText(`Värld ${till + 1}`, 0, -36); x.fillStyle = '#fff'; let px = 58; x.font = `700 ${px}px ${TYP}`; px = Math.min(px, (px * (W - 56)) / x.measureText(ny.namn).width); x.font = `700 ${px}px ${TYP}`; x.fillText(ny.namn, 0, 8); x.restore(); }
    }
    x.globalAlpha = 1;
  }
  (function ett(nu) {
    const t = Math.min(1, Math.max(0, nu - t0) / ms); rita(t); if (t >= (lang ? 0.6 : 0.58)) lagg();
    if (t < 1) ruta = requestAnimationFrame(ett); else avbryt();
  })(t0);
}
$('varldsbyte').addEventListener('pointerdown', (e) => { e.preventDefault(); avsluta?.(); }); // ett tryck hoppar över
addEventListener('vy', () => { if (avsluta) avbryt(); });
