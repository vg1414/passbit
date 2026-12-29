// En intjänad ledtråd i segerrutan: sju lampor, en för varje plats. Ljus ur bitarna samlas till en lampa ovanför brädet, den tänds och flyger ner till sin plats.
// Allt räknas ut ur tiden. Lampan ritas en gång och återanvänds som bild, så att varje bildruta är billig.
import { el } from './bas.js';
import { duk } from './glas.js';
import { scen, splitter, stilla } from './effekter.js';
import { klang } from './ljud.js';
import { GULD, inom, mjuk, sken } from './minuten.js';
import { TAK } from './resa.js';
import { MOTS } from './svit.js';

const GLAS = 'M8.5 14.5a6 6 0 1 1 7 0c-.7.6-1 1.3-1 2.5h-5c0-1.200-.3-1.900-1-2.500z', RAD = 24, LUFT = 8, BRED = RAD * TAK + 2 * LUFT, HOJD = 44, PX = 192, bilder = {};
const EMELLAN = 480, TAND = 760, FLYG = 1150, LANDAR = 1900, SLUT = 2500; // när varje lampa börjar, tänds, lyfter, landar och har lagt sig
const BLADEN = 550; // när kalenderbladen lyfter, räknat från lampan innan. Då har dagens blad stämplats dit
function lampa(tand) { // 24 rutor bred, som ikonen på knappen
  if (bilder[tand]) return bilder[tand]; const c = (bilder[tand] = document.createElement('canvas')), glas = new Path2D(GLAS); c.width = c.height = PX; const x = c.getContext('2d'); x.scale(PX / 24, PX / 24); x.lineCap = x.lineJoin = 'round';
  if (tand) { const g = x.createRadialGradient(12, 9.6, 0.4, 12, 9.6, 7.6); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.35, '#ffeda6'); g.addColorStop(0.75, '#ffcf5c'); g.addColorStop(1, '#ee9f2e'); x.fillStyle = g; } else x.fillStyle = 'rgba(236,244,240,.07)';
  x.fill(glas); x.strokeStyle = tand ? 'rgba(255,246,214,.95)' : 'rgba(236,244,240,.34)'; x.lineWidth = tand ? 0.7 : 1; x.stroke(glas);
  if (tand) { x.strokeStyle = 'rgba(196,108,16,.8)'; x.lineWidth = 0.75; x.stroke(new Path2D('M10.700 16.600v-4.200l-1.200-2 1.700.9.800-1.500.800 1.500 1.700-.9-1.200 2v4.200')); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 0.9; x.stroke(new Path2D('M7.900 8.600a4.400 4.400 0 0 1 2.300-2.700')); } // glödtråden och glansen
  x.strokeStyle = tand ? '#dfe6e2' : 'rgba(236,244,240,.34)'; x.lineWidth = 1.3; x.stroke(new Path2D('M9.800 18.700h4.400M10.500 20.800h3')); return c;
}
const rita = (x, tand, a, b, s) => x.drawImage(lampa(tand), a - s / 2, b - s * 0.52, s, s);

