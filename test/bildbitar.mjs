// Delar varje pusselbild i bitar: de tio första 9 x 9 rutor i sexton bitar runt ett färdigt fält på 3 x 3, resten 10 x 10 rutor i tjugo bitar runt ett fält på 2 x 2. Varje bit har samma form som en bit i nivån där man vinner den.
// Kör: node test/bildbitar.mjs (skriver js/bildbitar.js, en process per bild)
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { allaLagen, slump } from '../js/pussel.js';
import { bitarFor } from '../js/framsteg.js';
import { byggNiva, forstaI, nivaerI } from '../js/resa.js';
const ANTAL = 30, stora = +process.argv[2] > 9, N = stora ? 10 : 9, RUTOR = stora ? 96 : 72, blanda = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, mitt = (i) => [i % N, Math.floor(i / N)].every((q) => (stora ? q === 4 || q === 5 : q > 2 && q < 6));
const GRANNAR = Array.from({ length: N * N }, (_, i) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((q) => q >= 0 && q < N * N));
// Vilka former bitarna ska ha: en eller fyra från varje nivå. Minnet har bara tre bitar, där ger en av dem två.
const nivabitar = (bild) => Array.from({ length: nivaerI(bild) }, (_, i) => { const b = byggNiva(forstaI(bild) + i); return b.losning.filter((q) => q.celler.length > 1).map((q) => b.bitar[q.bit].celler); });
function valj(bild, niva, r) { const ut = []; niva.forEach((bitar, i) => { const egna = blanda(bitar, r); bitarFor(forstaI(bild) + i).forEach((p, j) => { ut[p] = egna[j % egna.length]; }); }); return ut; }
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
  for (let i = 0; i < 2e6; i++) { const r = slump(`samma:${bild}:${i}`), bitar = valj(bild, niva, r); if (bitar.reduce((s, c) => s + c.length, 0) !== RUTOR) continue; const d = dela(bitar, r); if (d) return [...d].map((k) => (k === 99 ? '.' : String.fromCharCode(65 + k))).join(''); }
  throw new Error('ingen uppdelning för bild ' + bild);
}
if (process.argv[2]) console.log(losBild(+process.argv[2]));
else {
  const ut = [], ko = [...Array(ANTAL).keys()], en = async () => { while (ko.length) { const b = ko.shift(); ut[b] = await new Promise((ok, fel) => execFile(process.execPath, [fileURLToPath(import.meta.url), String(b)], (e, svar) => (e ? fel(e) : ok(svar.trim())))); console.log('bild', b + 1, 'klar'); } };
  await Promise.all([en(), en(), en()]);
  fs.writeFileSync(new URL('../js/bildbitar.js', import.meta.url), `// Uträknat av test/bildbitar.mjs: hur varje pusselbild är delad, rad för rad (9 x 9 rutor, från bild 11 10 x 10). A, B, C … är bitarna i den ordning man vinner dem, punkterna är fältet i mitten som ligger från början.\nexport const DELNING = ${JSON.stringify(ut, null, 2)};\n`); console.log(ut[0].match(/.{9}/g).join('\n'));
}
