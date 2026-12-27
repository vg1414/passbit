// Köpt ledtråd i en match. En urtavla sveper ett varv: minuten man betalar. Ringen dras ihop till ett ljus som träffar biten, och biten flyger upp och slår ner på sin plats. Ritas på pusslets egen duk.
import { bitKant, laggSken, prick } from './glas.js';
const TAU = Math.PI * 2, SVEP = [160, 1060], IHOP = 1060, BOLL = 1290;
export const TRAFF = 1560, LANDAR = 2120, SLUT = 3100; // ms: ljuset når biten, biten slår ner, allt har lagt sig
export const inom = (v) => Math.min(1, Math.max(0, v)), mjuk = (v) => { v = inom(v); return v * v * (3 - 2 * v); }, mellan = (a, b, k) => a + (b - a) * k;
export const andel = (t) => mjuk((t - SVEP[0]) / (SVEP[1] - SVEP[0])); // hur stor del av minuten som har svept förbi

export function sken(x, a, b, r, farg, styrka) { // en färdig rund toning som bleks: ser likadan ut som att räkna ut den på nytt, men är mycket lättare
  if (styrka <= 0 || r <= 0) return; const fore = x.globalAlpha; x.globalAlpha = fore * Math.min(1, styrka); x.drawImage(prick(farg, [[0, 'rgb(255,252,238)'], [0.22, `rgba(${farg},.8)`], [1, `rgba(${farg},0)`]]), a - r, b - r, r * 2, r * 2); x.globalAlpha = fore;
}
export const GULD = '255,206,120';

