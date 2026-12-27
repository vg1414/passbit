// Vyer, bottenark, korta meddelanden och ljudet.
import { $, minne } from './bas.js';
import { slackEffekter } from './effekter.js';

export function visa(vy) {
  document.activeElement?.blur?.(); scrollTo(0, 0); stangArk(); slackEffekter();
  document.querySelectorAll('.vy').forEach((v) => { v.hidden = v.id !== vy; });
  dispatchEvent(new CustomEvent('vy', { detail: vy }));
}
let notisTid;
export function notis(text) {
  $('notis').textContent = text; $('notis').classList.add('syns');
  clearTimeout(notisTid); notisTid = setTimeout(() => $('notis').classList.remove('syns'), 2800);
}
export function oppnaArk(innehall) {
  $('arkInnehall').replaceChildren(typeof innehall === 'string' ? $('t-' + innehall).content.cloneNode(true) : innehall);
  $('ark').style.transform = ''; $('ark').hidden = $('skugga').hidden = false; $('ark').scrollTop = 0;
  dispatchEvent(new CustomEvent('ark', { detail: innehall })); // guiden fyller sin egen ruta
}
export function stangArk() { $('ark').hidden = $('skugga').hidden = true; }
{ // Svep ner för att stänga: arket följer fingret, långt eller snabbt drag stänger.
  const ark = $('ark'); let y0 = null, t0, dy = 0;
  ark.addEventListener('touchstart', (e) => { y0 = ark.scrollTop <= 0 ? e.touches[0].clientY : null; t0 = Date.now(); dy = 0; }, { passive: true });
  ark.addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { e.preventDefault(); ark.classList.add('drar'); ark.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  const slut = () => {
    if (y0 === null) return;
    y0 = null; ark.classList.remove('drar');
    if (dy > 110 || (dy > 30 && dy / (Date.now() - t0) > 0.5)) { ark.style.transform = 'translateY(100%)'; setTimeout(stangArk, 220); } else ark.style.transform = '';
  };
  ark.addEventListener('touchend', slut); ark.addEventListener('touchcancel', slut);
  $('skugga').addEventListener('click', stangArk);
  $('skugga').addEventListener('touchmove', (e) => { e.preventDefault(); stangArk(); }, { passive: false });
}

let ljudPa = minne.las('ljud') ?? true, ac;
function ritaLjud() { $('ljud').setAttribute('aria-pressed', ljudPa); $('ljud').setAttribute('aria-label', ljudPa ? 'Stäng av ljudet' : 'Slå på ljudet'); $('ljud').querySelector('use').setAttribute('href', ljudPa ? '#i-ljud' : '#i-tyst'); }
$('ljud').onclick = () => { ljudPa = !ljudPa; minne.spara('ljud', ljudPa); ritaLjud(); klang([660]); };
ritaLjud();
export function klang(toner, styrka = 0.06) {
  if (!ljudPa) return;
  try {
    ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    toner.forEach((hz, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.08;
      o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(styrka, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.4);
    });
  } catch { /* ljud är aldrig nödvändigt */ }
}
