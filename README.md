<p align="center">
  <a href="https://filmy-iota.vercel.app">
    <img src="https://github.com/bucala/Filmy/raw/main/favicon.svg" width="96" alt="Filmy — MFD logo">
  </a>
</p>

<h1 align="center">Marcelova Filmová Databáza</h1>

<p align="center">
  <em>Osobná filmová databáza s <b>1 700+</b> filmami, offline podporou, TMDB integráciou a natívnymi appkami.</em>
</p>

<p align="center">
  <a href="https://filmy-iota.vercel.app"><img alt="Live" src="https://img.shields.io/badge/▸_LIVE_DEMO-filmy--iota.vercel.app-0a0a0f?style=for-the-badge&logo=vercel&logoColor=white"></a>
</p>

<p align="center">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Vanilla JS" src="https://img.shields.io/badge/Vanilla_JS-no_framework-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
  <img alt="Offline" src="https://img.shields.io/badge/offline-first-43a047?style=flat-square">
  <img alt="Android" src="https://img.shields.io/badge/Android-APK-3DDC84?style=flat-square&logo=android&logoColor=white">
  <img alt="Windows" src="https://img.shields.io/badge/Windows-Electron-357EC7?style=flat-square&logo=electron&logoColor=white">
  <img alt="Version" src="https://img.shields.io/badge/v7.0.0-d4a943?style=flat-square">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-green?style=flat-square">
</p>

<p align="center">
  <a href="#ukážky">Ukážky</a> ·
  <a href="#čo-je-nové">Čo je nové</a> ·
  <a href="#prehľad-funkcií">Funkcie</a> ·
  <a href="#témy">Témy</a> ·
  <a href="#platformy">Platformy</a> ·
  <a href="#nastavenia">Nastavenia</a> ·
  <a href="#vývoj">Vývoj</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img src="docs/images/kniznica.webp" width="100%" alt="Knižnica filmov na počítači: bočná lišta, naposledy pridané filmy a karty s plagátmi">
</p>

---

## Rýchly štart

```
1.  Otvor   https://filmy-iota.vercel.app
2.  Klikni  ⚙️ → Sync → "Načítať z GitHubu"
3.  Hotovo — databáza sa stiahne automaticky
```

> **Offline:** po úspešnom prvom načítaní a aktivácii Service Workera funguje knižnica aj vyhľadávanie bez internetu. Postery sú dostupné, ak už boli načítané a zostali v cache. Sync, nové metadáta a trailery vyžadujú internet.

---

## Ukážky

<table>
<tr>
<td width="50%"><img src="docs/images/detail.webp" alt="Detail filmu s pozadím, hodnoteniami a tlačidlom Prehrať"><br><sub><b>Detail filmu</b>: hodnotenia, prehrávanie, trailer a údaje o filme</sub></td>
<td width="50%"><img src="docs/images/posterwall.webp" alt="Stena plagátov"><br><sub><b>Posterwall</b>: stena plagátov</sub></td>
</tr>
<tr>
<td><img src="docs/images/statistiky.webp" alt="Štatistiky knižnice s grafmi podľa dekád, žánrov a režisérov"><br><sub><b>Štatistiky</b>: dekády, žánre a režiséri</sub></td>
<td><img src="docs/images/mapa.webp" alt="Filmová mapa so slovenskými názvami krajín a vlajkami"><br><sub><b>Filmová mapa</b>: krajiny po slovensky a s vlajkami</sub></td>
</tr>
<tr>
<td><img src="docs/images/filter.webp" alt="Pokročilý filter s vybraným žánrom Horor"><br><sub><b>Pokročilý filter</b>: rok, hodnotenie, krajina, tag a žánre</sub></td>
<td><img src="docs/images/dialog.webp" alt="Potvrdenie odstránenia dvoch vybraných filmov"><br><sub><b>Hromadný výber</b>: potvrdenie s počtom a názvami filmov</sub></td>
</tr>
</table>

### Mobil

<p align="center">
  <img src="docs/images/mobil-kniznica.webp" width="30%" alt="Knižnica na mobile so spodnou lištou">
  <img src="docs/images/mobil-detail.webp" width="30%" alt="Detail filmu na mobile">
  <img src="docs/images/mobil-statistiky.webp" width="30%" alt="Štatistiky na mobile">
</p>

### TV

<p align="center">
  <img src="docs/images/tv.webp" width="85%" alt="TV rozloženie s filmom označeným ovládačom">
</p>

---

## Čo je nové

- **Bezpečné párovanie s ČSFD**: export filmov do párovača, import s náhľadom každej zmeny a vrátením späť
- **Nový vzhľad** detailu filmu, štatistík, mobilnej lišty a TV rozloženia
- **Vlastné dialógy**, ktoré sa dajú ovládať aj TV ovládačom
- **Hromadný výber** všetkých nájdených filmov naraz
- **Krajiny po slovensky** a s vlajkami, žánre bez zdvojených názvov
- **Písmo a vlajky priamo v aplikácii**, rovnaký vzhľad aj offline