// fore och antal: hur många man hade och har. Raden visar slutläget direkt om man har valt mindre rörelse.
// svit: raden med kalenderblad (js/svit.js) när det är dagens bana. Tredje dagen blir bladen den sista lampan.
export function lamprad(fore, antal, svit) {
  const nya = antal - fore, rad = el('p', 'tjanad'), c = el('canvas'), text = el('b', '', nya ? `+${nya} ledtråd${nya > 1 ? 'ar' : ''}` : `Du har redan ${antal}`); rad.append(c, text); if (svit) rad.append(svit); c.style.width = BRED + 'px'; let tanda = stilla ? antal : fore, x = null, t0 = 0;
  rad.setAttribute('role', 'img'); rad.setAttribute('aria-label', nya ? `${text.textContent}. Du har ${antal} av ${TAK}.` : `Du har redan ${antal} ledtrådar, fler får inte plats.`); if (svit) rad.setAttribute('aria-label', `${rad.getAttribute('aria-label')} ${svit.sag(nya > 0)}.`); rad.classList.toggle('vantar', nya > 0 && !stilla); rad.dataset.tanda = tanda;
  const plats = (i) => [LUFT + (i + 0.5) * RAD, HOJD / 2];
  function ritaRad(puls = () => 0) {
    x ??= duk(c, BRED, HOJD); x.clearRect(0, 0, BRED, HOJD);
    for (let i = 0; i < TAK; i++) { const [a, b] = plats(i), p = puls(i); if (i < tanda) sken(x, a, b - 2, 17, GULD, 0.3 + 0.5 * p); rita(x, i < tanda, a, b, 28 * (1 + 0.2 * p)); }
  }
  ritaRad();
  // punkter(): mitten av varje ruta på brädet, i skärmens mått, eller null när man har lämnat banan. Läses hela tiden, för brädet krymper när segerrutan kommer fram.
  rad.flyg = (punkter, vanta) => {
    if (stilla) return; if (svit) setTimeout(svit.stampla, vanta);
    if (!nya) { setTimeout(() => { t0 = performance.now(); (function ett(nu) { const t = nu - t0; ritaRad((i) => Math.sin(Math.PI * inom((t - i * 110) / 420))); if (t < 1000 && c.isConnected) requestAnimationFrame(ett); })(t0); }, vanta); return; } // fullt: ett sken går genom raden
    const landat = [], blad = svit?.bonus ? nya - 1 : -1, lyfter = blad * EMELLAN + BLADEN, borjar = (n) => (n === blad ? lyfter + MOTS - TAND : n * EMELLAN); let motts = false; setTimeout(() => { // blad: lampan som kalenderbladen blir. Den tänds när de möts
      if (!c.isConnected || !punkter()) return;
      scen(borjar(nya - 1) + SLUT, (e, t) => {
        const p = punkter(); if (!p?.length || !c.isConnected) return; const o = c.getBoundingClientRect(); if (!o.width) return;
        const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), mitt = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; e.globalCompositeOperation = 'lighter';
        for (let n = 0; n < nya; n++) {
          const u = t - borjar(n), sida = blad < 0 && nya > 1 ? (n * 2 - 1) * 46 : 0, a = [mitt[0] + sida, mitt[1]], i = fore + n, [px, py] = plats(i), m = [o.left + px, o.top + py]; if (n === blad && t > lyfter) svit.flyg(e, t - lyfter, a); if (u <= 0) continue;
          if (u >= LANDAR) {
            if (!landat[n]) { landat[n] = performance.now(); tanda = i + 1; rad.dataset.tanda = tanda; if (tanda === antal) rad.classList.remove('vantar'); if (n === blad) svit.omstart(); klang(n ? [880, 1319] : [784, 1175], 0.06); splitter(m[0], m[1], 3, 12); }
            const q = inom((u - LANDAR) / (SLUT - LANDAR)); if (q < 1) { sken(e, ...m, 26 + 40 * q, GULD, 0.9 * (1 - q)); e.strokeStyle = `rgba(${GULD},${0.8 * (1 - q)})`; e.lineWidth = 2.5 * (1 - q); e.beginPath(); e.arc(...m, 10 + 26 * (1 - (1 - q) ** 3), 0, 7); e.stroke(); } continue;
          }
          if (n === blad) { if (u >= TAND && !motts) { motts = true; klang([784, 1047, 1319], 0.06); splitter(...a, 3, 18); } const q = inom((u - TAND) / 520); if (q > 0 && q < 1) { e.strokeStyle = `rgba(${GULD},${0.75 * (1 - q)})`; e.lineWidth = 5 * (1 - q); e.beginPath(); e.arc(...a, 24 + 92 * (1 - (1 - q) ** 3), 0, 7); e.stroke(); } } // bladen möts: en ring av ljus
          else { const steg = Math.max(1, Math.ceil(p.length / 16)); for (let j = n % steg; j < p.length; j += steg) { // ljuset ur bitarna virvlar in mot mitten
            const k = inom((u - (j / p.length) * 260) / 520); if (!k || k >= 1) continue; const h = k * k * (3 - 2 * k), v = Math.sin(Math.PI * h) * 26 * (j % 2 ? 1 : -1), dx = a[0] - p[j][0], dy = a[1] - p[j][1], l = Math.hypot(dx, dy) || 1; sken(e, p[j][0] + dx * h - (dy / l) * v, p[j][1] + dy * h + (dx / l) * v, 15 - 5 * k, GULD, 0.7 * Math.min(1, k * 5)); } }
          const f = mjuk(inom((u - FLYG) / (LANDAR - FLYG))), bage = m[0] < mitt[0] ? 1 : -1, vid = (w) => [a[0] + (m[0] - a[0]) * w + Math.sin(Math.PI * w) * 54 * bage, a[1] - 16 * Math.sin(Math.PI * Math.min(1, w * 2.5)) + (m[1] - a[1]) * w];
          if (f > 0) for (let j = 14; j > 0; j--) { const w = f - j * 0.022; if (w > 0) sken(e, ...vid(w), 17 * (1 - j / 18), GULD, 0.42 * (1 - j / 15)); } // svansen
          const vaxer = inom((u - 330) / 480), stor = 76 * (1 - (1 - vaxer) ** 3) * (1 + 0.14 * Math.sin(Math.PI * inom((u - TAND) / 260))), s = stor + (28 - stor) * f, [bx, by] = vid(f), ljus = inom((u - TAND) / 160), blixt = 1 - inom((u - TAND) / 420);
          if (!vaxer) continue; if (ljus) { sken(e, bx, by, s * 1.15, GULD, 0.6); if (blixt > 0) sken(e, bx, by, s * (1.2 + 1.3 * (1 - blixt)), '255,246,214', 0.85 * blixt); }
          e.globalCompositeOperation = 'source-over'; e.globalAlpha = Math.min(1, vaxer * 3); if (ljus < 1) { e.fillStyle = 'rgba(20,30,26,.5)'; rita(e, false, bx, by, s); } e.globalAlpha = ljus; if (ljus) rita(e, true, bx, by, s); e.globalAlpha = 1; e.globalCompositeOperation = 'lighter';
        }
        if (landat.length) ritaRad((i) => { const l = landat[i - fore]; return l ? Math.sin(Math.PI * inom((performance.now() - l) / 480)) : 0; });
      });
    }, vanta);
  };
  return rad;
}
