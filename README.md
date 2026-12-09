# Läkemedelsräkning

Interaktiv övningssida i läkemedelsräkning för undersköterskeelever (Vårdvux, Komvux Hudiksvall).

Öppna sidan: https://katzbagel.github.io/lakemedelsrakning/

## Vad sidan gör

- **Nivå 1 – Enhetsomvandling:** g, mg, µg, liter och ml.
- **Nivå 2 – Antal tabletter:** dos ÷ styrka = mängd. Ungefär var femte uppgift går inte att ge med de tabletter som finns. Då är rätt svar *Det går inte – kontakta sjuksköterskan*.
- **Nivå 3 – Flytande läkemedel:** hur många ml (OxyNorm 1 mg/ml, Impugan 10 mg/ml, Haldol 2 mg/ml, Alvedon 24 mg/ml).
- **Nivå 4 – Olika enheter:** gör om dosen till förpackningens enhet först (g → mg, mg → µg).
- **Nivå 5 – Är svaret rimligt?** Bedöm en kollegas uträkning. Felen som visas är vanliga: styrka ÷ dos, multiplikation, kommafel och glömd enhetsomvandling.
- **Nivå 6 – Läkemedelslistan:** läs av en fiktiv läkemedelslista och räkna antal per klockslag, mängd per dygn och åtgång per vecka.
- Två arbetssätt på nivå 2–4: *Steg för steg* (Vad vet jag? → Vad söker jag? → Triangeln → Är svaret rimligt?) eller *Räkna direkt*.
- Ledtrådar som pekar på vanliga fel: fel håll vid omvandling, kommat på fel plats, styrka ÷ dos i stället för dos ÷ styrka.
- Efter tre fel visas lösningen steg för steg.
- Ordförklaringar på understrukna ord och uppläsning (om webbläsaren har svensk röst).

## Integritet

Sidan är helt statisk. Ingen inloggning, ingen server, inga cookies och ingen insamling.
Antal klara uppgifter sparas bara i elevens egen webbläsare (localStorage) och kan nollställas på startsidan.

## Ändra uppgifter

Preparat, styrkor, doser och läkemedelslistan finns i `data.js`. Kontrollera alltid mot Fass innan något läggs till:
styrkan ska finnas i Sverige och dosen ska vara en vanlig engångsdos för vuxna, under maxdos.

## Publicera

Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, mapp `/ (root)`.
