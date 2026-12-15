# YesDay → iDoklad — príprava prepojenia

Stav 15. 12. 2026. **iDoklad zvolila Diana. Integrácia ešte nie je implementovaná ani aktivovaná.** Firma ZWICK s. r. o., IČO 58034722. Odpoveď o účtovníkovi čaká na manžela. Táto príprava neurčuje sadzbu DPH ani nezakladá poskytovateľský účet.

## Overené u poskytovateľa

- Vlastné externé systémy je možné pripájať cez iDoklad API. Aktuálna integračná verzia je v3; nestavať na ukončenej v2.
- Podľa slovenského cenníka je API v balíku Prémiové: 75 000 požiadaviek mesačne. Mesačné predplatné je 13,90 € bez DPH; pri ročnom predplatnom uvedený ekvivalent 11,60 €/mesiac bez DPH. Nákup ani upgrade nie sú vykonané. Overiť, aký balík má konkrétna firma, a či nejde o skúšobné obdobie.
- Oficiálna podpora uvádza nastavenie API v Nastavenia → Aplikácie → API. Prístupové údaje nepatria do chatu, repozitára ani klientského JavaScriptu. Ak sa bude nastavovať prístup, použiť serverové prostredie a overiť správnu firemnú agendu.

Zdroje overené 15. 12. 2026:
- https://www.idoklad.sk/cennik/
- https://developer.idoklad.cz/
- https://api.idoklad.cz/Help/v3/cs/
- https://www.idoklad.cz/podpora/nastaveni-aplikace-idoklad
- https://www.idoklad.cz/blog/blizi-se-ukonceni-idoklad-api-v2-zkontrolujte-sve-integrace

## Navrhovaný výsledok pre zákazníka

1. Zákazník skontroluje balík, konečnú cenu a doplní schválené fakturačné údaje.
2. Stripe potvrdí skutočne úspešnú platbu. Zdrojom je serverovo overený stav, nie návšteva ďakovnej stránky.
3. Samostatná evidovaná fakturačná úloha pripraví príslušný doklad v iDoklade podľa schváleného účtovného postupu; zaznamená úhradu a doručenie.
4. Zákazník dostane doklad a vie sa k nemu znova dostať. Pri výpadku fakturácie sa platba neopakuje a vytvorenie projektu nesmie spôsobiť stratu fakturačnej úlohy.

Konkrétny druh dokladu a moment jeho vystavenia ešte určí účtovný postup pre službu poskytovanú aj po zaplatení. Nezamieňať potvrdenie objednávky, Stripe potvrdenie platby, zálohový doklad a konečnú faktúru. Nespúšťať paralelne dve nezávislé fakturácie Stripe a iDoklad k tej istej dodávke.

## Čo zistiť pred implementáciou a aktiváciou

- Existujúci účet/agendu ZWICK a predplatné s API; správny vlastník a oprávnenia.
- Overené firemné a daňové údaje. Nesprávne odhadnutý režim DPH nepoužiť ako dočasný produkčný predvolený stav.
- Číselný rad, dátumy plnenia/prijatia platby, položky Essential/Signature/Atelier a konečné ceny; rozsah fakturačných údajov zákazníka.
- Spôsob evidencie Stripe úhrad a poplatkov. Fakturovaná hrubá suma nie je čistá výplata po odpočítaní poplatkov.
- Rušenie, úplná/čiastočná refundácia a opravné doklady; nadväznosť na dostupnosť služby.
- Poskytovateľský testovací postup alebo samostatná syntetická skúšobná agenda. Žiadne fiktívne doklady do ostrej evidencie ani reálne e-maily bez osobitnej dohody.

## Technické akceptačné podmienky

- Kanonický kľúč objednávky je Stripe Checkout Session ID; opakovaný webhook ani súbeh návratovej stránky nevytvoria druhý doklad.
- Vlastná trvalá evidencia krokov (pripravené/vytvorené/uhradené/odoslané/chyba), referencie na vzdialený doklad a bezpečný opakovaný pokus. Overiť, ktoré mechanizmy párovania a prevencie duplicít poskytuje konkrétna API v3.
- Pri časovom limite po vytvorení dokladu najprv zistiť výsledok pred ďalším vytvorením. Ak výsledok nemožno spoľahlivo určiť, zaradiť prípad na kontrolu namiesto slepého druhého POST.
- Fakturačná chyba nesmie byť skrytá tým, že onboarding je už completed. Upozornenie obsluhe a náprava nesmú klienta viesť k novej platbe.
- Do iDokladu posielať len potrebné údaje kupujúceho, položky a platobné referencie; žiadne RSVP hostí, alergie, galériu či prihlasovacie odkazy.
- Dátumy spracovať správne pre Europe/Bratislava a formát API; nenechať UTC posun zmeniť kalendárny deň dokladu.
- Preskúšať nového a existujúceho odberateľa, neúspešnú platbu, opakovaný event, výpadok/limit API, neistý výsledok požiadavky, doručenie a opravnú fakturáciu. Výsledný doklad skontroluje účtovník pred aktiváciou.

## Aktuálny kód

`lib/checkoutApi.mjs` vytvára Stripe checkout. `lib/stripeOnboardingApi.mjs` overuje zaplatenie a spúšťa prípravu projektu. V kóde sa zatiaľ nenachádza iDoklad klient ani fakturačná evidencia. Verejný predaj zostáva zatvorený; tento dokument nie je implementovaná automatická fakturácia.
