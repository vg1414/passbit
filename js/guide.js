// Guiden för hemskärmen: fördelarna, stegen och en liten film som ritas direkt på en duk.
import { $, el, knapp } from './bas.js';
import { duk, ritaMarke, ritaMotiv } from './glas.js';
import { stilla } from './effekter.js';
import { stangArk } from './skal.js';

const installerad = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STEG = {
  iphone: ['Öppna sidan i <b>Safari</b> och tryck på <b>Dela</b>, fyrkanten med en pil uppåt. Syns den inte, tryck på <b>⋯</b> först.', 'Leta upp <b>Lägg till på hemskärmen</b>. Du kan behöva svepa uppåt i listan.', 'Tryck på <b>Lägg till</b>.', 'Klart! Öppna Passbit från hemskärmen.'],
  android: ['Öppna sidan i <b>Chrome</b> och tryck på <b>⋮</b> uppe till höger.', 'Välj <b>Lägg till på startskärmen</b> eller <b>Installera app</b>.', 'Tryck på <b>Installera</b>.', 'Klart! Öppna Passbit från startskärmen.'],
  dator: ['<b>Chrome eller Edge:</b> klicka på installationsikonen till höger i adressfältet.', '<b>Safari på Mac:</b> välj <b>Arkiv</b> och sedan <b>Lägg till i Dock</b>.'],
};
const LANGD = [3600, 3600, 3000, 4600]; // hur länge varje steg visas, i ms

let installation = null; // Chrome och Edge låter sidan öppna installationsrutan själv
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installation = e; });

let varv = 0; // ökar när en ny film startar, så att den gamla slutar rita
addEventListener('ark', ({ detail: mall }) => {
  varv++;
  if (mall === 'regler') $('tillHem').hidden = installerad;
  if (mall !== 'hem') return;
  const nu = $('installeraNu'); nu.hidden = !installation;
  nu.onclick = async () => { const i = installation; installation = null; i.prompt(); await i.userChoice; stangArk(); };
  visaEnhet(iphone ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'dator');
});

function visaEnhet(enhet) {
  $('enheter').replaceChildren(...[['iphone', 'iPhone'], ['android', 'Android'], ['dator', 'Dator']].map(([id, namn]) => { const k = knapp(namn, '', () => visaEnhet(id)); k.setAttribute('aria-pressed', id === enhet); return k; }));
  const film = enhet !== 'dator'; $('hemFilm').hidden = !film; $('hemEgen').hidden = enhet !== 'iphone'; varv++;
  const rader = STEG[enhet].map((t, i) => { const li = el('li'), r = film ? knapp('', '', () => hoppa(i)) : el('span'); r.innerHTML = t; li.append(r); return li; });
  $('hemSteg').className = 'regler' + (film ? ' filmsteg' : ''); $('hemSteg').replaceChildren(...rader);
  const hoppa = film ? spelaFilm(enhet, (n) => rader.forEach((r, i) => r.classList.toggle('nu', i === n))) : null;
}

