// Dagens bana flera dagar i rad: tre kalenderblad under lamporna i segerrutan, ett för varje dag. Den tredje dagen lyfter bladen, snurrar ihop ovanför brädet och blir en extra ledtråd. Sedan börjar det om med tre nya.
// Allt räknas ut ur tiden. Bladen ritas en gång och flyttas sedan som färdiga bilder. Lampan de blir till ritas i js/nyledtrad.js.
import { el } from './bas.js';
import { duk } from './glas.js';
import { stilla } from './effekter.js';
import { klang } from './ljud.js';
import { GULD, inom, mjuk, sken } from './minuten.js';
import { SVIT, svitledtrad } from './resa.js';

const B = 28, H = 31, LUCKA = 7, KANT = 8, BRED = SVIT * B + (SVIT - 1) * LUCKA + 2 * KANT, HOJD = H + 2 * KANT, STOR = 60, SKALA = 2; // STOR: bladens bredd i luften
export const MOTS = 1750; // ms från att det första bladet lyfter tills de möts
const LYFT = 620, EFTER = 120, DRAS = 900, RADIE = 76; // hur länge ett blad lyfter, hur långt efter varandra, när ringen börjar dras ihop och hur stor den är
const dagEfter = (datum, n) => new Date(Date.parse(datum) + n * 864e5).toISOString().slice(0, 10);
function blad(datum, klar) { // samma sorts blad som på kortet Dagens bana, 92 rutor brett. klar: false ger bara konturen
  const c = document.createElement('canvas'), x = duk(c, STOR * SKALA, (STOR * SKALA * H) / B, 1), s = (STOR * SKALA) / 92, h = (92 * H) / B; x.scale(s, s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.beginPath(); x.roundRect(3, 3, 86, h - 6, 17);
  const skriv = (t, y, px, f) => { x.font = `700 ${px}px system-ui, -apple-system, sans-serif`; x.fillStyle = f; x.fillText(t, 46, y); }, dag = +datum.slice(8);
  if (!klar) { x.fillStyle = 'rgba(236,244,240,.05)'; x.fill(); x.strokeStyle = 'rgba(236,244,240,.3)'; x.lineWidth = 3.5; x.stroke(); skriv(dag, 56, 42, 'rgba(236,244,240,.42)'); return c; }
  x.save(); x.clip(); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 92, h); x.fillStyle = '#d9536f'; x.fillRect(0, 0, 92, 30); x.restore();
  skriv(new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', month: 'short' }).format(new Date(datum)).replace('.', ''), 17.5, 18, '#fff'); skriv(dag, 65, 50, '#3a2030'); return c;
}

// svit: dagar i rad med dagen man just klarade, datum: den dagen.
export function svitrad(svit, datum) {
  const i = (svit - 1) % SVIT, rad = el('span', 'svitrad'), c = el('canvas'), text = el('span'), dagar = Array.from({ length: SVIT }, (_, k) => dagEfter(datum, k - i)), klara = dagar.map((d, k) => k <= i && blad(d, true)), borta = []; rad.append(c, text); c.style.width = BRED + 'px';
  let tomma = dagar.map((d) => blad(d, false)), x = null, nya = 1, stamplat = stilla ? 1 : 0; rad.bonus = svitledtrad(svit) > 0;
  const plats = (k) => [KANT + k * (B + LUCKA) + B / 2, HOJD / 2], bild = (o, b, a, d, s, alfa = 1) => { o.globalAlpha = alfa; o.drawImage(b, a - (B * s) / 2, d - (H * s) / 2, B * s, H * s); o.globalAlpha = 1; };
  function rita() {
    x ??= duk(c, BRED, HOJD); x.clearRect(0, 0, BRED, HOJD);
    for (let k = 0; k < SVIT; k++) {
      const [a, b] = plats(k), har = klara[k] && !borta[k], q = k === i ? stamplat : 1; if (!har || q < 1) bild(x, tomma[k], a, b, 1, nya);
      if (har && q > 0) { if (q < 1) sken(x, a, b, 22, GULD, 0.8 * Math.sin(Math.PI * q)); bild(x, klara[k], a, b, 1 + 0.24 * (1 - q) ** 2, Math.min(1, q * 2.5)); } // dagens blad stämplas dit
    }
  }
  const loop = (ms, steg) => { const t0 = performance.now(); (function ett(nu) { const k = inom((nu - t0) / ms); steg(k); rita(); if (k < 1 && c.isConnected) requestAnimationFrame(ett); })(t0); };
  rad.sag = (fick) => (text.textContent = rad.bonus ? `${svit} dagar i rad${fick ? ' gav en extra ledtråd' : ''}` : `${SVIT - 1 - i === 1 ? 'En dag' : 'Två dagar'} till i rad ger en extra ledtråd`);
  rad.stampla = () => loop(420, (k) => { stamplat = k; });
  rad.omstart = () => { dagar.forEach((d, k) => { tomma[k] = blad(dagEfter(d, SVIT), false); }); loop(500, (k) => { nya = k; }); }; // tre nya dagar att fylla
  // Bladen i luften. t: ms sedan det första lyfte, mitt: där de möts. Läget räknas ut för vilken tid som helst, så svansen är samma bana lite tidigare.
  rad.flyg = (o, t, mitt) => {
    if (t >= MOTS) return; const r = c.getBoundingClientRect(), dras = (nu) => inom((nu - DRAS) / (MOTS - DRAS)) ** 2, ihop = dras(t);
    const lage = (k, nu) => { const [a, b] = plats(k), l = mjuk((nu - k * EFTER) / LYFT), v = -Math.PI / 2 + ((k - 1) * 2 * Math.PI) / SVIT + 7.6 * inom(nu / MOTS) ** 2.4, R = RADIE * (1 - dras(nu)), p = [r.left + a, r.top + b]; return [p[0] + (mitt[0] + Math.cos(v) * R - p[0]) * l, p[1] + (mitt[1] + Math.sin(v) * R - p[1]) * l, l]; };
    for (let k = 0; k < SVIT; k++) {
      if (t < k * EFTER) continue; if (!borta[k]) { borta[k] = true; klang([[523], [659], [784]][k], 0.035); rita(); }
      o.globalCompositeOperation = 'lighter'; for (let j = 9; j > 0; j--) { const nu = t - j * 20; if (nu > k * EFTER) { const [a, b] = lage(k, nu); sken(o, a, b, 24 * (1 - j / 13), GULD, 0.34 * (1 - j / 10)); } }
      const [a, b, l] = lage(k, t), s = (1 + (STOR / B - 1) * l) * (1 - 0.62 * ihop); sken(o, a, b, B * s * (0.95 + 0.5 * ihop), GULD, 0.45 * l + 0.4 * ihop);
      o.globalCompositeOperation = 'source-over'; o.save(); o.translate(a, b); o.rotate(Math.sin(t / 210 + k * 2) * 0.13 * l); bild(o, klara[k], 0, 0, s, 1 - inom((t - MOTS + 110) / 110)); o.restore();
    }
    o.globalCompositeOperation = 'lighter';
  };
  rita(); return rad;
}
