// Vanliga namn ska släppas igenom, och knep ska inte hjälpa. Stötande ord läses ur listan utanför git om den finns. Kör: node test/namn.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { stotande, visat } from '../js/namn.js';
const OK = 'Kim Alex Noor Alva Elliot Åsa Örjan Åke Märta Göran Björn Assar Kukkonen Fittja Titti Titus Horatio Horace Hortensia Dickson Dickens Analena Annal Cassandra Negin Nigel Niger Essex Sussex Sextus Middlesex Pussel Passbit Bögelund Rövare Slutsten Cumhur Rapeepat Shitao Mongolia Fagerlund Fagin Heile Runkvist Cockburn Peniston Hitta Nadia Penelope David Hefner Knut Jävrebyn Javier Pedro Pedersen Blattner Kuke Porrgrund Hassan Bassem Tass Basse Lasse Ghassan Kalle77 Emma_08 xX_Leo_Xx M4x 1337 Lill-Babs Anna-Lena Мария 李雷 ياسمين 😀'.split(' ').concat(['Mamma Mia', 'Klas Exel', 'Dr Ake', 'Bo S', 'Åsa & Bo', '']);
for (const n of OK) assert.equal(stotande(n), false, 'vanligt namn stoppas: ' + n);
const FIL = os.homedir() + '/.config/passbit/stotande.txt'; let antal = 0;
if (fs.existsSync(FIL)) for (const rad of fs.readFileSync(FIL, 'utf8').split('\n')) { const [typ, ...l] = rad.trim().split(/\s+/); if (typ !== 'del' && typ !== 'hel') continue; for (const o of l.filter((q) => q.length <= 14)) {
  const knep = [o, o.toUpperCase(), o[0].toUpperCase() + o.slice(1), [...o].join('.'), [...o].join(' '), o.replace(/i/g, '1').replace(/e/g, '3').replace(/a/g, '4').replace(/o/g, '0'), o.replace(/[aeiouyåäö]/, (c) => c + c + c), `${o} 99`, `xx ${o}`]; if (typ === 'del') knep.push('ab' + o + 'x');
  for (const k of knep) { assert.ok(stotande(k), `slank igenom, ord nr ${antal}`); antal++; } } }
assert.equal(visat('Kim'), 'Kim'); assert.equal(visat('Kimberly Andersson').length, 14); const t0 = performance.now(); for (let i = 0; i < 500; i++) stotande('Maximiliane ' + i); console.log('Namnfiltret är rätt:', OK.length, 'vanliga namn släpps igenom,', antal, 'stötande varianter stoppas,', ((performance.now() - t0) / 500).toFixed(2), 'ms per namn');
