// Vyer, bottenark och korta meddelanden.
import { $ } from './bas.js';
import { slackEffekter } from './effekter.js';
import { ljudruta } from './ljud.js';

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
  ark.addEventListener('touchstart', (e) => { y0 = ark.scrollTop <= 0 && !e.target.closest('.drag') ? e.touches[0].clientY : null; t0 = Date.now(); dy = 0; }, { passive: true });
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

document.querySelectorAll('.ljudknapp').forEach((k) => { k.onclick = () => oppnaArk(ljudruta()); });
