// Fem egna motiv till Resans pusselbilder, ritade direkt med former och färgtoningar. Ytan är 600 x 600.
import { slump } from './pussel.js';
export const MOTIV = ['Månsjön', 'Snö och glöd', 'Öknens kväll', 'Fyren', 'Ringplaneten'];
const L = 600;
const toning = (x, y0, y1, ...f) => { const g = x.createLinearGradient(0, y0, 0, y1); f.forEach((c, i) => g.addColorStop(i / (f.length - 1), c)); return g; };
const sken = (x, a, b, r, farg, styrka = 1) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${farg},${styrka})`); g.addColorStop(1, `rgba(${farg},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
const yta = (x, farg, ...p) => { x.fillStyle = farg; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
const cirkel = (x, a, b, r, farg) => { x.fillStyle = farg; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
function kulle(x, farg, y, hojd, fas, langd, bas = L) { x.fillStyle = farg; x.beginPath(); x.moveTo(0, bas); for (let a = 0; a <= L; a += 6) x.lineTo(a, y - hojd * (Math.sin(a / langd + fas) * 0.65 + Math.sin(a / (langd * 0.43) + fas * 2) * 0.35)); x.lineTo(L, bas); x.fill(); }
function gran(x, a, b, h, farg) { for (let i = 0; i < 4; i++) { const v = h * (0.13 + i * 0.065), t = b - h + i * h * 0.2; yta(x, farg, [a, t], [a + v, t + h * 0.34], [a - v, t + h * 0.34]); } x.fillStyle = farg; x.fillRect(a - h * 0.025, b - h * 0.1, h * 0.05, h * 0.1); }
const stjarnor = (x, r, antal, till) => { for (let i = 0; i < antal; i++) cirkel(x, r() * L, r() * till, 0.8 + r() * 1.9, `rgba(255,250,235,${0.3 + r() * 0.65})`); };

const RITA = [
  (x, r) => { // en stilla skogssjö i månsken
    x.fillStyle = toning(x, 0, 380, '#0e2a3a', '#1f5a66', '#8cc0a4'); x.fillRect(0, 0, L, L); stjarnor(x, r, 60, 220); sken(x, 420, 130, 190, '250,244,210', 0.5); cirkel(x, 420, 130, 52, '#fbf3d2'); cirkel(x, 404, 118, 9, '#eadfb6'); cirkel(x, 436, 146, 13, '#eadfb6'); cirkel(x, 430, 108, 6, '#eadfb6');
    kulle(x, '#3f8379', 330, 42, 0.6, 90); kulle(x, '#25605c', 365, 34, 2.3, 70);
    x.fillStyle = toning(x, 385, L, '#5fa79a', '#1c5560', '#0d2c38'); x.fillRect(0, 385, L, 215);
    for (let i = 0; i < 17; i++) { const b = 396 + i * 11, w = 24 + (i % 4) * 17 + i * 2.5; x.fillStyle = `rgba(251,243,210,${0.62 - i * 0.03})`; x.beginPath(); x.ellipse(420 + Math.sin(i * 2.1) * 13, b, w, 2.6, 0, 0, 7); x.fill(); }
    [[36, 402, 190], [92, 396, 150], [140, 398, 118], [560, 400, 176], [512, 394, 124]].forEach(([a, b, h]) => gran(x, a, b, h, '#0f3a3a'));
    kulle(x, '#0a2628', 566, 18, 1.2, 60); [[20, 590, 210], [585, 596, 230], [78, 598, 130]].forEach(([a, b, h]) => gran(x, a, b, h, '#071d20'));
    yta(x, '#3a2418', [214, 470], [330, 470], [312, 492], [232, 492]); yta(x, '#f4ead0', [268, 466], [268, 372], [322, 454]); yta(x, '#e0a86a', [262, 462], [262, 392], [228, 456]); // segelbåt
  },
  (x, r) => { // snöberg framför ett glödande berg
    x.fillStyle = toning(x, 0, 430, '#2b1a34', '#8a3a3c', '#f0a060'); x.fillRect(0, 0, L, L); stjarnor(x, r, 34, 130); sken(x, 340, 150, 260, '255,140,60', 0.6);
    for (let i = 0; i < 9; i++) cirkel(x, 340 + i * 21 + r() * 14, 118 - i * 11, 26 + i * 6, `rgba(60,34,48,${0.6 - i * 0.045})`);
    yta(x, '#41222e', [110, 440], [300, 158], [326, 172], [356, 172], [384, 156], [590, 440]); yta(x, '#5b2c34', [300, 158], [326, 172], [340, 440], [110, 440]);
    x.lineCap = x.lineJoin = 'round'; [['#ff7a2e', 15], ['#ffd36b', 6]].forEach(([f, w]) => { x.strokeStyle = f; x.lineWidth = w; for (const p of [[[340, 172], [332, 226], [356, 274], [338, 336], [352, 420]], [[356, 274], [398, 324], [404, 400]], [[332, 226], [290, 290], [276, 372]]]) { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } });
    for (let i = 0; i < 26; i++) cirkel(x, 240 + r() * 210, 40 + r() * 130, 1.4 + r() * 2.6, 'rgba(255,190,90,.9)');
    yta(x, '#6f86a3', [-20, 520], [128, 268], [290, 520]); yta(x, '#eef5fb', [128, 268], [70, 367], [100, 356], [122, 384], [150, 352], [176, 372], [190, 364]); yta(x, 'rgba(30,44,70,.35)', [128, 268], [290, 520], [140, 520], [150, 352]);
    yta(x, '#5d7594', [360, 540], [508, 312], [660, 540]); yta(x, '#e6eff8', [508, 312], [450, 401], [482, 392], [506, 420], [534, 386], [566, 399]); yta(x, 'rgba(30,44,70,.35)', [508, 312], [660, 540], [520, 540], [534, 386]);
    kulle(x, '#c9d9ea', 500, 26, 0.4, 110); kulle(x, '#eaf2fa', 548, 20, 2.6, 90); [[60, 560, 104], [110, 574, 78], [430, 556, 96], [548, 580, 120], [500, 584, 74]].forEach(([a, b, h]) => gran(x, a, b, h, '#28415c'));
  },
  (x, r) => { // sanddyner i kvällssol
    x.fillStyle = toning(x, 0, 390, '#4b2a5a', '#c8566a', '#f6b26b', '#fde2a2'); x.fillRect(0, 0, L, L); stjarnor(x, r, 26, 110); sken(x, 210, 300, 270, '255,236,170', 0.75); cirkel(x, 210, 300, 78, '#fff0bd');
    ['rgba(255,214,170,.55)', 'rgba(255,190,160,.45)'].forEach((f, i) => { x.fillStyle = f; for (const [a, b, w] of [[430, 140, 120], [500, 166, 86], [90, 190, 96]]) { x.beginPath(); x.ellipse(a + i * 34, b + i * 14, w, 7, 0, 0, 7); x.fill(); } });
    yta(x, '#a4505a', [392, 372], [426, 268], [470, 262], [488, 296], [520, 288], [548, 372]); yta(x, '#c26a5e', [392, 372], [426, 268], [448, 266], [452, 372]);
    const dyn = (farg, skugga, a, b, topp, bas) => { x.fillStyle = farg; x.beginPath(); x.moveTo(a, bas); x.quadraticCurveTo((a + b) / 2 - 80, topp + 30, (a + b) / 2, topp); x.quadraticCurveTo((a + b) / 2 + 60, topp + 70, b, bas); x.fill(); x.fillStyle = skugga; x.beginPath(); x.moveTo((a + b) / 2, topp); x.quadraticCurveTo((a + b) / 2 + 60, topp + 70, b, bas); x.lineTo((a + b) / 2 - 40, bas); x.quadraticCurveTo((a + b) / 2 + 36, topp + 96, (a + b) / 2, topp); x.fill(); };
    x.fillStyle = '#e09a5a'; x.fillRect(0, 370, L, 230); dyn('#eeb26c', '#bb6d4c', 230, 760, 336, 480); dyn('#e8a25c', '#a95a48', -240, 420, 384, 560); dyn('#d98a4e', '#8c4642', 150, 800, 440, 640); x.fillStyle = '#7a3c3e'; x.fillRect(0, 596, L, 4);
    const kaktus = (a, b, h, f) => { x.strokeStyle = f; x.lineWidth = h * 0.17; x.lineCap = 'round'; x.lineJoin = 'round'; for (const p of [[[0, 0], [0, -h]], [[0, -h * 0.4], [-h * 0.3, -h * 0.4], [-h * 0.3, -h * 0.72]], [[0, -h * 0.28], [h * 0.28, -h * 0.28], [h * 0.28, -h * 0.58]]]) { x.beginPath(); p.forEach(([i, j], q) => (q ? x.lineTo(a + i, b + j) : x.moveTo(a + i, b + j))); x.stroke(); } };
    kaktus(92, 566, 150, '#3d2a42'); kaktus(498, 536, 92, '#56304a'); x.strokeStyle = '#5a3050'; x.lineWidth = 3.5; for (const [a, b, w] of [[330, 190, 17], [368, 212, 13], [298, 222, 11]]) { x.beginPath(); x.moveTo(a - w, b - w * 0.45); x.quadraticCurveTo(a - w * 0.4, b - w * 0.6, a, b); x.quadraticCurveTo(a + w * 0.4, b - w * 0.6, a + w, b - w * 0.45); x.stroke(); }
  },
  (x, r) => { // en fyr i hårt väder
    x.fillStyle = toning(x, 0, 420, '#141d33', '#33496a', '#7f97a6'); x.fillRect(0, 0, L, L);
    const stral = (v, w) => { const g = x.createRadialGradient(404, 178, 10, 404, 178, 520); g.addColorStop(0, 'rgba(255,240,180,.85)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(404, 178); x.lineTo(404 + Math.cos(v - w) * 620, 178 + Math.sin(v - w) * 620); x.lineTo(404 + Math.cos(v + w) * 620, 178 + Math.sin(v + w) * 620); x.fill(); };
    for (const [a, b, q] of [[80, 70, 1.2], [250, 44, 1], [520, 66, 1.25], [380, 26, 0.8]]) for (let i = 0; i < 6; i++) cirkel(x, a + (i - 2.5) * 32 * q, b + Math.sin(i * 1.9) * 11, (24 + (i % 3) * 11) * q, `rgba(${34 + i * 5},${48 + i * 5},${74 + i * 5},.72)`);
    stral(Math.PI * 0.955, 0.085); stral(-0.1, 0.1);
    x.strokeStyle = 'rgba(210,225,235,.2)'; x.lineWidth = 1.6; for (let i = 0; i < 90; i++) { const a = r() * L, b = r() * 400; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 7, b + 24); x.stroke(); }
    x.strokeStyle = '#fdf6cf'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); [[148, 92], [126, 152], [152, 158], [118, 232], [140, 238], [112, 300]].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); sken(x, 130, 190, 130, '253,246,207', 0.25);
    kulle(x, '#3f6076', 424, 22, 0.3, 52); yta(x, '#26303d', [276, 510], [318, 424], [366, 398], [452, 400], [506, 438], [560, 510]); yta(x, '#36424f', [276, 510], [318, 424], [366, 398], [390, 510]);
    yta(x, '#f1ece0', [366, 402], [380, 208], [428, 208], [442, 402]); [[0.14, 0.32], [0.52, 0.7]].forEach(([p, q]) => { const k = (t) => [366 + 14 * (1 - t), 442 - 14 * (1 - t), 208 + 194 * t], [a, b, c] = k(p), [d, e, f] = k(q); yta(x, '#c8504c', [a, c], [b, c], [e, f], [d, f]); });
    yta(x, 'rgba(20,28,44,.28)', [412, 208], [428, 208], [442, 402], [418, 402]); x.fillStyle = '#26303d'; x.fillRect(370, 198, 68, 11); x.fillStyle = '#ffe9a0'; x.fillRect(386, 160, 36, 38); yta(x, '#8e3638', [378, 162], [404, 134], [430, 162]); x.fillStyle = '#26303d'; x.fillRect(402, 160, 4, 38); sken(x, 404, 178, 80, '255,240,180', 0.8); x.fillStyle = '#3a4656'; x.fillRect(396, 370, 17, 31);
    [['#2f5266', 470, 0.9, 40], ['#23425a', 512, 2.4, 47], ['#18314a', 556, 4.1, 56]].forEach(([f, y, fas, l]) => { kulle(x, f, y, 20, fas, l); x.strokeStyle = 'rgba(232,242,246,.6)'; x.lineWidth = 3.5; x.beginPath(); for (let a = 0; a <= L; a += 6) { const b = y - 20 * (Math.sin(a / l + fas) * 0.65 + Math.sin(a / (l * 0.43) + fas * 2) * 0.35); if (Math.sin(a / l + fas) > 0.25) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke(); });
  },
  (x, r) => { // en ringplanet över ett månlandskap
    x.fillStyle = toning(x, 0, L, '#0b0a20', '#2b1f58', '#5a3a7c'); x.fillRect(0, 0, L, L); sken(x, 470, 420, 300, '214,120,190', 0.35); sken(x, 110, 300, 240, '90,150,230', 0.3); stjarnor(x, r, 150, 470);
    for (const [a, b, q] of [[96, 92, 13], [520, 196, 10], [182, 372, 9]]) { x.fillStyle = '#fff6da'; x.beginPath(); for (let i = 0; i < 8; i++) { const v = (i * Math.PI) / 4, l = i % 2 ? q * 0.26 : q * 1.5; x.lineTo(a + Math.cos(v) * l, b + Math.sin(v) * l); } x.fill(); }
    const ring = (fram) => { x.save(); x.translate(316, 236); x.rotate(-0.36); for (const [k, w, f] of [[218, 17, '#f0ce8e'], [190, 13, '#c88f7a'], [168, 8, '#f7e3ba']]) { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); x.ellipse(0, 0, k, k * 0.27, 0, fram ? 0 : Math.PI, fram ? Math.PI : Math.PI * 2); x.stroke(); } x.restore(); };
    ring(false); sken(x, 316, 236, 190, '244,170,150', 0.4); x.save(); x.beginPath(); x.arc(316, 236, 116, 0, 7); x.clip(); x.translate(316, 236); x.rotate(-0.36); ['#f6c79a', '#ee9f86', '#f8d8ae', '#d97f80', '#f0b08c', '#b9607a', '#8d4a74'].forEach((f, i) => { x.fillStyle = f; x.fillRect(-130, -120 + i * 34, 260, 35); }); x.fillStyle = 'rgba(255,240,214,.6)'; x.beginPath(); x.ellipse(-38, 32, 28, 12, 0, 0, 7); x.fill(); x.restore();
    const g = x.createRadialGradient(270, 190, 40, 316, 236, 124); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.55, 'rgba(30,14,50,0)'); g.addColorStop(1, 'rgba(24,10,44,.62)'); cirkel(x, 316, 236, 116, g); ring(true);
    const k = x.createLinearGradient(40, 200, 190, 130); k.addColorStop(0, 'rgba(180,220,255,0)'); k.addColorStop(1, 'rgba(230,244,255,.95)'); yta(x, k, [30, 214], [176, 128], [184, 142]); cirkel(x, 181, 134, 8, '#f2faff');
    kulle(x, '#40336e', 484, 24, 1.1, 80); kulle(x, '#2a2150', 530, 20, 3.2, 100); for (const [a, b, w] of [[120, 562, 46], [330, 572, 64], [500, 556, 36], [232, 540, 20], [430, 588, 26]]) { x.fillStyle = '#1c1638'; x.beginPath(); x.ellipse(a, b, w, w * 0.27, 0, 0, 7); x.fill(); x.strokeStyle = '#5a4a92'; x.lineWidth = 3; x.beginPath(); x.ellipse(a, b + 2, w, w * 0.27, 0, 0.15, Math.PI - 0.15); x.stroke(); }
  },
];
const fardiga = [];
export function motiv(nr) { // ritas en gång och sparas
  if (!fardiga[nr]) { const c = document.createElement('canvas'); c.width = c.height = L; const x = c.getContext('2d'); RITA[nr](x, slump('motiv' + nr)); fardiga[nr] = c; }
  return fardiga[nr];
}
