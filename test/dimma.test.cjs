// Dimman ska lätta runt den bit som senast lades ELLER flyttades. Kör: node test/dimma.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await b.newPage({ viewport: { width: 375, height: 700 } }), fel = []; s.on('pageerror', (e) => fel.push(e.stack));
  await s.goto(`http://localhost:${process.argv[2]}/?testnat`);
  // En egen bana: 6 x 6 rutor, tre raka bitar, dimma. Då finns det gott om plats att flytta på.
  await s.evaluate(async () => {
    const S = await import('/js/spel.js'), form = Array.from({ length: 36 }, (_, i) => [i % 6, Math.floor(i / 6)]), rak = [[0, 0], [1, 0], [2, 0]];
    S.starta({ pussel: { form, bitar: [0, 1, 2].map((farg) => ({ celler: rak, farg })), losning: [], regler: ['dimma'], dimma: [0, 0] }, rubrik: 'Dimtest', spara: null, lugn: true, klar: () => ({ text: '', knappar: [] }) });
  });
  const lage = () => s.evaluate(async () => (await import('/js/spel.js')).testlage());
  async function flytta(i, x, y) { // drar bit i från där den är till ruta x,y
    const t = await lage(), m = t.mal[i]; await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down();
    await s.mouse.move(t.ruta.x + t.g.x + (x + 1.5) * t.g.r, t.ruta.y + t.g.y + (y + 0.5) * t.g.r, { steps: 4 }); await s.mouse.up(); assert.deepEqual((await lage()).bitar[i].pos, [x, y]);
  }
  const synsRunt = async (x, y, vad) => {
    const { sedda } = await lage(), vill = []; for (let a = x - 1; a <= x + 3; a++) for (let d = y - 1; d <= y + 1; d++) if (a >= 0 && d >= 0 && a < 6 && d < 6) vill.push(`${a},${d}`);
    assert.deepEqual(sedda.filter((k) => k.split(',').every((q) => q >= 0 && q < 6)).sort(), vill.sort(), vad);
  };
  await flytta(0, 0, 0); await synsRunt(0, 0, 'första biten'); await flytta(1, 3, 5); await synsRunt(3, 5, 'andra biten');
  await flytta(0, 0, 3); await synsRunt(0, 3, 'första biten flyttad från dimma till dimma'); await flytta(0, 3, 1); await synsRunt(3, 1, 'flyttad igen');
  await flytta(1, 0, 5); await synsRunt(0, 5, 'andra biten flyttad');
  const t = await lage(); await s.mouse.click(t.ruta.x + t.mal[1].x, t.ruta.y + t.mal[1].y); await synsRunt(3, 1, 'tas den senaste bort syns det runt den före');
  assert.deepEqual(fel, []); await b.close(); console.log('Dimman följer rätt bit');
})().catch((e) => { console.error(String(e.stack).slice(0, 600)); process.exit(1); });
