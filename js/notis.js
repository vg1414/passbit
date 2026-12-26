// Notis när motståndaren har spelat klart. Mobilen lämnar sin notisadress i databasen, och ett litet
// program på en egen server (tjanst/passbit-notis.js) skickar notisen.
import { anslut } from './nat.js';
import { NYCKEL } from './notisnyckel.js';
import { minne } from './bas.js';
import { oppnaArk } from './skal.js';
const installerad = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const stod = 'PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window;

function lage() {
  if (!NYCKEL || !isSecureContext) return 'saknas';
  if (iphone && !installerad) return 'installera'; // iPhone tillåter bara notiser från hemskärmen
  if (!stod) return 'saknas';
  if (Notification.permission === 'granted') return minne.las('notiser') === true ? 'pa' : 'av';
  return Notification.permission === 'denied' ? 'nekad' : 'av';
}
async function prenumerera() {
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: NYCKEL }));
  const { endpoint, keys } = s.toJSON(), n = await anslut();
  await n.skriv({ [`push/${n.uid}`]: { endpoint, p256dh: keys.p256dh, auth: keys.auth } });
}
// Adressen kan bytas ut av mobilen. Är notiser på skickas den därför in igen när en match öppnas.
export const fornya = () => { if (lage() === 'pa') prenumerera().catch(() => {}); };
async function slaPa() {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  await prenumerera(); minne.spara('notiser', true); return true;
}
async function stangAv() {
  const n = await anslut(); await n.skriv({ [`push/${n.uid}`]: null }); minne.spara('notiser', false);
  await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe();
}

// En rad med strömbrytare, likadan i alla lägen så att inget hoppar när man slår om.
export function ritaVal(ruta) {
  ruta.hidden = lage() === 'saknas'; if (ruta.hidden) return;
  const rad = document.createElement('button'), text = document.createElement('span');
  rad.className = 'notisrad'; rad.setAttribute('role', 'switch'); rad.innerHTML = '<svg aria-hidden="true"><use href="#i-klocka"/></svg>'; rad.append(text, document.createElement('i'));
  const visa = (tillfallig) => {
    const l = lage();
    rad.setAttribute('aria-checked', l === 'pa'); rad.disabled = l === 'nekad';
    text.textContent = tillfallig || (l === 'nekad' ? 'Notiser är blockerade i mobilens inställningar' : 'Notis när motståndaren är klar');
    if (tillfallig) setTimeout(() => { if (text.textContent === tillfallig) visa(); }, 7000);
  };
  rad.onclick = async () => {
    const l = lage(); if (l === 'installera') return oppnaArk('hem');
    rad.disabled = true;
    try { if (l === 'pa') { await stangAv(); visa(); } else visa((await slaPa()) && 'Testnotis om 5 sekunder, lås mobilen'); } catch { visa('Det gick inte, försök igen'); }
  };
  visa(); ruta.replaceChildren(rad);
}
