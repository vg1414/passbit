// Topplistan mot riktiga Firebase: tiden kommer fram, och reglerna stoppar fusk. Testspelarna heter något på § och ska raderas efteråt. Kör: node test/topplista-firebase.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), url = `http://localhost:${process.argv[2]}/`, fel = [];
  const ny = async () => { const s = await (await b.newContext({ viewport: { width: 375, height: 740 }, reducedMotion: 'reduce' })).newPage(); s.on('pageerror', (e) => fel.push(String(e))); await s.goto(url); return s; };
  const a = await ny(), x = await ny(), datum = await a.evaluate(async () => (await import('/js/topplista.js')).idag()), dag = Date.parse(datum + 'T00:00Z') / 864e5;
  const prova = (s, dagen, andra = {}, vem = null) => s.evaluate(async ([dagen, andra, vem]) => { const n = await (await import('/js/nat.js')).anslut(); try { await n.skriv({ [`topplista/${dagen}/${vem || n.uid}`]: { namn: '§X', tid: 50000, dag: dagen, nar: n.nu(), ...andra } }); return true; } catch (e) { if (/permission/i.test(e.message + e.code)) return false; throw e; } }, [dagen, andra, vem]);
  for (const [namn, ...arg] of [['för snabb', dag, { tid: 2000 }], ['gav upp', dag, { tid: 3600000 }], ['text som tid', dag, { tid: '9' }], ['för långt namn', dag, { namn: '§' + 'x'.repeat(14) }], ['inget namn', dag, { namn: '' }], ['fel dag i posten', dag, { dag: dag - 1 }], ['gammal dag', dag - 3], ['framtida dag', dag + 2], ['annan spelare', dag, {}, 'nagonannan'], ['extra fält', dag, { skrap: 1 }], ['egen klocka', dag, { nar: 5 }]]) assert.equal(await prova(x, ...arg), false, 'borde nekas: ' + namn);
  // Vanliga vägen: klarat banan, namnet finns, öppnar listan.
  await a.evaluate((d) => { localStorage.setItem('pb-namn', '"§Anna"'); localStorage.setItem('pb-dag', JSON.stringify({ datum: d, tid: 3123.4, svit: 1 })); }, datum);
  await a.goto(url); await a.click('[data-till=sjalv]'); await a.click('#tillTopp'); await a.locator('#pall').waitFor({ timeout: 15000 }); assert.match(await a.locator('#pall').getAttribute('aria-label'), /Du, 0:03,1/);
  await x.click('[data-till=sjalv]'); await x.click('#tillTopp'); await x.locator('#pall').waitFor({ timeout: 15000 }); assert.match(await x.locator('#pall').getAttribute('aria-label'), /§Anna, 0:03,1/);
  assert.equal(await prova(a, dag), false, 'bara en tid per dag'); assert.equal(await a.evaluate(async ([d]) => { const n = await (await import('/js/nat.js')).anslut(); try { await n.skriv({ [`topplista/${d}/${n.uid}`]: null }); return true; } catch { return false; } }, [dag]), false, 'går inte att ta bort');
  assert.equal(await prova(x, dag, { tid: 3500 }), true); await a.locator('#toppFot:has-text("har klarat")').waitFor(); await a.waitForTimeout(1500); assert.match(await a.locator('#pall').getAttribute('aria-label'), /§X, 0:03,5/); // syns direkt hos den andra
  assert.equal(await x.evaluate(async (d) => (await (await import('/js/nat.js')).anslut()).minTopp(d).then((m) => m.tid), dag), 3500);
  assert.deepEqual(fel, []); await b.close(); console.log('Topplistan fungerar mot Firebase');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
