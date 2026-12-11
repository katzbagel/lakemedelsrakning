"use strict";

/* ================= Hjälpfunktioner ================= */

const app = document.getElementById("app");
const hemknapp = document.getElementById("hemknapp");

function slump(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

// Tar bort flyttalsbrus, t.ex. 0.30000000000000004.
function rund(x) { return Math.round(x * 1e9) / 1e9; }

// Tal med svenskt komma.
function tal(x, decimaler) {
  const max = decimaler === undefined ? 6 : decimaler;
  return rund(x).toLocaleString("sv-SE", { maximumFractionDigits: max });
}

// Läser ett svar. Tillåter komma eller punkt, mellanslag och text efter talet.
function lasTal(text) {
  const t = String(text).replace(/[\s ]/g, "").replace(",", ".").replace(/[^0-9.\-]/g, "");
  if (t === "" || t === "." || t === "-") return NaN;
  if ((t.match(/\./g) || []).length > 1) return NaN;
  return Number(t);
}

function lika(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); }

function plural(form) { return form === "kapsel" ? "kapslar" : "tabletter"; }
function antalForm(n, form) { return lika(n, 1) ? form : plural(form); }

function ord(term, visas) {
  return `<button type="button" class="ord" data-term="${term}">${visas || term}</button>`;
}

function vidEnter(input, funktion) {
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); funktion(); } });
}

function aterkoppling(ruta, typ, html) {
  ruta.innerHTML = `<div class="aterkoppling ${typ}" role="status">${html}</div>`;
}

function svarsFalt(id, enhetText, etikett) {
  return `
    <div class="falt">
      <label for="${id}">${etikett || "Ditt svar"}</label>
      <input type="text" id="${id}" inputmode="decimal" autocomplete="off" spellcheck="false">
      <span class="enhet">${enhetText}</span>
    </div>`;
}

/* ================= Sparad statistik (bara i webbläsaren) ================= */

const NYCKEL = "lakemedelsrakning-v1";

function laddaStatistik() {
  try {
    const s = JSON.parse(localStorage.getItem(NYCKEL));
    if (s && typeof s === "object") return s;
  } catch (e) { /* privat läge */ }
  return {};
}
function sparaStatistik(s) { try { localStorage.setItem(NYCKEL, JSON.stringify(s)); } catch (e) { /* ignoreras */ } }

let statistik = laddaStatistik();
function noteraKlar(niva) { statistik[niva] = (statistik[niva] || 0) + 1; sparaStatistik(statistik); }

