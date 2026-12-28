// Listan Dina matcher: rätt text på rätt plats, kanten med vad som händer nu och när något hände sist, Visa alla, bara ändrade rader byggs om, ta bort, öppna. Kör: node test/lobby.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/test/lobbydemo.html`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], mobil = +bredd < 600;
  const oppna = async (m) => { const c = await b.newContext({ viewport: { width: +bredd, height: 812 }, deviceScaleFactor: 2, hasTouch: mobil, isMobile: mobil }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(String(e))); s.on('console', (q) => q.type() === 'error' && fel.push(q.text())); await s.goto(url + (m ? '?m=' + m : '')); await s.locator('.parti').first().waitFor(); await s.waitForTimeout(900); return s; };
  // Varje text ska synas inuti sin egen rad och inte krocka med en annan. (En gång låg alla i en hög i skärmens hörn.)
  const kolla = async (s, namn) => {
    await s.waitForTimeout(700); // raderna glider in
    const f = await s.evaluate(() => { const ut = []; if (document.documentElement.scrollWidth > innerWidth) ut.push('sidan skrollar i sidled');
      for (const k of document.querySelectorAll('.parti:not([hidden])')) { const K = k.getBoundingClientRect(), vem = k.querySelector('.pnamn').textContent, r = Object.fromEntries(['.pnamn', '.pstall', '.prutor', '.ptext', '.psedan'].flatMap((q) => { const e = k.querySelector(q); if (!e) return []; const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), c = e.getBoundingClientRect(); return [[q, { l: Math.max(a.left, c.left), r: Math.min(a.right, c.right), t: a.top, b: a.bottom }]]; }));
        for (const [q, a] of Object.entries(r)) { if (a.r - a.l < 5 || a.l < K.left || a.r > K.right || a.t < K.top || a.b > K.bottom) ut.push(`${vem}: ${q} utanför raden`); for (const [q2, c] of Object.entries(r)) if (q < q2 && Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 3) ut.push(`${vem}: ${q} krockar med ${q2}`); }
        for (const e of k.querySelectorAll('.ptext span, .psedan')) if (e.scrollWidth > e.clientWidth + 1 && e.textContent !== k.querySelector('.pnamn').textContent) ut.push(`${vem}: "${e.textContent}" är avklippt`); } return ut; });
    assert.deepEqual(f, [], namn); await s.locator('#matcher').screenshot({ path: `${ut}/lobby-${namn}-${bredd}.png` });
  };
  const s = await oppna(), kanter = () => s.locator('.parti').evaluateAll((e) => e.map((k) => [...k.querySelectorAll('.ptext span')].map((q) => q.textContent).join(' '))), synliga = () => s.locator('.parti:visible').count();
  // Tre rader syns från början, resten fälls ut. Då tar matcherna lite plats.
  assert.equal(await synliga(), 3); assert.equal(await s.locator('#matchAlla').textContent(), 'Visa alla 8'); const h = (await s.locator('#matcher').boundingBox()).height; assert.ok(h < 235, 'matcherna tar för mycket plats: ' + h);
  await s.click('#matchAlla'); assert.equal(await synliga(), 8); assert.equal(await s.locator('#matchAlla').textContent(), 'Visa färre'); await kolla(s, 'alla');
  assert.deepEqual(await kanter(), ['Rond 3', 'Rond 1', 'Rond 2', 'Revansch', 'Väntar', 'Visa kod', 'Du vann', 'Maximiliana W vann']);
  assert.deepEqual(await s.locator('.parti').evaluateAll((e) => e.map((k) => k.querySelector('.psedan')?.textContent)), ['12 min sedan', '3 tim sedan', undefined, 'nyss', '1 tim sedan', '11 tim sedan', '1 dygn sedan', '2 dygn sedan']);
  assert.deepEqual(await s.locator('.parti').first().locator('.prutor i').evaluateAll((e) => e.map((i) => i.className)), ['min', 'hans', 'andra nu', '', '']); assert.equal(await s.locator('.vinst .pkrona').count(), 1); assert.equal(await s.locator('.pkrona').count(), 1);
  // Motståndaren spelar en rond: bara den raden byts ut, och tiden blir ny.
  await s.evaluate(async () => { document.querySelectorAll('.parti').forEach((k, i) => { k.nummer = i; }); await (await (await import('/js/nat.js')).anslut()).skriv({ 'matcher/ABCDEH/tider/1/3': 200000, 'matcher/ABCDEH/senast/1': Date.now() }); }); await s.waitForTimeout(200);
  assert.deepEqual(await s.evaluate(() => [...document.querySelectorAll('.parti')].map((k) => k.nummer ?? 'nytt')), [0, 1, 2, 3, 'nytt', 5, 6, 7]); assert.equal(await s.locator('.parti.vantar .psedan').first().textContent(), 'nyss');
  // Ta bort frågar först, och tar rätt match.
  await s.locator('.pbort').nth(1).click(); await s.click('#ark >> text=Avbryt'); assert.equal(await s.locator('.parti').count(), 8); await s.locator('.pbort').nth(1).click(); await s.click('#ark >> text="Ta bort"'); await s.waitForTimeout(200); assert.equal(await s.locator('.parti').count(), 7); assert.ok(!(await s.locator('.pnamn').allTextContents()).includes('Farmor Gun'));
  await s.locator('.parti.forlust .oppna').click(); await s.locator('text=Maximiliana W vann matchen').waitFor(); await s.click('#match .ikon'); await s.locator('.parti').first().waitFor(); assert.equal(await synliga(), 7); // utfälld även efter ett besök i matchen
  await s.click('#matchAlla'); assert.equal(await synliga(), 3);
  await s.locator('.parti').first().click(); await s.locator('#match >> text=Spela rond 3').click(); await s.waitForTimeout(400); await s.click('#spelBak'); await s.click('#match .ikon'); await s.locator('.ptext >> text=Fortsätt').waitFor(); // påbörjad rond
  for (const m of ['forlust', 'vantar,vann', 'sokes', 'vann,forlust,klar']) { const q = await oppna(m); await kolla(q, m.replaceAll(',', '-')); assert.ok(await q.locator('#matchAlla').isHidden(), 'inget att fälla ut'); assert.equal(await q.locator('.parti:visible').count(), m.split(',').length); await q.context().close(); }
  await b.close(); assert.deepEqual(fel, []); console.log('Lobbytestet klart, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
