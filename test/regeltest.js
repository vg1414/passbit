// Testsidan för Resans specialregler: prova varje regel på tre svårigheter och säg vad du tycker. Öppnas med ?regeltest i adressen.
import { el, klocka, knapp, minne } from '../js/bas.js';
import { oppnaArk, stangArk, visa } from '../js/skal.js';
import { spelaRegelfilm } from '../js/regelfilm.js';
import { VARIANTER, byggTest } from './regelbanor.js';
const SVAR = ['Lätt', 'Medel', 'Svår'], TYCK = ['Behåll', 'Kanske', 'Bort'], VISAS = ['vanlig', 'sten', 'roran', 'dimma', 'minne'], sedda = new Set();

export default function starta(spela) {
  const stil = el('style', '', `#regeltest .regelkort { display: grid; gap: 10px; padding: 14px 16px 16px; border-radius: 18px; background: var(--yta); box-shadow: inset 0 0 0 1px var(--linje); }
    #regeltest h3 { margin: 0; display: flex; justify-content: space-between; align-items: center; } #regeltest h3 button { font-size: 14px; font-weight: 500; color: var(--lime); min-height: 32px; }
    #regeltest .knapp { min-height: 46px; padding: 0 6px; font-size: 15px; } #regeltest .segment button { height: 38px; font-size: 14px; }`);
  const sida = el('main', 'vy'); sida.id = 'regeltest'; sida.hidden = true; document.head.append(stil); document.getElementById('start').before(sida);

  const film = (regel, efter) => {
    const d = el('div', 'knappar'), c = el('canvas', 'regelfilm'); d.append(el('h3', '', VARIANTER[regel][0]), c, el('p', 'info', VARIANTER[regel][1]), knapp(efter ? 'Nu kör vi' : 'Stäng', 'knapp ljus', () => { stangArk(); efter?.(); })); oppnaArk(d); spelaRegelfilm(c, regel);
  };
  const kor = (regel, svar) => {
    const borja = () => {
      const t0 = Date.now(), bana = byggTest(regel, svar, String(t0));
      spela({ pussel: bana, rubrik: `${VARIANTER[regel][0]} · ${SVAR[svar]}`, spara: null, lugn: true, regelrad: VARIANTER[regel][1],
        klar() {
          const alla = minne.las('regeltest') || {}, r = alla[regel] ??= {}; (r.tider ??= [[], [], []])[svar].push(Date.now() - t0); minne.spara('regeltest', alla);
          return { text: `Klar på ${klocka(Date.now() - t0)}`, knappar: [['En till', () => kor(regel, svar)], ['Till testsidan', () => visa('regeltest')]] };
        } });
    };
    if (regel === 'vanlig' || sedda.has(regel)) return borja();
    sedda.add(regel); film(regel, borja); // filmen först, så att klockan i Minnet inte går medan man tittar
  };
  function rita() {
    const alla = minne.las('regeltest') || {};
    sida.replaceChildren(el('h2', '', 'Testa specialreglerna'), el('p', 'info', 'Prova varje regel några gånger och välj vad du tycker. Jämför gärna med en vanlig bana på samma svårighet.'), ...VISAS.map((regel) => {
      const kort = el('div', 'regelkort'), h = el('h3', '', VARIANTER[regel][0]), rad = el('div', 'par'), r = alla[regel] || {}; kort.append(h, el('p', 'info', VARIANTER[regel][1]), rad);
      if (regel !== 'vanlig') h.append(knapp('Se filmen', '', () => film(regel)));
      SVAR.forEach((s, i) => rad.append(knapp(s, 'knapp', () => kor(regel, i))));
      const tider = (r.tider || []).map((t, i) => (t.length ? `${SVAR[i]}: ${klocka(t.reduce((a, b) => a + b) / t.length)} (${t.length} st)` : '')).filter(Boolean); if (tider.length) kort.append(el('p', 'info', 'Din tid i snitt · ' + tider.join(' · ')));
      if (regel !== 'vanlig') { const seg = el('div', 'segment'); TYCK.forEach((t) => { const k = knapp(t, '', () => { const nu = minne.las('regeltest') || {}; (nu[regel] ??= {}).tyck = t; minne.spara('regeltest', nu); rita(); }); k.setAttribute('aria-pressed', r.tyck === t); seg.append(k); }); kort.append(seg); }
      return kort;
    }), el('footer', '', 'Made by: David Hefner'));
  }
  addEventListener('vy', ({ detail }) => { if (detail === 'regeltest') rita(); });
  document.getElementById('regelrad').addEventListener('click', (e) => e.stopImmediatePropagation(), true); // förklaringen står redan där
  visa('regeltest');
}
