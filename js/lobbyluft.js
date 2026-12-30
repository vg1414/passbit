// Glasbitarna som svävar långsamt bakom startsidan. Små och svaga långt bort, stora och tydligare nära.
import { $ } from './bas.js';
import { duk, laggBit } from './glas.js';
import { stilla } from './effekter.js';

const FORMER = [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [1, 1], [0, 1], [0, 2]]], FARGER = [0, 1, 2, 3, 4];
const slump = (a, b) => a + Math.random() * (b - a), c = $('startLuft');
let bitar = [], x, W, H, skala, ruta = 0, forra = 0;

function ny(i, antal) { // x och y är andelar av skärmen, farten är andelar per sekund
  const djup = (i + 0.5) / antal, form = FORMER[i % FORMER.length];
  return { form, farg: FARGER[i % FARGER.length], djup, r: Math.round(15 + djup * 40), b: Math.max(...form.map((q) => q[0])) + 1, h: Math.max(...form.map((q) => q[1])) + 1, x: Math.random(), y: (i * 0.382 + slump(0, 0.1)) % 1, v: slump(0, 6.28), snurr: slump(-0.09, 0.09), dx: slump(-0.004, 0.004), dy: -slump(0.004, 0.012) * (0.5 + djup) };
}
function rita(dt) {
  x.clearRect(0, 0, W, H);
  for (const b of bitar) {
    b.x += b.dx * dt; b.y += b.dy * dt; b.v += b.snurr * dt; if (b.y < -0.2) b.y = 1.2; if (b.x < -0.2) b.x = 1.2; if (b.x > 1.2) b.x = -0.2; // ut på ena sidan, in på den andra
    x.save(); x.globalAlpha = 0.07 + b.djup * 0.15; x.translate(b.x * W, b.y * H - scrollY * 0.12 * b.djup); x.rotate(b.v); x.translate(-b.b * b.r / 2, -b.h * b.r / 2); laggBit(x, b.form, b.r, b.farg, { skala }); x.restore();
  }
}
export function startaLobbyluft() { // 30 bilder i sekunden, och bara medan startsidan syns
  cancelAnimationFrame(ruta); W = c.clientWidth; H = c.clientHeight; if (!W || !H) return;
  const antal = W < 700 ? 11 : 18; if (bitar.length !== antal) bitar = Array.from({ length: antal }, (_, i) => ny(i, antal));
  skala = Math.min(2, devicePixelRatio || 1); x = duk(c, W, H, 2); rita(0); if (stilla) return;
  forra = performance.now(); (function ett(nu) { if ($('start').hidden) return; ruta = requestAnimationFrame(ett); const dt = (nu - forra) / 1000; if (dt < 0.028 || !$('ark').hidden) return; forra = nu; rita(Math.min(0.1, dt)); })(forra);
}
addEventListener('resize', () => { if (!$('start').hidden) startaLobbyluft(); });
