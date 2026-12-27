// Banor till testsidan och roboten: samma svårighet med och utan varje specialregel.
import { provaPussel, raknaLosningar } from '../js/pussel.js';
import { REGLER, horn, laggTillSten } from '../js/resa.js';
export const VARIANTER = { vanlig: ['Vanlig bana', 'Ingen specialregel. Finns här att jämföra med.'], ...REGLER };
export function byggTest(regel, svar, fro) { // svar: 0 lätt, 1 medel, 2 svår
  const antal = 4 + svar, niva = { antal, extra: regel === 'roran' ? 2 : 0, minst: Math.round(antal * 4.3), bredd: 6, hojd: 6 };
  if (regel === 'minne') Object.assign(niva, [{ antal: 2, minst: 7, bredd: 3, hojd: 3 }, { antal: 3, minst: 10, bredd: 4, hojd: 3 }, { antal: 3, minst: 12, bredd: 4, hojd: 4 }][svar]); // liten form, annars går den inte att minnas
  for (let i = 0; ; i++) {
    const p = provaPussel(`regeltest:${regel}:${svar}:${fro}:${i}`, niva); if (!p) continue;
    const { r, ...bana } = p;
    if (regel === 'minne' && horn(bana.form) > [6, 6, 8][svar]) continue; // få hörn = enkel form
    if (regel === 'sten' && !laggTillSten(bana, r)) continue;
    if (raknaLosningar(bana.form, bana.bitar.map((b) => b.celler), 9) > 8) continue;
    if (regel === 'dimma') bana.dimma = bana.form[Math.floor(r() * bana.form.length)];
    if (regel === 'minne') bana.minne = [4, 5, 6][svar];
    return bana;
  }
}
