// Notisernas innehåll och kryptering. Kör: node test/notis.test.js
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { kryptera, tillaten } from '../tjanst/webbpush.js';
import { klarnotis, signaler } from '../tjanst/lage.js';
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
console.log('Notiserna är rätt');
