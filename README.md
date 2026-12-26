# Passbit

Ett pusselspel för 1–2 spelare i mobilen. Fyll formen helt med bitarna, så snabbt du kan.

**Spela:** https://vg1414.github.io/passbit/

## Funktioner
- **Spela själv:** dagens bana (samma för alla) och träning på Lätt, Medel och Svår med rekord. Fungerar utan internet.
- **Match:** 3, 5 eller 7 ronder på Lätt, Medel, Svår eller Stigande. Båda får samma banor och spelar när de vill. Snabbast vinner ronden, flest ronder vinner matchen, vid lika avgör sammanlagd tid. Den andras tid visas först när man själv har spelat ronden.
- Bjud in med länk eller kod. Matcherna ligger i en lista på startsidan. Revansch utan ny länk.
- Rotera med ett tryck eller genom att vrida med två fingrar.
- Svår har alltid en bit för mycket.

## Teknik
Vanlig HTML, CSS och JavaScript utan byggsteg.
- `js/pussel.js` skapar banorna ur ett frö (samma frö ger samma bana), `js/match.js` räknar ställningen, `js/spel.js` pusslandet, `js/app.js` vyerna, `js/nat.js` Firebase, `js/glas.js` ritar bitarna. En ny fil i `js/` måste också in i listan i `sw.js`.
- Ändras generatorn får pågående matcher andra banor.
- Firebase Realtime Database sparar spelare och tider. Reglerna finns i `database.rules.json` och måste läggas in i Firebase när de ändras, inställningarna i `js/firebase-config.js`. En tid kan bara skrivas en gång, av spelaren själv. Tiden mäts i mobilen, så den som vill fuska kan det.
- `?testnat` i adressen: låtsasserver där två flikar är två spelare.

## Test
- `node test/pussel.test.js [antal]`: banorna går att lösa och ställningen räknas rätt.
- `node test/webb.test.cjs <port> <bildmapp> [bredd]`: spelar igenom allt i Chromium.
- `node test/finger.test.cjs <port>`: pusslar med pekhändelser. `vrid.test.cjs` på samma sätt: två fingrar. `node test/offline.test.cjs <port>`: spelar utan nät.
- `node test/firebase.test.cjs <port>`: en hel match mot riktiga Firebase, när `js/nat.js` eller reglerna ändrats. Testspelarna heter något på §.
- `node test/ikoner.cjs <port>`: ritar ikonerna.
