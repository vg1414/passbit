// Musik och ljudeffekter, var sin volym. Allt går genom Web Audio: på iPhone går volymen bara att ändra så, och den som redan
// lyssnar på något får fortsätta med det. Ljuden är inspelade och ligger i mappen ljud (källor i ljud/KALLOR.md).
import { el, minne } from './bas.js';

// ton: så många halvtoner från C-dur ligger låten. Effekterna flyttas lika mycket, så att de alltid klingar ihop med musiken.
export const LATAR = [{ fil: 'musik-1', ton: 2 }, { fil: 'musik-3', ton: 0 }, { fil: 'musik-4', ton: 1 }, { fil: 'musik-2', ton: 5 }];
const TONER = { 60: 'c4', 67: 'g4', 74: 'd5' }, SKALA = [0, 2, 4, 7, 9], PAUS = 2.5, HOGST = { musik: 2, effekter: 4 };

const gammal = minne.las('ljud') === false ? 0 : null; // den som hade stängt av ljudet förut ska inte mötas av musik
const volym = { musik: gammal ?? 50, effekter: gammal ?? 50, ...minne.las('volym') };
const styrkan = (vad) => (volym[vad] / 100) ** 2 * HOGST[vad]; // örat hör skillnader i kvadrat, då känns reglaget jämnt
let ac, buss = {}, prov = {}, lat = null, nasta = Math.floor(Math.random() * 97), hamtar = false, sen = 0, forsok = 0;

const hamta = async (fil, i = ac) => i.decodeAudioData(await (await fetch(`ljud/${fil}.mp3`)).arrayBuffer());
function vakna() { // webbläsaren släpper bara fram ljud efter ett tryck
  if (!volym.musik && !volym.effekter) return;
  try {
    if (!ac) {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // iPhone: blandas med annat som spelas och tystnar med ljudknappen på sidan
      ac = new AudioContext();
      for (const vad of ['musik', 'effekter']) { buss[vad] = ac.createGain(); buss[vad].gain.value = styrkan(vad); buss[vad].connect(ac.destination); }
      for (const namn of [...Object.values(TONER), 'tapp']) hamta(namn).then((b) => { const d = b.getChannelData(0); prov[namn] = { b, fran: Math.max(0, d.findIndex((v) => Math.abs(v) > 0.02) / b.sampleRate - 0.004) }; }).catch(() => {}); // mp3 börjar med en kort tystnad, den hoppar vi över
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume();
    spelaLat();
  } catch { /* ljud är aldrig nödvändigt */ }
}
for (const h of ['pointerup', 'click', 'keydown']) addEventListener(h, vakna, true);
// När appen göms tonas ljudet ner innan det pausas. Stryps det mitt i en ton hörs ett knäpp eller en ton som hänger kvar. Nedtoningen sköts av ljudtråden, så den blir klar även om sidan fryses.
let somnar;
function tona(till, tid) { for (const vad in buss) { const g = buss[vad].gain, t = ac.currentTime, nu = g.value; g.cancelScheduledValues(t); g.setValueAtTime(nu, t); g.linearRampToValueAtTime(till(vad), t + tid); } }
document.addEventListener('visibilitychange', () => {
  if (!ac) return; clearTimeout(somnar);
  if (!document.hidden) { tona(styrkan, 0.4); vakna(); return; }
  tona(() => 0, 0.06); somnar = setTimeout(() => ac.suspend().then(() => { if (!document.hidden) vakna(); }).catch(() => {}), 200); // hann man tillbaka under tiden ska ljudet i gång igen
});

async function spelaLat() { // en låt i taget ligger i minnet. De turas om, med en kort paus mellan.
  if (lat || hamtar || pausad || !volym.musik || !LATAR.length || performance.now() < forsok) return;
  hamtar = true; const l = LATAR[nasta % LATAR.length];
  try {
    const b = await hamta(l.fil, new OfflineAudioContext(2, 1, 24000)); nasta++; // 24 kHz räcker för ett mjukt piano och halverar minnet
    if (pausad) lat = { b, ton: l.ton, fran: 0 }; else borja(b, l.ton, 0, 3); // hann man pausa medan låten hämtades väntar den
  } catch { forsok = performance.now() + 30000; } // inget nät: försök igen vid ett tryck om en stund
  hamtar = false;
}

function borja(b, ton, fran, in_) { // fran: sekunder in i låten
  const n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.05; n.buffer = b; n.connect(g).connect(buss.musik); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + in_); n.start(t, fran);
  lat = { n, g, b, ton, fran, t }; n.onended = () => { g.disconnect(); if (lat?.n !== n) return; lat = null; setTimeout(() => { if (ac.state === 'running') spelaLat(); }, PAUS * 1000); };
}
// Pausar man spelet tonas musiken bort, och sedan fortsätter samma låt där den var. En ljudkälla går inte att pausa, så den stoppas och en ny börjar på samma ställe.
let pausad = false;
export function pausaMusik(pa) {
  if (pa === pausad) return; pausad = pa; if (!ac) return;
  if (pa) { if (!lat) return; const { n, g, b, ton, fran, t } = lat, nu = ac.currentTime, v = g.gain.value; lat = { b, ton, fran: fran + Math.max(0, nu - t) }; g.gain.cancelScheduledValues(nu); g.gain.setValueAtTime(v, nu); g.gain.linearRampToValueAtTime(0, nu + 0.7); n.stop(nu + 0.75); return; }
  const l = lat; lat = null; if (l && volym.musik && l.fran < l.b.duration - 1) borja(l.b, l.ton, l.fran, 1.2); else if (ac.state === 'running') spelaLat();
}

