"use strict";

/* ---------- Hjälpfunktioner ---------- */

const app = document.getElementById("app");
const hemknapp = document.getElementById("hemknapp");

function slump(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

// Avrundar bort flyttalsbrus, t.ex. 0.30000000000000004.
function rund(x) { return Math.round(x * 1e9) / 1e9; }

// Visar ett tal med svenskt decimalkomma och mellanslag som tusentalsavgränsare.
function tal(x, decimaler) {
  const max = decimaler === undefined ? 6 : decimaler;
  return rund(x).toLocaleString("sv-SE", { maximumFractionDigits: max });
}

// Läser ett svar: tillåter komma eller punkt, mellanslag och text efter talet.
function lasTal(text) {
  const t = String(text).replace(/[\s ]/g, "").replace(",", ".").replace(/[^0-9.\-]/g, "");
  if (t === "" || t === "." || t === "-") return NaN;
  if ((t.match(/\./g) || []).length > 1) return NaN;
  return Number(t);
}

function lika(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); }

function plural(form) { return form === "kapsel" ? "kapslar" : "tabletter"; }

function antalForm(n, form) { return lika(n, 1) ? form : plural(form); }

// Ord med förklaring. Visar "visas" men slår upp "term" i ordlistan.
function ord(term, visas) {
  return `<button type="button" class="ord" data-term="${term}">${visas || term}</button>`;
}

/* ---------- Sparad statistik (bara i den egna webbläsaren) ---------- */

const NYCKEL = "lakemedelsrakning-v1";

function laddaStatistik() {
  try {
    const s = JSON.parse(localStorage.getItem(NYCKEL));
    if (s && typeof s === "object") return s;
  } catch (e) { /* privat läge eller blockerad lagring */ }
  return {};
}

function sparaStatistik(s) {
  try { localStorage.setItem(NYCKEL, JSON.stringify(s)); } catch (e) { /* ignoreras */ }
}

let statistik = laddaStatistik();

function noteraKlar(niva) {
  statistik[niva] = (statistik[niva] || 0) + 1;
  sparaStatistik(statistik);
}

/* ---------- Uppläsning ---------- */

const kanLasaUpp = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

