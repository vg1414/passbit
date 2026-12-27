// Matchkorten på startsidan: rätt text på rätt plats, bara ändrade kort byggs om, ta bort, öppna. Kör: node test/lobby.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/test/lobbydemo.html`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], mobil = +bredd < 600;
  const oppna = async (m) => { const c = await b.newContext({ viewport: { width: +bredd, height: 812 }, deviceScaleFactor: 2, hasTouch: mobil, isMobile: mobil }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(String(e))); s.on('console', (q) => q.type() === 'error' && fel.push(q.text())); await s.goto(url + (m ? '?m=' + m : '')); await s.locator('.parti').first().waitFor(); await s.waitForTimeout(900); return s; };
  // Varje text ska synas inuti sitt eget kort och inte krocka med en annan. (En gång låg alla i en hög i skärmens hörn.)
  const kolla = async (s, namn) => {
    const f = await s.evaluate(() => { const ut = []; if (document.documentElement.scrollWidth > innerWidth) ut.push('sidan skrollar i sidled');
      for (const k of document.querySelectorAll('.parti')) { const K = k.getBoundingClientRect(), vem = k.querySelector('.pnamn').textContent, r = Object.fromEntries(['.pnamn', '.pstall', '.prutor', '.plage'].map((q) => { const e = k.querySelector(q), g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), c = e.getBoundingClientRect(); return [q, { l: Math.max(a.left, c.left), r: Math.min(a.right, c.right), t: a.top, b: a.bottom }]; }));
        for (const [q, a] of Object.entries(r)) { if (a.r - a.l < 5 || a.l < K.left || a.r > K.right || a.t < K.top || a.b > K.bottom) ut.push(`${vem}: ${q} utanför kortet`); for (const [q2, c] of Object.entries(r)) if (q < q2 && Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 3) ut.push(`${vem}: ${q} krockar med ${q2}`); } } return ut; });
    assert.deepEqual(f, [], namn); await s.locator('#matcher').screenshot({ path: `${ut}/lobby-${namn}-${bredd}.png` });
  };
  const s = await oppna(); await kolla(s, 'alla'); const lagen = await s.locator('.plage').allTextContents();
  assert.deepEqual(lagen, ['Spela rond 3', 'Spela rond 1', 'Spela rond 2', '2 ronder kvar', 'Du vann', 'Maximiliana Wvann']); assert.equal(await s.locator('#matchTurer').textContent(), 'Din tur i 3');
  assert.deepEqual(await s.locator('.parti').first().locator('.prutor i').evaluateAll((e) => e.map((i) => i.className)), ['min', 'hans', 'andra nu', '', '']); assert.equal(await s.locator('.forlust .pbit.h .pkrona').count(), 1); assert.equal(await s.locator('.pkrona').count(), 2);
  // Motståndaren spelar en rond: bara det kortet byts ut.
  await s.evaluate(async () => { document.querySelectorAll('.parti').forEach((k, i) => { k.nummer = i; }); await (await (await import('/js/nat.js')).anslut()).skriv({ 'matcher/ABCDEH/tider/1/3': 200000 }); }); await s.waitForTimeout(200);
  assert.deepEqual(await s.evaluate(() => [...document.querySelectorAll('.parti')].map((k) => k.nummer ?? 'nytt')), [0, 1, 2, 'nytt', 4, 5]); assert.equal(await s.locator('.plage').nth(3).textContent(), '1 rond kvar');
  // En enda rad som dras i sidled: höjden är densamma hur många matcherna än är.
  const [bred, syns] = await s.evaluate(() => { const l = document.getElementById('matchLista'); return [l.scrollWidth, l.clientWidth]; }); assert.ok(bred > syns, `raden ${bred} av ${syns}`); assert.ok((await s.locator('#matcher').boundingBox()).height < 145, 'matcherna tar för mycket plats');
  // Ta bort frågar först, och tar rätt match.
  await s.locator('.pbort').nth(1).click(); await s.click('#ark >> text=Avbryt'); assert.equal(await s.locator('.parti').count(), 6); await s.locator('.pbort').nth(1).click(); await s.click('#ark >> text="Ta bort"'); await s.waitForTimeout(200); assert.equal(await s.locator('.parti').count(), 5); assert.ok(!(await s.locator('.pnamn').allTextContents()).includes('Farmor Gun'));
  await s.locator('.parti').last().scrollIntoViewIfNeeded(); await s.locator('.parti').last().locator('.oppna').click(); await s.locator('text=Maximiliana W vann matchen').waitFor(); await s.click('#match .ikon'); await s.locator('.parti').first().waitFor(); assert.equal(await s.locator('.parti').count(), 5);
  await s.locator('.parti').first().click(); await s.locator('#match >> text=Spela rond 3').click(); await s.waitForTimeout(400); await s.click('#spelBak'); await s.click('#match .ikon'); await s.locator('.plage:text-is("Fortsätt rond 3")').waitFor(); // påbörjad rond
  for (const m of ['forlust', 'vantar,vann', 'sokes', 'vann,forlust']) { const q = await oppna(m); await kolla(q, m.replace(',', '-')); { const [l, k] = await q.evaluate(() => [document.getElementById('matchLista').scrollWidth - document.getElementById('matchLista').clientWidth, document.querySelectorAll('.parti').length]); assert.ok(l <= 0, `${k} kort ska få plats utan att dra`); } await q.context().close(); }
  await b.close(); assert.deepEqual(fel, []); console.log('Lobbytestet klart, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
