// Hela kedjan mot riktiga servern: mobil → Firebase → tjänsten → notistjänst. Notisadressen är påhittad: Google svarar att den inte
// finns, och då ska tjänsten ta bort den. Kör: node test/notiskedja.test.cjs <port>
const os = require('os'), assert = require('assert/strict'), crypto = require('crypto'), { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), ny = async () => { const s = await (await b.newContext()).newPage(); await s.goto(`http://localhost:${process.argv[2]}/`); return s; };
  const [a, e, x] = [await ny(), await ny(), await ny()], kor = (s, f, arg) => s.evaluate(`(async (arg) => { const N = await import('/js/nat.js'), n = await N.anslut(); return (${f})(N, n, arg); })(${JSON.stringify(arg)})`);
  const kod = await kor(a, "(N) => N.skapaMatch('§Anna', 0, 3)"); await kor(e, "(N, n, k) => N.gaMed(k, '§Bo')", kod); console.log('match', kod);
  const nek = (s, f, arg) => kor(s, `async (N, n, arg) => { try { await (${f})(N, n, arg); return false; } catch { return true; } }`, arg);
  const uidE = await kor(e, '(N, n) => n.uid');
  assert.ok(await nek(x, "(N, n) => n.las('push')")); assert.ok(await nek(x, "(N, n) => n.las('signal')")); assert.ok(await nek(x, "(N, n, u) => n.las('push/' + u)", uidE));
  assert.ok(await nek(x, "(N, n, k) => n.skriv({ ['signal/' + k + '/0']: n.nu() })", kod)); assert.ok(await nek(x, "(N, n, u) => n.skriv({ ['push/' + u]: null })", uidE)); assert.ok(await nek(e, "(N, n, k) => n.skriv({ ['signal/' + k + '/0']: n.nu() })", kod));
  console.log('obehöriga nekas');
  const c = crypto.createECDH('prime256v1'), m = { endpoint: 'https://fcm.googleapis.com/fcm/send/pahittad-' + Date.now(), p256dh: c.generateKeys().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') };
  await kor(e, "(N, n, m) => n.skriv({ ['push/' + n.uid]: m })", m); await a.waitForTimeout(1000);
  for (const r of [0, 1, 2]) await kor(a, '(N, n, [k, r]) => N.sparaTid(k, 0, r, 5000)', [kod, r]);
  assert.deepEqual(await kor(a, "(N, n, k) => n.las('matcher/' + k + '/tider/0')", kod), [5000, 5000, 5000]);
  await a.waitForTimeout(9000); await b.close(); console.log('Kedjan körd, se tjänstens logg');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