// En ton mellan två toner i låtens skala blir den närmaste i skalan. Spelas en oktav under det angivna, det är mjukare för örat.
export function stam(hz, ton = lat?.ton ?? 0) {
  let m = Math.round(57 + 12 * Math.log2(hz / 440)); while (m < 48) m += 12; // lägre än så hörs inte i en mobil
  const i = ((m % 12) + 12) % 12, s = [...SKALA, 12].reduce((a, q) => (Math.abs(q - i) < Math.abs(a - i) ? q : a));
  return m - i + s + ton;
}
export function klang(toner, styrka = 0.06) {
  if (!volym.effekter || !ac || ac.state !== 'running') return;
  styrka *= 0.6 / toner.length ** 0.3; // tonerna klingar över varandra: ju fler, desto svagare var och en, så att en seger inte överröstar musiken
  let forra; toner.forEach((hz, i) => {
    const m = stam(hz); if (m === forra) return; forra = m;
    const bas = Object.keys(TONER).reduce((a, q) => (Math.abs(q - m) < Math.abs(a - m) ? q : a)); ljud(TONER[bas], 2 ** ((m - bas) / 12), styrka, i * 0.085);
  });
}
export function tapp(hojd = 1, styrka = 0.05) { if (volym.effekter && ac?.state === 'running') ljud('tapp', hojd * (0.97 + Math.random() * 0.06), styrka); } // aldrig exakt likadant två gånger
function ljud(namn, fart, styrka, om = 0) {
  const p = prov[namn]; if (!p) return;
  const n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + om; n.buffer = p.b; n.playbackRate.value = fart; g.gain.value = styrka;
  n.connect(g).connect(buss.effekter); n.onended = () => g.disconnect(); n.start(t, p.fran);
}

// ---------- Reglagen ----------
export const tyst = () => !volym.musik && !volym.effekter;
function stall(vad, v) {
  volym[vad] = Math.round(Math.min(100, Math.max(0, v))); minne.spara('volym', volym); minne.bort('ljud');
  if (ac) buss[vad].gain.cancelScheduledValues(ac.currentTime), buss[vad].gain.setTargetAtTime(styrkan(vad), ac.currentTime, 0.04);
  if (vad === 'musik' && !volym.musik && lat?.n) { const { n } = lat; setTimeout(() => { if (!volym.musik) try { n.stop(); } catch { /* redan slut */ } }, 300); } // av betyder av: låten ska inte dra batteri i tysthet
  ritaKnappar();
}
function ritaKnappar() { document.querySelectorAll('.ljudknapp').forEach((k) => { k.querySelector('use').setAttribute('href', tyst() ? '#i-tyst' : '#i-ljud'); k.setAttribute('aria-label', tyst() ? 'Ljud, avstängt' : 'Ljud'); }); }
ritaKnappar();

export function ljudruta() {
  const ut = el('div', 'ljudruta'); ut.append(el('h3', '', 'Ljud'));
  for (const [vad, namn, ikon] of [['musik', 'Musik', 'i-not'], ['effekter', 'Ljudeffekter', 'i-ljud']]) {
    const rad = el('div', 'volym'); rad.innerHTML = `<button class="ikon"><svg aria-hidden="true"><use href="#${ikon}"/></svg></button><div class="spar"><p><b>${namn}</b><span></span></p><div class="drag"><input type="range" min="0" max="100" step="5" aria-label="${namn}"></div></div>`;
    const inp = rad.querySelector('input'), drag = rad.querySelector('.drag'), av = rad.querySelector('button'); let innan = volym[vad] || 50;
    const rita = () => { const v = volym[vad]; inp.value = v; inp.style.setProperty('--v', v / 100); rad.querySelector('span').textContent = v ? `${v} %` : 'Av'; rad.classList.toggle('av', !v); av.setAttribute('aria-label', v ? `Stäng av ${namn.toLowerCase()}` : `Slå på ${namn.toLowerCase()}`); };
    const satt = (v) => { if (volym[vad]) innan = volym[vad]; stall(vad, v); rita(); }, hor = () => { vakna(); if (vad === 'effekter') klang([523, 659], 0.05); };
    av.onclick = () => { satt(volym[vad] ? 0 : innan); hor(); };
    inp.oninput = () => satt(+inp.value); inp.onchange = hor; // piltangenter och skärmläsare
    const till = (e) => { const r = drag.getBoundingClientRect(); satt(Math.round(((e.clientX - r.left - 13) / (r.width - 26)) * 20) * 5); }; // hela raden går att dra i, inte bara knoppen
    drag.onpointerdown = (e) => { drag.setPointerCapture(e.pointerId); till(e); }; drag.onpointermove = (e) => { if (drag.hasPointerCapture(e.pointerId)) till(e); }; drag.onpointerup = hor;
    rita(); ut.append(rad);
  }
  const p = el('p', 'info'); p.innerHTML = 'Piano: Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a>), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, ljudnivån utjämnad'; ut.append(p); // licensen kräver att det står
  return ut;
}
export const testljud = () => ({ volym: { ...volym }, lage: ac?.state, lat: lat && lat.ton, spelar: !!lat?.n, fran: lat?.fran, prov: Object.keys(prov), styrka: ac && { musik: buss.musik.gain.value, effekter: buss.effekter.gain.value } });
