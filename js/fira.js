// Segerögonblicket: varje värld i Resan har sina egna partiklar, ritade ovanpå allt. Bitarnas hopp och ljuset runt formen ligger i spel.js.
import { scen } from './effekter.js';
const TAU = Math.PI * 2, slump = (a, b) => a + Math.random() * (b - a), val = (l) => l[Math.floor(Math.random() * l.length)];
const fyll = (x, f) => { x.fillStyle = f; x.fill(); };
const FORM = { // ritas runt origo med storleken s. t = sekunder sedan starten
  lov(x, s, f) { x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * 0.95, -s * 0.1, 0, s); x.quadraticCurveTo(-s * 0.95, -s * 0.1, 0, -s); fyll(x, f); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = s * 0.09; x.beginPath(); x.moveTo(0, -s * 0.7); x.lineTo(0, s * 1.25); x.stroke(); },
  bubbla(x, s, f) { x.beginPath(); x.arc(0, 0, s, 0, TAU); x.globalAlpha *= 0.28; fyll(x, f); x.globalAlpha /= 0.28; x.strokeStyle = f; x.lineWidth = s * 0.12; x.stroke(); x.beginPath(); x.arc(0, 0, s * 0.66, Math.PI * 1.08, Math.PI * 1.5); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = s * 0.17; x.lineCap = 'round'; x.stroke(); },
  gnista(x, s, f, t) { x.globalAlpha *= 0.65 + 0.35 * Math.sin(t * 22 + s * 9); x.shadowColor = f; x.shadowBlur = s * 5; x.beginPath(); x.arc(0, 0, s * 0.5, 0, TAU); fyll(x, f); x.shadowBlur = 0; x.beginPath(); x.arc(0, 0, s * 0.22, 0, TAU); fyll(x, '#fff8e0'); },
  flinga(x, s, f) { x.strokeStyle = f; x.lineWidth = s * 0.15; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 6; i++) { const c = Math.cos(i * TAU / 6), n = Math.sin(i * TAU / 6); x.moveTo(0, 0); x.lineTo(c * s, n * s); for (const q of [-0.55, 0.55]) { const v = i * TAU / 6 + q; x.moveTo(c * s * 0.52, n * s * 0.52); x.lineTo(c * s * 0.52 + Math.cos(v) * s * 0.36, n * s * 0.52 + Math.sin(v) * s * 0.36); } } x.stroke(); },
  korn(x, s, f, t) { x.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(t * 5 + s * 7))); x.rotate(Math.PI / 4); x.beginPath(); x.rect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9); fyll(x, f); },
  blad(x, s, f) { x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.1, s * 0.2, -s * 0.7, -s, 0, -s * 0.55); x.bezierCurveTo(s * 0.7, -s, s * 1.1, s * 0.2, 0, s); fyll(x, f); },
  lysmask(x, s, f, t) { x.globalAlpha *= 0.35 + 0.65 * Math.max(0, Math.sin(t * 5 + s * 11)); const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 2.4); g.addColorStop(0, '#fffde0'); g.addColorStop(0.2, f); g.addColorStop(1, 'rgba(190,230,90,0)'); x.fillStyle = g; x.fillRect(-s * 2.4, -s * 2.4, s * 4.8, s * 4.8); },
  blixt(x, s, f) { x.beginPath(); [[0.15, -1.2], [-0.55, 0.15], [-0.05, 0.15], [-0.25, 1.2], [0.6, -0.25], [0.08, -0.25]].forEach(([a, b], i) => (i ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s))); x.closePath(); x.shadowColor = f; x.shadowBlur = s * 1.6; fyll(x, f); },
  stjarna(x, s, f, t) { x.globalAlpha *= 0.55 + 0.45 * Math.sin(t * 9 + s * 5); x.beginPath(); for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4, l = i % 2 ? s * 0.3 : s * 1.15; x.lineTo(Math.cos(v) * l, Math.sin(v) * l); } x.closePath(); fyll(x, f); },
  komet(x, s, f) { const g = x.createLinearGradient(-s * 5, 0, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, f); x.beginPath(); x.moveTo(-s * 5, 0); x.lineTo(0, -s * 0.42); x.lineTo(0, s * 0.42); fyll(x, g); x.beginPath(); x.arc(0, 0, s * 0.5, 0, TAU); fyll(x, '#fffbe8'); },
};
// fart = hur hårt de kastas ut, tyngd = drar neråt (+) eller lyfter (-), vaj = hur mycket de gungar i sidled
const VARLD = [
  { form: 'lov', farger: ['#a8d05a', '#6fb35a', '#d9c65a', '#e39a4a'], fart: 250, tyngd: 95, vaj: 46, snurr: 3, s: [7, 12] },
  { form: 'bubbla', farger: ['#8fdcf5', '#b8ecff', '#7fc4f0'], fart: 120, tyngd: -190, vaj: 30, snurr: 0, s: [5, 14] },
  { form: 'gnista', farger: ['#ff9a3c', '#ffc65a', '#ff6a3a'], fart: 210, tyngd: -170, vaj: 24, snurr: 0, s: [4, 8] },
  { form: 'flinga', farger: ['#ffffff', '#d6ebff', '#b8d8f5'], fart: 220, tyngd: 60, vaj: 34, snurr: 1.4, s: [7, 13] },
  { form: 'korn', farger: ['#ffdf94', '#f5b95e', '#fff3cc'], fart: 330, tyngd: 210, vaj: 10, snurr: 2, s: [5, 9] },
  { form: 'blad', farger: ['#f3a6d0', '#d98af0', '#ffc9dd'], fart: 200, tyngd: 80, vaj: 56, snurr: 2, s: [7, 11] },
  { form: 'lysmask', farger: ['#d8f07a', '#f0f59a'], fart: 130, tyngd: -28, vaj: 50, snurr: 0, s: [6, 11] },
  { form: 'blixt', farger: ['#fff2a0', '#cfe4ff', '#ffffff'], fart: 360, tyngd: 240, vaj: 0, snurr: 3, s: [7, 13] },
  { form: 'stjarna', farger: ['#fff3c4', '#cdd6ff', '#ffffff'], fart: 230, tyngd: 14, vaj: 12, snurr: 1.2, s: [6, 12] },
  { form: 'komet', farger: ['#ffd98a', '#c9b8ff', '#9fe0ff'], fart: 430, tyngd: 90, vaj: 0, snurr: 0, langs: true, s: [5, 9] },
];
export const partikel = (varld) => { const v = VARLD[varld % VARLD.length]; return { upp: v.tyngd < 0, rita: (x, i, t) => FORM[v.form](x, v.s[1], v.farger[i % v.farger.length], t) }; }; // en stilla partikel till kortet på Spela själv
// punkter: rutornas mitt på skärmen, mitt: där sista biten lades, stor: jättenivå
export function fira(varld, punkter, mitt, r, stor) {
  const v = VARLD[varld % VARLD.length], ms = stor ? 5200 : 3900, antal = stor ? 120 : 60;
  const bitar = Array.from({ length: antal }, (_, i) => { const [a, b] = val(punkter), u = Math.atan2(b - mitt[1], a - mitt[0]) + slump(-0.7, 0.7), f = v.fart * slump(0.35, 1) * (stor ? 1.3 : 1); return { a, b, vx: Math.cos(u) * f, vy: Math.sin(u) * f - Math.max(0, v.tyngd) * 0.8, s: slump(...v.s) * (stor ? 1.15 : 1), farg: val(v.farger), fas: slump(0, TAU), snurr: slump(-v.snurr, v.snurr), start: Math.hypot(a - mitt[0], b - mitt[1]) / (r * 14) + (i % 5 < 2 ? 0.95 : 0) + slump(0, stor ? 1.1 : 0.15), liv: slump(1.7, 2.7) }; }); // två av fem kommer i en andra omgång
  scen(ms, (x, t0) => {
    const t = t0 / 1000;
    for (const start of [0, 0.95]) if (t > start && t < start + 0.95) { // en ljusring sprids från sista biten, en per omgång
      const k = (t - start) / 0.95, d = r * (0.6 + 6.5 * (1 - (1 - k) ** 3)); x.strokeStyle = v.farger[0]; x.globalAlpha = (1 - k) * 0.75; x.lineWidth = r * 0.24 * (1 - k) + 1; x.beginPath(); x.arc(mitt[0], mitt[1], d, 0, TAU); x.stroke(); x.globalAlpha = 1;
    }
    for (const b of bitar) {
      const q = t - b.start; if (q < 0 || q > b.liv) continue; const broms = (1 - Math.exp(-2.1 * q)) / 2.1; // farten avtar som i luft
      const px = b.a + b.vx * broms + Math.sin(q * 3.2 + b.fas) * v.vaj * Math.min(1, q), py = b.b + b.vy * broms + v.tyngd * q * q * 0.32; // lugnare fall, de lever längre
      x.save(); x.globalAlpha = Math.min(1, q * 9) * Math.min(1, (b.liv - q) * 1.6); x.translate(px, py); x.rotate(v.langs ? Math.atan2(b.vy * Math.exp(-2.1 * q) + v.tyngd * q, b.vx * Math.exp(-2.1 * q)) : b.snurr ? b.fas + b.snurr * q : 0); const p = Math.min(1, q * 7); x.scale(p, p); FORM[v.form](x, b.s, b.farg, q); x.restore();
    }
  });
}