/* ================= Uppläsning och ordförklaringar ================= */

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
  if (l) lasUpp(l.dataset.las);
});
document.getElementById("ordruta-stang").addEventListener("click", () => { ordruta.hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") ordruta.hidden = true; });

/* ================= Bilder: enhetstrappa, kommat och triangeln ================= */

const KEDJOR = [["g", "mg", "µg"], ["l", "ml"]];

// Trappan med enheterna. Markerar var man börjar och var man ska.
function trappaHtml(fran, till, neutral) {
  const kedja = KEDJOR.find((k) => k.includes(fran) && k.includes(till)) || KEDJOR[0];
  const a = kedja.indexOf(fran), b = kedja.indexOf(till);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const delar = [];
  kedja.forEach((e, i) => {
    const klass = e === fran ? "fran" : e === till ? "till" : "";
    delar.push(`<span class="trapp-enhet ${klass}">${e}</span>`);
    if (i < kedja.length - 1) {
      const aktiv = !neutral && i >= lo && i < hi;
      const pil = a < b ? "→" : "←";
      const text = a < b ? "× 1000" : "÷ 1000";
      delar.push(`<span class="trapp-pil ${aktiv ? "aktiv" : ""}">${aktiv ? pil : "→"}<small>${aktiv ? text : "× 1000"}</small></span>`);
    }
  });
  const storre = a < b;
  if (neutral) return `
    <div class="trappa"><div class="trapp-rad">${delar.join("")}</div>
      <p class="trapp-text">Varje steg åt höger är × 1000. Åt vänster är ÷ 1000.</p></div>`;
  return `
    <div class="trappa" aria-label="Från ${fran} till ${till}">
      <div class="trapp-rad">${delar.join("")}</div>
      <p class="trapp-text">Från <strong>${fran}</strong> till <strong>${till}</strong>:
        ${storre ? "mindre enhet → talet blir <strong>större</strong> (× 1000)" : "större enhet → talet blir <strong>mindre</strong> (÷ 1000)"}</p>
    </div>`;
}

// Visar hur kommat flyttas tre steg. Bara för ett steg (× eller ÷ 1000).
function kommaHtml(varde, fran, till) {
  const hoger = BAS_ALLA[fran] > BAS_ALLA[till];
  let [hel, dec] = String(rund(varde)).split(".");
  dec = dec || "";
  let fore, efter;
  if (hoger) {
    dec = dec.padEnd(3, "0");
    fore = { siffror: (hel + dec).split(""), komma: hel.length };
    efter = { siffror: fore.siffror, komma: hel.length + 3 };
  } else {
    hel = hel.padStart(4, "0");
    fore = { siffror: (hel + dec).split(""), komma: hel.length };
    efter = { siffror: fore.siffror, komma: hel.length - 3 };
  }
  const rad = (r, markera) => {
    let html = "";
    r.siffror.forEach((s, i) => {
      if (i === r.komma) html += `<span class="komma ${markera ? "ny" : ""}">,</span>`;
      html += `<span class="siffra">${s}</span>`;
    });
    if (r.komma === r.siffror.length) html += `<span class="komma ${markera ? "ny" : ""}">,</span>`;
    return html;
  };
  const resultat = rund(hoger ? varde * 1000 : varde / 1000);
  return `
    <div class="kommabild">
      <p><strong>Flytta kommat 3 steg ${hoger ? "åt höger" : "åt vänster"}.</strong> ${hoger ? "Fyll på med nollor om det behövs." : "Sätt nollor framför om det behövs."}</p>
      <div class="komma-rad"><span class="komma-etikett">${tal(varde)} ${fran}</span>${rad(fore, false)}</div>
      <div class="komma-pil">${hoger ? "kommat hoppar → → →" : "← ← ← kommat hoppar"}</div>
      <div class="komma-rad"><span class="komma-etikett">${tal(resultat)} ${till}</span>${rad(efter, true)}</div>
    </div>`;
}

const BAS_ALLA = { "g": 1e6, "mg": 1e3, "µg": 1, "l": 1000, "ml": 1 };

// Triangeln. Det man söker är täckt.
function triangelHtml(tackt) {
  const f = (bokstav) => (tackt === bokstav ? "#2f4a52" : "#ffffff");
  const t = (bokstav) => (tackt === bokstav ? "#ffffff" : "#1f1f1f");
  return `
    <svg class="triangel" viewBox="0 0 220 170" role="img" aria-label="Triangeln: D överst, S och M nederst">
      <polygon points="110,6 214,164 6,164" fill="#c6d7db" stroke="#2f4a52" stroke-width="3"/>
      <line x1="58" y1="86" x2="162" y2="86" stroke="#2f4a52" stroke-width="3"/>
      <line x1="110" y1="86" x2="110" y2="164" stroke="#2f4a52" stroke-width="3"/>
      <circle cx="110" cy="58" r="21" fill="${f("D")}"/><text x="110" y="66" text-anchor="middle" font-size="24" font-weight="bold" fill="${t("D")}">D</text>
      <circle cx="72" cy="128" r="21" fill="${f("S")}"/><text x="72" y="136" text-anchor="middle" font-size="24" font-weight="bold" fill="${t("S")}">S</text>
      <circle cx="148" cy="128" r="21" fill="${f("M")}"/><text x="148" y="136" text-anchor="middle" font-size="24" font-weight="bold" fill="${t("M")}">M</text>
    </svg>
    <p class="triangel-text">D = dos &nbsp; S = styrka &nbsp; M = mängd (antal)</p>`;
}

/* ================= Rimlighet ================= */

function tumreglerHtml(flytande) {
  return `
    <details class="tumregler">
      <summary>Är svaret rimligt? Tumregler</summary>
      <ul>
        ${flytande
          ? "<li>Oftast blir det några få ml.</li><li>Svar som 0,01 ml eller 500 ml är fel. Räkna igen.</li>"
          : "<li>Oftast ger man <strong>1 eller 2</strong> tabletter.</li><li>3 eller fler? Räkna igen och fråga sjuksköterskan.</li><li>Svar som 0,002 eller 500 tabletter är alltid fel.</li>"}
        <li>Räkna tillbaka: antal × styrka ska bli dosen.</li>
        <li>Osäker? Ge inte. Fråga sjuksköterskan.</li>
      </ul>
    </details>`;
}

/* ================= Tillstånd och nivåer ================= */

const S = { lage: "steg", niva: null, uppgift: null, fel: 0, klar: false };

const NIVAER = [
  { nr: 1, namn: "Gör om enheter", info: "g, mg, µg, liter och ml" },
  { nr: 2, namn: "Antal tabletter", info: "Dos ÷ styrka" },
  { nr: 3, namn: "Rimligt eller inte?", info: "Har kollegan räknat rätt?" },
  { nr: 4, namn: "Flytande läkemedel", info: "Hur många ml?" },
  { nr: 5, namn: "Olika enheter", info: "Gör om först, räkna sedan" },
  { nr: 6, namn: "Läkemedelslistan", info: "Läs av och räkna" },
  { nr: 7, namn: "Utmaning: infusion och spädning", info: "För dig som vill läsa vidare till sjuksköterska", utmaning: true },
];

function visaStart() {
  S.niva = null;
  hemknapp.hidden = true;
  const lista = NIVAER.map((n) => `
    ${n.utmaning ? '<p class="utmaning-rubrik">Vill du ha mer?</p>' : ""}
    <button type="button" class="niva ${n.utmaning ? "utmaning" : ""}" data-niva="${n.nr}">
      <span class="nr">${n.utmaning ? "★" : n.nr}</span>
      <span><span class="namn">${n.namn}</span><span class="info">${n.info}</span></span>
      <span class="poang">${statistik[n.nr] || 0} klara</span>
    </button>`).join("");

  app.innerHTML = `
    <h2>Vad vill du öva på?</h2>
    <p class="ingress">Räkna i din egen takt. Det gör inget att det blir fel. Tryck på understrukna ord så får du en förklaring.</p>
    <p class="raknare" style="margin:18px 0 0">Hur vill du räkna (nivå 2, 4 och 5)?</p>
    <div class="lage" role="group" aria-label="Hur vill du räkna" style="margin-top:6px">
      <button type="button" data-lage="steg" aria-pressed="${S.lage === "steg"}">Steg för steg</button>
      <button type="button" data-lage="direkt" aria-pressed="${S.lage === "direkt"}">Räkna direkt</button>
    </div>
    <div class="nivaer">${lista}</div>
    <button type="button" class="nollstall" id="nollstall">Nollställ mina klara uppgifter</button>`;

  app.querySelectorAll("[data-lage]").forEach((b) => b.addEventListener("click", () => { S.lage = b.dataset.lage; visaStart(); }));
  app.querySelectorAll("[data-niva]").forEach((b) => b.addEventListener("click", () => startaNiva(Number(b.dataset.niva))));
  document.getElementById("nollstall").addEventListener("click", () => { statistik = {}; sparaStatistik(statistik); visaStart(); });
}

hemknapp.addEventListener("click", () => { if (kanLasaUpp) window.speechSynthesis.cancel(); visaStart(); app.focus(); });

function startaNiva(nr) { S.niva = nr; hemknapp.hidden = false; nyUppgift(); }

function nyUppgift() {
  S.fel = 0;
  S.klar = false;
  if (S.niva === 1) nyOmvandling();
  else if (S.niva === 2) nyMangdUppgift(2);
  else if (S.niva === 3) nyRimlighet();
  else if (S.niva === 4) nyMangdUppgift(4);
  else if (S.niva === 5) nyMangdUppgift(5);
  else if (S.niva === 6) nyLista();
  else if (S.niva === 7) nyUtmaning();
  window.scrollTo(0, 0);
}

function rubrik(niva) {
  const n = NIVAER.find((x) => x.nr === niva);
  return `<h2>${n.namn}</h2><p class="raknare">${n.utmaning ? "Utmaning" : `Nivå ${n.nr}`} · Klara: ${statistik[niva] || 0}</p>`;
}

function visaNyUppgiftKnapp() {
  const efter = document.getElementById("efter");
  efter.innerHTML = `<div class="knappar"><button type="button" class="knapp primar" id="nasta">Ny uppgift →</button></div>`;
  const b = document.getElementById("nasta");
  b.addEventListener("click", nyUppgift);
  b.focus();
}

function lasArbete() {
  app.querySelectorAll("#arbete input, #arbete button:not(.ord)").forEach((e) => { e.disabled = true; });
}

function klar(raknas) {
  if (S.klar) return;
  S.klar = true;
  if (raknas) noteraKlar(S.niva);
  lasArbete();
  visaNyUppgiftKnapp();
}

/* ================= Nivå 1: gör om enheter ================= */

function nyOmvandling() {
  const o = slump(OMVANDLINGAR);
  const varde = slump(o.varden);
  S.uppgift = { ...o, varde, svar: rund(varde * o.faktor), storre: o.faktor > 1 };
  const u = S.uppgift;
  const lasText = `Gör om ${tal(varde)} ${ENHETSNAMN[u.fran]} till ${ENHETSNAMN[u.till]}.`;

  app.innerHTML = `
    ${rubrik(1)}
    <div class="uppgift">
      <p class="rad">Gör om <strong>${tal(varde)} ${u.fran}</strong> till <strong>${u.till}</strong>.</p>
      <p class="ingress">${ord(ENHETSNAMN[u.fran], u.fran)} = ${ENHETSNAMN[u.fran]} &nbsp;·&nbsp; ${ord(ENHETSNAMN[u.till], u.till)} = ${ENHETSNAMN[u.till]}</p>
      ${lasUppKnapp(lasText)}
    </div>
    <div id="trappruta">${trappaHtml(u.fran, u.till, true)}</div>
    <div id="arbete">
      <section class="steg aktiv" id="del1">
        <div class="stegrubrik">1. Blir talet större eller mindre?</div>
        <div class="val">
          <button type="button" data-v="storre">Större</button>
          <button type="button" data-v="mindre">Mindre</button>
        </div>
        <div class="stegfb"></div>
      </section>
    </div>
    <div id="efter"></div>`;

  const del1 = document.getElementById("del1");
  del1.querySelectorAll("[data-v]").forEach((k) => k.addEventListener("click", () => {
    const valdeStorre = k.dataset.v === "storre";
    if (valdeStorre === u.storre) {
      k.classList.add("valt-ratt");
      del1.querySelectorAll("[data-v]").forEach((x) => { x.disabled = true; });
      del1.classList.replace("aktiv", "klar");
      document.getElementById("trappruta").innerHTML = trappaHtml(u.fran, u.till);
      aterkoppling(del1.querySelector(".stegfb"), "ratt", `<p>Ja! ${u.fran} till ${u.till}: talet blir <strong>${u.storre ? "större (× 1000)" : "mindre (÷ 1000)"}</strong>.</p>`);
      omvandlingDel2();
    } else {
      k.classList.add("valt-fel");
      aterkoppling(del1.querySelector(".stegfb"), "fel",
        `<p>Titta på trappan. ${u.storre ? `${u.fran} är en större enhet än ${u.till}. Då behövs det <strong>fler</strong> ${u.till}.` : `${u.fran} är en mindre enhet än ${u.till}. Då behövs det <strong>färre</strong> ${u.till}.`}</p>`);
    }
  }));
  del1.querySelector("[data-v]").focus();
}

function omvandlingDel2() {
  const u = S.uppgift;
  const sektion = document.createElement("section");
  sektion.className = "steg aktiv";
  sektion.innerHTML = `
    <div class="stegrubrik">2. Räkna</div>
    ${svarsFalt("svar", u.till, `${tal(u.varde)} ${u.fran} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Svara</button>
      <button type="button" class="knapp" id="hjalp">Visa hur</button>
    </div>
    <div id="hjalpruta"></div>
    <div id="fb"></div>`;
  document.getElementById("arbete").appendChild(sektion);
  const input = document.getElementById("svar");
  document.getElementById("kontrollera").addEventListener("click", kontrolleraOmvandling);
  document.getElementById("hjalp").addEventListener("click", () => {
    document.getElementById("hjalpruta").innerHTML = kommaHtml(u.varde, u.fran, u.till);
  });
  vidEnter(input, kontrolleraOmvandling);
  input.focus();
}

function kontrolleraOmvandling() {
  if (S.klar) return;
  const u = S.uppgift;
  const svar = lasTal(document.getElementById("svar").value);
  const fb = document.getElementById("fb");

  if (isNaN(svar)) { aterkoppling(fb, "info", "<p>Skriv ett tal. Du kan skriva komma, till exempel 0,5.</p>"); return; }

  if (lika(svar, u.svar)) {
    aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${tal(u.varde)} ${u.fran} = ${tal(u.svar)} ${u.till}.</p>`);
    klar(true);
    return;
  }

  S.fel++;
  let ledtrad;
  if (lika(svar, rund(u.varde / u.faktor))) ledtrad = `Fel håll. Talet ska bli <strong>${u.storre ? "större" : "mindre"}</strong>.`;
  else if (lika(svar, u.varde)) ledtrad = "Du har inte ändrat talet. Det måste ändras när enheten byts.";
  else if ([10, 100, 10000].some((f) => lika(svar, rund(u.svar * f)) || lika(svar, rund(u.svar / f)))) ledtrad = "Nästan! Kommat ska flyttas exakt <strong>3 steg</strong>.";
  else ledtrad = "Inte rätt.";

  if (S.fel >= 2) {
    aterkoppling(fb, "fel", `<p>${ledtrad} Så här gör du:</p>${kommaHtml(u.varde, u.fran, u.till)}<p><strong>Svar: ${tal(u.svar)} ${u.till}</strong></p>`);
    klar(false);
  } else {
    aterkoppling(fb, "fel", `<p>${ledtrad} Försök igen, eller tryck på <em>Visa hur</em>.</p>`);
    document.getElementById("svar").select();
  }
}