Úplný zoznam zmien je v **[CHANGELOG.md](CHANGELOG.md)**, posledné záznamy nájdeš aj v aplikácii v **Nastavenia → About**.

---

## Prehľad funkcií

<table>
<tr>
<td width="50%">

### Zobrazenie filmov
| Režim | Popis |
|-------|-------|
| **Zoznam** | Kompaktné riadky — číslo, názov, rok, žánre, hodnotenie |
| **Grid** | Responzívne karty s posterom, režisérom a žánrami; počet stĺpcov podľa šírky obrazovky |
| **Posterwall** | Stena plagátov s metadátami pri hoveri alebo fokuse; na zariadeniach bez hoveru viditeľný overlay |

</td>
<td width="50%">

### Kolekcie
| Kolekcia | Popis |
|----------|-------|
| &#9733; **Obľúbené** | Označ filmy hviezdou |
| &#128065; **Watchlist** | Filmy na pozeranie |
| &#10003; **Videné** | Pozreté filmy s dátumom |

</td>
</tr>
<tr>
<td>

### Vyhľadávanie a filtre
- **Presné zhody najprv**: názov, režisér, rok, žánre a vlastné tagy v aktuálne filtrovanej kolekcii
- **Fuzzy search** (Fuse.js): ak chýbajú presné zhody, hľadá aj v opise filmu
- **Odozva pri písaní**: 180 ms debounce, Enter hľadá okamžite, vymazanie/reset ruší čakajúcu úlohu; podpora IME zadávania
- **Pokročilý filter** — rok, min. hodnotenie, krajina, žánre, tagy; rôzne zápisy žánru (Horor/Horror, Scifi/Science Fiction) sú jeden žáner
- **Radenie** — číslo, rok, názov (A→Z), hodnotenie (%), dĺžka
- **Náhodný film** — jedno kliknutie na náhodný výber
- **Dekádový prehľad** — filmy zoskupené podľa dekád

</td>
<td>