function lasUpp(text) {
  if (!kanLasaUpp) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "sv-SE";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function lasUppKnapp(text) {
  if (!kanLasaUpp) return "";
  return `<button type="button" class="las-upp" data-las="${text.replace(/"/g, "&quot;")}">🔊 Läs upp</button>`;
}

/* ---------- Ordförklaringar ---------- */

const ordruta = document.getElementById("ordruta");

document.addEventListener("click", (e) => {
  const o = e.target.closest(".ord");
  if (o) {
    const term = o.dataset.term;
    document.getElementById("ordruta-ord").textContent = term.charAt(0).toUpperCase() + term.slice(1);
    document.getElementById("ordruta-text").textContent = ORDLISTA[term] || "";
    ordruta.hidden = false;
    document.getElementById("ordruta-stang").focus();
    return;
  }
  const l = e.target.closest(".las-upp");
  if (l) { lasUpp(l.dataset.las); return; }
});

document.getElementById("ordruta-stang").addEventListener("click", () => { ordruta.hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") ordruta.hidden = true; });

/* ---------- Tillstånd ---------- */

const S = {
  lage: "steg",      // "steg" = steg för steg, "direkt" = räkna direkt (nivå 2)
  niva: null,
  uppgift: null,
  fel: 0,            // antal fel på aktuell uppgift
  losningVisad: false,
};

const NIVAER = [
  { nr: 1, namn: "Enhetsomvandling", info: "g, mg, µg, liter och ml", klar: true },
  { nr: 2, namn: "Antal tabletter", info: "Dos ÷ styrka = mängd", klar: true },
  { nr: 3, namn: "Flytande läkemedel", info: "Hur många ml?", klar: false },
  { nr: 4, namn: "Olika enheter", info: "Gör om först, räkna sedan", klar: false },
  { nr: 5, namn: "Är svaret rimligt?", info: "Bedöm en kollegas uträkning", klar: false },
  { nr: 6, namn: "Läkemedelslistan", info: "Läs av och räkna", klar: false },
];

/* ---------- Startsidan ---------- */

function visaStart() {
  S.niva = null;
  hemknapp.hidden = true;
  const lista = NIVAER.map((n) => `
    <button type="button" class="niva" data-niva="${n.nr}" ${n.klar ? "" : "disabled"}>
      <span class="nr">${n.nr}</span>
      <span><span class="namn">${n.namn}</span><span class="info">${n.klar ? n.info : "Kommer snart"}</span></span>
      ${n.klar ? `<span class="poang">${statistik[n.nr] || 0} klara</span>` : ""}
    </button>`).join("");

  app.innerHTML = `
    <h2>Välj vad du vill öva</h2>
    <p class="ingress">Räkna i din egen takt. Fel är bra – då ser du vad du behöver öva på. Tryck på understrukna ord för en förklaring.</p>
    <p class="raknare" style="margin:18px 0 0">Arbetssätt för nivå 2:</p>
    <div class="lage" role="group" aria-label="Arbetssätt för nivå 2" style="margin-top:6px">
      <button type="button" data-lage="steg" aria-pressed="${S.lage === "steg"}">Steg för steg</button>
      <button type="button" data-lage="direkt" aria-pressed="${S.lage === "direkt"}">Räkna direkt</button>
    </div>
    <div class="nivaer">${lista}</div>
    <button type="button" class="nollstall" id="nollstall">Nollställ mina klara uppgifter</button>`;

  app.querySelectorAll("[data-lage]").forEach((b) => b.addEventListener("click", () => {
    S.lage = b.dataset.lage;
    visaStart();
  }));
  app.querySelectorAll("[data-niva]").forEach((b) => b.addEventListener("click", () => startaNiva(Number(b.dataset.niva))));
  document.getElementById("nollstall").addEventListener("click", () => {
    statistik = {};
    sparaStatistik(statistik);
    visaStart();
  });
}

hemknapp.addEventListener("click", () => { window.speechSynthesis && window.speechSynthesis.cancel(); visaStart(); app.focus(); });

function startaNiva(nr) {
  S.niva = nr;
  hemknapp.hidden = false;
  nyUppgift();
}

function nyUppgift() {
  S.fel = 0;
  S.losningVisad = false;
  if (S.niva === 1) nyOmvandling();
  else if (S.niva === 2) nyTablettuppgift();
}

function rubrik(niva) {
  const n = NIVAER.find((x) => x.nr === niva);
  return `<h2>Nivå ${n.nr}: ${n.namn}</h2><p class="raknare">Klara uppgifter: ${statistik[niva] || 0}</p>`;
}

function aterkoppling(ruta, typ, html) {
  ruta.innerHTML = `<div class="aterkoppling ${typ}" role="status">${html}</div>`;
}

function visaNyUppgiftKnapp(behallare) {
  const k = document.createElement("div");
  k.className = "knappar";
  k.innerHTML = `<button type="button" class="knapp primar" id="nasta">Ny uppgift →</button>`;
  behallare.appendChild(k);
  const b = document.getElementById("nasta");
  b.addEventListener("click", nyUppgift);
  b.focus();
}

function vidEnter(input, funktion) {
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); funktion(); } });
}

/* ---------- Nivå 1: enhetsomvandling ---------- */