function spelaFilm(enhet, visaSteg) {
  const min = varv, c = $('hemFilm'), W = c.clientWidth, H = c.clientHeight, ctx = duk(c, W, H), hel = LANGD.reduce((a, b) => a + b);
  let tid = 0, forra = performance.now(), paus = false, steg = -1;
  const start = (n) => LANGD.slice(0, n).reduce((a, b) => a + b, 0);
  function bild(nu) {
    if (varv !== min || !c.isConnected || $('ark').hidden) return;
    if (!paus && !stilla) tid = (tid + Math.min(100, nu - forra)) % hel; forra = nu;
    let n = 0; while (tid >= start(n + 1)) n++;
    if (n !== steg) { steg = n; visaSteg(n); }
    ctx.clearRect(0, 0, W, H); ctx.save(); ritaScen(ctx, W, H, enhet, n, (tid - start(n)) / LANGD[n]); ctx.restore();
    if (paus) { ctx.fillStyle = 'rgba(12,19,18,.55)'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#eef2ec'; ctx.beginPath(); ctx.moveTo(W / 2 - 8, H / 2 - 13); ctx.lineTo(W / 2 + 14, H / 2); ctx.lineTo(W / 2 - 8, H / 2 + 13); ctx.fill(); }
    if (!stilla) requestAnimationFrame(bild);
  }
  // Med minskade rörelser i mobilen står filmen still och byter bild när man trycker på ett steg.
  const hoppa = (n) => { tid = start(n) + (stilla ? LANGD[n] * 0.62 : 0); paus = false; if (stilla) bild(performance.now()); };
  c.onclick = () => { if (!stilla) paus = !paus; };
  hoppa(0); if (!stilla) requestAnimationFrame(bild);
  return hoppa;
}

// ---------- Bilderna ----------
const mjuk = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, del = (t, a, b) => mjuk((t - a) / (b - a));
const TYP = 'system-ui, -apple-system, sans-serif', B = 150, HO = 300; // skärmens mått i filmens egna enheter
function ruta(x, a, b, w, h, r, farg) { x.fillStyle = farg; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }
function text(x, t, a, b, px, farg, vikt = 500, var_ = 'left') { x.font = `${vikt} ${px}px ${TYP}`; x.textAlign = var_; x.textBaseline = 'middle'; x.fillStyle = farg; x.fillText(t, a, b); }
function linje(x, farg, bredd, ...delar) { x.strokeStyle = farg; x.lineWidth = bredd; x.lineCap = x.lineJoin = 'round'; for (const d of delar) { x.beginPath(); d.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } }
function dela(x, a, b, farg) { linje(x, farg, 1.5, [[a - 3, b - 1.5], [a - 5.5, b - 1.5], [a - 5.5, b + 7], [a + 5.5, b + 7], [a + 5.5, b - 1.5], [a + 3, b - 1.5]], [[a, b + 2.5], [a, b - 7]], [[a - 3, b - 4], [a, b - 7], [a + 3, b - 4]]); }
function prickar(x, a, b, farg) { x.fillStyle = farg; for (const d of [-4.5, 0, 4.5]) { x.beginPath(); x.arc(a, b + d, 1.5, 0, 7); x.fill(); } }
function ikon(x, a, b, s) {
  x.save(); x.beginPath(); x.roundRect(a, b, s, s, s * 0.23); x.clip();
  const g = x.createRadialGradient(a + s / 2, b + s * 0.42, 0, a + s / 2, b + s / 2, s * 0.72); g.addColorStop(0, '#2f4a43'); g.addColorStop(1, '#0c1312'); x.fillStyle = g; x.fillRect(a, b, s, s);
  x.translate(a + s * 0.2, b + s * 0.2); ritaMarke(x, s * 0.6); x.restore();
}
function appen(x, hojd) { // spelets startsida i miniatyr
  const g = x.createLinearGradient(0, 0, 0, hojd); g.addColorStop(0, '#24403a'); g.addColorStop(0.7, '#111a18'); x.fillStyle = g; x.fillRect(0, 0, B, hojd);
  x.save(); x.translate(10, 26); ritaMotiv(x, B - 20, 104); x.restore();
  text(x, 'Passbit', 12, 150, 20, '#eef2ec', 680); ruta(x, 12, 172, B - 24, 22, 7, '#bad65c'); ruta(x, 12, 200, B - 24, 22, 7, '#f0ce8e');
}
function finger(x, fran, till, t) { // glider till målet, trycker, och en ring sprids
  const k = del(t, 0.12, 0.55), a = fran[0] + (till[0] - fran[0]) * k, b = fran[1] + (till[1] - fran[1]) * k, tryck = del(t, 0.6, 0.68) * (1 - del(t, 0.72, 0.8)), ring = (t - 0.66) / 0.26;
  if (ring > 0 && ring < 1) { x.strokeStyle = `rgba(186,214,92,${1 - ring})`; x.lineWidth = 2.5; x.beginPath(); x.arc(till[0], till[1], 9 + 17 * ring, 0, 7); x.stroke(); }
  x.globalAlpha = del(t, 0.04, 0.14) * (1 - del(t, 0.9, 1)); x.fillStyle = 'rgba(255,255,255,.62)'; x.strokeStyle = 'rgba(12,19,18,.55)'; x.lineWidth = 1.2; x.beginPath(); x.arc(a, b, 10.5 - 2.5 * tryck, 0, 7); x.fill(); x.stroke(); x.globalAlpha = 1;
}
function menyrad(x, a, y, w, t, vald, plus) {
  if (vald) ruta(x, a, y, w, 25, 7, `rgba(120,170,30,${0.3 * vald})`);
  let px = 9; const plats = w - (plus ? 34 : 14); x.font = `${plus ? 640 : 450} ${px}px ${TYP}`; px = Math.min(px, (px * plats) / x.measureText(t).width); // texten får aldrig nå ikonen
  text(x, t, a + 9, y + 13, px, '#1b2421', plus ? 640 : 450);
  if (plus) { linje(x, '#1b2421', 1.2, [[a + w - 17, y + 13], [a + w - 9, y + 13]], [[a + w - 13, y + 9], [a + w - 13, y + 17]]); x.beginPath(); x.roundRect(a + w - 19.5, y + 6.5, 13, 13, 3); x.stroke(); }
}
function hemskarm(x, t) {
  const g = x.createLinearGradient(0, 0, B, HO); g.addColorStop(0, '#5d8f94'); g.addColorStop(0.55, '#37605f'); g.addColorStop(1, '#203b40'); x.fillStyle = g; x.fillRect(0, 0, B, HO);
  for (let i = 0; i < 9; i++) ruta(x, 15 + (i % 4) * 32, 34 + Math.floor(i / 4) * 40, 24, 24, 6, 'rgba(255,255,255,.2)');
  for (let i = 0; i < 4; i++) ruta(x, 15 + i * 32, HO - 38, 24, 24, 6, 'rgba(255,255,255,.26)');
  const k = del(t, 0.03, 0.14), s = 24 * (k + 0.22 * Math.sin(k * Math.PI)), a = 59, b = 126; // nionde platsen är tagen, ikonen landar på den tionde
  const sken = x.createRadialGradient(a, b, 0, a, b, 34); sken.addColorStop(0, `rgba(210,235,120,${0.55 * k * (1 - del(t, 0.3, 0.5))})`); sken.addColorStop(1, 'rgba(210,235,120,0)'); x.fillStyle = sken; x.fillRect(a - 34, b - 34, 68, 68);
  if (s > 1) ikon(x, a - s / 2, b - s / 2, s); x.globalAlpha = k; text(x, 'Passbit', a, b + 19, 7, '#fff', 560, 'center'); x.globalAlpha = 1;
  return [a, b];
}
function ritaScen(x, W, H, enhet, n, t) {
  const s = (H - 16) / (HO + 12), ios = enhet === 'iphone';
  x.translate(W / 2 - (B * s) / 2, 8 + 6 * s); x.scale(s, s);
  x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40; x.shadowOffsetY = 14; ruta(x, -6, -6, B + 12, HO + 12, 27, '#050908'); x.restore();
  x.strokeStyle = 'rgba(226,240,232,.3)'; x.lineWidth = 1; x.beginPath(); x.roundRect(-6, -6, B + 12, HO + 12, 27); x.stroke();
  x.save(); x.beginPath(); x.roundRect(0, 0, B, HO, 21); x.clip();
  if (n === 3) {
    const [a, b] = hemskarm(x, t), upp = del(t, 0.62, 0.74); // appen växer fram ur ikonen, utan adressfält
    if (upp > 0) { x.save(); x.globalAlpha = Math.min(1, upp * 2); x.translate(a * (1 - upp), b * (1 - upp)); x.scale(Math.max(0.01, upp), Math.max(0.01, upp)); x.beginPath(); x.roundRect(0, 0, B, HO, 21); x.clip(); appen(x, HO); x.restore(); }
    if (t < 0.62) finger(x, [110, 230], [a, b], t / 0.66 + 0.02);
    x.restore(); return;
  }
  appen(x, HO);
  const mork = '#1b2421', ljus = '#eef2ec', mal = ios ? [B / 2, HO - 15] : [B - 13, 17];
  if (ios) { ruta(x, 0, HO - 58, B, 58, 0, ljus); ruta(x, 10, HO - 53, B - 20, 20, 7, '#fff'); text(x, 'vg1414.github.io', B / 2, HO - 43, 8, mork, 500, 'center'); linje(x, '#7d8a84', 1.5, [[21, HO - 20], [16, HO - 15], [21, HO - 10]], [[41, HO - 20], [46, HO - 15], [41, HO - 10]]); dela(x, ...mal, '#2b6fd6'); linje(x, '#7d8a84', 1.3, [[101, HO - 20], [101, HO - 10], [111, HO - 10], [111, HO - 20], [101, HO - 20]]); linje(x, '#7d8a84', 1.3, [[127, HO - 20], [137, HO - 20], [137, HO - 10], [127, HO - 10], [127, HO - 20]]); } else { ruta(x, 0, 0, B, 34, 0, ljus); ruta(x, 9, 8, B - 34, 18, 9, '#fff'); text(x, 'vg1414.github.io', 17, 17.5, 8, mork); prickar(x, ...mal, mork); }
  if (n === 0) {
    const puls = 0.5 + 0.5 * Math.sin(t * 24); x.strokeStyle = `rgba(120,170,30,${0.35 + 0.5 * puls})`; x.lineWidth = 2; x.beginPath(); x.arc(...mal, 12 + 1.5 * puls, 0, 7); x.stroke();
    finger(x, [B * 0.62, 190], mal, t);
  }
  if (n === 1) {
    const in_ = del(t, 0, 0.13), vald = del(t, 0.6, 0.68); x.fillStyle = `rgba(8,12,11,${0.4 * in_})`; x.fillRect(0, 0, B, HO);
    if (ios) {
      const y = HO - 178 * in_; ruta(x, 0, y, B, 200, 14, ljus); ikon(x, 12, y + 12, 24); text(x, 'Passbit', 43, y + 24, 10, mork, 640);
      ruta(x, 10, y + 48, B - 20, 112, 9, '#fff'); ['Kopiera', 'Lägg till bokmärke', 'Lägg till på hemskärmen', 'Skriv ut'].forEach((r, i) => menyrad(x, 12, y + 50 + i * 27, B - 24, r, i === 2 ? vald : 0, i === 2));
      finger(x, [B * 0.7, HO - 20], [B - 25, HO - 178 + 117], t);
    } else {
      x.save(); x.globalAlpha = in_; x.translate(B - 6, 8); x.scale(0.8 + 0.2 * in_, 0.8 + 0.2 * in_); ruta(x, -130, 0, 130, 122, 9, '#fff'); ['Ny flik', 'Historik', 'Lägg till på startskärm', 'Hitta på sidan'].forEach((r, i) => menyrad(x, -127, 6 + i * 28, 124, r, i === 2 ? vald : 0, i === 2)); x.restore();
      finger(x, [B - 20, 170], [B - 22, 83], t);
    }
  }
  if (n === 2) {
    const in_ = del(t, 0, 0.13); x.fillStyle = `rgba(8,12,11,${0.4 * in_})`; x.fillRect(0, 0, B, HO); x.save();
    if (ios) {
      x.translate(0, (1 - in_) * 200); ruta(x, 0, 96, B, 220, 14, ljus); text(x, 'Avbryt', 11, 113, 8.5, '#66736d'); ruta(x, B - 53, 103, 44, 20, 10, '#2b6fd6'); text(x, 'Lägg till', B - 31, 113.5, 8.5, '#fff', 640, 'center');
      ruta(x, 10, 136, B - 20, 46, 9, '#fff'); ikon(x, 17, 143, 32); text(x, 'Passbit', 58, 159, 11, mork, 600); x.restore(); finger(x, [70, 250], [B - 31, 113], t);
    } else {
      x.globalAlpha = in_; ruta(x, 11, 104, B - 22, 104, 14, ljus); text(x, 'Installera app', 22, 121, 10, mork, 640); ikon(x, 22, 134, 30); text(x, 'Passbit', 60, 149, 11, mork, 600); text(x, 'Avbryt', 52, 191, 8.5, '#66736d', 500, 'center'); ruta(x, B - 72, 180, 52, 21, 10, '#3d7a34'); text(x, 'Installera', B - 46, 191, 8.5, '#fff', 640, 'center'); x.restore(); finger(x, [50, 260], [B - 46, 191], t);
    }
  }
  x.restore();
}
