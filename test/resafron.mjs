// Letar upp ett frö per nivå så att varje bana går att lösa och är lagom svår. Skriver js/resafron.js. Räknar på tre kärnor samtidigt.
// Kör bara om resa.js eller generatorn ändras, då byts banor ut: node test/resafron.mjs, eller med ordet special för bara specialnivåerna.
// node test/resafron.mjs till 400 räknar bara ut nivåerna som saknas fram till 400, och rör inte de som finns.
import fs from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { byggNiva, mattFor, reglerFor } from '../js/resa.js';
import { FRON } from '../js/resafron.js';
import { steg } from './svarighet.mjs';
// Målet stiger jämnt från nivå till nivå. Röran och Stenen ingår i räkningen, så de siktar strax över grannarna. Dimman syns inte i siffran, så där är banan i sig mycket lättare.
// Efter nivå 100 börjar varje tiotal lite lugnare och slutar lika svårt som nivå 100.
const SISTA = 100; // så långt ökar svårigheten
const mal = (n) => 10 * 1.06 ** (n <= SISTA ? n : 85 + ((n - 1) % 10) * 1.6) * (reglerFor(n).includes('dimma') ? 0.4 : reglerFor(n).length ? 1.2 : 1) * (n % 10 === 0 ? 1.7 : 1);
function leta(n) {
  let bast = null;
  for (let k = 0; k < 500 && !(bast && k > 160); k++) {
    const b = byggNiva(n, k); if (!b) continue;
    if (b.minne) { const s = steg(b); if (s.losningar <= mattFor(n).losningar) return { k, s: s.n }; continue; } // Minnet är svårt för att formen är dold, inte för att den är stor
    const s = steg(b, mal(n) * 8), fel = Math.abs(Math.log(s.n / mal(n))); if ((bast && fel >= bast.fel) || s.losningar > mattFor(n).losningar || s.n > mal(n) * 8) continue;
    bast = { k, s: s.n, fel }; if (fel < (k < 40 ? 0.1 : k < 100 ? 0.25 : 0.5)) break;
  }
  return bast;
}
if (!isMainThread) parentPort.on('message', (n) => parentPort.postMessage([n, leta(n)]));
else {
  const t0 = Date.now(), fron = [...FRON], svar = [], ko = [];
  const till = process.argv[2] === 'till' ? +process.argv[3] : 0, slut = till || SISTA;
  if (till) for (let n = till; n > FRON.length; n--) ko.push(n); else for (let n = SISTA; n; n--) if (process.argv[2] !== 'special' || reglerFor(n).length) ko.push(n); else svar[n - 1] = steg(byggNiva(n)).n;
  ko.sort((a, b) => a - b); // de tyngsta först
  await Promise.all([1, 2, 3].map(() => new Promise((klar, fel) => {
    const w = new Worker(new URL(import.meta.url)), nasta = () => { const n = ko.pop(); if (n) w.postMessage(n); else { w.terminate(); klar(); } };
    w.on('error', fel); w.on('message', ([n, b]) => { if (!b) throw new Error('ingen bana för nivå ' + n); fron[n - 1] = b.k; svar[n - 1] = b.s; if (ko.length % 20 === 0) console.log(ko.length, 'kvar', Math.round((Date.now() - t0) / 1000) + ' s'); nasta(); }); nasta();
  })));
  console.log('steg per nivå:'); for (let i = 0; i < slut; i += 10) console.log(String(i + 1).padStart(3), svar.slice(i, i + 10).join(' '));
  fs.writeFileSync(new URL('../js/resafron.js', import.meta.url), `// Uträknat av test/resafron.mjs: fröet som ger en bra bana för varje nivå i Resan.\nexport const FRON = [${fron}];\n`);
  console.log('klart', Math.round((Date.now() - t0) / 1000) + ' s');
}
