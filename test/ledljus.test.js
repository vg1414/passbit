// Ledtrådens animationer uträknade utan webbläsare: biten syns hela vägen, börjar där den låg och slutar exakt rätt. Kör: node test/ledljus.test.js
import assert from 'node:assert/strict';
import { ledljus, vridning } from '../js/ledljus.js';
import { matt, normera, rotera, vand } from '../js/pussel.js';
const FORMER = [[[0, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]]], W = 351; let antal = 0;
for (const form of FORMER) for (const speg of [0, 1]) for (let k = 0; k < 4; k++) for (const r of [28, 44, 58]) {
  let ny = speg ? vand(form) : normera(form); for (let j = 0; j < k; j++) ny = rotera(ny); const [w, h] = matt(ny), vrid = vridning(form, ny);
  for (const slag of ['gnistan', 'stralkastaren']) for (const tx of [6 + (w / 2) * r, W - 6 - (w / 2) * r]) for (const ty of [6 + (h / 2) * r, 330 - (h / 2) * r]) {
    const fran = { x: 60, y: 470, s: 15 }, till = { x: tx, y: ty, s: r }, l = ledljus(slag, { fran, r, w, h, vrid, W, mitt: [W / 2, 165] }); let forra = null;
    for (let t = 0; t < l.landar; t += 8) {
      const q = l.bit(t, till), c = Math.abs(Math.cos(q.vink)), s = Math.abs(Math.sin(q.vink)), bx = (w * c + h * s) / 2 * q.s, by = (w * s + h * c) / 2 * q.s;
      if (2 * bx < W - 8) assert.ok(q.x - bx > -1 && q.x + bx < W + 1, `${slag}: biten går utanför i sidled vid ${t} ms`); assert.ok(q.y - by > -1, `${slag}: biten går utanför upptill vid ${t} ms`);
      if (forra) assert.ok(Math.hypot(q.x - forra.x, q.y - forra.y) < 26, `${slag}: hoppar vid ${t} ms`); forra = q;
    }
    const a = l.bit(0, till), z = l.bit(l.landar, till); assert.ok(Math.hypot(a.x - fran.x, a.y - fran.y) < 0.01 && a.s === fran.s); assert.ok(Math.hypot(z.x - till.x, z.y - till.y) < 0.01 && Math.abs(z.s - r) < 0.01 && Math.abs(z.vink) < 0.001 && z.speg === 1, 'slutar rätt'); antal++;
  }
}
console.log('Ledtrådens banor är rätt,', antal, 'flygningar');
