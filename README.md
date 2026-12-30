# Passbit

Ett pusselspel för 1–2 spelare i mobilen. Fyll formen helt med bitarna, så snabbt du kan.

**Spela:** https://vg1414.github.io/passbit/

## Funktioner
- **Spela själv:** dagens bana (samma för alla) och träning på Lätt, Medel och Svår med rekord. Fungerar utan internet.
- **Resan:** femhundra nivåer i trettio världar, utan klocka: tio världar med tio nivåer och sedan tjugo med tjugo. Varje värld har en egen levande bakgrund. Efter nivå 500 fortsätter den utan slut med samma miljöer i nya former och under egna namn (Trollskogen, Korallrevet och så vidare), men utan fler pusselbilder. Var femte nivå har en egen regel (röran, stenen, minnet, dimma), var tionde är en jättenivå. Man börjar med tre ledtrådar och får en ny varje dag man öppnar spelet. Man tjänar en till på dagens bana och på varje ny jättenivå, och två på varje ny pusselbild. Var tredje dag i rad som man klarar dagens bana ger en extra (ger man upp eller missar en dag börjar räkningen om). Då lyfter tre kalenderblad med dagarnas datum, snurrar ihop och blir lampan (`js/svit.js`). Högst sju sparade. Fastnar man på en specialnivå kan man köpa loss regeln för två ledtrådar, och sedan löser man den som en vanlig bana. När alla nivåer i en värld är klara läggs pusslet, och först då öppnas nästa värld. Sparas bara i mobilen.
- **Klarade världar** får ett kort under kartan med världens bild, kartan i glas, guldram och bock (`js/varldskort.js`).
- **Pusselbilder:** varje nivå i Resan ger en pusselbit. I de tio första världarna ger special- och jättenivån fyra, så att det blir sexton. I de större världarna blir det tjugo. När en värld är klar pusslar man ihop bitarna till en bild av nästa värld, och reser dit (`js/album.js`, motiven ritas i `js/motiv.js`, `js/motiv-a.js` och `js/motiv-b.js`, rörelserna till de tio första i `js/levande.js`).
- **Topplista:** alla som klarar dagens bana, de 50 snabbaste per dag och 30 dagar bakåt. Dagens form är dold tills man själv har spelat.
- **Guide för hemskärmen** under Så spelar man: fördelar, steg och en film för iPhone och Android, ritad live (`js/guide.js`).
- **Match:** 3, 5 eller 7 ronder på Lätt, Medel, Svår eller Stigande. Båda får samma banor och spelar när de vill. Snabbast vinner ronden, flest ronder vinner matchen, vid lika avgör sammanlagd tid. Den andras tid visas först när man själv har spelat ronden. Fastnar man kan man köpa en ledtråd för en minuts straff, som läggs på klockan. Motståndaren ser bara tiden.
- Bjud in med länk eller kod. Matcherna ligger i en lista på startsidan, där kanten till höger säger vad som händer nu och hur länge sedan senaste draget gjordes. Revansch utan ny länk. En match där ingen har spelat på tre dygn tas bort, även avslutade.
- **Lugn pianomusik och mjuka ljudeffekter:** var sitt volymreglage under högtalaren, på startsidan och i spelet. Effekterna är stämda efter låten som spelas, så att de klingar ihop med den. Musiken stannar när man lämnar appen (`js/ljud.js`, källor i `ljud/KALLOR.md`).
- **Paus** i dagens bana och i matcherna: tryck på klockan. Tiden och musiken stannar, och bitarna bryts isär till en ring runt en urtavla så att banan inte syns. Pausen ligger kvar om man stänger appen. Fortsätt räknar ner 3, 2, 1, 0, och klockan startar vid nollan.
- **Statistik:** vunna, oavgjorda och förlorade dueller, vinster i rad, vunna ronder, speltid, snabbaste rond per nivå och ställningen mot varje motståndare. Bara dueller som båda har spelat klart räknas. Syns bara för spelaren själv och hör till enheten, precis som matcherna.
- Rotera med ett tryck eller genom att vrida med två fingrar. Håll inne en bit för att vända den.
- **Notis när motståndaren har spelat klart:** slås på i matchen eller under Utmana någon. På iPhone måste spelet ligga på hemskärmen.
- Svår har alltid en bit för mycket.

