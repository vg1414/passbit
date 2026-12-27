// Banor till testsidan och roboten: samma svårighet med och utan varje specialregel.
import { provaPussel, raknaLosningar } from '../js/pussel.js';
import { laggTillLucka } from '../js/resa.js';
export const VARIANTER = {
  vanlig: ['Vanlig bana', 'Ingen specialregel. Finns här att jämföra med.'],
  roran: ['Röran', 'Du får två bitar för mycket. Alla ska alltså inte användas.'],
  dubbel: ['Dubbelform', 'Det finns två former att fylla. Du bestämmer vilka bitar som hör till vilken.'],
  sten: ['Stenen', 'Du får en liten sten som täcker en valfri ruta. Resten ska bitarna fylla.'],
  dimma: ['Dimma', 'Du ser bara rutorna runt biten du lade senast. Resten är dold.'],
  minne: ['Minnet', 'Du ser formen några sekunder, sedan döljs den. Runt bitarna du lägger syns den igen.'],
};
export function byggTest(regel, svar, fro) { // svar: 0 lätt, 1 medel, 2 svår
  const antal = 4 + svar, dubbel = regel === 'dubbel', niva = { antal, extra: regel === 'roran' ? 2 : 0, dubbel, minst: Math.round(antal * 4.3), bredd: dubbel ? 4 : 6, hojd: 6 };
  if (regel === 'minne') Object.assign(niva, [{ antal: 3, minst: 10, bredd: 4, hojd: 4 }, { antal: 3, minst: 13, bredd: 4, hojd: 5 }, { antal: 4, minst: 16, bredd: 5, hojd: 5 }][svar]); // litet bräde, annars går det inte att minnas
  for (let i = 0; ; i++) {
    const p = provaPussel(`regeltest:${regel}:${svar}:${fro}:${i}`, niva); if (!p) continue;
    const { r, ...bana } = p;
    if (regel === 'sten') { if (!laggTillLucka(bana, r)) continue; bana.losning.push({ bit: bana.bitar.length, celler: [bana.lucka] }); bana.bitar.push({ celler: [[0, 0]], farg: 7 }); delete bana.lucka; }
    if (raknaLosningar(bana.form, bana.bitar.map((b) => b.celler), 9) > 8) continue;
    if (regel === 'dimma') bana.dimma = bana.form[Math.floor(r() * bana.form.length)];
    if (regel === 'minne') bana.minne = [5, 6, 8][svar];
    return bana;
  }
}
