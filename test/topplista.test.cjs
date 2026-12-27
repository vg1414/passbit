// Topplistan mot låtsasservern: namnfrågan, ordningen, äldre dagar och egen plats långt ner. Kör: node test/topplista.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ viewport: { width: +bredd, height: +bredd > 600 ? 850 : 740 }, deviceScaleFactor: 2 }), s = await c.newPage(), fel = [];
  s.on('pageerror', (e) => fel.push(String(e))); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
  const url = `http://localhost:${port}/?testnat`, bild = async (n) => { assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'skrollar i sidled'); await s.screenshot({ path: `${ut}/topp-${n}-${bredd}.png` }); };
  await s.goto(url); const nu = Date.parse(await s.evaluate(async () => (await import('/js/topplista.js')).idag()) + 'T00:00Z') / 864e5;
  const fyll = (nr, l) => s.evaluate(([nr, l]) => { const a = JSON.parse(localStorage.latsas || '{}'); (a.topplista ??= {})[nr] = Object.fromEntries(l.map(([namn, tid], i) => ['x' + i, { namn, tid, dag: nr, nar: i }])); localStorage.latsas = JSON.stringify(a); }, [nr, l]);
  await fyll(nu, [['Kim', 45100], ['Alva', 38400], ['Noor', 61900], ['Elliot', 74300], ['Maximiliane <b>', 88200]]); await fyll(nu - 1, [['Alexandrabella', 40000], ['Bo', 50000]]); await fyll(nu - 2, [['Bo', 40000], ['N.a.z.i 99', 50000]]);
  await s.waitForTimeout(1700); await bild('start'); await s.click('#startTopp'); await s.locator('#toppFot:has-text("5 har klarat")').waitFor(); await s.click('#toppBak'); assert.ok(await s.locator('#start').isVisible(), 'tillbaka till startsidan');
  await s.click('[data-till=sjalv]'); await s.click('#tillTopp'); await s.click('#toppBak'); assert.ok(await s.locator('#sjalv').isVisible(), 'tillbaka till Spela själv'); await bild('sjalv'); await s.click('#tillTopp'); await s.locator('#toppFot:has-text("5 har klarat")').waitFor(); assert.equal(await s.locator('.gata').count(), 1); await s.waitForTimeout(500); await bild('bygger'); await s.waitForTimeout(1500); await bild('ospelad');
  assert.match(await s.locator('#pall').getAttribute('aria-label'), /^1: Alva, 0:38,4\. 2: Kim, 0:45,1\. 3: Noor/);
  // Klarat banan utan namn: frågan kommer, sedan plats 3.
  await s.evaluate((d) => localStorage.setItem('pb-dag', JSON.stringify({ datum: d, tid: 52700, svit: 1 })), new Date(nu * 864e5).toISOString().slice(0, 10));
  await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('#tillTopp'); await s.locator('.namnfalt').waitFor(); await s.waitForTimeout(1800); await bild('namn'); await s.fill('.namnfalt', 'H1tl3r'); await s.click('text=Var med'); assert.match(await s.locator('#notis').textContent(), /annat namn/); assert.equal(await s.evaluate(() => localStorage.getItem('pb-namn')), null); await s.fill('.namnfalt', 'Robin'); await s.click('text=Var med');
  await s.locator('#toppFot:has-text("6 har klarat")').waitFor(); assert.match(await s.locator('#pall').getAttribute('aria-label'), /3: Du, 0:52,7/); assert.equal(await s.locator('.gata, .namnfalt').count(), 0); assert.equal(await s.locator('.topprad').count(), 3); await s.waitForTimeout(1800); await bild('klar');
  await s.locator('.dag').nth(-2).click(); await s.locator('#toppFot:has-text("2 har klarat")').waitFor(); await s.waitForTimeout(1800); await bild('igar');
  await s.locator('.dag').nth(-3).click(); await s.locator('#toppFot:has-text("2 har klarat")').waitFor(); await s.waitForTimeout(200); assert.match(await s.locator('#pall').getAttribute('aria-label'), /1: Bo.*2: Spelare/, 'ett stötande namn som smitit förbi visas inte');
  await s.locator('.dag').first().click(); await s.locator('#toppFot:has-text("Ingen klarade")').waitFor(); assert.ok(await s.locator('#pall').isHidden());
  // Fler än femtio: egen rad med rätt plats.
  await s.evaluate((nr) => { const a = JSON.parse(localStorage.latsas), u = sessionStorage.uid; const mig = a.topplista[nr][u]; a.topplista[nr] = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['y' + i, { namn: 'S' + i, tid: 10000 + i * 100, dag: nr, nar: i }])); a.topplista[nr][u] = mig; localStorage.latsas = JSON.stringify(a); }, nu);
  await s.locator('.dag').last().click(); await s.locator('.topprad.jag').waitFor(); assert.equal(await s.locator('.topprad.jag .p').textContent(), '61'); assert.equal(await s.locator('.topprad').count(), 48);
  assert.deepEqual(fel, []); await b.close(); console.log('Topplistan är rätt, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
