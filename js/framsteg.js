// Hur långt man har kommit i Resan, och vilka pusselbitar man har vunnit. Sparas i mobilen.
import { minne } from './bas.js';
import { MOTIV } from './motiv.js';
export const klara = () => minne.las('resa')?.klara || 0; // högsta nivån man har tagit sig förbi
export const hoppade = () => minne.las('resa')?.hoppade || []; // specialnivåer man har hoppat över men kan ta senare
export const arKlar = (n) => n <= klara() && !hoppade().includes(n);
export function sparaKlar(n, hoppa) { minne.spara('resa', { klara: Math.max(klara(), n), hoppade: [...hoppade().filter((q) => q !== n), ...(hoppa ? [n] : [])] }); }

// Var femte nivå (special och jätte) ger två bitar. Fyra sådana nivåer blir en bild med åtta bitar.
export const gerBitar = (n) => n % 5 === 0;
export const bildFor = (n) => Math.floor((n / 5 - 1) / 4);
export const nivaerFor = (bild) => [1, 2, 3, 4].map((i) => (bild * 4 + i) * 5);
export const vunna = (bild) => nivaerFor(bild).flatMap((n, i) => (arKlar(n) ? [i * 2, i * 2 + 1] : [])); // bitarnas nummer 0–7
export const lagda = () => minne.las('bilder') || [];
export const kanLaggas = (bild) => vunna(bild).length === 8 && !lagda().includes(bild);
export const attLagga = () => MOTIV.findIndex((_, i) => kanLaggas(i)); // -1 om ingen bild väntar
export const sparaLagd = (bild) => minne.spara('bilder', [...new Set([...lagda(), bild])]);
