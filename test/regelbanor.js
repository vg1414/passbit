// Banor till testsidan och roboten: samma svårighet med och utan varje specialregel.
import { provaPussel, raknaLosningar } from '../js/pussel.js';
import { laggTillLucka } from '../js/resa.js';
export const VARIANTER = {
  vanlig: ['Vanlig bana', 'Ingen specialregel. Finns här att jämföra med.'],
  roran: ['Röran', 'Du får två bitar för mycket. Alla ska alltså inte användas.'],
  dubbel: ['Dubbelform', 'Det finns två former att fylla. Du bestämmer vilka bitar som hör till vilken.'],
  sten: ['Stenen', 'Du får en liten sten som täcker en valfri ruta. Resten ska bitarna fylla.'],
  dimma: ['Dimma', 'Du ser bara rutorna runt biten du lade senast. Resten är dold.'],
  minne: ['Minnet', 'Du ser en liten form några sekunder, sedan är den helt dold. Töm för att se den igen.'],
};
// Antal hörn i formens ytterkant: en rektangel har fyra.
export function horn(form) {
  const full = new Set(form.map(String)); let n = 0;
  for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) n += [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]].filter((c) => full.has(String(c))).length % 2;
  return n;
}
export function byggTest(regel, svar, fro) { // svar: 0 lätt, 1 medel, 2 svår
  const antal = 4 + svar, dubbel = regel === 'dubbel', niva = { antal, extra: regel === 'roran' ? 2 : 0, dubbel, minst: Math.round(antal * 4.3), bredd: dubbel ? 4 : 6, hojd: 6 };
  if (regel === 'minne') Object.assign(niva, [{ antal: 2, minst: 7, bredd: 3, hojd: 3 }, { antal: 3, minst: 10, bredd: 4, hojd: 3 }, { antal: 3, minst: 12, bredd: 4, hojd: 4 }][svar]); // liten form, annars går den inte att minnas
  for (let i = 0; ; i++) {
    const p = provaPussel(`regeltest:${regel}:${svar}:${fro}:${i}`, niva); if (!p) continue;
    const { r, ...bana } = p;
    if (regel === 'minne' && horn(bana.form) > [6, 6, 8][svar]) continue; // få hörn = enkel form
    if (regel === 'sten') { if (!laggTillLucka(bana, r)) continue; bana.losning.push({ bit: bana.bitar.length, celler: [bana.lucka] }); bana.bitar.push({ celler: [[0, 0]], farg: 7 }); delete bana.lucka; }
    if (raknaLosningar(bana.form, bana.bitar.map((b) => b.celler), 9) > 8) continue;
    if (regel === 'dimma') bana.dimma = bana.form[Math.floor(r() * bana.form.length)];
    if (regel === 'minne') bana.minne = [4, 5, 6][svar];
    return bana;
  }
}
