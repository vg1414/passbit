// Spelar varje regel på testsidan. Kör: node test/regeltest-webb.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require('./pw.cjs'), [, , port, ut] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await b.newPage({ viewport: { width: 360, height: 700 } }), fel = []; s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
  const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage()), bild = (n) => s.screenshot({ path: `${ut}/t-${n}.png` });
  const dold = async () => { for (let i = 0; (await lage()).titta; i++) { assert.ok(i < 200, 'Minnet räknar aldrig klart'); await s.waitForTimeout(100); } }; // tills Minnet har räknat ner
  async function los() {
    while ((await lage()).slut) await s.waitForTimeout(50);
    for (const l of (await lage()).losning) {
      const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1, vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
      for (let i = 0; ; i++) { t = await lage(); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + t.mal[l.bit].x, t.ruta.y + t.mal[l.bit].y); }
      const m = t.mal[l.bit]; await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.1) * t.g.r, t.ruta.y + t.g.y + (y + h / 2) * t.g.r, { steps: 3 }); await s.mouse.up();
    }
    await s.locator('#klar').waitFor({ timeout: 3000 });
  }
  await s.goto(`http://localhost:${port}/?regeltest`); await s.locator('#regeltest').waitFor(); await bild('sida'); assert.equal(await s.locator('.regelkort').count(), 5);
  for (let i = 0; i < 5; i++) for (const svar of [0, 2]) {
    await s.locator('.regelkort').nth(i).locator('.knapp').nth(svar).click();
    if (i && !svar) { await s.waitForTimeout(i === 1 ? 5200 : i === 4 ? 3600 : 400); await bild('film' + i); await s.click('text=Nu kör vi'); }
    await s.locator('#spel').waitFor(); await s.waitForTimeout(300); if (svar) await bild('spel' + i);
    if (i === 4) { assert.match(await s.locator('#regelrad').textContent(), /minnet: \d/);
      { // bitarna är låsta medan man tittar: varken tryck, drag eller tangent gör något
        const last = async (vad) => { const f = await lage(), m = f.mal[0], x = f.ruta.x + m.x, y = f.ruta.y + m.y; await s.mouse.click(x, y); await s.keyboard.press('r'); await s.keyboard.press('f'); await s.mouse.move(x, y); await s.mouse.down(); await s.mouse.move(f.ruta.x + f.g.x + 1.5 * f.g.r, f.ruta.y + f.g.y + 1.5 * f.g.r, { steps: 3 }); await s.mouse.up(); const e = await lage(); assert.deepEqual(e.bitar.map((q) => [q.celler, q.pos]), f.bitar.map((q) => [q.celler, q.pos]), vad); assert.ok(await s.locator('#vand').isDisabled()); assert.ok(await s.locator('#tom').isDisabled()); };
        await last('låst vid start'); await bild('last' + svar);
        if (!svar) { // Töm visar formen igen, och då är det låst på nytt
          await dold(); const f = await lage(), l = f.losning.find((q) => q.celler.length !== 4 || new Set(q.celler.map((c) => c[0])).size !== 2 || new Set(q.celler.map((c) => c[1])).size !== 2); assert.equal(f.sedda.length, 0); /* inte en kvadrat, den ser likadan ut när den vrids */ await s.mouse.click(f.ruta.x + f.mal[l.bit].x, f.ruta.y + f.mal[l.bit].y); assert.notDeepEqual((await lage()).bitar[l.bit].celler, f.bitar[l.bit].celler, 'går att rotera efteråt');
          await s.evaluate(async () => { const t = (await import('/js/spel.js')).testlage(); const q = t.losning[0], x = Math.min(...q.celler.map((c) => c[0])), y = Math.min(...q.celler.map((c) => c[1])); Object.assign(t.bitar[q.bit], { celler: q.celler.map(([a, d]) => [a - x, d - y]), pos: [x, y] }); });
          await s.evaluate(() => { document.getElementById('tom').disabled = false; }); await s.click('#tom'); assert.ok((await lage()).sedda.length > 0, 'formen syns igen'); await last('låst efter Töm');
        }
      } await dold(); assert.doesNotMatch(await s.locator('#regelrad').textContent(), /minnet: /); await s.waitForTimeout(600); if (svar) await bild('dold'); }
    if (i === 4) { const { losning } = await lage(); assert.equal(losning.length, svar ? 3 : 2); assert.equal((await lage()).sedda.length, 0, 'helt dold'); }
    await los(); await s.click('text=Till testsidan');
  }
  await s.locator('.regelkort').nth(1).locator('text=Behåll').click(); await s.reload(); await s.locator('#regeltest').waitFor(); assert.equal(await s.locator('.regelkort').nth(1).locator('[aria-pressed=true]').textContent(), 'Behåll'); assert.match(await s.locator('.regelkort').nth(1).textContent(), /Lätt: .*1 st.*Svår: /);
  assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await bild('efter'); assert.deepEqual(fel, []); await b.close(); console.log('Testsidan fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 800)); process.exit(1); });
