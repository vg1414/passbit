// Resan: hundra nivåer i tio världar, fyrahundra till i tjugo större världar, och sedan fortsätter den utan slut med samma teman i nya former. Ren logik utan skärm.
import { matt, normera, provaPussel, slump } from './pussel.js';
import { FRON } from './resafron.js';
import { ANDRA_VARVET, NYA_VARLDAR, SENARE_VARV } from './varldar.js';

export const SISTA = 500; // sista nivån som har en egen värld
export const VARLDAR = [
  ['Skogen', '#24503a', '#111a18', '#c6f07a'], ['Djupet', '#1d5068', '#0f1b26', '#8fe3ff'], ['Vulkanen', '#6b3326', '#1d1312', '#ffa04a'], ['Fjället', '#4a6072', '#151b21', '#d8ecff'], ['Öknen', '#6d5530', '#1d1812', '#ffd77a'],
  ['Skymningen', '#5b3560', '#1a131f', '#f0a0ea'], ['Mossen', '#4d5a24', '#161a10', '#d8f07a'], ['Stormen', '#3c4a63', '#11151d', '#fff2a0'], ['Natten', '#28306a', '#0d0f1d', '#aab8ff'], ['Stjärnorna', '#5a4a86', '#0c0b18', '#ffd98a'],
  ...NYA_VARLDAR,
].map(([namn, ljus, mork, glans]) => ({ namn, ljus, mork, glans })); // glans = ljuset när man klarar en nivå
// De tio första världarna har tio nivåer var, alla andra tjugo.
export const nivaerI = (v) => (v < 10 ? 10 : 20);
export const forstaI = (v) => (v < 10 ? v * 10 + 1 : 101 + (v - 10) * 20);
export const sistaI = (v) => forstaI(v + 1) - 1;
export const varldFor = (n) => (n <= 100 ? Math.floor((n - 1) / 10) : 10 + Math.floor((n - 101) / 20));
export const arSista = (n) => n === sistaI(varldFor(n)); // världens sista nivå
export function infoFor(v) { // efter nivå 500 kommer miljöerna tillbaka under nya namn
  const antal = VARLDAR.length, q = VARLDAR[v % antal], varv = Math.floor(v / antal);
  return varv === 0 ? q : { ...q, namn: varv === 1 ? ANDRA_VARVET[v % antal] : `${q.namn} ${SENARE_VARV[(varv - 2) % SENARE_VARV.length]}` };
}
const tiotal = (n) => Math.floor((n - 1) / 10); // reglerna och svårigheten går i steg om tio nivåer, oberoende av världarna

// En regel ska ge mer att pröva eller mindre att se. Den får aldrig ge en ledtråd, då blir nivån lättare. Sist: vad som händer när man köper loss regeln.
export const REGLER = {
  roran: ['Röran', 'Du får två bitar för mycket. Alla ska alltså inte användas.', 'De två extra bitarna försvinner.'],
  sten: ['Stenen', 'Du får en liten sten som täcker en valfri ruta. Resten ska bitarna fylla.', 'Stenen läggs på rätt plats.'],
  minne: ['Minnet', 'Du ser en liten form några sekunder, sedan är den helt dold. Töm för att se den igen.', 'Formen syns hela tiden.'],
  dimma: ['Dimma', 'Du ser bara rutorna runt biten du lade senast. Resten är dold.', 'Dimman lättar.'],
};
// Var femte nivå som inte är en jättenivå. Först en regel i taget, sedan flera ihop. Minnet står alltid för sig självt, det kräver en liten form.
const SPECIAL = [['roran'], ['sten'], ['minne'], ['dimma'], ['roran', 'sten'], ['roran', 'dimma'], ['minne'], ['sten', 'dimma'], ['minne'], ['roran', 'sten', 'dimma']];
// Minnets former: största mått, högst så många hörn (få hörn = lätt att minnas) och sekunder att titta.
const MINNEN = { 25: { bredd: 4, hojd: 3, minst: 10, horn: 6, tid: 5 }, 65: { bredd: 4, hojd: 4, minst: 12, horn: 8, tid: 6 }, 85: { bredd: 4, hojd: 4, minst: 12, horn: 10, tid: 5 } };
const minnet = (n) => MINNEN[n > 100 && n % 100 === 25 ? 65 : n % 100]; // efter nivå 100 är även det första minnet lite större
export const reglerFor = (n) => (n % 10 === 5 ? SPECIAL[tiotal(n) % 10] : []);
export const arJatte = (n) => n % 10 === 0;

