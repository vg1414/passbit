// Nätdelen. Servern sparar spelarna och deras tider, varje mobil skapar själv samma banor ur fröet.
import { minne } from './bas.js';
import { NYCKEL } from './notisnyckel.js';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/';
let lager;

async function firebase() {
  const config = (await import('./firebase-config.js')).default;
  if (!config) throw new Error('Matcher är inte påkopplade än.');
  const [{ initializeApp }, A, D] = await Promise.all(['app', 'auth', 'database'].map((m) => import(`${SDK}firebase-${m}.js`)));
  const app = initializeApp(config), auth = A.getAuth(app), db = D.getDatabase(app);
  await auth.authStateReady();
  const uid = (auth.currentUser || (await A.signInAnonymously(auth)).user).uid;
  return {
    uid, nu: D.serverTimestamp,
    las: async (vag) => (await D.get(D.ref(db, vag))).val(),
    skriv: (andring) => D.update(D.ref(db), andring),
    lyssna: (vag, cb) => D.onValue(D.ref(db, vag), (s) => cb(s.val()), () => {}),
    // Topplistan: de snabbaste först, servern sorterar och skickar bara så många som visas.
    lyssnaTopp: (dag, antal, cb, fel) => D.onValue(D.query(D.ref(db, 'topplista/' + dag), D.orderByChild('tid'), D.limitToFirst(antal)), (s) => { const l = []; s.forEach((q) => { l.push({ uid: q.key, ...q.val() }); }); cb(l); }, fel),
    async minTopp(dag) {
      const min = (await D.get(D.ref(db, `topplista/${dag}/${uid}`))).val(); if (!min) return null;
      return { tid: min.tid, plats: (await D.get(D.query(D.ref(db, 'topplista/' + dag), D.orderByChild('tid'), D.endBefore(min.tid)))).size + 1 };
    },
    async rakna(dag, uppgifter, forsta) { // ett vanligt anrop i stället för en öppen anslutning
      const nu = { '.sv': 'timestamp' }, svar = await fetch(`${config.databaseURL}/.json?auth=${await auth.currentUser.getIdToken()}`, { method: 'PATCH', body: JSON.stringify({
        ...(forsta ? { [`besok/${uid}/forst`]: nu } : {}), [`besok/${uid}/senast`]: nu, ...Object.fromEntries(Object.entries(uppgifter).map(([k, v]) => [`besok/${uid}/${k}`, v])), [`dagar/${dag}/${uid}`]: true }) });
      return svar.ok;
    },
    meddela: (id, m) => D.set(D.ref(db, `meddelanden/${uid}/${id}`), { ...m, tid: D.serverTimestamp() }),
    vakna: () => { D.goOffline(db); D.goOnline(db); }, // efter sömn kan uppkopplingen vara död utan att det märks
  };
}
export const vakna = async () => { if (lager) (await lager).vakna(); };
export function anslut() {
  lager ??= (new URLSearchParams(location.search).has('testnat') ? import('../test/latsasnat.js').then((m) => m.default()) : firebase()).catch((e) => { lager = null; throw e; });
  return lager;
}
const slumpa = (tecken, n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => tecken[x % tecken.length]).join('');

export async function skapaMatch(namn, niva, antal, forra) {
  const n = await anslut(), kod = slumpa('ABCDEFGHJKLMNPQRSTUVWXYZ', 6);
  await n.skriv({
    [`matcher/${kod}/info`]: { fro: slumpa('abcdefghjkmnpqrstuvwxyz23456789', 8), niva, antal, skapad: n.nu() },
    [`matcher/${kod}/spelare/0`]: { uid: n.uid, namn }, [`matcher/${kod}/senast/0`]: n.nu(), [`mina/${n.uid}/${kod}`]: n.nu(),
    ...(forra ? { [`matcher/${forra}/revansch`]: kod } : {}),
  });
  return kod;
}
export const raknaBesok = async (...a) => (await anslut()).rakna?.(...a);
export const minPlats = (m, uid) => [0, 1].find((p) => m?.spelare?.[p]?.uid === uid);
export async function gaMed(kod, namn) {
  const n = await anslut();
  try { await n.skriv({ [`matcher/${kod}/spelare/1`]: { uid: n.uid, namn }, [`matcher/${kod}/senast/1`]: n.nu(), [`mina/${n.uid}/${kod}`]: n.nu() }); } catch (e) {
    if (minPlats(await n.las('matcher/' + kod), n.uid) === undefined) throw new Error('Någon annan hann före, matchen är full.');
  }
}
// Tiden sparas först i mobilen och skickas sedan. Saknas nät skickas den nästa gång appen öppnas.
export function sparaTid(kod, plats, r, ms) {
  const o = minne.las('osant') || {}; (o[kod] ??= { plats, tider: {} }).tider[r] = ms; minne.spara('osant', o);
  return skickaOsant();
}
export const osant = (kod) => minne.las('osant')?.[kod]?.tider || {};
export async function skickaOsant() {
  const o = minne.las('osant'); if (!o || !Object.keys(o).length) return;
  const n = await anslut();
  for (const [kod, { plats, tider }] of Object.entries(o)) for (const [r, ms] of Object.entries(tider)) {
    const vag = `matcher/${kod}/tider/${plats}/${r}`;
    // Nekas skrivningen fast tiden redan finns har den kommit fram tidigare.
    try { await n.skriv({ [vag]: ms, [`matcher/${kod}/senast/${plats}`]: n.nu(), ...(NYCKEL ? { [`signal/${kod}/${plats}`]: n.nu() } : {}) }); // signalen väcker tjänsten som skickar notisen
    } catch (e) { if (await n.las(vag) === null && await n.las(`matcher/${kod}/info`) !== null) throw e; } // finns inte matchen längre har den städats bort, och då kastas tiden så att den inte stoppar de andra
    const nu = minne.las('osant') || {}; delete nu[kod]?.tider[r];
    if (nu[kod] && !Object.keys(nu[kod].tider).length) delete nu[kod];
    minne.spara('osant', nu);
  }
}
