// Mot riktiga Firebase: en hel match mellan två spelare, revansch, och att reglerna stoppar fusk. Testspelarna heter något på §. Kör: node test/firebase.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), url = `http://localhost:${process.argv[2]}/`, sidor = [];
  for (let i = 0; i < 3; i++) { const s = await (await b.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' })).newPage(); s.on('dialog', (d) => d.dismiss()); s.on('pageerror', (e) => { console.error(String(e)); process.exitCode = 1; }); await s.goto(url); sidor.push(s); }
  const [a, e, x] = sidor;
  await a.click('[data-till=ny]'); await a.fill('#namn', '§Anna'); await a.click('#valAntal >> text=3'); await a.click('#skapa'); await a.locator('#match >> text=Spela rond 1').waitFor({ timeout: 20000 });
  const kod = await a.evaluate(async () => { const n = await (await import('/js/nat.js')).anslut(); return Object.keys(await n.las('mina/' + n.uid))[0]; }); console.log('KOD', kod);
  await e.goto(url + '#' + kod); await e.locator('#bjuden').waitFor({ timeout: 20000 }); await e.fill('#bjudenNamn', '§Bo'); await e.click('#anta'); await e.locator('#match >> text=Spela rond 1').waitFor({ timeout: 20000 });
  await a.locator('.arenanamn:has-text("§Bo")').waitFor({ timeout: 10000 });
  await a.evaluate(async (k) => { const N = await import('/js/nat.js'); for (const r of [0, 1, 2]) await N.sparaTid(k, 0, r, 5000 + r); }, kod);
  await e.locator('.rond >> text=Klar').nth(2).waitFor({ timeout: 10000 });
  for (let r = 1; r <= 3; r++) { await e.click(r === 1 ? '#match >> text=Spela rond 1' : 'text=Nästa rond'); await e.click('#geUpp'); await e.click('#ark >> text=Visa lösningen >> nth=1'); }
  await e.click('text=Till matchen'); await e.locator('text=§Anna vann matchen').waitFor({ timeout: 10000 }); await a.locator('text=Du vann matchen!').waitFor({ timeout: 10000 });
  { const s = await a.evaluate(async (k) => (await (await import('/js/nat.js')).anslut()).las(`matcher/${k}/senast`), kod); assert.ok(s.every((t) => Math.abs(t - Date.now()) < 120000), 'tiden för senaste draget: ' + JSON.stringify(s)); }
  // Tjänsten på servern räknar in duellen hos båda.
  const stat = (s) => s.evaluate(async () => { const n = await (await import('/js/nat.js')).anslut(); return n.las('stats/' + n.uid); }); let sa, sb;
  for (let i = 0; i < 30 && !(sa && sb); i++) { await a.waitForTimeout(500); [sa, sb] = [await stat(a), await stat(e)]; }
  assert.ok(sa && sb, 'duellen räknades inte in'); assert.deepEqual([sa.spelade, sa.vunna, sa.forlorade, sa.rondvinster, sa.tid, sa.rekord.n1], [1, 1, 0, 3, 15003, 5000]); assert.deepEqual([sb.spelade, sb.vunna, sb.forlorade, sb.rondvinster, sb.tid, sb.rekord], [1, 0, 1, 0, 0, undefined]); assert.deepEqual(Object.values(sa.mot).map((m) => [m.namn, m.v, m.f, m.o]), [['§Bo', 1, 0, 0]]);
  const [ua, ub] = await Promise.all([a, e].map((s) => s.evaluate(async () => (await (await import('/js/nat.js')).anslut()).uid)));
  const nekad = (s, vag, v) => s.evaluate(async ([vag, v]) => { const n = await (await import('/js/nat.js')).anslut(); try { await n.skriv({ [vag]: v === 'jag' ? { uid: n.uid, namn: '§X' } : v === 'nu' ? n.nu() : v }); return false; } catch { return true; } }, [vag, v]);
  for (const [s, vag, v] of [[e, `matcher/${kod}/tider/1/0`, 400], [e, `matcher/${kod}/tider/0/0`, null], [e, `matcher/${kod}/info/niva`, 0], [e, `matcher/${kod}`, null], [x, `matcher/${kod}/spelare/1`, 'jag'], [x, `matcher/${kod}/spelare/2`, 'jag'], [x, `matcher/${kod}/revansch`, 'ABCDEF'], [x, `matcher/${kod}/skrap`, 1], [e, `matcher/${kod}/senast/0`, 'nu'], [x, `matcher/${kod}/senast/1`, 'nu'], [x, `matcher/${kod}/senast/2`, 'nu'], [e, `matcher/${kod}/senast/1`, 5], [e, `matcher/${kod}/senast/1`, null], [x, `matcher/${kod}`, null], [x, 'skrap', 1], [e, `matcher/${kod}/raknad`, null], [a, `stats/${ua}/vunna`, 99], [a, `stats/${ua}`, null], [a, `stats/${ub}/vunna`, 0]]) assert.ok(await nekad(s, vag, v), 'borde nekas: ' + vag);
  for (const vag of ['matcher', 'mina', 'stats', 'stats/' + ua]) assert.ok(await x.evaluate(async (v) => { const n = await (await import('/js/nat.js')).anslut(); try { await n.las(v); return false; } catch { return true; } }, vag), 'ska inte gå att läsa: ' + vag);
  await a.click('text=Revansch'); await a.locator('#match >> text=Spela rond 1').waitFor({ timeout: 10000 }); await e.click('text=Till revanschen'); await e.locator('#match >> text=Spela rond 1').waitFor({ timeout: 10000 });
  { // en tid till en bortstädad match kastas i stället för att stoppa de andra
    const kvar = await a.evaluate(async () => { const N = await import('/js/nat.js'); localStorage.setItem('pb-osant', JSON.stringify({ QQQQQQ: { plats: 0, tider: { 0: 5000 } } })); await N.skickaOsant(); return localStorage.getItem('pb-osant'); }); assert.equal(kvar, '{}');
  }
  await b.close(); console.log('Firebasetestet klart');
})().catch((e) => { console.error(String(e.stack).slice(0, 800)); process.exit(1); });
