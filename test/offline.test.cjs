// Öppnar spelet en gång med nät, stänger av nätet och startar en bana. Kör: node test/offline.test.cjs <port>
const { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext(), u = `http://localhost:${process.argv[2]}/`, s = await c.newPage();
  await s.goto(u); await s.evaluate(() => navigator.serviceWorker.ready); await s.waitForTimeout(1500); await s.close(); await c.setOffline(true);
  const o = await c.newPage(); await o.goto(u); await o.click('[data-till=sjalv]'); await o.click('#dagens'); await o.locator('#plan').waitFor(); await b.close(); console.log('Offline fungerar');
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
