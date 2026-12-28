// Statistiken efter dueller. Kör: node test/statistik.test.js
import assert from 'node:assert/strict';
import { attRakna, raknaIn } from '../tjanst/statistik.js';
const G = 3600000, match = (a, b, extra = {}) => ({ info: { antal: a.length, niva: 1, skapad: 100 }, spelare: [{ uid: 'a', namn: 'Anna' }, { uid: 'b', namn: 'Bo' }], tider: [a, b], senast: [200, 300], ...extra });
// Bara färdigspelade dueller räknas.
assert.ok(attRakna(match([5, 5, 5], [6, 6, 6]))); assert.ok(!attRakna(match([5, 5, 5], [6, 6, 6], { raknad: true })));
for (const m of [null, {}, match([5, 5, 5], [6, 6], {}), match([5, 5, 5], []), { ...match([5, 5, 5], [6, 6, 6]), spelare: [{ uid: 'a', namn: 'A' }] }, { info: { antal: 3, niva: 0, skapad: 1 }, spelare: [{ uid: 'a', namn: 'A' }] }]) assert.ok(!attRakna(m));
let a = null, b = null; const spela = (m) => { a = raknaIn(a, m, 0); b = raknaIn(b, m, 1); };
spela(match([5000, 9000, 7000], [6000, 8000, 9000])); // Anna 2–1
assert.deepEqual(a, { spelade: 1, vunna: 1, forlorade: 0, oavgjorda: 0, svit: 1, langsta: 1, ronder: 3, rondvinster: 2, tid: 21000, forsta: 300, senast: 300, rekord: { n1: 5000 }, mot: { b: { namn: 'Bo', v: 1, f: 0, o: 0, senast: 300 } } });
assert.equal(b.forlorade, 1); assert.equal(b.svit, 0); assert.equal(b.rondvinster, 1); assert.equal(b.rekord.n1, 6000);
spela(match([4000, 4000, G], [6000, 8000, 9000])); assert.equal(a.svit, 2); assert.equal(a.langsta, 2); assert.equal(a.tid, 29000, 'en uppgiven rond ger ingen tid'); assert.equal(a.rekord.n1, 4000);
spela(match([9000, 9000, 9000], [1000, 1000, 1000])); assert.equal(a.svit, 0); assert.equal(a.langsta, 2); assert.equal(b.svit, 1); assert.deepEqual({ ...a.mot.b, senast: 0 }, { namn: 'Bo', v: 2, f: 1, o: 0, senast: 0 });
spela(match([5000, 5000, 5000], [5000, 5000, 5000])); assert.equal(a.oavgjorda, 1); assert.equal(a.svit, 0); assert.equal(a.spelade, a.vunna + a.forlorade + a.oavgjorda); assert.equal(a.spelade, 4);
{ const m = { ...match([1000, 2000, 3000], [9000, 9000, 9000]), info: { antal: 3, niva: 3, skapad: 1 } }; assert.deepEqual(raknaIn(null, m, 0).rekord, { n0: 1000, n1: 2000, n2: 3000 }, 'stigande: en svårighetsgrad per rond'); }
JSON.stringify([a, b]).match(/null|NaN|true|false/) && assert.fail('konstiga värden');
console.log('Statistiken är rätt');
