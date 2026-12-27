// Resan: hundra nivåer i tio världar. Ren logik utan skärm.
import { matt, normera, provaPussel, slump } from './pussel.js';
import { FRON } from './resafron.js';

export const SISTA = 100;
export const VARLDAR = [
  ['Skogen', '#24503a', '#111a18'], ['Djupet', '#1d5068', '#0f1b26'], ['Glöden', '#6b3326', '#1d1312'], ['Fjället', '#4a6072', '#151b21'], ['Öknen', '#6d5530', '#1d1812'],
  ['Skymningen', '#5b3560', '#1a131f'], ['Mossen', '#4d5a24', '#161a10'], ['Stormen', '#3c4a63', '#11151d'], ['Natten', '#28306a', '#0d0f1d'], ['Stjärnorna', '#5a4a86', '#0c0b18'],
].map(([namn, ljus, mork]) => ({ namn, ljus, mork }));
export const varldFor = (n) => Math.floor((n - 1) / 10);

// Reglerna får aldrig ge ledtrådar om lösningen, då blir nivån lättare i stället för svårare.
export const REGLER = {
  roran: ['Röran', 'Flera bitar hör inte hemma i formen. Lista ut vilka.'],
  dimma: ['Dimma', 'Delar av formen är dolda. Lägg en bit intill, så lättar dimman.'],
  lim: ['Lim', 'En lagd bit sitter fast. Blir det fel får du börja om.'],
  virvel: ['Virvel', 'Varje gång du lägger en bit snurrar de andra ett kvarts varv.'],
};
// Var femte nivå som inte är en jättenivå. Först en regel i taget, sedan två och till sist tre.
const SPECIAL = [['roran'], ['dimma'], ['lim'], ['virvel'], ['roran', 'dimma'], ['lim', 'virvel'], ['dimma', 'lim'], ['roran', 'lim'], ['dimma', 'virvel'], ['roran', 'dimma', 'lim']];
export const reglerFor = (n) => (n % 10 === 5 ? SPECIAL[varldFor(n)] : []);
export const arJatte = (n) => n % 10 === 0;

export function mattFor(n) {
  const v = varldFor(n), jatte = arJatte(n), regler = reglerFor(n), roran = regler.includes('roran');
  let antal = jatte ? Math.min(8, 5 + Math.floor(v / 2)) : n < 5 ? 3 : n < 16 ? 4 : n < 36 ? 5 : n < 66 ? 6 : 7;
  let extra = jatte ? 0 : roran ? 2 : n > 80 ? 1 : n > 50 ? n % 2 : n > 20 ? +(n % 3 === 0) : 0;
  if (antal + extra > 8) antal = 8 - extra; // fler bitar får inte plats i hyllan
  return { antal, extra, minst: Math.round(antal * 4.4), bredd: antal > 6 ? 7 : antal > 3 ? 6 : 5, hojd: antal > 6 ? 7 : antal > 3 ? 6 : 5, losningar: v === 0 ? 40 : jatte ? 12 : v < 3 ? 6 : v < 6 ? 4 : 3 };
}

export function byggNiva(n, k = FRON[n - 1]) {
  const p = provaPussel(`resa:${n}:${k}`, mattFor(n)); if (!p) return null;
  const { r, ...bana } = p; bana.regler = reglerFor(n);
  if (bana.regler.includes('dimma')) bana.dimma = bana.form[Math.floor(r() * bana.form.length)];
  return bana;
}

// Rutorna som blir synliga runt en eller flera rutor i dimman
export const synligt = (celler) => celler.flatMap(([x, y]) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => String([x + a, y + b]))));

// Världens form: en stig av nio rutor som slutar vid en ruta på två gånger två, jättenivån. -> { rutor: [[x, y] för nivå 1–9], jatte: [x, y], b, h }
export function varldsform(v) {
  const r = slump('varldsform:' + v), nara = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  for (;;) {
    const stig = [[0, 0]], tagna = new Set(['0,0']);
    while (stig.length < 9) { const m = nara(stig.at(-1)).filter((c) => !tagna.has(String(c))); if (!m.length) break; const c = m[Math.floor(r() * m.length)]; stig.push(c); tagna.add(String(c)); }
    if (stig.length < 9) continue;
    const [sx, sy] = stig[8], hall = [[sx - 1, sy - 2], [sx, sy - 2]], jatte = hall[Math.floor(r() * 2)], block = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [jatte[0] + a, jatte[1] + b]);
    if (block.some((c) => tagna.has(String(c)))) continue;
    const alla = [...stig, ...block], x0 = Math.min(...alla.map((c) => c[0])), y0 = Math.min(...alla.map((c) => c[1])), [b, h] = matt(normera(alla));
    if (b > 4 || b < 3 || h > 6 || h < 5 || stig[0][1] - y0 < h - 2 || jatte[1] !== y0 || hal(alla, x0, y0, b, h)) continue;
    return { rutor: stig.map(([x, y]) => [x - x0, y - y0]), jatte: [jatte[0] - x0, jatte[1] - y0], b, h };
  }
}
function hal(alla, x0, y0, b, h) { // tomma rutor som inte når utkanten går inte att rita snyggt
  const full = new Set(alla.map(([x, y]) => String([x - x0, y - y0]))), sedd = new Set(['-1,-1']), ko = [[-1, -1]];
  while (ko.length) { const [x, y] = ko.pop(); for (const c of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = String(c); if (c[0] < -1 || c[1] < -1 || c[0] > b || c[1] > h || full.has(k) || sedd.has(k)) continue; sedd.add(k); ko.push(c); } }
  return sedd.size + alla.length !== (b + 2) * (h + 2);
}

// Ledtrådar: en ny per dag, högst tre sparade. datum är ÅÅÅÅ-MM-DD.
export const MAXTIPS = 3;
export function tips(sparat, datum) {
  if (!sparat) return { antal: MAXTIPS, datum };
  const dagar = Math.round((Date.parse(datum) - Date.parse(sparat.datum)) / 864e5);
  return dagar > 0 ? { antal: Math.min(MAXTIPS, sparat.antal + dagar), datum } : sparat;
}
