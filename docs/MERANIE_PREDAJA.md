# Meranie predaja YesDay — návrh 15. 12. 2026

**Stav: implementácia pripravená, zber vypnutý.** Doplnené ručné udalosti na predajnom webe a verejných ukážkach, voľba súhlasu/odvolanie, serverom potvrdené vytvorenie checkoutu a overená platba. Účet PostHog, projektový token, živé overenie odoslania a dashboard ešte nie sú pripravené. Bez `ANALYTICS_ENABLED=true` a `POSTHOG_PROJECT_KEY` sa zber ani panel súhlasu nezapnú. Predaj zostáva vypnutý.

## Otázky, na ktoré má meranie odpovedať

- Odkiaľ prichádzajú návštevníci a aký je podiel mobilov?
- Ktoré dizajny si otvárajú, ktoré časti ukážky používajú?
- Koľko z nich uvidí cenník, zvolí balík a otvorí objednávku?
- Koľkí sa dostanú do Stripe a koľkí skutočne zaplatia?
- V ktorom kroku je najväčší odchod alebo technická chyba?

Počty ukážu miesto odchodu, nie automaticky jeho príčinu. Funkčné nákupy predajú aj pri preskočení ukážky, preto nevynucovať jedinú povinnú cestu.

## Navrhovaný nástroj

PostHog Cloud EU s ručne definovanými udalosťami a jedným jednoduchým dashboardom. Oficiálny cenník pri overení uvádza 1 000 000 analytických udalostí mesačne v bezplatnom pásme bez karty. Ide o odporúčanie, účet nie je vytvorený a meranie nie je aktivované. Nezapínať automaticky ostatné produkty alebo platené prekročenie.

Zdroje:
- https://posthog.com/product-analytics
- https://posthog.com/product-analytics/pricing
- https://posthog.com/blog/posthog-cloud-eu

## Merací plán

| Udalosť | Trigger | Kontext povolený v návrhu |
| --- | --- | --- |
| marketing_page_viewed | Otvorenie predajnej stránky | Normalizovaná cesta, zariadenie, schválený kód kampane/zdroj |
| design_preview_opened | Otvorenie ukážky | Jeden z desiatich kľúčov dizajnu, umiestnenie odkazu |
| demo_section_opened | Otvorenie editora/tlačovín/prehľadu v ukážke | Iba pevný kľúč karty a dizajnu |
| pricing_viewed | Cenník je skutočne vo výreze obrazovky | Umiestnenie, nie každý opakovaný scroll |
| checkout_opened | Zobrazenie objednávkového formulára | Pevný kľúč balíka a dizajnu |
| checkout_created | Server potvrdil vytvorenie Stripe checkoutu | Balík, dizajn, bez emailu a Session ID |
| checkout_failed | Technická chyba prípravy platby | Bezpečná kategória chyby, nie raw odpoveď poskytovateľa |
| purchase_completed | Serverovo overené complete/paid | Balík, dizajn, mena a overená hrubá suma |

Hlavný lievik: predajná stránka → cenník → objednávka → vytvorená platba → zaplatené. Samostatný prieskumný lievik: ukážka dizajnu → vyskúšané časti → cenník/objednávka. Rozlíšiť živé nákupy, interné a syntetické testy; návrat na success URL nie je dôkazom zaplatenia.

## Rozsah a ochrana údajov

- Meranie predajného webu a predajných ukážok; nevkladať globálny automatický zberač na všetky cesty aplikácie.
- Žiadne meranie skutočných svadobných webov, osobných pozvánok, odpovedí hostí, ubytovania, galérie, login/reset alebo klientskej zóny.
- Neposielať mená, e-maily, telefóny, adresy, alergie, obsah formulárov, tokeny ani kompletné URL/query/hash. Ukážky nesú v URL vlastné mená a obsah; checkout/reset môžu niesť citlivé referencie.
- Nezapínať session replay, automatické zachytávanie formulárov, zákaznícke profily ani reklamné pixely v rámci základného merania.
- Pred spustením nastaviť primeraný režim súhlasu/úložísk a aktualizovať informovanie a dodávateľské podmienky. Samotné EU umiestnenie ani absencia mena neznamená automaticky vyriešené všetky povinnosti.
- Priradenie zaplatenej objednávky k predchádzajúcim anonymným krokom vyžaduje výslovne navrhnutú technickú a právnu väzbu. Nepripájať návštevníkov tajne cez email ani posielať súkromné Stripe referencie do externého dashboardu.

## Akceptácia pred použitím výsledkov

Kliknutie a načítanie sa počítajú len raz podľa zvolenej definície; späť/refresh nemajú vytvárať falošné nákupy. Overiť preskočené kroky, návrat zo Stripe, opakovaný webhook, nepovolený/zablokovaný tracking, odmietnutý súhlas a chybu siete. Analytika nesmie zablokovať editor ani platbu. Do siete skontrolovať presné payloady na syntetických menách, aby sa neodosielali query alebo hodnoty formulárov.

Návštevnostné meranie je užitočné pred reklamou. Nenahrádza právne stránky, fakturáciu, obsluhu zaplatených objednávok, dostupnosť služby alebo monitoring výpadkov.