// mitt: formens mitt, R: urtavlans radie, till: biten som ska få ljuset
export function ritaUr(x, mitt, R, till, t) {
  if (t >= TRAFF) return; const [a, b] = mitt, inn = mjuk(t / 220), ihop = inom((t - IHOP) / (BOLL - IHOP)), k = ihop ** 2.2, v = andel(t);
  x.save();
  { const syns = inn * (1 - mjuk((t - IHOP) / 420)), g = x.createRadialGradient(a, b, 0, a, b, R * 1.16); for (const [p, f] of [[0, 0.88], [0.6, 0.82], [0.8, 0.6], [0.92, 0.22], [1, 0]]) g.addColorStop(p, `rgba(6,11,11,${f * syns})`); x.fillStyle = g; x.beginPath(); x.arc(a, b, R * 1.16, 0, TAU); x.fill(); } // brädet mörknar bakom
  if (ihop < 1) {
    x.save(); x.translate(a, b); const q = mellan(0.82, 1, inn) * (1 - k); x.scale(q, q); x.rotate(k * 2.4 - (1 - inn) * 0.35); x.globalAlpha = inn; x.lineCap = 'round';
    const nu = v * TAU, spar = Math.min(nu, 1.9); // ljuset som visaren drar efter sig
    if (spar > 0.02) { const g = x.createConicGradient(-Math.PI / 2 + nu - spar, 0, 0), d = spar / TAU; g.addColorStop(0, `rgba(${GULD},0)`); g.addColorStop(d, `rgba(${GULD},.42)`); g.addColorStop(Math.min(1, d + 0.001), `rgba(${GULD},0)`); g.addColorStop(1, `rgba(${GULD},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 0.99, 0, TAU); x.arc(0, 0, R * 0.6, TAU, 0, true); x.fill(); }
    for (let i = 0; i < 60; i++) { // sextio streck tänds ett efter ett
      const u = (i / 60) * TAU, tand = i / 60 <= v && v > 0, stor = i % 5 === 0, farsk = tand ? Math.max(0, 1 - (v - i / 60) * 7) : 0, r1 = R * (stor ? 0.83 : 0.89) - farsk * R * 0.05, s = Math.sin(u), c = -Math.cos(u);
      x.strokeStyle = tand ? (farsk > 0.4 ? '#fffbe9' : '#ffd98a') : 'rgba(255,255,255,.2)'; x.lineWidth = R * (stor ? 0.024 : 0.014); x.beginPath(); x.moveTo(s * r1, c * r1); x.lineTo(s * R * 0.97, c * R * 0.97); x.stroke();
    }
    { const s = Math.sin(nu), c = -Math.cos(nu); x.save(); x.globalCompositeOperation = 'lighter'; sken(x, s * R * 0.9, c * R * 0.9, R * 0.34, GULD, 0.6 * inn); x.globalCompositeOperation = 'source-over'; x.shadowColor = `rgb(${GULD})`; x.shadowBlur = R * 0.16 * x.getTransform().a; x.strokeStyle = '#fffdf4'; x.lineWidth = R * 0.03; x.beginPath(); x.moveTo(s * R * 0.58, c * R * 0.58); x.lineTo(s * R * 1.03, c * R * 1.03); x.stroke(); x.stroke(); x.restore(); }
    x.rotate(-(k * 2.4 - (1 - inn) * 0.35)); x.globalAlpha = inn * (1 - inom(ihop * 1.6)); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6dc'; x.font = `720 ${R * 0.4}px system-ui, -apple-system, sans-serif`; x.fillText(`+${Math.round(v * 60)}`, 0, -R * 0.03); x.font = `560 ${R * 0.125}px system-ui, -apple-system, sans-serif`; x.fillStyle = `rgba(${GULD},.9)`; x.fillText('sekunder', 0, R * 0.25);
    x.restore();
  }
  x.globalCompositeOperation = 'lighter';
  if (ihop > 0) { // ljuset samlas i mitten och skjuter i en båge till biten
    const f = inom((t - BOLL) / (TRAFF - BOLL)), hall = till[0] < a ? 1 : -1, vag = (u) => { const e = u * u * (1.6 - 0.6 * u), m = [mellan(a, till[0], 0.4) + hall * R * 0.75, mellan(b, till[1], 0.3) - R * 0.1], n = 1 - e; return [n * n * a + 2 * n * e * m[0] + e * e * till[0], n * n * b + 2 * n * e * m[1] + e * e * till[1]]; };
    if (f > 0) for (let i = 16; i > 0; i--) { const u = f - i * 0.028; if (u <= 0) continue; const [p, q] = vag(u); sken(x, p, q, R * 0.2 * (1 - i / 19), GULD, 0.34 * (1 - i / 17)); }
    const [p, q] = vag(f), puls = k * (1 + 0.35 * Math.sin(inom((t - IHOP) / 300) * Math.PI)); sken(x, p, q, R * 0.5 * puls * (1 - 0.35 * f), GULD, 0.95); sken(x, p, q, R * 0.16 * puls, '255,255,255', 1);
  }
  x.restore();
}
// Bitens väg: upp i en båge med ett helt varv, stannar till ovanför sin plats och slår ner. fran och till: { x, y, s }
export function flygning(fran, till, t) {
  const u = inom((t - TRAFF) / (LANDAR - TRAFF)), k = mjuk(u / 0.74), j = inom((u - 0.74) / 0.26) ** 2.4, r = till.s, hojd = r * 0.75;
  return { x: mellan(fran.x, till.x, k), y: mellan(fran.y, till.y - hojd, k) - Math.sin(Math.PI * k) * r * 0.9 + hojd * j, s: mellan(mellan(fran.s, r * 1.34, k), r, j), vink: (k - 1) * TAU, ljus: Math.max(0.85 * (1 - u * 1.7), 0.3) };
}
// Ljusblixten när biten träffas och skenet när den slår ner. horn: var den ligger. fran är null för ledtrådarna i ledljus.js, de har eget ljus
export function ritaSlag(x, fran, till, r, celler, horn, t, skala) {
  x.save(); x.globalCompositeOperation = 'lighter';
  const q = (t - TRAFF) / 380; if (fran && q >= 0 && q < 1) { sken(x, fran.x, fran.y, r * (1 + 1.6 * q), GULD, 0.9 * (1 - q)); x.strokeStyle = `rgba(${GULD},${0.8 * (1 - q)})`; x.lineWidth = r * 0.12 * (1 - q); x.beginPath(); x.arc(fran.x, fran.y, r * (0.4 + 1.7 * (1 - (1 - q) ** 3)), 0, TAU); x.stroke(); }
  const s = t - LANDAR; if (s >= 0) {
    if (fran && s < 260) sken(x, till.x, till.y, r * 3.4, GULD, 0.75 * (1 - s / 260));
    const g = 1 - inom(s / 900); if (g > 0) { x.translate(horn[0], horn[1]); laggSken(x, celler, r, skala, GULD, 0.07, 0.55, g); x.strokeStyle = `rgba(255,240,205,${g})`; x.lineWidth = r * 0.07; x.stroke(bitKant(celler, r)); }
  }
  x.restore();
}
export function ritaVag(x, a, b, r, s) { // tryckvågen, ovanpå hela skärmen. s = ms sedan nedslaget
  x.globalCompositeOperation = 'lighter'; for (const [start, langd, bredd, langt] of [[0, 620, 0.26, 6.2], [90, 700, 0.1, 7.6]]) { const k = (s - start) / langd; if (k <= 0 || k >= 1) continue; x.strokeStyle = `rgba(255,236,190,${0.75 * (1 - k) ** 1.5})`; x.lineWidth = r * bredd * (1 - k) + 0.6; x.beginPath(); x.arc(a, b, r * (0.7 + langt * (1 - (1 - k) ** 3)), 0, TAU); x.stroke(); }
}
export const skak = (t) => { const s = t - LANDAR; return s < 0 || s > 300 ? [0, 0] : [Math.sin(s / 17) * 2.2 * (1 - s / 300), Math.cos(s / 21) * 4.2 * (1 - s / 300)]; }; // brädet darrar till
export const stot = (avstand, t) => Math.sin(Math.PI * inom((t - LANDAR - avstand * 55) / 340)) * 0.42; // de andra bitarna hoppar till i en våg
export const nitstorlek = (t) => { const k = inom((t - LANDAR - 120) / 300); return k * (1 + 0.9 * (1 - k)); };
