// Pausen i dagens bana och i en match: tiden står still, bitarna göms, och allt ligger kvar efteråt. Kör: node test/paus.test.cjs <port> <bildmapp> [bredd] [del 1–3]. Delarna är fristående och kan köras samtidigt: 1 dagens bana, 2 musiken och minskad rörelse, 3 en match.
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375', del = ''] = process.argv, kor = (n) => !del || +del === n;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], stor = +bredd > 600;
  const ny = async (extra = {}) => { const c = await b.newContext({ viewport: { width: +bredd, height: stor ? 800 : 667 }, deviceScaleFactor: 2, hasTouch: !stor, ...extra }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.goto(`http://localhost:${port}/?testnat`); return s; };
  const oppna = async (s) => { await s.click('[data-till=sjalv]'); await s.click('#dagens'); await s.waitForTimeout(900); };
  const lage = (s) => s.evaluate(async () => (await import('/js/spel.js')).testlage()), bild = (s, n) => s.screenshot({ path: `${ut}/paus-${n}-${bredd}.png` });
  const tills = (s, f) => s.evaluate(async (f) => { const S = await import('/js/spel.js'), prova = new Function('t', 'return ' + f), t0 = Date.now(); while (!prova(S.testlage())) { if (Date.now() - t0 > 9000) throw new Error('väntade på ' + f); await new Promise((r) => setTimeout(r, 10)); } }, f), klar = (s) => tills(s, '!t.pausad');
  const lagen = (t) => t.bitar.map((q) => [q.pos, q.celler]);
  const lagg = async (s, l, slapp = true) => { // vrider en bit rätt och drar den till sin plats
    const x = Math.min(...l.celler.map((q) => q[0])), y = Math.min(...l.celler.map((q) => q[1])), vill = l.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
    for (let i = 0; ; i++) { t = await lage(s); if (t.bitar[l.bit].celler.map(String).sort() + '' === vill) break; assert.ok(i < 9); const m = t.mal[l.bit]; if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + m.x, t.ruta.y + m.y); }
    const m = t.mal[l.bit], w = Math.max(...l.celler.map((q) => q[0])) - x + 1, h = Math.max(...l.celler.map((q) => q[1])) - y + 1;
    await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.2) * t.g.r, t.ruta.y + t.g.y + (y + h / 2 - 0.2) * t.g.r, { steps: 4 }); if (slapp) await s.mouse.up();
  };
  if (kor(1)) {
  const s = await ny(); await oppna(s); const { losning } = await lage(s); await lagg(s, losning[0]); await lagg(s, losning[1]); await s.waitForTimeout(400); await bild(s, '0-spel');
  const topp = await s.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('spelRubrik')); return { rader: r.getClientRects().length, over: r.getBoundingClientRect().right > document.getElementById('tidknapp').getBoundingClientRect().left, bred: document.documentElement.scrollWidth > innerWidth, plan: document.getElementById('plan').getBoundingClientRect().height }; });
  assert.deepEqual([topp.rader, topp.over, topp.bred], [1, false, false], 'toppraden får plats på en rad');
  const fore = await lage(s); await s.click('#tidknapp'); for (const ms of [200, 200, 200]) { await s.waitForTimeout(ms); await bild(s, `1-in${ms * (bild.n = (bild.n || 0) + 1)}`); }
  await s.waitForTimeout(900); const p1 = await lage(s); await bild(s, '2-pausad'); await s.waitForTimeout(1500); const p2 = await lage(s);
  assert.ok(p1.paus); assert.equal(p1.tid, p2.tid, 'tiden står still'); assert.ok(p1.tid - fore.tid < 400, 'tiden stannar direkt'); assert.deepEqual(lagen(p2), lagen(fore));
  assert.equal(await s.evaluate(() => document.getElementById('plan').getBoundingClientRect().height), topp.plan, 'brädet ändrar inte storlek');
  assert.ok(await s.locator('#geUpp').isDisabled()); assert.ok(await s.locator('#verktyg').isHidden());
  for (const m of p2.mal) await s.mouse.click(p2.ruta.x + m.x, p2.ruta.y + m.y); await s.keyboard.press('r'); assert.deepEqual(lagen(await lage(s)), lagen(fore), 'bitarna är låsta');
  { // stängd app: pausen ligger kvar, och kortet säger det
    await s.reload(); await s.click('[data-till=sjalv]'); assert.match(await s.locator('#dagText').textContent(), /^Pausad på 0:/); await s.waitForTimeout(300); await bild(s, '3-kort'); await s.click('#dagens'); await s.waitForTimeout(1300);
    const p3 = await lage(s); assert.equal(p3.tid, p1.tid, 'tiden står still även när appen är stängd'); assert.deepEqual(lagen(p3), lagen(fore)); await bild(s, '4-tillbaka'); }
  { // nedräkningen: tiden står still och bitarna är låsta till nollan. Avbryt går tillbaka till pausen
    await s.click('#fortsatt'); await s.waitForTimeout(700); assert.ok((await lage(s)).raknar); await s.click('#avbryt'); await s.waitForTimeout(3600); const q = await lage(s); assert.ok(q.paus && !q.raknar, 'avbruten'); assert.equal(q.tid, p1.tid); assert.ok(await s.locator('#pausTid').isVisible()); await bild(s, '4b-avbruten');
    await s.click('#fortsatt'); for (const n of [0, 1, 2, 3]) { await tills(s, `t.raknar > ${n + (n === 3 ? 0.2 : 0.4)} || !t.paus`); await bild(s, `5-ned${3 - n}`); } }
  await tills(s, '!t.paus'); await s.waitForTimeout(150); await bild(s, '5-ut'); await s.waitForTimeout(950); const e = await lage(s); await bild(s, '6-fortsatt');
  assert.ok(!e.paus && !e.pausad); assert.ok(e.tid > p1.tid + 900 && e.tid < p1.tid + 2500, `klockan går vidare därifrån: ${e.tid - p1.tid}`); assert.deepEqual(lagen(e), lagen(fore)); assert.ok(await s.locator('#pausruta').isHidden()); assert.ok(await s.locator('#verktyg').isVisible());
  { // pausa mitt i ett drag, och snabbt fram och tillbaka
    await lagg(s, losning[2], false); await s.evaluate(async () => { (await import('/js/spel.js')).pausa(); }); await s.mouse.up(); assert.equal((await lage(s)).bitar[losning[2].bit].pos, null, 'biten i handen åker tillbaka');
    for (let i = 0; i < 6; i++) { await s.evaluate(async (i) => { const S = await import('/js/spel.js'); i % 2 ? S.pausa() : S.fortsatt(); }, i); await s.waitForTimeout(90 + i * 40); }
    await s.evaluate(async () => (await import('/js/spel.js')).fortsatt()); await s.waitForTimeout(1000); assert.ok(!(await lage(s)).pausad); assert.ok(await s.locator('#pausruta').isHidden()); assert.equal(await s.locator('#spel').getAttribute('class'), 'vy pausbar'); }
  for (const l of losning.slice(2)) await lagg(s, l); await s.locator('#klar').waitFor({ timeout: 3000 }); assert.ok(await s.locator('#tidknapp').isDisabled()); await s.waitForTimeout(600); await bild(s, '7-klar');
  assert.ok((await s.evaluate(() => JSON.parse(localStorage['pb-dag']).tid)) < 60000, 'pausen räknas inte i resultatet');
  await s.click('#klarKnappar >> text=Klar'); await s.locator('#nivaer button').first().click(); await s.waitForTimeout(300); assert.ok(await s.locator('#tidknapp').isDisabled(), 'träningen går inte att pausa'); assert.ok(await s.locator('#klocka').isVisible());
  }
  if (kor(2)) { // musiken stannar och fortsätter på samma ställe
    const m = await ny(), ljud = () => m.evaluate(async () => (await import('/js/ljud.js')).testljud()); await oppna(m); for (let i = 0; i < 60 && !(await ljud()).spelar; i++) await m.waitForTimeout(100); assert.ok((await ljud()).spelar, 'musiken spelar'); await m.waitForTimeout(1500);
    await m.click('#tidknapp'); await m.waitForTimeout(300); const l = await ljud(); assert.ok(!l.spelar && l.fran > 1, 'musiken pausad'); await m.mouse.click(100, 300); await m.waitForTimeout(600); assert.ok(!(await ljud()).spelar, 'ett tryck väcker den inte');
    await m.click('#fortsatt'); await m.waitForTimeout(500); assert.ok(!(await ljud()).spelar, 'tyst under nedräkningen'); await klar(m); let e = await ljud(); assert.ok(e.spelar); assert.equal(e.fran, l.fran, 'samma ställe'); await m.click('#tidknapp'); await m.click('#spelBak'); await m.waitForTimeout(200); assert.ok((await ljud()).spelar, 'musiken är tillbaka när man lämnar spelet'); }
  if (kor(3)) { // en match: samma paus, och tiden som skickas är utan den
    const m = await ny(); m.on('dialog', (d) => d.dismiss()); await m.click('[data-till=ny]'); await m.fill('#namn', 'Kim'); await m.click('#valNiva >> text=Svår'); await m.click('#skapa'); await m.click('#match >> text=Spela rond 1'); await m.waitForTimeout(700); await m.click('#tips'); await m.click('text=Köp för 1 minut'); await m.waitForTimeout(300);
    await m.click('#tidknapp'); assert.ok(!(await lage(m)).paus, 'går inte att pausa mitt i köpet'); await m.waitForTimeout(3200); await bild(m, '9-duell'); await m.click('#tidknapp'); await m.waitForTimeout(1500); await bild(m, '10-duellpaus'); const t = (await lage(m)).tid; assert.ok(t > 60000);
    await m.click('#spelBak'); await m.waitForTimeout(3000); await m.click('#match >> text=Fortsätt rond 1'); await m.waitForTimeout(400); assert.equal((await lage(m)).tid, t, 'matchen är kvar i pausen'); await m.click('#fortsatt'); await klar(m); await m.waitForTimeout(300); const { losning: lo, bitar } = await lage(m); for (const l of lo) if (!bitar[l.bit].fast) await lagg(m, l); await m.locator('#klar').waitFor({ timeout: 3000 });
    const sant = await m.evaluate(() => Object.values(JSON.parse(localStorage.latsas).matcher)[0].tider[0][0]), visad = (await lage(m)).tid; assert.ok(Math.abs(sant - visad) < 50 && sant < t + 15000, `skickad tid ${sant}, pausad på ${t}`); }
  if (kor(2)) { const q = await ny({ reducedMotion: 'reduce' }); await oppna(q); await q.click('#tidknapp'); await q.waitForTimeout(300); await bild(q, '8-stilla'); await q.click('#fortsatt'); await q.waitForTimeout(500); await bild(q, '8-stilla3'); await klar(q); assert.ok(!(await lage(q)).pausad); assert.ok(await q.locator('#pausruta').isHidden()); }
  await b.close(); assert.deepEqual(fel, []); console.log('Pausen fungerar, bredd', bredd);
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
