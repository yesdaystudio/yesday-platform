# Ochrana osobných údajov — zákazníci a svadobní hostia

**NÁVRH — NEPUBLIKOVAŤ. Pracovná aktualizácia 15. 12. 2026.** Neuzavreté roly, základy a lehoty v tomto návrhu musia byť vyriešené pred použitím.

## Kto spracúva údaje

Poskytovateľ YesDay: ZWICK s. r. o., IČO 58034722, sídlo [DOPLNIŤ po overení úradného výpisu]. Kontakt pre ochranu údajov: info.yesdaystudio@gmail.com. Pri účte, objednávke, účtovníctve a vlastnej bezpečnostnej prevádzke určuje poskytovateľ účely spracúvania.

Pri údajoch svadobných hostí treba [POSÚDIŤ rolu páru a YesDay a podľa výsledku doplniť zodpovedný subjekt a prípadné sprostredkovateľské podmienky]. Súkromná svadba neznamená, že podnikateľský poskytovateľ automaticky nepodlieha pravidlám ochrany údajov. Na svadobnom webe bude uvedený aj kontakt organizátora [DOPLNIŤ bezpečný spôsob kontaktu bez automatického verejného zobrazenia súkromného e-mailu].

## Aké údaje a prečo

| Oblasť | Údaje | Účel a navrhovaný základ na overenie |
| --- | --- | --- |
| Účet a objednávka | E-mail, identifikácia klienta/projektu, balík, stav a identifikátory platby | Poskytnutie objednanej služby; plnenie zmluvy. |
| Fakturácia | Údaje na doklade, platba a refundácia | Splnenie účtovných a daňových povinností; konkrétny rozsah potvrdí účtovník. |
| Podpora | Kontakt, obsah požiadavky, potrebná komunikácia | Riešenie služby, prípadne oprávnený záujem na vybavení požiadavky alebo ochrane nárokov; rozlíšiť podľa situácie. |
| Verejný svadobný web | Zvolené mená, dátum, miesta, program, texty a zverejnené fotografie | Zverejnenie obsahu zvoleného párom. Právny základ a oprávnenia k údajom ďalších ľudí osobitne overiť. |
| RSVP a ubytovanie | Mená dospelých/detí, účasť, strava, podľa funkcie kontakt, doprava a ubytovanie | Organizácia svadby a komunikácia s hosťom; konkrétny základ určiť po posúdení rolí. Nie automaticky zmluva medzi hosťom a YesDay. |
| Bezpečnosť | Prevádzkové záznamy, technické identifikátory, odtlačky pre ochranu formulárov | Oprávnený záujem na ochrane služby; zdokumentovať nevyhnutnosť, primeranosť a vyváženie práv. |

Údaje poskytuje zákazník alebo hosť vo formulári, prípadne ich zadá organizátor či iný člen domácnosti. Pri údajoch získaných nepriamo [DOPLNIŤ primeraný spôsob informovania dotknutej osoby]. Neuvádzajte údaje o iných dospelých bez toho, aby vedeli, komu a na aký účel sa poskytujú.

### Alergie a zdravotné údaje — blokujúci bod

Informácia o alergii môže byť údajom o zdraví. Pred spustením [POSÚDIŤ a implementovať podmienku spracúvania osobitnej kategórie, právny základ, dobrovoľnosť, obmedzenie prístupu a skoršie vymazanie]. Všeobecné potvrdenie prečítania GDPR nie je riešením. Ak sa zvolí výslovný súhlas, musí byť osobitný, preukázateľný a odvolateľný; jeden hosť nemá automatické oprávnenie udeliť ho za iného dospelého. Alternatívou je nezbierať zdravotné údaje cez platformu a riešiť potreby priamo s organizátorom. **Tento návrh nezavádza súhlas ani nevyriešil existujúce pole alergií.**

## Kto údaje uvidí

