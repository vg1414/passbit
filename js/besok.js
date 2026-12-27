// Räknar spelare till adminsidan: en gång per dag och enhet, utan namn. Går via ett vanligt anrop, så det tar ingen av databasens anslutningar.
import { minne } from './bas.js';
import { klara } from './framsteg.js';
import { idag } from './topplista.js';
import { raknaBesok } from './nat.js';
const PA = false; // slås på när reglerna för besok och dagar ligger i Firebase
export async function besok() {
  if (!PA || !location.hostname.endsWith('.github.io')) return; // förhandsvisning och tester räknas inte
  const datum = idag(), niva = klara(), app = !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone), notis = minne.las('notiser') === true, nyckel = [datum, niva, app, notis].join();
  if (minne.las('besok') === nyckel) return; // inget nytt sedan sist
  if (await raknaBesok(Date.parse(datum + 'T00:00:00Z') / 864e5, { niva, app, notis }, !minne.las('besok'))) minne.spara('besok', nyckel);
}