function nyOmvandling() {
  const o = slump(OMVANDLINGAR);
  const varde = slump(o.varden);
  S.uppgift = { ...o, varde, svar: rund(varde * o.faktor) };
  const u = S.uppgift;

  const lasText = `Omvandla ${tal(varde)} ${ENHETSNAMN[u.fran]} till ${ENHETSNAMN[u.till]}.`;

  app.innerHTML = `
    ${rubrik(1)}
    <div class="uppgift">
      <p class="rad">Omvandla <strong>${tal(varde)} ${u.fran}</strong> till <strong>${u.till}</strong>.</p>
      <p class="ingress">${ord(ENHETSNAMN[u.fran], u.fran)} betyder ${ENHETSNAMN[u.fran]}. ${ord(ENHETSNAMN[u.till], u.till)} betyder ${ENHETSNAMN[u.till]}.</p>
      ${lasUppKnapp(lasText)}
    </div>
    <div class="falt">
      <label for="svar">Ditt svar</label>
      <input type="text" id="svar" inputmode="decimal" autocomplete="off" spellcheck="false">
      <span class="enhet">${u.till}</span>
    </div>
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Kontrollera</button>
      <button type="button" class="knapp" id="hjalp">Visa hjälp</button>
    </div>
    <div id="hjalpruta"></div>
    <div id="fb"></div>
    <div id="efter"></div>`;

  const input = document.getElementById("svar");
  document.getElementById("kontrollera").addEventListener("click", kontrolleraOmvandling);
  document.getElementById("hjalp").addEventListener("click", visaTrappa);
  vidEnter(input, kontrolleraOmvandling);
  input.focus();
}

function visaTrappa() {
  document.getElementById("hjalpruta").innerHTML = `
    <div class="aterkoppling info">
      <p><strong>Ett steg är 1000.</strong></p>
      <p>g &nbsp;—×1000→&nbsp; mg &nbsp;—×1000→&nbsp; µg</p>
      <p>l &nbsp;—×1000→&nbsp; ml</p>
      <p>Åt andra hållet delar du med 1000. Mindre enhet ger större tal.</p>
    </div>`;
}

