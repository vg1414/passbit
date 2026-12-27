// Hur långt man har kommit i Resan, och vilka pusselbitar man har vunnit. Sparas i mobilen.
import { minne } from './bas.js';
import { MOTIV } from './motiv.js';
import { arSista, forstaI, nivaerI, varldFor } from './resa.js';
export const klara = () => minne.las('resa')?.klara || 0; // högsta nivån man har tagit sig förbi
export const hoppade = () => minne.las('resa')?.hoppade || []; // specialnivåer man hoppade över medan det gick, de måste klaras innan nästa värld öppnas
export const arKlar = (n) => n <= klara() && !hoppade().includes(n);
export function sparaKlar(n) { minne.spara('resa', { klara: Math.max(klara(), n), hoppade: hoppade().filter((q) => q !== n) }); }
const kopta = () => minne.las('kopta') || []; // specialnivåer där regeln är köpt loss, för alltid
export const arKopt = (n) => kopta().includes(n);
export const sparaKopt = (n) => minne.spara('kopta', [...kopta(), n]);

// En värld blir en bild som visar nästa värld. I de tio första ger varje nivå en bit och special- och jättenivån fyra, tillsammans sexton. I de större världarna ger alla tjugo nivåer en bit var.
export const antalBitar = (bild) => (bild < 10 ? 16 : 20);
export const bildFor = varldFor;
export const bitarFor = (n) => { const v = varldFor(n), l = n - forstaI(v) + 1; return v > 9 ? [l - 1] : l === 5 ? [4, 5, 6, 7] : l === 10 ? [12, 13, 14, 15] : [l < 5 ? l - 1 : l + 2]; }; // bitarnas nummer, från 0
const nivaer = (bild) => Array.from({ length: nivaerI(bild) }, (_, i) => forstaI(bild) + i);
export const vunna = (bild) => nivaer(bild).filter(arKlar).flatMap(bitarFor);
export const saknas = (bild) => nivaer(bild).find((n) => !arKlar(n)); // nivån där nästa bit finns
export const lagda = () => minne.las('varldsbilder') || [];
export const kanLaggas = (bild) => vunna(bild).length === antalBitar(bild) && !lagda().includes(bild);
export const attLagga = () => MOTIV.findIndex((_, i) => kanLaggas(i)); // -1 om ingen bild väntar
// Nästa värld öppnas när alla nivåer är klarade, även de man hoppade över, och pusslet är lagt. null om vägen är fri, annars { varld, niva }: nivån som fattas, eller 0 om det är pusslet.
// Den som redan har kommit in i nästa värld stängs inte ute.
export function sparr() { const k = klara(); if (!k || !arSista(k)) return null; const v = varldFor(k); const niva = saknas(v) || 0; return niva || (v < MOTIV.length && !lagda().includes(v)) ? { varld: v, niva } : null; }
export const sparaLagd = (bild) => minne.spara('varldsbilder', [...new Set([...lagda(), bild])]);
// Bitar man har vunnit men inte sett landa i albumet än.
export const osedda = (bild) => { const s = minne.las('seddaBitar')?.[bild] || []; return lagda().includes(bild) ? [] : vunna(bild).filter((i) => !s.includes(i)); };
export const markeraSedda = (bild) => minne.spara('seddaBitar', { ...minne.las('seddaBitar'), [bild]: vunna(bild) });
export const nagotNytt = () => attLagga() >= 0 || MOTIV.some((_, i) => osedda(i).length > 0);
