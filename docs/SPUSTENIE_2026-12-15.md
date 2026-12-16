# Oficiálne spustenie YesDay — stav 15. 12. 2026

Predaj ešte nie je otvorený. Tento záznam odlišuje hotovú implementáciu od neoverených účtov a právnych/účtovných rozhodnutí.

## Predajca

Diana potvrdila spoločnosť **ZWICK s. r. o., IČO 58034722**, a že je jej konateľkou. YesDay bude značka/produkt tejto spoločnosti; platby a doklady majú byť vedené na spoločnosť. Nie je požadovaná nová samostatná firma pre značku YesDay.

Dostupné sekundárne prehľady uvádzajú sídlo Račianska 1519/63, 831 02 Bratislava – mestská časť Nové Mesto, register Mestského súdu Bratislava III, oddiel Sro, vložka 206509/B. **Úradný výpis sa v tejto kontrole nepodarilo načítať; adresu, zápis, spôsob konania a daňové údaje neoznačujeme za definitívne overené a nezverejňujeme ako finálnu identitu.** RÚZ API nevrátilo účtovnú jednotku; prázdny výsledok nie je dôkazom neexistencie firmy.

Zoznam činností na eFirma a v používateľkou otvorenom prehľade Valida obsahuje počítačové služby a služby súvisiace s počítačovým spracovaním údajov; vydavateľskú činnosť, polygrafickú výrobu a knihárske práce. Podľa obsahového vymedzenia MV SR tieto oblasti zodpovedajú webovej službe/spracovaniu údajov a príprave tlačových podkladov. Ide o predbežné posúdenie aktuálneho rozsahu produktu, nie úradné rozhodnutie o oprávnení. Pri právnej revízii osobitne doriešiť používanie produktu/grafiky spoločnosťou; nevytvárať automatický predpoklad prevodu práv na základe rodinného vzťahu alebo funkcie konateľa.

Zdroje:
- https://efirma.sk/firma/zwick-sro-58034722
- https://valida.sk/58034722
- https://www.minv.sk/swift_data/source/verejna_sprava/zivnostenske_podnikanie_ozp2/Zoznam%20odporucanych%20oznaceni%20volnych%20zivnosti.pdf (body 37 a 39)
- https://www.slov-lex.sk/ezbierky/pravne-predpisy/SK/ZZ/1991/513/20260817 (§ 133)

## Podpora — potvrdené Dianou

E-mail info.yesdaystudio@gmail.com, prvá odpoveď do 2 pracovných dní. Znenie doplnené na predajný web aj do interných návrhov VOP, ochrany údajov a reklamácií. Nejde o prísľub vyriešenia každej požiadavky do 2 dní ani pohotovosť počas svadby. Predajca a IČO sú doplnené v pracovných návrhoch; sídlo/register, daňové údaje a ďalšie otvorené body ostávajú označené. Právne dokumenty neboli zverejnené ako platné.

## Presunutie svadby — potvrdené Dianou

Zmena dátumu bez príplatku. Web a galéria sú dostupné 12 mesiacov od nového dátumu; podľa neho sa prepočítajú upozornenia 30/7 dní aj následná 30-dňová lehota na súkromný export. Zapracované do pracovných VOP a špecifikácie ukončenia. Automatický prepočet termínov bol následne implementovaný a nasadený: databázový trigger, audit, verzované úlohy a zobrazenie v editore; 105 automatických a 29 rollback DB kontrol prešlo. Pozri [SERVICE_SCHEDULE.md](SERVICE_SCHEDULE.md). Následne bolo doplnené vynucovanie skončenia verejnej dostupnosti a súkromné exportné okno; pozri [SERVICE_ACCESS.md](SERVICE_ACCESS.md). Upozornenia sú pripravené, ale vypnuté do skúšky doručenia a monitoringu; automatický výmaz zostáva otvorený. Pozri [SERVICE_NOTICES.md](SERVICE_NOTICES.md). Maximálny predstih nákupu a zrušenie svadby zostávajú otvorené. Nepridávať poplatok ani limit počtu presunov bez ďalšieho rozhodnutia.

