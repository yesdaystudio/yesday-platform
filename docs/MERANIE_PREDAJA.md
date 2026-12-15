# Meranie predaja YesDay — návrh 15. 12. 2026

**Stav: neimplementované.** Kontrola `app/`, `components/`, `lib/`, `package.json` a `vercel.json` nenašla vloženú návštevnostnú analytiku ani udalosti kliknutí/nákupného lievika. Existujú prevádzkové záznamy Stripe/onboardingu a lokálny postup klienta, čo nie je analytika predaja. Aktuálne nastavenia analytiky v poskytovateľských účtoch neboli overované. Nemožno z toho vyhlásiť, že hosting nemá žiadne agregované štatistiky prevádzky.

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
