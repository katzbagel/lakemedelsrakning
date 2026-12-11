# Läkemedelsräkning

Interaktiv övningssida i läkemedelsräkning för undersköterskeelever (Vårdvux, Komvux Hudiksvall).

Öppna sidan: https://katzbagel.github.io/lakemedelsrakning/

## Vad sidan gör

Nivån är anpassad för undersköterskor: hela tabletter, få och vanliga preparat, enkla enheter och fokus på att bedöma om svaret är rimligt.

1. **Gör om enheter** – först: blir talet större eller mindre? Sedan räkna. Trappan g → mg → µg och kommat som flyttas tre steg visas som bilder.
2. **Antal tabletter** – dos ÷ styrka. Ibland går dosen inte att ge, då är rätt svar *Det går inte – fråga sjuksköterskan*.
3. **Rimligt eller inte?** – har kollegan räknat rätt? Om inte: vad blir rätt?
4. **Flytande läkemedel** – hur många ml (OxyNorm 1 mg/ml, Impugan 10 mg/ml).
5. **Olika enheter** – gör om dosen först (g → mg, mg → µg), räkna sedan.
6. **Läkemedelslistan** – läs av en fiktiv lista: antal vid ett klockslag, antal och mg per dygn.

★ **Utmaning: infusion och spädning** – för elever som vill läsa vidare till sjuksköterska: timmar till minuter, infusionstid, dropphastighet, pumphastighet (ml/h), när infusionen är klar, spädning (Vf × Sf = Ve × Se) och viktbaserad dos med dropphastighet. Knappen *Visa formel* ger formeln, och efter två fel visas hela uträkningen.

*Steg för steg* visar en stegrad överst (Vad vet jag? → Vad ska jag räkna ut? → Räkna → Är det rimligt?), markerar raderna i uppgiften som ska läsas av, visar triangeln med M täckt och fäller ihop klara steg till en rad. *Räkna direkt* ger bara svarsrutan, men visar alltid rimlighetskollen efteråt.

## Integritet

Sidan är helt statisk. Ingen inloggning, ingen server, inga cookies och ingen insamling.
Antal klara uppgifter sparas bara i elevens egen webbläsare (localStorage) och kan nollställas på startsidan.

## Ändra uppgifter

Preparat, styrkor, doser och läkemedelslistan finns i `data.js`. Kontrollera alltid mot Fass innan något läggs till:
styrkan ska finnas i Sverige och dosen ska vara en vanlig engångsdos för vuxna, under maxdos.

## Publicera

Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, mapp `/ (root)`.
