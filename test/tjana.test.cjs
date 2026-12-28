// Intjänade ledtrådar: jättenivån, pusselbilden och dagens bana ger en gång var, och taket hålls. Kör: node test/tjana.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs'), [, , port, ut, bredd = '375'] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], url = `http://localhost:${port}/?testnat`;
  const ny = async () => { const s = await (await b.newContext({ viewport: { width: +bredd, height: 667 }, deviceScaleFactor: 2 })).newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.goto(url); return s; };
  const spara = (s, o) => s.evaluate((o) => { for (const k in o) localStorage.setItem('pb-' + k, JSON.stringify(o[k])); }, o), antal = (s) => s.evaluate(() => JSON.parse(localStorage['pb-tips']).antal), rad = (s) => s.locator('.tjanad').evaluateAll((l) => l.map((r) => r.getAttribute('aria-label')));
  const bild = async (s, n) => { await s.waitForFunction(() => { const r = document.querySelector('.tjanad'); return !r.classList.contains('vantar') && +r.dataset.tanda === JSON.parse(localStorage['pb-tips']).antal; }, null, { timeout: 15000 }); /* lamporna är tända */ await s.waitForTimeout(700); assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#klarKnappar').getBoundingClientRect().bottom <= innerHeight), 'får plats: ' + n); await s.screenshot({ path: `${ut}/tjana-${n}-${bredd}.png` }); };
  const tipsa = async (s, kvar) => { while (await s.locator('#klar').isHidden()) await s.evaluate(async (antal) => { const satt = (n) => localStorage.setItem('pb-tips', JSON.stringify({ antal: n, datum: '2999-01-01' })), k = document.getElementById('tips'); if (!k.disabled && document.getElementById('klar').hidden) { satt(99); k.click(); satt(antal); } await new Promise((r) => setTimeout(r, 60)); }, kvar); }; // löser med ledtrådar, men lämnar bara kvar så många
  const karta = async (s) => { await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('#sjalv [data-till=resa]'); };

  const resan = async () => {
    const s = await ny(); await spara(s, { resa: { klara: 8 }, regler: ['roran', 'sten', 'minne', 'dimma'], tips: { antal: 1, datum: '2999-01-01' } });
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 1); assert.deepEqual(await rad(s), [], 'en vanlig nivå ger inget'); assert.equal(await antal(s), 1);
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 1); assert.deepEqual(await rad(s), ['+1 ledtråd. Du har 2 av 5.']); assert.equal(await antal(s), 2); await bild(s, 'jatte');
    await s.click('text=Pussla ihop bilden'); await s.click('#albumLagg'); await tipsa(s, 2); assert.deepEqual(await rad(s), ['+2 ledtrådar. Du har 4 av 5.']); assert.equal(await antal(s), 4); await bild(s, 'pussel');
    await karta(s); await s.click('#tillAlbum'); await s.locator('.bildruta').first().click(); await s.click('text=Lägg igen'); await tipsa(s, 4); assert.deepEqual(await rad(s), [], 'samma bild ger bara en gång'); assert.equal(await antal(s), 4);
  };
  const taket = async () => {
    const s = await ny(); await spara(s, { resa: { klara: 19 }, varldsbilder: [0], regler: ['roran', 'sten', 'minne', 'dimma'], tips: { antal: 5, datum: '2999-01-01' } });
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 5); assert.deepEqual(await rad(s), ['Du har redan 5 ledtrådar, fler får inte plats.']); assert.equal(await antal(s), 5); await bild(s, 'fullt');
    await s.click('text=Pussla ihop bilden'); await s.click('#albumLagg'); await tipsa(s, 4); assert.deepEqual(await rad(s), ['+1 ledtråd. Du har 5 av 5.'], 'bara det som får plats'); assert.equal(await antal(s), 5);
  };
  const dagens = async () => {
    const s = await ny(), lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage()); await s.click('[data-till=sjalv]'); await s.click('#dagens'); await s.waitForTimeout(1200);
    for (const l of (await lage()).losning) {
      const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
      for (let i = 0; ; i++) { t = await lage(); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); const m = t.mal[l.bit]; if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + m.x, t.ruta.y + m.y); }
      const m = t.mal[l.bit], w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1;
      await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.2) * t.g.r, t.ruta.y + t.g.y + (y + h / 2 - 0.2) * t.g.r, { steps: 4 }); await s.mouse.up();
    }
    await s.locator('#klar').waitFor({ timeout: 3000 }); assert.deepEqual(await rad(s), ['+1 ledtråd. Du har 4 av 5.']); assert.equal(await antal(s), 4); await bild(s, 'dagens');
    const g = await ny(); await g.click('[data-till=sjalv]'); await g.click('#dagens'); await g.click('#geUpp'); await g.click('#ark >> text=Visa lösningen >> nth=1'); await g.locator('#klar').waitFor(); assert.deepEqual(await rad(g), [], 'att ge upp ger inget');
  };
  await Promise.all([resan(), taket(), dagens()]); assert.deepEqual(fel, []); await b.close(); console.log('Intjänade ledtrådar fungerar, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
