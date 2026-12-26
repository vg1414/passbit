// Små hjälpare som alla delar använder.
export const $ = (id) => document.getElementById(id);
export const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; };
export const knapp = (text, klass, tryck) => { const k = el('button', klass, text); k.onclick = tryck; return k; };
export const minne = { las: (k) => { try { return JSON.parse(localStorage.getItem('pb-' + k)); } catch { return null; } }, spara: (k, v) => { try { localStorage.setItem('pb-' + k, JSON.stringify(v)); } catch { /* fullt eller privat läge */ } }, bort: (k) => localStorage.removeItem('pb-' + k) };
export const GAVUPP = 3600000; // en timme är taket och betyder att man gav upp
export function klocka(ms) {
  if (ms >= GAVUPP) return 'Gav upp';
  const t = Math.floor(ms / 100);
  return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')},${t % 10}`;
}