/* ================= Nivå 2, 4 och 5: räkna ut antal ================= */

function omvandla(varde, fran, till) { return rund(varde * BAS_ALLA[fran] / BAS_ALLA[till]); }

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
  } else if (niva === 4) {
    const p = slump(FLYTANDE);
    const dos = slump(p.doser);
    u = { ...p, flytande: true, dos, ordDos: dos, ordEnhet: p.enhet, garInte: false };
  } else {
    u = Math.random() < 0.15 ? { ...slump(OLIKA_GAR_INTE), garInte: true } : { ...slump(OLIKA_ENHETER), garInte: false };
    u.dos = omvandla(u.ordDos, u.ordEnhet, u.enhet);
  }
  u.niva = niva;
  u.kvot = rund(u.dos / u.styrka);
  return u;
}

function mangdEnhet(u) { return u.flytande ? "ml" : plural(u.form); }
function mangdText(u, n) { return u.flytande ? `${tal(n)} ml` : `${tal(n)} ${antalForm(n, u.form)}`; }
function perText(u) { return u.flytande ? "ml" : u.form; }
function behoverOmvandling(u) { return u.ordEnhet !== u.enhet; }
function forpackningText(u, medOrd) {
  if (u.flytande) return `${medOrd ? ord("oral lösning", u.beredning) : u.beredning} ${tal(u.styrka)} ${u.enhet}/ml`;
  return `${plural(u.form)} ${medOrd ? ord("à") : "à"} ${tal(u.styrka)} ${u.enhet}`;
}
function forpackningLas(u) {
  if (u.flytande) return `${u.beredning} ${tal(u.styrka)} ${ENHETSNAMN[u.enhet]} per milliliter`;
  return `${plural(u.form)} à ${tal(u.styrka)} ${ENHETSNAMN[u.enhet]}`;
}
function likhetsTecken(x) { return lika(x, rund(Math.round(x * 100) / 100)) ? "=" : "≈"; }

function uppgiftsrutaHtml(u, fraga) {
  return `
    <div class="uppgift">
      <p class="rad" id="rad-ord"><strong>${ord("ordination", "Ordination")}:</strong> ${u.namn} ${tal(u.ordDos)} ${u.ordEnhet}</p>
      <p class="rad" id="rad-forp"><strong>${ord("förpackning", "Förpackning")}:</strong> ${forpackningText(u, true)}</p>
      <p class="fraga">${fraga}</p>
      ${lasUppKnapp(`Ordination: ${u.namn} ${tal(u.ordDos)} ${ENHETSNAMN[u.ordEnhet]}. Förpackning: ${forpackningLas(u)}. ${fraga}`)}
    </div>`;
}

function nyMangdUppgift(niva) {
  S.uppgift = byggMangd(niva);
  const u = S.uppgift;
  const fraga = `Hur många ${mangdEnhet(u)} ger du?`;
  app.innerHTML = `
    ${rubrik(niva)}
    ${uppgiftsrutaHtml(u, fraga)}
    ${tumreglerHtml(u.flytande)}
    <div id="arbete"></div>
    <div id="efter"></div>`;
  if (S.lage === "direkt") mangdDirekt();
  else mangdStegStart();
}

function garInteKnapp() {
  return `<button type="button" class="knapp ga-inte" id="garinte">Det går inte – fråga sjuksköterskan</button>`;
}

