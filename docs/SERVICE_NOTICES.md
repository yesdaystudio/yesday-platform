# Upozornenia 30 a 7 dní pred skončením

Implementácia pripravená 15. 12. 2026; automatické odosielanie zostáva vypnuté. V produkčnom zozname nastavení nebol prítomný `SERVICE_NOTICES_ENABLED`. Existujú mená nastavení Resend a CRON_SECRET; ich prítomnosť nie je skúška doručenia ani DNS.

## Obsah správ

Obe správy uvádzajú posledný deň dostupnosti verejného webu aj posledný deň súkromného exportu. Obsahujú prihlásením chránený odkaz na klientsku zónu bez resetovacích či osobných pozvánkových tokenov a kontakt podpory. Rozlišujú externý fotografický album, ktorý sa v YesDay nemaže ani nezálohuje. Nesľubujú zatiaľ neimplementovaný fyzický výmaz. Testy používajú adresy example.invalid a falošného odosielateľa.

## Deduplikácia a presun svadby

- Trvalý záznam je jedinečný pre projekt, druh upozornenia a posledný deň dostupnosti. Presun späť na predchádzajúci termín neobnoví už prijatú správu.
- Atómový claim zamkne projekt a úlohu v rovnakom poradí ako presun termínu; kontroluje aktuálnu revíziu, aktívne zaplatenie, explicitné zapojenie projektu, cieľovú adresu a čas.
- Počas 10-minútovej lease sa zmena dátumu, stavu služby alebo adresy odmietne s požiadavkou skúsiť zmenu neskôr. Pred každým odoslaním sa claim znova overí.
- Už existujúce projekty nie sú spätne zapojené; nové projekty majú `service_notices_enabled=true`. Stripe test projekty a onboarding so `test_mode=true` sú vynechané aj pri zapnutej globálnej automatizácii.
- V rámci jedného behu sú najviac tri pokusy s identickým payloadom a idempotency kľúčom. Jeden provider request má limit 10 sekúnd. Worker prestane začínať ďalšie úlohy po 20 sekundách. Pád po odoslaní nezaručuje uloženie prijatia: starý processing ide na ručnú kontrolu, neposiela sa znovu nasledujúci deň.
- Stav `accepted` znamená prijatie poskytovateľom, nie doručenie do schránky.

## Cron a aktivácia

Pripravené do existujúceho denného chráneného cronu `/api/cron/accommodation-reminders` po ubytovacích pripomienkach; nepribudol ďalší Vercel cron. Spracúva sa len uplynulých 24 hodín. V lete môže denný cron o 08:00 UTC poslať správu o 10:00 Bratislava namiesto plánovaných 09:00; dátum je rovnaký. Zmeškané staršie upozornenia sa nesmú odoslať hromadne po aktivácii. Monitoring zmeškaných úloh a kapacitná skúška spoločného 60-sekundového cronu pred aktiváciou zostávajú otvorené.

Aktivovať až po kontrolovanom doručení oboch správ na dohodnutú schránku a overení monitoringu/DNS. Treba nastaviť `SERVICE_NOTICES_ENABLED=true` a vedome rozhodnúť o existujúcich projektoch; neprepínať ich hromadne bez overenia. V tomto kroku sa žiadny e-mail neposlal a žiadny projekt nebol spätne prihlásený.

## Overenie

125 lokálnych testov vrátane vypnutej konfigurácie, odmietnutého claimu, opakovania, neistého výsledku, straty oprávnenia a chyby evidencie. Produkčný build prešiel. Dvadsať SQL kontrol v transakcii s rollbackom: deduplikácia, test/disabled projekty, stará revízia, presun späť, zámok počas odosielania, expirovaná lease a oprávnenia.

Zdroj k obmedzenému 24-hodinovému oknu idempotency u poskytovateľa: https://resend.com/docs/dashboard/emails/idempotency-keys. Preto dlhodobú deduplikáciu drží YesDay a neisté prípady neopakuje automaticky po uplynutí tohto okna.

Fyzický výmaz, retencia v zálohách, právne schválenie dokumentov, fakturácia a predajná analytika zostávajú samostatné kroky. Predaj sa týmto neotvára.
