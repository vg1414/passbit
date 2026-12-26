// Löser en svår bana med riktiga pekhändelser: biten ska hållas ovanför fingret och hamna rätt. Kör: node test/finger.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }), s = await c.newPage();
  await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('[data-till=sjalv]'); await s.locator('#nivaer button').nth(2).tap();
  const d = await c.newCDPSession(s), rora = (type, x, y) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage());
  assert.ok(await s.locator('#vand').isDisabled());
  for (const l of (await lage()).losning) {
    const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, e]) => [a - x, e - y] + '').sort() + ''; let t, m;
    for (let i = 0; ; i++) { t = await lage(); m = t.mal[l.bit]; if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); if (i === 4) await s.tap('#vand'); else await s.touchscreen.tap(t.ruta.x + m.x, t.ruta.y + m.y); }
    const w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1, fx = t.ruta.x + t.g.x + (x + w / 2) * t.g.r, fy = t.ruta.y + t.g.y + (y + h + 0.8) * t.g.r;
    assert.ok(fy < 660, 'fingret måste få plats på skärmen'); await rora('touchStart', t.ruta.x + m.x, t.ruta.y + m.y); await rora('touchMove', fx, fy - 20); await rora('touchMove', fx, fy); await rora('touchEnd');
  }
  await s.locator('#klar').waitFor({ timeout: 3000 }); await b.close(); console.log('Fingertestet klart');
})().catch((e) => { console.error(String(e.stack).slice(0, 600)); process.exit(1); });
