// Vad notisen ska säga. Ren logik, så att den går att testa utan nät.
import { stallning } from '../js/match.js';

// Spelaren på plats har sparat en tid. -> { uid, innehall } till den andra om alla ronder nu är spelade, annars null
export function klarnotis(m, plats, kod) {
  const min = stallning(m, plats); if (!min?.jagKlar || !m.spelare[1 - plats]) return null;
  const s = stallning(m, 1 - plats), namn = String(m.spelare[plats].namn).slice(0, 14), [jag, andra] = s.poang;
  const text = !s.slut ? `${namn} har spelat klart. Rond ${s.nasta + 1} väntar på dig.`
    : s.vann > 0 ? `Du vann mot ${namn}, ${jag}–${andra}` : s.vann < 0 ? `${namn} vann med ${andra}–${jag}` : `Oavgjort mot ${namn}, ${jag}–${andra}`;
  return { uid: m.spelare[1 - plats].uid, innehall: { titel: s.slut ? 'Matchen är klar' : 'Din tur', text, kod } };
}

// Firebase skickar ändringar på olika djup. -> [[kod, plats]] för alla nya signaler
export function signaler(vag, v) {
  const ut = [];
  (function ner(delar, x) {
    if (x === null || x === undefined) return;
    if (delar.length === 2) { if (/^[A-HJ-NP-Z]{6}$/.test(delar[0]) && /^[01]$/.test(delar[1])) ut.push([delar[0], +delar[1]]); return; }
    if (typeof x === 'object') for (const [k, y] of Object.entries(x)) ner([...delar, ...k.split('/')], y);
  })(vag.split('/').filter(Boolean), v);
  return ut;
}

// Kör gor(id) en gång i taget för varje id. Kommer samma id igen medan det pågår körs det en gång till efteråt. Annars missas den sista tiden när en mobil skickar flera på en gång, till exempel efter att ha varit utan nät.
export function enITaget(gor) {
  const igang = new Map();
  return async (id) => {
    if (igang.has(id)) { igang.set(id, true); return; }
    try { do { igang.set(id, false); await gor(id); } while (igang.get(id)); } finally { igang.delete(id); }
  };
}

// Matcher där ingen har gjort något på tre dygn, både avslutade och övergivna. -> [{ kod, bort }], där bort är allt som ska raderas i ett svep
export const TRE_DYGN = 3 * 864e5, BORJAN = Date.UTC(2026, 11, 28); // matcher från före tidsfältet räknas från den natten städningen slogs på
export function gamla(matcher, nu) {
  return Object.entries(matcher || {}).filter(([kod, m]) => {
    if (!/^[A-HJ-NP-Z]{6}$/.test(kod) || typeof m?.info?.skapad !== 'number') return false; // något okänt rörs aldrig
    const drag = Object.values(m.senast || {}); return Math.max(m.info.skapad, ...(drag.length ? drag : [BORJAN])) < nu - TRE_DYGN;
  }).map(([kod, m]) => ({ kod, bort: Object.fromEntries([[`matcher/${kod}`, null], ...Object.values(m.spelare || {}).filter((s) => s?.uid).map((s) => [`mina/${s.uid}/${kod}`, null])]) }));
}
