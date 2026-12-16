# Ukončenie služby a uchovávanie — pracovný stav 16. 12. 2026

Obchodné pravidlá nižšie schválila Diana. Dokument je interný podklad pre právnu kontrolu; nesmie sa zverejniť ako hotová zmluva, kým nebudú dokončené otvorené procesy a retencie.

## Dohodnuté pravidlá

1. Svadobný web a jeho odkaz na externý album sú dostupné 12 mesiacov po svadbe. Dostupnosť fotografií v externom albume riadi pár a jeho poskytovateľ.
2. Upozornenia pred skončením: 30 a 7 dní.
3. Po skončení verejného webu nasleduje 30 dní súkromného prístupu iba na čítanie/export.
4. Potom sa odstráni svadobný obsah. Účet, platobné referencie a potrebná minimálna evidencia majú samostatné retenčné pravidlá.
5. Presun svadby je bez príplatku; dátumy sa prepočítajú od nového termínu. Nebol schválený poplatok ani limit počtu presunov. Maximálny predstih nákupu a zrušenie svadby zostávajú otvorené obchodné body.

Termín zahŕňa celý posledný deň v Europe/Bratislava. Dvanásť mesiacov je kalendárny rok; 29. február sa v nepriestupnom roku zmení na 28. februára. Chýbajúci dátum nesmie vytvoriť náhradnú lehotu na výmaz.

## Čo už funguje a čo čaká na aktiváciu

| Proces | Stav |
| --- | --- |
| Výpočet a verzovanie dátumov | Nasadené; databázový trigger, história a editor. |
| Skončenie verejného prístupu a zápisov | Nasadené pre web, oba RSVP, osobné pozvánky, galériu a klientské zápisy. |
| Súkromný export | Nasadené počas 30 dní: TXT/JSON s textami a programom, PDF tlačoviny a CSV prehľady hostí. |
| Upozornenia | Pripravené, testovací e-mail prijatý; automatické rozosielanie ešte vypnuté do dokončenia prevádzkovej aktivácie. |
| Výmaz obsahu | Implementovaný a otestovaný na syntetických údajoch; vypnutý aplikačnou aj databázovou bránou. Chýba skutočná skúška obnovy a potvrdenie retencií. |
| Zálohy a návrat vymazaných údajov po obnove | Postup pripravený, skutočná obnova a nezávislá evidencia výmazov ešte neoverené. |

## Rozsah exportu a výmazu

Samostatný funkčný offline svadobný web nie je požadovanou funkciou. Fotografie sú vo vlastnom albume páru, YesDay ich neukladá, neexportuje ani nemaže. Kontakty a alergie sa do CSV pridajú iba po výbere vlastníkom; skoršia retencia údajov hostí sa musí posúdiť samostatne.

Výmaz zahŕňa texty, program, RSVP, ubytovanie a správy, osobné pozvánky/tokeny, staršie skupiny hostí, odkaz na album a pracovné kópie údajov. Projekt a onboarding sa minimalizujú. Uchovanie minimálnej účtovnej/prevádzkovej evidencie nie je plošným súhlasom uchovávať celú svadbu.

Staré adresy sa rezervujú v hashovej forme, aby pôvodný QR neotváral cudziu svadbu. Neskoré potvrdenie starej platby nesmie znovu vytvoriť vymazaný obsah alebo poslať prístup. Iný aktívny projekt toho istého účtu zostáva použiteľný. Chyba v čiastkovom kroku vracia celú databázovú transakciu späť.

## Čo ešte uzavrieť pred publikovaním

Skutočnú obnovu, provider zálohy/logy, nezávislú výmazovú evidenciu, retenciu účtu a platobných záznamov, skoršiu retenciu RSVP a zdravotných údajov, spory a právne holdy. Dvanásť mesiacov dostupnosti nie je univerzálny právny základ pre uchovanie všetkých údajov hostí po celý rok.

Historický alebo nejasný projekt sa automaticky nezapája. Pri chýbajúcich upozorneniach, rozpracovanom odosielaní alebo historickom súbore sa výmaz zastaví na kontrolu; nič sa nemaže iba podľa zastaraného ID úlohy.

Technické podklady: [SERVICE_SCHEDULE.md](../SERVICE_SCHEDULE.md), [SERVICE_ACCESS.md](../SERVICE_ACCESS.md), [SERVICE_NOTICES.md](../SERVICE_NOTICES.md), [SERVICE_PURGE.md](../SERVICE_PURGE.md), [OBNOVA_ZALOH.md](../OBNOVA_ZALOH.md).
