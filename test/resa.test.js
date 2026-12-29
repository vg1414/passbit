// Alla nivåer i Resan: lösningen följer reglerna, svårigheten ökar, och ledtrådarna räknas rätt.
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { FRON } from '../js/resafron.js';
import { SISTA, VARLDAR, arJatte, arSista, forstaI, infoFor, nivaerI, sistaI, utanRegler, varldFor, byggNiva, horn, mattFor, reglerFor, synligt, medTjanade, svitledtrad, tips, varldsform } from '../js/resa.js';
import { steg } from './svarighet.mjs';
import { allaLagen, normera } from '../js/pussel.js';
const sett = new Set(), svar = [0]; let langst = 0;
const alla = Array.from({ length: FRON.length }, (_, i) => i + 1), sena = [1, 5, 10, 15, 25, 35, 65, 85, 95, 100].map((d) => Math.ceil(FRON.length / 100) * 100 + d); // sena: nivåer utan uträknat frö
function kolla(n) {
  const t = performance.now(), b = byggNiva(n); const tid = performance.now() - t;
  assert.ok(b, 'nivå ' + n); assert.deepEqual(b, byggNiva(n)); const st = steg(b); assert.ok(st.losningar >= 1 && (n > FRON.length || st.losningar <= mattFor(n).losningar), 'lösningar ' + n); 
  assert.deepEqual(b.losning.flatMap((l) => l.celler.map(String)).sort(), b.form.map(String).sort());
  for (const l of b.losning) {
    const c = JSON.stringify(normera(l.celler)), bit = b.bitar[l.bit].celler;
    assert.ok(allaLagen(bit).some((q) => JSON.stringify(normera(q)) === c));
  }
  assert.equal(b.losning.some((l) => l.celler.length === 1), b.regler.includes('sten')); assert.equal(!!b.minne, b.regler.includes('minne')); if (b.minne) assert.ok(horn(b.form) <= mattFor(n).horn && b.form.length <= 16);
  if (b.dimma) assert.ok(synligt([b.dimma]).filter((k) => b.form.map(String).includes(k)).length >= 2);
  if (b.regler.length) { // regeln köpt loss: samma form och lösning, men inget extra
    const u = utanRegler(b); assert.deepEqual(u.form, b.form); assert.equal(u.bitar.length, u.losning.length); assert.equal(u.bitar.length, b.bitar.length - (b.regler.includes('roran') ? 2 : 0)); assert.ok(!u.minne && !u.dimma && !u.regler.length); assert.equal(u.last.length, +b.regler.includes('sten'));
    u.losning.forEach((l, i) => { assert.deepEqual(l.celler, b.losning[i].celler); assert.equal(u.bitar[l.bit], b.bitar[b.losning[i].bit]); });
  }
  assert.equal(b.bitar.length, mattFor(n).antal + mattFor(n).extra + b.regler.includes('sten')); assert.ok(b.bitar.length <= 8);
  return { n, steg: st.n, form: JSON.stringify(b.form), tid };
}
// Nivåerna delas på tre trådar, var tredje nivå var.
if (!isMainThread) { parentPort.postMessage([...alla, ...sena].filter((_, i) => i % 3 === workerData).map(kolla)); process.exit(0); }
for (const lista of await Promise.all([0, 1, 2].map((d) => new Promise((ok, fel) => { const w = new Worker(new URL(import.meta.url), { workerData: d }); w.on('message', ok); w.on('error', fel); })))) for (const q of lista) { svar[q.n] = q.steg; sett.add(q.form); langst = Math.max(langst, q.tid); }
assert.ok(sett.size >= alla.length * 0.98, `nästan alla former ska vara olika: ${sett.size}`); assert.deepEqual([9, 10, 29, 30, 63].map((v) => infoFor(v).namn), ['Stjärnorna', 'Körsbärsdalen', 'Solriket', 'Trollskogen', 'Fjället i gryningen']); assert.equal(VARLDAR.length, 30); assert.equal(new Set(Array.from({ length: 180 }, (_, v) => infoFor(v).namn)).size, 180, 'inga två världar heter lika');
// Världarnas gränser: tio nivåer i de tio första, sedan tjugo, och ingen nivå faller mellan två världar.
assert.equal(sistaI(29), SISTA); for (let v = 0, n = 1; v < 60; v++) { assert.equal(forstaI(v), n); for (let i = 0; i < nivaerI(v); i++, n++) { assert.equal(varldFor(n), v); assert.equal(arSista(n), i === nivaerI(v) - 1); } assert.ok(arJatte(n - 1)); }
assert.deepEqual([4, 5, 10, 15, 95].map((n) => reglerFor(n).length), [0, 1, 0, 1, 3]);
// Specialnivåer ska vara svårare än de vanliga nivåerna runt omkring redan innan regeln räknas in, och varje värld svårare än den förra.
const snitt = (l) => l.reduce((a, b) => a + b, 0) / l.length, vanlig = (n) => n > 0 && n <= 100 && !reglerFor(n).length && !arJatte(n);
for (const n of [5, 15, 45]) { const runt = snitt([-4, -3, -2, -1, 1, 2, 3, 4].map((d) => n + d).filter(vanlig).map((q) => svar[q])); assert.ok(svar[n] > runt * 0.95 && svar[n] < runt * 2.5, `nivå ${n}: ${svar[n]} mot ${runt.toFixed(0)}`); } // Minnet och Dimma går inte att mäta så
const varldar = VARLDAR.slice(0, 10).map((_, v) => snitt(svar.filter((_, n) => vanlig(n) && Math.floor((n - 1) / 10) === v))); varldar.slice(1).forEach((q, i) => assert.ok(q > varldar[i], 'värld ' + (i + 2)));
for (let v = 10; v < FRON.length / 10; v++) { const q = snitt(alla.filter((n) => Math.floor((n - 1) / 10) === v && !reglerFor(n).length && !arJatte(n)).map((n) => svar[n])); assert.ok(q > varldar[7] && q < varldar[9] * 1.5, `tiotal ${v + 1}: ${q.toFixed(0)}`); } // efter nivå 100: lika svårt som de sista världarna
console.log('svårighet per värld:', varldar.map(Math.round).join(' '));
const former = VARLDAR.map((_, v) => JSON.stringify(varldsform(v))); assert.equal(new Set(former).size, 30);
VARLDAR.forEach((_, v) => { // stigen hänger ihop från första nivån till den sista, och inga nivåer ligger på varandra
  const f = varldsform(v), rutor = f.platser.map(([x, y, s]) => Array.from({ length: s * s }, (_, i) => [x + (i % s), y + Math.floor(i / s)])); assert.equal(f.platser.length, nivaerI(v)); assert.equal(new Set(rutor.flat().map(String)).size, f.form.length); assert.deepEqual(rutor.flat().map(String).sort(), f.form.map(String).sort());
  f.platser.forEach((p, i) => assert.equal(p[2] === 2, arJatte(forstaI(v) + i))); rutor.slice(1).forEach((r, i) => assert.ok(r.some(([x, y]) => rutor[i].some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1)), `värld ${v + 1}, steg ${i + 2}`));
});
assert.deepEqual(tips(null, '2027-01-01'), { antal: 3, datum: '2027-01-01' }); assert.equal(tips({ antal: 0, datum: '2027-01-01' }, '2027-01-01').antal, 0);
assert.equal(tips({ antal: 5, datum: '2027-01-01' }, '2027-01-03').antal, 6, 'bara en för dagen man öppnar spelet'); assert.equal(tips({ antal: 3, datum: '2027-01-01' }, '2027-01-02').antal, 4); assert.equal(tips({ antal: 7, datum: '2027-01-01' }, '2027-01-02').antal, 7); assert.deepEqual([[0, 1], [6, 2], [7, 1], [5, 2]].map((q) => medTjanade(...q)), [1, 7, 7, 7]); assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(svitledtrad), [0, 0, 0, 1, 0, 0, 1, 0], 'var tredje dag i rad');
assert.equal(tips({ antal: 0, datum: '2026-12-31' }, '2027-01-01').antal, 1); assert.equal(tips({ antal: 1, datum: '2027-01-01' }, '2027-02-01').antal, 2); assert.equal(tips({ antal: 1, datum: '2027-01-05' }, '2027-01-01').antal, 1);
console.log('Resan är rätt, längsta nivåstart', langst.toFixed(0), 'ms');
