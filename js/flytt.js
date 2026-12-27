// En kort kod som flyttar Resan till en annan enhet, till exempel från Safari till appen på hemskärmen. Allt ligger i själva koden, ingen server behövs.
const TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // utan I, O, 0 och 1, som är lätta att blanda ihop
const kontroll = (v) => { let h = Math.imul(v ^ 0x5bd1e995, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return (h ^ (h >>> 13)) >>> 24; }; // blandar om ordentligt, så att ett feltecken nästan alltid märks
// Upp till nivå 100: 7 bitar nivå, 10 bitar överhoppade specialnivåer (5, 15 … 95), 10 bitar lagda bilder, 8 bitar kontroll = 35 bitar = 7 tecken
function kortKod({ klara, hoppade = [], bilder = [] }) {
  let v = klara & 127; for (const n of hoppade) v |= 1 << (7 + (n - 5) / 10); for (const b of bilder) v |= 1 << (17 + b);
  const allt = v * 256 + kontroll(v); let ut = ''; for (let i = 6; i >= 0; i--) ut += TECKEN[Math.floor(allt / 32 ** i) % 32]; return ut;
}
function franKort(k) {
  const allt = [...k].reduce((s, t) => s * 32 + TECKEN.indexOf(t), 0), v = Math.floor(allt / 256), klara = v & 127; if (allt % 256 !== kontroll(v) || klara > 100) return null;
  const hoppade = Array.from({ length: 10 }, (_, i) => i).filter((i) => v & (1 << (7 + i))).map((i) => i * 10 + 5), bilder = Array.from({ length: 10 }, (_, i) => i).filter((i) => v & (1 << (17 + i))); return hoppade.some((n) => n > klara) ? null : { klara, hoppade, bilder };
}
// Efter nivå 100 blir koden längre: den korta koden för de första hundra, tre tecken för nivåerna därefter, fyra tecken för bilderna 11–30, ett tecken per fem specialnivåer fram till den sista överhoppade, och två tecken kontroll.
// Koder från före bild 11 saknar de fyra tecknen. De nya känns igen på NY i det första nivåtecknet.
const kontroll2 = (s) => { let h = 7; for (const t of s) h = Math.imul(h ^ t.charCodeAt(0), 0x01000193); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; return TECKEN[h & 31] + TECKEN[(h >>> 5) & 31]; };
const NY = 16;
export function tillKod(l) {
  if (l.klara <= 100) return kortKod(l);
  const m = l.klara - 100, sena = (l.hoppade || []).filter((n) => n > 100).map((n) => (n - 105) / 10), grupper = []; for (const i of sena) { const g = Math.floor(i / 5); while (grupper.length <= g) grupper.push(0); grupper[g] |= 1 << (i % 5); }
  const bilder = l.bilder || [], nya = [0, 0, 0, 0]; for (const b of bilder) if (b > 9) nya[Math.floor((b - 10) / 5)] |= 1 << (b % 5);
  const k = kortKod({ klara: 100, bilder: bilder.filter((b) => b < 10), hoppade: (l.hoppade || []).filter((n) => n <= 100) }) + [NY | (m >> 10), (m >> 5) & 31, m & 31, ...nya, ...grupper].map((q) => TECKEN[q]).join(''); return k + kontroll2(k);
}
export function franKod(text) { // null om koden är fel
  const k = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''); if ([...k].some((t) => !TECKEN.includes(t))) return null;
  if (k.length === 7) return franKort(k); if (k.length < 12 || kontroll2(k.slice(0, -2)) !== k.slice(-2)) return null;
  const l = franKort(k.slice(0, 7)), [a, b, c, ...grupper] = [...k.slice(7, -2)].map((t) => TECKEN.indexOf(t)); if (l?.klara !== 100) return null;
  if (a & NY) { if (grupper.length < 4) return null; grupper.splice(0, 4).forEach((g, i) => { for (let j = 0; j < 5; j++) if (g & (1 << j)) l.bilder.push(10 + i * 5 + j); }); }
  const klara = 100 + (a & 15) * 1024 + b * 32 + c, sena = grupper.flatMap((g, i) => [0, 1, 2, 3, 4].filter((j) => g & (1 << j)).map((j) => 105 + (i * 5 + j) * 10)); return klara === 100 || sena.some((n) => n > klara) ? null : { ...l, klara, hoppade: [...l.hoppade, ...sena] };
}
export function slaIhop(a, b) { // det bästa av båda: inget man har klarat försvinner
  const klar = (q, n) => n <= q.klara && !(q.hoppade || []).includes(n), klara = Math.max(a.klara, b.klara);
  return { klara, hoppade: [...new Set([...(a.hoppade || []), ...(b.hoppade || [])])].sort((x, y) => x - y).filter((n) => n <= klara && !klar(a, n) && !klar(b, n)), bilder: [...new Set([...(a.bilder || []), ...(b.bilder || [])])].sort((x, y) => x - y) };
}