// Bedömer antalet. Returnerar "klar", "fel", "nastan" eller "ogiltigt".
function bedomMangd(svar, tryckteGarInte, fb) {
  const u = S.uppgift;

  if (tryckteGarInte) {
    if (u.garInte) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt tänkt!</strong> ${u.varfor}</p><p>Dela eller avrunda aldrig själv. Fråga sjuksköterskan.</p>`);
      return "klar";
    }
    S.fel++;
    aterkoppling(fb, "fel", `<p>Den här dosen går att ge. Räkna dos ÷ styrka.</p>`);
    return "fel";
  }

  if (isNaN(svar)) {
    aterkoppling(fb, "info", "<p>Skriv ett tal.</p>");
    return "ogiltigt";
  }

  if (u.garInte) {
    if (Math.abs(svar - u.kvot) < 0.01) {
      aterkoppling(fb, "info", `<p>Du har räknat rätt: ${tal(u.dos)} ÷ ${tal(u.styrka)} ${likhetsTecken(u.kvot)} ${tal(u.kvot, 2)}.</p><p><strong>Men kan du ge ${tal(svar, 2)} ${u.form}?</strong> Tänk efter och svara igen.</p>`);
      return "nastan";
    }
    S.fel++;
    aterkoppling(fb, "fel", `<p>Kolla: ${tal(svar)} × ${tal(u.styrka)} ${u.enhet} = ${tal(rund(svar * u.styrka))} ${u.enhet}. Det blir inte ${tal(u.dos)} ${u.enhet}.</p>`);
    return "fel";
  }

  if (lika(svar, u.kvot)) {
    aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${tal(u.dos)} ÷ ${tal(u.styrka)} = ${mangdText(u, u.kvot)}.</p>`);
    return "klar";
  }

  S.fel++;
  let ledtrad;
  if (behoverOmvandling(u) && (lika(svar, rund(u.ordDos / u.styrka)) || lika(svar, rund(u.kvot * 1000)) || lika(svar, rund(u.kvot / 1000)))) {
    ledtrad = `Dosen och styrkan har olika enheter. Gör om ${tal(u.ordDos)} ${u.ordEnhet} till ${u.enhet} först.`;
  } else if (lika(svar, rund(u.styrka / u.dos))) {
    ledtrad = "Du har räknat styrka ÷ dos. Det ska vara <strong>dos ÷ styrka</strong>.";
  } else if (lika(svar, rund(u.styrka * u.dos))) {
    ledtrad = "Du har gångrat. Det ska vara <strong>dos ÷ styrka</strong>.";
  } else if (lika(svar, rund(u.kvot * 10)) || lika(svar, rund(u.kvot / 10))) {
    ledtrad = "Nästan! Kolla var kommat hamnar.";
  } else {
    ledtrad = `Inte rätt. Räkna dos ÷ styrka.`;
  }
  aterkoppling(fb, "fel", `<p>${ledtrad}</p>`);
  return "fel";
}

function mangdLosningHtml() {
  const u = S.uppgift;
  const omv = behoverOmvandling(u) ? `<li>Gör om: ${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet}.</li>` : "";
  const sista = u.garInte
    ? `<li>${tal(u.dos)} ÷ ${tal(u.styrka)} ${likhetsTecken(u.kvot)} ${tal(u.kvot, 2)}. Det går inte att ge. <strong>Fråga sjuksköterskan.</strong></li>`
    : `<li>${tal(u.dos)} ÷ ${tal(u.styrka)} = <strong>${mangdText(u, u.kvot)}</strong></li>
       <li>Kolla: ${tal(u.kvot)} × ${tal(u.styrka)} = ${tal(u.dos)} ${u.enhet}. Det stämmer.</li>`;
  return `
    <div class="losning">
      <strong>Så här räknar du:</strong>
      <ol>
        <li>Dos ${tal(u.ordDos)} ${u.ordEnhet}. Styrka ${tal(u.styrka)} ${u.enhet} per ${perText(u)}.</li>
        ${omv}
        ${sista}
      </ol>
    </div>`;
}

/* Räkna direkt */

function mangdDirekt() {
  const u = S.uppgift;
  document.getElementById("arbete").innerHTML = `
    ${svarsFalt("svar", mangdEnhet(u))}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Svara</button>
      ${u.flytande ? "" : garInteKnapp()}
    </div>
    <div id="fb"></div>`;
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.klar) return;
    const fb = document.getElementById("fb");
    const r = bedomMangd(lasTal(input.value), garInte, fb);
    if (r === "klar") {
      if (!u.garInte) fb.querySelector(".aterkoppling").insertAdjacentHTML("beforeend",
        `<p class="kolla">✓ Rimligt? ${tal(u.kvot)} × ${tal(u.styrka)} ${u.enhet} = ${tal(u.dos)} ${u.enhet}. Det är dosen.</p>`);
      klar(true);
    } else if (r === "fel" && S.fel >= 3) {
      fb.querySelector(".aterkoppling").insertAdjacentHTML("beforeend", mangdLosningHtml());
      klar(false);
    } else if (r === "fel") input.select();
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  const gi = document.getElementById("garinte");
  if (gi) gi.addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

/* Steg för steg */

let STEG = [];      // stegens namn i ordning
let stegIndex = 0;  // aktuellt steg

function mangdStegStart() {
  const u = S.uppgift;
  STEG = ["Vad vet jag?", "Vad ska jag räkna ut?"];
  if (behoverOmvandling(u)) STEG.push("Samma enhet?");
  STEG.push("Räkna", "Är det rimligt?");
  stegIndex = 0;
  document.getElementById("arbete").innerHTML = `
    <ol class="stegrad" aria-label="Steg">${STEG.map((s, i) => `<li data-i="${i}">${s}</li>`).join("")}</ol>
    <div id="stegen"></div>`;
  stegVet();
}

function uppdateraStegrad() {
  document.querySelectorAll(".stegrad li").forEach((li) => {
    const i = Number(li.dataset.i);
    li.className = i < stegIndex ? "gjort" : i === stegIndex ? "nu" : "";
    if (i === stegIndex) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
  });
}

function nyttSteg(innehall, instruktion) {
  uppdateraStegrad();
  const d = document.createElement("section");
  d.className = "steg aktiv";
  d.id = `steg${stegIndex + 1}`;
  d.innerHTML = `
    <div class="stegrubrik">Steg ${stegIndex + 1} av ${STEG.length}: ${STEG[stegIndex]}</div>
    ${instruktion ? `<p class="instruktion">${instruktion}</p>` : ""}
    ${innehall}
    <div class="stegfb"></div>`;
  document.getElementById("stegen").appendChild(d);
  d.scrollIntoView({ block: "nearest", behavior: "smooth" });
  return d;
}

// Fäller ihop ett klart steg till en rad.
function stegGjort(block, sammanfattning) {
  block.className = "steg klar";
  block.innerHTML = `<div class="stegrubrik">Steg ${stegIndex + 1}: ${STEG[stegIndex]}</div><p class="sammanfattning">${sammanfattning}</p>`;
  stegIndex++;
}

function markeraRader(pa) {
  ["rad-ord", "rad-forp"].forEach((id) => { const e = document.getElementById(id); if (e) e.classList.toggle("markerad", pa); });
}

