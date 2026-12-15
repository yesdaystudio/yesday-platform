# Ukončenie služby a uchovávanie — schválené obchodné pravidlá

Potvrdené používateľkou 6. 11. 2026. **Pravidlá sú schválené, technická realizácia zatiaľ nie je hotová.** Tento dokument nezavádza automatické mazanie ani odosielanie e-mailov.

## Dohodnutý priebeh

1. Verejný web a galéria sú dostupné 12 mesiacov po svadbe.
2. Majiteľ dostane upozornenie 30 a 7 dní pred skončením.
3. Po skončení sa verejný web aj galéria vypnú. V súkromnej klientskej zóne zostáva ďalších 30 dní možnosť stiahnuť obsah.
4. Po tejto lehote sa svadobný obsah vymaže.

### Návrh zákazníckeho textu po implementácii

Váš svadobný web a galéria, ak ju balík obsahuje, zostanú dostupné 12 mesiacov po svadbe. Na koniec dostupnosti vás upozorníme e-mailom 30 a 7 dní vopred. Potom verejný web a galériu vypneme. Nasledujúcich 30 dní si budete môcť svoj obsah stiahnuť zo súkromnej klientskej zóny. Po tejto lehote svadobný obsah vymažeme. Uchovávanie účtovných dokladov a ďalších údajov, ktoré musíme alebo oprávnene potrebujeme uchovať osobitne, sa riadi dokumentom Ochrana osobných údajov.

[DOPLNIŤ presné termíny a rozsah exportu; informáciu o dobe dobehnutia záloh. Nepublikovať, kým proces nefunguje.]

## Technické akceptačné podmienky

- Jednotný koniec služby v časovej zóne Europe/Bratislava, kalendárne mesiace, definovaný prípad 29. februára. V UI zobraziť konkrétny dátum a čas; otestovať hranice a zmenu letného času.
- Uložená a auditovateľná lehota. Dátum nesmie chýbať; pri nejasnom historickom projekte nič automaticky nemažte.
- Presunutie svadby a maximálne trvanie od nákupu sú stále otvorené. Samotná voľná zmena dátumu v editore nesmie bez pravidiel viesť k neobmedzenému predlžovaniu ani spôsobiť okamžitý výmaz.
- Rovnaká kontrola expirácie na verejnom webe, API, oboch RSVP, galérii, nahrávaní, personalizovaných pozvánkach a plánovaných e-mailoch. Nestačí len skryť homepage.
- E-maily sa evidujú ako samostatné doručenia a neopakujú sa pri retry cronu. Výpadok jedného odoslania nesmie preskočiť bezpečný proces ani vymazať údaje bez diagnostiky. Reálne testovacie odoslanie osobitne autorizovať.
- Po skončení je klientsky projekt len na čítanie/export; žiadne nové verejné odpovede, nahrávanie ani svadobné pripomienky. Účet s iným aktívnym projektom zostáva funkčný.
- Export musí byť oprávnenému majiteľovi skutočne dostupný: texty a program, stiahnuteľné tlačoviny, webové fotografie a podľa právne schválenej retencie údaje hostí. Nesľubovať offline funkčný web ani originálne fotky. Obsah exportu uzavrieť pred publikovaním.
- Výmaz najprv fyzicky odstráni súbory galérie zo storage, až potom ich metadáta. Opakovateľná úloha po čiastočnej chybe, bezpečný záznam výsledku bez obsahu hostí, kontrola nulových zvyškov.
- Platobná/účtovná evidencia má oddelenú retenciu a minimálne identifikátory; nesmie sa slepo zmazať s celým projektom. Rovnako právne odôvodnené otvorené spory. Zálohy majú zdokumentovaný cyklus; obnova nesmie znovu sprístupniť už zmazaný obsah.
- Pred prvým ostrým výmazom skúška na syntetických projektoch a kontrola rozsahu, prístupov, exportu, súbehu a obnovy. Nepoužiť reálne zákaznícke dáta ako test.

## Čo toto rozhodnutie nevyriešilo

Skoršiu retenciu alergií/RSVP, presunutie alebo zrušenie svadby, platené predĺženie, maximálny predstih nákupu, účtovné lehoty, provider logy a zálohy. Neinterpretovať 12 mesiacov ako právny dôvod uchovávať všetky údaje hostí počas celej doby.
