// Siffrorna till adminsidan. Kör: node test/adminlogik.test.js
import assert from 'node:assert/strict';
import { bygg, dagnr, sedan } from '../js/adminlogik.js';
const D = 864e5, nu = Date.parse('2027-01-10T12:00:00Z'), i = dagnr(nu); assert.equal(i, Date.parse('2027-01-10') / D); assert.equal(dagnr(Date.parse('2027-01-10T23:30:00Z')), i + 1, 'svensk midnatt'); assert.equal(dagnr(Date.parse('2027-07-10T21:30:00Z')), Date.parse('2027-07-10') / D);
const m = (a, c, t0, t1) => ({ info: { niva: 1, antal: 3, skapad: nu - D }, spelare: [{ uid: 'a', namn: a }, ...(c ? [{ uid: 'c', namn: c }] : [])], tider: [t0, t1] });
const b = bygg({ besok: { a: { forst: nu - D, senast: nu, niva: 12, app: true }, x: { forst: nu - 20 * D, senast: nu - 9 * D, notis: true } }, dagar: { [i]: { a: true }, [i - 9]: { x: true } }, matcher: { A: m('Kim', 'Bo', [1000, 1000, 1000], [2000, 900, 2000]), B: m('Kim', null, [], []), C: m('§Test', '§Bo', [], []), D: { trasig: 1 } }, topplista: { [i]: { e: { namn: 'Alva', tid: 9000, nar: nu }, t: { namn: '§X', tid: 1 } } } }, nu);
const v = Object.fromEntries(b.siffror); assert.deepEqual([v['Spelare totalt'], v.Idag, v['Senaste 7 dagarna'], v['Nya på 7 dagar'], v['Har spelat match'], v['På hemskärmen'], v['Har notiser på'], v['Klarat dagens bana']], [4, 1, 1, 1, 2, 1, 1, 1]);
assert.deepEqual(b.matcher.map((q) => q.del).sort(), ['slut', 'vantar']); assert.match(b.matcher.find((q) => q.del === 'slut').lage, /Kim vann 2–1/); assert.equal(b.perDag.at(-1).antal, 1); assert.equal(b.varldar[1].antal, 1); assert.ok(!JSON.stringify(b).includes('§'));
assert.doesNotThrow(() => bygg({}, nu)); assert.equal(sedan(nu - 26 * 36e5, nu), 'igår'); console.log('Adminsiffrorna är rätt');
