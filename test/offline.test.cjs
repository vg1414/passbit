// Öppnar spelet en gång med nät, stänger av nätet och startar en bana. Kör: node test/offline.test.cjs <port>
const { chromium } = require('./pw.cjs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext(), u = `http://localhost:${process.argv[2]}/`, s = await c.newPage();
  await s.goto(u); await s.evaluate(() => navigator.serviceWorker.ready); await s.waitForTimeout(1500); await s.click('[data-till=sjalv]'); await s.waitForTimeout(4000); const lat = (x) => x.evaluate(async () => (await import('/js/ljud.js')).testljud()); if ((await lat(s)).lat === null) throw Error('ingen musik'); const spelade = await s.evaluate(async () => (await (await caches.open('passbit')).keys()).filter((r) => r.url.includes('musik')).length); if (!spelade) throw Error('låten sparades inte'); await s.close(); await c.setOffline(true);
  const o = await c.newPage(); await o.goto(u); await o.click('[data-till=sjalv]'); await o.click('#dagens'); await o.locator('#plan').waitFor(); await o.waitForTimeout(1500); if ((await lat(o)).prov.length !== 4) throw Error('effekterna saknas utan nät'); await b.close(); console.log('Offline fungerar');
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
