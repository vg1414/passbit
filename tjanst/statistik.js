// Räknar in en avslutad duell i en spelares statistik. Ren logik, så att den går att testa utan nät.
import { rondniva, stallning } from '../js/match.js';
const GAVUPP = 3600000; // samma som i js/bas.js, den filen behöver en webbläsare

// En duell räknas bara när båda har spelat alla ronder.
export const attRakna = (m) => !m?.raknad && !!m?.spelare?.[0]?.uid && !!m.spelare[1]?.uid && !!stallning(m, 0)?.slut;

// gammal: det som redan är sparat (eller null). -> den nya statistiken för spelaren på plats
export function raknaIn(gammal, m, plats) {
  const s = stallning(m, plats), g = gammal || {}, den = m.spelare[1 - plats], vann = Math.sign(s.vann), svit = vann > 0 ? (g.svit || 0) + 1 : 0, nar = s.senast || m.info.skapad, mot = g.mot?.[den.uid] || {};
  const ny = {
    spelade: (g.spelade || 0) + 1, vunna: (g.vunna || 0) + (vann > 0), forlorade: (g.forlorade || 0) + (vann < 0), oavgjorda: (g.oavgjorda || 0) + (vann === 0),
    svit, langsta: Math.max(g.langsta || 0, svit), ronder: (g.ronder || 0) + s.ronder.length, rondvinster: (g.rondvinster || 0) + s.poang[0], tid: (g.tid || 0), forsta: g.forsta || nar, senast: Math.max(g.senast || 0, nar), rekord: { ...g.rekord },
    mot: { ...g.mot, [den.uid]: { namn: String(den.namn).slice(0, 14), v: (mot.v || 0) + (vann > 0), f: (mot.f || 0) + (vann < 0), o: (mot.o || 0) + (vann === 0), senast: nar } },
  };
  s.ronder.forEach((r, i) => { if (r.min >= GAVUPP) return; ny.tid += r.min; const n = 'n' + rondniva(m.info.niva, i, m.info.antal); if (!(ny.rekord[n] <= r.min)) ny.rekord[n] = r.min; }); // uppgivna ronder ger varken tid eller rekord
  return ny;
}
