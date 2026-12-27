// Delar upp 6 x 6 rutor i åtta olika bitar per pusselbild, så att de bara går att lägga på ett sätt utan att vridas. Skriver js/bildbitar.js.
import fs from 'node:fs';
import { FORMER, allaLagen, slump } from '../js/pussel.js';
const N = 6, stora = FORMER.filter((f) => f.length >= 4);
function dela(r) { // slumpad uppdelning, eller null
  const ruta = Array(N * N).fill(-1), bitar = [], anv = new Set(); let n = 0;
  return (function ner() {
    const i = ruta.indexOf(-1); if (i < 0) return bitar.length === 8; if (bitar.length === 8 || ++n > 4000) return false;
    for (const f of stora.map((q, j) => j).filter((j) => !anv.has(j)).sort(() => r() - 0.5)) for (const c of allaLagen(stora[f]).sort(() => r() - 0.5)) {
      const dit = c.map(([a, b]) => [a - c[0][0] + (i % N), b - c[0][1] + Math.floor(i / N)]); if (!dit.every(([a, b]) => a >= 0 && a < N && b < N && ruta[b * N + a] < 0)) continue;
      dit.forEach(([a, b]) => { ruta[b * N + a] = bitar.length; }); bitar.push(dit); anv.add(f); if (ner()) return true; bitar.pop(); anv.delete(f); dit.forEach(([a, b]) => { ruta[b * N + a] = -1; });
    }
    return false;
  })() ? ruta : null;
}
export function lagg(ruta) { // antal sätt att lägga bitarna utan att vrida dem
  const bitar = Array.from({ length: 8 }, (_, k) => { const c = ruta.flatMap((v, i) => (v === k ? [[i % N, Math.floor(i / N)]] : [])); return c.map(([a, b]) => [a - c[0][0], b - c[0][1]]); }), full = Array(N * N).fill(false), anv = Array(8).fill(false); let n = 0;
  (function ner() { const i = full.indexOf(false); if (i < 0) { n++; return; } bitar.forEach((c, k) => { if (anv[k]) return; const dit = c.map(([a, b]) => [a + (i % N), b + Math.floor(i / N)]); if (!dit.every(([a, b]) => a >= 0 && a < N && b < N && !full[b * N + a])) return; anv[k] = true; dit.forEach(([a, b]) => { full[b * N + a] = true; }); ner(); dit.forEach(([a, b]) => { full[b * N + a] = false; }); anv[k] = false; }); })();
  return n;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const ut = []; for (let i = 0; ut.length < 5; i++) { const d = dela(slump('bild' + i)); if (d && lagg(d) === 1) ut.push(d.map((k) => 'ABCDEFGH'[k]).join('')); }
  fs.writeFileSync(new URL('../js/bildbitar.js', import.meta.url), `// Uträknat av test/bildbitar.mjs: hur varje pusselbild (6 x 6 rutor) är delad i åtta bitar.\nexport const DELNING = ${JSON.stringify(ut, null, 2)};\n`); console.log(ut.map((u) => u.match(/.{6}/g).join('\n')).join('\n\n'));
}
