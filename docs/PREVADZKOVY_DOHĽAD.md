# Prevádzkový dohľad

Denný cron má trvalý záznam začiatku, výsledku a konca. Ukladá iba technické počty, nie mená, adresy, telá e-mailov, tokeny alebo raw chyby. Záznamy sa čistia po 30 dňoch. Nepoužíva sa to ako náhrada záloh.

Príkaz beží iba s existujúcim CRON_SECRET. Bez možnosti zapísať začiatok sa e-mailové úlohy nespustia. Zlyhanie jednej úlohy nezabráni pokusu o druhú nezávislú úlohu. Chyba odosielania, prípad na ručnú kontrolu alebo chyba záznamu vracia 503; nezamieňať to s potvrdením doručenia správy.

Chránený GET `/api/internal/health` poskytuje iba súhrnné počty: chýbajúci beh, denná úloha staršia než 36 hodín, rozpracovaný beh starší než 15 minút, problém sprístupnenia objednávky a ubytovacích správ. Pri zapnutých servisných upozorneniach sleduje aj prípady na kontrolu a zmeškané upozornenia. Vypnuté upozornenia sú výslovne označené, nie prezentované ako aktívna funkcia. Verejné a bežné klientské prístupy prehľad nečítajú.

Prvý riadny denný beh sa ešte musí skontrolovať. Živý cron nebol ručne spustený: skúška dvoch servisných správ neoprávňuje posielať ďalšie existujúce ubytovacie e-maily. Externé upozorňovanie obsluhe a sledovanie výpadku celého hostingu ešte nie sú nakonfigurované. Samotný endpoint neposiela alarm Dianе.

Overenie: 131 lokálnych automatických testov a produkčný build prešli. Sedem databázových kontrol v rollback transakcii overilo históriu, prerušený beh, čistenie technických záznamov a zákaz prístupu klientov. Migrácia `20261215000400_maintenance_monitoring.sql`.

## Overenie 16. 12. 2026

Prvý riadny beh prešiel o 08:03 UTC, trval približne 2,5 s. Zistená stará syntetická skúšobná úloha bola dohľadaná, bezpečne vyčistená a jej test opravený; následný prehľad nemá žiadne aktívne upozornenie. To nenahrádza externé alarmovanie. Nový výmazový worker je v dennom orchestrátore pripravený, ale oboma globálnymi bránami stále vypnutý.
