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