## Implementácia – 15. 12. 2026

- Vlastný obmedzený klient bez SDK, automatického zachytávania alebo replay. Povolené stránky: `/`, `/ukazka`, samostatne otvorené `/ukazka/web` a pomenovaný krok `/checkout/success`. Kompletné URL, query, hash a obsah formulárov sa neposielajú. Ukážka vložená v iframe nevytvára ďalší banner ani návštevu.
- Rovnocenné voľby povoliť/odmietnuť; trvalé tlačidlo nastavení merania. Bez voľby alebo po odmietnutí sa nevytvorí návštevnícky identifikátor ani udalosť. Zapamätanie voľby a technická platnosť súhlasu: 180 dní. **Tento návrh lehoty, znenie informovania a dodávateľské podmienky overiť pred aktiváciou; nejde o právne schválenie.**
- Identifikátor súhlasu a návštevníka sú dve rozdielne náhodné UUID. Databáza uchováva iba hash tokenu súhlasu. Súhlas je verziovaný a expirovaný sa nepoužije. Klient aj server filtrujú polia udalostí.
- Odkaz medzi checkoutom a udalosťou sa ukladá iba vo vlastnej súkromnej tabuľke: hash Stripe Session ID a hash súhlasu. Stripe metadata, cena, idempotencia ani povinné údaje nákupu sa kvôli meraniu nemenia. Do PostHogu idú iba pseudonymný návštevník, názov kroku, dizajn, balík a pri overenej živej platbe suma/mena.
- Browser nemôže odoslať udalosť `purchase_completed` ani `checkout_created`. Tie vznikajú zo serverovej odpovede Stripe. Podpis webhooku, platobný stav, režim, mena aj cena sa overujú existujúcim postupom. Testovacie platby sa do predajnej analytiky nezapočítajú. Opakované webhooks a success polling majú jeden atómový claim nákupu.
- Odvolanie okamžite zastaví lokálne udalosti a na serveri vymaže súhlas aj väzby na platby; neskoršia platba sa už nepriradí. Pri chybe siete sa lokálne meranie zastaví, požiadavka na serverové odvolanie sa zachová na opakovanie a UI hlási neúspešné potvrdenie. Už odoslané udalosti sa tým z PostHogu spätne nevymažú; proces žiadostí a provider retenciu treba doriešiť pri právnej revízii.
- Server posiela udalosti iba na pevný EU ingest endpoint. Neposiela klientsku IP ani hlavičky používateľa; vypína person profiles a GeoIP obohatenie. Projektové nastavenie zákazu IP ešte overiť v účte. HTTP udalosti majú timeout 2 s; napojenie na objednávku má nezávislý limit 1,5 s a nikdy nevyhodí chybu do nákupu/onboardingu.
- Ide o best-effort meranie návštevníkov, ktorí súhlasili. Sieťová chyba, blokovač, nedokončené odoslanie alebo odvolanie môžu počty znížiť. Nákup má najviac jeden pokus o externé započítanie; stratenú udalosť po chybe neposielame ako falošný druhý predaj. Meranie nie je účtovný denník. Refundácie sa zatiaľ nesledujú; sumy označiť ako platby pred refundáciami.
- Technické súhlasy a väzby po uplynutí 180 dní vymaže denná úloha; nie je to lehota vymazania udalostí u PostHogu. Presnú provider retenciu a žiadosti o výmaz nastaviť osobitne.

## Pred aktiváciou

1. Založiť firemný projekt v PostHog EU; registráciu, DPA a prípadné zmluvné podmienky má potvrdiť oprávnená osoba. V tomto kroku sa žiadny účet nevytvoril ani nič nekúpilo.
2. Overiť dodávateľa a právny návrh; dokončiť informovanie o meraní, provider retenciu a vybavenie žiadostí. Vypnúť IP capture; nevkladať ďalší globálny skript.
3. Nastaviť `POSTHOG_PROJECT_KEY`, potom vedome `ANALYTICS_ENABLED=true` a znovu nasadiť web (statická úvodná stránka načíta nastavenie pri builde).
4. Kontrolovaná skúška v prehliadači: pred súhlasom/po odmietnutí žiadne udalosti, po súhlase správne EU payloady, odvolanie, späť/refresh, súkromné stránky a mobil. Živé vizuálne a sieťové overenie so skutočným projektom ešte neprebehlo.
5. Vytvoriť dashboard podľa [ANALYTICKY_DASHBOARD.md](ANALYTICKY_DASHBOARD.md). Založenie účtu a kľúča samo osebe dashboard nevytvára.

Overenie: 145 lokálnych automatických testov a produkčný build prešli. Deväť databázových kontrol v rollback transakcii overilo súhlas, expiráciu, odvolanie, jednorazový claim a izoláciu tabuliek. Testy používajú falošný PostHog a syntetické platobné objekty; žiadna živá platba ani externá analytická udalosť nebola vykonaná.

Technické zdroje: https://posthog.com/docs/api/capture, https://posthog.com/docs/product-analytics/privacy, https://posthog.com/docs/libraries/node.