## Teknik
Vanlig HTML, CSS och JavaScript utan byggsteg.
- `js/pussel.js` skapar banorna ur ett frö (samma frö ger samma bana), `js/match.js` räknar ställningen, `js/matchvy.js` ritar matchen, `js/spel.js` pusslandet, `js/app.js` vyerna, `js/nat.js` Firebase, `js/glas.js` ritar bitarna (under pusslandet läggs färdiga bilder ut med `laggBit` och `laggForm`, eftersom skuggor är dyra att räkna ut i varje bildruta). En ny fil i `js/` måste också in i listan i `sw.js`.
- Spelplanens mått räknas ut i `mata()` i `js/spel.js`: `under` lägger bitarna under brädet (mobil och stående surfplatta), `bredvid` till höger om det (liggande). Surfplattor och datorer känns igen på att duken är bredare än 500, se också `@media` sist i `style.css`.
- Ändras generatorn får pågående matcher andra banor.
- Firebase Realtime Database sparar spelare och tider. Reglerna finns i `database.rules.json` och måste läggas in i Firebase när de ändras, inställningarna i `js/firebase-config.js`. En tid kan bara skrivas en gång, av spelaren själv. Tiden mäts i mobilen, så den som vill fuska kan det.
- `js/resa.js` nivåernas mått och regler (`utanRegler` ger banan när regeln är köpt loss, köpen sparas i `pb-kopta`), `js/varldar.js` de nya världarnas namn och färger, `js/karta.js` kartan, `js/bakgrund.js` världarnas levande bakgrunder, `js/lobbyluft.js` bitarna som svävar bakom startsidan, `js/fira.js` effekterna när en nivå klaras, `js/nyledtrad.js` animationen när man tjänar en ledtråd, `js/minuten.js` urtavlan när man köper en ledtråd i en match, `js/paus.js` pausens ring och nedräkning (`p.paus` i `js/spel.js` är klockslaget då man pausade, vid Fortsätt flyttas starttiden fram lika långt), `js/ledljus.js` de tre animationerna för en ledtråd i Resan och pusslet (gnistan, glaset, strålkastaren; slumpen väljer), `js/finger.js` svepet från vänsterkanten som backar och skyddet för tryck som mobilen tappar, `js/varldsbyte.js` resan mellan världarna, `js/sjalv.js` korten på startsidan och Spela själv, `js/flytt.js` koden som flyttar Resan mellan enheter, `js/resafron.js` uträknade frön. Specialreglerna får inte ge ledtrådar: `test/svarighet.mjs` räknar hur många lägen man måste prova. Ändras `resa.js` eller generatorn: kör `node test/resafron.mjs`, då byts banorna i Resan.
- `js/kontakt.js`: Skriv till David, högst fem meddelanden per dag och spelare i `meddelanden/`.
- `js/besok.js` räknar spelarna en gång per dag och enhet, utan namn, i `besok/` och `dagar/`. `js/adminlogik.js` räknar ihop siffrorna och används av den gemensamma adminsidan i repot spelkollen. Bara enheter vars id ligger under `admin/` i databasen får läsa, och det läggs in för hand.
- `js/namn.js` stoppar stötande namn, både när man väljer och när de visas. Orden ligger som koder i `js/namnord.js`. Själva listan ligger utanför git i `~/.config/passbit/stotande.txt` på Pi:n: ändra där och kör `node test/namnord.mjs` och `node test/namn.test.js`. En del av orden kommer från [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) (CC BY 4.0, urval).
- `js/topplista.js`: topplistan. Tiderna ligger i `topplista/<dagnummer>/<spelare>`, där dagnumret är dagar sedan 1970. Reglerna tillåter en tid per spelare och dag, inte under 3 sekunder, och bara under dygnet och ungefär ett dygn efteråt.
- `tjanst/`: notiserna. Körs på Oracle-servern i `/opt/passbit`, i samma program som Hörnstens (`hornsten/tjanst/start.js`, systemd-tjänsten `hornsten`), men med eget konto och egna nycklar i `/var/lib/private/hornsten/passbit.json`. Mobilen skriver `signal/<kod>/<plats>` i samma steg som tiden. Servern har kopior av `tjanst/`, `js/match.js`, `js/pussel.js` och `js/firebase-config.js`: ändras de, fråga David, kopiera dit, starta om bara `hornsten` och kontrollera att Bokis och kc-notify har samma processnummer. Logg: `journalctl -u hornsten`.
- `tjanst/passbit-notis.js` städar också: var tredje timme tas matcher bort som har legat orörda i tre dygn (`gamla` i `tjanst/lage.js`). Tiden för senaste draget ligger i `matcher/<kod>/senast/<plats>`. Databasens regler nekar tjänsten att ta bort något som är yngre.
- `tjanst/statistik.js` räknar in en duell i `stats/<spelare>` när båda är klara, på samma gång som matchen märks med `raknad` så att den bara räknas en gång. Missade dueller räknas in vid städningen, innan något tas bort. Bara tjänsten kan skriva statistik, och bara spelaren kan läsa sin egen. `js/statistik.js` är sidan.
- `js/matchkort.js`: listan Dina matcher. Tre rader syns, resten fälls ut.
- När filer i `tjanst/` eller `js/match.js` ändras måste de läggas ut på servern också, sedan startas `hornsten` om.
- `js/notisnyckel.js`: tjänstens publika nyckel, tom stänger av notiserna.
- `?testnat` i adressen: låtsasserver där två flikar är två spelare.

