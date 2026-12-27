// Mäter hur svår en bana är: antalet lägen man måste pröva för att gå igenom alla möjligheter. Räknar också lösningarna.
import { allaLagen } from '../js/pussel.js';
// Banor med en lucka: då får vilken ruta som helst lämnas tom, så det blir fler lägen att pröva.
export function steg(bana, tak = 400000) {
  const nr = new Map(bana.form.map((c, i) => [String(c), i])), N = bana.form.length, full = new Uint8Array(N), anvand = bana.bitar.map(() => false);
  // plats[i][ruta] = alla sätt som bit i kan täcka den rutan när allt före den redan är fyllt
  const plats = bana.bitar.map((b) => { const l = allaLagen(b.celler); return bana.form.map(([a, d]) => l.map((c) => c.map(([x, y]) => nr.get(String([x - c[0][0] + a, y - c[0][1] + d])))).filter((q) => q.every((k) => k !== undefined))); });
  let n = 0, losningar = 0, hal = bana.lucka ? 1 : 0;
  (function prova(fran) {
    while (fran < N && full[fran]) fran++;
    if (fran === N) { losningar++; return; }
    for (let i = 0; i < plats.length; i++) if (!anvand[i]) for (const q of plats[i][fran]) {
      if (n > tak) return; let ok = true; for (const k of q) if (full[k]) { ok = false; break; } if (!ok) continue;
      n++; for (const k of q) full[k] = 1; anvand[i] = true; prova(fran + 1); for (const k of q) full[k] = 0; anvand[i] = false;
    }
    if (hal && n <= tak) { n++; hal--; full[fran] = 1; prova(fran + 1); full[fran] = 0; hal++; }
  })(0);
  return { n, losningar };
}
