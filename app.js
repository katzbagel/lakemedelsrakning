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
  { nr: 3, namn: "Flytande läkemedel", info: "Hur många ml?", klar: true },
  { nr: 4, namn: "Olika enheter", info: "Gör om först, räkna sedan", klar: true },
  { nr: 5, namn: "Är svaret rimligt?", info: "Bedöm en kollegas uträkning", klar: true },
  { nr: 6, namn: "Läkemedelslistan", info: "Läs av och räkna", klar: true },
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
    <p class="raknare" style="margin:18px 0 0">Arbetssätt för nivå 2–4:</p>
    <div class="lage" role="group" aria-label="Arbetssätt för nivå 2–4" style="margin-top:6px">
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
  else if (S.niva >= 2 && S.niva <= 4) nyMangdUppgift(S.niva);
  else if (S.niva === 5) nyRimlighet();
  else if (S.niva === 6) nyLista();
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

/* ---------- Gemensamt för nivå 2–4: räkna ut mängden ---------- */

const BAS = { "g": 1e6, "mg": 1e3, "µg": 1 };
function omvandla(varde, fran, till) { return rund(varde * BAS[fran] / BAS[till]); }

// Bygger en uppgift. Fälten:
// namn, flytande, form, beredning, styrka, enhet (styrkans enhet),
// ordDos/ordEnhet (det som står i ordinationen), dos (omräknad till styrkans enhet),
// kvot (rätt mängd), garInte, varfor.
function byggMangd(niva) {
  let u;
  if (niva === 2) {
    if (Math.random() < 0.2) {
      const g = slump(GAR_INTE);
      u = { ...g, ordDos: g.dos, ordEnhet: g.enhet, garInte: true };
    } else {
      const p = slump(PREPARAT);
      const dos = slump(p.doser);
      u = { ...p, dos, ordDos: dos, ordEnhet: p.enhet, garInte: false };
    }
  } else if (niva === 3) {
    const p = slump(FLYTANDE);
    const dos = slump(p.doser);
    u = { ...p, flytande: true, dos, ordDos: dos, ordEnhet: p.enhet, garInte: false };
  } else {
    if (Math.random() < 0.15) {
      const g = slump(OLIKA_GAR_INTE);
      u = { ...g, garInte: true };
    } else {
      u = { ...slump(OLIKA_ENHETER), garInte: false };
    }
    u.dos = omvandla(u.ordDos, u.ordEnhet, u.enhet);
  }
  u.niva = niva;
  u.kvot = rund(u.dos / u.styrka);
  return u;
}

// Texter som beror på om det är tabletter, kapslar eller flytande.
function mangdEnhet(u) { return u.flytande ? "ml" : plural(u.form); }
function mangdText(u, n) { return u.flytande ? `${tal(n)} ml` : `${tal(n)} ${antalForm(n, u.form)}`; }
function perText(u) { return u.flytande ? "ml" : u.form; }
function forpackningText(u, medOrd) {
  if (u.flytande) return `${medOrd ? ord("oral lösning", u.beredning) : u.beredning} ${tal(u.styrka)} ${u.enhet}/ml`;
  return `${plural(u.form)} ${medOrd ? ord("à") : "à"} ${tal(u.styrka)} ${u.enhet}`;
}
function forpackningLas(u) {
  if (u.flytande) return `${u.beredning} ${tal(u.styrka)} ${ENHETSNAMN[u.enhet]} per milliliter`;
  return `${plural(u.form)} à ${tal(u.styrka)} ${ENHETSNAMN[u.enhet]}`;
}
function behoverOmvandling(u) { return u.ordEnhet !== u.enhet; }

function nyMangdUppgift(niva) {
  S.uppgift = byggMangd(niva);
  S.stegNr = 0;
  const u = S.uppgift;
  const fraga = `Hur många ${mangdEnhet(u)} ger du?`;
  const lasText = `Ordination: ${u.namn} ${tal(u.ordDos)} ${ENHETSNAMN[u.ordEnhet]}. Förpackning: ${forpackningLas(u)}. ${fraga}`;

  app.innerHTML = `
    ${rubrik(niva)}
    <div class="uppgift">
      <p class="rad"><strong>${ord("ordination", "Ordination")}:</strong> ${u.namn} ${tal(u.ordDos)} ${u.ordEnhet}</p>
      <p class="rad"><strong>${ord("förpackning", "Förpackning")}:</strong> ${forpackningText(u, true)}</p>
      <p class="fraga">${fraga}</p>
      ${lasUppKnapp(lasText)}
    </div>
    <div id="arbete"></div>
    <div id="efter"></div>`;

  if (S.lage === "direkt") mangdDirekt();
  else mangdSteg1();
}

