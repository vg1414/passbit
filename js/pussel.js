// Skapar banorna. Samma frö ger alltid exakt samma bana, på alla mobiler. Ren logik utan skärm.
const FORMER = [
  'xxx', 'xx/x.', // 3 rutor
  'xxxx', 'xxx/x..', 'xxx/.x.', 'xx./.xx', 'xx/xx', // 4 rutor
  'xx/xx/x.', 'xxxx/x...', 'xxxx/.x..', 'xxx./..xx', 'xxx/x../x..', 'xx./.xx/..x', 'xxx/.x./.x.', 'x.x/xxx', 'xx./.xx/.x.', // 5 rutor
].map((t) => t.split('/').flatMap((rad, y) => [...rad].flatMap((c, x) => (c === 'x' ? [[x, y]] : []))));

export const NIVAER = [
  { namn: 'Lätt', text: '3 bitar', antal: 3, extra: 0, minst: 11, bredd: 5, hojd: 5, losningar: 99 },
  { namn: 'Medel', text: '4 bitar', antal: 4, extra: 0, minst: 17, bredd: 6, hojd: 6, losningar: 4 },
  { namn: 'Svår', text: '5 bitar och en som blir över', antal: 5, extra: 1, minst: 22, bredd: 6, hojd: 6, losningar: 3 },
];

