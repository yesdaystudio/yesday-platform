# Externá svadobná galéria

Rozhodnutie 15. 12. 2026: pár spravuje fotografie vo vlastnom albume. YesDay uchováva len HTTPS odkaz, názov, úvod a stav zverejnenia. Nie je potrebný nový účet Cloudflare ani zálohovanie externých fotografií v YesDay.

Klientská zóna umožňuje vloženie a zverejnenie odkazu. Verejný web zobrazí tlačidlo a navigáciu Fotogaléria iba pri platnom zverejnenom albume. Externý obsah sa nevkladá do stránky ani nenačítava serverom. Odkaz sa otvára v novom okne. Zdieľanie musí pár nastaviť u poskytovateľa; vypnutie v YesDay skryje iba odkaz.

Funkcia zostáva v aktívnych zaplatených balíkoch Signature a Atelier. Dostupnosť webu a odkazu je 12 mesiacov po svadbe; trvanie externého albumu určuje pár a poskytovateľ. Automatické upozornenia a ukončenie služby sú stále samostatné nedokončené úlohy.

Overenie: 111 automatických testov a produkčný build prešli. Migrácia zachová historické údaje a odmietne nové nahrávanie fotografií. Šesť databázových kontrol v transakcii s rollbackom prešlo. Produkcia obsahuje nula metadát fotografií aj nula objektov v pôvodnom galériovom úložisku. Migrácia 20261215000100 bola aplikovaná.
