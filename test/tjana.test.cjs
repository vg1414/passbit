// Intjänade ledtrådar: jättenivån, pusselbilden och dagens bana ger en gång var, tre dagar i rad ger en extra, och taket hålls. Kör: node test/tjana.test.cjs <port> <bildmapp> [bredd] [del 1–3: Resan, taket, dagens bana]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs'), [, , port, ut, bredd = '375', del] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], url = `http://localhost:${port}/?testnat`;
  const ny = async (mer) => { const s = await (await b.newContext({ ...mer, viewport: { width: +bredd, height: 667 }, deviceScaleFactor: 2 })).newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.goto(url); return s; };
  const spara = (s, o) => s.evaluate((o) => { for (const k in o) localStorage.setItem('pb-' + k, JSON.stringify(o[k])); }, o), antal = (s) => s.evaluate(() => JSON.parse(localStorage['pb-tips']).antal), rad = (s) => s.locator('.tjanad').evaluateAll((l) => l.map((r) => r.getAttribute('aria-label')));
  const bild = async (s, n) => { await s.waitForFunction(() => { const r = document.querySelector('.tjanad'); return !r.classList.contains('vantar') && +r.dataset.tanda === JSON.parse(localStorage['pb-tips']).antal; }, null, { timeout: 15000 }); /* lamporna är tända */ await s.waitForTimeout(700); assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#klarKnappar').getBoundingClientRect().bottom <= innerHeight), 'får plats: ' + n); await s.screenshot({ path: `${ut}/tjana-${n}-${bredd}.png` }); };
  const tipsa = async (s, kvar) => { while (await s.locator('#klar').isHidden()) await s.evaluate(async (antal) => { const satt = (n) => localStorage.setItem('pb-tips', JSON.stringify({ antal: n, datum: '2999-01-01' })), k = document.getElementById('tips'); if (!k.disabled && document.getElementById('klar').hidden) { satt(99); k.click(); satt(antal); } await new Promise((r) => setTimeout(r, 60)); }, kvar); }; // löser med ledtrådar, men lämnar bara kvar så många
  const karta = async (s) => { await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('#sjalv [data-till=resa]'); };

  const resan = async () => {
    const s = await ny(); await spara(s, { resa: { klara: 8 }, regler: ['roran', 'sten', 'minne', 'dimma'], tips: { antal: 1, datum: '2999-01-01' } });
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 1); assert.deepEqual(await rad(s), [], 'en vanlig nivå ger inget'); assert.equal(await antal(s), 1);
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 1); assert.deepEqual(await rad(s), ['+1 ledtråd. Du har 2 av 7.']); assert.equal(await antal(s), 2); await bild(s, 'jatte');
    await s.click('text=Pussla ihop bilden'); await s.click('#albumLagg'); await tipsa(s, 2); assert.deepEqual(await rad(s), ['+2 ledtrådar. Du har 4 av 7.']); assert.equal(await antal(s), 4); await bild(s, 'pussel');
    await karta(s); await s.click('#tillAlbum'); await s.locator('.bildruta').first().click(); await s.click('text=Lägg igen'); await tipsa(s, 4); assert.deepEqual(await rad(s), [], 'samma bild ger bara en gång'); assert.equal(await antal(s), 4);
  };
  const dagliga = async () => { // en för varje dag man öppnar spelet
    const s = await ny(), satt = (antal, sedan) => s.evaluate(async ([antal, sedan]) => { const { idag } = await import('/js/topplista.js'); localStorage['pb-tips'] = JSON.stringify({ antal, datum: new Date(Date.parse(idag()) - sedan * 864e5).toISOString().slice(0, 10) }); }, [antal, sedan]); assert.equal(await antal(s), 3, 'ny spelare');
    for (const [fore, sedan, efter] of [[0, 1, 1], [3, 1, 4], [2, 9, 3], [6, 1, 7], [7, 1, 7], [4, 0, 4]]) { await satt(fore, sedan); await s.goto(url); assert.equal(await antal(s), efter, `${fore} för ${sedan} dagar sedan`); await s.goto(url); assert.equal(await antal(s), efter, 'bara en gång per dag'); }
    await satt(5, 1); await s.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); assert.equal(await antal(s), 6, 'appen låg i bakgrunden över natten');
  };
  const taket = async () => {
    await dagliga();
    const s = await ny(); await spara(s, { resa: { klara: 19 }, varldsbilder: [0], regler: ['roran', 'sten', 'minne', 'dimma'], tips: { antal: 7, datum: '2999-01-01' } });
    await karta(s); await s.click('#resaSpela'); await tipsa(s, 7); assert.deepEqual(await rad(s), ['Du har redan 7 ledtrådar, fler får inte plats.']); assert.equal(await antal(s), 7); await bild(s, 'fullt');
    await s.click('text=Pussla ihop bilden'); await s.click('#albumLagg'); await tipsa(s, 6); assert.deepEqual(await rad(s), ['+1 ledtråd. Du har 7 av 7.'], 'bara det som får plats'); assert.equal(await antal(s), 7);
  };
  // Dagens bana. fore: vad som är sparat sedan tidigare dagar, sedan: hur många dagar sedan.
  const dagsida = async (tips, svit, sedan = 1, tid = 60000, mer) => {
    const s = await ny(mer); if (tips !== null) await spara(s, { tips: { antal: tips, datum: '2999-01-01' } });
    if (svit) await s.evaluate(async ([svit, sedan, tid]) => { const { idag } = await import('/js/topplista.js'); localStorage['pb-dag'] = JSON.stringify({ datum: new Date(Date.parse(idag()) - sedan * 864e5).toISOString().slice(0, 10), tid, svit }); }, [svit, sedan, tid]);
    await s.goto(url); await s.click('[data-till=sjalv]'); return s;
  };
  const losDagens = async (s) => {
    const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage()); await s.click('#dagens'); await s.waitForTimeout(1200);
    for (const l of (await lage()).losning) for (let om = 0; ; om++) { // om: en belastad dator kan hinna hålla biten så länge att den vänds, då läggs den en gång till
      const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
      for (let i = 0; ; i++) { t = await lage(); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); const m = t.mal[l.bit]; if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + m.x, t.ruta.y + m.y); }
      const m = t.mal[l.bit], w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1;
      await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); const ner = Date.now(); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.2) * t.g.r, t.ruta.y + t.g.y + (y + h / 2 - 0.2) * t.g.r, { steps: 4 }); const sen = Date.now() - ner > 300; await s.mouse.up();
      const efter = (await lage()).bitar[l.bit]; if (sen && om < 4 && String(efter.pos) !== `${x},${y}`) continue; assert.deepEqual([efter.pos, efter.celler.map(String).sort() + ''], [[x, y], vill], `bit ${l.bit} hamnade rätt`); break;
    }
    await s.locator('#klar').waitFor({ timeout: 3000 });
  };
  const svit = (s) => s.evaluate(() => JSON.parse(localStorage['pb-dag']).svit), marke = async (s) => { await s.click('#klarKnappar >> text=Klar'); return (await s.locator('#dagSvit').isVisible()) ? s.locator('#dagSvit').textContent() : null; };
  const TVA = ' Två dagar till i rad ger en extra ledtråd.', EN = ' En dag till i rad ger en extra ledtråd.', gav = (n) => ` ${n} dagar i rad gav en extra ledtråd.`;
  const dagens = async () => {
    const fall = [
      ['dagens', [null, 0], '+1 ledtråd. Du har 4 av 7.' + TVA, 4, 1, null],
      ['dag2', [3, 1], '+1 ledtråd. Du har 4 av 7.' + EN, 4, 2, '2 dagar i rad'],
      ['dag3', [3, 2], '+2 ledtrådar. Du har 5 av 7.' + gav(3), 5, 3, '3 dagar i rad'],
      ['dag4', [0, 3], '+1 ledtråd. Du har 1 av 7.' + TVA, 1, 4, '4 dagar i rad'],
      ['dag6', [5, 5], '+2 ledtrådar. Du har 7 av 7.' + gav(6), 7, 6, '6 dagar i rad'],
      ['nastan', [6, 2], '+1 ledtråd. Du har 7 av 7.' + gav(3), 7, 3, '3 dagar i rad'],
      ['dagfullt', [7, 2], 'Du har redan 7 ledtrådar, fler får inte plats. 3 dagar i rad.', 7, 3, '3 dagar i rad'],
      ['missad', [3, 2, 2], '+1 ledtråd. Du har 4 av 7.' + TVA, 4, 1, null], // en dag emellan
      ['uppgiven', [3, 2, 1, 3600000], '+1 ledtråd. Du har 4 av 7.' + TVA, 4, 1, null], // gav upp i går, sparat av en äldre version som räknade den dagen
    ];
    const spar = async () => { for (let f; (f = fall.shift()); ) { // tre spår samtidigt, varje fall har en egen webbläsarprofil
      const [namn, sparat, vantat, antalEfter, svitEfter, dagmarke] = f, s = await dagsida(...sparat); await losDagens(s); assert.deepEqual(await rad(s), [vantat], namn); assert.equal(await antal(s), antalEfter, namn); assert.equal(await svit(s), svitEfter, namn); await bild(s, namn); assert.equal(await marke(s), dagmarke, namn);
      await s.goto(url); await s.click('[data-till=sjalv]'); assert.ok(await s.locator('#dagens').isDisabled(), 'bara en gång per dag'); assert.equal(await antal(s), antalEfter); await s.context().close();
    } };
    const mitti = async () => { // man går vidare medan kalenderbladen är i luften
      const s = await dagsida(3, 2); await losDagens(s); await s.waitForTimeout(2600); assert.ok(await s.locator('.tjanad.vantar').count(), 'animationen pågår'); await s.click('#klarKnappar >> text=Klar'); assert.equal(await antal(s), 5, 'sparas direkt'); assert.equal(await s.locator('#dagSvit').textContent(), '3 dagar i rad'); await s.waitForFunction(() => document.getElementById('effekter').hidden, null, { timeout: 8000 });
      const l = await dagsida(3, 2, 1, 60000, { reducedMotion: 'reduce' }); await losDagens(l); assert.deepEqual(await rad(l), ['+2 ledtrådar. Du har 5 av 7.' + gav(3)]); assert.equal(await l.locator('.tjanad').getAttribute('data-tanda'), '5', 'mindre rörelse: klart direkt'); await bild(l, 'lugn');
    };
    await Promise.all([spar(), spar(), spar(), mitti()]);
    const g = await dagsida(3, 2); assert.equal(await g.locator('#dagSvit').textContent(), '2 dagar i rad'); await g.click('#dagens'); await g.click('#geUpp'); await g.click('#ark >> text=Visa lösningen >> nth=1'); await g.locator('#klar').waitFor(); assert.deepEqual(await rad(g), [], 'att ge upp ger inget'); assert.equal(await antal(g), 3); assert.equal(await svit(g), 0, 'att ge upp bryter raden'); assert.equal(await marke(g), null);
  };
  await Promise.all([resan, taket, dagens].filter((_, i) => !del || +del === i + 1).map((f) => f())); assert.deepEqual(fel, []); await b.close(); console.log('Intjänade ledtrådar fungerar, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
