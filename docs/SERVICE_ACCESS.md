# Vynucovanie lehoty a súkromný export

Implementácia 15. 12. 2026. Toto nie je odosielateľ upozornení ani automatický výmaz.

## Správanie

- Do exkluzívnej hranice `service_ends_at` funguje zaplatený aktívny web a jeho zápisy.
- Od tejto hranice sa verejný web, všeobecné RSVP, osobné pozvánky a fotogaléria už nesprístupnia. Starý otvorený formulár nemôže uložiť RSVP ani zmeniť galériu; kontrolu majú aj databázové triggery.
- Počas nasledujúcich 30 kalendárnych dní má vlastník súkromný režim na čítanie: čitateľný TXT s textami a programom, voliteľný JSON s nastaveniami vzhľadu a odkazom na externý album; prehľady hostí v CSV; existujúce tlačoviny v PDF. Kontakty a alergie sa do CSV pridajú iba po výbere vlastníkom. Export nie je funkčný offline web ani export externých fotografií.
- Po `service_export_ends_at` server súkromný export odmietne a RLS skryje obsah, program, hostí, ubytovanie, osobné pozvánky aj históriu ubytovacích správ. Vlastník stále vidí svoj projektový riadok a informáciu o skončení služby. Údaje sa tým fyzicky nemažú.
- Bez dátumu svadby nevzniká náhradný termín ukončenia/výmazu. Po uplynutí verejnej lehoty vlastník nemôže sám obnoviť službu presunom dátumu; prípadnú opravu rieši podpora serverovou cestou.
- Presun svadby počas aktívnej služby zostáva bez poplatku a prepočíta obe hranice. Dátumy a serverové lehoty sa nepreberajú z prehliadača.

## Ochrana

Restriktívne databázové pravidlá dopĺňajú vlastnícke pravidlá; nezvyšujú oprávnenia. Vynucujú čítanie do exportnej hranice a zápis do verejnej hranice aj cez priame klientské REST požiadavky. Funkcia vlastníckeho prístupu overuje `auth.uid()`, zaplatenie, aktívny stav a čas. Anonymný používateľ ju nemôže volať.

Serverové triggery na RSVP a nastaveniach galérie pri zápise uzamknú príslušný projekt proti súčasnému presunu dátumu. Ručné odosielanie ubytovacích e-mailov a výber projektov pre existujúci pripomienkový cron kontrolujú dostupnosť. Tieto zmeny neposielajú žiadne nové automatické e-maily.

API `/api/archive/[slug]` vyžaduje bearer prihlásenie a zhodu vlastníka, používa explicitné zoznamy polí, pred odpoveďou opakuje kontrolu aktuálnej lehoty a má `private, no-store`. Žiadne Stripe referencie, osobné pozvánkové tokeny ani interné poznámky nie sú súčasťou exportného súboru.

## Overenie a nasadenie

119 lokálnych automatických testov prešlo vrátane presnej hranice polnoci, exportného okna, chýbajúcich termínov, cudzích vlastníkov, zmeny oprávnenia počas exportu a whitelistu polí. Produkčný build prešiel.

24 databázových kontrol migrácie prešlo v transakcii s úplným rollbackom. Overili aktívnu editáciu, exportné čítanie, blokovanie zápisov a obnovy dátumom, serverové RSVP/galériu, skrytie po skončení exportu a zachovanie dát. Pred nasadením súhrnná kontrola našla nula už expirovaných aktívnych zaplatených projektov; päť aktívnych zaplatených projektov nemá dátum. Nie je tým potvrdené, že ide o zákazníkov ani o platné účtovné záznamy.

Migrácia `20261215000200_enforce_service_access.sql` bola nasadená. Automatické pripomienky 30/7 dní, bezpečný fyzický výmaz a obnova záloh ostávajú samostatné otvorené kroky. Predaj zostáva zatvorený.

Technické východisko pre reštriktívne pravidlá: https://www.postgresql.org/docs/current/sql-createpolicy.html
