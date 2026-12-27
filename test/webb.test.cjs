// Spelar igenom appen i en riktig webbläsare: träning, dagens bana och en hel match mellan två spelare. Kör: node test/webb.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/?testnat`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ viewport: +bredd > 600 ? { width: +bredd, height: 800 } : { width: +bredd, height: 667 }, deviceScaleFactor: 2, hasTouch: +bredd < 600 });
  const sida = async (s) => { s ??= await c.newPage(); s.on('pageerror', (e) => fel.push(String(e))); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); return s; };
  const bild = async (s, n) => { assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'skrollar i sidled: ' + n); await s.screenshot({ path: `${ut}/${n}-${bredd}.png` }); };
  const lage = (s) => s.evaluate(async () => (await import('/js/spel.js')).testlage());
  async function los(s, halv) { // roterar, vänder och drar varje bit till sin plats med musen
    while ((await lage(s)).slut) await s.waitForTimeout(50);
    const { losning } = await lage(s);
    for (const l of halv ? losning.slice(0, 2) : losning) {
      const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + '';
      let t; for (let i = 0; ; i++) {
        t = await lage(s); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break;
        assert.ok(i < 9, 'biten går inte att vrida rätt'); const m = t.mal[l.bit];
        if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + m.x, t.ruta.y + m.y);
      }
      const m = t.mal[l.bit], w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1;
      await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down();
      await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.2) * t.g.r, t.ruta.y + t.g.y + (y + h / 2 - 0.2) * t.g.r, { steps: 4 }); await s.mouse.up();
    }
    if (!halv) await s.locator('#klar').waitFor({ timeout: 3000 });
  }
  const a = await sida(); await a.goto(url); await a.waitForTimeout(1800); await bild(a, 'start');
  await a.click('[data-ark=regler]'); await a.waitForTimeout(500); await bild(a, 'regler'); await a.mouse.click(180, 30); assert.ok(await a.locator('#ark').isHidden());
  await a.click('[data-till=sjalv]'); await bild(a, 'sjalv');
  for (const n of [0, 1, 2]) {
    await a.locator('#nivaer button').nth(n).click(); await a.waitForTimeout(300); await bild(a, 'niva' + n);
    if (n === 2) { await los(a, true); await a.waitForTimeout(500); await bild(a, 'halv'); await a.click('#tom'); }
    await los(a); await a.waitForTimeout(700); await bild(a, 'klar' + n); await a.click('text=Tillbaka');
  }
  await a.click('#dagens'); await los(a, true); await a.waitForTimeout(200); await a.reload(); await a.click('[data-till=sjalv]'); await a.click('#dagens');
  assert.equal((await lage(a)).bitar.filter((x) => x.pos).length, 2, 'banan ska ligga kvar efter omladdning');
  await a.click('#geUpp'); await a.click('#ark >> text=Visa lösningen >> nth=1'); await a.click('#klarKnappar >> text=Klar'); assert.ok(await a.locator('#dagens').isDisabled());
  await a.goto(url); await a.click('[data-till=ny]'); await a.fill('#namn', 'Kim'); await a.click('#valAntal >> text=3'); await a.click('#valNiva >> text=Lätt'); await bild(a, 'ny');
  a.on('dialog', (d) => d.dismiss()); await a.click('#skapa'); await a.locator('text=Spela rond 1').waitFor();
  const kod = await a.evaluate(() => Object.keys(JSON.parse(localStorage.latsas).matcher)[0]);
  assert.equal((await a.locator('.kodrutor').textContent()), kod, 'koden står stort'); await bild(a, 'kod');
  { // gå med genom att skriva koden, med små bokstäver och utan länk
    const g = await sida(); await g.goto(url); await g.click('[data-till=ny]'); await g.fill('#namn', 'Gäst'); await g.fill('#kod', kod.toLowerCase()); await g.click('#gaMed'); await g.locator('#bjuden').waitFor(); assert.match(await g.locator('#bjudenText').textContent(), /Kim utmanar dig/); await g.close();
  }
  await a.click('text=Spela rond 1'); await los(a); await a.waitForTimeout(400); await bild(a, 'rond'); await a.click('text=Nästa rond'); await los(a); await a.click('text=Till matchen');
  const e = await sida(); await e.goto(url + '#' + kod); await e.locator('#bjuden').waitFor(); await bild(e, 'bjuden'); await e.fill('#bjudenNamn', 'Alex'); await e.click('#anta');
  await e.locator('text=Spela rond 1').waitFor(); assert.equal(await e.locator('.rond >> text=Klar').count(), 2); await bild(e, 'match');
  await e.click('text=Spela rond 1'); await e.click('#geUpp'); await e.click('#ark >> text=Visa lösningen >> nth=1'); assert.match(await e.locator('#klarText').textContent(), /Ronden går till Kim/);
  await e.click('text=Nästa rond'); await los(e); await e.click('text=Nästa rond'); await los(e); await e.click('text=Till matchen');
  await a.bringToFront(); // en sida i bakgrunden får musrörelserna för långsamt, då räknas ett drag som håll inne
  await a.click('text=Spela rond 3'); await los(a); await a.click('text=Till matchen'); await a.locator('text=/vann matchen/').waitFor(); await bild(a, 'slut');
  await a.click('text=Revansch'); await a.locator('text=Spela rond 1').waitFor(); await e.click('text=Till revanschen'); await e.locator('text=Spela rond 1').waitFor(); assert.match(await e.locator('.arenanamn').textContent(), /Kim/);
  await a.click('#match .ikon'); await a.locator('.parti').nth(1).waitFor(); await a.waitForTimeout(1700); await bild(a, 'lista');
  await b.close(); assert.deepEqual(fel, []); console.log('Webbtestet klart, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
