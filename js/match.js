// Räknar ut ställningen i en match. Ren logik, inget nät och ingen skärm.
import { NIVAER } from './pussel.js';
export const MATCHNIVAER = [...NIVAER.map((n) => n.namn), 'Stigande'];
export const rondniva = (niva, r, antal) => (niva < 3 ? niva : Math.floor((r * 3) / antal));

// -> null om matchen är trasig, annars allt som skärmen behöver, sett från spelaren jag (0 eller 1)
export function stallning(m, jag, osant = {}) {
  if (!m?.info || !m.spelare?.[0]) return null;
  const { antal } = m.info, tid = (p, r) => m.tider?.[p]?.[r] ?? (p === jag ? osant[r] : undefined);
  const ronder = Array.from({ length: antal }, (_, r) => {
    const min = tid(jag, r), hans = tid(1 - jag, r), klar = min !== undefined && hans !== undefined;
    // Den andras tid är hemlig tills jag har spelat ronden.
    return { min, andra: min === undefined ? undefined : hans, andraKlar: hans !== undefined, klar, vann: klar ? Math.sign(hans - min) : 0 };
  });
  const nasta = ronder.findIndex((r) => r.min === undefined), jagKlar = nasta < 0, slut = ronder.every((r) => r.klar);
  const poang = [ronder.filter((r) => r.vann > 0).length, ronder.filter((r) => r.vann < 0).length];
  const summa = (f) => ronder.reduce((s, r) => s + (r[f] || 0), 0);
  // Lika många ronder: snabbast sammanlagt vinner.
  const vann = !slut ? 0 : Math.sign(poang[0] - poang[1]) || Math.sign(summa('andra') - summa('min'));
  const drag = Object.values(m.senast || {}), senast = drag.length ? Math.max(...drag) : m.tider ? undefined : m.info.skapad; // när något hände sist. Matcher från före 2026-12-28 har ingen tid sparad
  return { senast, ronder, nasta, jagKlar, slut, poang, vann, pasaTid: slut && poang[0] === poang[1] && vann !== 0, andra: m.spelare[1 - jag]?.namn };
}