### TMDB integrácia
- Automatické hodnotenia, postery, backdrops a trailery
- Admin panel — pridaj film cez TMDB ID
- Manuálne párovanie existujúcich filmov
- Zdroje hodnotení: **ČSFD** (predvolené) · **TMDB** · **IMDb** (OMDB). Platná skôr uložená voľba zostáva zachovaná.
- **Párovanie s ČSFD** — export filmov do [párovača](https://github.com/bucala/Movie-database-comparator), import s náhľadom zmien a vrátením späť

</td>
</tr>
</table>

### Rozhranie a odozva

- Kompaktná hlavička na obrazovkách do **700 px** má dva riadky: vyhľadávanie vedľa inštalácie/nastavení a posúvateľné navigačné ikony vedľa radenia, filtra a zobrazenia. Opakovaný názov pri logu a pomocná veta pod názvom kolekcie sú odstránené na všetkých platformách; samostatný riadok s názvom kolekcie, počtom filmov a názvom zobrazenia je tiež odstránený, takže filmy začínajú priamo pod ovládaním. Reset vyhľadávania a filtrov zostáva dostupný cez ikonu knižnice a tlačidlo pri prázdnych výsledkoch.
- Windows Electron používa **softvérové vykresľovanie rozhrania** ako opatrenie proti blikaniu pri GPU vykresľovaní na monitoroch s vysokou frekvenciou/VRR (G-Sync, napr. 180 Hz). Účinok treba overiť na konkrétnom zariadení; softvérové vykresľovanie môže zvýšiť záťaž CPU. MPC/VLC si zachováva vlastné vykresľovanie videa. Aktualizácia vyžaduje nový desktop build, nestačí obnoviť webovú stránku.
- Všetky tri zobrazenia zachovávajú šesť tém, klávesové/TV ovládanie a hromadný výber. **Vybrať všetky nájdené** označí celý výsledok hľadania a filtrov, aj karty, ktoré ešte nie sú načítané.
- Karty v zozname, grid aj posterwall zobrazujú pod režisérom prvých **troch hercov**, ak sú dostupní.
- Filmy sa vykresľujú po **24 kartách** cez `requestAnimationFrame`; vysoká obrazovka sa doplní automaticky. Domovské riadky sa neprestavujú pri každom filtrovaní.
- Presné vyhľadávanie nevytvára Fuse index. Fuzzy vyhľadávanie používa jeden lenivo vytvorený index a cache posledných **8 dopytov** zdieľanú medzi filtrami; úprava databázy cache zneplatní.
- Pri návrate z detailu sa obnoví fokus na pôvodný film. Prázdna kolekcia ponúkne reset a použiteľný fokus; svetlé témy majú čitateľnejší tlmený text.

**Kontrolné meranie (2026-10-02):** v izolovanom Chromium na Windows s 1 767 filmami klesol medián opakovaného fuzzy dopytu `star wras` z 95,1 ms na 1,8 ms. Prvé fuzzy hľadanie vrátane vytvorenia indexu trvalo 98,3 ms. Meraný bol synchrónny priebeh filtrovania a vynútený layout, medián posledných 7 z 9 vzoriek. Nejde o Core Web Vitals ani meranie na Android/TV hardvéri.

### Štatistiky

Dlaždice (počet filmov, hodiny, priemerné hodnotenie, roky, obľúbené, watchlist, videné) a stĺpcové grafy: dekády · videné podľa mesiaca · top žánre · top režiséri. Grafy sú v čistom HTML/CSS, bez externej knižnice, takže fungujú aj offline a preberajú farbu skinu.

### Vzhľad podľa zariadenia

| Zariadenie | Prispôsobenie |
|------------|---------------|
| **Počítač / web** | Bočná lišta, detail v dvoch stĺpcoch, filter ako bočný panel |
| **Mobil / Android** | Spodná posuvná lišta s popiskami, detail na celú šírku |
| **Windows aplikácia** | Rovnaké rozloženie, bez náročných efektov (kreslí bez grafickej karty) |
| **TV** | Kompaktná lišta, výrazné označenie fokusu, bez náročných efektov |

### Prehrávanie filmov

| Metóda | Protokol | Platforma |
|--------|----------|-----------|
| **MPC‑HC** | `mpc://` | Windows |
| **VLC** | `vlc://` | Windows, Android |
| **Portable MPC/VLC** | `portable://` | Windows (USB) |
| **SMB sieť** | `vlc://smb://server/path` | Android, Windows |
| **Lokálna cesta** | `W:\Movies\film.mkv` | Windows |

<details>
<summary><b>Nastavenie prehrávača na PC</b></summary>

1. Stiahni `register-mpc.reg` alebo `register-vlc.reg` zo zložky `setup/`
2. Spusti ako správca — zaregistruje `mpc://` alebo `vlc://` handler
3. V nastaveniach vyber prehrávač a režim cesty (lokálna / SMB)
4. Klikni **Prehráť** na filme — cesta sa skopíruje + otvorí sa prehrávač

Pre **Portable** režim: stiahni `.reg` a `.bat` z nastavení → ulož do `W:\Portable-Handler\`
</details>

### Sync a zálohy

| Funkcia | Popis |
|---------|-------|
| **GitHub Sync** | Čítanie verejných `data.json` a `data-live.json` bez tokenu cez raw GitHub; zápis cez GitHub API s overeným tokenom |
| **Auto-sync** | Automatický pull pri štarte + plánovaný auto-push |
| **Export** | CSV · JSON · HTML (baked-in dáta) · kolážové PNG |
| **Import** | ZIP (EMDB, vrátane oboch formátov zoznamu filmov v `index.html`) · PDF fallback · JSON restore |
| **Hromadný výber** | Výber filmov vo všetkých troch zobrazeniach, označenie všetkých nájdených filmov a hromadné akcie |
| **Rýchle pridanie** | Pridaj film priamo cez TMDB z nastavení |
| **Záloha nastavení** | Samostatný JSON iba s konfiguráciou aplikácie, bez filmov, kolekcií a metadát |

**Token iba na zápis:** verejná knižnica sa načítava bez prihlasovania aj pri
neplatnom tokene na zápis. V Nastaveniach → Sync zadaj fine-grained PAT len pre
`bucala/Filmy` s **Contents: Read and write** a potvrď **OK**. Aktivuje sa až po
úspešnej kontrole prístupu k dátam repozitára; oprávnenie na zápis definitívne
overí až samotné uloženie. Token zostáva v `sessionStorage` aktuálnej karty
(aj po obnovení stránky), štandardne do jej zatvorenia; obnova relácie
prehliadačom môže obnoviť aj sessionStorage. Prázdne pole + **OK** ho odstráni.
Starý token z `localStorage` sa pri aktualizácii odstráni a treba ho zadať znova;
do súborov nastavení sa token neexportuje. Ak sessionStorage nie je dostupné,
token zostane iba v pamäti do obnovenia stránky.

Čítanie využíva bežnú HTTP cache a jej revalidáciu bez API tokenu. Odmietnutie
autentifikácie (401), chýbajúce oprávnenie (403) a limit požiadaviek majú
odlišné hlásenia. Pri odmietnutom zápise sa auto-push pozastaví do opätovného
overenia tokenu; lokálne zmeny ostávajú zachované a dajú sa exportovať.

Rýchle pridanie aj admin ukladajú film najprv do prehliadača. Nové filmy zostanú
v knižnici aj po obnovení stránky pred dokončením auto-pushu. Neuložené lokálne
zmeny sa označia aj pre ďalší štart; pull ich neprepíše. Najprv použi
**Uložiť na GitHub**, alebo nechaj dokončiť zapnutý auto-push s platným tokenom.
Ak je lokálne úložisko plné, pridanie oznámi chybu namiesto úspechu.
Manuálne načítanie môže lokálne zmeny nahradiť iba po výslovnom potvrdení;
pred nahradením si ich môžeš zálohovať cez **Export JSON**.
Ak sa pri aktualizácii obnovila knižnica skrytá starým príznakom prázdnej
databázy, auto-push je pre ňu pozastavený. Najprv ju skontroluj a prípadne
exportuj; na GitHub sa odošle až po výslovnom **Uložiť na GitHub**.

### Prenos nastavení medzi zariadeniami

V Nastaveniach použi **Uložiť nastavenia do súboru** a na druhom zariadení
**Načítať nastavenia zo súboru**. Prenesú sa vzhľad a vlastná akcentová farba,
zobrazenie a radenie, zdroj hodnotení, TMDB/OMDB API kľúče, auto-pull/push,
prehrávače vrátane portable ciest, SMB adresa/mapovanie/nazvané zdroje,
adresa párovača ČSFD a debug režim. Export zahŕňa aj práve upravené vstupné polia,
**okrem GitHub tokenu**. Staršie zálohy s GitHub tokenom sa dajú importovať,
ale token sa ignoruje; platný token aktuálnej karty import nemení.

Súbor `filmy-nastavenia-YYYY-MM-DD.json` má samostatný verzovaný formát
`filmy-settings`. **Obsahuje prístupové údaje bez šifrovania. Chráň ho a nezdieľaj
verejne.** Import vyžaduje potvrdenie, validuje celý súbor a odmietne filmovú
zálohu, neznáme položky, neplatné hodnoty či súbor väčší než 256 KiB.
Nezmení filmy, obľúbené, watchlist, videné dátumy, metadáta ani stav rozpracovanej
synchronizácie a sám nespustí pull/push. Importované voľby auto-sync platia
pre ďalší bežný štart a úpravy knižnice.

Na Android/TV sa použije systémový výber dokumentov, bez plošného prístupu
k úložisku. Vyžaduje **nový APK** a dostupný systémový výber súborov na zariadení.
Ak appka hlási nepodporovaný prenos, aktualizuj aj **Android System WebView**.
Web použije podporovaný systémový výber uloženia alebo bežné stiahnutie JSON;
načítanie funguje cez výber súboru.

Pred odinštalovaním appky alebo zmenou podpisového kľúča zálohuj filmy
samostatne cez **Export JSON**. Súbor nastavení nenahrádza zálohu knižnice.

### Vytvor zoznam

Samostatná funkcia na rýchly výber a export zoznamu filmov — bez priečinkov,
bez prenosu súborov, nezávislá od Kopírovania.

1. Zapni **Vytvor zoznam** v navigácii (vlastná ikona, oddelená od Kopírovania).
   Filmy označ samostatným tlačidlom v rohu karty; kliknutím na jej zvyšok
   naďalej otvoríš detail. Výber zostane zachovaný pri hľadaní, filtrovaní aj
   prepnutí zoznam/grid/posterwall.
2. V spodnej lište stlač **Exportovať zoznam** — otvorí sa náhľad s vybranými
   filmami pred uložením. Jednotlivé filmy môžeš odstrániť (✕) alebo cez
   vyhľadávacie pole pridať ďalšie, zmeny sa hneď prejavia aj na kartách
   v knižnici. Zadaj názov zoznamu a potvrď tlačidlom **Exportovať zoznam**
   v okne — stiahne sa malý JSON súbor (`type`, `name`, dátum exportu a pre
   každý film iba číslo, názov a rok — nie celý záznam).
3. Súbor neskôr naimportuj v okne **Kopírovania** (pozri nižšie) a rovnaký výber
   sa okamžite obnoví na kopírovanie.

Vo webovej verzii (nie v Android/Electron/TV appke) sa pri prvom načítaní appky
na 3 sekundy zobrazí krátke upozornenie na túto funkciu. Je zapnuté predvolene;
zatvorí sa sám, krížikom, alebo zaškrtnutím **Už nezobrazovať**. V
**Nastavenia → Nástroje** je rovnaký prepínač na jeho opätovné zapnutie alebo
vypnutie.

### Kopírovanie lokálnych filmov

1. Zapni **Kopírovanie** v navigácii. Filmy označ samostatným tlačidlom v rohu
   karty; kliknutím na jej zvyšok naďalej otvoríš detail. Výber zostane zachovaný
   pri hľadaní, filtrovaní aj prepnutí zoznam/grid/posterwall. Na TV sa dá
   šípkami prejsť z karty na tlačidlo výberu. Priamo v paneli (krok 2) môžeš
   namiesto ručného označovania naimportovať súbor vytvorený funkciou
   **Vytvor zoznam** — výber sa predvyplní a dá sa ďalej upravovať kliknutím
   na karty, rovnako ako pri ručnom výbere.
2. V spodnej lište otvor panel a vyber **zdrojový aj cieľový priečinok na
   tomto zariadení**, napríklad disk alebo USB. Windows cesta uložená pri filme
   nie je automatickým oprávnením na prístup k súboru na inom zariadení.
   Tlačidlom **Názvy a cesty** kedykoľvek zobrazíš podokno so zoznamom práve
   vybraných filmov a ich lokálnej cesty (alebo predvoleného názvu súboru, ak
   cesta nie je nastavená) — funguje rovnako po ručnom výbere aj po importe
   zoznamu.
3. Stlač **Kopírovať vybrané**. Modul hľadá presný názov súboru a známe
   relatívne časti jeho uloženej cesty v zvolenom zdroji. Bez lokálnej cesty
   používa existujúci názov `rok - názov bez diakritiky.mkv`. Zdroj zvoľ tak,
   aby obsahoval súbory alebo ich známu štruktúru; ľubovoľné priečinky
   neprehľadáva a podobné názvy nepáruje.
4. V cieli vznikne nový priečinok **Filmy-…** s vybranými súbormi.
   Originály sa nemenia ani nemažú, existujúce súbory sa neprepisujú.
   Opakované cieľové názvy sa preskočia; chýbajúce súbory a chyby sú vypísané
   po jednotlivých filmoch. Kopírujú sa filmové súbory, nie automaticky
   titulky, postery alebo celé adresáre.
   Ak sa zdroj počas natívneho prenosu zväčší alebo skráti, neúplná kópia sa
   neoznačí ako úspešná.

Panel zobrazuje skutočne prenesené bajty, rýchlosť, uplynutý čas a priebežný
odhad zostávajúceho času z posledných približne štyroch sekúnd. Odhad sa objaví
až po merateľnom prenose; pri výpadku zápisu sa nezobrazuje zastaraná rýchlosť.
Animácia nemení percentá umelo. Panel môžeš zavrieť a ďalej prezerať knižnicu;
lišta zostane dostupná aj v detaile. **Zastaviť prenos** zachová už dokončené
súbory a pokúsi sa odstrániť práve rozkopírovaný súbor. Ak disk/provider
odmietne odstránenie, modul to oznámi. Pád procesu, odpojenie disku alebo
výpadok napájania môžu zanechať neúplný súbor; automatické pokračovanie nie je
podporované.

| Variant | Prístup a obmedzenia |
|---------|---------------------|
| **Web / PWA na PC** | Aktuálny Chrome/Edge s `showDirectoryPicker` v bezpečnom kontexte (HTTPS alebo localhost). Oba priečinky vyberá používateľ. Nezatváraj/neobnovuj kartu počas prenosu. Safari, Firefox a mobilné prehliadače bez tejto API nemajú priamy zápis a zobrazia vysvetlenie, nie falošný prenos. |
| **Windows Electron** | Natívny výber priečinkov a prenos na pozadí rozhrania cez overený IPC most. Zápis je obmedzený na zvolený cieľ; nie je potrebný VLC/MPC handler. Appku nechaj spustenú. |
| **Android appka** | Storage Access Framework, iba priečinky udelené systémovým dialógom, bez plošného storage oprávnenia. Vyžaduje aktuálny System WebView s bezpečným mostom `WEB_MESSAGE_LISTENER` a zapisovateľného poskytovateľa dokumentov. Odchod appky do pozadia zastaví prenos. |
| **Android / Google TV** | Rovnaký natívny prenos a D-pad výber. Zariadenie musí mať systémový výber priečinkov a prístup k disku/USB; TV bez tohto dialógu zobrazí konkrétnu chybu. |

Nový most vyžaduje **nový Android APK aj nový Electron build**, nestačí obnoviť
starú natívnu appku. Práva k priečinkom a fronta sú iba v pamäti daného
spustenia, neukladajú sa do databázy ani neposielajú na GitHub. Veľkosť súboru
musí byť dostupná, aby modul vedel uviesť skutočný celkový počet bajtov.

---

## Témy

<p align="center">
  <img src="docs/images/temy.webp" width="100%" alt="Šesť tém: Dark, Slate, Crimson, Forest, Linen a Paper">
</p>

<table>
<tr>
<td align="center"><img src="https://img.shields.io/badge/●-0a0a0f?style=flat-square" width="12"> <b>Dark</b><br><sub><img src="https://img.shields.io/badge/accent-d4a943?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-1a1e2e?style=flat-square" width="12"> <b>Slate</b><br><sub><img src="https://img.shields.io/badge/accent-5aabff?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-1a0a0a?style=flat-square" width="12"> <b>Crimson</b><br><sub><img src="https://img.shields.io/badge/accent-ee6262?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-0a1a0a?style=flat-square" width="12"> <b>Forest</b><br><sub><img src="https://img.shields.io/badge/accent-6ac840?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-f5f0e6?style=flat-square" width="12"> <b>Linen</b><br><sub><img src="https://img.shields.io/badge/accent-725515?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-f0f4f8?style=flat-square" width="12"> <b>Paper</b><br><sub><img src="https://img.shields.io/badge/accent-1a4e7c?style=flat-square&logoColor=white" height="14"></sub></td>
<td align="center"><img src="https://img.shields.io/badge/●-auto?style=flat-square" width="12"> <b>Auto</b><br><sub>systémová</sub></td>
</tr>
</table>

Vlastná akcentová farba cez color picker v nastaveniach.

---

## Platformy

<table>
<tr>
<td align="center" width="33%">
  <img src="https://img.shields.io/badge/Web-PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA"><br>
  <sub><b>filmy-iota.vercel.app</b></sub><br>
  <sub>Inštalovateľná ako natívna appka</sub>
</td>
<td align="center" width="33%">
  <img src="https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android"><br>
  <sub><b>WebView + immersive fullscreen</b></sub><br>
  <sub>Build cez GitHub Actions alebo Android Studio</sub>
</td>
<td align="center" width="33%">
  <img src="https://img.shields.io/badge/Windows-Electron-357EC7?style=for-the-badge&logo=electron&logoColor=white" alt="Windows"><br>
  <sub><b>Standalone desktopová appka</b></sub><br>
  <sub>npm install → npm start</sub>
</td>
</tr>
</table>

<details>
<summary><b>Android build</b></summary>

**Lokálne:**
1. Stiahni **Code → Download ZIP**, rozbaľ ho a otvor celý koreň projektu v Android Studio.
2. Počkaj na Gradle sync; použi SDK 35, Build-Tools 35.0.0 a zabudované JDK 17/21.
3. Pre testovacie APK vyber variant `debug` a **Build APK(s)**. Vlastný keystore ani GitHub secrets netreba.
4. Pre release APK použi **Build → Generate Signed App Bundle or APK → APK** a svoj bezpečný lokálny keystore.

Podrobný postup a cesty k hotovým APK: **[ANDROID_STUDIO.md](ANDROID_STUDIO.md)**.

**GitHub Actions:**
Workflow **Android APK** zostaví debug APK pri PR, push do `main`, alebo manuálne cez **Run workflow**. Výsledok: artifact `filmy-debug-apk`.

Gradle automaticky skopíruje web appku vrátane `src/` modulov do Android assets. Pozri [`android/BUILD.md`](android/BUILD.md).
</details>

<details>
<summary><b>Windows (Electron) build</b></summary>

```bash
cd desktop
npm install
npm start          # dev režim
npm run build:win  # Windows build (bez nastaveného podpisu nepodpísaný)
```

Pozri [`desktop/BUILD.md`](desktop/BUILD.md) pre detaily.
</details>

---

## Podpisovanie a inštalácia

Workflow **Signed release** pripravuje podpísané Windows EXE a Android release
APK/AAB, overuje podpisy a vytvára SHA-256 kontrolné súčty. Spúšťa sa manuálne z
`main`; kľúče sú v GitHub prostredí `release-signing`, nikdy v repozitári.
Windows potrebuje dôveryhodný Code Signing certifikát (pripravená cesta PFX/P12;
hardvérový/cloudový poskytovateľ potrebuje vlastnú integráciu). Android potrebuje
trvalý release keystore. Bez ich nastavenia podpísané vydanie nevznikne.
Android APK môžeš zostaviť aj lokálne v Android Studio bez GitHub secrets,
vrátane podpísaného release cez jeho sprievodcu: [ANDROID_STUDIO.md](ANDROID_STUDIO.md).

Bežné CI artefakty sú stále vývojové: Windows nepodpísaný, Android debug
(`sk.bucala.filmy.debug`). Staré debug APK s pôvodným ID nemožno aktualizovať
release kľúčom; pred odinštalovaním exportujte dáta. Podpis sám nezaručuje
odstránenie SmartScreen/Play Protect upozornení. Postup a požadované secrets:
[SIGNING.md](SIGNING.md).

---

## Architektúra

```
Filmy/
├── index.html               Hlavná stránka
├── style.css                Responzívne štýly + 6 tém a auto režim
├── src/                     ES moduly so zdieľaným namespace S
│   ├── main.js              Vstup aplikácie, udalosti a inicializácia
│   ├── state.js             Zdieľaný stav a konfigurácia
│   ├── render.js            Filtre, karty, stránkovanie a detail
│   ├── ui.js                Témy, radenie a rozloženie
│   ├── storage.js           Lokálne ukladanie a invalidácia vyhľadávania
│   ├── sync.js              Verejné čítanie a overený zápis na GitHub
│   ├── settings.js          Nastavenia, importy a admin
│   ├── settings-transfer.js Export/import výlučne nastavení
│   ├── platform.js          Overená komunikácia s natívnym Android shellom
│   ├── players.js           Prehrávanie a cesty k filmom
│   ├── dialog.js            Vlastné potvrdenia a zadanie textu
│   ├── tv.js                Navigácia diaľkovým ovládačom
│   ├── copy.js              Kopírovanie: výber, prenosová fronta, platformové adaptéry a import zoznamu
│   ├── list.js               "Vytvor zoznam": vlastný výber, export zoznamu a uvítacie okno (web)
│   ├── csfd.js              Párovanie s ČSFD: export, náhľad importu a vrátenie späť
│   └── lib/                 Čisté, testovateľné helpery
│       ├── browse.js         Vyhľadávanie, cache, debounce a stránkovanie
│       ├── genres.js         Jednotné názvy žánrov z EMDB a TMDB
│       ├── countries.js      Slovenské názvy krajín a vlajky
│       ├── visual.js         Farby, grafy a úsporný režim efektov
│       ├── library.js        Trvalé uloženie, identity filmov a TMDB metadáta
│       ├── links.js          Odkazy na ČSFD, IMDb a TMDB a kontrola, ktorému filmu patria
│       ├── csfd-update.js    Čítanie súboru z párovača, porovnanie s databázou a zápis zmien
│       ├── copy.js           Bezpečné názvy a meranie rýchlosti/ETA
│       ├── copy-web.js       Streamovanie medzi povolenými priečinkami webu
│       ├── settings-file.js  Verzionovaný formát, validácia a allowlist nastavení
│       ├── trailer.js        Normalizácia overených YouTube videí a vyhľadávania
│       ├── preferences.js    Predvolené preferencie a zdroj hodnotení
│       ├── changelog.js      Parsovanie a render posledných záznamov pre About
│       └── …                Text, parsovanie, cesty, navigácia a sync
├── fonts/                   Písmo Roboto, vlajky a ich licencie
├── docs/images/             Obrázky pre README
├── test/                    Vitest unit testy
├── portable-handler.js      Portable prehrávač modul
├── data.js                  Vložená databáza pre prvé načítanie
├── data.json                Filmy a kolekcie (GitHub sync)
├── data-live.json           Živé metadáta (GitHub sync)
├── sw.js                    Offline shell, Network-First a cache posterov
├── manifest.webmanifest     PWA manifest
├── favicon.svg              Logo — filmový pás s "MFD"
├── vercel.json              Vercel deploy + cache headers
├── api/
│   ├── csfd.js              ČSFD API proxy
│   └── omdb.js              OMDB API proxy
├── setup/
│   ├── MPC-Handler/         register-mpc.reg + mpc-run.bat
│   └── VLC-Handler/         register-vlc.reg + vlc-run.bat
├── android-app/             Android Studio modul (WebView)
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/.../MainActivity.java
│       ├── java/.../MovieCopier.java
│       ├── java/.../CopyPolicy.java
│       ├── java/.../YouTubeTarget.java
│       ├── java/.../SettingsFileIO.java
│       └── res/drawable/ic_launcher_foreground.xml
├── android/                 Build dokumentácia a historická TWA konfigurácia
│   ├── BUILD.md
│   └── twa-manifest.json
└── desktop/                 Electron wrapper
    ├── main.js
    ├── preload.js
    ├── embed-win.js         Win32 vnorenie MPC-HC/BE cez koffi
    ├── copy-engine.js       Prenos obmedzený na zvolené priečinky
    ├── copy-ipc.js          Overenie pôvodu a hlavného frame
    └── package.json
```

### Tech stack

| Technológia | Použitie |
|-------------|----------|
| **Vanilla JS** | Žiadny framework, natívne ES moduly a zdieľaný namespace `S` |
| **Roboto, Twemoji** | Písmo a vlajky priložené v `fonts/`, dostupné aj offline |
| **Fuse.js** | Lenivo vytvorený fuzzy index a cache dopytov |
| **Vitest / ESLint** | Unit testy čistých helperov a kontrola kódu |
| **PDF.js** | PDF import fallback |
| **JSZip** | ZIP import (EMDB) |
| **Service Worker** | Offline shell a Fuse.js, Network-First pre lokálne súbory, samostatná cache posterov |
| **Vercel** | Hosting + serverless API proxy |
| **GitHub API** | Sync databázy cez PAT token |
| **TMDB API** | Metadáta filmov, postery, trailery |
| **Electron** | Windows desktopová appka |
| **Android WebView** | Natívna Android appka |

---

## Nastavenia

| Tab | Obsah |
|-----|-------|
| **Vzhľad** | Téma, skin, akcentová farba, auto téma |
| **Dáta** | Import / export — JSON, CSV, HTML, ZIP; párovanie s ČSFD |
| **Sync** | Čítanie bez tokenu, PAT na zápis v aktuálnej karte, auto-pull/push |
| **Prehrávanie** | MPC-HC / VLC / Portable, lokálna / SMB cesta |
| **Nástroje** | TMDB admin, manuálny match, uvítacie okno pre Vytvor zoznam |
| **Danger** | Reset databázy, vyčistenie cache |
| **About** | Posledných 5 záznamov z CHANGELOG.md |

---

## Klávesové skratky

| Klávesa | Akcia |
|---------|-------|
| `/`, `Ctrl+K` / `Cmd+K` | Fokus na vyhľadávanie v knižnici |
| `Enter` vo vyhľadávaní | Vyhľadať okamžite bez čakania na debounce |
| `Enter` / `Space` | Aktivovať fokusovanú kartu alebo filter |
| `Esc` | Zatvoriť detail, filtre alebo otvorený panel |
| `←` `→` v detaile na PC | Predchádzajúci / nasledujúci film |

Na TV šípky presúvajú fokus medzi ovládacími prvkami aj v detaile. V nastaveniach
sa medzi jednotlivými možnosťami prepínača pohybuješ doľava/doprava; pri vstupe
zhora/zdola sa označí aktívna možnosť. Textové pole sa najprv iba označí bez
otvorenia klávesnice. **OK/Enter alebo klik myšou** zapne písanie; **Späť/Esc**
ho ukončí bez zatvorenia panelu. Počas písania slúžia šípky doľava/doprava na
pohyb kurzora. Pripojená myš zostáva viditeľná aj v TV režime.
Zvislé prechody porovnávajú aj okraje a prekrytie ovládacích prvkov, takže
široké tlačidlo **Prehráť** sa nepreskočí kvôli vzdialenému stredu.

Trailery v novej Android TV appke otvárajú nainštalovaný **YouTube TV** alebo
YouTube; ak aplikácia nie je dostupná, použije sa podporovaný systémový handler.
Ak trailerové ID chýba, otvorí sa vyhľadávanie filmu. Web a telefón zachovávajú
vložený YouTube prehrávač. Starší APK používa intent fallback; plná podpora
vyžaduje nový APK a skutočné spustenie YouTube treba overiť na konkrétnom TV.

Krátke stlačenie OK/Enter na karte otvorí film, dlhé stlačenie otvorí menu
akcií. Po otvorení menu **najprv uvoľni OK**, potom vyber akciu šípkami a potvrď
novým stlačením. Držanie ani uvoľnenie pôvodného stlačenia film nespustí.
Opravy sú v zdieľanom webovom rozhraní; Android appka s pribalenými súbormi
vyžaduje zostavenie a inštaláciu nového APK.

---

## Vývoj

Aplikácia je statická, bez build stepu pre web. Vývojové kontroly používajú Node.js 22 a npm:

```bash
# Inštalácia vývojových závislostí
npm ci

# Kontroly (rovnaké ako CI)
npm run lint
npm test

# Lokálny HTTP server, ES moduly neotváraj cez file://
npx serve .

# Deploy po overení zmien, Vercel sa automaticky redeployne
git push origin main
```

CI spúšťa lint a unit testy pri pushi do `main` a pri PR. `.github/workflows/bump-sw-cache.yml` automaticky aktualizuje SW cache verziu pri zmenách webových zdrojov na `main`.

Pri zmene rozhrania over všetky tri zobrazenia, svetlé/tmavé témy, klávesový fokus a offline režim. Responzívne testy v prehliadači nenahrádzajú kontrolu dotyku, TV ovládača ani natívnych Android/Electron balíkov na zariadení.

### Overenie TV úprav a prenosu nastavení (2026-10-11)

- `npm test`: **292 testov prešlo**, vrátane navigácie, trailerov, kariet,
  nastavení, izolácie od filmových dát/sync a úplnosti offline modulov.
- `npm run lint`: **0 chýb**, 19 existujúcich varovaní v nezmenených súboroch.
- Priamo na JVM: **7 testov prešlo** v `YouTubeTargetTest` a
  `SettingsFileIOTest`, bez potreby Android SDK.
- V prehliadači: skutočný zápis a čítanie súboru s testovacím pickerom
  obnovili vzhľad a nastavenia bez zmeny filmových dát či naplánovania sync.
  Skutočný systémový výber súborov tým nie je overený.
- Zostavenie APK a test na skutočnom TV neprebehli, v testovacom prostredí
  chýbal Android SDK a zariadenie. Na TV ešte over D-pad dosah na Prehráť,
  spustenie nainštalovaného YouTube a oba systémové dialógy nastavení.

Pri inštalácii vývojových závislostí npm hlásilo 11 audit nálezov
(3 stredné, 6 vysokých, 2 kritické). Ich aktualizácia nie je súčasťou tejto zmeny.

---

<p align="center">
  <sub>Vytvoril <b>Marcel Bucala</b> · 2026</sub><br>
  <sub><a href="https://filmy-iota.vercel.app">filmy-iota.vercel.app</a></sub>
</p>
