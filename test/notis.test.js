// Notisernas innehåll och kryptering. Kör: node test/notis.test.js
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { kryptera, tillaten } from '../tjanst/webbpush.js';
import { BORJAN, TRE_DYGN, enITaget, gamla, klarnotis, signaler } from '../tjanst/lage.js';
const e = crypto.createECDH('prime256v1'), pub = e.generateKeys(), auth = crypto.randomBytes(16);
const k = kryptera('Hej å', { p256dh: pub.toString('base64url'), auth: auth.toString('base64url') });
const salt = k.subarray(0, 16), as = k.subarray(21, 86), hk = (s, i, info, l) => Buffer.from(crypto.hkdfSync('sha256', i, s, info, l));
const ikm = hk(auth, e.computeSecret(as), Buffer.concat([Buffer.from('WebPush: info\0'), pub, as]), 32);
const d = crypto.createDecipheriv('aes-128-gcm', hk(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hk(salt, ikm, 'Content-Encoding: nonce\0', 12));
d.setAuthTag(k.subarray(-16)); assert.equal(Buffer.concat([d.update(k.subarray(86, -16)), d.final()]).toString(), 'Hej å\x02');
for (const u of ['http://fcm.googleapis.com/x', 'https://192.168.1.1/', 'https://push.apple.com.ond.se/']) assert.ok(!tillaten(u), u);

const m = (a, b, bo = true) => ({ info: { antal: 3, niva: 0 }, spelare: [{ uid: 'a', namn: 'Anna' }, ...(bo ? [{ uid: 'b', namn: 'Bo' }] : [])], tider: [a, b] });
assert.equal(klarnotis(m([1000, 1000], []), 0, 'K'), null); // inte klar än
assert.equal(klarnotis(m([1, 1, 1], [], false), 0, 'K'), null); // ingen motståndare än
assert.equal(klarnotis(null, 0, 'K'), null);
let n = klarnotis(m([1000, 1000, 1000], [900]), 0, 'K'); assert.equal(n.uid, 'b'); assert.equal(n.innehall.text, 'Anna har spelat klart. Rond 2 väntar på dig.');
n = klarnotis(m([1000, 1000, 1000], [900, 1100, 1100]), 1, 'K'); assert.equal(n.uid, 'a'); assert.equal(n.innehall.text, 'Du vann mot Bo, 2–1');
n = klarnotis(m([1000, 1000, 1000], [900, 900, 1100]), 1, 'K'); assert.equal(n.innehall.text, 'Bo vann med 2–1');
assert.match(klarnotis(m([1000, 1000, 1000], [1000, 1000, 1000]), 1, 'K').innehall.text, /^Oavgjort/);
for (const [vag, v] of [['/', { ABCDEF: [5] }], ['/', { 'ABCDEF/0': 5 }], ['/ABCDEF', { 0: 5 }], ['/ABCDEF/0', 5]]) assert.deepEqual(signaler(vag, v), [['ABCDEF', 0]]);
for (const [vag, v] of [['/', null], ['/ABCDEF/0', null], ['/ABCDEF', [null]], ['/x/0', 5], ['/ABCDEF/7', 5]]) assert.deepEqual(signaler(vag, v), []);
{ // städningen: bara matcher som har legat orörda i tre dygn
  const nu = BORJAN + 10 * 864e5, dygn = (n) => nu - n * 864e5, match = (skapad, senast) => ({ info: { skapad }, spelare: [{ uid: 'a' }, { uid: 'b' }], ...(senast && { senast }) }), koder = (m, t = nu) => gamla(m, t).map((q) => q.kod);
  assert.deepEqual(koder({ AAAAAA: match(dygn(9), [dygn(8), dygn(3.01)]), BBBBBB: match(dygn(9), [dygn(8), dygn(2.99)]), CCCCCC: match(dygn(4)), DDDDDD: match(dygn(2)), EEEEEE: match(dygn(9), [dygn(1)]) }), ['AAAAAA', 'CCCCCC']);
  assert.deepEqual(koder({ AAAAAA: match(BORJAN - 9 * 864e5) }, BORJAN + TRE_DYGN - 1), [], 'gamla matcher utan tid får tre dygn från starten'); assert.deepEqual(koder({ AAAAAA: match(BORJAN - 9 * 864e5) }, BORJAN + TRE_DYGN + 1), ['AAAAAA']);
  assert.deepEqual(koder({ skrap: match(1), FFFFFF: {}, GGGGGG: { info: {} }, HHHHHH: null }), []); assert.deepEqual(gamla(null, nu), []);
  assert.deepEqual(gamla({ AAAAAA: match(dygn(9)) }, nu)[0].bort, { 'matcher/AAAAAA': null, 'mina/a/AAAAAA': null, 'mina/b/AAAAAA': null });
}
{ // flera tider på en gång: den sista får inte missas, och inget körs dubbelt samtidigt
  let samtidigt = 0, mest = 0; const korda = [], skot = enITaget(async (id) => { mest = Math.max(mest, ++samtidigt); await new Promise((r) => setTimeout(r, 15)); korda.push(id); samtidigt--; });
  const forsta = skot('A'); skot('A'); skot('A'); await forsta; assert.deepEqual(korda, ['A', 'A'], 'en gång till efteråt, men inte fler'); assert.equal(mest, 1);
  await skot('A'); assert.equal(korda.length, 3); await Promise.all([skot('B'), skot('C')]); assert.equal(mest, 2, 'olika matcher väntar inte på varandra');
  const trasig = enITaget(async () => { throw new Error('nät'); }); await assert.rejects(trasig('A')); await assert.rejects(trasig('A'), 'ett fel får inte låsa matchen');
}
console.log('Notiserna är rätt');
