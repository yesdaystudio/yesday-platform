# Ukončenie služby a uchovávanie — schválené obchodné pravidlá

Potvrdené používateľkou 6. 11. 2026; pravidlo presunutia svadby doplnené po potvrdení 15. 12. 2026. **Pravidlá sú schválené. Automatický prepočet a verzovaný plán termínov sú nasadené od 15. 12. 2026; odosielanie upozornení, vynucovanie skončenia, úplný archív a výmaz ešte nie sú hotové.** Tento dokument nezavádza automatické mazanie ani odosielanie e-mailov.

## Dohodnutý priebeh

1. Verejný web a galéria sú dostupné 12 mesiacov po svadbe.
2. Majiteľ dostane upozornenie 30 a 7 dní pred skončením.
3. Po skončení sa verejný web aj galéria vypnú. V súkromnej klientskej zóne zostáva ďalších 30 dní možnosť stiahnuť obsah.
4. Po tejto lehote sa svadobný obsah vymaže.

## Presunutie svadby — potvrdené 15. 12. 2026

- Zmena dátumu svadby je bez príplatku.
- Dostupnosť webu a galérie je 12 mesiacov od nového dátumu svadby.
- Podľa nového konca sa prepočítajú upozornenia 30 a 7 dní vopred aj následná 30-dňová lehota súkromného exportu.
- Toto rozhodnutie neurčuje poplatok, limit počtu presunov ani maximálny predstih nákupu; nevkladať také obmedzenia bez ďalšieho rozhodnutia.
- Automatický prepočet je implementovaný databázovým triggerom: uloženie dátumu atómovo aktualizuje termíny, zvýši verziu, uloží audit a zneplatní staré plánované udalosti. Editor zobrazuje nové termíny a po uložení použije autoritatívny výsledok databázy. Samotné odosielanie upozornení, vynucovanie skončenia a výmaz tým ešte nevznikli. Podrobnosti: `../SERVICE_SCHEDULE.md`.

### Návrh zákazníckeho textu po implementácii

Váš svadobný web a galéria, ak ju balík obsahuje, zostanú dostupné 12 mesiacov po svadbe. Pri presunutí svadby môžete dátum zmeniť bez príplatku; dostupnosť webu a galérie sa bude počítať od nového dátumu. Na koniec dostupnosti vás upozorníme e-mailom 30 a 7 dní vopred. Potom verejný web a galériu vypneme. Nasledujúcich 30 dní si budete môcť svoj obsah stiahnuť zo súkromnej klientskej zóny. Po tejto lehote svadobný obsah vymažeme. Uchovávanie účtovných dokladov a ďalších údajov, ktoré musíme alebo oprávnene potrebujeme uchovať osobitne, sa riadi dokumentom Ochrana osobných údajov.

[DOPLNIŤ rozsah exportu a informáciu o dobe dobehnutia záloh. Termín sa počíta do konca výročného dňa v Europe/Bratislava; 29. február sa v nasledujúcom nepriestupnom roku zmení na 28. február. Nepublikovať, kým proces nefunguje.]

## Rozsah produktu — upresnené Dianou 15. 12. 2026

Samostatné stiahnutie funkčného svadobného webu na pamiatku nie je požadovanou funkciou. Nesľubovať offline kópiu HTML webu ani jeho prevádzkovanie po skončení dostupnosti. Stiahnuteľné tlačoviny a prehľady hostí zostávajú súčasťou produktu; dokončenie exportu fotografií a presný rozsah exportu vlastných dát sa tým nerušia.

## Technické akceptačné podmienky

- Jednotný koniec služby v časovej zóne Europe/Bratislava, kalendárne mesiace, definovaný prípad 29. februára. V UI zobraziť konkrétny dátum a čas; otestovať hranice a zmenu letného času.
- Uložená a auditovateľná lehota. Dátum nesmie chýbať; pri nejasnom historickom projekte nič automaticky nemažte.
- Zmena dátumu musí v jednej bezpečnej operácii prepočítať koniec dostupnosti a exportnú lehotu podľa schváleného pravidla. Uložiť audit zmeny; staré čakajúce upozornenia a výmazové úlohy nesmú byť po zmene vykonané pre pôvodný termín. Max. predstih nákupu je ešte otvorený; nevymýšľať dodatočný limit počtu bezplatných presunov. Otestovať presun pred aj po odoslaní upozornenia, súbeh s cron úlohou a zmenu na skorší dátum. Nejasný historický projekt alebo sporný stav nesmie spustiť okamžitý automatický výmaz.
- Rovnaká kontrola expirácie na verejnom webe, API, oboch RSVP, galérii, nahrávaní, personalizovaných pozvánkach a plánovaných e-mailoch. Nestačí len skryť homepage.
- E-maily sa evidujú ako samostatné doručenia a neopakujú sa pri retry cronu. Výpadok jedného odoslania nesmie preskočiť bezpečný proces ani vymazať údaje bez diagnostiky. Reálne testovacie odoslanie osobitne autorizovať.
- Po skončení je klientsky projekt len na čítanie/export; žiadne nové verejné odpovede, nahrávanie ani svadobné pripomienky. Účet s iným aktívnym projektom zostáva funkčný.
- Export musí byť oprávnenému majiteľovi skutočne dostupný: texty a program, stiahnuteľné tlačoviny, webové fotografie a podľa právne schválenej retencie údaje hostí. Nesľubovať offline funkčný web ani originálne fotky. Obsah exportu uzavrieť pred publikovaním.
- Výmaz najprv fyzicky odstráni súbory galérie zo storage, až potom ich metadáta. Opakovateľná úloha po čiastočnej chybe, bezpečný záznam výsledku bez obsahu hostí, kontrola nulových zvyškov.
- Platobná/účtovná evidencia má oddelenú retenciu a minimálne identifikátory; nesmie sa slepo zmazať s celým projektom. Rovnako právne odôvodnené otvorené spory. Zálohy majú zdokumentovaný cyklus; obnova nesmie znovu sprístupniť už zmazaný obsah.
- Pred prvým ostrým výmazom skúška na syntetických projektoch a kontrola rozsahu, prístupov, exportu, súbehu a obnovy. Nepoužiť reálne zákaznícke dáta ako test.

## Čo toto rozhodnutie nevyriešilo

Skoršiu retenciu alergií/RSVP, zrušenie svadby, prípadné predĺženie nad rámec presunu termínu, maximálny predstih nákupu, účtovné lehoty, provider logy a zálohy. Neinterpretovať 12 mesiacov ako právny dôvod uchovávať všetky údaje hostí počas celej doby.

## Zmena modelu galérie – 15. 12. 2026

Na žiadosť majiteľky sa nové fotografie neukladajú v YesDay. Pár vloží odkaz na vlastný externý album. Uvedené lehoty dostupnosti platia pre web a jeho odkaz, nie pre fotografie u externého poskytovateľa. Skrytie či výmaz odkazu neruší externý album. Predchádzajúce úlohy exportu a zálohovania nových fotografií v YesDay sú tým nahradené; kontrola prípadných historických súborov zostáva samostatnou úlohou.

## Stav vynucovania lehoty – 15. 12. 2026

Doplnené skončenie verejného prístupu a zápisov podľa uložených hraníc; počas nasledujúcich 30 dní súkromný režim na čítanie s JSON exportom textov/programu, CSV prehľadmi hostí a existujúcimi PDF tlačovinami. Po exportnej lehote sa súkromný obsah už nesprístupní. Automatické upozornenia a fyzický výmaz stále nie sú hotové; nevydávať ich za dokončené. Účtovná a právna retencia sa týmto nemení.
