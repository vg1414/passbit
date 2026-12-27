// En kort kod som flyttar Resan till en annan enhet, till exempel från Safari till appen på hemskärmen. Allt ligger i själva koden, ingen server behövs.
const TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // utan I, O, 0 och 1, som är lätta att blanda ihop
const kontroll = (v) => { let h = Math.imul(v ^ 0x5bd1e995, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return (h ^ (h >>> 13)) >>> 24; }; // blandar om ordentligt, så att ett feltecken nästan alltid märks
// 7 bitar nivå, 10 bitar överhoppade specialnivåer (5, 15 … 95), 10 bitar lagda bilder, 8 bitar kontroll = 35 bitar = 7 tecken
export function tillKod({ klara, hoppade = [], bilder = [] }) {
  let v = klara & 127; for (const n of hoppade) v |= 1 << (7 + (n - 5) / 10); for (const b of bilder) v |= 1 << (17 + b);
  const allt = v * 256 + kontroll(v); let ut = ''; for (let i = 6; i >= 0; i--) ut += TECKEN[Math.floor(allt / 32 ** i) % 32]; return ut;
}
export function franKod(text) { // null om koden är fel
  const k = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (k.length !== 7 || [...k].some((t) => !TECKEN.includes(t))) return null;
  const allt = [...k].reduce((s, t) => s * 32 + TECKEN.indexOf(t), 0), v = Math.floor(allt / 256), klara = v & 127; if (allt % 256 !== kontroll(v) || klara > 100) return null;
  const hoppade = Array.from({ length: 10 }, (_, i) => i).filter((i) => v & (1 << (7 + i))).map((i) => i * 10 + 5), bilder = Array.from({ length: 10 }, (_, i) => i).filter((i) => v & (1 << (17 + i))); return hoppade.some((n) => n > klara) ? null : { klara, hoppade, bilder };
}
export function slaIhop(a, b) { // det bästa av båda: inget man har klarat försvinner
  const klar = (q, n) => n <= q.klara && !(q.hoppade || []).includes(n), klara = Math.max(a.klara, b.klara);
  return { klara, hoppade: Array.from({ length: 10 }, (_, i) => i * 10 + 5).filter((n) => n <= klara && !klar(a, n) && !klar(b, n)), bilder: [...new Set([...(a.bilder || []), ...(b.bilder || [])])].sort() };
}
