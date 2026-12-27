// Delar upp 8 x 8 rutor i sexton olika bitar per pusselbild. Skriver js/bildbitar.js.
import fs from 'node:fs';
import { FORMER, allaLagen, slump } from '../js/pussel.js';
const N = 8, ANTAL = 16, LAGEN = FORMER.flatMap((f) => allaLagen(f)), nyckel = (c) => c.map(([a, b]) => [a - c[0][0], b - c[0][1]]).join(' ');
function dela(r) { // slumpad uppdelning där ingen bit ser likadan ut som en annan, eller null
  const ruta = Array(N * N).fill(-1), anv = new Set(); let n = 0, antal = 0;
  return (function ner() {
    const i = ruta.indexOf(-1), kvar = ruta.reduce((s, v) => s + (v < 0), 0); if (i < 0) return antal === ANTAL; if (++n > 6000 || kvar < (ANTAL - antal) * 3 || kvar > (ANTAL - antal) * 5) return false;
    for (const c of LAGEN.map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) {
      const k = nyckel(c); if (anv.has(k)) continue; const dit = c.map(([a, b]) => [a - c[0][0] + (i % N), b - c[0][1] + Math.floor(i / N)]); if (!dit.every(([a, b]) => a >= 0 && a < N && b < N && ruta[b * N + a] < 0)) continue;
      dit.forEach(([a, b]) => { ruta[b * N + a] = antal; }); antal++; anv.add(k); if (ner()) return true; antal--; anv.delete(k); dit.forEach(([a, b]) => { ruta[b * N + a] = -1; });
    }
    return false;
  })() ? ruta : null;
}
const ut = []; for (let i = 0; ut.length < 10; i++) { const d = dela(slump('bild16:' + i)); if (d) ut.push(d.map((k) => String.fromCharCode(65 + k)).join('')); }
fs.writeFileSync(new URL('../js/bildbitar.js', import.meta.url), `// Uträknat av test/bildbitar.mjs: hur varje pusselbild (8 x 8 rutor) är delad i sexton bitar.\nexport const SIDA = 8;\nexport const DELNING = ${JSON.stringify(ut, null, 2)};\n`); console.log(ut.length, 'bilder\n' + ut[0].match(/.{8}/g).join('\n'));
