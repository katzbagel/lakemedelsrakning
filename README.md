# Läkemedelsräkning

Interaktiv övningssida i läkemedelsräkning för undersköterskeelever (Vårdvux, Komvux Hudiksvall).

Öppna sidan: https://katzbagel.github.io/lakemedelsrakning/

## Vad sidan gör

- **Nivå 1 – Enhetsomvandling:** g, mg, µg, liter och ml.
- **Nivå 2 – Antal tabletter:** dos ÷ styrka = mängd. Ungefär var femte uppgift går inte att ge med de tabletter som finns. Då är rätt svar *Det går inte – kontakta sjuksköterskan*.
- Två arbetssätt på nivå 2: *Steg för steg* (Vad vet jag? → Vad söker jag? → Triangeln → Är svaret rimligt?) eller *Räkna direkt*.
- Ledtrådar som pekar på vanliga fel: fel håll vid omvandling, kommat på fel plats, styrka ÷ dos i stället för dos ÷ styrka.
- Efter tre fel visas lösningen steg för steg.
- Ordförklaringar på understrukna ord och uppläsning (om webbläsaren har svensk röst).

Nivå 3–6 (flytande läkemedel, olika enheter, rimlighet, läkemedelslistan) kommer senare.

## Integritet

Sidan är helt statisk. Ingen inloggning, ingen server, inga cookies och ingen insamling.
Antal klara uppgifter sparas bara i elevens egen webbläsare (localStorage) och kan nollställas på startsidan.

## Ändra uppgifter

Preparat, styrkor och doser finns i `data.js`. Kontrollera alltid mot Fass innan något läggs till:
styrkan ska finnas i Sverige och dosen ska vara en vanlig engångsdos för vuxna, under maxdos.

## Publicera

Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, mapp `/ (root)`.
