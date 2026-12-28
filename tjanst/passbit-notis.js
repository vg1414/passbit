// Körs på Oracle-servern i samma program som Hörnstens notiser (hornsten/tjanst/start.js), men med egna nycklar och eget konto.
// Lyssnar på Firebase, bara utgående trafik, och skickar en notis när motståndaren har spelat alla sina ronder. Stannar programmet fungerar spelet ändå, men utan notiser.
import fs from 'node:fs';
import os from 'node:os';
import config from '../js/firebase-config.js';
import { skicka, nyaNycklar } from './webbpush.js';
import { enITaget, gamla, klarnotis, signaler } from './lage.js';
import { attRakna, raknaIn } from './statistik.js';

const FIL = (process.env.STATE_DIRECTORY || os.homedir() + '/.config/passbit') + '/passbit.json', SIDA = 'https://vg1414.github.io/passbit/';
const logg = (...a) => console.log('passbit:', ...a);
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
async function db(metod, vag, data) {
  const s = await fetch(`${config.databaseURL}/${vag}.json?auth=${await logga()}`, { method: metod, signal: AbortSignal.timeout(15000), ...(data && { body: JSON.stringify(data) }) });
  if (!s.ok) throw new Error(`${metod} ${vag.split('/')[0]}: ${s.status}`);
  return s.json();
}
async function notis(uid, m, innehall, vad) {
  if (!m) return;
  const status = await skicka(m, innehall, h.vapid, SIDA); logg(vad, status);
  if (status === 404 || status === 410) await db('DELETE', `push/${uid}`); // mobilen har stängt av notiser
}

// Statistiken. En duell i taget, så att två som blir klara samtidigt inte skriver över varandra. Märket raknad sätts i samma skrivning och kan bara sättas en gång.
let ko = Promise.resolve();
const rakna = (kod) => (ko = ko.then(async () => {
  try {
    const m = await db('GET', `matcher/${kod}`); if (!attRakna(m)) return true;
    const nytt = { [`matcher/${kod}/raknad`]: true }; for (const p of [0, 1]) { const { uid } = m.spelare[p]; nytt[`stats/${uid}`] = raknaIn(await db('GET', `stats/${uid}`), m, p); }
    await db('PATCH', '', nytt); logg(kod, 'inräknad'); return true;
  } catch (e) { logg('statistik', kod, e.message); return false; }
}));

const meddelade = new Set(); // en notis per spelare och match, även om flera tider kommer på en gång
const skot = enITaget(async (id) => {
  const [kod, plats] = [id.slice(0, 6), +id.slice(7)];
  try {
    // Raderas först: kommer en ny tid under tiden blir det en ny signal.
    await db('DELETE', `signal/${id}`);
    const n = klarnotis(await db('GET', `matcher/${kod}`), plats, kod);
    await rakna(kod); if (n && !meddelade.has(id)) { meddelade.add(id); await notis(n.uid, await db('GET', `push/${n.uid}`), n.innehall, `${kod} notis`); }
  } catch (e) { logg(kod, e.message); }
});

// Den som slår på notiser får en testnotis. Bara nya adresser räknas, inte de som förnyas.
const kanda = new Map();
async function testa(uid, m) {
  const marke = Symbol(); kanda.set(uid, marke);
  await vanta(5000); // så att man hinner låsa mobilen
  if (kanda.get(uid) !== marke) return; // hann stänga av igen
  await notis(uid, m, { titel: 'Notiserna är på', text: 'Så här ser det ut när motståndaren har spelat klart.' }, 'testnotis').catch((e) => logg('testnotis', e.message));
}

// Städar bort matcher som har legat orörda i tre dygn. Databasens regler nekar allt som är yngre, även om det blir fel här eller om någon hinner spela precis innan.
async function stada() {
  try {
    const alla = await db('GET', 'matcher') || {}, kvar = new Set(), nar = (m) => Math.max(...Object.values(m.senast || { 0: m.info.skapad }));
    for (const [kod] of Object.entries(alla).filter(([, m]) => attRakna(m)).sort((a, b) => nar(a[1]) - nar(b[1]))) if (!await rakna(kod)) kvar.add(kod); // missade dueller räknas in här. Gick det inte får matchen ligga kvar till nästa gång
    const bort = gamla(alla, Date.now()).filter((m) => !kvar.has(m.kod)); let antal = 0;
    for (const m of bort) try { await db('PATCH', '', m.bort); antal++; } catch (e) { logg('städning', m.kod, e.message); }
    if (bort.length) logg('städade bort', antal, 'av', bort.length, 'gamla matcher');
  } catch (e) { logg('städning', e.message); }
}

async function lyssna(gren, nytt) {
  const stopp = new AbortController(); let vakt;
  const levande = () => { clearTimeout(vakt); vakt = setTimeout(() => stopp.abort(), 90000); }; // servern hörs var 30:e sekund
  levande();
  try {
    const s = await fetch(`${config.databaseURL}/${gren}.json?auth=${await logga()}`, { headers: { Accept: 'text/event-stream' }, signal: stopp.signal });
    if (!s.ok) throw new Error(`lyssna ${gren}: ${s.status}`);
    logg('lyssnar på', gren);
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
    try { await lyssna(gren, nytt); } catch (e) { if (e.name !== 'AbortError') logg(e.message); }
    paus = Date.now() - t > 60000 ? 2000 : Math.min(paus * 2, 300000);
    await vanta(paus);
  }
}

while (!token) try { await logga(); } catch (e) { logg(e.message); await vanta(60000); }
if (!fs.existsSync(FIL)) spara(); logg('konto', h.uid, 'publik nyckel', h.vapid.publik); // inget av detta är hemligt
setTimeout(stada, 60000); setInterval(stada, 3 * 3600000);
halligang('signal', (vag, v) => { for (const [kod, plats] of signaler(vag, v)) skot(`${kod}/${plats}`); });
// Hela listan kommer vid anslutning och ger inga notiser, bara det som läggs till sedan.
halligang('push', (vag, v) => {
  if (vag === '/') { for (const uid of Object.keys(v || {})) if (!kanda.has(uid)) kanda.set(uid, null); return; }
  const [, uid, del] = vag.split('/'); if (del) return;
  if (!v) kanda.delete(uid); else if (!kanda.has(uid)) testa(uid, v);
});
