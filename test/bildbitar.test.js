// Pusselbilderna: varje bit har samma form som en bit i nivån där man vinner den, och bitarna fyller bilden. Kör: node test/bildbitar.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DELNING } from '../js/bildbitar.js';
import { allaLagen, normera } from '../js/pussel.js';
import { antalBitar, bitarFor } from '../js/framsteg.js';
import { byggNiva, forstaI, nivaerI } from '../js/resa.js';
const form = (c) => allaLagen(c).map(String).sort()[0]; let bitar = 0;
DELNING.forEach((d, bild) => {
  const SIDA = bild < 10 ? 9 : 10; assert.equal(d.length, SIDA * SIDA); assert.equal(new Set(d).size, antalBitar(bild) + 1); const celler = (t) => [...d].flatMap((v, i) => (v === t ? [[i % SIDA, Math.floor(i / SIDA)]] : [])), sedda = new Set(); assert.equal(celler('.').length, bild < 10 ? 9 : 4);
  for (let l = forstaI(bild); l < forstaI(bild) + nivaerI(bild); l++) {
    const b = byggNiva(l), former = b.losning.filter((q) => q.celler.length > 1).map((q) => form(b.bitar[q.bit].celler)), kvar = [...former];
    for (const i of bitarFor(l)) { const c = celler('ABCDEFGHIJKLMNOPQRST'[i]), f = form(c); assert.ok(former.includes(f), `bild ${bild + 1}, nivå ${l}, bit ${i}`); if (former.length >= bitarFor(l).length) { const j = kvar.indexOf(f); assert.ok(j >= 0, 'varje bit kommer från en egen bit'); kvar.splice(j, 1); } const k = String(normera(c)); assert.ok(!sedda.has(k), 'inga två lika'); sedda.add(k); bitar++; }
  }
});
console.log('Pusselbitarna passar,', bitar, 'bitar i', DELNING.length, 'bilder');
