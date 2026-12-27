// Letar upp ett frö per nivå så att varje bana går att lösa och har lagom många lösningar. Skriver js/resafron.js. Tar några minuter.
// node test/resafron.mjs special räknar bara om specialnivåerna.
// Kör bara om resa.js eller generatorn ändras, då byts alla banor ut: node test/resafron.mjs
import fs from 'node:fs';
import { SISTA, byggNiva, mattFor, reglerFor } from '../js/resa.js';
import { FRON } from '../js/resafron.js';
import { steg } from './svarighet.mjs';
// Målet stiger jämnt från nivå till nivå. En specialnivå ska vara svårare än sina grannar redan utan regeln.
const mal = (n) => 10 * 1.07 ** n * (reglerFor(n).length ? 1.5 : 1) * (n % 10 === 0 ? 2 : 1);
const fron = [], svar = [], t0 = Date.now();
for (let n = 1; n <= SISTA; n++) {
  if (process.argv[2] === 'special' && !reglerFor(n).length) { fron.push(FRON[n - 1]); svar.push(steg(byggNiva(n)).n); continue; }
  let bast = null;
  for (let k = 0; k < 1500; k++) {
    const b = byggNiva(n, k); if (!b) continue;
    const s = steg(b, mal(n) * 3), fel = Math.abs(Math.log(s.n / mal(n))); if ((bast && fel >= bast.fel) || s.losningar > mattFor(n).losningar || s.n > mal(n) * 3) continue;
    bast = { k, s: s.n, fel }; if (fel < 0.1) break;
  }
  if (n % 10 === 0) console.log('klar med', n, Math.round((Date.now() - t0) / 1000) + ' s');
  fron.push(bast.k); svar.push(bast.s);
}
console.log('steg per nivå:'); for (let i = 0; i < SISTA; i += 10) console.log(String(i + 1).padStart(3), svar.slice(i, i + 10).join(' '));
fs.writeFileSync(new URL('../js/resafron.js', import.meta.url), `// Uträknat av test/resafron.mjs: fröet som ger en bra bana för varje nivå i Resan.\nexport const FRON = [${fron}];\n`);
console.log('klart', Math.round((Date.now() - t0) / 1000) + ' s');
