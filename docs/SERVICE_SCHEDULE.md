# Automatický prepočet dostupnosti po presune svadby

Nasadené 15. 12. 2026. Migrácia `20261215000000_recalculate_service_schedule.sql`. Toto je dokončený prepočet/plán, nie hotová automatizácia všetkých krokov ukončenia služby.

## Presný výpočet

- Verejná dostupnosť do konca dňa 12 kalendárnych mesiacov po svadbe, Europe/Bratislava. Napr. 18. 9. 2027 → do 18. 9. 2028 vrátane.
- Pri 29. 2. v nepriestupnom nasledujúcom roku sa použije 28. 2.
- Upozornenia sú naplánované na dátumy 30 a 7 dní pred posledným dňom dostupnosti o 09:00 lokálneho času.
- Exportná lehota končí 30 kalendárnych dní po poslednom dni verejnej dostupnosti vrátane. Nasledujúci deň o 00:00 lokálneho času je jej exkluzívna hranica.
- Ukladajú sa občianske dátumy aj presné timestampy hraníc. Zmena letného času nemení počet kalendárnych dní.
- Chýbajúci dátum znamená neurčenú lehotu a žiadne plánované udalosti. Nevytvára sa náhradný dátum pre automatický výmaz.

## Čo sa deje pri uložení

Trigger v rovnakej databázovej transakcii prepočíta `service_available_until`, `service_notice_30_on`, `service_notice_7_on`, `service_export_until`, `service_ends_at` a `service_export_ends_at`. Zvýši `service_schedule_revision`, uloží zmenu bez textov či údajov hostí do histórie a nahradí štyri plánované udalosti. Staré udalosti sú `superseded`, nevymazávajú sa z histórie.

Nezmenený dátum ani uloženie iných údajov nemení revíziu a nevytvára duplicity. Zmena späť na pôvodný dátum vytvorí novú revíziu; neobnoví staré úlohy. Vymazanie dátumu zneplatní všetky čakajúce udalosti a zruší odvodené hranice.

Klient smie meniť dátum svojej svadby, nie odvodené termíny/revíziu ani pracovnú frontu. História je čitateľná len vlastníkom príslušného projektu. Fronta je serverová. Verejné dátové allowlisty neboli rozšírené.

Editor zobrazuje pred uložením náhľad z rovnakých kalendárnych pravidiel. Po uložení načíta kanonický riadok z databázy; neprekrýva odvodené dátumy optimistickým starým objektom. Zobrazenie galérie rešpektuje balík. Odstránené bolo aj ladenie zapisujúce celý obsah uloženého formulára do konzoly.

## Úlohy a bezpečné nadviazanie ďalšej automatizácie

`project_service_schedule_tasks` obsahuje dátumový plán druhov `notice_30`, `notice_7`, `public_end`, `export_end`. **Žiadny worker tieto udalosti zatiaľ nevykonáva.** Existujúci ubytovací cron nebol prepojený s touto frontou a nie je to odosielateľ upozornení na koniec služby.

Serverová funkcia `is_current_project_service_task(id, now)` odmieta neaktuálnu revíziu, superseded úlohu, budúci termín, chýbajúci dátum, nezaplatený alebo neaktívny projekt. Staré cache ID ani ručné označenie starej úlohy ako pending neobíde revíziu. Funkcia je kontrola plánu, nie atómový claim či zámok na vykonanie externého efektu.

Pred zapojením workeru ešte treba:

- trvalé evidovanie odoslania a retry, deduplikácia už prijatých správ aj pri zmene termínu späť;
- atomický claim/serializácia s presunom svadby a opätovné overenie aktuálnej verzie pri vykonaní; samotný skorší bool výsledok nestačí ako oprávnenie na neskorší výmaz;
- spoločné vynucovanie dostupnosti na všetkých verejných a zapisovacích vstupoch, súkromný export, fyzický výmaz storage a správny retenčný rozsah;
- riadená aktivácia nad existujúcimi projektmi; backfill metadát sám osebe neautorizuje okamžité vykonanie historicky zmeškaných úloh;
- samostatná skúška doručenia a výmazu na syntetických projektoch.

## Overenie

105 lokálnych automatických testov prešlo, produkčný build prešiel. Nové dátumové scenáre zahŕňajú priestupný rok, konce mesiacov, prechod roka, neplatné dátumy a nezávislosť od časovej zóny hosta.

Pred migráciou prešla celá nová schéma v transakcii s rollbackom. Po nasadení prešlo 29 databázových kontrol so syntetickými projektmi a úplným rollbackom: skutočné owner uloženie, obojstranná izolácia, zákaz zmeny odvodených stĺpcov, história, letné/zimné časové hranice, staré úlohy, opakovaný dátum, chýbajúci dátum a platený/aktívny stav. Žiadne Auth API e-maily, platby, uzatvorenie webov ani výmaz obsahu sa nevykonali.

V Safari bol overený aj náhľad v editore: svadba 29. 2. 2028 → dostupnosť 28. 2. 2029, upozornenia 29. 1./21. 2. 2029 a export do 30. 3. 2029. Pri ručnej zmene mesiaca na 29. 3. 2028 sa bez obnovenia stránky prepočítali dostupnosť na 29. 3. 2029, upozornenia na 27. 2./22. 3. 2029 a export na 28. 4. 2029.

## Nadväzujúca implementácia 15. 12. 2026

Vynucovanie verejnej a súkromnej lehoty, databázové obmedzenia a export sú opísané v [SERVICE_ACCESS.md](SERVICE_ACCESS.md). Uvedená fronta stále neodosiela upozornenia a nemaže údaje. Nové galérie sú odkazy na externé albumy, nie uložené fotografie.

Pripravený odosielateľ upozornení a deduplikácia sú v [SERVICE_NOTICES.md](SERVICE_NOTICES.md); globálne odosielanie zostáva vypnuté do prevádzkovej skúšky.