export function slump(text) { // text -> jämn slump 0–1, samma följd varje gång
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normera(celler) {
  const x0 = Math.min(...celler.map((c) => c[0])), y0 = Math.min(...celler.map((c) => c[1]));
  return celler.map(([x, y]) => [x - x0, y - y0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
export const rotera = (c) => normera(c.map(([x, y]) => [-y, x]));
export const vand = (c) => normera(c.map(([x, y]) => [-x, y]));
export const matt = (c) => [Math.max(...c.map((p) => p[0])) + 1, Math.max(...c.map((p) => p[1])) + 1];
const nyckel = (x, y) => x + ',' + y;

export function allaLagen(celler) {
  const ut = new Map(); let c = normera(celler);
  for (let i = 0; i < 8; i++) { ut.set(c.join(' '), c); c = i === 3 ? vand(c) : rotera(c); }
  return [...ut.values()];
}

// Räknar hur många sätt formen kan fyllas på, men slutar vid max.
export function raknaLosningar(form, bitar, max = 99) {
  const kvar = new Set(form.map((c) => nyckel(...c))), lagen = bitar.map(allaLagen), anvand = bitar.map(() => false);
  let n = 0;
  (function prova() {
    if (n >= max) return;
    const ruta = form.find((c) => kvar.has(nyckel(...c)));
    if (!ruta) { n++; return; }
    const provade = new Set();
    lagen.forEach((l, i) => {
      if (anvand[i] || provade.has(l[0].length + ':' + l.map((c) => c.join(' ')).sort()[0])) return;
      provade.add(l[0].length + ':' + l.map((c) => c.join(' ')).sort()[0]); // två lika bitar är samma lösning
      for (const c of l) {
        const dit = c.map(([x, y]) => nyckel(x - c[0][0] + ruta[0], y - c[0][1] + ruta[1])); // första rutan i läsordning måste täcka den här
        if (!dit.every((k) => kvar.has(k))) continue;
        dit.forEach((k) => kvar.delete(k)); anvand[i] = true;
        prova();
        dit.forEach((k) => kvar.add(k)); anvand[i] = false;
      }
    });
  })();
  return n;
}

function harHal(form) { // en tom ruta som inte når utkanten
  const full = new Set(form.map((c) => nyckel(...c))), [b, h] = matt(form), sedd = new Set(['-1,-1']), ko = [[-1, -1]];
  while (ko.length) {
    const [x, y] = ko.pop();
    for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const k = nyckel(i, j);
      if (i < -1 || j < -1 || i > b || j > h || full.has(k) || sedd.has(k)) continue;
      sedd.add(k); ko.push([i, j]);
    }
  }
  return sedd.size + form.length !== (b + 2) * (h + 2);
}

function forsok(r, niva) {
  const pool = FORMER.map((_, i) => i), valda = [];
  while (valda.length < niva.antal + niva.extra) valda.push(FORMER[pool.splice(Math.floor(r() * pool.length), 1)[0]]);
  const bitar = valda.slice(0, niva.antal);
  if (bitar.reduce((s, b) => s + b.length, 0) < niva.minst) return null;
  const f = niva.dubbel ? tvaFormer(r, bitar, niva) : fogaIhop(r, bitar, niva);
  return f && { ...f, valda };
}
function tvaFormer(r, bitar, niva) { // sida vid sida med en tom kolumn emellan
  const halva = bitar.length >> 1, a = fogaIhop(r, bitar.slice(0, halva), niva), b = a && fogaIhop(r, bitar.slice(halva), niva); if (!b) return null;
  const [ba, ha] = matt(a.form), [, hb] = matt(b.form), h = Math.max(ha, hb), flytta = (c, x, y) => c.map(([i, j]) => [i + x, j + y]), ya = (h - ha) >> 1, yb = (h - hb) >> 1;
  return { form: normera([...flytta(a.form, 0, ya), ...flytta(b.form, ba + 1, yb)]), lagda: [...a.lagda.map((l) => flytta(l, 0, ya)), ...b.lagda.map((l) => flytta(l, ba + 1, yb))] };
}
function fogaIhop(r, bitar, niva) {
  let form = [], lagda = [];
  for (const bit of bitar) {
    const upptagen = new Set(form.map((c) => nyckel(...c))), val = [];
    for (const c of allaLagen(bit)) {
      if (!form.length) { val.push([0, c]); continue; }
      for (let y = -5; y <= niva.hojd; y++) for (let x = -5; x <= niva.bredd; x++) {
        const dit = c.map(([a, b]) => [a + x, b + y]);
        if (dit.some((p) => upptagen.has(nyckel(...p)))) continue;
        const kanter = dit.reduce((s, [a, b]) => s + [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].filter((p) => upptagen.has(nyckel(...p))).length, 0);
        const alla = [...form, ...dit], [b, h] = matt(normera(alla));
        if (kanter >= 2 && b <= niva.bredd && h <= niva.hojd) val.push([kanter, dit]);
      }
    }
    if (!val.length) return null;
    val.sort((a, b) => b[0] - a[0]); // helst tätt ihop, men inte alltid tätast
    const dit = val[Math.floor(r() * (form.length ? Math.max(1, Math.ceil(val.length * 0.35)) : val.length))][1];
    lagda.push(dit); form = [...form, ...dit];
  }
  const x0 = Math.min(...form.map((c) => c[0])), y0 = Math.min(...form.map((c) => c[1]));
  lagda = lagda.map((l) => l.map(([x, y]) => [x - x0, y - y0]));
  form = normera(form);
  return harHal(form) ? null : { form, lagda };
}

// Blandar bitarna och vrider dem slumpvis.
function duka(f, r) {
  const ordning = f.valda.map((_, j) => j), blandad = [];
  while (ordning.length) blandad.push(ordning.splice(Math.floor(r() * ordning.length), 1)[0]);
  const bitar = blandad.map((j, plats) => {
    const l = allaLagen(f.valda[j]);
    return { celler: l[Math.floor(r() * l.length)], farg: plats };
  });
  return { form: f.form, bitar, losning: f.lagda.map((celler, j) => ({ bit: blandad.indexOf(j), celler })) };
}
// -> { form: rutor att fylla, bitar: [{ celler, farg }], losning: [{ bit, celler }] }
export function skapaPussel(fro, nivaNr) {
  const r = slump('passbit:' + fro + ':' + nivaNr), niva = NIVAER[nivaNr];
  for (let i = 0; ; i++) {
    const f = forsok(r, niva);
    if (f && !(i < 400 && raknaLosningar(f.form, f.valda, niva.losningar + 1) > niva.losningar)) return duka(f, r);
  }
}
// Ett enda försök med egna mått, eller null. Resan har räknat ut i förväg vilka frön som ger bra banor.
export function provaPussel(fro, niva) {
  const r = slump(fro), f = forsok(r, niva);
  return f && { ...duka(f, r), r };
}
