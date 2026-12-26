// Körs på Oracle-servern som en egen, avskild tjänst (se tjanst/passbit.service). Lyssnar på Firebase, bara utgående trafik,
// och skickar en notis när motståndaren har spelat alla sina ronder. Stannar programmet fungerar spelet ändå, men utan notiser.
import fs from 'node:fs';
import os from 'node:os';
import config from '../js/firebase-config.js';
import { skicka, nyaNycklar } from './webbpush.js';
import { klarnotis, signaler } from './lage.js';

const FIL = (process.env.STATE_DIRECTORY || os.homedir() + '/.config/passbit') + '/notis.json', SIDA = 'https://vg1414.github.io/passbit/';
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const h = fs.existsSync(FIL) ? JSON.parse(fs.readFileSync(FIL)) : { vapid: nyaNycklar() };
const spara = () => fs.writeFileSync(FIL, JSON.stringify(h), { mode: 0o600 });

let token, giltigTill = 0;
async function logga() { // tjänsten har ett eget anonymt konto som reglerna känner igen
  if (Date.now() < giltigTill) return token;
  const post = async (url, data) => {
    const s = await fetch(`${url}?key=${config.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
    const j = await s.json(); if (!s.ok) throw new Error('inloggning: ' + j.error?.message); return j;
  };
  if (h.refresh) token = (await post('https://securetoken.googleapis.com/v1/token', { grant_type: 'refresh_token', refresh_token: h.refresh })).id_token;
  else { const j = await post('https://identitytoolkit.googleapis.com/v1/accounts:signUp', { returnSecureToken: true }); token = j.idToken; h.refresh = j.refreshToken; h.uid = j.localId; spara(); }
  giltigTill = Date.now() + 50 * 60000;
  return token;
}
async function db(metod, vag) {
  const s = await fetch(`${config.databaseURL}/${vag}.json?auth=${await logga()}`, { method: metod, signal: AbortSignal.timeout(15000) });
  if (!s.ok) throw new Error(`${metod} ${vag.split('/')[0]}: ${s.status}`);
  return s.json();
}
async function notis(uid, m, innehall, logg) {
  if (!m) return;
  const status = await skicka(m, innehall, h.vapid, SIDA); console.log(logg, status);
  if (status === 404 || status === 410) await db('DELETE', `push/${uid}`); // mobilen har stängt av notiser
}

const igang = new Set();
async function skot(kod, plats) {
  const id = `${kod}/${plats}`; if (igang.has(id)) return; igang.add(id);
  try {
    // Raderas först: kommer en ny tid under tiden blir det en ny signal, och en notis skickas aldrig två gånger.
    await db('DELETE', `signal/${id}`);
    const n = klarnotis(await db('GET', `matcher/${kod}`), plats, kod);
    if (n) await notis(n.uid, await db('GET', `push/${n.uid}`), n.innehall, `${kod} notis`);
  } catch (e) { console.log(kod, e.message); }
  igang.delete(id);
}

// Den som slår på notiser får en testnotis. Bara nya adresser räknas, inte de som förnyas.
const kanda = new Map();
async function testa(uid, m) {
  const marke = Symbol(); kanda.set(uid, marke);
  await vanta(5000); // så att man hinner låsa mobilen
  if (kanda.get(uid) !== marke) return; // hann stänga av igen
  await notis(uid, m, { titel: 'Notiserna är på', text: 'Så här ser det ut när motståndaren har spelat klart.' }, 'testnotis').catch((e) => console.log('testnotis', e.message));
}

async function lyssna(gren, nytt) {
  const stopp = new AbortController(); let vakt;
  const levande = () => { clearTimeout(vakt); vakt = setTimeout(() => stopp.abort(), 90000); }; // servern hörs var 30:e sekund
  levande();
  try {
    const s = await fetch(`${config.databaseURL}/${gren}.json?auth=${await logga()}`, { headers: { Accept: 'text/event-stream' }, signal: stopp.signal });
    if (!s.ok) throw new Error(`lyssna ${gren}: ${s.status}`);
    console.log('lyssnar på', gren);
    let buf = '';
    for await (const bit of s.body.pipeThrough(new TextDecoderStream())) {
      levande(); buf += bit;
      const delar = buf.split('\n\n'); buf = delar.pop();
      for (const d of delar) {
        const typ = d.match(/^event: (.*)$/m)?.[1], data = d.match(/^data: (.*)$/m)?.[1];
        if (typ === 'auth_revoked' || typ === 'cancel') { giltigTill = 0; return; }
        if (typ === 'put' || typ === 'patch') { const { path, data: v } = JSON.parse(data); nytt(path, v); }
      }
    }
  } finally { clearTimeout(vakt); }
}
async function halligang(gren, nytt) {
  for (let paus = 2000; ;) {
    const t = Date.now();
    try { await lyssna(gren, nytt); } catch (e) { if (e.name !== 'AbortError') console.log(e.message); }
    paus = Date.now() - t > 60000 ? 2000 : Math.min(paus * 2, 300000);
    await vanta(paus);
  }
}

while (!token) try { await logga(); } catch (e) { console.log(e.message); await vanta(60000); }
spara(); console.log('konto', h.uid, 'publik nyckel', h.vapid.publik); // inget av detta är hemligt
if (process.argv[2] === 'konto') process.exit(0); // bara skapa kontot och nycklarna
halligang('signal', (vag, v) => { for (const [kod, plats] of signaler(vag, v)) skot(kod, plats); });
// Hela listan kommer vid anslutning och ger inga notiser, bara det som läggs till sedan.
halligang('push', (vag, v) => {
  if (vag === '/') { for (const uid of Object.keys(v || {})) if (!kanda.has(uid)) kanda.set(uid, null); return; }
  const [, uid, del] = vag.split('/'); if (del) return;
  if (!v) kanda.delete(uid); else if (!kanda.has(uid)) testa(uid, v);
});
