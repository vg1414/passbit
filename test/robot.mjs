// En robot som pusslar ungefär som en människa: tar den trängsta rutan den ser, provar en bit som passar och ångrar när det kör ihop sig.
// Räknar hur många bitar den lägger innan banan är klar. Kör: node test/robot.mjs
import { allaLagen } from '../js/pussel.js';
import { synligt } from '../js/resa.js';
import { VARIANTER, byggTest } from './regelbanor.js';
const TAK = 3000, HOPPA = process.argv[2] === 'allt' ? [] : ['dimma', 'minne']; // roboten minns inte som en människa, så de två säger inget säkert
function spela(bana, glomska) {
  const nr = new Map(bana.form.map((c, i) => [String(c), i])), N = nr.size, full = Array(N).fill(-1), lagda = [];
  const lagen = bana.bitar.map((b) => allaLagen(b.celler).flatMap((c) => bana.form.flatMap(([x, y]) => { const q = c.map(([a, d]) => nr.get(String([a - c[0][0] + x, d - c[0][1] + y]))); return q.every((k) => k !== undefined) ? [q] : []; })));
  const allt = () => new Set(nr.values()), ser = (celler) => new Set(synligt(celler).map((k) => nr.get(k)).filter((k) => k !== undefined)); let minns = bana.dimma ? ser([bana.dimma]) : allt(), n = 0, fast = 0;
  const titta = (celler) => { if (bana.dimma) for (const k of ser(celler)) minns.add(k); };
  while (n < TAK) {
    let bast = null; const tomma = [...minns].filter((k) => full[k] < 0);
    if (!full.includes(-1)) return n;
    for (const k of tomma) { const val = []; lagen.forEach((l, i) => { if (!lagda.some((q) => q.i === i)) for (const q of l) if (q.includes(k) && q.every((z) => full[z] < 0 && minns.has(z))) val.push({ i, q }); }); if (!bast || val.length < bast.length || (val.length === bast.length && Math.random() < 0.5)) bast = val; if (!val.length && !glomska) break; }
    if (!bast?.length) { // kört fast: ta bort en eller två bitar, eller börja om
      fast++; if (bana.minne && fast % 5 === 0) { lagda.length = 0; full.fill(-1); minns = allt(); continue; }
      for (let j = 0; j < 1 + (Math.random() < 0.5) + (fast % 6 === 0 ? 2 : 0) && lagda.length; j++) { const [b] = lagda.splice(Math.random() < 0.6 ? lagda.length - 1 : Math.floor(Math.random() * lagda.length), 1); b.q.forEach((k) => { full[k] = -1; minns.add(k); }); }
      if (!lagda.length && bana.dimma) titta([bana.dimma]); if (lagda.length) titta(lagda.at(-1).q.map((k) => bana.form[k])); n++; continue;
    }
    const v = bast[Math.floor(Math.random() * bast.length)]; v.q.forEach((k) => { full[k] = v.i; }); lagda.push(v); n++;
    if (glomska) for (const k of [...minns]) if (full[k] < 0 && Math.random() < glomska) minns.delete(k);
    titta(v.q.map((k) => bana.form[k]));
  }
  return TAK;
}
const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
for (const svar of [0, 1, 2]) {
  let bas; console.log(['Lätt', 'Medel', 'Svår'][svar]);
  for (const regel of Object.keys(VARIANTER).filter((r) => !HOPPA.includes(r))) {
    const snitt = Array.from({ length: 40 }, (_, i) => { const b = byggTest(regel, svar, 'robot' + i); return med(Array.from({ length: 9 }, () => spela(b, b.dimma || b.minne ? 0.12 : 0))); }), m = snitt.reduce((a, c) => a + Math.log(c), 0) / 40; bas ??= m;
    console.log('  ' + VARIANTER[regel][0].padEnd(12), String(Math.round(Math.exp(m))).padStart(5), 'drag', (Math.exp(m - bas)).toFixed(1) + ' gånger vanlig', 'gav upp:', snitt.filter((x) => x >= TAK).length);
  }
}
