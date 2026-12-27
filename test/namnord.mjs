// Räknar om ordlistan till koder. Listan ligger utanför git: ~/.config/passbit/stotande.txt. Kör: node test/namnord.mjs
import fs from 'node:fs';
import os from 'node:os';
const FIL = os.homedir() + '/.config/passbit/stotande.txt', MAL = new URL('../js/namnord.js', import.meta.url);
if (!fs.existsSync(MAL)) fs.writeFileSync(MAL, 'export const DEL = new Set(), HEL = new Set();\n');
const { kod } = await import('../js/namn.js'), ord = { del: new Set(), hel: new Set() };
for (const rad of fs.readFileSync(FIL, 'utf8').split('\n')) { const [typ, ...l] = rad.trim().split(/\s+/); if (ord[typ]) for (const o of l) ord[typ].add(o); }
const skriv = (s) => `new Set([${[...s].map(kod).sort((a, b) => a - b)}])`;
fs.writeFileSync(MAL, `// Uträknat av test/namnord.mjs ur en ordlista som ligger utanför git.\nexport const DEL = ${skriv(ord.del)};\nexport const HEL = ${skriv(ord.hel)};\n`); console.log('ord:', ord.del.size, 'var som helst,', ord.hel.size, 'som eget ord');
