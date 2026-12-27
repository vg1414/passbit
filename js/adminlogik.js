// Räknar ihop siffrorna till adminsidan. Ren logik utan skärm.
import { stallning } from './match.js';
import { infoFor, varldFor } from './resa.js';
const DAG = 864e5, poster = (v) => Object.entries(v && typeof v === 'object' ? v : {}), arTest = (namn) => String(namn).startsWith('§');
export const dagnr = (ms) => Math.floor((ms + (new Date(new Date(ms).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }).replace(' ', 'T') + 'Z') - ms)) / DAG); // svenskt dygn

export function bygg({ besok, dagar, matcher, topplista }, nu) {
  const idag = dagnr(nu), alla = new Set(), namn = new Map(), iMatch = new Set(), senast = new Map();
  const sag = (uid, n, tid) => { alla.add(uid); if (n && (tid || 0) >= (namn.get(uid)?.tid || 0)) namn.set(uid, { n: String(n).slice(0, 14), tid: tid || 0 }); };
  const rader = [];
  for (const [kod, m] of poster(matcher)) {
    const sp = [m?.spelare?.[0], m?.spelare?.[1]].filter(Boolean); if (!sp.length || sp.some((p) => arTest(p.namn))) continue;
    const s = stallning(m, 0); if (!s) continue;
    sp.forEach((p) => { sag(p.uid, p.namn, m.info.skapad); iMatch.add(p.uid); });
    const spelade = s.ronder.filter((r) => r.klar).length;
    rader.push({ kod, namn: sp.map((p) => String(p.namn).slice(0, 14)), skapad: m.info.skapad, del: s.slut ? 'slut' : sp.length < 2 ? 'vantar' : 'pagar', lage: s.slut ? `${s.vann > 0 ? sp[0].namn + ' vann' : s.vann < 0 ? sp[1].namn + ' vann' : 'Oavgjort'} ${s.poang.join('–')}` : sp.length < 2 ? 'Väntar på motståndare' : `${spelade} av ${m.info.antal} ronder klara · ${s.poang.join('–')}` });
  }
  const dagens = new Map();
  for (const [d, lista] of poster(topplista)) { const l = poster(lista).filter(([, q]) => q?.namn && !arTest(q.namn)); dagens.set(+d, l.length); l.forEach(([uid, q]) => sag(uid, q.namn, q.nar)); }
  const b = poster(besok); b.forEach(([uid, q]) => { alla.add(uid); senast.set(uid, q.senast || 0); });
  const aktiva = new Map(poster(dagar).map(([d, l]) => [+d, new Set(Object.keys(l || {}))])), under = (n) => { const u = new Set(); for (let i = 0; i < n; i++) for (const q of aktiva.get(idag - i) || []) u.add(q); return u.size; };
  const iVarld = new Map(Array.from({ length: 10 }, (_, i) => [i, 0])); for (const [, q] of b) if (q.niva > 0) { const v = varldFor(q.niva + 1); iVarld.set(v, (iVarld.get(v) || 0) + 1); }
  const varldar = [...iVarld].sort((p, q) => p[0] - q[0]).map(([nr, antal]) => ({ nr, namn: infoFor(nr).namn, antal })); // de tio första alltid, senare världar bara om någon är där
  return {
    siffror: [['Spelare totalt', alla.size], ['Idag', under(1)], ['Senaste 7 dagarna', under(7)], ['Nya på 7 dagar', b.filter(([, q]) => q.forst > nu - 7 * DAG).length], ['Har spelat match', iMatch.size], ['På hemskärmen', b.filter(([, q]) => q.app).length], ['Har notiser på', b.filter(([, q]) => q.notis).length], ['Klarat dagens bana', dagens.get(idag) || 0]],
    perDag: Array.from({ length: 30 }, (_, i) => { const d = idag - 29 + i; return { d, antal: aktiva.get(d)?.size || 0, klarat: dagens.get(d) || 0 }; }),
    varldar, resanStartad: b.filter(([, q]) => q.niva > 0).length, matcher: rader.sort((p, q) => (q.skapad || 0) - (p.skapad || 0)),
    spelare: [...namn].map(([uid, q]) => ({ namn: q.n, senast: Math.max(q.tid, senast.get(uid) || 0), niva: besok?.[uid]?.niva || 0 })).sort((p, q) => q.senast - p.senast),
  };
}
export function sedan(ms, nu) {
  const m = Math.max(0, Math.round((nu - ms) / 60000)); if (m < 1) return 'nyss'; if (m < 60) return `${m} min sedan`; const t = Math.round(m / 60); if (t < 24) return `${t} tim sedan`; const d = Math.round(t / 24); return d === 1 ? 'igår' : `${d} dagar sedan`;
}