## Galéria a úložisko — kontrola 15. 12. 2026

Na žiadosť Diany nové fotografie spravuje pár vo vlastnom úložisku a do YesDay vloží zdieľaný HTTPS odkaz. Verejný web zobrazí tlačidlo a navigáciu pri zverejnenom albume. YesDay fotografie nesťahuje, neukladá ani nezálohuje. Nové nahrávanie do pôvodného úložiska je vypnuté. Produkčné overenie našlo nula fotografických metadát a nula objektov v pôvodnom galériovom buckete. Migrácia a aplikácia boli nasadené; 111 testov a 6 rollback databázových kontrol prešlo. Pozri [EXTERNA_GALERIA.md](EXTERNA_GALERIA.md).

Trvanie 12 mesiacov platí pre web a jeho odkaz na album, nie pre dostupnosť fotografií u cudzieho poskytovateľa. Prístup, poplatky a zálohu albumu riadi pár. Samostatný offline funkčný svadobný web sa nesľubuje.

## Fakturácia — potvrdené Dianou

Fakturačným systémom bude **iDoklad**. Odpoveď o účtovníkovi je zatiaľ otvorená; Diana čaká na manžela. Nepýtať sa opakovane, či už je účtovník vybraný, kým nepríde nová informácia. Daňový režim, číslovanie a druh dokladov ešte neboli schválené.

Oficiálny slovenský cenník k 15. 12. 2026 uvádza vlastné API prepojenie v balíku Prémiové (75 000 požiadaviek mesačne), 13,90 € bez DPH pri mesačnej platbe, ekvivalent 11,60 €/mesiac bez DPH pri ročnej platbe. Skutočný existujúci účet, predplatné a dostupnosť API pre ZWICK neboli skontrolované; nič nebolo zakúpené ani zmenené. Plán integrácie a podmienky overenia: [FAKTURACIA_IDOKLAD.md](FAKTURACIA_IDOKLAD.md).

## Dokončené v tomto kroku

- Opätovne prešlo pôvodných 92 lokálnych automatických testov; bez platby, e-mailu a produkčných klientskych údajov.
- Doplnený CSV export v časti Hostia: prehľad hostí, catering a pri Signature/Atelier aj ubytovanie a doprava.
- Export rešpektuje aktuálny filter a vyhľadávanie. Catering/ubytovanie/doprava zahŕňajú iba potvrdenú účasť. Zoznam pre catering má jeden riadok na osobu vrátane počtom uvedených nepomenovaných členov rodiny. Ubytovanie a doprava majú riadok na skupinu.
- Kontakty a alergie sú predvolene vypnuté. Catering kontakty neexportuje. Súbor používa iba výslovne vybrané polia; neobsahuje tokeny, databázové ID ani interné poznámky.
- CSV má slovenskú diakritiku, UTF-8 BOM, úvodzovky a ochranu pred vzorcami z obsahu hosťa. Výstup sa tvorí lokálne z odpovedí už načítaných v oprávnenej klientskej zóne, bez nového verejného API.
- Po doplnení exportu prešlo 100 automatických testov a produkčný build. V Safari bol stiahnutý syntetický CSV súbor a overený jeho obsah: 5 riadkov prehľadu, správna diakritika a vynechané kontakty/alergie; catering v UI obsahuje 4 potvrdených hostí.

Tento CSV export nie je kompletný archív svadby a sám osebe nezavádza 30-dňovú exportnú lehotu ani automatický výmaz. Retencia alergií zostáva samostatným otvoreným právnym/produktovým bodom.

## Čo zostáva do skutočného predaja

