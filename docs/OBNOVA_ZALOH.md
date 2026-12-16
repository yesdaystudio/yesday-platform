# Obnova databázy – postup na overenie pred aktiváciou výmazu

Skutočná skúška obnovy zatiaľ neprebehla. Hlavná databáza je v Supabase eu-west-1; konkrétny plán, dostupné snapshoty, RPO/RTO a retenčný cyklus sa ešte musia overiť v účte. Neukladať sem databázový dump ani prihlasovacie údaje.

1. Zistiť aktuálny spôsob a frekvenciu záloh, ich obnoviteľnosť a prístupy. Overiť, že ide o firemné nastavenie a konkrétnu databázu. Git so schémou nie je záloha údajov.
2. Skúšku vykonať v oddelenom súkromnom projekte alebo lokálnej izolovanej databáze. Pred obnovou vypnúť crony a e-mailové/platobné výstupy. Nekopírovať živé kľúče do skúšobného prostredia. Na prvú skúšku použiť syntetické údaje a minimálny potrebný rozsah.
3. Použiť skutočný podporovaný obnovovací postup. Overiť schému, funkcie, vlastnícke obmedzenia, počet syntetických záznamov a oba hraničné termíny dostupnosti. Zachovať oddelenie účtov.
4. Pred sprístupnením obnovenej databázy aplikovať aktuálne migrácie a privátne prístupy. Časové obmedzenia nesmú byť počas obnovy vypnuté.
5. Určiť nezávislý a aktuálny zdroj minimálnej evidencie výmazov a rezervovaných adries; samotný starší snapshot môže túto evidenciu predchádzať. Tento zdroj zatiaľ nie je nastavený. Pri obnove zachovať vyradené objednávky a staré adresy, aby sa neobnovil vymazaný obsah ani nespustilo opätovné odosielanie.
6. Na syntetickom projekte otestovať obnovu zo snapshotu pred výmazom a následné opätovné uplatnenie výmazovej evidencie pred publikovaním. Overiť, že starý web, osobné pozvánky a RSVP zostali neprístupné.
7. Zaznamenať dátum, použitý postup a verziu, výsledok, trvanie obnovy, dostupný bod obnovy a zodpovednú osobu. Až pri úspechu vyplniť `restore_verified_at`; dátum nesmie byť iba administratívny súhlas bez skúšky.

Nové fotky sú v externom albume páru a tento postup ich nezálohuje ani neobnovuje. Pri historických Storage súboroch treba osobitný postup: databázová záloha nie je záloha samotných objektov. Žiadny nový cloudový účet ani platený plán sa týmto dokumentom nezakladá.

Zdroj: https://supabase.com/docs/guides/platform/backups
