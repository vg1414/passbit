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
  kronblad(x, s, f, t) { x.scale(0.4 + 0.6 * Math.abs(Math.cos(t * 2.4 + s * 5)), 1); x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.15, s * 0.1, -s * 0.75, -s, -s * 0.12, -s * 0.85); x.lineTo(0, -s * 0.6); x.lineTo(s * 0.12, -s * 0.85); x.bezierCurveTo(s * 0.75, -s, s * 1.15, s * 0.1, 0, s); fyll(x, f); },
  kristall(x, s, f) { x.beginPath(); x.moveTo(0, -s * 1.3); x.lineTo(s * 0.55, -s * 0.45); x.lineTo(s * 0.45, s * 0.8); x.lineTo(0, s * 1.2); x.lineTo(-s * 0.45, s * 0.8); x.lineTo(-s * 0.55, -s * 0.45); x.closePath(); fyll(x, f); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(0, -s * 1.3); x.lineTo(s * 0.12, -s * 0.3); x.lineTo(0, s * 1.2); x.lineTo(-s * 0.45, s * 0.8); x.lineTo(-s * 0.55, -s * 0.45); x.fill(); },
  djungelblad(x, s, f) { x.beginPath(); x.moveTo(0, s * 1.2); x.bezierCurveTo(-s, s * 0.5, -s * 0.8, -s * 0.8, 0, -s * 1.25); x.bezierCurveTo(s * 0.8, -s * 0.8, s, s * 0.5, 0, s * 1.2); fyll(x, f); x.strokeStyle = 'rgba(10,40,16,.45)'; x.lineWidth = s * 0.1; x.beginPath(); x.moveTo(0, -s); x.lineTo(0, s * 1.2); for (const y of [-0.45, 0, 0.45]) for (const q of [-1, 1]) { x.moveTo(0, y * s); x.lineTo(q * s * 0.42, (y - 0.28) * s); } x.stroke(); },
  ljus(x, s, f, t) { const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 2.2); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.16, f); g.addColorStop(0.24, f + '66'); g.addColorStop(1, f + '00'); x.globalAlpha *= 0.75 + 0.25 * Math.sin(t * 6 + s * 9); x.fillStyle = g; x.fillRect(-s * 2.2, -s * 2.2, s * 4.4, s * 4.4); },
  ax(x, s, f) { x.strokeStyle = 'rgba(150,175,130,.8)'; x.lineWidth = s * 0.12; x.beginPath(); x.moveTo(0, s * 1.4); x.lineTo(0, -s * 0.6); x.stroke(); x.beginPath(); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const y = -s * 1.1 + i * s * 0.34, w = s * (0.13 + i * 0.035); x.moveTo(q * w + w, y); x.arc(q * w, y, w, 0, TAU); } fyll(x, f); },
  norrsken(x, s, f, t) { const h = s * (2.4 + 0.5 * Math.sin(t * 3 + s)), g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, f + '00'); g.addColorStop(0.65, f); g.addColorStop(1, f + '00'); x.beginPath(); x.ellipse(0, 0, s * 0.42, h, 0, 0, TAU); fyll(x, g); },
  konfetti(x, s, f, t) { x.scale(1, 0.2 + 0.8 * Math.abs(Math.cos(t * 4 + s * 7))); x.beginPath(); x.rect(-s * 0.36, -s * 0.8, s * 0.72, s * 1.6); fyll(x, f); },
  moln(x, s, f) { x.globalAlpha *= 0.6; for (const [a, b, r] of [[-0.8, 0.1, 0.7], [0, -0.25, 1], [0.85, 0.08, 0.75]]) { const g = x.createRadialGradient(a * s, b * s, 0, a * s, b * s, r * s); g.addColorStop(0, f); g.addColorStop(0.5, f + 'aa'); g.addColorStop(1, f + '00'); x.fillStyle = g; x.fillRect((a - r) * s, (b - r) * s, r * s * 2, r * s * 2); } },
  mynt(x, s, f, t) { x.scale(0.18 + 0.82 * Math.abs(Math.cos(t * 3.4 + s * 6)), 1); x.beginPath(); x.arc(0, 0, s, 0, TAU); fyll(x, f); x.strokeStyle = 'rgba(90,55,10,.55)'; x.lineWidth = s * 0.13; x.beginPath(); x.arc(0, 0, s * 0.7, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(-s * 0.3, -s * 0.35, s * 0.3, s * 0.14, -0.7, 0, TAU); x.fill(); },
  boksida(x, s, f, t) { const v = Math.sin(t * 2.6 + s * 5) * s * 0.35; x.beginPath(); x.moveTo(-s * 0.75, -s); x.quadraticCurveTo(0, -s + v, s * 0.75, -s); x.lineTo(s * 0.75, s); x.quadraticCurveTo(0, s + v, -s * 0.75, s); x.closePath(); fyll(x, f); x.strokeStyle = 'rgba(80,50,25,.45)'; x.lineWidth = s * 0.1; x.beginPath(); for (let i = 0; i < 5; i++) { const y = (-0.6 + i * 0.3) * s; x.moveTo(-s * 0.5, y + v * 0.3); x.quadraticCurveTo(0, y + v * 0.75, s * (i === 4 ? 0.1 : 0.5), y + v * (i === 4 ? 0.5 : 0.3)); } x.stroke(); },
  droppe(x, s, f) { x.beginPath(); x.moveTo(0, -s * 1.2); x.bezierCurveTo(s * 0.25, -s * 0.5, s * 0.72, -s * 0.1, s * 0.72, s * 0.35); x.arc(0, s * 0.35, s * 0.72, 0, Math.PI); x.bezierCurveTo(-s * 0.72, -s * 0.1, -s * 0.25, -s * 0.5, 0, -s * 1.2); fyll(x, f); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = s * 0.14; x.lineCap = 'round'; x.beginPath(); x.arc(0, s * 0.35, s * 0.44, Math.PI * 0.62, Math.PI * 1.05); x.stroke(); },
  kugge(x, s, f) { x.beginPath(); for (let i = 0; i < 9; i++) for (const [o, l] of [[-0.27, 0.8], [-0.16, 1.08], [0.16, 1.08], [0.27, 0.8]]) { const v = (i + o) * TAU / 9; x.lineTo(Math.cos(v) * l * s, Math.sin(v) * l * s); } x.closePath(); x.moveTo(s * 0.42, 0); x.arc(0, 0, s * 0.42, 0, TAU, true); fyll(x, f); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = s * 0.08; x.beginPath(); x.arc(0, 0, s * 0.62, Math.PI, Math.PI * 1.6); x.stroke(); },
  sten(x, s, f) { x.beginPath(); [[-0.9, -0.1], [-0.4, -0.8], [0.35, -0.75], [0.9, -0.15], [0.6, 0.65], [-0.3, 0.8]].forEach(([a, b]) => x.lineTo(a * s, b * s)); x.closePath(); fyll(x, f); x.fillStyle = 'rgba(20,24,32,.35)'; x.beginPath(); [[0.9, -0.15], [0.6, 0.65], [-0.3, 0.8], [0.15, 0.1]].forEach(([a, b]) => x.lineTo(a * s, b * s)); x.fill(); },
  solstrale(x, s, f, t) { const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 1.8); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.3, f); g.addColorStop(1, f + '00'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 24; i++) { const v = i * TAU / 24, l = i % 2 ? s * 0.62 : s * (1.45 + 0.3 * Math.sin(t * 5 + i)); x.lineTo(Math.cos(v) * l, Math.sin(v) * l); } x.closePath(); x.fill(); },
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
  { form: 'kronblad', farger: ['#ffc4d8', '#f595b8', '#ffe3ec'], fart: 210, tyngd: 62, vaj: 58, snurr: 2, s: [6, 10] }, // 10 Körsbärsdalen
  { form: 'kristall', farger: ['#a5f3ff', '#d8fbff', '#6fcfe8'], fart: 300, tyngd: 170, vaj: 6, snurr: 2.4, s: [6, 11] },
  { form: 'djungelblad', farger: ['#5fc46a', '#3f9e58', '#a4d95a'], fart: 230, tyngd: 85, vaj: 48, snurr: 2.4, s: [7, 12] },
  { form: 'ljus', farger: ['#ffc766', '#ffe2a8', '#ff8a6a', '#a8ccff'], fart: 240, tyngd: -46, vaj: 14, snurr: 0, s: [7, 13] }, // Staden
  { form: 'ax', farger: ['#b79af0', '#9a7ce0', '#dccbff'], fart: 210, tyngd: 90, vaj: 40, snurr: 2, s: [7, 11] },
  { form: 'kristall', farger: ['#b084ff', '#e58cff', '#8a9bff'], fart: 330, tyngd: 210, vaj: 0, snurr: 3, s: [7, 13] }, // 15 Kristallgruvan
  { form: 'droppe', farger: ['#8fc4f0', '#c5e4ff', '#ffb96b'], fart: 300, tyngd: 260, vaj: 0, snurr: 0, s: [5, 9] },
  { form: 'ljus', farger: ['#ff8a5c', '#ffb36b', '#ff6f61'], fart: 130, tyngd: -120, vaj: 34, snurr: 0, s: [8, 14] }, // Templet
  { form: 'norrsken', farger: ['#6dffb8', '#7fd4ff', '#b8a0ff'], fart: 170, tyngd: -60, vaj: 44, snurr: 0, s: [8, 14] },
  { form: 'korn', farger: ['#ffb070', '#ffd08a', '#e87a3c'], fart: 280, tyngd: 40, vaj: 40, snurr: 2, s: [5, 9] },
  { form: 'konfetti', farger: ['#ff7fae', '#ffd27a', '#8fd8ff', '#fff0f5'], fart: 340, tyngd: 130, vaj: 36, snurr: 3, s: [6, 10] }, // 20 Tivolit
  { form: 'moln', farger: ['#ffe0d0', '#ffffff', '#f5cfe0'], fart: 170, tyngd: -30, vaj: 26, snurr: 0, s: [12, 22] },
  { form: 'lysmask', farger: ['#7af0e0', '#c79aff'], fart: 140, tyngd: -70, vaj: 44, snurr: 0, s: [6, 11] },
  { form: 'lov', farger: ['#f5b52e', '#e07a2c', '#c8502a', '#ffd76a'], fart: 230, tyngd: 78, vaj: 60, snurr: 2.6, s: [8, 13] },
  { form: 'mynt', farger: ['#ffd166', '#f0b040', '#ffe6a0'], fart: 350, tyngd: 270, vaj: 0, snurr: 1.2, s: [6, 10] },
  { form: 'boksida', farger: ['#fff1d6', '#f3dcb4', '#ffe7c2'], fart: 220, tyngd: 58, vaj: 52, snurr: 1.6, s: [7, 12] }, // 25 Biblioteket
  { form: 'droppe', farger: ['#9df5bd', '#8fe6f0', '#e0fff0'], fart: 290, tyngd: 230, vaj: 0, snurr: 0, s: [5, 9] },
  { form: 'kugge', farger: ['#e0b060', '#c78a4a', '#a9b8ae'], fart: 300, tyngd: 180, vaj: 0, snurr: 3, s: [7, 13] },
  { form: 'sten', farger: ['#d9dde6', '#a8aebb', '#f4f6fa'], fart: 240, tyngd: 22, vaj: 0, snurr: 1.4, s: [5, 10] }, // Månen: svag tyngdkraft
  { form: 'solstrale', farger: ['#ffe45c', '#ffb93c', '#fff0a0'], fart: 260, tyngd: -50, vaj: 10, snurr: 1, s: [7, 13] },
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
