// Korten för klarade världar: rätt antal, bara de som syns ritas, resten när man sveper fram dem, och den valda har egen ram. Kör: node test/varldskort.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs'), [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/?testnat`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  await Promise.all([[4, 0, 0], [41, 4, 4], [500, 30, 30]].map(async ([klara, antal, bilder]) => {
    const s = await (await b.newContext({ viewport: { width: +bredd, height: 760 }, deviceScaleFactor: 2 })).newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.goto(url);
    await s.evaluate(([k, n]) => { localStorage['pb-resa'] = JSON.stringify({ klara: k }); localStorage['pb-varldsbilder'] = JSON.stringify([...Array(n).keys()]); }, [klara, bilder]); await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('#sjalv [data-till=resa]');
    const kort = s.locator('.helklar'), ritade = () => s.locator('.helklar canvas[data-klar]').count(); assert.equal(await kort.count(), antal); if (!antal) return; await s.waitForTimeout(2000);
    const direkt = await ritade(); assert.ok(direkt > 0 && direkt < 8, `bara de nära ritas direkt: ${direkt}`); for (let v = antal - 1; v >= 0; v -= 2) { await s.evaluate((v) => { const r = document.getElementById('varldar'); r.scrollLeft = r.children[v].offsetLeft - 150; }, v); await s.waitForTimeout(220); }
    await s.evaluate(() => { document.getElementById('varldar').scrollLeft = 0; }); await s.waitForFunction(() => [...document.querySelectorAll('.helklar canvas')].every((c) => c.dataset.klar), null, { timeout: 15000 }); assert.equal(await kort.first().getAttribute('aria-label'), 'Värld 1, Skogen, klar');
    for (const [w, h] of await kort.evaluateAll((l) => l.map((k) => [k.offsetWidth - k.querySelector('canvas').offsetWidth, k.offsetHeight - k.querySelector('canvas').offsetHeight]))) assert.deepEqual([w, h], [0, 0], 'bilden täcker kortet');
    await kort.first().click(); await s.locator('#resaInfo:has-text("Värld 1 · 10 av 10 klara")').waitFor({ timeout: 6000 }); await s.waitForTimeout(1800); assert.equal(await kort.first().getAttribute('aria-pressed'), 'true'); assert.ok(await kort.first().locator('canvas[data-klar]').count(), 'kortet är kvar efter resan'); await s.screenshot({ path: `${ut}/varldskort-${klara}-${bredd}.png` });
  }));
  assert.deepEqual(fel, []); await b.close(); console.log('Världskorten fungerar, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
