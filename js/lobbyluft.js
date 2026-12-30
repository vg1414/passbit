// Glasbitarna som svävar långsamt bakom startsidan. Små, mörka och oskarpa långt bort, stora och tydligare nära.
import { $ } from './bas.js';
import { bitKant, ritaBit } from './glas.js';

const FORMER = [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [1, 1], [0, 1], [0, 2]]], FARGER = [0, 1, 2, 3, 4], NATT = [17, 28, 26];
const slump = (a, b) => a + Math.random() * (b - a), c = $('startLuft');
let bitar = [], W, H;

// Suddar utan filter (saknas i Safari): bilden halveras några gånger och förstoras sedan stegvis igen.
function sudda(d, steg) {
  const stil = d.style.cssText, B = d.width, H_ = d.height, skala = (f, w, h) => { const n = document.createElement('canvas'); n.width = Math.ceil(w); n.height = Math.ceil(h); const q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(f, 0, 0, n.width, n.height); return n; };
  for (let i = 1; i <= steg; i++) d = skala(d, B / 2 ** i, H_ / 2 ** i); for (let i = steg - 1; i >= 1; i--) d = skala(d, B / 2 ** i, H_ / 2 ** i); d.style.cssText = stil; return d;
}
// Bitens färdiga bilder: biten och skuggan. Biten är ogenomskinlig men nedtonad mot bakgrundens färg ju längre bort biten är.
function bilder(b, skala) {
  const { form, r, farg, djup } = b, styrka = 0.17 + djup * 0.27, luft = r, w = b.b * r + luft * 2, h = b.h * r + luft * 2, kant = bitKant(form, r);
  const bild = (s, rita) => { const d = document.createElement('canvas'); d.width = Math.ceil(w * s); d.height = Math.ceil(h * s); d.style.cssText = `width:${w}px;height:${h}px`; const q = d.getContext('2d'); q.setTransform(s, 0, 0, s, luft * s, luft * s); rita(q); return d; };
  b.w = w; b.hh = h;
  b.topp = bild(skala, (q) => { q.save(); q.clip(kant); ritaBit(q, form, r, farg); q.fillStyle = `rgba(${NATT},${1 - styrka})`; q.fill(kant); q.restore(); });
  if (djup < 0.5) b.topp = sudda(b.topp, djup < 0.3 ? 3 : 2);
  b.skugga = bild(0.5, (q) => { q.shadowColor = '#000'; q.shadowBlur = r * 0.25; q.fillStyle = '#000'; q.fill(kant); });
}
function ny(i, antal) { // x och y är andelar av skärmen, farten är andelar per sekund
  const djup = (i + 0.5) / antal, form = FORMER[i % FORMER.length];
  return { form, farg: FARGER[i % FARGER.length], djup, r: Math.round(15 + djup * 40), b: Math.max(...form.map((q) => q[0])) + 1, h: Math.max(...form.map((q) => q[1])) + 1, x: Math.random(), y: (i * 0.382 + slump(0, 0.1)) % 1, v: slump(0, 6.28), snurr: slump(-0.09, 0.09), dx: slump(-0.004, 0.004), dy: -slump(0.004, 0.012) * (0.5 + djup) };
}
const VILA = 60000; let bredd = 0, rord = 0; // efter en minut utan beröring står bitarna still
addEventListener('pointerdown', () => { rord = performance.now(); }, { passive: true });
function lagg(b) { // skuggan faller alltid nedåt, hur biten än är vriden
  const X = b.x * W - b.w / 2, Y = b.y * H - b.hh / 2, v = `rotate(${b.v.toFixed(4)}rad)`;
  b.skugga.style.transform = `translate3d(${(X + b.r * 0.12).toFixed(2)}px,${(Y + b.r * 0.35).toFixed(2)}px,0) ${v}`; b.topp.style.transform = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) ${v}`;
}
// Ger en funktion som flyttar bitarna, t = sekunder. Den körs i samma takt som knapparnas animationer. Bitarna ritas en enda gång, sedan flyttar mobilens grafikkrets bara de färdiga bilderna.
export function lobbyluft() {
  W = c.clientWidth; H = c.clientHeight; if (!W || !H) return () => {};
  if (bredd !== W) { bredd = W; const antal = W < 700 ? 11 : 18; bitar = Array.from({ length: antal }, (_, i) => ny(i, antal)); bitar.forEach((b) => bilder(b, Math.min(2, devicePixelRatio || 1))); c.replaceChildren(...bitar.flatMap((b) => [b.skugga, b.topp])); }
  let forra = 0, varannan = false; rord = performance.now();
  return (t) => {
    if (t && (varannan = !varannan)) return; // halva takten räcker för så långsamma bitar
    const ork = Math.min(1, (VILA - performance.now() + rord) / 3000); if (t && (ork <= 0 || !$('ark').hidden)) { forra = t; return; } // saktar in mjukt de sista tre sekunderna
    const dt = Math.min(0.1, t - forra) * Math.max(0, ork); forra = t;
    for (const b of bitar) { b.x += b.dx * dt; b.y += b.dy * dt; b.v += b.snurr * dt; if (b.y < -0.2) b.y = 1.2; if (b.x < -0.2) b.x = 1.2; if (b.x > 1.2) b.x = -0.2; lagg(b); } // ut på ena sidan, in på den andra
  };
}
addEventListener('resize', () => { if (!$('start').hidden) { W = c.clientWidth; H = c.clientHeight; bitar.forEach(lagg); } });