Odpovede hostí sprístupňujeme príslušnému majiteľovi projektu a oprávneným pracovníkom v potrebnom rozsahu. Verejný web obsahuje zverejnený obsah, nie zoznam RSVP ani platobné údaje. YesDay uchováva odkaz na externý album, jeho názov a sprievodný text. Fotografie externého albumu do YesDay nenahrávame. Po otvorení odkazu návštevník prechádza k poskytovateľovi albumu; dostupnosť a zdieľanie nastavuje pár.

Dodávatelia technicky zabezpečujú hosting (Vercel), účty/databázu/úložisko (Supabase), platby (Stripe) a transakčné e-maily (Resend). [DOPLNIŤ konkrétne zmluvné subjekty, ich roly, DPA, krajiny spracúvania a prípadné právne záruky prenosov mimo EHP.] Umiestnenie hlavnej databázy v EÚ samo osebe nepreukazuje neprítomnosť ďalších prenosov. Bežné kartové údaje sa zadávajú do platobného rozhrania Stripe.

## Ako dlho údaje zostávajú

Dostupnosť webu a odkazu na externý album má trvať 12 mesiacov po svadbe. To nie je univerzálna lehota uchovávania všetkých údajov. Pred zverejnením doplniť a technicky zaviesť:

| Skupina | Otvorená lehota/pravidlo |
| --- | --- |
| Obsah projektu a fotky | [DOPLNIŤ export, ukončenie, výmaz z databázy aj storage a záloh.] |
| RSVP, kontakty, ubytovanie | [DOPLNIŤ nevyhnutnú dobu; neposúvať automaticky na celých 12 mesiacov.] |
| Zdravotné údaje | [DOPLNIŤ osobitnú krátku dobu alebo zber odstrániť.] |
| Účet a podpora | [DOPLNIŤ koniec účtu, riešenie požiadaviek a oprávnené nároky.] |
| Účtovné doklady | [DOPLNIŤ zákonné lehoty podľa typu dokladu s účtovníkom.] |
| Provider logy a zálohy | [DOPLNIŤ skutočné nastavenia a cyklus výmazu u dodávateľov.] |

Pomocné limity formulárov používajú HMAC odtlačky namiesto surových identifikátorov. Počítadlá expirujú po časovom okne, záznamy opakovaných operácií po 48 hodinách; fyzické čistenie prebieha pri požiadavkách a dennou úlohou, nie nevyhnutne presne v okamihu expirácie. To nenahrádza retenčné pravidlá ostatných záznamov.

## Vaše možnosti a práva

Podľa okolností môžete žiadať prístup, opravu, vymazanie, obmedzenie či prenosnosť, namietať voči spracúvaniu založenému na oprávnenom záujme a odvolať súhlas. Nie každé právo sa uplatní na každý účel; zákonné uchovanie dokladov môže pokračovať. Žiadosť pošlite na [DOPLNIŤ]. Totožnosť overíme primerane, bez zbytočného získavania ďalších údajov. Môžete podať sťažnosť Úradu na ochranu osobných údajov SR: https://dataprotection.gov.sk/.

[DOPLNIŤ presné informácie o povinných a dobrovoľných poliach, dôsledkoch neposkytnutia a prípadnom automatizovanom rozhodovaní po overení celého procesu. Dátum účinnosti doplniť až po revízii.]

## Pripravené meranie predaja – neaktivované

Navrhnutý PostHog EU: po voliteľnom súhlase pseudonymný identifikátor, obmedzené udalosti predajného webu/ukážok a serverovo overených nákupov. Žiadne mená, kontakty, obsah formulárov, údaje hostí, úplné URL ani klientska IP sa do analytického payloadu neposielajú. Nie je zapnutý replay ani profily osôb. Technická platnosť súhlasu a prvostranných väzieb je 180 dní. Pred aktiváciou právne posúdiť lehotu, DPA, provider retenciu, prípadné prenosy a práva; samotná EU inštancia tieto povinnosti nerieši. Implementácia a otvorené body: [MERANIE_PREDAJA.md](../MERANIE_PREDAJA.md).