function stegVet() {
  const u = S.uppgift;
  markeraRader(true);
  const b = nyttSteg(`
    <div class="falt"><label for="dos">${ord("dos", "Dos")}</label>
      <input type="text" id="dos" inputmode="decimal" autocomplete="off"><span class="enhet">${u.ordEnhet}</span></div>
    <div class="falt"><label for="styrka">${ord("styrka", "Styrka")}</label>
      <input type="text" id="styrka" inputmode="decimal" autocomplete="off"><span class="enhet">${u.enhet} per ${perText(u)}</span></div>
    <div class="knappar"><button type="button" class="knapp primar" id="k1">Nästa</button></div>`,
    "Titta i rutan ovanför. <strong>Dosen</strong> står vid Ordination. <strong>Styrkan</strong> står vid Förpackning. Skriv bara talen.");
  const fb = b.querySelector(".stegfb");
  const kolla = () => {
    const d = lasTal(document.getElementById("dos").value);
    const s = lasTal(document.getElementById("styrka").value);
    if (lika(d, u.ordDos) && lika(s, u.styrka)) {
      markeraRader(false);
      stegGjort(b, `Dos: ${tal(u.ordDos)} ${u.ordEnhet} · Styrka: ${tal(u.styrka)} ${u.enhet} per ${perText(u)} ✓`);
      stegSoker();
    } else if (lika(d, u.styrka) && lika(s, u.ordDos)) {
      aterkoppling(fb, "fel", "<p>Du har bytt plats på dem. Dosen står vid <strong>Ordination</strong>.</p>");
    } else {
      aterkoppling(fb, "fel", "<p>Titta i rutan igen och skriv av talen.</p>");
    }
  };
  document.getElementById("k1").addEventListener("click", kolla);
  vidEnter(document.getElementById("dos"), () => document.getElementById("styrka").focus());
  vidEnter(document.getElementById("styrka"), kolla);
  document.getElementById("dos").focus();
}

function stegSoker() {
  const u = S.uppgift;
  const b = nyttSteg(`
    <div class="val">
      <button type="button" data-v="dos">Dosen – hur mycket patienten ska ha</button>
      <button type="button" data-v="styrka">Styrkan – hur mycket som finns i en ${perText(u)}</button>
      <button type="button" data-v="mangd">Antal ${mangdEnhet(u)} jag ska ge</button>
    </div>`);
  const fb = b.querySelector(".stegfb");
  b.querySelectorAll("[data-v]").forEach((k) => k.addEventListener("click", () => {
    if (k.dataset.v === "mangd") {
      stegGjort(b, `Jag räknar ut antal ${mangdEnhet(u)} (M) ✓`);
      if (behoverOmvandling(u)) stegEnhet(); else stegRakna();
    } else {
      k.classList.add("valt-fel");
      aterkoppling(fb, "fel", `<p>Den vet du redan. Den står i uppgiften.</p>`);
    }
  }));
  b.querySelector("[data-v]").focus();
}

function stegEnhet() {
  const u = S.uppgift;
  const b = nyttSteg(`
    ${trappaHtml(u.ordEnhet, u.enhet)}
    ${svarsFalt("omv", u.enhet, `${tal(u.ordDos)} ${u.ordEnhet} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kenh">Nästa</button>
      <button type="button" class="knapp" id="visahur">Visa hur</button>
    </div>
    <div id="hjalpruta"></div>`,
    `Dosen står i <strong>${u.ordEnhet}</strong>. Styrkan står i <strong>${u.enhet}</strong>. Gör om dosen till ${u.enhet}.`);
  const fb = b.querySelector(".stegfb");
  const input = document.getElementById("omv");
  let fel = 0;
  const kolla = () => {
    const v = lasTal(input.value);
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    if (lika(v, u.dos)) {
      stegGjort(b, `${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet} ✓`);
      stegRakna();
      return;
    }
    fel++;
    const storre = BAS_ALLA[u.ordEnhet] > BAS_ALLA[u.enhet];
    let text = lika(v, omvandla(u.ordDos, u.enhet, u.ordEnhet))
      ? `Fel håll. Talet ska bli <strong>${storre ? "större" : "mindre"}</strong>.`
      : "Inte rätt.";
    if (fel >= 2) {
      aterkoppling(fb, "fel", `<p>${text} Så här gör du:</p>${kommaHtml(u.ordDos, u.ordEnhet, u.enhet)}<p>Skriv <strong>${tal(u.dos)}</strong> och gå vidare.</p>`);
    } else {
      aterkoppling(fb, "fel", `<p>${text} Titta på trappan, eller tryck på <em>Visa hur</em>.</p>`);
    }
    input.select();
  };
  document.getElementById("kenh").addEventListener("click", kolla);
  document.getElementById("visahur").addEventListener("click", () => {
    document.getElementById("hjalpruta").innerHTML = kommaHtml(u.ordDos, u.ordEnhet, u.enhet);
  });
  vidEnter(input, kolla);
  input.focus();
}

function stegRakna() {
  const u = S.uppgift;
  const b = nyttSteg(`
    <div class="triangel-ruta">${triangelHtml("M")}</div>
    <p>M är täckt. Kvar ser du <strong>D över S</strong>. Det betyder <strong>D ÷ S</strong>.</p>
    ${svarsFalt("svar", mangdEnhet(u), `${tal(u.dos)} ÷ ${tal(u.styrka)} =`)}
    <div class="knappar">
      <button type="button" class="knapp primar" id="kontrollera">Svara</button>
      ${u.flytande ? "" : garInteKnapp()}
    </div>
    <div id="fb"></div>`,
    "Täck över det du söker i triangeln.");
  const input = document.getElementById("svar");
  const kolla = (garInte) => {
    if (S.klar) return;
    const v = lasTal(input.value);
    const fb = document.getElementById("fb");
    const r = bedomMangd(v, garInte, fb);
    if (r === "klar" && !u.garInte) {
      stegGjort(b, `${tal(u.dos)} ÷ ${tal(u.styrka)} = ${mangdText(u, u.kvot)} ✓`);
      stegRimligt();
    } else if (r === "klar") {
      klar(true);
      stegIndex = STEG.length;
      uppdateraStegrad();
    } else if (r === "fel" && S.fel >= 3) {
      fb.querySelector(".aterkoppling").insertAdjacentHTML("beforeend", mangdLosningHtml());
      klar(false);
    } else if (r === "fel") input.select();
  };
  document.getElementById("kontrollera").addEventListener("click", () => kolla(false));
  const gi = document.getElementById("garinte");
  if (gi) gi.addEventListener("click", () => kolla(true));
  vidEnter(input, () => kolla(false));
  input.focus();
}

function stegRimligt() {
  const u = S.uppgift;
  const b = nyttSteg(`
    ${svarsFalt("kontroll", u.enhet, `${tal(u.kvot)} × ${tal(u.styrka)} =`)}
    <div class="knappar"><button type="button" class="knapp primar" id="krim">Svara</button></div>`,
    `Räkna tillbaka: antal × styrka. Blir det dosen? Då är svaret ${ord("rimligt")}.`);
  const fb = b.querySelector(".stegfb");
  const input = document.getElementById("kontroll");
  const kolla = () => {
    const v = lasTal(input.value);
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    if (lika(v, u.dos)) {
      const omv = behoverOmvandling(u) ? ` = ${tal(u.ordDos)} ${u.ordEnhet}` : "";
      stegGjort(b, `${tal(u.kvot)} × ${tal(u.styrka)} = ${tal(u.dos)} ${u.enhet}${omv}. Samma som dosen ✓`);
      uppdateraStegrad();
      const efterRuta = document.createElement("div");
      efterRuta.innerHTML = `<div class="aterkoppling ratt"><p><strong>Klart!</strong> Du ger <strong>${mangdText(u, u.kvot)}</strong>.</p></div>`;
      document.getElementById("stegen").appendChild(efterRuta);
      klar(!S.klar && S.fel < 3);
    } else {
      aterkoppling(fb, "fel", `<p>Räkna igen: ${tal(u.kvot)} × ${tal(u.styrka)}.</p>`);
      input.select();
    }
  };
  document.getElementById("krim").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}

/* ================= Nivå 3: rimligt eller inte? ================= */

function nyRimlighet() {
  let u;
  do { u = byggMangd(slump([2, 2, 4, 5])); } while (u.garInte);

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
  const kollegaText = mangdText(u, kollegaSvar);

  app.innerHTML = `
    ${rubrik(3)}
    <div class="uppgift">
      <p class="rad"><strong>${ord("ordination", "Ordination")}:</strong> ${u.namn} ${tal(u.ordDos)} ${u.ordEnhet}</p>
      <p class="rad"><strong>${ord("förpackning", "Förpackning")}:</strong> ${forpackningText(u, true)}</p>
      <div class="kollega">
        <p>Din kollega har räknat:</p>
        <p class="kollega-rakning">${rakning}</p>
        <p>”Jag ger <strong>${kollegaText}</strong>.”</p>
      </div>
      <p class="fraga">Är det ${ord("rimligt")}?</p>
      ${lasUppKnapp(`Ordination: ${u.namn} ${tal(u.ordDos)} ${ENHETSNAMN[u.ordEnhet]}. Förpackning: ${forpackningLas(u)}. Din kollega säger: jag ger ${kollegaText}. Är det rimligt?`)}
    </div>
    ${tumreglerHtml(u.flytande)}
    <div id="arbete">
      <div class="val">
        <button type="button" data-v="ja">Ja, det stämmer</button>
        <button type="button" data-v="nej">Nej, det stämmer inte</button>
      </div>
      <div id="fb"></div>
      <div id="fortsatt"></div>
    </div>
    <div id="efter"></div>`;

  const knappar = app.querySelectorAll("#arbete [data-v]");
  knappar.forEach((k) => k.addEventListener("click", () => {
    const arRatt = typ === "ratt";
    const sagtJa = k.dataset.v === "ja";
    knappar.forEach((x) => { x.disabled = true; });
    const fb = document.getElementById("fb");
    if (sagtJa === arRatt) {
      k.classList.add("valt-ratt");
      if (arRatt) {
        aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${rimlighetForklaring()}</p>`);
        klar(true);
      } else {
        aterkoppling(fb, "ratt", `<p><strong>Bra! Det stämmer inte.</strong> ${rimlighetFel()}</p><p>Vad blir rätt?</p>`);
        rimlighetRatta();
      }
    } else {
      k.classList.add("valt-fel");
      aterkoppling(fb, "fel", `<p><strong>Titta igen.</strong> ${arRatt ? rimlighetForklaring() : `${rimlighetFel()} ${rattRakning()}`}</p>`);
      klar(false);
    }
  }));
  knappar[0].focus();
}

