// Uppgiftsdata för Läkemedelsräkning.
// Alla preparat och styrkor ska vara kontrollerade mot Fass innan de används.
// Doser ska vara vanliga engångsdoser för vuxna, under maxdos.

// Nivå 1: enhetsomvandling.
// faktor = hur mycket talet multipliceras med när man går från "fran" till "till".
const OMVANDLINGAR = [
  { fran: "g",  till: "mg", faktor: 1000,    varden: [0.5, 0.25, 1.5, 2, 0.1, 0.05, 3, 0.75, 1.2, 0.005] },
  { fran: "mg", till: "g",  faktor: 0.001,   varden: [500, 250, 1500, 2000, 100, 50, 3000, 750, 1200, 5] },
  { fran: "mg", till: "µg", faktor: 1000,    varden: [0.5, 0.1, 0.25, 0.05, 1, 2, 0.075, 0.025, 1.5, 0.2] },
  { fran: "µg", till: "mg", faktor: 0.001,   varden: [500, 100, 250, 50, 1000, 2000, 75, 25, 1500, 200] },
  { fran: "l",  till: "ml", faktor: 1000,    varden: [0.5, 1, 1.5, 2, 0.25, 0.1, 3, 0.75] },
  { fran: "ml", till: "l",  faktor: 0.001,   varden: [500, 1000, 1500, 2000, 250, 100, 3000, 750] },
  { fran: "g",  till: "µg", faktor: 1000000, varden: [0.001, 0.0005, 0.002, 0.0001] },
];

// Nivå 2: antal tabletter. Varje dos ska gå jämnt upp i hela tabletter eller kapslar.
const PREPARAT = [
  { namn: "Alvedon",      substans: "paracetamol",  form: "tablett", styrka: 500, enhet: "mg", doser: [500, 1000] },
  { namn: "Furosemid",    substans: "furosemid",    form: "tablett", styrka: 40,  enhet: "mg", doser: [40, 80] },
  { namn: "Furosemid",    substans: "furosemid",    form: "tablett", styrka: 20,  enhet: "mg", doser: [20, 40] },
  { namn: "Waran",        substans: "warfarin",     form: "tablett", styrka: 2.5, enhet: "mg", doser: [2.5, 5, 7.5] },
  { namn: "Metformin",    substans: "metformin",    form: "tablett", styrka: 500, enhet: "mg", doser: [500, 1000] },
  { namn: "Enalapril",    substans: "enalapril",    form: "tablett", styrka: 5,   enhet: "mg", doser: [5, 10] },
  { namn: "Enalapril",    substans: "enalapril",    form: "tablett", styrka: 10,  enhet: "mg", doser: [10, 20] },
  { namn: "Amlodipin",    substans: "amlodipin",    form: "tablett", styrka: 5,   enhet: "mg", doser: [5, 10] },
  { namn: "Oxascand",     substans: "oxazepam",     form: "tablett", styrka: 5,   enhet: "mg", doser: [5, 10] },
  { namn: "Omeprazol",    substans: "omeprazol",    form: "kapsel",  styrka: 20,  enhet: "mg", doser: [20, 40] },
  { namn: "Atorvastatin", substans: "atorvastatin", form: "tablett", styrka: 20,  enhet: "mg", doser: [20, 40] },
  { namn: "Levaxin",      substans: "levotyroxin",  form: "tablett", styrka: 50,  enhet: "µg", doser: [50, 100] },
];

// Nivå 2: uppgifter där dosen inte går att ge med de tabletter som finns.
// Rätt svar: det går inte, kontakta sjuksköterskan.
const GAR_INTE = [
  { namn: "Metformin", form: "tablett", styrka: 850, enhet: "mg", dos: 500,
    varfor: "500 ÷ 850 blir ungefär 0,59 tablett. Det går inte att ge." },
  { namn: "Metformin", form: "tablett", styrka: 850, enhet: "mg", dos: 1000,
    varfor: "1000 ÷ 850 blir ungefär 1,18 tablett. Det går inte att ge, och du får aldrig avrunda en dos själv." },
  { namn: "Furosemid", form: "tablett", styrka: 40, enhet: "mg", dos: 30,
    varfor: "30 ÷ 40 blir 0,75 tablett. Det går inte att ge." },
  { namn: "Amlodipin", form: "tablett", styrka: 10, enhet: "mg", dos: 7,
    varfor: "7 ÷ 10 blir 0,7 tablett. Det går inte att ge." },
];

// Ordförklaringar som visas när man trycker på ett understruket ord.
const ORDLISTA = {
  "dos": "Hur mycket läkemedel patienten ska få. Står i ordinationen.",
  "styrka": "Hur mycket läkemedel som finns i en tablett, kapsel eller ml. Står på förpackningen.",
  "mängd": "Det du ger: antal tabletter, kapslar eller ml. Det är oftast den du räknar ut.",
  "ordination": "Läkarens beslut om vilket läkemedel patienten ska ha, hur mycket och när.",
  "förpackning": "Burken eller kartongen som läkemedlet ligger i. Där står styrkan.",
  "à": "Betyder \"som innehåller\" eller \"styck\". Tabletter à 500 mg = varje tablett innehåller 500 mg.",
  "enhet": "Det som står efter talet, till exempel mg, g eller ml.",
  "gram": "g. 1 g = 1000 mg.",
  "milligram": "mg. 1000 mg = 1 g. 1 mg = 1000 µg.",
  "mikrogram": "µg. 1000 µg = 1 mg.",
  "liter": "l. 1 l = 1000 ml.",
  "milliliter": "ml. 1000 ml = 1 l.",
  "rimligt": "Att svaret verkar stämma. Fler än 2–3 tabletter per gång är ovanligt – räkna då en gång till.",
};

const ENHETSNAMN = { "g": "gram", "mg": "milligram", "µg": "mikrogram", "l": "liter", "ml": "milliliter" };