export function mattFor(n) {
  const v = Math.min(9, tiotal(n)), jatte = arJatte(n), regler = reglerFor(n), roran = regler.includes('roran'), sten = +regler.includes('sten');
  if (minnet(n)) return { antal: 3, extra: 0, losningar: 8, ...minnet(n) };
  let antal = jatte ? Math.min(8, 5 + Math.floor(v / 2)) : n < 5 ? 3 : n < 16 ? 4 : n < 36 ? 5 : n < 66 ? 6 : 7;
  const extra = jatte ? 0 : roran ? 2 : regler.length ? 0 : n > 50 ? n % 2 : n > 20 && n < 36 ? +(n % 3 === 0) : 0;
  if (regler.includes('dimma') || (roran && sten)) antal = n < 60 ? 4 : 5; // i dimma, och när två regler läggs ihop, räcker en mindre form
  antal = Math.min(antal, 8 - extra - sten); // fler än åtta bitar får inte plats i hyllan
  return { antal, extra, minst: Math.round(antal * 4.4), bredd: antal > 6 ? 7 : antal > 3 ? 6 : 5, hojd: antal > 6 ? 7 : antal > 3 ? 6 : 5, losningar: sten ? 8 : v === 0 ? 40 : jatte ? 12 : v < 3 ? 6 : v < 6 ? 4 : 3 };
}
// Stenen: en extra ruta intill formen, inom samma mått och utan att skapa hål, och en bit på en ruta som täcker den.
export function laggTillSten(bana, r) {
  const full = new Set(bana.form.map(String)), [b, h] = matt(bana.form), val = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (!full.has(String([x, y])) && [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some((c) => full.has(String(c))) && !hal([...bana.form, [x, y]], 0, 0, b, h)) val.push([x, y]);
  if (!val.length) return false;
  const ruta = val[Math.floor(r() * val.length)]; bana.form = normera([...bana.form, ruta]);
  bana.losning.push({ bit: bana.bitar.length, celler: [ruta] }); bana.bitar.push({ celler: [[0, 0]], farg: 7 }); return true;
}
// Antal hörn i formens ytterkant: en rektangel har fyra.
export function horn(form) {
  const full = new Set(form.map(String)); let n = 0;
  for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) n += [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]].filter((c) => full.has(String(c))).length % 2;
  return n;
}
export function byggNiva(n, k = FRON[n - 1]) {
  if (k === undefined) for (k = 0; ; k++) { const b = byggNiva(n, k); if (b) return b; } // efter de uträknade nivåerna: första fröet som fungerar, samma för alla
  const m = mattFor(n), p = provaPussel(`resa:${n}:${k}`, m); if (!p) return null;
  const { r, ...bana } = p; bana.regler = reglerFor(n);
  if (bana.regler.includes('sten') && !laggTillSten(bana, r)) return null;
  if (m.horn && horn(bana.form) > m.horn) return null;
  if (m.tid) bana.minne = m.tid;
  if (bana.regler.includes('dimma')) bana.dimma = bana.form[Math.floor(r() * bana.form.length)];
  return bana;
}

// Regeln är köpt loss: bitarna som blir över är borta, hela formen syns, och stenen ska låsas på sin plats (last).
export function utanRegler(bana) {
  const kvar = bana.losning.map((l) => l.bit).sort((a, b) => a - b), losning = bana.losning.map((l) => ({ ...l, bit: kvar.indexOf(l.bit) }));
  return { ...bana, bitar: kvar.map((i) => bana.bitar[i]), losning, last: losning.filter((l) => l.celler.length === 1), regler: [], minne: 0, dimma: null };
}

// Rutorna som blir synliga runt en eller flera rutor i dimman
export const synligt = (celler) => celler.flatMap(([x, y]) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => String([x + a, y + b]))));

