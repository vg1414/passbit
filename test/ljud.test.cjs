// Ljudet: reglagen, att valen sparas, att musiken går i gång och tystnar, och att blandningen är lugn. Kör: node test/ljud.test.cjs <port> <bildmapp> [bredd]
const assert = require('assert/strict'), fs = require('fs'), { chromium } = require('./pw.cjs');
const [, , port, ut, bredd = '375'] = process.argv, url = `http://localhost:${port}/?testnat`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--autoplay-policy=user-gesture-required'] }), fel = [];
  const ny = async (lagrat = {}) => {
    const c = await b.newContext({ viewport: { width: +bredd, height: 667 }, deviceScaleFactor: 2, hasTouch: true }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
    await s.addInitScript((l) => { // allt som går till högtalaren spelas också in
      for (const [k, v] of Object.entries(l)) if (localStorage.getItem('pb-' + k) === null && !sessionStorage.lagt) localStorage.setItem('pb-' + k, JSON.stringify(v)); sessionStorage.lagt = 1;
      const org = AudioNode.prototype.connect; window.band = []; AudioNode.prototype.connect = function (till, ...r) {
        if (till instanceof AudioDestinationNode && this instanceof GainNode && till.context instanceof AudioContext) { const n = band.push([]) - 1, p = this.context.createScriptProcessor(4096, 1, 1); p.onaudioprocess = (e) => band[n].push(e.inputBuffer.getChannelData(0).slice()); org.call(this, p); org.call(p, till); }
        return org.call(this, till, ...r); };
    }, lagrat); await s.goto(url); await s.waitForTimeout(700); return [s, c];
  };
  const lage = (s) => s.evaluate(async () => (await import('/js/ljud.js')).testljud()), spel = (s) => s.evaluate(async () => (await import('/js/spel.js')).testlage());
  const vanta = async (s, f, vad) => { for (let i = 0; i < 60; i++) { if (f(await lage(s))) return; await s.waitForTimeout(100); } assert.fail(vad + ': ' + JSON.stringify(await lage(s))); };
  const uppgifter = [];
  uppgifter.push((async () => { // reglagen med fingret
    const [s, c] = await ny(), d = await c.newCDPSession(s), ror = (type, x, y) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    assert.equal((await lage(s)).lage, undefined, 'inget ljud före första trycket');
    await s.click('#ljud'); await s.waitForTimeout(500); await vanta(s, (l) => l.lage === 'running' && l.lat !== null && l.prov.length === 4, 'musiken ska gå i gång'); await s.screenshot({ path: `${ut}/ljudruta-${bredd}.png` });
    const [m, e] = await s.locator('.volym .drag').evaluateAll((l) => l.map((q) => { const r = q.getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; }));
    await ror('touchStart', m.x + m.w / 2, m.y); for (let i = 1; i <= 8; i++) await ror('touchMove', m.x + m.w / 2 - (i * m.w) / 32, m.y + i * 9); // drar snett nedåt: rutan får inte följa med
    assert.equal(await s.evaluate(() => document.getElementById('ark').style.transform), '', 'arket ska ligga still'); await ror('touchEnd'); await s.waitForTimeout(300);
    let l = await lage(s); assert.ok(l.volym.musik >= 15 && l.volym.musik <= 30, 'musiken: ' + l.volym.musik); assert.equal(l.volym.effekter, 50); assert.ok(Math.abs(l.styrka.musik - (l.volym.musik / 100) ** 2 * 2) < 0.02);
    await ror('touchStart', e.x + e.w - 3, e.y); await ror('touchEnd'); await s.waitForTimeout(100); assert.equal((await lage(s)).volym.effekter, 100);
    await s.locator('.volym button').nth(0).click(); await vanta(s, (q) => q.volym.musik === 0 && q.lat === null, 'av ska stoppa låten'); await s.screenshot({ path: `${ut}/ljudruta-av-${bredd}.png` });
    await s.locator('.volym button').nth(0).click(); await vanta(s, (q) => q.volym.musik === l.volym.musik && q.lat !== null, 'på igen med samma volym');
    await s.locator('.volym button').nth(0).click(); await s.locator('.volym button').nth(1).click(); assert.equal(await s.locator('#ljud use').getAttribute('href'), '#i-tyst');
    await s.reload(); l = await lage(s); assert.deepEqual(l.volym, { musik: 0, effekter: 0 }, 'valen ska sparas'); await s.click('[data-till=sjalv]'); await s.waitForTimeout(300); assert.equal((await lage(s)).lage, undefined, 'helt tyst ska inte ens starta ljudet'); await c.close();
  })());
  uppgifter.push((async () => { const [s, c] = await ny({ ljud: false }); await s.click('[data-till=sjalv]'); await s.waitForTimeout(400); const l = await lage(s); assert.deepEqual([l.volym, l.lage], [{ musik: 0, effekter: 0 }, undefined], 'den som hade stängt av ljudet ska fortsätta ha det tyst'); await c.close(); })());
  uppgifter.push((async () => { // spelar en bana och spelar in ljudet
    const [s, c] = await ny(); await s.click('[data-till=sjalv]'); await s.locator('#nivaer button').nth(1).click(); await vanta(s, (l) => l.lat !== null, 'musik'); assert.ok(await s.evaluate(async () => { const { stam, LATAR } = await import('/js/ljud.js'); return LATAR.every(({ ton }) => { for (let hz = 140; hz < 2700; hz += 3) if (![0, 2, 4, 7, 9].includes((((stam(hz, ton) - ton) % 12) + 12) % 12)) return false; return true; }); }), 'effekterna ska ligga i låtens skala'); await s.waitForTimeout(3500); await s.screenshot({ path: `${ut}/spel-${bredd}.png` });
    const { losning } = await spel(s);
    for (const q of losning) {
      const x = Math.min(...q.celler.map((a) => a[0])), y = Math.min(...q.celler.map((a) => a[1])), vill = q.celler.map(([a, d]) => [a - x, d - y] + '').sort() + ''; let t;
      for (let i = 0; i < 9; i++) { t = await spel(s); if (t.bitar[q.bit].celler.map(String).sort() + '' === vill) break; const m = t.mal[q.bit]; if (i === 4) await s.click('#vand'); else await s.mouse.click(t.ruta.x + m.x, t.ruta.y + m.y); await s.waitForTimeout(350); }
      const m = t.mal[q.bit], w = Math.max(...q.celler.map((a) => a[0])) - x + 1, h = Math.max(...q.celler.map((a) => a[1])) - y + 1;
      await s.mouse.move(t.ruta.x + m.x, t.ruta.y + m.y); await s.mouse.down(); await s.mouse.move(t.ruta.x + t.g.x + (x + w / 2 + 0.2) * t.g.r, t.ruta.y + t.g.y + (y + h / 2 - 0.2) * t.g.r, { steps: 6 }); await s.mouse.up(); await s.waitForTimeout(700);
    }
    await s.locator('#klar').waitFor({ timeout: 3000 }); await s.waitForTimeout(3000);
    const band = await s.evaluate(() => band.map((l) => { const u = new Float32Array(l.length * 4096); l.forEach((d, i) => u.set(d, i * 4096)); let t = ''; const y = new Uint8Array(u.buffer); for (let i = 0; i < y.length; i += 32768) t += String.fromCharCode(...y.subarray(i, i + 32768)); return btoa(t); }));
    const [mu, ef] = band.map((t, i) => { const f = Buffer.from(t, 'base64'); fs.writeFileSync(`${ut}/band-${i ? 'effekter' : 'musik'}.f32`, f); return new Float32Array(f.buffer, f.byteOffset, f.length / 4); });
    const topp = mu.reduce((a, v, i) => Math.max(a, Math.abs(v + (ef[i] || 0))), 0), tm = mu.reduce((a, v) => Math.max(a, Math.abs(v)), 0), te = ef.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    console.log(`topp musik ${tm.toFixed(3)}, effekter ${te.toFixed(3)}, ihop ${topp.toFixed(3)}, hz ${await s.evaluate(() => new AudioContext().sampleRate)}`); assert.ok(tm > 0.005 && te > 0.005, 'båda ska höras'); assert.ok(topp < 0.45, 'för starkt vid mittläget'); await c.close();
  })());
  uppgifter.push((async () => { // appen göms mitt i musiken: ljudet ska tona ut före pausen och komma tillbaka lika starkt
    const [s, c] = await ny(); await s.click('[data-till=sjalv]'); await vanta(s, (l) => l.lat !== null, 'musik'); await s.waitForTimeout(5000);
    const gom = (v) => s.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    const innan = await s.evaluate(() => Math.max(...band[0].slice(-10).flatMap((d) => [...d].map(Math.abs)))); await gom(true); await vanta(s, (l) => l.lage === 'suspended', 'ska pausas'); await s.waitForTimeout(200);
    const slut = await s.evaluate(() => Math.max(...band[0].at(-1).slice(-1000).map(Math.abs))); console.log(`göms: nivå innan ${innan.toFixed(4)}, i sista ögonblicket ${slut.toFixed(4)}`); assert.ok(innan > 0.003, 'musiken ska höras innan'); assert.ok(slut < 0.0001, 'ljudet stryps mitt i en ton');
    await gom(false); await vanta(s, (l) => l.lage === 'running' && Math.abs(l.styrka.musik - 0.5) < 0.01 && Math.abs(l.styrka.effekter - 1) < 0.01, 'tillbaka med samma volym');
    await gom(true); await s.waitForTimeout(80); await gom(false); await s.waitForTimeout(800); const l = await lage(s); assert.equal(l.lage, 'running', 'snabbt ut och in'); assert.ok(Math.abs(l.styrka.musik - 0.5) < 0.01); await c.close();
  })());
  await Promise.all(uppgifter); assert.deepEqual(fel, []); await b.close(); console.log('Ljudet fungerar');
})().catch((e) => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
