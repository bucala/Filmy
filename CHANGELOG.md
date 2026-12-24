# Changelog

Všetky významné zmeny v projekte sú dokumentované v tomto súbore.

Formát vychádza z [Keep a Changelog](https://keepachangelog.com/sk/1.1.0/).

---

## [Unreleased]

### Pridané
- **Párovanie s ČSFD** (Nastavenia → Dáta): export filmov pre párovač (bez ČSFD, podľa filtra alebo všetky) a import výsledku s náhľadom. Aplikácia rozpozná jeden film, výber aj celú databázu, ukáže každú zmenu a zapíše iba označené. Posledný import sa dá vrátiť späť. Export neobsahuje cesty k súborom ani iné súkromné údaje.
- **Párovanie ČSFD v detaile filmu**: otvorí párovač rovno s týmto filmom.
- **Odkaz na Rotten Tomatoes** v detaile filmu, ak ho párovač našiel.
- **Vlastné dialógy**: potvrdenia, nový tag a zobrazenie cesty už nepoužívajú systémové okná prehliadača. Ladia so skinom, dajú sa ovládať TV ovládačom aj klávesnicou, Späť/Esc ich zruší a pri mazaní je vopred vybrané Zrušiť.
- **Výber všetkých nájdených filmov**: v Hromadnom výbere tlačidlo označí všetky filmy podľa aktuálneho hľadania a filtrov, nielen načítané karty. Pred odstránením sa zobrazí počet a prvé názvy.
- **Slovenské názvy krajín a vlajky**: v mape, filtri aj detaile; vlajky sa zobrazia aj na Windows.
- **Písmo v aplikácii**: Roboto je súčasťou aplikácie namiesto sťahovania z Google Fonts, takže vyzerá offline rovnako vo webe, Androide aj Windows (licencie v `fonts/README.md`).
- **Nový detail filmu**: veľké pozadie s plagátom a názvom, výrazné tlačidlo Prehrať, hodnotenia zo všetkých dostupných zdrojov vedľa seba, prehľadná tabuľka údajov a väčšie plagáty podobných filmov. Na počítači a TV v dvoch stĺpcoch, na mobile pod sebou.
- **Štatistiky bez externej knižnice**: dlaždice s ikonami a stĺpcové grafy (dekády, žánre, režiséri, videné po mesiacoch) kreslené priamo v HTML/CSS. Fungujú offline, menia farbu podľa skinu a pri každom stĺpci je číslo.
- **Spodná lišta s popiskami na mobile**: ikony majú názvy a lišta sa posúva do strany, takže je dostupných všetkých 12 funkcií.
- **Plagáty v zobrazení Zoznam**: každý riadok má malý plagát.
- **Úsporný režim efektov**: rozmazanie, tiene a zväčšovanie sa vypnú na TV, v aplikácii pre Windows (kreslí bez grafickej karty) a na zariadeniach s najviac 2 GB pamäte.
- **Testy vzhľadu**: zlučovanie krajín, čitateľnosť textu na farbe skinu, dĺžky stĺpcov, úsporný režim a poradie navigácie (`test/visual.test.js`).
- **Vytvor zoznam**: nová samostatná ikona v navigácii na výber filmov do pomenovaného zoznamu (JSON), nezávislá od Kopírovania — vlastný výber na karte, vlastná spodná lišta a tlačidlo Exportovať zoznam, bez priečinkov či prenosu súborov. Zoznam uchováva iba číslo, názov a rok filmu. V Kopírovaní pribudlo tlačidlo **Importovať zoznam** priamo v paneli — načíta exportovaný súbor, spáruje filmy podľa čísla (záložne podľa názvu a roka) a predvyberie ich na kopírovanie; výber zostáva po importe plne editovateľný kliknutím na karty.
- **Náhľad pred exportom zoznamu**: tlačidlo Exportovať zoznam teraz najprv otvorí prehľad vybraných filmov — každý sa dá jednotlivo odstrániť (✕) a cez vyhľadávacie pole možno pridať ďalšie, bez zatvárania okna. Názov zoznamu sa zadáva priamo v tomto okne; export sa potvrdí až samostatným tlačidlom.
- **Náhľad "Názvy a cesty" v Kopírovaní**: nové tlačidlo v paneli kopírovania zobrazí podokno so zoznamom práve vybraných filmov a ich lokálnej cesty (alebo predvoleného názvu súboru, ak cesta nie je nastavená) — funguje rovnako po ručnom výbere aj po importe zoznamu.
- **Uvítacie okno pre Vytvor zoznam**: krátke (3 s) upozornenie na novú funkciu pri načítaní appky, iba vo webovom prehliadači (nie v Android/Electron/TV appke). Zapnuté predvolene, zatvorí sa aj samo, aj krížikom, aj zaškrtnutím "Už nezobrazovať"; v Nastavenia → Nástroje je rovnaký prepínač na jeho opätovné zapnutie/vypnutie.
- **About v nastaveniach**: nová sekcia so zoznamom posledných piatich záznamov z `CHANGELOG.md`, načítaná priamo zo súboru v behu appky.
- **Prenos nastavení**: verzovaný JSON so všetkými aktuálnymi voľbami, API kľúčmi, GitHub tokenom, SMB zdrojmi/mapovaním a portable cestami; export upozorní na nezašifrované prístupové údaje. Import validuje celý súbor do 256 KiB, vyžaduje potvrdenie a nemení filmy, kolekcie, metadáta ani sync guardy; nespúšťa synchronizáciu. Android/TV používa systémový výber dokumentov, web systémové uloženie alebo stiahnutie a výber súboru.
- **Herci na kartách**: prvé tri mená pod režisérom v zozname, grid aj posterwall; ošetrené HTML a upravená výška kompaktných kariet.
- **Regresie nových funkcií**: zvislý dosah na Prehráť a správny smer medzi rôzne veľkými prvkami, YouTube target/bridge vrátane neplatných odpovedí, karty/herci, predvolené hodnotenia, úplný round-trip nastavení, odmietnutie filmových záloh, storage rollback, zrušenia, súbežné pickery, izolácia od sync a úplnosť offline modulov; JVM testy bezpečných YouTube cieľov a ohraničeného UTF-8 I/O.
- **Regresné TV testy**: prechody v širokých prepínačoch a medzi poľom/OK, výber textového poľa bez písania, prvé potvrdenie bez odoslania, ukončenie písania, dynamické polia, mobilný režim, dlhé stlačenie a zachovanie kurzora myši (`test/tv.test.js`).
- **Kopírovanie lokálnych filmov**: samostatný výber v zozname/grid/posterwall bez blokovania detailu, zdrojový a cieľový priečinok na danom zariadení, nová cieľová zložka bez prepisovania originálov, skutočné bajty/rýchlosť/odhad času, animovaný priebeh a zrušenie s uprataním nedokončeného súboru.
- **Platformové prenosy**: web/PWA cez podporovaný systémový výber Chrome/Edge, Electron cez overený hlavný frame a používateľom zvolené korene, Android/TV cez origin-scoped WebMessageListener a Storage Access Framework bez plošného prístupu k úložisku; obmedzenia nepodporovaných prehliadačov a TV dialógov sú uvedené v rozhraní aj README.
- **Testy kopírovania**: meranie ETA a bezpečné cesty, natívne dočasné súbory s kontrolou bajtov, zrušenia a rastúceho zdroja, chyby webového zapisovania, ochrana existujúcich dát, obmedzenie aktualizácií veľkej fronty, TV dosah na neblokujúcu lištu a origin/frame kontrola IPC; Android testy názvov, relatívnych ciest a zatvorenia blokovaných streamov.
- **Testy uloženia a sync**: regresie pre obnovu skrytej knižnice, obe TMDB cesty, plné úložisko, oneskorený pull, potvrdené nahradenie, snapshot pushu a pokračovanie auto-pushu po reloade.
- **APK v Android Studio**: slovenský návod `ANDROID_STUDIO.md` na otvorenie stiahnutého projektu, debug APK bez secrets a podpísané release APK cez sprievodcu IDE; lokálna verzia a version code sa nastavujú v `gradle.properties`.
- **Podpísané vydania**: manuálny workflow `Signed release` pre Windows (PFX/P12) a Android release APK/AAB; podpisové secrets sú oddelené od PR buildov, podpisy sa overujú pred nahraním artefaktov a pribudli SHA-256 súčty. Aktivácia vyžaduje certifikát/keystore, postup v `SIGNING.md`.
- **Vnorené prehrávanie v MPC-HC/BE** — natívne vnorenie okna prehrávača priamo do desktop appky cez Win32 `SetParent` (koffi FFI), s fullscreen overlay UI (`desktop/embed-win.js`)
- **CI workflow** — `npm ci && npm run lint && npm test` na každý push/PR (`.github/workflows/ci.yml`)
- **Testy prehliadania knižnice**: 19 nových testov pre presné a fuzzy vyhľadávanie, invalidáciu cache, debounce a stránkovanie (`test/browse.test.js`)
- **Skratka vyhľadávania**: `Ctrl+K` / `Cmd+K` dopĺňa `/` bez preberania fokusu z otvoreného detailu alebo panelu
- **Testy štartu desktopu**: overenie vypnutia GPU akcelerácie pred pripravenosťou Electronu na Windows a zachovania predvoleného vykresľovania na Linux/macOS (`test/desktop-startup.test.js`).

### Opravené
- **Zatváranie detailu pri rolovaní**: posúvanie prstom nahor či nadol s miernym uhnutím doprava už nevyhodí z detailu filmu ani zo štatistík do knižnice. Gesto späť funguje len pri zreteľne vodorovnom ťahu doprava a riadok Podobné filmy sa dá voľne posúvať.
- **Ťah doprava v štatistikách** zavrie štatistiky; prehliadač pri ňom už neopustí celú aplikáciu.
- **Import ČSFD nič neprepíše potichu**: starší súbor iba doplní chýbajúce údaje, prepísanie terajších treba označiť. Pri filme uloženom dvakrát sa pár zapíše správnej kópii, prečíslovaný film sa nájde podľa TMDB a riadok s nesprávnym odkazom či posunutými stĺpcami sa vynechá.
- **TMDB údaje iného filmu**: načítavajú sa podľa uloženého TMDB čísla, nie podľa názvu, ktorý mohol vrátiť iný film (Návrat do budúcnosti pri filme To). Načítať TMDB dáta opraví aj už uložené a odstráni IMDb hodnotenie prečítané cez cudzí odkaz. Ak číslo zjavne nepatrí k filmu, nič sa neprepíše a film je v Nastaveniach vypísaný na ručnú opravu.
- **IMDb odkaz**: uložený pri filme má prednosť pred odkazom z TMDB. Jeho ručná zmena alebo nové TMDB párovanie odstráni hodnotenie predošlého filmu.
- **Šetrnejšie načítanie ČSFD hodnotení**: medzi filmami je pauza 2 sekundy.
- **Zdvojené žánre**: rôzne zápisy z EMDB a TMDB (Horor/Horror, Scifi/Science Fiction, Krimi/Kriminálny…) sa v kartách, filtroch, štatistikách a hľadaní správajú ako jeden žáner. Uložené dáta filmov sa nemenia.
- **Mazanie duplikátov**: po opakovanom otvorení panelu sa potvrdenie zobrazilo viackrát.
- **Kopírovanie cesty**: ak prehliadač nepovolí schránku, zobrazí sa okno s cestou na ručné skopírovanie.
- **Orezané riadky na domovskej obrazovke**: Pokračovať v sledovaní a Naposledy pridané sa zobrazujú celé a posúvajú sa spolu s knižnicou.
- **Bočná lišta na TV a notebookoch**: všetkých 12 položiek sa zmestí aj na výšku 720 px.
- **Ovládač na TV**: Filmová mapa, Časová os a Dekádový prehľad sa dajú ovládať šípkami; detail filmu začína na tlačidle Prehrať.
- **Filmová mapa**: krajiny uložené raz kódom a raz názvom (US / United States) sú zlúčené, z 53 položiek je 42; rovnako vo filtri krajín.
- **Opakované akcie v mape, časovej osi a dekádach**: každé ďalšie otvorenie pridávalo ďalšiu reakciu na kliknutie, teraz je vždy jedna.
- **Zbytočné sťahovanie plagátov**: offline cache už pri každom zobrazení nesťahuje znovu plagáty, ktoré má uložené.
- **Čitateľnosť skinov**: žánre, hodnotenia, šípka späť a aktívna položka majú dostatočný kontrast vo všetkých šiestich skinoch; Crimson a Linen majú jemne upravený odtieň. Farba systémovej lišty sleduje skin.
- **Diakritika**: doplnená v tlačidlách, nadpisoch a hláseniach.
- **Načítanie hodnotenia z ČSFD (Admin → Ručná oprava filmu)**: ČSFD blokuje automatizované požiadavky (zistené v decembri 2026) bot-ochranou Anubis (proof-of-work výzva "Uisťujeme sa, že nie si robot!") namiesto samotnej stránky filmu, takže sťahovanie hodnotenia vždy zlyhalo. Server (`api/csfd.js`) teraz túto výzvu vyrieši sám (rovnaký SHA-256 proof-of-work ako klientsky skript ČSFD) a až potom stiahne skutočnú stránku filmu.
- **Poradie ikon v navigácii**: Náhodný film je hneď za Knižnicou a Hromadný výber, Kopírovanie a Vytvor zoznam sú na konci za Dekádovým prehľadom.
- **Aktualizácia z EMDB (chýbajúce filmy)**: oprava parsovania `index.html` z EMDB ZIP exportu — ten môže uvádzať rovnaký katalóg v dvoch odlišne formátovaných sekciách, pôvodný regulárny výraz mohol "pretiecť" medzi položkami a spárovať číslo filmu so zlým názvom zo vzdialenejšej sekcie, čím sa film z aktualizácie stratil (napr. "2026 - Bojovník"). Každý `<li>` záznam sa teraz spracuje ako samostatný ohraničený blok (`parseEmdbIndexThumbnails` v `src/lib/parse.js`), overené na reálnom exporte aj novými testami.
- **GitHub synchronizácia (2026-12-02)**: verejné dáta sa načítavajú bez tokenu cez raw GitHub. Odmietnutý token už neblokuje čítanie; nový token sa aktivuje až po kontrole prístupu k repozitáru, chybné nahradenie zachová predchádzajúci token. HTTP 401, 403 a limity majú odlíšené hlásenia; odmietnutý zápis pozastaví auto-push a zachová lokálne zmeny.
- **Zvislá TV navigácia**: výber smeru používa aj hranice a prekrytie prvkov namiesto samotných stredov, vrátane širokého tlačidla Prehráť v detaile. Oneskorený autofocus nepreberá platný fokus a neotvára už zavretý panel.
- **YouTube trailery na TV**: nový dôveryhodný main-frame bridge otvára oficiálnu YouTube TV/mobilnú aplikáciu s overeným video ID alebo vyhľadávaním namiesto problematického iframe; web/telefón ostávajú pri vloženom prehrávaní.
- **Obnovené nastavenia**: vlastná akcentová farba sa pri štarte nestratí a výslovne vymazané API kľúče/SMB adresa sa nenahradia historickým predvoleným obsahom.
- **Android TV ovládanie**: doľava/doprava používa polohu konkrétnej možnosti prepínača, nie stred celého riadka; textové polia sa dajú označiť bez klávesnice a písanie sa aktivuje až OK/klikom, Späť/Esc ho ukončí; zatvorené selecty neuväznia navigáciu.
- **Myš na TV**: odstránené plošné skrývanie kurzora v TV štýloch, zachované viditeľné označenie fokusu ovládača.
- **Dlhé stlačenie OK na filme**: menu ignoruje opakovania, syntetické kliknutia aj uvoľnenie otváracieho stlačenia; akciu potvrdí až nové stlačenie. Zmena fokusu či odchod z okna zruší čakajúce dlhé stlačenie.
- **Bezpečná obnova starej knižnice**: lokálne dáta obnovené zo starého príznaku prázdnej databázy vyžadujú výslovné uloženie na GitHub; auto-push nesmie možnou čiastočnou knižnicou nahradiť vzdialenú databázu.
- **Miznúce pridané filmy**: platná uložená knižnica má pri štarte prednosť pred starým príznakom prázdnej databázy; rýchle pridanie aj admin používajú spoločné trvalé uloženie a nehlásia úspech pri zlyhaní úložiska.
- **Rýchle pridanie**: otvorenie správne zatvorí Nastavenia bez chyby `classList`; obe TMDB cesty používajú rovnaké identity, kontrolu duplicít, plagáty a trailerové metadáta.
- **Ochrana GitHub sync**: neuložené lokálne zmeny prežijú reload, pull ani oneskorená staršia odpoveď ich neprepíšu a úspešný push potvrdzuje iba skutočne odoslaný snapshot; prázdna lokálna knižnica nezostane uviaznutá na starých ETag.
- **Lokálny Android release build**: kontrola podpisu akceptuje údaje zo sprievodcu Android Studio, nielen premenné prostredia; neúplné release nastavenie už neblokuje debug build a Gradle sync, nepodpísaný release zostáva zakázaný.
- **Windows blikanie — opatrenie**: Electron pred inicializáciou aplikácie vypína hardvérovú akceleráciu iba na Windows, aby obmedzil blikanie pri GPU vykresľovaní na monitoroch s vysokou frekvenciou/VRR (napr. G-Sync, 180 Hz). Účinok na konkrétnom monitore ešte vyžaduje overenie; natívny MPC/VLC používa vlastný renderer.
- **Bezpečnosť (XSS)** — escapovanie `poster_thumb` a `director` polí pri vykresľovaní (uložené XSS cez neescapovaný HTML atribút/`innerHTML`)
- **Bezpečnosť (Electron IPC)** — validácia cesty k súboru (`isSafeMoviePath`) pred spustením prehrávača z renderer procesu
- **Bezpečnosť (protokol handler)** — `mpc://`/`vlc://` handlery (`setup/MPC-Handler`, `setup/VLC-Handler`) už nikdy nespustia neoverenú cestu z URL, keď prehrávač nie je nájdený v známych cestách ani v `PATH` — predtým šlo o spustenie ľubovoľného kódu cez vlastnú URL schému
- **Vnorené prehrávanie — obnova rendereru** — `embed-win.js` teraz pri zatvorení/crashi MPC vždy obnoví pôvodný DirectShow renderer namiesto trvalej zmeny v registri
- **desktop balík** — natívna binárka `koffi` je teraz vyňatá z `asar` archívu (`asarUnpack`), inak by nefungovala v zabalenej (installer) appke
- **Android inštalácia** — `minSdk` znížený z 26 na 24 (opravuje zlyhanie inštalácie na starších zariadeniach ako Xiaomi Mi Pad 3)
- **Android CI**: `setup-android@v3` explicitne inštaluje iba `platform-tools`, nie odstránený balík `tools`; opravené zlyhanie prípravy SDK ešte pred spustením Gradlu
- **Android výkon** — debounce vyhľadávania (180 ms) a nižšia `PAGE_SIZE` (40 → 24) pre plynulejší chod na slabších zariadeniach
- **Vyhľadávanie a fokus**: dokončenie IME zadávania spustí vyhľadávanie, Enter ho vykoná okamžite a vymazanie/reset zruší čakajúcu úlohu; návrat z detailu aj prázdna kolekcia zachovajú použiteľný fokus
- **Posterwall a svetlé témy**: opravené prekrývanie riadkov plagátov na úzkych obrazovkách a zvýšený kontrast tlmeného textu v témach Linen a Paper
- **Hromadný výber a filtre**: stav výberu sa zachová pri prekreslení a tlačidlá oznamujú svoj stav

### Zmenené
- **README s obrázkami**: ukážky knižnice, detailu, štatistík, mapy, filtra, mobilu, TV a všetkých šiestich tém, prehľad noviniek a odkazy na jednotlivé časti.
- **Token na zápis**: používa sa iba v aktuálnej karte (`sessionStorage`, pri jeho nedostupnosti iba pamäť); pôvodný token z `localStorage` sa odstráni a treba ho znova zadať. Token sa neexportuje a staršie zálohy ho pri importe neaktivujú. Prázdne pole + OK token vymaže. Čítanie využíva HTTP cache namiesto ručne posielaných API ETags.
- **Predvolené hodnotenia ČSFD**: nové alebo neplatné preferencie používajú ČSFD; existujúca platná voľba TMDB/IMDb/ČSFD sa neprepisuje.
- **Tlačidlá nastavení**: pôvodné Uložiť všetky nastavenia nahradené uložením do súboru a pridané načítanie zo súboru; filmové exporty/importy zostávajú oddelené.
- **Offline moduly**: aktualizovaná shell cache zahŕňa nové preferencie, trailerový bridge a prenos nastavení; cache posterov zostáva zachovaná.
- **Dokumentácia a overenie (2026-10-11)**: README dopĺňa potrebu aktuálneho Android System WebView, samostatnej zálohy filmov pred reinštaláciou a nové natívne helpery. Prešlo 292 JS a 7 JVM testov; lint má 0 chýb a 19 existujúcich varovaní. Prenos nastavení overený v prehliadači s testovacím pickerom bez zmeny filmových dát; APK a reálny TV neoverené pre chýbajúci SDK/zariadenie.
- **Bezpečnosť lokálneho podpisovania**: konfiguračná cache Gradlu je predvolene vypnutá, aby neukladala podpisové údaje; `keystore-base64.txt` je ignorovaný Gitom.
- **Android distribúcia**: release signing z premenných prostredia, odmietnutie balenia nepodpísaného release a samostatné debug ID `.debug`; vypnutý WebView file access a explicitne vypnutý debugging v release. Staré debug inštalácie vyžadujú export dát a reinštaláciu pred prechodom na iný kľúč.
- **Odstránený riadok nad filmami**: názov kolekcie (napr. „Moja knižnica“), počet filmov a označenie zobrazenia už nezaberajú samostatný riadok na žiadnej platforme; odstránené aj súvisiace štýly a aktualizácie textov. Reset zostáva cez ikonu knižnice a pri prázdnych výsledkoch.
- **Kompaktná hlavička (do 700 px)**: vyhľadávanie, inštalácia a nastavenia vedľa seba; navigačné ikony sú posúvateľné v spoločnom riadku s radením, filtrom a prepínačom zobrazenia. Odstránený opakovaný názov databázy pri logu a pomocná veta pod názvom kolekcie vo webovej, Android aj desktop verzii.
- **Offline cache**: nová verzia shell cache pre aktualizovanú hlavičku; cache posterov zostáva zachovaná.
- **android/BUILD.md** — kompletne prepísaný, dokumentuje aktuálny natívny WebView shell (nie zastaraný Bubblewrap/TWA postup)
- **android/twa-manifest.json** — odstránené heslo v plain texte z historického (nepoužívaného) konfiguračného súboru
- **Responzívne rozhranie**: prehľadnejšia hlavička, navigácia, karty, filtre a prázdne stavy vo všetkých troch zobrazeniach; zachovaných všetkých šesť tém aj TV ovládanie
- **Vyhľadávanie**: presné zhody bez Fuse indexu, jeden lenivo vytvorený index a cache ôsmich fuzzy dopytov zdieľaná medzi filtrami; úprava databázy cache zneplatní. Prvé fuzzy hľadanie stále vyžaduje vytvorenie indexu a nezacachované vyhľadávanie
- **Vykresľovanie knižnice**: delegované udalosti, dávky po 24 kartách plánované cez `requestAnimationFrame` a opätovné použitie domovských riadkov; nový helper `src/lib/browse.js` je súčasťou offline cache
- **README**: aktuálna ES-module architektúra, responzívne zobrazenia, rozdelený sync, klávesové ovládanie, offline obmedzenia a príkazy na lint/testy; meranie odozvy uvádza aj náklady prvého fuzzy hľadania

---

## [7.0.0] — 2026-06-13

### Pridané
- **Android appka** — natívny WebView wrapper s immersive fullscreen, Gradle build, GitHub Actions CI (#47, #52, #54, #55)
- **Windows appka** — Electron wrapper s `desktop/main.js`, `package.json`, `preload.js` (#47)
- **TWA konfigurácia** — `android/twa-manifest.json` pre Trusted Web Activity (#47)
- **9 nových funkcií** — hromadný výber, rýchle pridanie, dekádový prehľad, auto téma, a ďalšie (#42, #43)
- **Portable prehrávač** — podpora pre portable MPC-HC / VLC z USB, `portable://` handler, download `.reg` a `.bat` (#51)
- **Hromadný výber inline** — select-all sub-tlačidlo a akčné tlačidlá priamo v headeri (#46, #49)
- **Auto téma** — automatické prepínanie Dark / Linen podľa systémového `prefers-color-scheme` (#45)
- **Rýchle pridanie** — pridaj film cez TMDB priamo z nastavení (#45)

### Opravené
- **Android prehrávanie** — ARC error 124 opravený použitím `vlc://smb://` namiesto `intent://` (#50)
- **Kde pozerať vizuál** — konzistentný outlined štýl s SVG ikonou namiesto emoji (#50)
- **Ikona dekád** — zmenená z grid na layers SVG (bola rovnaká ako Grid) (#50)
- **Header tlačidlá** — obnovené priame tlačidlá namiesto "..." dropdown menu (#45)
- **Auto téma init** — `applyTheme()` teraz spracováva `auto` priamo, nie cez monkey-patch (#45)
- **Bulk bar duplikácia** — odstránená spodná lišta, kontroly presunuté do headeru (#46, #49)
- **Posterwall layout** — `aspect-ratio:2/3` namiesto nespoľahlivej padding techniky (#35–#39)
- **Poster border-radius** — zaoblenie na všetkých stranách v grid view (#40)
- **Ikona Android appky** — zmenená z "MD" na "MFD" podľa favicon.svg (#57)

### Zmenené
- **README** — kompletný redizajn s tabuľkami, badgami, platform sekciou a detailnou architektúrou
- **CHANGELOG** — rozšírený o všetky PR od v6.3.0

---

## [6.3.0] — 2026-06-12

### Pridané
- **README** — vylepšený s badges, tabuľkami, tech stack sekciou (#41)
- **CHANGELOG** — prvá verzia tohto súboru (#41)
- **MIT licencia** (#41)

### Opravené
- **Posterwall layout** — `aspect-ratio:2/3` priamo na obrázkoch (#35–#39)
- **Ikony v headeri** — opravená CSS syntax chyba pre `.hdr-act` (#34)
- **Service Worker** — Network-First pre same-origin súbory (#33)
- **SW pre-caching** — `fetch(url, {cache:'no-store'})` bypass HTTP cache (#32)
- **Cache-Control hlavičky** — `vercel.json` hlavičky pre shell súbory (#31)
- **Akciové ikony** — zjednotený vizuál s `ctrl-btn` štýlom (#30)
- **TMDB obrázky v SW** — passthrough pre cross-origin requesty (#39)
- **Poster border-radius** — zaoblenie na všetkých stranách v grid view (#40)

---

## [6.2.0] — 2026-06-10

### Opravené
- **openDet crash** — `const` temporal dead zone opravená (#25)
- **Header na mobile** — všetky tlačidlá sa zmestia bez scrollovania (#26)
- **JustWatch SK** — správna cesta `/sk/vyhladavat` (#26)

---

## [6.1.0] — 2026-06-02

### Pridané
- **Batch 1** — obnovené 7 mŕtvych funkcií: SW registrácia, toast notifikácie, Fuse.js init, posterwall, color picker, HTML export (#27)
- **Batch 2** — spoľahlivá synchronizácia kolekcií, flush fix, key bug (#27)
- **Batch 4** — mobilný layout, design tokeny, UX vylepšenia (#27)

### Opravené
- **Batch 3** — bezpečnosť (SSRF ochrana), timeouty, SW, deploy konfigurácia (#27)
- **Batch 5** — odstránený dead code (#27)

---

## [6.0.0] — 2026-06-01

### Pridané
- **Settings panel** — preorganizované do 6 tabov (#21, #22, #23)
- **ČSFD matcher** — vylepšený import workflow (#22)
- **Vercel deploy** — `vercel.json` s cache hlavičkami

---

## [11.1.0] — 2026-05-28

### Opravené
- **Settings X button** — `closeSett()` vnútri IIFE, pridaný `addEventListener`
- **Infinite scroll** — napojený na `scrnBody` s 300px triggerom
- **hdr-row2-right** — `position:sticky;right:0` aby ikony nezmizli pri scroll

---

## [11.0.0] — 2026-05-28

### Pridané
- Kompletný rebuild aplikácie z pôvodného single-file zdroja
- 115 funkcií, 0 duplikátov, 20/20 features
- Modulárna architektúra: `index.html` + `style.css` + `app.js`

### Opravené
- `.sett-sec display:flex` — nastavenia sekcie viditeľné
- `.gtag` žánre pills — `rgba(var(--gold-rgb),.13)` namiesto hardcoded farby
- `--gold-rgb` CSS var pridaná do všetkých 6 skinov
- `.cfav` + `.lfav` — 38×38px button s hover/active stavmi
- `.batch-bar` — `position:fixed;top:0;z-index:8000`
- `.sett-panel` — `user-select:none`, opaque pozadie
- CSS duplikáty vyčistené (23 → 0)

---

## [10.2.0] — 2026-05-28

### Pridané
- Kompletná reštrukturalizácia z pôvodného single-file (236 KB) na modulárnu architektúru
- Všetkých 115 pôvodných funkcií zachovaných
- ZIP import, PDF fallback, TMDB batch, VLC prehrávanie
- GitHub sync s 401/404/409 error handling
- Pokročilý filter panel
- 6 skinov: Dark, Slate, Crimson, Forest, Linen, Paper

---

<p align="center"><sub>Formát: <a href="https://keepachangelog.com">Keep a Changelog</a></sub></p>
