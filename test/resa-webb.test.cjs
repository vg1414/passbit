// Spelar nivåer i Resan med musen: varje regel, ledtrådar, omladdning, låsta nivåer och när en värld blir klar. Kör: node test/resa-webb.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await b.newPage({ viewport: { width: +bredd, height: +bredd > 600 ? 850 : 667 } }), fel = [], url = `http://localhost:${port}/?testnat`;
  s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
  const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage()), klara = (k) => s.evaluate((k) => localStorage.setItem('pb-resa', JSON.stringify({ klara: k })), k), bild = (n) => s.screenshot({ path: `${ut}/resa-${n}-${bredd}.png` });
  const karta = async () => { await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('[data-till=resa]'); };
  const tryckNiva = async (n) => { // trycker på nivåns ruta på kartan
    const q = await s.locator('#resaKarta').boundingBox(), [x, y] = await s.evaluate(async ([n, w, h]) => { const R = await import('/js/resa.js'), f = R.varldsform(R.varldFor(n)), r = Math.min((w - 16) / f.b, (h - 16) / f.h, 74), [a, d] = f.rutor[(n - 1) % 10]; return [(w - f.b * r) / 2 + (a + 0.5) * r, (h - f.h * r) / 2 + (d + 0.5) * r]; }, [n, q.width, q.height]);
    await s.mouse.click(q.x + x, q.y + y);
  };
  async function dra(t, l, bit = l.bit) {
    const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1, m = t.mal[bit];
    await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.1) * t.g.r, t.ruta.y + t.g.y + (y + h / 2) * t.g.r, { steps: 3 }); await s.mouse.up();
  }
  const vanta = async () => { while (await lage().then((q) => q.titta || q.slut)) await s.waitForTimeout(150); };
  async function los(max = 99) {
    await vanta();
    let n = 0;
    for (const l of (await lage()).losning) {
      { const q = (await lage()).bitar[l.bit]; if (q.fast || q.pos || n++ >= max) continue; }
      const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
      for (let i = 0; ; i++) { t = await lage(); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + t.mal[l.bit].x, t.ruta.y + t.mal[l.bit].y); }
      await dra(t, l); assert.ok((await lage()).bitar[l.bit].pos, 'biten ska ligga');
    }
  }
  await karta(); await s.locator('text=Spela nivå 1').click(); assert.ok(await s.locator('#klocka').isHidden()); assert.ok(await s.locator('#geUpp').isHidden());
  await los(); await s.locator('#klar').waitFor(); assert.equal(await s.locator('#klarText').textContent(), 'Nivå 1 klar! +1\u00a0pusselbit'); await s.click('text=Nästa nivå'); await los(); await s.click('text=Till kartan'); await s.locator('text=Spela nivå 3').waitFor(); await s.waitForTimeout(900);
  for (let n = 5; n <= 95; n += 10) { // alla specialnivåer
    await klara(n - 1); await karta(); await s.click('#resaSpela'); const ark = await s.locator('#ark').isVisible(); assert.equal(ark, n <= 35, 'regeln förklaras första gången: ' + n); if (ark) { assert.ok(await s.locator('.regelfilm').first().isVisible()); await s.click('text=Nu kör vi'); }
    if (n === 5) { assert.equal((await lage()).bitar.length - (await lage()).losning.length, 2, 'två bitar för mycket'); await s.click('#regelrad'); await s.waitForTimeout(400); await bild('regel'); await s.click('text=Fortsätt'); }
    if (n === 25) { // minnet: klockan står still bakom regelrutan, och bitarna börjar om när man kommer tillbaka
      const t0 = (await lage()).titta; assert.ok(t0 > 4000, 'klockan väntar på filmen'); await s.click('#regelrad'); await s.waitForTimeout(400); const a = await lage(); await s.waitForTimeout(700); const c = await lage(); assert.equal(a.titta, c.titta); assert.equal(c.sedda.length, 0, 'formen är dold bakom rutan'); await s.click('text=Fortsätt'); await bild('minne'); await vanta(); await los(1); await karta(); await s.click('#resaSpela'); assert.equal((await lage()).bitar.filter((q) => q.pos).length, 0); }
    if (n === 15) await bild('sten');
    if (n === 35) { await los(2); await s.waitForTimeout(900); await bild('dimma'); await s.reload(); await s.click('[data-till=sjalv]'); await s.click('[data-till=resa]'); await s.click('#resaSpela'); assert.equal((await lage()).bitar.filter((q) => q.pos).length, 2, 'ligger kvar efter omladdning'); await s.click('#tom'); assert.equal((await lage()).bitar.filter((q) => q.pos).length, 0); }
    if (n === 95) { await s.waitForTimeout(400); await bild('tre'); }
    await los(); await s.locator('#klar').waitFor(); assert.equal(await s.evaluate(() => JSON.parse(localStorage['pb-resa']).klara), n);
  }
  // Hoppa över en specialnivå och ta den senare.
  await klara(44); await karta(); await s.click('#resaSpela'); await s.click('#hoppa'); assert.equal(await s.locator('#spelRubrik').textContent(), 'Nivå 46'); assert.ok(await s.locator('#hoppa').isHidden(), 'vanliga nivåer går inte att hoppa över');
  await karta(); assert.equal(await s.locator('#resaInfo').textContent(), 'Värld 5 · 4 av 10 klara'); await bild('hoppad'); assert.deepEqual(await s.evaluate(() => JSON.parse(localStorage['pb-resa'])), { klara: 45, hoppade: [45] });
  await tryckNiva(45); assert.equal(await s.locator('#spelRubrik').textContent(), 'Nivå 45'); await los(); assert.match(await s.locator('#klarText').textContent(), /\+4\u00a0pusselbitar/); await karta(); assert.equal(await s.locator('#resaInfo').textContent(), 'Värld 5 · 5 av 10 klara'); assert.equal((await s.evaluate(() => JSON.parse(localStorage['pb-resa']))).klara, 45);
  { // kartknappen: mitt i en nivå, och bitarna ligger kvar när man kommer tillbaka
    await klara(7); await karta(); await s.click('#resaSpela'); await los(1); await bild('kartknapp'); await s.click('#tillKarta'); await s.locator('text=Spela nivå 8').waitFor(); await s.click('#resaSpela'); assert.equal((await lage()).bitar.filter((q) => q.pos).length, 1); await s.click('#spelBak'); await s.click('#resa .ikon'); await s.click('#nivaer button >> nth=0'); assert.ok(await s.locator('#tillKarta').isHidden(), 'ingen karta i träningen');
  }
  { // flytta Resan till en annan enhet
    await s.evaluate(() => { localStorage.setItem('pb-resa', '{"klara":26,"hoppade":[15]}'); localStorage.setItem('pb-varldsbilder', '[0]'); }); await karta(); await s.click('#flytta'); const kod = await s.locator('#flyttKod').textContent(); await s.waitForTimeout(450); await bild('flytt');
    await s.evaluate(() => { localStorage.setItem('pb-resa', '{"klara":1}'); localStorage.removeItem('pb-varldsbilder'); }); await karta(); await s.click('#flytta'); await s.fill('#flyttIn', 'AAAAAAA'); await s.click('#flyttHamta'); assert.match(await s.locator('#flyttInfo').textContent(), /stämmer inte/); await s.fill('#flyttIn', kod.toLowerCase()); await s.click('#flyttHamta'); await s.locator('text=Spela nivå 27').waitFor(); assert.deepEqual(await s.evaluate(() => [JSON.parse(localStorage['pb-resa']), localStorage['pb-varldsbilder']]), [{ klara: 26, hoppade: [15] }, '[0]']); await s.evaluate(() => localStorage.removeItem('pb-varldsbilder'));
  }
  // Ledtrådar: tre stycken, sedan slut, och ny dag ger en till.
  await s.evaluate(() => { localStorage.removeItem('pb-tips'); localStorage.setItem('pb-varldsbilder', '[0,1,2,3,4,5,6,7,8,9]'); }); await klara(59); await karta(); await s.click('#resaSpela'); await los(1); for (let i = 0; i < 3; i++) await s.click('#tips'); assert.ok(await s.locator('#tips').isDisabled()); assert.equal((await lage()).bitar.filter((q) => q.fast).length, 3);
  await s.click('#tom'); assert.equal((await lage()).bitar.filter((q) => q.pos).length, 3, 'ledtrådarna ligger kvar'); await bild('jatte');
  await s.evaluate(() => { const t = JSON.parse(localStorage['pb-tips']); t.datum = new Date(Date.parse(t.datum) - 864e5).toISOString().slice(0, 10); localStorage['pb-tips'] = JSON.stringify(t); }); await karta(); await s.click('#resaSpela'); assert.equal(await s.locator('#tipsAntal').textContent(), '1');
  await los(); await s.locator('text=Skymningen är klar!').waitFor(); assert.equal(await s.locator('text=Nästa nivå').count(), 0); await s.click('text=Till kartan'); await s.waitForTimeout(1300); await bild('varld'); await s.waitForTimeout(1800); await s.click('text=Till Mossen'); await s.locator('text=Spela nivå 61').waitFor();
  await s.locator('.varld').last().click(); assert.match(await s.locator('#notis').textContent(), /nivå 90/); assert.equal(await s.locator('#resaNamn').textContent(), 'Mossen');
  await s.locator('.varld').first().click(); await s.locator('#resaInfo:has-text("Värld 1 · 10 av 10 klara")').waitFor({ timeout: 4000 }); await s.locator('#varldsbyte').waitFor({ state: 'hidden' }); // spela om en gammal nivå sänker inget
  const q = await s.locator('#resaKarta').boundingBox(); let traff = false; for (let y = q.y + 10; y < q.y + q.height && !traff; y += 25) for (let x = q.x + 10; x < q.x + q.width && !traff; x += 25) { await s.mouse.click(x, y); traff = await s.locator('#spel').isVisible(); } assert.ok(traff); await los(); await s.locator('#klar').waitFor(); assert.equal(await s.evaluate(() => JSON.parse(localStorage['pb-resa']).klara), 60);
  await klara(99); await karta(); await s.click('#resaSpela'); await los(); await s.locator('text=Hundra nivåer klara!').waitFor(); await s.click('text=Till kartan'); await s.locator('text=Till Skogen 2').waitFor(); assert.equal(await s.locator('.varld').count(), 12); await s.waitForTimeout(2800);
  await s.click('text=Till Skogen 2'); await s.locator('text=Spela nivå 101').waitFor(); await s.locator('#varldsbyte').waitFor({ state: 'hidden' }); await bild('skogen2'); await s.click('#resaSpela'); await los(); await s.locator('text=Nivå 101 klar!').waitFor(); assert.equal(await s.locator('.bitrad').count(), 0); await s.waitForTimeout(500); await bild('niva101');
  await klara(109); await karta(); await s.click('#resaSpela'); await los(); await s.click('text=Res till Djupet 2'); await s.locator('text=Spela nivå 111').waitFor({ timeout: 6000 }); await s.locator('#varldsbyte').waitFor({ state: 'hidden' }); assert.equal(await s.locator('#resaNamn').textContent(), 'Djupet 2');
  await s.evaluate(() => { localStorage.setItem('pb-resa', '{"klara":1234,"hoppade":[115,1225]}'); localStorage.setItem('pb-varldsbilder', '[0,1,2,3,4,5,6,7,8,9]'); }); await karta(); await bild('niva1235'); await s.click('#flytta'); const langkod = await s.locator('#flyttKod').textContent(); await s.waitForTimeout(450); await bild('flyttlang'); await s.evaluate(() => localStorage.setItem('pb-resa', '{"klara":3}')); await s.fill('#flyttIn', langkod); await s.click('#flyttHamta'); await s.locator('text=Spela nivå 1235').waitFor(); assert.deepEqual(await s.evaluate(() => JSON.parse(localStorage['pb-resa']).hoppade), [115, 1225]);
  await s.click('#resa .ikon'); assert.equal(await s.locator('#resaText').textContent(), 'Nivå 1235 · Fjället 13'); assert.equal(await s.evaluate(() => document.body.style.getPropertyValue('--sida')), '', 'vanlig bakgrund utanför Resan'); assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await s.click('#nivaer button >> nth=0'); assert.ok(await s.locator('#klocka').isVisible()); assert.ok(await s.locator('#geUpp').isVisible()); assert.ok(await s.locator('#tips').isHidden());
  assert.deepEqual(fel, []); await b.close(); console.log('Resan fungerar, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
