# Predajný dashboard YesDay – pripravené zadanie

Dashboard ešte neexistuje v účte. Vytvoriť po aktivácii EU projektu a overení udalostí. Zobrazuje iba návštevníkov, ktorí súhlasili; nejde o celkový počet všetkých návštev ani účtovné výnosy.

| Prehľad | Nastavenie |
| --- | --- |
| Návštevy | marketing_page_viewed, unikátne distinct_id, po dňoch; rozdelenie device a source |
| Obľúbené šablóny | design_preview_opened, unikátni návštevníci podľa design |
| Vyskúšané časti | demo_section_opened, unikátni návštevníci podľa tab/design |
| Cenník | pricing_viewed, unikátni návštevníci |
| Objednávkový lievik | checkout_opened → checkout_created → purchase_completed, poradie do 14 dní; rozdelenie package/design |
| Prieskumný lievik | marketing_page_viewed → design_preview_opened → pricing_viewed; návštevník môže ukážku preskočiť |
| Chyby objednávky | checkout_failed podľa bezpečnej kategórie; počet aj unikátni návštevníci |
| Potvrdené platby pred refundáciami | purchase_completed, počet a suma amount, iba EUR; nenahrádza Stripe/iDoklad |

Predvolené obdobie posledných 30 dní. Neukladať segmenty podľa mien/e-mailov a nezapínať person profiles alebo session replay. Pri nízkom počte návštev nerobiť silné závery z jedného odchodu; miesta odchodu treba doplniť kvalitatívnym overením.
