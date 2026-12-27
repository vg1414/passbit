// Dubbeltryck vänder biten, långsamma tryck roterar. Kör: node test/dubbel.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require('./pw.cjs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }), s = await c.newPage(), fel = []; s.on('pageerror', (e) => fel.push(e.stack));
  await c.addInitScript(() => localStorage.setItem('pb-dubbeltryck', '260')); await s.goto(`http://localhost:${process.argv[2]}/?testnat`);
  await s.evaluate(async () => { const S = await import('/js/spel.js'), form = Array.from({ length: 25 }, (_, i) => [i % 5, Math.floor(i / 5)]); S.starta({ pussel: { form, bitar: [[[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1]]].map((celler, farg) => ({ celler, farg })), losning: [] }, rubrik: 'Test', spara: null, lugn: true, klar: () => ({ text: '', knappar: [] }) }); });
  // Trycken skickas inne i sidan med bestämda tider, så att testet inte beror på hur snabb datorn är.
  const tryck = (i, tider) => s.evaluate(async ([i, tider]) => {
    const S = await import('/js/spel.js'), c = document.getElementById('plan'), t = S.testlage(), m = t.mal[i], x = t.ruta.x + m.x, y = t.ruta.y + m.y; c.setPointerCapture = () => {}; let bas = window.klockan = (window.klockan || 1e6) + 5000;
    for (const d of tider) { bas += d; for (const typ of ['pointerdown', 'pointerup']) { const e = new PointerEvent(typ, { pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: bas }); c.dispatchEvent(e); } }
    return S.testlage().bitar.map((b) => b.celler.map(String).sort().join(' '));
  }, [i, tider]);
  const norm = (l) => { const x = Math.min(...l.map((q) => q[0])), y = Math.min(...l.map((q) => q[1])); return l.map(([a, d]) => [a - x, d - y] + '').sort().join(' '); }, las = (t) => t.split(' ').map((q) => q.split(',').map(Number)), rot = (t) => norm(las(t).map(([x, y]) => [-y, x])), van = (t) => norm(las(t).map(([x, y]) => [-x, y]));
  let nu = norm([[0, 0], [0, 1], [0, 2], [1, 2]]); const andra = norm([[0, 0], [1, 0], [1, 1], [2, 1]]);
  for (const [tider, vad, f] of [[[0], 'ett tryck roterar', rot], [[0, 150], 'dubbeltryck vänder', van], [[0, 400], 'två lugna tryck roterar ett halvt varv', (t) => rot(rot(t))], [[0, 150, 150], 'vänd och sedan ett tryck', (t) => rot(van(t))], [[0, 150, 150, 150], 'två dubbeltryck tar ut varandra', (t) => van(van(t))]]) { nu = f(nu); const [a, d] = await tryck(0, tider); assert.equal(a, nu, vad); assert.equal(d, andra, 'grannen rörs inte'); }
  // Snabba tryck på två olika bitar är inte ett dubbeltryck.
  await tryck(0, [0]); nu = rot(nu); const [a, d] = await s.evaluate(async () => { const S = await import('/js/spel.js'), c = document.getElementById('plan'); for (const [i, t] of [[0, 9e6], [1, 9e6 + 100]]) { const l = S.testlage(), m = l.mal[i]; for (const typ of ['pointerdown', 'pointerup']) { const e = new PointerEvent(typ, { pointerId: 1, pointerType: 'touch', clientX: l.ruta.x + m.x, clientY: l.ruta.y + m.y, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: t }); c.dispatchEvent(e); } } return S.testlage().bitar.map((b) => b.celler.map(String).sort().join(' ')); });
  assert.equal(a, rot(nu)); assert.equal(d, rot(andra)); assert.deepEqual(fel, []); await b.close(); console.log('Dubbeltryck fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