function kontrolleraOmvandling() {
  if (S.losningVisad) return;
  const u = S.uppgift;
  const svar = lasTal(document.getElementById("svar").value);
  const fb = document.getElementById("fb");

  if (isNaN(svar)) {
    aterkoppling(fb, "info", "<p>Skriv ett tal. Du kan använda komma, till exempel 0,5.</p>");
    return;
  }

  if (lika(svar, u.svar)) {
    const forst = S.fel === 0;
    aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${tal(u.varde)} ${u.fran} = ${tal(u.svar)} ${u.till}.</p>`);
    noteraKlar(1);
    S.losningVisad = true;
    if (!forst) fb.querySelector("p").insertAdjacentHTML("afterend", "<p>Bra att du inte gav upp.</p>");
    visaNyUppgiftKnapp(document.getElementById("efter"));
    return;
  }

  S.fel++;
  const storre = u.faktor > 1; // går från större till mindre enhet
  let ledtrad;
  if (lika(svar, rund(u.varde / u.faktor))) {
    ledtrad = storre
      ? `Du har räknat åt fel håll. ${u.fran} är en större enhet än ${u.till}. Från större till mindre enhet blir talet <strong>större</strong>.`
      : `Du har räknat åt fel håll. ${u.fran} är en mindre enhet än ${u.till}. Från mindre till större enhet blir talet <strong>mindre</strong>.`;
  } else if (lika(svar, u.varde)) {
    ledtrad = "Du har inte ändrat talet. När enheten byts måste talet också ändras.";
  } else if ([10, 100, 10000, 100000].some((f) => lika(svar, rund(u.svar * f)) || lika(svar, rund(u.svar / f)))) {
    ledtrad = "Nästan! Kontrollera var kommat hamnar. Ett steg är 1000 – flytta kommat tre steg.";
  } else {
    ledtrad = "Inte rätt. Tryck på <em>Visa hjälp</em> om du vill se trappan.";
  }

  if (S.fel >= 3) {
    visaOmvandlingLosning(ledtrad);
  } else {
    aterkoppling(fb, "fel", `<p>${ledtrad}</p><p>Försök igen.</p>`);
    document.getElementById("svar").select();
  }
}

function visaOmvandlingLosning(ledtrad) {
  const u = S.uppgift;
  const fb = document.getElementById("fb");
  const storre = u.faktor > 1;
  const steg = Math.round(Math.log10(storre ? u.faktor : 1 / u.faktor) / 3);
  const op = storre ? "×" : "÷";
  const tusen = steg === 2 ? "1 000 000" : "1000";
  aterkoppling(fb, "fel", `
    <p>${ledtrad}</p>
    <div class="losning">
      <strong>Så här räknar du:</strong>
      <ol>
        <li>${u.fran} är en ${storre ? "större" : "mindre"} enhet än ${u.till}.</li>
        <li>${steg === 2 ? "Det är två steg, och varje steg är 1000." : "Det är ett steg, och ett steg är 1000."} Därför ${storre ? "multiplicerar" : "delar"} du med ${tusen}.</li>
        <li>${tal(u.varde)} ${op} ${tusen} = <strong>${tal(u.svar)} ${u.till}</strong></li>
      </ol>
    </div>`);
  S.losningVisad = true;
  visaNyUppgiftKnapp(document.getElementById("efter"));
}

/* ---------- Nivå 2: antal tabletter ---------- */

function nyTablettuppgift() {
  // Ungefär var femte uppgift går inte att lösa med de tabletter som finns.
  if (Math.random() < 0.2) {
    const g = slump(GAR_INTE);
    S.uppgift = { ...g, garInte: true, kvot: rund(g.dos / g.styrka) };
  } else {
    const p = slump(PREPARAT);
    const dos = slump(p.doser);
    S.uppgift = { ...p, dos, garInte: false, kvot: rund(dos / p.styrka) };
  }
  const u = S.uppgift;
  const formP = plural(u.form);
  const lasText = `Ordination: ${u.namn} ${tal(u.dos)} ${ENHETSNAMN[u.enhet]}. Förpackning: ${formP} à ${tal(u.styrka)} ${ENHETSNAMN[u.enhet]}. Hur många ${formP} ger du?`;

  app.innerHTML = `
    ${rubrik(2)}
    <div class="uppgift">
      <p class="rad"><strong>${ord("ordination", "Ordination")}:</strong> ${u.namn} ${tal(u.dos)} ${u.enhet}</p>
      <p class="rad"><strong>${ord("förpackning", "Förpackning")}:</strong> ${formP} ${ord("à")} ${tal(u.styrka)} ${u.enhet}</p>
      <p class="fraga">Hur många ${formP} ger du?</p>
      ${lasUppKnapp(lasText)}
    </div>
    <div id="arbete"></div>
    <div id="efter"></div>`;

  if (S.lage === "direkt") tablettDirekt();
  else tablettSteg1();
}

function garInteKnapp() {
  return `<button type="button" class="knapp ga-inte" id="garinte">Det går inte – kontakta sjuksköterskan</button>`;
}

function berakningsFalt(id, enhetText, forText) {
  return `
    <div class="falt">
      ${forText ? `<label for="${id}">${forText}</label>` : `<label for="${id}">Ditt svar</label>`}
      <input type="text" id="${id}" inputmode="decimal" autocomplete="off" spellcheck="false">
      <span class="enhet">${enhetText}</span>
    </div>`;
}

// Bedömer svaret på mängden. Returnerar true när uppgiften är klar.
function bedomMangd(svar, tryckteGarInte, fb) {
  const u = S.uppgift;
  const formP = plural(u.form);

  if (tryckteGarInte) {
    if (u.garInte) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt tänkt!</strong> ${u.varfor}</p><p>Dela eller avrunda aldrig en dos på egen hand. Kontakta sjuksköterskan.</p>`);
      return "klar";
    }
    S.fel++;
    aterkoppling(fb, "fel", `<p>Den här dosen går att ge. Räkna dos ÷ styrka: ${tal(u.dos)} ÷ ${tal(u.styrka)}.</p>`);
    return "fel";
  }

  if (isNaN(svar)) {
    aterkoppling(fb, "info", "<p>Skriv ett tal, eller tryck på <em>Det går inte</em> om dosen inte går att ge.</p>");
    return "ogiltigt";
  }

  if (u.garInte) {
    if (Math.abs(svar - u.kvot) < 0.01) {
      aterkoppling(fb, "info", `<p>Du har räknat rätt: ${tal(u.dos)} ÷ ${tal(u.styrka)} ${lika(u.kvot, rund(Math.round(u.kvot * 100) / 100)) ? "=" : "≈"} ${tal(u.kvot, 2)}. Men kan du ge ${tal(svar, 2)} ${u.form}?</p><p>Tänk efter och svara igen.</p>`);
      return "nastan";
    }
    S.fel++;
    if (Number.isInteger(svar) || lika(svar * 2, Math.round(svar * 2))) {
      aterkoppling(fb, "fel", `<p>Räkna efter: ${tal(svar)} × ${tal(u.styrka)} ${u.enhet} = ${tal(rund(svar * u.styrka))} ${u.enhet}. Det är inte ${tal(u.dos)} ${u.enhet}.</p>`);
    } else {
      aterkoppling(fb, "fel", `<p>Inte rätt. Räkna dos ÷ styrka och titta på svaret: går det att ge?</p>`);
    }
    return "fel";
  }

  if (lika(svar, u.kvot)) {
    let extra = "";
    if (u.kvot >= 3) extra = `<p>${tal(u.kvot)} ${formP} är många. Dubbelkolla alltid när det blir fler än 2–3 per gång.</p>`;
    aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${tal(u.dos)} ÷ ${tal(u.styrka)} = ${tal(u.kvot)} ${antalForm(u.kvot, u.form)}.</p>${extra}`);
    return "klar";
  }

  S.fel++;
  let ledtrad;
  if (lika(svar, rund(u.styrka / u.dos))) {
    ledtrad = `Du har räknat styrka ÷ dos. Det ska vara <strong>dos ÷ styrka</strong>: det du ska ge delat med det som finns i en ${u.form}.`;
  } else if (lika(svar, rund(u.styrka * u.dos))) {
    ledtrad = "Du har multiplicerat. För att få fram mängden delar du: <strong>dos ÷ styrka</strong>.";
  } else {
    ledtrad = `Inte rätt. Räkna dos ÷ styrka: ${tal(u.dos)} ÷ ${tal(u.styrka)}.`;
  }
  aterkoppling(fb, "fel", `<p>${ledtrad}</p>`);
  return "fel";
}

function tablettLosningHtml() {
  const u = S.uppgift;
  const formP = plural(u.form);
  const sista = u.garInte
    ? `<li>${tal(u.dos)} ÷ ${tal(u.styrka)} ${lika(u.kvot, rund(Math.round(u.kvot * 100) / 100)) ? "=" : "≈"} ${tal(u.kvot, 2)}. Det går inte att ge. <strong>Kontakta sjuksköterskan.</strong></li>`
    : `<li>${tal(u.dos)} ${u.enhet} ÷ ${tal(u.styrka)} ${u.enhet} = <strong>${tal(u.kvot)} ${antalForm(u.kvot, u.form)}</strong></li>`;
  return `
    <div class="losning">
      <strong>Så här räknar du:</strong>
      <ol>
        <li>Dos = ${tal(u.dos)} ${u.enhet} (ordinationen). Styrka = ${tal(u.styrka)} ${u.enhet} per ${u.form} (förpackningen).</li>
        <li>Du söker mängden: hur många ${formP}.</li>
        <li>Täck över M i triangeln. Kvar blir D ÷ S.</li>
        ${sista}
      </ol>
    </div>`;
}

function avslutaTablett(resultat) {
  const fb = document.getElementById("fb");
  if (resultat === "klar") {
    if (!S.losningVisad) noteraKlar(2);
    S.losningVisad = true;
    lasAlla();
    visaNyUppgiftKnapp(document.getElementById("efter"));
  } else if (resultat === "fel" && S.fel >= 3) {
    fb.querySelector(".aterkoppling").insertAdjacentHTML("beforeend", tablettLosningHtml());
    S.losningVisad = true;
    lasAlla();
    visaNyUppgiftKnapp(document.getElementById("efter"));
  }
}

function lasAlla() {
  app.querySelectorAll("#arbete input, #arbete button").forEach((e) => { e.disabled = true; });
}

/* Räkna direkt */

function tablettDirekt() {
  const u = S.uppgift;
  document.getElementById("arbete").innerHTML = `
    ${berakningsFalt("svar", plural(u.form))}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Kontrollera</button>
      ${garInteKnapp()}
    </div>
    <div id="fb"></div>`;
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.losningVisad) return;
    const r = bedomMangd(lasTal(input.value), garInte, document.getElementById("fb"));
    avslutaTablett(r);
    if (r === "fel" && !S.losningVisad) input.select();
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  document.getElementById("garinte").addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

/* Steg för steg */

function stegBlock(nr, titel, innehall) {
  const d = document.createElement("section");
  d.className = "steg aktiv";
  d.id = `steg${nr}`;
  d.innerHTML = `<div class="stegrubrik">${nr}. ${titel}</div>${innehall}<div class="stegfb"></div>`;
  document.getElementById("arbete").appendChild(d);
  return d;
}

function stegKlart(block) {
  block.classList.remove("aktiv");
  block.classList.add("klar");
  block.querySelectorAll("input, button").forEach((e) => { e.disabled = true; });
}

function tablettSteg1() {
  const u = S.uppgift;
  const b = stegBlock(1, "Vad vet jag?", `
    <div class="falt"><label for="dos">${ord("dos", "Dos")}</label>
      <input type="text" id="dos" inputmode="decimal" autocomplete="off"><span class="enhet">${u.enhet}</span></div>
    <div class="falt"><label for="styrka">${ord("styrka", "Styrka")}</label>
      <input type="text" id="styrka" inputmode="decimal" autocomplete="off"><span class="enhet">${u.enhet} per ${u.form}</span></div>
    <div class="knappar"><button type="button" class="knapp primar" id="k1">Nästa steg</button></div>`);
  const fb = b.querySelector(".stegfb");
  const kolla = () => {
    const d = lasTal(document.getElementById("dos").value);
    const s = lasTal(document.getElementById("styrka").value);
    if (lika(d, u.dos) && lika(s, u.styrka)) {
      fb.innerHTML = "";
      stegKlart(b);
      tablettSteg2();
    } else if (lika(d, u.styrka) && lika(s, u.dos)) {
      aterkoppling(fb, "fel", "<p>Du har bytt plats. <strong>Dosen</strong> står i ordinationen. <strong>Styrkan</strong> står på förpackningen.</p>");
    } else {
      aterkoppling(fb, "fel", "<p>Titta i uppgiften igen. Dosen står vid Ordination, styrkan vid Förpackning.</p>");
    }
  };
  document.getElementById("k1").addEventListener("click", kolla);
  vidEnter(document.getElementById("dos"), () => document.getElementById("styrka").focus());
  vidEnter(document.getElementById("styrka"), kolla);
  document.getElementById("dos").focus();
}

function tablettSteg2() {
  const u = S.uppgift;
  const formP = plural(u.form);
  const b = stegBlock(2, "Vad söker jag?", `
    <div class="val">
      <button type="button" data-v="dos">Dosen</button>
      <button type="button" data-v="styrka">Styrkan</button>
      <button type="button" data-v="mangd">Mängden – hur många ${formP} jag ska ge</button>
    </div>`);
  const fb = b.querySelector(".stegfb");
  b.querySelectorAll("[data-v]").forEach((knapp) => knapp.addEventListener("click", (e) => {
    const v = knapp.dataset.v;
    if (v === "mangd") {
      knapp.classList.add("valt-ratt");
      fb.innerHTML = "";
      stegKlart(b);
      tablettSteg3();
    } else {
      knapp.classList.add("valt-fel");
      const text = v === "dos"
        ? "Dosen vet du redan – den står i ordinationen."
        : "Styrkan vet du redan – den står på förpackningen.";
      aterkoppling(fb, "fel", `<p>${text}</p>`);
    }
  }));
  b.querySelector("[data-v]").focus();
}

function tablettSteg3() {
  const b = stegBlock(3, "Triangeln", `
    <p>Täck över det du söker i triangeln. Hur räknar du?</p>
    <div class="val">
      <button type="button" data-v="ds">Dos ÷ Styrka</button>
      <button type="button" data-v="sd">Styrka ÷ Dos</button>
      <button type="button" data-v="gang">Dos × Styrka</button>
    </div>
    <div id="rakna"></div>`);
  const fb = b.querySelector(".stegfb");
  b.querySelectorAll("[data-v]").forEach((knapp) => knapp.addEventListener("click", () => {
    if (knapp.dataset.v === "ds") {
      knapp.classList.add("valt-ratt");
      b.querySelectorAll("[data-v]").forEach((k) => { k.disabled = true; });
      fb.innerHTML = "";
      tablettRakna(b);
    } else {
      knapp.classList.add("valt-fel");
      aterkoppling(fb, "fel", "<p>Täck över <strong>M</strong> (mängd) i triangeln. Kvar blir D över S: dos delat med styrka.</p>");
    }
  }));
  b.querySelector("[data-v]").focus();
}

function tablettRakna(block) {
  const u = S.uppgift;
  const ruta = block.querySelector("#rakna");
  ruta.innerHTML = `
    ${berakningsFalt("svar", plural(u.form), `${tal(u.dos)} ÷ ${tal(u.styrka)} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Kontrollera</button>
      ${garInteKnapp()}
    </div>
    <div id="fb"></div>`;
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.losningVisad) return;
    const r = bedomMangd(lasTal(input.value), garInte, document.getElementById("fb"));
    if (r === "klar" && !u.garInte) {
      stegKlart(block);
      tablettSteg4(lasTal(input.value));
    } else {
      avslutaTablett(r);
      if (r === "klar") stegKlart(block);
      else if (r === "fel" && !S.losningVisad) input.select();
    }
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  document.getElementById("garinte").addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

function tablettSteg4(antal) {
  const u = S.uppgift;
  const b = stegBlock(4, `Är svaret ${ord("rimligt")}?`, `
    <p>Räkna tillbaka och se om du kommer till dosen.</p>
    ${berakningsFalt("kontroll", u.enhet, `${tal(antal)} × ${tal(u.styrka)} =`)}
    <div class="knappar"><button type="button" class="knapp primar" id="k4">Kontrollera</button></div>`);
  const fb = b.querySelector(".stegfb");
  const input = document.getElementById("kontroll");
  const kolla = () => {
    const v = lasTal(input.value);
    if (lika(v, u.dos)) {
      aterkoppling(fb, "ratt", `<p><strong>Det stämmer!</strong> ${tal(antal)} × ${tal(u.styrka)} ${u.enhet} = ${tal(u.dos)} ${u.enhet}, precis som i ordinationen. Svaret är rimligt.</p>`);
      stegKlart(b);
      if (!S.losningVisad) noteraKlar(2);
      S.losningVisad = true;
      visaNyUppgiftKnapp(document.getElementById("efter"));
    } else if (isNaN(v)) {
      aterkoppling(fb, "info", "<p>Skriv ett tal.</p>");
    } else {
      aterkoppling(fb, "fel", `<p>Räkna en gång till: ${tal(antal)} × ${tal(u.styrka)}.</p>`);
      input.select();
    }
  };
  document.getElementById("k4").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}

/* ---------- Start ---------- */

visaStart();