| Krok | Konkrétny výsledok |
| --- | --- |
| Identita a podpora | Overený výpis a daňové údaje (e-mail a lehota odpovede sú potvrdené); rovnaké údaje na webe, v dokumentoch, Stripe a dokladoch. |
| VOP a osobné údaje | Dokončené pracovné návrhy, klasifikácia služby/PDF/Atelieru, alergie a rodinné RSVP, schválené retencie a dodávateľské podmienky. Samotné doplnenie IČO nestačí. |
| Objednávka a doklady | Verzie prijatých dokumentov, správne vyhlásenia a uchovateľné potvrdenie; napojenie zvoleného iDokladu, refundácie a opravy dokladov. Účtovné nastavenie ešte otvorené. |
| Koniec služby | Upozornenia 30/7 dní, vypnutie 12 mesiacov po svadbe, 30 dní súkromného exportu a následný bezpečný výmaz. Vypnutie prístupov a súkromný export sú implementované; upozornenia a výmaz zostávajú otvorené. Externé fotografie sa neexportujú ani nemažú v YesDay. |
| Návštevnosť a predaj | Implementácia merania je pripravená, ale zber zostáva vypnutý. Chýba firemný PostHog EU účet, živé overenie, dashboard a právne nastavenie. Návrh merania a rozsahu: [MERANIE_PREDAJA.md](MERANIE_PREDAJA.md). Dôležité pred kampaňami, nepreukazuje právnu ani prevádzkovú pripravenosť. |
| Prevádzka | Komerčný hosting, DNS a skutočné doručovanie, monitoring, obnova zálohy. Aktuálne nastavenia poskytovateľských účtov neboli v tomto kroku overované ani menené. |
| Záverečná skúška | Stripe test objednávka → prístup → doklad → funkcie správneho balíka → refundácia; skutočné doručenie na vopred dohodnutú schránku. Neskôr boli osobitne schválené a poskytovateľom prijaté dve syntetické správy TEST na info.yesdaystudio@gmail.com; Diana následne potvrdila prijatie testovacieho e-mailu. Platba ani ďalšie reálne e-maily neboli vykonané. |

Schválené obchodné pravidlá ostávajú zachované: Essential/Signature = editor + technická pomoc; individuálna tvorba v Atelieri; web a odkaz na externý album 12 mesiacov po svadbe + 30 dní na súkromný export. Bezplatný presun svadby s prepočtom dostupnosti od nového dátumu je potvrdený. Zrušenie svadby, maximálny predstih a rozsah Atelieru ešte treba dohodnúť.

Prevádzkový dohľad bol doplnený: [PREVADZKOVY_DOHĽAD.md](PREVADZKOVY_DOHĽAD.md). Externé alarmovanie a kontrola prvého riadneho behu zostávajú otvorené.


## Aktualizácia 16. 12. 2026

- Prvý riadny denný beh monitoringu o 08:03 UTC (09:03 Bratislava) skončil succeeded. Po oprave a vyčistení vlastnej syntetickej SQL fixture sú všetky aktuálne prevádzkové počty problémov nulové. Externý alarm ešte nie je zapojený.
- Výmaz obsahu je pripravený a overený; globálne vypnutý a bez spätného zapojenia existujúcich projektov. Obnova skutočnej zálohy a konečné retencie zostávajú otvorené: [SERVICE_PURGE.md](SERVICE_PURGE.md), [OBNOVA_ZALOH.md](OBNOVA_ZALOH.md).
- Prihlásenie uprednostňuje inú aktívnu svadbu pred vyradenou. Vyradenú objednávku neskorý webhook nereaktivuje.
- API metadáta Vercel tímu potvrdili hostingový plán Hobby. Pred komerčným použitím treba prejsť na vhodný komerčný plán; zmena ani nákup sa nevykonali. Aktuálne Vercel Terms §4 obmedzujú Hobby na personal/non-commercial use: https://vercel.com/legal/terms. Parametre a cenu pri prípadnom nákupe znova overiť.
- Objednávkový formulár ešte nemá finálny schválený právny tok ani evidenciu verzií prijatých dokumentov. Nebol doplnený predčasný plošný súhlas so stratou práva na odstúpenie. Klasifikácia dlhodobej digitálnej služby/PDF/Atelieru a schválenie textov zostávajú otvorené.
