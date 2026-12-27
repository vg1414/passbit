// Stoppar stötande namn på topplistan och i matcher. Orden ligger bara som omräknade koder (js/namnord.js), inte läsbara.
import { DEL, HEL } from './namnord.js';
export function kod(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h ^ (h >>> 15)) >>> 0; }
const LIKA = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '€': 'e', '!': 'i', '|': 'i', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', і: 'i' }; // siffror, tecken och kyrilliska bokstäver som ser ut som våra
const utanPrickar = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), utdragna = (s) => [s, s.replace(/(.)\1{2,}/gu, '$1'), s.replace(/(.)\1{2,}/gu, '$1$1')]; // tre eller fler likadana i rad är ett knep, dubbla är vanlig stavning
export function varianter(namn) { // namnet utan knep: på flera sätt, eftersom 1 kan vara både i och l
  const rent = String(namn).normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, ''), ut = new Set();
  for (const ett of ['i', 'l']) { const s = [...rent].map((c) => (c === '1' || c === '|' || c === '!' ? ett : LIKA[c] || c)).join('').normalize('NFC').replace(/[^\p{L}\s_.\-]/gu, ''); ut.add(s); ut.add(utanPrickar(s)); ut.add([...s].map((c) => ('åäö'.includes(c) ? c : utanPrickar(c))).join('')); ut.add([...rent].map((c) => LIKA[c] || c).join('')); }
  return [...ut];
}
export function stotande(namn) {
  for (const v of varianter(namn)) {
    const ihop = v.replace(/[^\p{L}]/gu, ''), ord = [...v.split(/[^\p{L}]+/u), ihop];
    if (ord.some((o) => o && utdragna(o).some((q) => HEL.has(kod(q))))) return true;
    for (const s of new Set(utdragna(ihop))) for (let a = 0; a < s.length; a++) for (let b = a + 4; b <= s.length; b++) if (DEL.has(kod(s.slice(a, b)))) return true;
  }
  return false;
}
export const visat = (namn) => { const n = String(namn).slice(0, 14); return stotande(n) ? 'Spelare' : n; }; // det som andra får se
