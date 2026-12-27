// Delar varje pusselbild, 9 x 9 rutor med ett färdigt fält på 3 x 3 i mitten, i sexton bitar. Varje bit har samma form som en bit i nivån där man vinner den.
// Kör: node test/bildbitar.mjs (skriver js/bildbitar.js, en process per bild)
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { allaLagen, slump } from '../js/pussel.js';
import { bitarFor } from '../js/framsteg.js';
import { byggNiva } from '../js/resa.js';
const N = 9, RUTOR = 72, blanda = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, mitt = (i) => i % N > 2 && i % N < 6 && i > 26 && i < 54;
const GRANNAR = Array.from({ length: N * N }, (_, i) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((q) => q >= 0 && q < N * N));
// Vilka former bit 0–15 ska ha: en från varje vanlig nivå, fyra från special- och jättenivån. Minnet har bara tre bitar, där ger en av dem två.
const nivabitar = (bild) => Array.from({ length: 10 }, (_, i) => { const b = byggNiva(bild * 10 + 1 + i); return b.losning.filter((q) => q.celler.length > 1).map((q) => b.bitar[q.bit].celler); });
function valj(niva, r) { const ut = []; niva.forEach((bitar, i) => { const egna = blanda(bitar, r); bitarFor(i + 1).forEach((p, j) => { ut[p] = egna[j % egna.length]; }); }); return ut; }
function dela(bitar, r) { // lägger alla bitar. Ingen får se likadan ut och ligga åt samma håll som en annan
  const ruta = new Int8Array(N * N).map((_, i) => (mitt(i) ? 99 : -1)), kvar = new Set(bitar.keys()), anv = new Set(); let steg = 0;
  const lagen = bitar.map((c) => allaLagen(c).map((q) => ({ k: String(q), ds: q.map(([x, y]) => [x - q[0][0], y - q[0][1]]) }))), sedd = new Int32Array(N * N); let varv = 0;
  const trangt = () => { varv++; for (let i = 0; i < N * N; i++) { if (ruta[i] !== -1 || sedd[i] === varv) continue; const ko = [i]; sedd[i] = varv; for (let j = 0; j < ko.length; j++) for (const g of GRANNAR[ko[j]]) if (ruta[g] === -1 && sedd[g] !== varv) { sedd[g] = varv; ko.push(g); } if (ko.length < 3) return true; } return false; }; // en ficka som ingen bit får plats i
  return (function ner() {
    const i = ruta.indexOf(-1); if (i < 0) return true; if (++steg > 2500 || trangt()) return false; const provat = new Set(), a = i % N, b0 = (i - a) / N;
    for (const b of blanda([...kvar], r)) for (const { k, ds } of blanda(lagen[b], r)) {
      if (anv.has(k) || provat.has(k)) continue; provat.add(k); if (!ds.every(([x, y]) => a + x >= 0 && a + x < N && b0 + y < N && ruta[(b0 + y) * N + a + x] === -1)) continue;
      for (const [x, y] of ds) ruta[(b0 + y) * N + a + x] = b; kvar.delete(b); anv.add(k); if (ner()) return true; kvar.add(b); anv.delete(k); for (const [x, y] of ds) ruta[(b0 + y) * N + a + x] = -1;
    }
    return false;
  })() ? ruta : null;
}
function losBild(bild) {
  const niva = nivabitar(bild);
  for (let i = 0; i < 2e6; i++) { const r = slump(`samma:${bild}:${i}`), bitar = valj(niva, r); if (bitar.reduce((s, c) => s + c.length, 0) !== RUTOR) continue; const d = dela(bitar, r); if (d) return [...d].map((k) => (k === 99 ? '.' : String.fromCharCode(65 + k))).join(''); }
  throw new Error('ingen uppdelning för bild ' + bild);
}
if (process.argv[2]) console.log(losBild(+process.argv[2]));
else {
  const ut = [], ko = [...Array(10).keys()], en = async () => { while (ko.length) { const b = ko.shift(); ut[b] = await new Promise((ok, fel) => execFile(process.execPath, [fileURLToPath(import.meta.url), String(b)], (e, svar) => (e ? fel(e) : ok(svar.trim())))); console.log('bild', b + 1, 'klar'); } };
  await Promise.all([en(), en(), en()]);
  fs.writeFileSync(new URL('../js/bildbitar.js', import.meta.url), `// Uträknat av test/bildbitar.mjs: hur varje pusselbild (9 x 9 rutor) är delad. A–P är bit 0–15 i den ordning man vinner dem, punkterna är fältet i mitten som ligger från början.\nexport const SIDA = 9;\nexport const DELNING = ${JSON.stringify(ut, null, 2)};\n`); console.log(ut[0].match(/.{9}/g).join('\n'));
}