## Test
- `node test/pussel.test.js [antal]`: banorna går att lösa och ställningen räknas rätt.
- `node test/webb.test.cjs <port> <bildmapp> [bredd]`: spelar igenom allt i Chromium.
- `node test/finger.test.cjs <port>`: pusslar med pekhändelser. `vrid.test.cjs` på samma sätt: två fingrar. `node test/offline.test.cjs <port>`: spelar utan nät.
- `node test/firebase.test.cjs <port>`: en hel match mot riktiga Firebase, när `js/nat.js` eller reglerna ändrats. Testspelarna heter något på §.
- `node test/topplista.test.cjs <port> <bildmapp> [bredd]`: topplistan mot låtsasservern. `node test/topplista-firebase.test.cjs <port>`: mot riktiga Firebase, testspelarna (§) syns i dagens lista tills de raderas.
- `node test/resa.test.js`: alla uträknade nivåer, och några långt efter dem, går att lösa enligt sina regler. `node test/resa-webb.test.cjs <port> <bildmapp> [bredd]`: spelar nivåer och köper loss regler i Chromium.
- `node test/ledljus.test.js`: biten håller sig på skärmen hela vägen i ledtrådens animationer. `node test/ledtrad.test.cjs <port> [del 1–3]`: ledtrådens animationer, att lämna mitt i och sista biten.
- `?regeltest` i adressen: testsida för specialreglerna. `node test/robot.mjs`: en robot spelar varianterna och räknar drag. `node test/regeltest-webb.test.cjs <port> <bildmapp>` provar sidan.
- `node test/svep.test.cjs <port> <bildmapp>`: svepet bakåt och tryck på knappar, med riktiga fingerhändelser.
- `node test/hall.test.cjs <port>`: håll inne vänder, tryck roterar och drag påverkas inte.
- `node test/paus.test.cjs <port> <bildmapp> [bredd] [del 1–3]`: pausen. Delarna kan köras samtidigt: dagens bana, musiken och en match.
- `node test/dimma.test.cjs <port>`: dimman följer biten som senast lades eller flyttades.
- `node test/tjana.test.cjs <port> <bildmapp> [bredd] [del 1–3]`: ledtrådarna man tjänar in, dagarna i rad och taket.
- `node test/varldskort.test.cjs <port> <bildmapp> [bredd]`: korten för klarade världar.
- `node test/album.test.cjs <port> <bildmapp> [bredd]`: bitarna man vinner och hur bilden läggs. `node test/storbild.test.cjs <port> <bildmapp> [bredd] [värld 11–30]`: samma sak i en större värld, med tjugo bitar. `node test/bildbitar.mjs` räknar ut hur bilderna delas, så att varje bit har samma form som en bit i nivån där den vinns. Kör den om nivåerna ändras, och sedan `node test/bildbitar.test.js`.
- `node test/adminlogik.test.js`: siffrorna till adminsidan.
- `node test/notis.test.js`: notisernas innehåll. `node test/notiskedja.test.cjs <port>`: hela kedjan mot riktiga servern, kontrollera tjänstens logg efteråt.
- `node test/guide.test.cjs <port> <bildmapp>`: guiden för hemskärmen.
- `node test/lobby.test.cjs <port> <bildmapp> [bredd]`: listan Dina matcher. `test/lobbydemo.html` fyller låtsasservern med påhittade matcher (`?m=tur,vann`) och statistik (`?s=mycket`).
- `node test/statistik.test.js`: hur dueller räknas in. `node test/statistik.test.cjs <port> <bildmapp> [bredd]`: statistiksidan.
- `node test/ikoner.cjs <port>`: ritar ikonerna.