function garInteKnapp() {
  return `<button type="button" class="knapp ga-inte" id="garinte">Det går inte – kontakta sjuksköterskan</button>`;
}

function berakningsFalt(id, enhetText, forText) {
  return `
    <div class="falt">
      <label for="${id}">${forText || "Ditt svar"}</label>
      <input type="text" id="${id}" inputmode="decimal" autocomplete="off" spellcheck="false">
      <span class="enhet">${enhetText}</span>
    </div>`;
}

function likhetsTecken(x) { return lika(x, rund(Math.round(x * 100) / 100)) ? "=" : "≈"; }

// Bedömer mängden. Returnerar "klar", "fel", "nastan" eller "ogiltigt".
function bedomMangd(svar, tryckteGarInte, fb) {
  const u = S.uppgift;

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
    aterkoppling(fb, "info", u.flytande
      ? "<p>Skriv ett tal. Du kan använda komma, till exempel 2,5.</p>"
      : "<p>Skriv ett tal, eller tryck på <em>Det går inte</em> om dosen inte går att ge.</p>");
    return "ogiltigt";
  }

  if (u.garInte) {
    if (Math.abs(svar - u.kvot) < 0.01) {
      aterkoppling(fb, "info", `<p>Du har räknat rätt: ${tal(u.dos)} ÷ ${tal(u.styrka)} ${likhetsTecken(u.kvot)} ${tal(u.kvot, 2)}. Men kan du ge ${tal(svar, 2)} ${u.form}?</p><p>Tänk efter och svara igen.</p>`);
      return "nastan";
    }
    S.fel++;
    aterkoppling(fb, "fel", `<p>Räkna efter: ${tal(svar)} × ${tal(u.styrka)} ${u.enhet} = ${tal(rund(svar * u.styrka))} ${u.enhet}. Det är inte ${tal(u.dos)} ${u.enhet}.</p>`);
    return "fel";
  }

  if (lika(svar, u.kvot)) {
    let extra = "";
    if (!u.flytande && u.kvot >= 3) extra = `<p>${mangdText(u, u.kvot)} är många. Dubbelkolla alltid när det blir fler än 2–3 per gång.</p>`;
    aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${tal(u.dos)} ÷ ${tal(u.styrka)} = ${mangdText(u, u.kvot)}.</p>${extra}`);
    return "klar";
  }

  S.fel++;
  let ledtrad;
  if (behoverOmvandling(u) && (lika(svar, rund(u.ordDos / u.styrka)) || lika(svar, rund(u.kvot * 1000)) || lika(svar, rund(u.kvot / 1000)))) {
    ledtrad = `Dos och styrka har olika enheter. Gör först om ${tal(u.ordDos)} ${u.ordEnhet} till ${u.enhet}, räkna sedan.`;
  } else if (lika(svar, rund(u.styrka / u.dos))) {
    ledtrad = `Du har räknat styrka ÷ dos. Det ska vara <strong>dos ÷ styrka</strong>: det du ska ge delat med det som finns i en ${perText(u)}.`;
  } else if (lika(svar, rund(u.styrka * u.dos))) {
    ledtrad = "Du har multiplicerat. För att få fram mängden delar du: <strong>dos ÷ styrka</strong>.";
  } else if (lika(svar, rund(u.kvot * 10)) || lika(svar, rund(u.kvot / 10))) {
    ledtrad = "Nästan! Kontrollera var kommat hamnar.";
  } else if (behoverOmvandling(u)) {
    ledtrad = `Inte rätt. Gör om dosen till ${u.enhet} först, räkna sedan dos ÷ styrka.`;
  } else {
    ledtrad = `Inte rätt. Räkna dos ÷ styrka: ${tal(u.dos)} ÷ ${tal(u.styrka)}.`;
  }
  aterkoppling(fb, "fel", `<p>${ledtrad}</p>`);
  return "fel";
}

function mangdLosningHtml() {
  const u = S.uppgift;
  const omv = behoverOmvandling(u)
    ? `<li>Gör om till samma enhet: ${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet}.</li>`
    : "";
  const sista = u.garInte
    ? `<li>${tal(u.dos)} ÷ ${tal(u.styrka)} ${likhetsTecken(u.kvot)} ${tal(u.kvot, 2)}. Det går inte att ge. <strong>Kontakta sjuksköterskan.</strong></li>`
    : `<li>${tal(u.dos)} ${u.enhet} ÷ ${tal(u.styrka)} ${u.enhet}${u.flytande ? "/ml" : ""} = <strong>${mangdText(u, u.kvot)}</strong></li>`;
  return `
    <div class="losning">
      <strong>Så här räknar du:</strong>
      <ol>
        <li>Dos = ${tal(u.ordDos)} ${u.ordEnhet} (ordinationen). Styrka = ${tal(u.styrka)} ${u.enhet} per ${perText(u)} (förpackningen).</li>
        ${omv}
        <li>Du söker mängden: hur många ${mangdEnhet(u)}.</li>
        <li>Täck över M i triangeln. Kvar blir D ÷ S.</li>
        ${sista}
      </ol>
    </div>`;
}

function lasAlla() {
  app.querySelectorAll("#arbete input, #arbete button").forEach((e) => { e.disabled = true; });
}

function avslutaMangd(resultat) {
  const fb = document.getElementById("fb");
  if (resultat === "klar") {
    if (!S.losningVisad) noteraKlar(S.niva);
    S.losningVisad = true;
    lasAlla();
    visaNyUppgiftKnapp(document.getElementById("efter"));
  } else if (resultat === "fel" && S.fel >= 3) {
    fb.querySelector(".aterkoppling").insertAdjacentHTML("beforeend", mangdLosningHtml());
    S.losningVisad = true;
    lasAlla();
    visaNyUppgiftKnapp(document.getElementById("efter"));
  }
}

/* Räkna direkt */

function mangdDirekt() {
  const u = S.uppgift;
  document.getElementById("arbete").innerHTML = `
    ${berakningsFalt("svar", mangdEnhet(u))}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Kontrollera</button>
      ${u.niva !== 3 ? garInteKnapp() : ""}
    </div>
    <div id="fb"></div>`;
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.losningVisad) return;
    const r = bedomMangd(lasTal(input.value), garInte, document.getElementById("fb"));
    avslutaMangd(r);
    if (r === "fel" && !S.losningVisad) input.select();
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  const gi = document.getElementById("garinte");
  if (gi) gi.addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

/* Steg för steg */

function stegBlock(titel, innehall) {
  S.stegNr++;
  const d = document.createElement("section");
  d.className = "steg aktiv";
  d.id = `steg${S.stegNr}`;
  d.innerHTML = `<div class="stegrubrik">${S.stegNr}. ${titel}</div>${innehall}<div class="stegfb"></div>`;
  document.getElementById("arbete").appendChild(d);
  return d;
}

function stegKlart(block) {
  block.classList.remove("aktiv");
  block.classList.add("klar");
  block.querySelectorAll("input, button").forEach((e) => { e.disabled = true; });
}

function mangdSteg1() {
  const u = S.uppgift;
  const b = stegBlock("Vad vet jag?", `
    <div class="falt"><label for="dos">${ord("dos", "Dos")}</label>
      <input type="text" id="dos" inputmode="decimal" autocomplete="off"><span class="enhet">${u.ordEnhet}</span></div>
    <div class="falt"><label for="styrka">${ord("styrka", "Styrka")}</label>
      <input type="text" id="styrka" inputmode="decimal" autocomplete="off"><span class="enhet">${u.enhet} per ${perText(u)}</span></div>
    <div class="knappar"><button type="button" class="knapp primar" id="k1">Nästa steg</button></div>`);
  b.dataset.steg = "vet";
  const fb = b.querySelector(".stegfb");
  const kolla = () => {
    const d = lasTal(document.getElementById("dos").value);
    const s = lasTal(document.getElementById("styrka").value);
    if (lika(d, u.ordDos) && lika(s, u.styrka)) {
      fb.innerHTML = "";
      stegKlart(b);
      mangdSteg2();
    } else if (lika(d, u.styrka) && lika(s, u.ordDos)) {
      aterkoppling(fb, "fel", "<p>Du har bytt plats. <strong>Dosen</strong> står i ordinationen. <strong>Styrkan</strong> står på förpackningen.</p>");
    } else {
      aterkoppling(fb, "fel", "<p>Titta i uppgiften igen. Dosen står vid Ordination, styrkan vid Förpackning. Skriv bara talen.</p>");
    }
  };
  document.getElementById("k1").addEventListener("click", kolla);
  vidEnter(document.getElementById("dos"), () => document.getElementById("styrka").focus());
  vidEnter(document.getElementById("styrka"), kolla);
  document.getElementById("dos").focus();
}

function mangdSteg2() {
  const u = S.uppgift;
  const b = stegBlock("Vad söker jag?", `
    <div class="val">
      <button type="button" data-v="dos">Dosen</button>
      <button type="button" data-v="styrka">Styrkan</button>
      <button type="button" data-v="mangd">Mängden – hur många ${mangdEnhet(u)} jag ska ge</button>
    </div>`);
  const fb = b.querySelector(".stegfb");
  b.querySelectorAll("[data-v]").forEach((knapp) => knapp.addEventListener("click", () => {
    const v = knapp.dataset.v;
    if (v === "mangd") {
      knapp.classList.add("valt-ratt");
      fb.innerHTML = "";
      stegKlart(b);
      if (behoverOmvandling(u)) mangdStegEnhet();
      else mangdStegTriangel();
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

function mangdStegEnhet() {
  const u = S.uppgift;
  const b = stegBlock("Samma enhet?", `
    <p>Dosen står i <strong>${u.ordEnhet}</strong> men styrkan i <strong>${u.enhet}</strong>. Gör om dosen till ${u.enhet} först.</p>
    ${berakningsFalt("omv", u.enhet, `${tal(u.ordDos)} ${u.ordEnhet} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kenh">Nästa steg</button>
      <button type="button" class="knapp" id="trappa">Visa hjälp</button>
    </div>
    <div id="hjalpruta"></div>`);
  const fb = b.querySelector(".stegfb");
  const input = document.getElementById("omv");
  let felHar = 0;
  const kolla = () => {
    const v = lasTal(input.value);
    if (lika(v, u.dos)) {
      fb.innerHTML = "";
      stegKlart(b);
      mangdStegTriangel();
      return;
    }
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    felHar++;
    const storre = BAS[u.ordEnhet] > BAS[u.enhet];
    let text;
    if (lika(v, omvandla(u.ordDos, u.enhet, u.ordEnhet))) {
      text = storre
        ? `Fel håll. ${u.ordEnhet} är en större enhet än ${u.enhet}, så talet ska bli <strong>större</strong>.`
        : `Fel håll. ${u.ordEnhet} är en mindre enhet än ${u.enhet}, så talet ska bli <strong>mindre</strong>.`;
    } else {
      text = `Ett steg är 1000. Från ${u.ordEnhet} till ${u.enhet}: ${storre ? "× 1000" : "÷ 1000"}.`;
    }
    if (felHar >= 3) text += ` Rätt svar: ${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet}. Skriv in det och gå vidare.`;
    aterkoppling(fb, "fel", `<p>${text}</p>`);
    input.select();
  };
  document.getElementById("kenh").addEventListener("click", kolla);
  document.getElementById("trappa").addEventListener("click", visaTrappa);
  vidEnter(input, kolla);
  input.focus();
}

function mangdStegTriangel() {
  const b = stegBlock("Triangeln", `
    <p>Täck över det du söker i triangeln. Hur räknar du?</p>
    <div class="val">
      <button type="button" data-v="ds">Dos ÷ Styrka</button>
      <button type="button" data-v="sd">Styrka ÷ Dos</button>
      <button type="button" data-v="gang">Dos × Styrka</button>
    </div>
    <div class="rakna"></div>`);
  const fb = b.querySelector(".stegfb");
  b.querySelectorAll("[data-v]").forEach((knapp) => knapp.addEventListener("click", () => {
    if (knapp.dataset.v === "ds") {
      knapp.classList.add("valt-ratt");
      b.querySelectorAll("[data-v]").forEach((k) => { k.disabled = true; });
      fb.innerHTML = "";
      mangdRakna(b);
    } else {
      knapp.classList.add("valt-fel");
      aterkoppling(fb, "fel", "<p>Täck över <strong>M</strong> (mängd) i triangeln. Kvar blir D över S: dos delat med styrka.</p>");
    }
  }));
  b.querySelector("[data-v]").focus();
}

function mangdRakna(block) {
  const u = S.uppgift;
  block.querySelector(".rakna").innerHTML = `
    ${berakningsFalt("svar", mangdEnhet(u), `${tal(u.dos)} ÷ ${tal(u.styrka)} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Kontrollera</button>
      ${u.niva !== 3 ? garInteKnapp() : ""}
    </div>
    <div id="fb"></div>`;
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.losningVisad) return;
    const v = lasTal(input.value);
    const r = bedomMangd(v, garInte, document.getElementById("fb"));
    if (r === "klar" && !u.garInte) {
      stegKlart(block);
      mangdStegRimligt(v);
    } else {
      avslutaMangd(r);
      if (r === "klar") stegKlart(block);
      else if (r === "fel" && !S.losningVisad) input.select();
    }
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  const gi = document.getElementById("garinte");
  if (gi) gi.addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

function mangdStegRimligt(antal) {
  const u = S.uppgift;
  const b = stegBlock(`Är svaret ${ord("rimligt")}?`, `
    <p>Räkna tillbaka och se om du kommer till dosen.</p>
    ${berakningsFalt("kontroll", u.enhet, `${tal(antal)} × ${tal(u.styrka)} =`)}
    <div class="knappar"><button type="button" class="knapp primar" id="krim">Kontrollera</button></div>`);
  const fb = b.querySelector(".stegfb");
  const input = document.getElementById("kontroll");
  const kolla = () => {
    const v = lasTal(input.value);
    if (lika(v, u.dos)) {
      const omv = behoverOmvandling(u) ? ` (= ${tal(u.ordDos)} ${u.ordEnhet})` : "";
      aterkoppling(fb, "ratt", `<p><strong>Det stämmer!</strong> ${tal(antal)} × ${tal(u.styrka)} ${u.enhet} = ${tal(u.dos)} ${u.enhet}${omv}, precis som i ordinationen. Svaret är rimligt.</p>`);
      stegKlart(b);
      if (!S.losningVisad) noteraKlar(S.niva);
      S.losningVisad = true;
      visaNyUppgiftKnapp(document.getElementById("efter"));
    } else if (isNaN(v)) {
      aterkoppling(fb, "info", "<p>Skriv ett tal.</p>");
    } else {
      aterkoppling(fb, "fel", `<p>Räkna en gång till: ${tal(antal)} × ${tal(u.styrka)}.</p>`);
      input.select();
    }
  };
  document.getElementById("krim").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}

/* ---------- Nivå 5: är svaret rimligt? ---------- */

function nyRimlighet() {
  // Grunduppgift från nivå 2, 3 eller 4 som går att ge.
  let u;
  do { u = byggMangd(slump([2, 3, 4])); } while (u.garInte);

  const typer = ["ratt", "ratt", "omvand", "gang", "komma"];
  if (behoverOmvandling(u)) typer.push("enhet", "enhet");
  let typ, rakning, kollegaSvar;
  // Ett felaktigt svar får aldrig råka bli lika med det rätta (t.ex. 5 × 1 = 5 ÷ 1).
  do {
    typ = slump(typer);
    if (typ === "ratt") { kollegaSvar = u.kvot; rakning = `${tal(u.dos)} ÷ ${tal(u.styrka)} = ${tal(u.kvot)}`; }
    else if (typ === "omvand") { kollegaSvar = rund(u.styrka / u.dos); rakning = `${tal(u.styrka)} ÷ ${tal(u.dos)} = ${tal(kollegaSvar)}`; }
    else if (typ === "gang") { kollegaSvar = rund(u.dos * u.styrka); rakning = `${tal(u.dos)} × ${tal(u.styrka)} = ${tal(kollegaSvar)}`; }
    else if (typ === "komma") { kollegaSvar = rund(u.kvot * 10); rakning = `${tal(u.dos)} ÷ ${tal(u.styrka)} = ${tal(kollegaSvar)}`; }
    else { kollegaSvar = rund(u.ordDos / u.styrka); rakning = `${tal(u.ordDos)} ÷ ${tal(u.styrka)} = ${tal(kollegaSvar)}`; }
  } while (typ !== "ratt" && lika(kollegaSvar, u.kvot));

  S.uppgift = { ...u, typ, kollegaSvar, rakning };
  const lasText = `Ordination: ${u.namn} ${tal(u.ordDos)} ${ENHETSNAMN[u.ordEnhet]}. Förpackning: ${forpackningLas(u)}. Din kollega har räknat ut att patienten ska få ${mangdText(u, kollegaSvar)}. Är det rimligt?`;

  app.innerHTML = `
    ${rubrik(5)}
    <div class="uppgift">
      <p class="rad"><strong>${ord("ordination", "Ordination")}:</strong> ${u.namn} ${tal(u.ordDos)} ${u.ordEnhet}</p>
      <p class="rad"><strong>${ord("förpackning", "Förpackning")}:</strong> ${forpackningText(u, true)}</p>
      <p class="rad" style="margin-top:12px">Din kollega har räknat:<br><strong>${rakning} ${u.flytande ? "ml" : antalForm(kollegaSvar, u.form)}</strong></p>
      <p class="fraga">Är svaret ${ord("rimligt")}?</p>
      ${lasUppKnapp(lasText)}
    </div>
    <div id="arbete">
      <div class="val">
        <button type="button" data-v="ja">Ja, det stämmer</button>
        <button type="button" data-v="nej">Nej, det stämmer inte</button>
      </div>
      <div id="fb"></div>
    </div>
    <div id="efter"></div>`;

  const knappar = app.querySelectorAll("#arbete [data-v]");
  knappar.forEach((k) => k.addEventListener("click", () => {
    const sagtRatt = k.dataset.v === "ja";
    const arRatt = typ === "ratt";
    const ratt = sagtRatt === arRatt;
    k.classList.add(ratt ? "valt-ratt" : "valt-fel");
    knappar.forEach((x) => { x.disabled = true; });
    if (ratt) noteraKlar(5);
    aterkoppling(document.getElementById("fb"), ratt ? "ratt" : "fel",
      `<p><strong>${ratt ? "Rätt!" : "Inte rätt."}</strong> ${rimlighetForklaring()}</p>`);
    visaNyUppgiftKnapp(document.getElementById("efter"));
  }));
  knappar[0].focus();
}

function rimlighetForklaring() {
  const u = S.uppgift;
  const omv = behoverOmvandling(u) ? `${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet}. ` : "";
  const rattRakning = `Rätt uträkning: ${omv}${tal(u.dos)} ÷ ${tal(u.styrka)} = ${mangdText(u, u.kvot)}.`;
  switch (u.typ) {
    case "ratt": return `Kollegan har räknat rätt. ${rattRakning}`;
    case "omvand": return `Kollegan har räknat styrka ÷ dos. Det ska vara dos ÷ styrka. ${rattRakning}`;
    case "gang": return `Kollegan har multiplicerat dos och styrka. För att få fram mängden delar du: dos ÷ styrka. ${rattRakning}`;
    case "komma": return `Kommat har hamnat fel – svaret är tio gånger för stort. ${rattRakning}`;
    default: return `Kollegan har inte gjort om till samma enhet först. ${rattRakning}`;
  }
}

/* ---------- Nivå 6: läkemedelslistan ---------- */

function blanda(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nyLista() {
  const rader = blanda(LISTA).slice(0, 5);
  const fragor = [];

  KLOCKSLAG.forEach((kl, i) => {
    const summa = rader.reduce((s, r) => s + r.schema[i], 0);
    if (summa > 0) fragor.push({
      text: `Hur många tabletter och kapslar ger du sammanlagt kl ${kl}?`,
      svar: summa, enhet: "st",
      ledtrad: `Läs kolumnen kl ${kl} uppifrån och ner och lägg ihop.`,
      losning: (() => {
        const med = rader.filter((r) => r.schema[i] > 0);
        return med.length === 1
          ? `Kl ${kl} ges bara ${med[0].namn}: ${summa} st`
          : `${med.map((r) => r.schema[i]).join(" + ")} = ${summa} st`;
      })(),
    });
  });

  rader.forEach((r) => {
    const perDygn = r.schema.reduce((s, x) => s + x, 0);
    const formP = plural(r.form);
    const mangd = rund(perDygn * r.styrka);
    fragor.push({
      text: `Hur många ${r.enhet} ${r.namn} får patienten per ${ord("dygn")}?`,
      svar: mangd, enhet: r.enhet,
      ledtrad: `Räkna först hur många ${formP} per dygn (lägg ihop raden). Gånga sedan med styrkan.`,
      losning: `${r.schema.join(" + ")} = ${perDygn} ${antalForm(perDygn, r.form)}. ${perDygn} × ${tal(r.styrka)} ${r.enhet} = ${tal(mangd)} ${r.enhet}`,
    });
    fragor.push({
      text: `Hur många ${formP} ${r.namn} går det åt på en vecka?`,
      svar: perDygn * 7, enhet: formP,
      ledtrad: `Räkna hur många ${formP} per dygn och gånga med 7.`,
      losning: `${r.schema.join(" + ")} = ${perDygn} per dygn. ${perDygn} × 7 = ${perDygn * 7} ${formP}`,
    });
    if (r.enhet === "mg" && mangd >= 1000) {
      fragor.push({
        text: `Hur många gram ${r.namn} får patienten per ${ord("dygn")}?`,
        svar: rund(mangd / 1000), enhet: "g",
        ledtrad: `Räkna ut mg per dygn först. Gör sedan om till gram: ÷ 1000.`,
        losning: `${perDygn} × ${tal(r.styrka)} mg = ${tal(mangd)} mg = ${tal(mangd / 1000)} g`,
      });
    }
  });

  const f = slump(fragor);
  S.uppgift = { rader, fraga: f };

  const tabell = `
    <div style="overflow-x:auto">
    <table class="lista">
      <caption>${ord("läkemedelslista", "Läkemedelslista")} – Patient: Test Testsson</caption>
      <thead><tr><th scope="col">Läkemedel</th>${KLOCKSLAG.map((k) => `<th scope="col">${k}</th>`).join("")}</tr></thead>
      <tbody>
        ${rader.map((r) => `<tr><th scope="row">${r.form === "kapsel" ? "K" : "T"} ${r.namn} ${tal(r.styrka)} ${r.enhet}</th>${r.schema.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}
      </tbody>
    </table>
    </div>
    <p class="raknare">T = tablett, K = kapsel. Siffrorna visar antal vid varje klockslag.</p>`;

  app.innerHTML = `
    ${rubrik(6)}
    <div class="uppgift">
      ${tabell}
      <p class="fraga">${f.text}</p>
    </div>
    <div id="arbete">
      ${berakningsFalt("svar", f.enhet)}
      <div class="knappar"><button type="button" class="knapp primar" id="kontrollera">Kontrollera</button></div>
      <div id="fb"></div>
    </div>
    <div id="efter"></div>`;

  const input = document.getElementById("svar");
  const kolla = () => {
    if (S.losningVisad) return;
    const v = lasTal(input.value);
    const fb = document.getElementById("fb");
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    if (lika(v, f.svar)) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${f.losning}.</p>`);
      noteraKlar(6);
      S.losningVisad = true;
      lasAlla();
      visaNyUppgiftKnapp(document.getElementById("efter"));
      return;
    }
    S.fel++;
    if (S.fel >= 3) {
      aterkoppling(fb, "fel", `<p>${f.ledtrad}</p><div class="losning"><strong>Så här räknar du:</strong><p>${f.losning}.</p></div>`);
      S.losningVisad = true;
      lasAlla();
      visaNyUppgiftKnapp(document.getElementById("efter"));
    } else {
      aterkoppling(fb, "fel", `<p>${f.ledtrad}</p><p>Försök igen.</p>`);
      input.select();
    }
  };
  document.getElementById("kontrollera").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}


/* ---------- Start ---------- */

visaStart();
