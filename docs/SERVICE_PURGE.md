# Bezpečný výmaz svadobného obsahu

Pripravené 16. 12. 2026. **Ostré mazanie zostáva vypnuté.** Skúšky obsahovali iba syntetické dáta a rollback. Nie je tým potvrdená obnova zo skutočnej zálohy ani konečná právna retencia všetkých druhov údajov.

## Podmienky vykonania

- Aplikačné `SERVICE_PURGE_ENABLED=true` a samostatné databázové `service_retention_settings.content_purge_enabled=true`.
- V databáze musí byť aj `restore_verified_at`, vyplnené až po skutočnej kontrole obnovy. Migrácia ho necháva prázdne.
- Výslovné zapojenie projektu `service_purge_enabled`. Existujúce projekty sa spätne nezapájajú; nové majú technickú predvoľbu true, stále však podliehajú obom globálnym bránam.
- Zhodná aktuálna revízia a presná uložená hranica exportu. Dátum svadby aj hranica musia existovať a export musí byť skončený. Starý identifikátor či opätovný beh nestačia.
- Žiadny právny hold, nejasný stav služby, testovacia/neoverená objednávka, rozpracovaný onboarding ani odosielanie. Prijaté upozornenia 30 aj 7 dní sa musia vzťahovať na aktuálny koniec dostupnosti.
- Historická fotografia alebo objekt v pôvodnom galériovom úložisku zastaví postup na ručnú kontrolu. Funkcia nikdy nemaže Storage metadáta namiesto skutočných súborov. Nové externé albumy sa u poskytovateľa nemažú a ich URL sa nijako nenačítava.

Zablokovaný prípad sa eviduje na kontrolu; nesmie sa obísť označením fiktívneho upozornenia za doručené alebo vymyslenou zmenou dátumu svadby. Obsluha vyrieši príčinu, prípadný oprávnený export a právny hold individuálne.

## Čo sa odstráni v jednej transakcii

Texty webu a menu, program, RSVP vrátane kontaktov a alergií, ubytovanie a jeho správy, osobné pozvánky/tokeny, staršia tabuľka skupín hostí, nastavenie/odkaz galérie, dátumová história a plánované úlohy. Projektový riadok sa minimalizuje: mená, miesta, termíny, kontakt, vzhľad a pripomienky sa odstránia/resetujú. Starý osobný slug sa nahradí náhodnou vyradenou adresou.

Pracovné záznamy onboardingu stratia mená, kontakt, pôvodnú adresu, chyby a zašifrovaný prístupový obsah. Zachované zostávajú identita objednávky, balík, väzba na účet/projekt a technická evidencia dokončenia. Účet sa nemaže; môže mať ďalšiu aktívnu svadbu. Prihlásenie uprednostní aktívnu svadbu pred vyradenou.

Platobná referencia a minimálna auditná evidencia sa nemažú spolu so svadobným obsahom. Nejde o úplný výmaz všetkých osobných údajov zákazníka u všetkých poskytovateľov. Účtovné doklady, účet, právne nároky, Stripe/Resend logy a provider zálohy majú osobitné, zatiaľ nedokončené retenčné pravidlá.

## Ochrana pred návratom údajov

- Pri chybe sa vrátia všetky čiastkové zmeny vrátane detských záznamov a zmeny adresy. Opakovanie už dokončený obsah nemaže znovu.
- Hashová rezervácia starej adresy zabráni tomu, aby pôvodný QR otvoril svadbu iného páru. Nová objednávka s touto adresou dostane príponu. Rezervácia nemá priradené meno ani projekt.
- Minimálny záznam vyradenej objednávky zastaví oneskorený webhook pred vytváraním identity či obsahu. Starý checkout sa zobrazí ako ukončený; nevráti súkromné údaje ani nespustí welcome e-mail.
- Príznak `service_purged_at` trvalo uzatvára verejné aj klientské prístupy, aj keby niekto omylom zmenil stav projektu.
- Výmaz zamyká pracovné záznamy a projekt v rovnakom poradí ako onboarding. Zmena svadby a výmaz sa nemôžu súčasne oprieť o starú revíziu.
- Neistý sieťový výsledok ide na kontrolu. Záznam chyby nikdy neprepíše dokončený tombstone.

Denný worker začne najviac desať kandidátov a prestane začínať ďalšie po 15 sekundách. Pred aktiváciou treba overiť kapacitu spoločného cronu; prerušenej úlohe zostane diagnostika a atómová DB operácia sa buď dokončí, alebo vráti späť. Prevádzkový prehľad rozlišuje vypnuté mazanie, pozastavené projekty a prípady na kontrolu.

## Pred prvým ostrým výmazom

Vykonať [skúšku obnovy](OBNOVA_ZALOH.md), schváliť retencie minimálnych záznamov a postup sporov, overiť nezávislé alarmovanie. Až potom výslovne zapnúť aplikačnú aj databázovú bránu a rozhodnúť o historických projektoch. Toto nasadenie brány nezapína.

## Overenie

154 automatických testov a produkčný build prešli. Tridsaťjeden SQL kontrol v rollback transakcii overilo globálne brány, budúci termín, revíziu, právny hold, chýbajúce upozornenia, rozpracovaný onboarding, historické Storage objekty, neskorú chybu, zachovanie druhého projektu a účtu, odstránenie citlivých kópií, starý QR a oneskorenú platbu. Tridsaťdva pôvodných SQL kontrol sprístupnenia objednávok následne prešlo s novou migráciou.

Pri jednej predchádzajúcej regresnej skúške chýbal vonkajší BEGIN/ROLLBACK. Zostali štyri syntetické úlohy, tri skúšobné projekty a dva SQL účty example.invalid. Dňa 16. 12. boli po overení presnej identity a neprítomnosti iných údajov odstránené iba tieto fixture. Zákaznícke údaje ani skutočné platby/e-maily skúška nevytvárala. Súbor testu je opravený, nový kontrolný test overuje hranice všetkých SQL fixture a generátor odmietne neuzavretý test. Následná skúška potvrdila nula zvyškov aj pomocných triggerov.

Migrácia `20261215000600_safe_wedding_content_purge.sql` bola nasadená 16. 12. 2026; následná kontrola potvrdila vypnutú databázovú bránu, prázdny dátum overenia obnovy, nula zapojených projektov, nula výmazov a nula auditných záznamov. SQL testy pripraviť cez `node scripts/prepare-rollback-sql.mjs migration.sql test.sql > /tmp/validation.sql`; generátor sám databázu neotvára; pripravené SQL sa vykoná až následným samostatným krokom.
