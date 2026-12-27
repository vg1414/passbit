// Guiden för hemskärmen: rätt enhet väljs, filmen går, och stegen går att trycka på. Kör: node test/guide.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core'), [, , port, ut] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  for (const [namn, userAgent, bredd] of [['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 360], ['android', 'Mozilla/5.0 (Linux; Android 15)', 375], ['dator', undefined, 1280]]) {
    const s = await (await b.newContext({ userAgent, viewport: { width: bredd, height: 800 } })).newPage(); s.on('pageerror', (e) => fel.push(String(e))); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
    await s.goto(`http://localhost:${port}/`); await s.click('[data-ark=regler]'); await s.waitForTimeout(450); await s.screenshot({ path: `${ut}/g-regler-${namn}.png` }); await s.click('#tillHem'); await s.waitForTimeout(450);
    assert.equal(await s.locator('#enheter [aria-pressed=true]').textContent(), { iphone: 'iPhone', android: 'Android', dator: 'Dator' }[namn]); await s.screenshot({ path: `${ut}/g-topp-${namn}.png` });
    assert.ok(await s.evaluate(() => document.getElementById('ark').scrollWidth <= document.getElementById('ark').clientWidth));
    if (namn === 'dator') { assert.ok(await s.locator('#hemFilm').isHidden()); continue; }
    await s.locator('#hemFilm').scrollIntoViewIfNeeded();
    for (let n = 0; n < 4; n++) { await s.locator('#hemSteg button').nth(n).click(); await s.waitForTimeout(n === 3 ? 1500 : 2150); assert.ok(await s.locator('#hemSteg li').nth(n).evaluate((e) => e.classList.contains('nu'))); await s.locator('#hemFilm').screenshot({ path: `${ut}/g-${namn}-${n}.png` }); }
    await s.waitForTimeout(2300); await s.locator('#hemFilm').screenshot({ path: `${ut}/g-${namn}-4.png` });
    await s.locator('#hemSteg li.nu').first().waitFor(); await s.waitForFunction(() => document.querySelectorAll('#hemSteg li')[0].classList.contains('nu'), null, { timeout: 6000 }); // börjar om
    await s.locator('#ark').evaluate((e) => { e.scrollTop = 1e5; }); await s.waitForTimeout(200); await s.screenshot({ path: `${ut}/g-botten-${namn}.png` });
  }
  assert.deepEqual(fel, []); await b.close(); console.log('Guiden är rätt');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
