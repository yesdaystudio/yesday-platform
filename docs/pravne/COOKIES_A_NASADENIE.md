# Cookies, informovanie a nasadenie právnych dokumentov

**Interný návrh — 6. 11. 2026. Žiadna z nižšie uvedených integrácií nie je týmto dokumentom implementovaná.**

## Návrh textu o úložiskách

Na fungovanie prihlásenia a dokončenie vašich úkonov využívame technické úložiská prehliadača. Supabase uchováva údaje potrebné na prihlásenie. Pri objednávke používa sessionStorage identifikátor pokusu, odtlačok formulára a čas, aby sa rovnaký pokus bezpečne opakoval; tento záznam neobsahuje čitateľné meno ani e-mail. Jeho platnosť je najviac 23 hodín. Služby platby a ďalší dodávatelia môžu používať vlastné technické úložiská podľa svojich pravidiel.

[DOPLNIŤ presný inventár: názov/kľúč, doména, poskytovateľ, účel, umiestnenie, doba a právne posúdenie. Overiť v čistom prehliadači homepage, demo, login, editor, RSVP a Stripe checkout vrátane network požiadaviek. Repo kontrola sama nestačí.]

Analytika predajného webu bola následne pripravená, ale zostáva vypnutá do nastavenia účtu, informovania a právnej revízie. Reklamné pixely nie sú súčasťou implementácie. Ak sa zavedie, musí sa osobitne vyhodnotiť, transparentne opísať a prípadne zablokovať do platného súhlasu. Nepridávať iba dekoratívny banner „súhlasím so všetkým“. Pravidlá sa týkajú aj iných úložísk než cookies.

## Umiestnenie informácií

- Päta hlavného webu: identita predajcu, obchodné podmienky, ochrana údajov, úložiská, odstúpenie/reklamácie a kontakt.
- Checkout: zvolený balík, konečná cena, trvanie, rozsah a obmedzenia; dostupné dokumenty pred záväznou objednávkou. Záznam konkrétnej verzie prijatých podmienok a potrebných vyhlásení. Samostatne posúdený skorší začiatok plnenia, bez predvolene zaškrtnutých polí.
- Potvrdenie objednávky: konkrétna zmluva a prijaté dokumenty ako uchovateľný text/PDF, nie iba odkaz na meniteľnú stránku. Overiť doručenie, sumu, dátum, objednávku a záznamy.
- RSVP: krátke zrozumiteľné informovanie pred odoslaním, úplný odkaz, povinné/dobrovoľné polia a zodpovedný kontakt. Text až po vyriešení rolí. Súhlas so spracovaním nevyžadovať plošne pre každý účel.
- Alergie: osobitná právna a technická úprava alebo odstránenie zberu; vyriešiť ďalších dospelých a deti.
- Galéria: vysvetliť verejnosť a oprávnenia pred zverejnením. Marketingové použitie fotografií riešiť oddelene.
- Odstúpenie: implementovať funkciu, potvrdenie a evidenciu; neoznačiť za hotové len pridaním právnej stránky.

## Interné povinnosti mimo zákazníckeho textu

Záznam účelov/rolí a retencií; právne základy a posúdenie oprávnených záujmov; dodávateľské zmluvy a prenosy; oprávnenia pracovníkov; postup práv dotknutých osôb a overenia identity; incidentný postup; výmaz/export vrátane storage a záloh; skúšobná obnova; kontrola licencií; účtovné doklady a refundácie. DPO ani formálna registrácia „GDPR certifikátu“ sa nemajú sľubovať alebo objednávať automaticky bez posúdenia skutočnej povinnosti.

Samostatne ostáva vyhodnotenie historického prístupu k databáze opísané v `../SPUSTENIE_STAV.md`. Oprava prístupov sama nevyriešila otázku minulého incidentu.

## Podmienky zverejnenia

Všetky blokujúce značky v textoch odstránené po vecnom rozhodnutí a právnej kontrole; údaje predajcu overené; text zodpovedá fungujúcemu produktu; povinné funkcie implementované a overené; dokumenty majú verziu a účinnosť. Dovtedy online predaj neotvárať.

## Pripravená voliteľná analytika – stále neaktívna

Pozri [MERANIE_PREDAJA.md](../MERANIE_PREDAJA.md). Technický návrh používa localStorage yesday:marketing-consent:v1, rovnocenné povolenie/odmietnutie, odvolanie a 180-dňovú platnosť voľby. Po povolení ide o pseudonymné údaje, nie automaticky anonymné údaje mimo GDPR. Prvostranné prepojenie na nákup sa po odvolaní odstráni; už poslané udalosti u poskytovateľa vyžadujú samostatne určený postup/retenciu. Pred aktiváciou doplniť konkrétneho dodávateľa, rozsah, účel, právny základ, lehoty a spôsob práv. Neoznačovať tento pracovný text za hotovú cookie politiku.
