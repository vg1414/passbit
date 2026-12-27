// Ledtrådens animationer: slumpen, att biten hamnar rätt, att lämna mitt i, sista biten och specialnivåerna. Kör: node test/ledtrad.test.cjs <port> [del 1–3, annars alla]
const assert = require('assert/strict'), { chromium } = require('./pw.cjs'); const [, , port, del] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await b.newPage({ viewport: { width: 360, height: 667 } }), fel = []; s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.clock.install({ time: new Date('2026-12-27T12:00:00Z') });
  const url = `http://localhost:${port}/?testnat`, lage = () => s.evaluate(async () => { const l = (await import('/js/spel.js')).testlage(); return { slut: l.slut, bitar: l.bitar.map((q) => ({ pos: q.pos, fast: q.fast, x: q.x, y: q.y, s: q.s, vink: q.vink, speg: q.speg, celler: q.celler })), mal: l.mal, losning: l.losning, ruta: l.ruta, g: l.g }; }), antal = () => s.evaluate(() => JSON.parse(localStorage['pb-tips']).antal), tryck = () => s.evaluate(() => document.getElementById('tips').click());
  const oppna = async (klara) => { await s.goto(url); await s.evaluate((k) => { localStorage.setItem('pb-resa', JSON.stringify({ klara: k })); localStorage.setItem('pb-regler', '["roran","sten","minne","dimma"]'); localStorage.setItem('pb-varldsbilder', '[0,1,2,3,4,5,6,7,8,9]'); }, klara); await s.goto(url); await s.click('[data-till=sjalv]'); await s.click('#sjalv [data-till=resa]'); await s.click('#resaSpela'); await s.clock.runFor(1200); };
  await s.goto(url); await s.evaluate(() => localStorage.setItem('pb-tips', JSON.stringify({ antal: 50, datum: '2999-01-01' }))); await oppna(36);
  if (!del || del === '1') {
  // slumpen: alla tre kommer lika ofta, aldrig samma två gånger i rad
  const dragna = await s.evaluate(async () => { const { slumpaSlag } = await import('/js/ledljus.js'); return Array.from({ length: 900 }, slumpaSlag); }); for (const v of ['gnistan', 'glaset', 'stralkastaren']) { const n = dragna.filter((q) => q === v).length; assert.ok(n > 230 && n < 370, `${v}: ${n} av 900`); } assert.ok(dragna.every((v, i) => v !== dragna[i - 1]), 'aldrig samma två gånger i rad');
  // biten hoppar inte till när animationen börjar, och slutar exakt rätt
  await s.clock.pauseAt(await s.evaluate(() => Date.now() + 1000)); // klockan står still, annars beror det på hur snabb datorn är
  const fore = await lage(); await tryck(); await s.clock.runFor(32); let nu = await lage(); const i = nu.bitar.findIndex((q, j) => q.fast && !fore.bitar[j].fast); assert.ok(i >= 0, 'låst och sparad direkt'); assert.ok(Math.hypot(nu.bitar[i].x - fore.bitar[i].x, nu.bitar[i].y - fore.bitar[i].y) < 2, 'ligger kvar i hyllan först'); assert.equal(await antal(), 49);
  await tryck(); await tryck(); assert.equal(await antal(), 49, 'dubbeltryck kostar inte en till');
  await s.mouse.move(nu.ruta.x + nu.mal[(i + 1) % nu.mal.length].x, nu.ruta.y + nu.mal[(i + 1) % nu.mal.length].y); await s.mouse.down(); await s.mouse.up(); assert.deepEqual((await lage()).bitar[(i + 1) % nu.mal.length].celler, nu.bitar[(i + 1) % nu.mal.length].celler, 'bitarna är låsta under animationen');
  await s.clock.runFor(4000); nu = await lage(); for (const k of ['x', 'y', 's']) assert.ok(Math.abs(nu.bitar[i][k] - nu.mal[i][k]) < 0.01, k); assert.equal(nu.bitar[i].vink, 0); assert.equal(nu.bitar[i].speg, 1); assert.ok(await s.locator('#tips').isEnabled());
  // lämna mitt i: ledtråden är dragen och biten ligger kvar
  await tryck(); await s.clock.runFor(700); await s.click('#spelBak'); await s.clock.runFor(500); await s.click('#resaSpela'); await s.clock.runFor(1200); assert.equal((await lage()).bitar.filter((q) => q.fast).length, 2); assert.equal(await antal(), 48);
  } if (!del || del === '2') {
  // lämna mitt i sista ledtråden: nivån är klar när man kommer tillbaka
  while ((await lage()).bitar.filter((q) => !q.fast).length > 1) { await tryck(); await s.clock.runFor(3500); } await tryck(); await s.clock.runFor(500); assert.ok(!(await lage()).slut, 'inte klar förrän biten landar'); await s.click('#spelBak'); await s.clock.runFor(500); await s.click('#resaSpela'); await s.clock.runFor(600); assert.ok((await lage()).slut, 'klar när man kommer tillbaka'); assert.match(await s.locator('#klarText').textContent(), /Nivå 37 klar/);
  // sista ledtråden vanliga vägen, och fel lagd bit som flyttas
  await oppna(40); let n = 0; while (!(await lage()).slut && n++ < 20) { await tryck(); await s.clock.runFor(2600); } assert.match(await s.locator('#klarText').textContent(), /Nivå 41 klar/);
  } if (!del || del === '3') {
  // specialnivåerna: röran, sten, minne, dimma
  for (const k of [4, 14, 24, 34, 9]) { await oppna(k); await s.clock.runFor(9000); await tryck(); await s.clock.runFor(4000); assert.ok((await lage()).bitar.some((q) => q.fast), 'nivå ' + (k + 1)); }
  } if (!del || del === '1') {
  // varje vridning och spegling: där biten ritas först är samma form som den hade i hyllan
  assert.equal(await s.evaluate(async () => { const { vridning } = await import('/js/ledljus.js'), { rotera, vand, normera } = await import('/js/pussel.js'); let fel = 0; for (const form of [[[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [1, 2], [2, 2]]]) for (const sp of [0, 1]) for (let k = 0; k < 4; k++) { let ny = sp ? vand(form) : normera(form); for (let j = 0; j < k; j++) ny = rotera(ny); const v = vridning(form, ny), c = Math.round(Math.cos(v.vink)), d = Math.round(Math.sin(v.vink)); if (String(normera(ny.map(([x, y]) => [v.speg * (x * c - y * d), x * d + y * c]))) !== String(normera(form)) || Math.abs(v.vink) > Math.PI + 0.01) fel++; } return fel; }), 0, 'vridningen stämmer');
  // mindre rörelse: ingen animation
  const t = await b.newPage({ reducedMotion: 'reduce', viewport: { width: 360, height: 667 } }); t.on('pageerror', (e) => fel.push(e.stack)); await t.goto(url); await t.evaluate(() => { localStorage.setItem('pb-resa', '{"klara":36}'); }); await t.goto(url); await t.click('[data-till=sjalv]'); await t.click('#sjalv [data-till=resa]'); await t.click('#resaSpela'); await t.click('#tips'); assert.ok(await t.locator('#tips').isEnabled(), 'direkt utan animation');
  }
  assert.deepEqual(fel, []); console.log('Ledtråden fungerar', del ? 'del ' + del : ''); await b.close();
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