function rattRakning() {
  const u = S.uppgift;
  const omv = behoverOmvandling(u) ? `${tal(u.ordDos)} ${u.ordEnhet} = ${tal(u.dos)} ${u.enhet}. ` : "";
  return `Rätt: ${omv}${tal(u.dos)} ÷ ${tal(u.styrka)} = ${mangdText(u, u.kvot)}.`;
}

function rimlighetForklaring() {
  const u = S.uppgift;
  return `Kollegan har räknat rätt. Kolla: ${tal(u.kvot)} × ${tal(u.styrka)} = ${tal(u.dos)} ${u.enhet}.`;
}

function rimlighetFel() {
  const u = S.uppgift;
  switch (u.typ) {
    case "omvand": return "Kollegan har räknat styrka ÷ dos. Det ska vara dos ÷ styrka.";
    case "gang": return "Kollegan har gångrat. Det ska vara dos ÷ styrka.";
    case "komma": return "Kommat har hamnat fel. Svaret är 10 gånger för stort.";
    default: return "Kollegan har inte gjort om till samma enhet först.";
  }
}

function rimlighetRatta() {
  const u = S.uppgift;
  const ruta = document.getElementById("fortsatt");
  ruta.innerHTML = `
    ${svarsFalt("svar", mangdEnhet(u), "Rätt svar")}
    <div class="knappar"><button type="button" class="knapp primar" id="kontrollera">Svara</button></div>
    <div id="fb2"></div>`;
  const input = document.getElementById("svar");
  let fel = 0;
  const kolla = () => {
    const v = lasTal(input.value);
    const fb = document.getElementById("fb2");
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    if (lika(v, u.kvot)) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${rattRakning()}</p>`);
      klar(true);
    } else if (++fel >= 2) {
      aterkoppling(fb, "fel", `<p>${rattRakning()}</p>`);
      klar(true);
    } else {
      aterkoppling(fb, "fel", `<p>Inte rätt. Räkna dos ÷ styrka${behoverOmvandling(u) ? ", och gör om enheten först" : ""}.</p>`);
      input.select();
    }
  };
  document.getElementById("kontrollera").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}

/* ================= Nivå 6: läkemedelslistan ================= */

function blanda(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nyLista() {
  const rader = blanda(LISTA).slice(0, 4);
  const fragor = [];

  KLOCKSLAG.forEach((kl, i) => {
    const med = rader.filter((r) => r.schema[i] > 0);
    if (med.length === 0) return;
    const summa = med.reduce((s, r) => s + r.schema[i], 0);
    fragor.push({
      text: `Hur många tabletter och kapslar ger du kl ${kl}?`,
      svar: summa, enhet: "st",
      ledtrad: `Titta i kolumnen ${kl}. Lägg ihop talen uppifrån och ner.`,
      losning: med.length === 1 ? `Kl ${kl} ges bara ${med[0].namn}: ${summa} st` : `${med.map((r) => r.schema[i]).join(" + ")} = ${summa} st`,
    });
  });

  rader.forEach((r) => {
    const perDygn = r.schema.reduce((s, x) => s + x, 0);
    const formP = plural(r.form);
    const mangd = rund(perDygn * r.styrka);
    fragor.push({
      text: `Hur många ${formP} ${r.namn} får patienten per ${ord("dygn")}?`,
      svar: perDygn, enhet: formP,
      ledtrad: `Titta på raden för ${r.namn}. Lägg ihop alla tal på raden.`,
      losning: `${r.schema.join(" + ")} = ${perDygn} ${antalForm(perDygn, r.form)}`,
    });
    fragor.push({
      text: `Hur många ${r.enhet} ${r.namn} får patienten per ${ord("dygn")}?`,
      svar: mangd, enhet: r.enhet,
      ledtrad: `Räkna först hur många ${formP} per dygn. Gånga sedan med styrkan (${tal(r.styrka)} ${r.enhet}).`,
      losning: `${r.schema.join(" + ")} = ${perDygn} ${antalForm(perDygn, r.form)}. ${perDygn} × ${tal(r.styrka)} ${r.enhet} = ${tal(mangd)} ${r.enhet}`,
    });
    if (r.namn === "Alvedon") {
      fragor.push({
        text: `Hur många gram paracetamol (Alvedon) får patienten per ${ord("dygn")}?`,
        svar: rund(mangd / 1000), enhet: "g",
        ledtrad: `Räkna ut mg per dygn först. Gör sedan om till gram: ÷ 1000.`,
        losning: `${perDygn} × 500 mg = ${tal(mangd)} mg = ${tal(mangd / 1000)} g. Det är den högsta dosen för vuxna per dygn`,
      });
    }
  });

  const f = slump(fragor);
  S.uppgift = { rader, fraga: f };

  app.innerHTML = `
    ${rubrik(6)}
    <div class="uppgift">
      <div style="overflow-x:auto">
        <table class="lista">
          <caption>${ord("läkemedelslista", "Läkemedelslista")}</caption>
          <thead><tr><th scope="col">Läkemedel</th>${KLOCKSLAG.map((k) => `<th scope="col">${k}</th>`).join("")}</tr></thead>
          <tbody>
            ${rader.map((r) => `<tr><th scope="row">${r.form === "kapsel" ? "K" : "T"} ${r.namn} ${tal(r.styrka)} ${r.enhet}</th>${r.schema.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p class="raknare">T = tablett, K = kapsel. Talen visar hur många vid varje klockslag.</p>
      <p class="fraga">${f.text}</p>
    </div>
    <div id="arbete">
      ${svarsFalt("svar", f.enhet)}
      <div class="knappar"><button type="button" class="knapp primar" id="kontrollera">Svara</button></div>
      <div id="fb"></div>
    </div>
    <div id="efter"></div>`;

  const input = document.getElementById("svar");
  const kolla = () => {
    if (S.klar) return;
    const v = lasTal(input.value);
    const fb = document.getElementById("fb");
    if (isNaN(v)) { aterkoppling(fb, "info", "<p>Skriv ett tal.</p>"); return; }
    if (lika(v, f.svar)) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong> ${f.losning}.</p>`);
      klar(true);
      return;
    }
    S.fel++;
    if (S.fel >= 3) {
      aterkoppling(fb, "fel", `<div class="losning"><strong>Så här räknar du:</strong><p>${f.losning}.</p></div>`);
      klar(false);
    } else {
      aterkoppling(fb, "fel", `<p>${f.ledtrad}</p><p>Försök igen.</p>`);
      input.select();
    }
  };
  document.getElementById("kontrollera").addEventListener("click", kolla);
  vidEnter(input, kolla);
  input.focus();
}

/* ================= Utmaning: infusion och spädning ================= */
// För elever som vill läsa vidare till sjuksköterska. Alla tal slumpas så att svaren blir jämna.

function heltal(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function tva(n) { return String(n).padStart(2, "0"); }
function klockslag(totMin) { return `${tva(Math.floor(totMin / 60) % 24)}.${tva(totMin % 60)}`; }
function timMin(min) { return { h: Math.floor(min / 60), m: min % 60 }; }
function timMinText(min) { const t = timMin(min); return `${t.h} h ${t.m} min`; }
function slumpStart() { return heltal(7 * 12, 18 * 12) * 5; } // mellan 07.00 och 18.00, jämna 5 minuter

// Läser ett klockslag som 10.35, 10:35 eller 1035. Returnerar minuter efter midnatt.
function lasKlockslag(text) {
  const m = String(text).trim().match(/^(\d{1,2})\s*[.:,]?\s*(\d{2})$/);
  if (!m) return NaN;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return NaN;
  return h * 60 + mi;
}

const LOSNINGAR = ["NaCl 9 mg/ml", "Ringer-Acetat", "Glukos 50 mg/ml"];

const SPADNING = [
  { namn: "Morfin",  styrka: 10, vol: 1, mal: 1,   doser: [2, 3, 4, 5] },
  { namn: "Morfin",  styrka: 10, vol: 2, mal: 2,   doser: [2, 4, 6] },
  { namn: "Petidin", styrka: 50, vol: 3, mal: 7.5, doser: [30, 45, 60] },
];

const FORMLER = {
  timmar: "minuter = timmar × 60",
  infusionstid: "droppar = ml × 20<br>minuter = droppar ÷ dr/min<br>Gör sedan om minuterna till timmar och minuter.",
  dropp: "droppar = ml × 20<br>dr/min = droppar ÷ minuter",
  pump: "ml/h = ml ÷ timmar<br>30 min = 0,5 h",
  klar: "droppar = ml × 20<br>minuter = droppar ÷ dr/min<br>Lägg till tiden på starttiden.",
  spadning: "Vf × Sf = Ve × Se<br>(volym före × styrka före = volym efter × styrka efter)<br>NaCl att tillsätta = Ve − Vf<br>ml att ge = dos ÷ ny styrka",
  viktdos: "dos (mg) = mg/kg × vikt<br>ml = dos ÷ styrka<br>droppar = ml × 20<br>dr/min = droppar ÷ minuter",
};

function byggUtmaning() {
  const typ = slump(["timmar", "infusionstid", "dropp", "pump", "klar", "spadning", "viktdos"]);
  const u = { typ };

  if (typ === "timmar") {
    const h = slump([0.25, 0.4, 0.45, 0.5, 0.75, 0.8, 1.2, 1.5, 1.8, 2.2, 2.5]);
    u.text = `Gör om <strong>${tal(h)} timmar</strong> till minuter.`;
    u.falt = [{ id: "a", etikett: `${tal(h)} timmar =`, enhet: "min", svar: rund(h * 60) }];
    u.losning = `${tal(h)} × 60 = ${tal(rund(h * 60))} min`;
  }

  else if (typ === "infusionstid" || typ === "klar") {
    let rate, min, ml;
    do {
      rate = slump([60, 80, 100, 120]);
      min = heltal(6, 48) * 5;
      ml = (min * rate) / 20;
    } while (!Number.isInteger(ml) || ml % 10 !== 0 || ml > 1500);
    const dr = ml * 20;
    if (typ === "infusionstid") {
      u.text = `Hur lång tid tar det att ge <strong>${ml} ml</strong> som infusion?<br>Hastighet: ${rate} dr/min. 1 ml = 20 droppar.`;
      const t = timMin(min);
      u.falt = [
        { id: "a", etikett: "Timmar", enhet: "h", svar: t.h },
        { id: "b", etikett: "Minuter", enhet: "min", svar: t.m },
      ];
      u.losning = `${ml} × 20 = ${dr} dr<br>${dr} ÷ ${rate} = ${min} min<br>${min} min = <strong>${timMinText(min)}</strong>`;
    } else {
      const start = slumpStart();
      u.text = `Ge <strong>${ml} ml</strong> vid ${rate} dr/min. 1 ml = 20 droppar.<br>Infusionen startar kl <strong>${klockslag(start)}</strong>. När är den klar?`;
      u.falt = [{ id: "a", etikett: "Klar kl", enhet: "", svar: start + min, klocka: true }];
      u.losning = `${ml} × 20 = ${dr} dr<br>${dr} ÷ ${rate} = ${min} min = ${timMinText(min)}<br>${klockslag(start)} + ${timMinText(min)} = <strong>kl ${klockslag(start + min)}</strong>`;
    }
  }

  else if (typ === "dropp") {
    let time, rate, vol;
    do {
      time = slump([30, 40, 50, 60, 90, 120]);
      rate = heltal(30, 120);
      vol = (rate * time) / 20;
    } while (!Number.isInteger(vol) || vol % 10 !== 0 || vol > 1000);
    const start = slumpStart();
    u.text = `Ge <strong>${vol} ml ${slump(LOSNINGAR)}</strong>. Infusionen ska gå från kl ${klockslag(start)} till kl ${klockslag(start + time)}.<br>1 ml = 20 droppar. Vilken dropphastighet ställer du in?`;
    u.falt = [{ id: "a", etikett: "Dropphastighet", enhet: "dr/min", svar: rate }];
    u.losning = `Tid: ${klockslag(start)}–${klockslag(start + time)} = ${time} min<br>${vol} × 20 = ${vol * 20} dr<br>${vol * 20} ÷ ${time} = <strong>${rate} dr/min</strong>`;
  }

  else if (typ === "pump") {
    let rate, tid, vol;
    do {
      rate = slump([50, 80, 100, 125, 150, 200, 250]);
      tid = slump([[1, 0], [1, 30], [2, 0], [2, 30], [3, 0], [4, 0]]);
      vol = rate * (tid[0] + tid[1] / 60);
    } while (!Number.isInteger(vol) || vol % 10 !== 0);
    const dec = tid[0] + tid[1] / 60;
    u.text = `Ge <strong>${vol} ml</strong> på <strong>${tid[0]} h ${tid[1]} min</strong> med infusionspump.<br>Vilken hastighet ställer du in?`;
    u.falt = [{ id: "a", etikett: "Hastighet", enhet: "ml/h", svar: rate }];
    u.losning = `${tid[0]} h ${tid[1]} min = ${tal(dec)} h<br>${vol} ÷ ${tal(dec)} = <strong>${rate} ml/h</strong>`;
  }

  else if (typ === "spadning") {
    const p = slump(SPADNING);
    const dos = slump(p.doser);
    const tot = p.styrka * p.vol;
    const ve = rund(tot / p.mal);
    const tillsats = rund(ve - p.vol);
    const ge = rund(dos / p.mal);
    u.text = `${p.namn} injektionsvätska ${tal(p.styrka)} mg/ml, ampull ${p.vol} ml.<br>Späd <strong>hela ampullen</strong> till <strong>${tal(p.mal)} mg/ml</strong> med NaCl 9 mg/ml.<br>Patienten ska få <strong>${dos} mg</strong> i.v.`;
    u.falt = [
      { id: "a", etikett: "a) NaCl att tillsätta", enhet: "ml", svar: tillsats },
      { id: "b", etikett: "b) Du ger", enhet: "ml", svar: ge },
    ];
    u.losning = `Vf × Sf = ${p.vol} × ${tal(p.styrka)} = ${tal(tot)} mg i ampullen<br>Ve = ${tal(tot)} ÷ ${tal(p.mal)} = ${tal(ve)} ml<br>a) ${tal(ve)} − ${p.vol} = <strong>${tal(tillsats)} ml NaCl</strong><br>b) ${dos} ÷ ${tal(p.mal)} = <strong>${tal(ge)} ml</strong>`;
  }

  else { // viktdos
    let mgkg, w, time, dos, vol, rate;
    do {
      mgkg = slump([15, 20, 25]);
      w = slump([20, 24, 28, 30, 32, 36, 40, 48, 50, 60]);
      time = slump([30, 40, 45, 50, 60]);
      dos = mgkg * w;
      vol = dos / 5;
      rate = (vol * 20) / time;
    } while (!Number.isInteger(vol) || !Number.isInteger(rate) || dos > 1000);
    const start = slumpStart();
    u.text = `Metronidazol infusionsvätska 5 mg/ml. Ordination <strong>${mgkg} mg/kg</strong>. Patienten väger <strong>${w} kg</strong>.<br>Infusionen ska gå från kl ${klockslag(start)} till kl ${klockslag(start + time)}. 1 ml = 20 droppar.<br>Vilken dropphastighet ställer du in?`;
    u.falt = [{ id: "a", etikett: "Dropphastighet", enhet: "dr/min", svar: rate }];
    u.losning = `Dos: ${mgkg} × ${w} = ${dos} mg<br>Volym: ${dos} ÷ 5 = ${vol} ml<br>Droppar: ${vol} × 20 = ${vol * 20} dr<br>Tid: ${time} min<br>${vol * 20} ÷ ${time} = <strong>${rate} dr/min</strong>`;
  }
  return u;
}

function nyUtmaning() {
  S.uppgift = byggUtmaning();
  const u = S.uppgift;
  app.innerHTML = `
    ${rubrik(7)}
    <p class="ingress">Infusioner och spädning är sjuksköterskans uppgifter. Övningarna är för dig som vill läsa vidare.</p>
    <div class="uppgift"><p class="rad">${u.text}</p></div>
    <div id="arbete">
      ${u.falt.map((f) => f.klocka
        ? `<div class="falt"><label for="falt-${f.id}">${f.etikett}</label><input type="text" id="falt-${f.id}" inputmode="decimal" autocomplete="off" placeholder="tt.mm"></div>`
        : svarsFalt(`falt-${f.id}`, f.enhet, f.etikett)).join("")}
      <div class="knappar">
        <button type="button" class="knapp primar" id="kontrollera">Svara</button>
        <button type="button" class="knapp" id="formel">Visa formel</button>
      </div>
      <div id="formelruta"></div>
      <div id="fb"></div>
    </div>
    <div id="efter"></div>`;

  document.getElementById("formel").addEventListener("click", () => {
    document.getElementById("formelruta").innerHTML = `<div class="aterkoppling info"><p>${FORMLER[u.typ]}</p></div>`;
  });

  const kolla = () => {
    if (S.klar) return;
    const fb = document.getElementById("fb");
    const varden = u.falt.map((f) => {
      const t = document.getElementById(`falt-${f.id}`).value;
      return f.klocka ? lasKlockslag(t) : lasTal(t);
    });
    if (varden.some((v) => isNaN(v))) {
      aterkoppling(fb, "info", u.falt.some((f) => f.klocka) ? "<p>Skriv klockslaget som tt.mm, till exempel 10.35.</p>" : "<p>Fyll i alla rutor med tal.</p>");
      return;
    }
    const ratt = u.falt.map((f, i) => (f.klocka ? varden[i] % 1440 === f.svar % 1440 : lika(varden[i], f.svar)));
    if (ratt.every(Boolean)) {
      aterkoppling(fb, "ratt", `<p><strong>Rätt!</strong></p><div class="losning">${u.losning}</div>`);
      klar(true);
      return;
    }
    S.fel++;
    const vilka = u.falt.length > 1 ? `<p>${u.falt.map((f, i) => `${f.etikett}: ${ratt[i] ? "rätt ✓" : "inte rätt"}`).join("<br>")}</p>` : "";
    if (S.fel >= 2) {
      aterkoppling(fb, "fel", `${vilka}<div class="losning"><strong>Så här räknar du:</strong><p>${u.losning}</p></div>`);
      klar(false);
    } else {
      aterkoppling(fb, "fel", `${vilka}<p>Försök igen. Tryck på <em>Visa formel</em> om du vill ha hjälp.</p>`);
    }
  };
  document.getElementById("kontrollera").addEventListener("click", kolla);
  u.falt.forEach((f) => vidEnter(document.getElementById(`falt-${f.id}`), kolla));
  document.getElementById(`falt-${u.falt[0].id}`).focus();
}

/* ================= Start ================= */

visaStart();
