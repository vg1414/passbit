// Kontrollerar banorna: går att lösa, rätt storlek, samma varje gång, och länkarna tål skräp.
import assert from 'node:assert/strict';
import { NIVAER, matt, raknaLosningar, skapaPussel } from '../js/pussel.js';
import { rondniva, stallning } from '../js/match.js';
const antal = +process.argv[2] || 40;
NIVAER.forEach((n, niva) => {
  const olika = new Set(), los = []; let langst = 0;
  for (let i = 0; i < antal; i++) {
    const t = performance.now(), p = skapaPussel('t' + i, niva); langst = Math.max(langst, performance.now() - t);
    assert.deepEqual(p, skapaPussel('t' + i, niva));
    const [b, h] = matt(p.form); assert.ok(b <= n.bredd && h <= n.hojd);
    assert.equal(p.bitar.length, n.antal + n.extra);
    assert.deepEqual(p.losning.flatMap((l) => l.celler.map(String)).sort(), p.form.map(String).sort());
    const l = raknaLosningar(p.form, p.bitar.map((x) => x.celler), 100); assert.ok(l >= 1 && l <= n.losningar); los.push(l);
    olika.add(JSON.stringify(p.form));
  }
  assert.ok(olika.size > antal * 0.7);
  console.log(`${n.namn}: ${olika.size}/${antal} olika former, lösningar i snitt ${(los.reduce((a, b) => a + b) / antal).toFixed(1)}, längst ${langst.toFixed(0)} ms`);
});
const m = { info: { antal: 3, niva: 3 }, spelare: [{ namn: 'A' }, { namn: 'B' }], tider: [[1000, 2000, 3000], [900, 2500]] };
let s = stallning(m, 0); assert.deepEqual(s.poang, [1, 1]); assert.ok(s.jagKlar && !s.slut);
s = stallning(m, 1); assert.equal(s.nasta, 2); assert.equal(s.ronder[2].andra, undefined); assert.ok(s.ronder[2].andraKlar); // hemlig tid
s = stallning(m, 1, { 2: 3000 }); assert.ok(s.slut && s.vann === -1 && s.pasaTid);
assert.deepEqual([0, 1, 2, 3, 4].map((r) => rondniva(3, r, 5)), [0, 0, 1, 1, 2]);
console.log('Banorna och matchräkningen är rätt');
