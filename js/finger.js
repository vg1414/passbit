// Fingret på knappar och sidor: tryck som mobilen tappar räddas, och ett svep från vänsterkanten backar.
import { $ } from './bas.js';
import { stilla } from './effekter.js';
import { paBit } from './spel.js';

// ---------- Tryck ----------
// Glider fingret lite, eller är skärmen upptagen med en tung animation, skickar mobilen ibland inget klick. Kommer det inte strax efter att fingret släppts på knappen klickar vi själva.
const GLID = 24, LANGE = 700, VANTA = 120; let ned = null, vantar = null, raddad = null;
addEventListener('pointerdown', (e) => {
  raddad = null; const k = e.pointerType === 'touch' && e.isPrimary && document.elementFromPoint(e.clientX, e.clientY)?.closest('button'); ned = k ? { k, x: e.clientX, y: e.clientY, tid: e.timeStamp } : null;
}, true);
addEventListener('pointercancel', () => { ned = null; }, true); // sidan skrollades i stället
addEventListener('pointerup', (e) => {
  const n = ned; ned = null; if (!n || svep || !e.isPrimary || Math.hypot(e.clientX - n.x, e.clientY - n.y) > GLID || e.timeStamp - n.tid > LANGE) return;
  vantar = n.k; setTimeout(() => { if (vantar !== n.k) return; vantar = null; if (n.k.disabled || !n.k.getClientRects().length) return; raddad = n.k; n.k.click(); }, VANTA);
}, true);
addEventListener('click', (e) => {
  if (!e.isTrusted) return; vantar = null;
  if (raddad && e.target.closest?.('button') === raddad) { e.stopImmediatePropagation(); e.preventDefault(); } // mobilens eget klick kom till slut, men trycket är redan gjort
  raddad = null;
}, true);

// ---------- Svep bakåt ----------
// Sidan följer fingret och den förra ligger under. Släpper man långt ut eller snabbt trycks sidans egen tillbakapil, så att allt blir som vanligt.
const KANT = 32, forra = {}; let svep = null, start = null;
addEventListener('vy', ({ detail: vy }) => { if (vy !== 'spel') forra.spel = vy; if (vy === 'start' || vy === 'sjalv') forra.topp = vy; });
const synlig = () => [...document.querySelectorAll('.vy')].find((v) => !v.hidden), pilen = (v) => v?.querySelector('header button[aria-label=Tillbaka], .topp button[aria-label=Tillbaka]');
const skrollad = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (n.scrollLeft > 0) return true; return false; };
addEventListener('touchstart', (e) => {
  start = null; if (svep || e.touches.length > 1) return; const { clientX: x, clientY: y, target } = e.touches[0], vy = synlig(), pil = pilen(vy); if (x > KANT || !pil || !$('ark').hidden || !$('varldsbyte').hidden || skrollad(target) || (vy.id === 'spel' && paBit(x, y))) return;
  start = { x, y, vy, pil, under: $(forra[vy.id] || pil.dataset.till) };
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!start || svep?.slapp) return; const { clientX, clientY } = e.touches[0], dx = clientX - start.x, dy = clientY - start.y;
  if (!svep) { if (e.touches.length > 1 || Math.abs(dy) > 10 && Math.abs(dy) > dx) { start = null; return; } if (dx < 9) return; svep = { ...start, bredd: innerWidth, spar: [] }; ned = null; svep.vy.classList.add('sveps'); svep.under?.classList.add('under'); if (svep.under) svep.under.hidden = false; }
  if (e.cancelable) e.preventDefault(); svep.spar.push([clientX, e.timeStamp]); if (svep.spar.length > 5) svep.spar.shift(); lagg(Math.max(0, dx));
}, { passive: false });
function lagg(dx) { const k = Math.min(1, dx / svep.bredd); svep.dx = dx; svep.vy.style.transform = `translateX(${dx}px)`; if (svep.under) { svep.under.style.transform = `translateX(${-26 * (1 - k)}%)`; svep.under.style.opacity = 0.45 + 0.55 * k; } }
function slapp(avbruten) {
  start = null; if (!svep || svep.slapp) return; const s = svep, [a, b] = [s.spar[0], s.spar.at(-1)], fart = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0, bort = !avbruten && fart > -0.1 && s.dx + fart * 200 > s.bredd * 0.42; s.slapp = true; // dit sidan skulle ha glidit av farten
  const klart = () => { if (bort) s.pil.click(); for (const v of [s.vy, s.under]) if (v) { v.classList.remove('sveps', 'under', 'glider'); v.style.transform = v.style.opacity = ''; } if (!bort && s.under) s.under.hidden = true; svep = null; };
  if (stilla) return klart(); for (const v of [s.vy, s.under]) v?.classList.add('glider'); s.vy.offsetWidth; lagg(bort ? s.bredd : 0); setTimeout(klart, 230);
}
addEventListener('touchend', () => slapp(false)); addEventListener('touchcancel', () => slapp(true));