// Världens form: en stig av rutor där var tionde nivå är en ruta på två gånger två. Nya världar har två sådana, en på mitten och en sist. -> { platser: [[x, y, sida] per nivå], form: alla rutor, b, h }
const former = [];
export const varldsform = (v) => (former[v] ??= byggForm(v));
function byggForm(v) {
  const r = slump('varldsform:' + v), nara = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]], fyra = ([x, y]) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], ta = (l) => l[Math.floor(r() * l.length)];
  const langa = nivaerI(v) > 10, delar = nivaerI(v) / 10, [b0, b1, h0, h1] = langa ? [4, 5, 7, 8] : [3, 4, 5, 6];
  for (;;) {
    const platser = [], tagna = new Set(); let har = [[0, 0]], fel = false, vx = 0, hx = 0;
    const far = ([x]) => !langa || (Math.max(hx, x) - Math.min(vx, x) < b1), minns = ([x]) => { vx = Math.min(vx, x); hx = Math.max(hx, x); }; // de stora formerna får inte bli för breda på vägen, annars tar letandet lång tid
    for (let d = 0; d < delar && !fel; d++) {
      for (let i = 0; i < 9; i++) { const m = har.filter((c) => !tagna.has(String(c)) && far(c)); if (!m.length) { fel = true; break; } const c = m.length > 1 || i || d ? ta(m) : m[0]; platser.push([...c, 1]); tagna.add(String(c)); minns(c); har = nara(c); }
      if (fel) break; const [sx, sy] = platser.at(-1), hall = [[sx - 1, sy - 2], [sx, sy - 2]], jatte = ta(hall), block = fyra(jatte);
      if (block.some((c) => tagna.has(String(c)) || !far(c))) { fel = true; break; }
      platser.push([...jatte, 2]); block.forEach((c) => { tagna.add(String(c)); minns(c); }); har = block.flatMap(nara);
    }
    if (fel) continue;
    const alla = platser.flatMap(([x, y, s]) => (s === 2 ? fyra([x, y]) : [[x, y]])), x0 = Math.min(...alla.map((c) => c[0])), y0 = Math.min(...alla.map((c) => c[1])), [b, h] = matt(normera(alla));
    if (b > b1 || b < b0 || h > h1 || h < h0 || platser[0][1] - y0 < h - 2 || platser.at(-1)[1] !== y0 || hal(alla, x0, y0, b, h)) continue;
    return { platser: platser.map(([x, y, s]) => [x - x0, y - y0, s]), form: alla.map(([x, y]) => [x - x0, y - y0]), b, h };
  }
}
function hal(alla, x0, y0, b, h) { // tomma rutor som inte når utkanten går inte att rita snyggt
  const full = new Set(alla.map(([x, y]) => String([x - x0, y - y0]))), sedd = new Set(['-1,-1']), ko = [[-1, -1]];
  while (ko.length) { const [x, y] = ko.pop(); for (const c of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = String(c); if (c[0] < -1 || c[1] < -1 || c[0] > b || c[1] > h || full.has(k) || sedd.has(k)) continue; sedd.add(k); ko.push(c); } }
  return sedd.size + alla.length !== (b + 2) * (h + 2);
}

// Ledtrådar: en ny per dag så länge man har färre än tre. De man tjänar in läggs ovanpå, högst sju sammanlagt. datum är ÅÅÅÅ-MM-DD.
export const MAXTIPS = 3, TAK = 7, LOSPRIS = 2; // LOSPRIS: vad det kostar att köpa loss regeln på en specialnivå
export function tips(sparat, datum) {
  if (!sparat) return { antal: MAXTIPS, datum };
  const dagar = Math.round((Date.parse(datum) - Date.parse(sparat.datum)) / 864e5);
  return dagar > 0 ? { antal: Math.max(sparat.antal, Math.min(MAXTIPS, sparat.antal + dagar)), datum } : sparat;
}
export const medTjanade = (antal, nya) => Math.max(antal, Math.min(TAK, antal + nya));
// Dagens bana flera dagar i rad: var tredje dag ger en extra ledtråd. svit är antalet dagar i rad, med dagen man just klarade.
export const SVIT = 3;
export const svitledtrad = (svit) => (svit > 0 && svit % SVIT === 0 ? 1 : 0);
