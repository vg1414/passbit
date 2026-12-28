// Statistiksidan: rätt siffror, inget utanför skärmen, tomt läge, ny duell syns direkt, sparat visas utan nät. Kör: node test/statistik.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/test/lobbydemo.html`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], mobil = +bredd < 600;
  const oppna = async (s) => { const c = await b.newContext({ viewport: { width: +bredd, height: 812 }, deviceScaleFactor: 2, hasTouch: mobil, isMobile: mobil }), p = await c.newPage(); p.on('pageerror', (e) => fel.push(String(e))); p.on('console', (q) => q.type() === 'error' && fel.push(q.text())); await p.goto(`${url}?m=tur&s=${s}`); await p.locator('.parti').first().waitFor(); await p.click('[data-till=stat]'); await p.locator('#statVy > *').first().waitFor(); return p; };
  const kolla = async (p, namn) => { await p.waitForTimeout(900); const f = await p.evaluate(() => { const ut = []; if (document.documentElement.scrollWidth > innerWidth) ut.push('sidan skrollar i sidled');
    for (const e of document.querySelectorAll('#statVy b, #statVy span, #statVy em, #statVy small')) { const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), k = e.closest('.sruta, .shuvud, .smot')?.getBoundingClientRect(); if (k && !e.closest('.snamn') && (a.left < k.left || a.right > k.right + 0.5 || a.bottom > k.bottom)) ut.push(`"${e.textContent}" utanför rutan`); }
    for (const r of document.querySelectorAll('.smot')) if (r.querySelector('.snamn').getBoundingClientRect().right > r.querySelector('.sstall').getBoundingClientRect().left) ut.push('namnet krockar med ställningen'); return ut; });
    assert.deepEqual(f, [], namn); await p.screenshot({ path: `${ut}/statistik-${namn}-${bredd}.png`, fullPage: true }); };
  const p = await oppna('mycket'); await kolla(p, 'mycket');
  assert.deepEqual(await p.locator('.sandel').allTextContents(), ['56 %vunna dueller', '27spelade']); assert.deepEqual(await p.locator('.stal > span').allTextContents(), ['15Vunna', '3Oavgjorda', '9Förlorade']);
  assert.deepEqual(await p.locator('.sruta b').allTextContents(), ['2', '6', '64 av 113', '2 tim 29 min', '0:06,2', '0:21,4', '1:23,9']); assert.deepEqual(await p.locator('.smot').evaluateAll((e) => e.map((q) => q.getAttribute('aria-label'))), ['Alex: 8 vunna, 5 förlorade, 2 oavgjorda', 'Maximiliana W: 2 vunna, 4 förlorade, 1 oavgjorda', 'Farmor Gun: 4 vunna, 0 förlorade', 'Elis: 1 vunna, 0 förlorade']);
  { const [v, o, f] = await p.locator('.shuvud .stapel i').evaluateAll((e) => e.map((i) => i.getBoundingClientRect().width)); assert.ok(Math.abs(v / f - 15 / 9) < 0.03 && Math.abs(o / f - 3 / 9) < 0.03, `stapeln: ${v} ${o} ${f}`); }
  // En duell till räknas in medan sidan är öppen.
  await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('latsas')); a.stats.jag.spelade = 28; a.stats.jag.vunna = 16; localStorage.setItem('latsas', JSON.stringify(a)); dispatchEvent(new Event('storage')); }); await p.locator('.sandel >> text=57 %').waitFor(); assert.equal(await p.locator('.sandel').nth(1).textContent(), '28spelade');
  await p.click('#stat .ikon'); await p.locator('.parti').first().waitFor(); assert.ok(await p.locator('#stat').isHidden());
  // Utan svar från nätet visas det som sparades senast.
  await p.evaluate(async () => { (await (await import('/js/nat.js')).anslut()).lyssna = () => { throw new Error('inget nät'); }; }); await p.click('[data-till=stat]'); await p.locator('.sandel >> text=57 %').waitFor(); assert.match(await p.locator('#statFot').textContent(), /senast.*internet/);
  for (const s of ['max', 'lite']) { const q = await oppna(s); await kolla(q, s); if (s === 'lite') { assert.deepEqual(await q.locator('.sandel').allTextContents(), ['1spelad duell']); assert.doesNotMatch(await q.locator('#statVy').textContent(), /NaN|undefined|null/); } }
  const t = await oppna('tom'); await kolla(t, 'tom'); await t.click('text=Utmana någon >> visible=true'); await t.locator('#ny').waitFor();
  await b.close(); assert.deepEqual(fel, []); console.log('Statistiktestet klart, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
