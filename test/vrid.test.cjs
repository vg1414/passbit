// Vrider bitar med två fingrar. Kör: node test/vrid.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }), s = await c.newPage(), fel = [];
  s.on('pageerror', (e) => fel.push(String(e)));
  await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('[data-till=sjalv]'); await s.locator('#nivaer button').nth(1).tap(); await s.waitForTimeout(300);
  const d = await c.newCDPSession(s), skicka = (type, p) => d.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage()), form = (t, i) => t.bitar[i].celler.map(String).sort().join(' ');
  const rot = (cc) => { const q = cc.map(([x, y]) => [-y, x]), a = Math.min(...q.map((r) => r[0])), e = Math.min(...q.map((r) => r[1])); return q.map(([x, y]) => [x - a, y - e]); };
  const vantat = (t, i, n) => { let q = t.bitar[i].celler; for (let k = 0; k < (n + 4) % 4; k++) q = rot(q); return q.map(String).sort().join(' '); };
  const par = (x, y, r, g) => [[x - r * Math.cos(g), y - r * Math.sin(g)], [x + r * Math.cos(g), y + r * Math.sin(g)]], GR = Math.PI / 180;
  async function vrid(x, y, r, fran, till) {
    const p0 = par(x, y, r, fran * GR); await skicka('touchStart', [p0[0]]); await skicka('touchStart', p0);
    for (let k = 1; k <= 8; k++) await skicka('touchMove', par(x, y, r, (fran + (till - fran) * k / 8) * GR));
    await skicka('touchEnd', []); for (let i = 0; (await lage()).bitar.some((q) => Math.abs(q.vink) >= 0.01); i++) { assert.ok(i < 100, 'biten stannar aldrig'); await s.waitForTimeout(50); } // tills biten har stannat
  }
  // I hyllan: medsols, motsols, ett halvt varv, och en för liten vridning. Brett grepp så att fingrarna landar i grannfacken.
  for (const [r, fran, till, n] of [[30, 0, 80, 1], [30, 20, -60, -1], [40, 0, 180, 2], [40, 90, 100, 0], [75, 0, 85, 1]]) {
    const t = await lage(), m = t.mal[1]; await vrid(t.ruta.x + m.x, t.ruta.y + m.y, r, fran, till); const u = await lage();
    assert.equal(form(u, 1), vantat(t, 1, n), `vridning ${fran} till ${till}`); for (const i of [0, 2, 3]) assert.equal(form(u, i), form(t, i), 'grannen får inte vridas'); assert.ok(!u.bitar[1].pos && Math.abs(u.bitar[1].vink) < 0.01);
  }
  // Medan man drar: första fingret håller biten, det andra vrider. Biten ska fortfarande följa det första.
  let t = await lage(), m = t.mal[0]; const x = t.ruta.x + m.x, y = t.ruta.y + m.y;
  await skicka('touchStart', [[x, y]]); await skicka('touchMove', [[x + 20, y - 60]]); await skicka('touchStart', [[x + 20, y - 60], [x + 90, y - 60]]);
  await skicka('touchMove', [[x + 20, y - 60], [x + 70, y - 10]]); await skicka('touchMove', [[x + 20, y - 60], [x + 20, y + 10]]); await skicka('touchEnd', [[x + 20, y - 60]].slice(1)); await s.waitForTimeout(300);
  assert.equal(form(await lage(), 0), vantat(t, 0, 1), 'vridning under drag');
  // En lagd bit: lägg en bit rätt, vrid ett helt varv, den ska ligga kvar.
  t = await lage(); const l = t.losning[0], x0 = Math.min(...l.celler.map((q) => q[0])), y0 = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, e]) => [a - x0, e - y0] + '').sort().join(' ');
  for (let i = 0; form(t = await lage(), l.bit) !== vill; i++) { assert.ok(i < 9); if (i === 4) await s.tap('#vand'); else await s.touchscreen.tap(t.ruta.x + t.mal[l.bit].x, t.ruta.y + t.mal[l.bit].y); }
  m = t.mal[l.bit]; const w = Math.max(...l.celler.map((q) => q[0])) - x0 + 1, h = Math.max(...l.celler.map((q) => q[1])) - y0 + 1, fx = t.ruta.x + t.g.x + (x0 + w / 2) * t.g.r, fy = t.ruta.y + t.g.y + (y0 + h + 0.8) * t.g.r;
  if (!t.bitar[l.bit].pos) { await skicka('touchStart', [[t.ruta.x + m.x, t.ruta.y + m.y]]); await skicka('touchMove', [[fx, fy - 20]]); await skicka('touchMove', [[fx, fy]]); await skicka('touchEnd', []); }
  t = await lage(); assert.deepEqual(t.bitar[l.bit].pos, [x0, y0]); m = t.mal[l.bit];
  await vrid(t.ruta.x + m.x, t.ruta.y + m.y, 35, 0, 360); const u = await lage(); assert.deepEqual(u.bitar[l.bit].pos, [x0, y0], 'ligger kvar efter ett helt varv'); assert.equal(form(u, l.bit), vill);
  await s.touchscreen.tap(u.ruta.x + u.mal[(l.bit + 1) % 4].x, u.ruta.y + u.mal[(l.bit + 1) % 4].y); assert.notEqual(await s.locator('#vand').isDisabled(), true); // vanliga tryck fungerar efteråt
  assert.deepEqual(fel, []); await b.close(); console.log('Vridtestet klart');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
