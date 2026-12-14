/* Vuurklas live-dia's voor de lesmaker: peiling, leerdoelencheck, quiz (tegen elkaar), 3D-eiland.
   Leerlingen doen mee via doe.html met een code van 4 letters. Alleen anonieme of zelfgekozen bijnamen gaan online. */
"use strict";
/* verbinding: lib/db.js (VKDB, vkLuister) */
const LZK = ["#1f5fbf", "#e8590c", "#2b8a3e", "#7048e8"],
  LZL = ["A", "B", "C", "D"];
const LIVE_TYPES = [
  "peiling",
  "woordwolk",
  "doelcheck",
  "quiz",
  "race",
  "toren",
  "kraak",
  "eiland",
];
const LIVE_SJ = {
  peiling: {
    naam: "Peiling",
    groep: "interactief",
    uit: "Meerkeuzevraag aan de klas, uitslag pas na jouw klik. Anoniem of met naam",
    maak: () => ({
      type: "peiling",
      fase: "Samen",
      titel: "Wat vind jij?",
      opties: ["Eens", "Beetje", "Oneens"],
      namen: "anoniem",
    }),
  },
  woordwolk: {
    naam: "Woordwolk",
    groep: "interactief",
    uit: "Iedereen typt een woord of korte zin, het bord maakt er een woordwolk van",
    maak: () => ({
      type: "woordwolk",
      fase: "Start",
      titel: "Waar denk je aan bij ...?",
      namen: "anoniem",
    }),
  },
  doelcheck: {
    naam: "Leerdoelencheck",
    groep: "interactief",
    uit: "Per leerdoel: snap ik, bijna, nog niet. Anoniem of met naam",
    maak: () => ({
      type: "doelcheck",
      fase: "Afsluiten",
      titel: "Hoe ver ben jij?",
      namen: "anoniem",
    }),
  },
  quiz: {
    naam: "Quiz",
    groep: "spel",
    vorm: "Tegen elkaar",
    uit: "Zoals Kahoot: snel en goed = meer punten, ranglijst",
    maak: () => ({
      type: "quiz",
      fase: "Samen",
      titel: "Quiz",
      tijd: 20,
      namen: "schuil",
      vragen: [
        { t: "Vraag 1", o: ["Antwoord A", "Antwoord B", "Antwoord C", "Antwoord D"], g: 0, n: "" },
      ],
    }),
  },
  toren: {
    naam: "3D-torenbouw",
    groep: "spel",
    vorm: "Klas samen",
    uit: "Elk goed antwoord is een blok. Haalt de klas samen de wolken?",
    maak: () => ({
      type: "toren",
      fase: "Samen",
      titel: "Bouw de toren",
      tijd: 20,
      vragen: [
        { t: "Vraag 1", o: ["Antwoord A", "Antwoord B", "Antwoord C", "Antwoord D"], g: 0, n: "" },
      ],
    }),
  },
  kraak: {
    naam: "Codekraker",
    groep: "spel",
    vorm: "Ieder apart",
    uit: "Ieder in eigen tempo: elk goed antwoord geeft een cijfer van de geheime code",
    maak: () => ({
      type: "kraak",
      fase: "Zelf",
      titel: "Kraak de code",
      namen: "schuil",
      vragen: [
        { t: "Vraag 1", o: ["Antwoord A", "Antwoord B", "Antwoord C", "Antwoord D"], g: 0, n: "" },
      ],
    }),
  },
  race: {
    naam: "3D-race",
    groep: "spel",
    vorm: "Tegen elkaar",
    uit: "Goed en snel antwoorden laat je bal harder rollen naar de finish",
    maak: () => ({
      type: "race",
      fase: "Samen",
      titel: "De race",
      tijd: 20,
      namen: "schuil",
      vragen: [
        { t: "Vraag 1", o: ["Antwoord A", "Antwoord B", "Antwoord C", "Antwoord D"], g: 0, n: "" },
      ],
    }),
  },
  eiland: {
    naam: "3D-eiland",
    groep: "spel",
    vorm: "Tegen elkaar",
    uit: "Iedereen loopt met een bol naar het antwoord op een 3D-eiland",
    maak: () => ({
      type: "eiland",
      fase: "Samen",
      titel: "Loop naar je antwoord",
      tijd: 20,
      vragen: [
        { t: "Vraag 1", o: ["Antwoord A", "Antwoord B", "Antwoord C", "Antwoord D"], g: 0, n: "" },
      ],
    }),
  },
};
const BN1 = [
  "Snelle",
  "Slimme",
  "Stille",
  "Vrolijke",
  "Dappere",
  "Rustige",
  "Koele",
  "Gouden",
  "Blije",
  "Sterke",
  "Vlugge",
  "Wijze",
  "Zilveren",
  "Taaie",
];

/* ---------- voorbeeld in de editor ---------- */
function tekenLiveVoorbeeld(st, d) {
  const S = LIVE_SJ[d.type];
  const vak = h("div", "vak");
  const w = h("div", "twee");
  w.style.height = "100%";
  const l = h("div", "pan");
  l.style.display = "flex";
  l.style.flexDirection = "column";
  l.style.gap = "14px";
  l.appendChild(
    h("div", "kop", (S.groep === "spel" ? "Spel" : "Live") + (S.vorm ? " · " + S.vorm : "")),
  );
  l.appendChild(h("div", "t34", S.naam));
  const info = DENK_SJ[d.type]
    ? denkInfo(d)
    : d.type === "peiling"
      ? (d.opties || []).filter(Boolean).join(" / ")
      : d.type === "doelcheck"
        ? "Je leerdoelen komen er vanzelf in"
        : (d.vragen || []).length +
          " vragen" +
          (d.type === "kraak" ? " · eigen tempo" : " · " + (d.tijd || 20) + " s per vraag");
  l.appendChild(h("div", "t24", info));
  if (d.namen)
    l.appendChild(
      h(
        "div",
        "t24",
        d.namen === "zelf"
          ? "Leerlingen kiezen zelf een naam"
          : d.namen === "anoniem"
            ? "Anoniem"
            : "Leerlingen krijgen een schuilnaam",
      ),
    );
  const r = h("div", "pan");
  r.style.display = "flex";
  r.style.flexDirection = "column";
  r.style.justifyContent = "center";
  r.style.gap = "10px";
  r.appendChild(h("div", "t24", "Leerlingen doen mee op"));
  r.appendChild(h("div", "t34", "" + VK_SITE + "/doe"));
  r.appendChild(h("div", "t24", "Code en QR verschijnen bij Presenteren"));
  w.appendChild(l);
  w.appendChild(r);
  vak.appendChild(w);
  st.appendChild(vak);
}

/* ---------- editor-paneel ---------- */
function livePaneel(p, d) {
  if (DENK_SJ[d.type]) return denkPaneel(p, d);
  if (d.type === "peiling" || d.type === "doelcheck" || d.type === "woordwolk") {
    p.appendChild(h("label", "", "Anoniem of met naam"));
    const s = h("select");
    [
      ["anoniem", "Anoniem (niemand ziet wie wat kiest)"],
      ["zelf", "Met naam (leerlingen typen hun voornaam; jij ziet wie wat kiest)"],
    ].forEach(([v, t]) => {
      const o = h("option", "", t);
      o.value = v;
      o.selected = (d.namen || "anoniem") === v;
      s.appendChild(o);
    });
    s.onchange = () => {
      d.namen = s.value;
      verander();
    };
    p.appendChild(s);
  }
  if (d.type === "peiling") {
    veld(p, "Vraag", d, "titel", "lang");
    veld(p, "Antwoordopties (één per regel, max 6)", d, "opties", "lijst");
    p.appendChild(h("div", "uitleg", "Presenteren: klik of pijltje rechts = uitslag tonen."));
    return;
  }
  if (d.type === "woordwolk") {
    veld(p, "Vraag", d, "titel", "lang");
    p.appendChild(
      h(
        "div",
        "uitleg",
        "Presenteren: klik of pijltje rechts = woordwolk tonen. Scheldwoorden worden eruit gefilterd.",
      ),
    );
    return;
  }
  if (d.type === "doelcheck") {
    veld(p, "Titel", d, "titel");
    p.appendChild(
      h(
        "div",
        "uitleg",
        "Leerlingen kiezen per leerdoel: snap ik, bijna of nog niet. Je leerdoelen komen van je dia Leerdoelen.",
      ),
    );
    return;
  }
  veld(p, "Titel", d, "titel");
  if (d.type !== "kraak") veld(p, "Seconden per vraag", d, "tijd", "getal");
  if (d.type === "quiz" || d.type === "race" || d.type === "kraak") {
    p.appendChild(h("label", "", "Namen van leerlingen"));
    const s = h("select");
    [
      ["schuil", "Schuilnaam (automatisch, niets persoonlijks online)"],
      ["zelf", "Zelf een naam of bijnaam kiezen (met filter)"],
    ].forEach(([v, t]) => {
      const o = h("option", "", t);
      o.value = v;
      o.selected = (d.namen || "schuil") === v;
      s.appendChild(o);
    });
    s.onchange = () => {
      d.namen = s.value;
      verander();
    };
    p.appendChild(s);
  }
  importPaneel(p, d);
  p.appendChild(h("label", "", "Vragen (" + (d.vragen || []).length + ")"));
  (d.vragen || []).forEach((q, k) => {
    const b = h("div");
    b.style.cssText = "border:1px solid var(--line);border-radius:10px;padding:10px;margin:8px 0";
    const ss = h("select");
    [
      ["abcd", "A/B/C/D"],
      ["jo", "Juist/onjuist"],
      ["getal", "Getal invullen"],
    ]
      .filter((x) => !(d.type === "eiland" && x[0] === "getal"))
      .forEach(([v, tx]) => {
        const o = h("option", "", tx);
        o.value = v;
        o.selected = (q.soort || "abcd") === v;
        ss.appendChild(o);
      });
    ss.style.marginBottom = "6px";
    ss.onchange = () => {
      nieuwSoort(q, ss.value);
      tekenPaneel();
      verander();
    };
    b.appendChild(ss);
    const t = h("textarea");
    t.value = q.t;
    t.placeholder = "Vraag " + (k + 1);
    t.style.minHeight = "50px";
    t.oninput = () => {
      q.t = t.value;
      verander();
    };
    b.appendChild(t);
    if (q.soort === "getal") {
      const r = h("div");
      r.style.cssText = "display:flex;gap:6px;margin-top:6px";
      const a = h("input");
      a.type = "text";
      a.value = q.getal || "";
      a.placeholder = "Goed antwoord, bijv. 880";
      a.oninput = () => {
        q.getal = a.value;
        verander();
      };
      const mg = h("input");
      mg.type = "text";
      mg.value = q.marge || "";
      mg.placeholder = "Marge (bijv. 1)";
      mg.style.width = "110px";
      mg.oninput = () => {
        q.marge = mg.value;
      };
      r.appendChild(a);
      r.appendChild(mg);
      b.appendChild(r);
    } else
      q.o.forEach((o, j) => {
        if (q.soort === "jo" && j > 1) return;
        const r = h("div");
        r.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:6px";
        const rb = h("input");
        rb.type = "radio";
        rb.name = "g" + d.id + k;
        rb.checked = q.g === j;
        rb.title = "Dit is het goede antwoord";
        rb.onchange = () => {
          q.g = j;
          verander();
        };
        const lt = h("b", "", LZL[j]);
        lt.style.cssText =
          "width:24px;height:24px;border-radius:6px;color:#fff;display:flex;align-items:center;justify-content:center;flex:none;background:" +
          LZK[j];
        const i = h("input");
        i.type = "text";
        i.value = o;
        i.style.flex = "1";
        i.readOnly = q.soort === "jo";
        i.oninput = () => {
          q.o[j] = i.value;
          verander();
        };
        r.appendChild(rb);
        r.appendChild(lt);
        r.appendChild(i);
        b.appendChild(r);
      });
    const n = h("input");
    n.type = "text";
    n.value = q.n || "";
    n.placeholder = "Uitleg na het antwoord (mag leeg)";
    n.style.marginTop = "6px";
    n.oninput = () => {
      q.n = n.value;
      verander();
    };
    b.appendChild(n);
    const rr = h("div", "rij");
    rr.style.marginTop = "6px";
    const x = h("button", "weg", "Vraag weg");
    x.onclick = () => {
      d.vragen.splice(k, 1);
      tekenPaneel();
      verander();
    };
    rr.appendChild(x);
    b.appendChild(rr);
    p.appendChild(b);
  });
  p.appendChild(
    h(
      "div",
      "uitleg",
      "Rondje = goed antwoord. Lege opties worden niet getoond. Presenteren: klik of pijltje rechts = volgende stap" +
        (d.type === "eiland"
          ? " (opent het eiland met een eigen code; sluiten met de knop linksboven)."
          : d.type === "kraak"
            ? " (start, daarna einde: code tonen). Max 8 vragen."
            : " (start, uitslag, stand)."),
    ),
  );
  const nb = h("button", "", "+ Vraag");
  nb.style.cssText =
    "border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 10px;margin-top:6px";
  nb.onclick = () => {
    d.vragen.push({ t: "", o: ["", "", "", ""], g: 0, n: "", soort: "abcd" });
    tekenPaneel();
    verander();
  };
  p.appendChild(nb);
}

/* ---------- vraagsoorten, getallen en importeren ---------- */
function getalVan(s) {
  s = String(s == null ? "" : s).replace(/[^0-9,.\-]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return parseFloat(s);
}
function geldig(q) {
  if (!q || !q.t) return false;
  if (q.soort === "getal") return !isNaN(getalVan(q.getal));
  return filterOpties(q.o).length > 1;
}
function nieuwSoort(q, s) {
  q.soort = s;
  if (s === "jo") {
    q.o = ["Juist", "Onjuist", "", ""];
    if (q.g > 1) q.g = 0;
  } else if (s === "abcd" && q.o[0] === "Juist" && q.o[1] === "Onjuist") q.o = ["", "", "", ""];
  if (s === "getal" && q.getal == null) q.getal = "";
}
function csvRegels(tekst) {
  const d = tekst.split("\n").find((r) => r.trim()) || "";
  const sc = (d.match(/;/g) || []).length,
    cm = (d.match(/,/g) || []).length,
    tb = (d.match(/\t/g) || []).length;
  const sep = tb > sc && tb > cm ? "\t" : sc >= cm && sc > 0 ? ";" : ",";
  const rijen = [];
  let rij = [],
    cel = "",
    q = false;
  for (let i = 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (q) {
      if (c === '"' && tekst[i + 1] === '"') {
        cel += '"';
        i++;
      } else if (c === '"') q = false;
      else cel += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      rij.push(cel);
      cel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && tekst[i + 1] === "\n") i++;
      rij.push(cel);
      rijen.push(rij);
      rij = [];
      cel = "";
    } else cel += c;
  }
  if (cel || rij.length) {
    rij.push(cel);
    rijen.push(rij);
  }
  return rijen.map((r) => r.map((x) => x.trim()));
}
function leesVragen(tekst) {
  const R = csvRegels(tekst.replace(/^\uFEFF/, ""));
  const uit = [];
  const kop = R.findIndex((r) => r.some((c) => /question text/i.test(c)));
  if (kop >= 0) {
    /* Blooket */ R.slice(kop + 1).forEach((r) => {
      if (!r[1]) return;
      const o = [r[2], r[3], r[4], r[5]].map((x) => x || "");
      const g = (String(r[7] || "1").match(/\d/) || ["1"])[0] - 1;
      uit.push({
        t: r[1],
        o,
        g: Math.max(0, g),
        n: "",
        soort:
          o[0].toLowerCase() === "juist" && o[1].toLowerCase() === "onjuist" && !o[2]
            ? "jo"
            : "abcd",
        tijd: +r[6] || null,
      });
    });
    return uit;
  }
  R.forEach((r, i) => {
    if (!r[0] || (i === 0 && /^vraag$/i.test(r[0]))) return;
    const [t, a, b, c, d2, goed, uitleg] = r.concat(["", "", "", "", "", "", ""]);
    const o = [a, b, c, d2];
    const gg = String(goed || "").trim();
    if (!a && !b && gg && !isNaN(getalVan(gg))) {
      uit.push({
        t,
        o: ["", "", "", ""],
        g: 0,
        n: uitleg || "",
        soort: "getal",
        getal: gg,
        marge: "",
      });
      return;
    }
    if (!a && !b && /^(juist|onjuist|waar|niet waar)$/i.test(gg)) {
      uit.push({
        t,
        o: ["Juist", "Onjuist", "", ""],
        g: /^(juist|waar)$/i.test(gg) ? 0 : 1,
        n: uitleg || "",
        soort: "jo",
      });
      return;
    }
    let g = /^[a-d]$/i.test(gg)
      ? gg.toUpperCase().charCodeAt(0) - 65
      : /^[1-4]$/.test(gg)
        ? +gg - 1
        : Math.max(
            0,
            o.findIndex((x) => x && x.toLowerCase() === gg.toLowerCase()),
          );
    const jo = a.toLowerCase() === "juist" && b.toLowerCase() === "onjuist" && !c;
    if (filterOpties(o).length > 1)
      uit.push({ t, o, g, n: uitleg || "", soort: jo ? "jo" : "abcd" });
  });
  return uit;
}
const AI_PROMPT = (n) =>
  "Maak " +
  n +
  " toetsvragen over [ONDERWERP] voor [KLAS EN NIVEAU].\n\nGeef ALLEEN een CSV-tabel, zonder uitleg ervoor of erna, met puntkomma als scheidingsteken en deze kolommen:\nvraag;A;B;C;D;goed;uitleg\n\nRegels:\n- Meerkeuze: vul A t/m D (C en D mogen leeg), zet bij goed de letter van het goede antwoord (A, B, C of D).\n- Juist/onjuist: zet A=Juist en B=Onjuist, en bij goed A of B.\n- Rekenvraag waarbij de leerling een getal typt: laat A t/m D leeg en zet bij goed alleen het getal (bijv. 880).\n- uitleg: één korte zin waarom het antwoord goed is.\n- Korte vragen in eenvoudige taal. Foute antwoorden moeten logische denkfouten zijn.\n\nVoorbeeld:\nvraag;A;B;C;D;goed;uitleg\nWat betaal je extra bij een lening?;Rente;Spaargeld;Belasting;Loon;A;Rente is de prijs van geld lenen.\nJe leent 600 euro en betaalt 12 x 55 euro terug. Hoeveel zijn de kredietkosten?;;;;;60;12 x 55 = 660, min 600 = 60.\nSparen is hetzelfde als lenen.;Juist;Onjuist;;;B;Bij sparen krijg je rente, bij lenen betaal je rente.";
function importPaneel(p, d) {
  const box = h("div");
  box.style.cssText = "border:1px dashed var(--line);border-radius:10px;padding:10px;margin:8px 0";
  box.appendChild(h("b", "", "Vragen importeren"));
  box.appendChild(
    h(
      "div",
      "uitleg",
      "Kolommen: vraag;A;B;C;D;goed;uitleg. Goed = letter (A-D), of een getal voor een rekenvraag (A-D leeg). Plak de tabel uit je eigen AI of Excel, of kies een .csv-bestand.",
    ),
  );
  const ta = h("textarea");
  ta.placeholder = "vraag;A;B;C;D;goed;uitleg";
  ta.style.marginTop = "6px";
  box.appendChild(ta);
  const rij = h("div", "rij");
  const fi = h("input");
  fi.type = "file";
  fi.accept = ".csv,.txt";
  fi.style.display = "none";
  fi.onchange = async () => {
    const f = fi.files[0];
    if (f) {
      ta.value = await f.text();
      fi.value = "";
    }
  };
  const knop = (t, f) => {
    const b = h("button", "", t);
    b.onclick = f;
    rij.appendChild(b);
    return b;
  };
  knop("Bestand kiezen", () => fi.click());
  knop("Toevoegen", () => {
    const v = leesVragen(ta.value);
    if (!v.length) {
      meld("Geen vragen gevonden. Kijk of er een kolom vraag en goed is.");
      return;
    }
    const leeg = d.vragen.filter(
      (q) => !q.t || (/^Vraag \d+$/.test(q.t) && (q.o || []).join("").startsWith("Antwoord A")),
    );
    d.vragen = d.vragen
      .filter((q) => !leeg.includes(q))
      .concat(
        v.map((q) => {
          delete q.tijd;
          return q;
        }),
      );
    ta.value = "";
    tekenPaneel();
    verander();
    meld(v.length + " vragen toegevoegd");
  });
  knop("Sjabloon (Excel)", () => {
    const v = AI_PROMPT(1).split("Voorbeeld:\n")[1];
    const a = h("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + v.replace(/\n/g, "\r\n")], { type: "text/csv" }),
    );
    a.download = "vuurklas-vragen.csv";
    a.click();
  });
  knop("AI-prompt kopiëren", () => {
    const t = AI_PROMPT(10);
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
      .then(() => meld("Prompt gekopieerd. Plak hem in je eigen AI en vul onderwerp en klas in."))
      .catch(() => {
        ta.value = t;
        meld("Prompt staat in het vak hierboven: kopieer hem zelf.");
      });
  });
  rij.appendChild(fi);
  box.appendChild(rij);
  p.appendChild(box);
}

/* woordwolk */
function woordwolkStart(L) {
  const d = L.d,
    v = d.id;
  const vak = L.st.querySelector(".lvak");
  lput("/status", { type: "open", vraag: v, tekst: d.titel, namen: d.namen || "anoniem" });
  const w = h("div", "twee");
  w.style.height = "100%";
  const links = h("div");
  links.style.cssText = "display:flex;flex-direction:column;gap:20px";
  links.appendChild(codeBlok(true));
  const tel = h("div", "pan t34", "0 antwoorden");
  links.appendChild(tel);
  const rechts = h("div", "pan");
  w.appendChild(links);
  w.appendChild(rechts);
  vak.appendChild(w);
  let ant = [];
  const haal = () =>
    lAnt(v).then((a) => {
      ant = Object.values(a || {}).filter((x) => x.v === v && x.t && !VIES_NAAM.test(x.t));
      tel.textContent = ant.length + " antwoord" + (ant.length === 1 ? "" : "en");
    });
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap) return false;
    L.stap = 1;
    haal().then(() => {
      links.remove();
      rechts.style.cssText =
        "grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 26px;overflow:hidden;height:100%";
      const tel = {},
        wie = {};
      ant.forEach((x) => {
        const k = x.t.toLowerCase().replace(/\s+/g, " ").trim();
        tel[k] = (tel[k] || 0) + 1;
        if (x.n) (wie[k] = wie[k] || []).push(x.n);
      });
      const lijst = Object.entries(tel)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 40);
      const max = Math.max(1, ...lijst.map((x) => x[1]));
      lijst
        .sort(() => Math.random() - 0.5)
        .forEach(([k, n], i) => {
          const s = h("span", "", k);
          s.style.cssText =
            "font-weight:700;line-height:1.1;font-size:" +
            Math.round(26 + (50 * n) / max) +
            "px;color:" +
            LZK[i % 4];
          if (wie[k]) s.title = wie[k].join(", ");
          rechts.appendChild(s);
        });
      if (!lijst.length) rechts.appendChild(h("div", "t34", "Nog geen antwoorden."));
    });
    return true;
  };
}

/* ---------- presenteren ---------- */
const LIVE = { code: null, qr: "", spelers: {}, punten: {}, weg: new Set() };
function liveCode() {
  if (!LIVE.code) {
    const L = "ABCDEFGHJKLMNPRSTUVWXYZ";
    LIVE.code = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join("");
    try {
      localStorage.setItem(
        "vuurklas-kamers",
        JSON.stringify(kamerLijst().concat(LIVE.code).slice(-20)),
      );
    } catch (e) {}
    liveQr();
  }
  return LIVE.code;
}
function liveQr() {
  try {
    const q = qrcode(0, "M");
    q.addData("https://" + VK_SITE + "/doe?c=" + LIVE.code + vkB());
    q.make();
    LIVE.qr = q.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
  } catch (e) {}
}
function lput(pad, body, methode) {
  return fetch(VKDB + "/kamers/" + LIVE.code + pad + ".json", {
    method: methode || "PUT",
    body: body == null ? undefined : JSON.stringify(body),
  })
    .then((r) => {
      if (!r.ok) throw new Error("Server " + r.status);
      return r;
    })
    .catch((e) => {
      liveFout(
        (e.message.includes("Server") ? e.message : "Geen verbinding") +
          (vkCF() ? ". Lukt het niet? Zet de noodknop aan bij Instellingen." : ""),
      );
    });
}
let INDEX_OK = true;
function lAnt(v) {
  if (INDEX_OK)
    return fetch(
      VKDB +
        "/kamers/" +
        LIVE.code +
        "/antwoorden.json?orderBy=%22v%22&equalTo=" +
        encodeURIComponent(JSON.stringify(v)),
    )
      .then((r) => {
        if (!r.ok) {
          INDEX_OK = false;
          return lget("/antwoorden");
        }
        return r.json();
      })
      .catch(() => null);
  return lget("/antwoorden");
}
/* Bord bijwerken: bij Cloudflare op elke wijziging (live), anders elke ms opnieuw ophalen */
const LP = new Map();
let LPn = 0,
  LPt = null;
function lPoll(fn, ms) {
  const id = ++LPn;
  if (!vkCF()) {
    LP.set(id, { iv: setInterval(fn, ms) });
    return id;
  }
  LP.set(id, { fn, iv: setInterval(fn, 10000) });
  if (!LIVE.ws || LIVE.wsCode !== LIVE.code) {
    if (LIVE.ws) LIVE.ws.stop();
    LIVE.wsCode = LIVE.code;
    LIVE.ws = vkLuister("/kamers/" + LIVE.code, () => {
      clearTimeout(LPt);
      LPt = setTimeout(
        () =>
          LP.forEach((x) => {
            if (x.fn) x.fn();
          }),
        250,
      );
    });
  }
  return id;
}
function lStop(id) {
  const x = LP.get(id);
  if (!x) return;
  clearInterval(x.iv);
  LP.delete(id);
}
function lget(pad) {
  return fetch(VKDB + "/kamers/" + LIVE.code + pad + ".json")
    .then((r) => r.json())
    .catch(() => null);
}
function liveFout(t) {
  const f = spel.st && spel.st.querySelector(".lfout");
  if (f) f.textContent = t;
}
function filterOpties(o) {
  return (o || []).map((t, i) => ({ t: (t || "").trim(), i })).filter((x) => x.t);
}

function startLive(st, d) {
  liveCode();
  stopLive();
  const L = { d, st, stap: 0, poll: null, klok: null };
  spel.live = L;
  st.querySelectorAll(".vak,.voet").forEach((e) => e.remove());
  const vak = h("div", "vak lvak");
  st.appendChild(vak);
  const fout = h("div", "lfout");
  fout.style.cssText = "position:absolute;left:64px;bottom:14px;font-size:20px;color:var(--or)";
  st.appendChild(fout);
  if (d.type === "peiling") peilingStart(L);
  else if (d.type === "doelcheck") doelcheckStart(L);
  else if (d.type === "quiz" || d.type === "race" || d.type === "toren") quizStart(L);
  else if (d.type === "kraak") kraakStart(L);
  else if (d.type === "woordwolk") woordwolkStart(L);
  else if (d.type === "eiland") eilandStart(L);
  else if (DENK[d.type]) DENK[d.type](L);
}
function stopLive() {
  const L = spel.live;
  if (!L) return;
  lStop(L.poll);
  clearInterval(L.klok);
  if (L.stop) L.stop();
  spel.live = null;
}
function kamerLijst() {
  try {
    return JSON.parse(localStorage.getItem("vuurklas-kamers")) || [];
  } catch (e) {
    return [];
  }
}
function kamerWeg(c) {
  return fetch(VKDB + "/kamers/" + c + ".json", { method: "DELETE" })
    .then((r) => {
      if (r.ok)
        localStorage.setItem(
          "vuurklas-kamers",
          JSON.stringify(kamerLijst().filter((x) => x !== c)),
        );
      return r.ok;
    })
    .catch(() => false);
}
function liveOpruimen() {
  const c = LIVE.code;
  if (LIVE.ws) {
    LIVE.ws.stop();
    LIVE.ws = null;
  }
  if (!c) return;
  LIVE.spelers = {};
  LIVE.code = null;
  kamerWeg(c).then((ok) => {
    if (!ok)
      fetch(VKDB + "/kamers/" + c + "/spelers.json")
        .then((r) => r.json())
        .then((s) =>
          Object.keys(s || {}).forEach((id) =>
            fetch(VKDB + "/kamers/" + c + "/spelers/" + id + ".json", { method: "DELETE" }),
          ),
        )
        .catch(() => {});
  });
}
/* kamers die nog over zijn van een vorige keer (bijv. browser gesloten tijdens presenteren) */
setTimeout(
  () =>
    kamerLijst()
      .filter((c) => c !== LIVE.code)
      .forEach(kamerWeg),
  3000,
);
function liveVerder() {
  const L = spel.live;
  return L && L.verder ? L.verder() : false;
}
/* docent kiest in de instellingen of de QR-code getoond wordt (alleen dit apparaat) */
function vkZonderQr() {
  try {
    return localStorage.getItem("vuurklas-geenqr") === "1";
  } catch (e) {
    return false;
  }
}
function codeBlok(klein) {
  const b = h("div", "pan");
  b.style.cssText = "display:flex;align-items:center;gap:24px;" + (klein ? "padding:16px" : "");
  const zonderQr = vkZonderQr();
  if (!zonderQr) {
    const q = h("div");
    q.innerHTML = LIVE.qr;
    q.style.cssText =
      "width:" +
      (klein ? 150 : 220) +
      "px;height:" +
      (klein ? 150 : 220) +
      "px;background:#fff;border-radius:10px;padding:6px;flex:none";
    b.appendChild(q);
  }
  const t = h("div");
  t.appendChild(
    h("div", "t24", (zonderQr ? "Ga naar " : "Scan of ga naar ") + VK_SITE + "/doe en typ de code"),
  );
  const c = h("div", "", LIVE.code);
  c.style.cssText = "font-size:" + (klein ? 64 : 96) + "px;font-weight:700;letter-spacing:.12em";
  t.appendChild(c);
  b.appendChild(t);
  return b;
}
function balken(el, tellingen, labels, goed) {
  el.innerHTML = "";
  const tot = Math.max(
    1,
    tellingen.reduce((a, b) => a + b, 0),
  );
  const g = h("div");
  g.style.cssText =
    "display:flex;flex-direction:column;gap:14px;height:100%;justify-content:center";
  labels.forEach((lab, k) => {
    const r = h("div");
    r.style.cssText =
      "display:grid;grid-template-columns:330px 1fr 70px;gap:16px;align-items:center;font-size:28px" +
      (goed != null && goed !== k ? ";opacity:.4" : "");
    r.appendChild(h("div", "", lab));
    const bar = h("div");
    bar.style.cssText = "height:44px;background:var(--panel2);border-radius:8px;overflow:hidden";
    const i = h("i");
    i.style.cssText =
      "display:block;height:100%;width:0;transition:width .8s;background:" + LZK[k % 4];
    bar.appendChild(i);
    r.appendChild(bar);
    r.appendChild(h("b", "", tellingen[k]));
    g.appendChild(r);
    setTimeout(() => (i.style.width = (100 * tellingen[k]) / tot + "%"), 30);
  });
  el.appendChild(g);
}

/* peiling */
function peilingStart(L) {
  const d = L.d,
    op = filterOpties(d.opties).slice(0, 6),
    v = d.id;
  const vak = L.st.querySelector(".lvak");
  lput("/status", {
    vraag: v,
    label: "Peiling",
    tekst: d.titel,
    opties: op.map((x) => x.t),
    namen: d.namen || "anoniem",
  });
  const w = h("div", "twee");
  w.style.height = "100%";
  const links = h("div");
  links.style.cssText = "display:flex;flex-direction:column;gap:20px";
  links.appendChild(codeBlok(true));
  const tel = h("div", "pan t34", "0 antwoorden");
  links.appendChild(tel);
  const rechts = h("div", "pan");
  w.appendChild(links);
  w.appendChild(rechts);
  vak.appendChild(w);
  let ant = [];
  const haal = () =>
    lAnt(v).then((a) => {
      ant = Object.values(a || {}).filter((x) => x.v === v);
      tel.textContent = ant.length + " antwoord" + (ant.length === 1 ? "" : "en");
    });
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap) return false;
    L.stap = 1;
    haal().then(() => {
      const t = op.map((x) => ant.filter((a) => a.a === x.i).length);
      rechts.style.gridColumn = "1/-1";
      links.remove();
      balken(
        rechts,
        t,
        op.map((x) => x.t),
      );
      if (d.namen === "zelf")
        namenOnder(
          rechts,
          op.map((x) => ({
            lab: x.t,
            n: ant
              .filter((a) => a.a === x.i)
              .map((a) => a.n)
              .filter(Boolean),
          })),
        );
    });
    return true;
  };
}
function namenOnder(el, groepen) {
  if (el.firstChild) el.firstChild.style.height = "auto";
  el.style.display = "flex";
  el.style.flexDirection = "column";
  el.style.justifyContent = "center";
  const w = h("div");
  w.style.cssText =
    "display:grid;grid-template-columns:repeat(" +
    groepen.length +
    ",1fr);gap:12px;margin-top:14px;font-size:18px";
  groepen.forEach((g) => {
    const c = h("div");
    c.appendChild(h("b", "", g.lab));
    c.appendChild(h("div", "t24", g.n.join(", ") || "-"));
    c.lastChild.style.fontSize = "18px";
    w.appendChild(c);
  });
  el.appendChild(w);
}
/* leerdoelencheck */
function doelcheckStart(L) {
  const d = L.d,
    v = d.id,
    doelen = ((les.dias.find((x) => x.type === "doelen") || { items: [] }).items || [])
      .filter(Boolean)
      .map((t) => (typeof zonderOpmaak === "function" ? zonderOpmaak(t) : t)),
    OPT = ["Snap ik", "Bijna", "Nog niet"];
  const vak = L.st.querySelector(".lvak");
  lput("/status", {
    type: "reflectie",
    vraag: v,
    tekst: d.titel,
    items: doelen,
    opties: OPT,
    namen: d.namen || "anoniem",
  });
  const w = h("div", "twee");
  w.style.height = "100%";
  const links = h("div");
  links.style.cssText = "display:flex;flex-direction:column;gap:20px";
  links.appendChild(codeBlok(true));
  const tel = h("div", "pan t34", "0 antwoorden");
  links.appendChild(tel);
  const rechts = h("div", "pan");
  rechts.style.cssText = "display:flex;flex-direction:column;gap:16px;justify-content:center";
  doelen.forEach((t, k) => {
    const r = h("div", "t24", k + 1 + ". " + t);
    rechts.appendChild(r);
  });
  w.appendChild(links);
  w.appendChild(rechts);
  vak.appendChild(w);
  let ant = [];
  const haal = () =>
    lAnt(v).then((a) => {
      ant = Object.values(a || {}).filter((x) => x.v === v && Array.isArray(x.a));
      tel.textContent = ant.length + " antwoord" + (ant.length === 1 ? "" : "en");
    });
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap) return false;
    L.stap = 1;
    haal().then(() => {
      links.remove();
      rechts.style.gridColumn = "1/-1";
      rechts.innerHTML = "";
      const KL = ["#2b8a3e", "#f08c00", "#e8590c"];
      doelen.forEach((t, k) => {
        const r = h("div");
        r.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center";
        r.appendChild(h("div", "t24", k + 1 + ". " + t));
        const bar = h("div");
        bar.style.cssText =
          "display:flex;height:44px;border-radius:8px;overflow:hidden;background:var(--panel2)";
        const n = Math.max(1, ant.length);
        [0, 1, 2].forEach((j) => {
          const c = ant.filter((a) => a.a[k] === j).length;
          if (!c) return;
          const s = h("div", "", c);
          s.style.cssText =
            "display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:22px;width:" +
            (100 * c) / n +
            "%;background:" +
            KL[j];
          bar.appendChild(s);
        });
        r.appendChild(bar);
        rechts.appendChild(r);
      });
      const lg = h("div", "t24");
      lg.innerHTML = OPT.map(
        (o, j) =>
          '<span style="display:inline-block;width:16px;height:16px;border-radius:4px;background:' +
          KL[j] +
          ';margin:0 6px 0 18px"></span>' +
          o,
      ).join("");
      rechts.appendChild(lg);
      if (d.namen === "zelf") {
        const nn = h("div", "t24");
        nn.style.fontSize = "18px";
        nn.textContent =
          "Nog niet: " +
          doelen
            .map(
              (t, k) =>
                k +
                1 +
                ": " +
                (ant
                  .filter((a) => a.a[k] === 2)
                  .map((a) => a.n)
                  .filter(Boolean)
                  .join(", ") || "-"),
            )
            .join(" · ");
        rechts.appendChild(nn);
      }
    });
    return true;
  };
}

/* quiz, 3D-race (tegen elkaar) en 3D-torenbouw (klas samen) delen één spelverloop */
const VIES_NAAM =
  /kanker|tering|tyfus|hoer|kut|lul|homo|mongool|debiel|flikker|neuk|fuck|bitch|kech|nigg|n[i1]k|sukkel|pik|piemel|tiet|sex|seks|hitler|nazi/i;
let THREE_LAAD = null;
function laadThree() {
  if (window.THREE) return Promise.resolve();
  if (!THREE_LAAD)
    THREE_LAAD = new Promise((ok, nee) => {
      const s = document.createElement("script");
      s.src = "lib/three.min.js";
      s.onload = ok;
      s.onerror = nee;
      document.head.appendChild(s);
    });
  return THREE_LAAD;
}
function scene3d(vak) {
  const W = 1152,
    H = 440;
  const wrap = h("div");
  wrap.style.cssText =
    "position:relative;width:100%;height:100%;border-radius:14px;overflow:hidden;background:linear-gradient(#cfe0f5,#eef3fa)";
  const cv = document.createElement("canvas");
  cv.style.cssText = "width:100%;height:100%;display:block";
  wrap.appendChild(cv);
  vak.innerHTML = "";
  vak.appendChild(wrap);
  const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  ren.setSize(W, H, false);
  ren.shadowMap.enabled = true;
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8090a8, 0.7));
  const zon = new THREE.DirectionalLight(0xffffff, 0.7);
  zon.position.set(-6, 14, 8);
  zon.castShadow = true;
  Object.assign(zon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
  zon.shadow.mapSize.set(1024, 1024);
  sc.add(zon);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  const o = { wrap, ren, sc, cam, W, H, tick: null, aan: true };
  const lus = () => {
    if (!o.aan) return;
    if (o.tick) o.tick();
    ren.render(sc, cam);
    requestAnimationFrame(lus);
  };
  requestAnimationFrame(lus);
  o.stop = () => {
    o.aan = false;
    ren.dispose();
  };
  return o;
}
function label(o, tekst, kleur) {
  const l = h("div", "", tekst);
  l.style.cssText =
    "position:absolute;transform:translate(-50%,-130%);font-size:18px;font-weight:700;white-space:nowrap;padding:2px 8px;border-radius:20px;background:rgba(255,255,255,.85);color:" +
    (kleur || "#16213a");
  o.wrap.appendChild(l);
  return l;
}
function plaats(o, l, v) {
  const p = v.clone().project(o.cam);
  l.style.left = ((p.x + 1) / 2) * 100 + "%";
  l.style.top = ((1 - p.y) / 2) * 100 + "%";
}

function raceView(L, vak, rang, maxP, eind) {
  const zet = () => {
    const o = L.s3 || (L.s3 = bouwRace(L, vak));
    const N = Math.max(1, rang.length),
      bw = Math.min(1.4, 12 / N);
    rang.forEach((r, i) => {
      let b = o.ballen[r.id];
      if (!b) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.6, 24, 16),
          new THREE.MeshStandardMaterial({ color: r.k || "#888", roughness: 0.35 }),
        );
        m.castShadow = true;
        m.position.set(-10, 0.6, 0);
        o.sc.add(m);
        b = o.ballen[r.id] = { m, l: label(o, r.n, r.k) };
      }
      b.doelX = -10 + 20 * Math.min(1, r.p / Math.max(1, maxP));
      b.z = (i - (N - 1) / 2) * bw;
      b.l.textContent = (eind && i < 3 ? i + 1 + ". " : "") + r.n;
    });
  };
  if (L.s3 && L.s3.wrap.isConnected) zet();
  else {
    L.s3 = null;
    laadThree().then(zet);
  }
}
function bouwRace(L, vak) {
  const o = scene3d(vak);
  o.ballen = {};
  o.cam.position.set(0, 17, 15);
  o.cam.lookAt(0, 0, 0.5);
  const grond = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 16),
    new THREE.MeshStandardMaterial({ color: 0x9ccf86, roughness: 1 }),
  );
  grond.rotation.x = -Math.PI / 2;
  grond.receiveShadow = true;
  o.sc.add(grond);
  const baan = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 13),
    new THREE.MeshStandardMaterial({ color: 0xd9c6a5, roughness: 1 }),
  );
  baan.rotation.x = -Math.PI / 2;
  baan.position.y = 0.01;
  baan.receiveShadow = true;
  o.sc.add(baan);
  for (let k = 0; k < 8; k++) {
    const v = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 1.6),
      new THREE.MeshBasicMaterial({ color: k % 2 ? 0x16213a : 0xffffff }),
    );
    v.rotation.x = -Math.PI / 2;
    v.position.set(10.3, 0.02, -5.6 + k * 1.6);
    o.sc.add(v);
  }
  o.tick = () => {
    Object.values(o.ballen).forEach((b) => {
      if (b.doelX == null) return;
      b.m.position.x += (b.doelX - b.m.position.x) * 0.04;
      b.m.position.z += (b.z - b.m.position.z) * 0.1;
      b.m.rotation.z -= 0.05 * (b.doelX - b.m.position.x);
      plaats(o, b.l, b.m.position.clone().setY(0.9));
    });
  };
  L.stop3 = o.stop;
  return o;
}

function torenView(L, vak, erbij, totaal, doel, eind) {
  const zet = () => {
    let o = L.s3;
    if (!o) {
      o = L.s3 = bouwToren(L, vak, doel);
      o.direct(Math.max(0, totaal - erbij));
    }
    o.wachtrij += erbij;
    o.doel = doel;
    o.info.textContent = eind
      ? totaal >= doel
        ? "Gehaald! De toren raakt de wolken."
        : "Bijna! Nog " + (doel - totaal) + " blokken tot de wolken."
      : (erbij
          ? "+" + erbij + " blok" + (erbij === 1 ? "" : "ken") + " erbij"
          : "Geen blokken erbij") +
        " · " +
        totaal +
        " van " +
        doel;
  };
  if (L.s3 && L.s3.wrap.isConnected) zet();
  else {
    L.s3 = null;
    laadThree().then(zet);
  }
}
function bouwToren(L, vak, doel) {
  const o = scene3d(vak);
  o.blokken = 0;
  o.wachtrij = 0;
  o.doel = doel;
  const BH = 0.5;
  const grond = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 6, 0.4, 48),
    new THREE.MeshStandardMaterial({ color: 0x9ccf86 }),
  );
  grond.position.y = -0.2;
  grond.receiveShadow = true;
  o.sc.add(grond);
  const wolken = new THREE.Group();
  for (let k = 0; k < 16; k++) {
    const w = new THREE.Mesh(
      new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
    );
    const a = (k / 16) * Math.PI * 2;
    w.position.set(
      Math.cos(a) * (3.6 + Math.random() * 0.8),
      Math.random() * 0.4,
      Math.sin(a) * (3.6 + Math.random() * 0.8),
    );
    wolken.add(w);
  }
  wolken.position.y = doel * BH;
  o.sc.add(wolken);
  o.info = h("div");
  o.info.style.cssText =
    "position:absolute;left:24px;top:18px;font-size:30px;font-weight:700;background:rgba(255,255,255,.85);padding:6px 16px;border-radius:12px";
  o.wrap.appendChild(o.info);
  const KL = [0x1f5fbf, 0xe8590c, 0x2b8a3e, 0x7048e8, 0xf08c00, 0x0c8599, 0xc2255c];
  let vallend = null,
    t = 0;
  const blok = () => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, BH, 1.8),
      new THREE.MeshStandardMaterial({ color: KL[o.blokken % KL.length], roughness: 0.5 }),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    m.rotation.y = (((o.blokken * 7919) % 100) / 100 - 0.5) * 0.5;
    m.userData.doelY = o.blokken * BH + BH / 2;
    o.sc.add(m);
    o.blokken++;
    return m;
  };
  o.direct = (n) => {
    for (let k = 0; k < n; k++) {
      const m = blok();
      m.position.set(0, m.userData.doelY, 0);
    }
  };
  o.tick = () => {
    t += 0.01;
    if (!vallend && o.wachtrij > 0) {
      o.wachtrij--;
      const m = blok();
      m.position.set(
        (Math.random() - 0.5) * 0.3,
        m.userData.doelY + 6,
        (Math.random() - 0.5) * 0.3,
      );
      vallend = m;
    }
    if (vallend) {
      vallend.position.y -= Math.max(0.08, (vallend.position.y - vallend.userData.doelY) * 0.18);
      if (vallend.position.y <= vallend.userData.doelY) {
        vallend.position.y = vallend.userData.doelY;
        vallend = null;
      }
    }
    wolken.position.y = o.doel * BH;
    wolken.rotation.y = t * 0.3;
    const hoog = Math.max(o.blokken, o.doel) * BH,
      R = 14 + hoog * 1.2;
    o.cam.position.lerp(
      new THREE.Vector3(Math.sin(t * 0.4) * R, hoog * 0.6 + 5, Math.cos(t * 0.4) * R),
      0.03,
    );
    o.cam.lookAt(0, hoog * 0.45, 0);
  };
  L.stop3 = o.stop;
  return o;
}

function quizStart(L) {
  const d = L.d,
    modus = d.type,
    Q = (d.vragen || []).filter(geldig),
    T = Math.max(5, +d.tijd || 20);
  const vak = L.st.querySelector(".lvak");
  const h1 = L.st.querySelector("h1");
  const namen = modus === "toren" ? "schuil" : d.namen || "schuil";
  L.k = -1;
  L.fase = "lobby";
  LIVE.punten = {};
  LIVE.weg = new Set();
  let blokken = 0;
  const doel = () => Math.max(3, Math.ceil(spelers().length * Q.length * 0.6));
  const status = (x) =>
    lput("/status", Object.assign({ type: "quiz", modus, namen, aantal: Q.length }, x));
  const spelers = () =>
    Object.entries(LIVE.spelers).filter(
      ([id, p]) => p && p.n && !LIVE.weg.has(id) && !VIES_NAAM.test(p.n),
    );
  const haalSp = () =>
    lget("/spelers").then((s) => {
      LIVE.spelers = s || {};
      if (L.fase === "lobby") lobby();
    });
  function lobby() {
    vak.innerHTML = "";
    const w = h("div");
    w.style.cssText = "display:grid;grid-template-columns:560px 1fr;gap:28px;height:100%";
    const l = h("div");
    l.style.cssText = "display:flex;flex-direction:column;gap:20px";
    l.appendChild(codeBlok(false));
    if (namen === "zelf") l.appendChild(h("div", "t24", "Kies op je telefoon een naam."));
    const r = h("div", "pan");
    r.style.cssText =
      "display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start;overflow:hidden";
    const sp = spelers();
    r.appendChild(h("div", "kop", sp.length + " speler" + (sp.length === 1 ? "" : "s")));
    const br = h("div");
    br.style.cssText = "flex-basis:100%;height:0";
    r.appendChild(br);
    sp.forEach(([id, p]) => {
      const c = h("span", "", p.n);
      c.title = "Klik om deze naam weg te halen";
      c.style.cssText =
        "background:" +
        (p.k || "#16213a") +
        ";color:#fff;border-radius:30px;padding:6px 16px;font-size:24px;font-weight:700;cursor:pointer";
      c.onclick = (ev) => {
        ev.stopPropagation();
        LIVE.weg.add(id);
        lput("/spelers/" + id, null, "DELETE");
        lobby();
      };
      r.appendChild(c);
    });
    w.appendChild(l);
    w.appendChild(r);
    vak.appendChild(w);
  }
  function antw(a, v) {
    const ge = {};
    Object.values(a || {}).forEach((x) => {
      if (x.v === v && x.id && !ge[x.id] && !LIVE.weg.has(x.id)) ge[x.id] = x;
    });
    return Object.values(ge);
  }
  function vraag() {
    L.fase = "vraag";
    if (L.stop3) {
      L.stop3();
      L.stop3 = null;
      L.s3 = null;
    }
    const q = Q[L.k],
      getal = q.soort === "getal",
      op = getal ? [] : filterOpties(q.o);
    L.op = op;
    L.eind = Date.now() + T * 1000;
    h1.textContent = q.t;
    h1.style.fontSize = q.t.length > 90 ? "30px" : q.t.length > 45 ? "38px" : "";
    status({
      fase: "vraag",
      vraag: d.id + "-" + L.k,
      nr: L.k,
      tekst: q.t,
      soort: getal ? "getal" : "kies",
      opties: op.map((x) => x.t),
      optI: op.map((x) => x.i),
      tijd: T,
    });
    vak.innerHTML = "";
    const g = h("div");
    if (getal) {
      g.className = "pan t34";
      g.style.cssText = "height:330px;display:flex;align-items:center;justify-content:center";
      g.textContent = "Typ je antwoord op je telefoon.";
    }
    if (!getal)
      g.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:20px;height:330px";
    op.forEach((x, j) => {
      const t = h("div");
      t.className = "qopt";
      t.style.cssText =
        "background:" +
        LZK[j] +
        ";color:#fff;border-radius:14px;display:flex;align-items:center;gap:20px;padding:0 28px;font-size:34px;font-weight:700;transition:opacity .4s";
      t.appendChild(h("span", "", LZL[j]));
      const s = h("span", "", x.t);
      s.style.fontWeight = "400";
      t.appendChild(s);
      const n = h("b", "qn");
      n.style.marginLeft = "auto";
      t.appendChild(n);
      g.appendChild(t);
    });
    vak.appendChild(g);
    const voet = h("div");
    voet.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;margin-top:24px;font-size:28px";
    const tel = h("span", "", "0 antwoorden");
    const klok = h("b", "", String(T));
    klok.style.cssText = "font-size:56px;font-variant-numeric:tabular-nums";
    voet.appendChild(h("span", "t24", "Vraag " + (L.k + 1) + " van " + Q.length));
    voet.appendChild(tel);
    voet.appendChild(klok);
    vak.appendChild(voet);
    const n = spelers().length;
    L.poll = lPoll(
      () =>
        lAnt(d.id + "-" + L.k).then((a) => {
          const an = antw(a, d.id + "-" + L.k);
          tel.textContent = an.length + " van " + n + " antwoorden";
          if (n && an.length >= n) uitslag();
        }),
      1000,
    );
    L.klok = setInterval(() => {
      const s = Math.max(0, Math.ceil((L.eind - Date.now()) / 1000));
      klok.textContent = s;
      if (s <= 0) uitslag();
    }, 250);
  }
  function uitslag() {
    if (L.fase !== "vraag") return;
    lStop(L.poll);
    clearInterval(L.klok);
    L.fase = "uitslag";
    const q = Q[L.k],
      goedI = q.g,
      op = L.op;
    const v = d.id + "-" + L.k;
    L.klaarU = lAnt(v).then((a) => {
      const ant = antw(a, v);
      let goedN = 0;
      const getal = q.soort === "getal",
        doelG = getalVan(q.getal),
        marge = Math.abs(getalVan(q.marge)) || 0;
      const isGoed = (x) => (getal ? Math.abs(+x.a - doelG) <= marge + 1e-9 : x.a === goedI);
      ant.forEach((x) => {
        const p = (LIVE.punten[x.id] = LIVE.punten[x.id] || { p: 0, g: 0 });
        if (isGoed(x)) {
          goedN++;
          const ms = Math.min(T * 1000, Math.max(0, +x.ms || 0));
          p.p += Math.round(1000 - (500 * ms) / (T * 1000));
          p.g++;
        }
      });
      L.erbij = goedN;
      blokken += goedN;
      const rang = rangLijst();
      const pm = {};
      rang.forEach((r, i) => (pm[r.id] = { p: r.p, r: i + 1 }));
      status({
        fase: "uitslag",
        vraag: v,
        nr: L.k,
        tekst: q.t,
        soort: getal ? "getal" : "kies",
        antwoord: getal ? doelG : null,
        marge,
        opties: op.map((x) => x.t),
        goed: op.findIndex((x) => x.i === goedI),
        uitleg: q.n || "",
        punten: modus === "toren" ? null : pm,
        blokken,
        doel: doel(),
      });
      if (getal) {
        const g = vak.firstChild;
        g.innerHTML = "";
        g.style.flexDirection = "column";
        g.style.gap = "14px";
        g.appendChild(h("div", "", "Goed antwoord: " + q.getal));
        const fout = {};
        ant
          .filter((x) => !isGoed(x))
          .forEach((x) => {
            fout[x.a] = (fout[x.a] || 0) + 1;
          });
        const ff = Object.entries(fout)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3);
        g.appendChild(
          h(
            "div",
            "t24",
            goedN +
              " van " +
              ant.length +
              " goed" +
              (ff.length
                ? " · vaak fout: " +
                  ff.map(([a, n]) => String(a).replace(".", ",") + " (" + n + "x)").join(", ")
                : ""),
          ),
        );
      }
      vak.querySelectorAll(".qopt").forEach((t, j) => {
        if (op[j].i !== goedI) t.style.opacity = ".3";
        t.querySelector(".qn").textContent = ant.filter((x) => x.a === op[j].i).length;
      });
      if (q.n) {
        const u = h("div", "pan t24", q.n);
        u.style.marginTop = "16px";
        vak.replaceChild(u, vak.lastChild);
      }
    });
  }
  function rangLijst() {
    return spelers()
      .map(([id, p]) => ({ id, n: p.n, k: p.k, p: (LIVE.punten[id] || { p: 0 }).p }))
      .sort((a, b) => b.p - a.p);
  }
  function stand(eind) {
    L.fase = eind ? "einde" : "stand";
    const rang = rangLijst();
    if (eind) {
      const pm = {};
      rang.forEach((r, i) => (pm[r.id] = { p: r.p, r: i + 1 }));
      status({
        fase: "einde",
        punten: modus === "toren" ? null : pm,
        blokken,
        doel: doel(),
        gehaald: blokken >= doel(),
      });
    }
    if (modus === "toren") {
      h1.textContent = eind ? (blokken >= doel() ? "Gehaald!" : "Bijna!") : "Onze toren";
      torenView(L, vak, L.k < 0 ? 0 : L.erbij || 0, blokken, doel(), eind);
      L.erbij = 0;
      return;
    }
    if (modus === "race") {
      h1.textContent = eind ? "Finish!" : "De race";
      raceView(L, vak, rang, 1000 * Q.length, eind);
      return;
    }
    h1.textContent = eind ? "Eindstand" : "Tussenstand";
    vak.innerHTML = "";
    const lijst = h("div");
    lijst.style.cssText = "display:flex;flex-direction:column;gap:12px";
    rang.slice(0, 5).forEach((r, i) => {
      const rij = h("div", "pan");
      rij.style.cssText =
        "display:flex;align-items:center;gap:20px;padding:14px 24px;" +
        (eind && i < 3 ? "font-size:38px" : "font-size:30px");
      rij.appendChild(h("div", "nr", i + 1));
      const nm = h("b", "", r.n);
      nm.style.color = r.k || "inherit";
      rij.appendChild(nm);
      const pt = h("span", "", r.p + " punten");
      pt.style.marginLeft = "auto";
      rij.appendChild(pt);
      lijst.appendChild(rij);
    });
    if (!rang.length) lijst.appendChild(h("div", "pan t34", "Nog geen spelers."));
    vak.appendChild(lijst);
  }
  L.verder = () => {
    if (L.fase === "lobby" || L.fase === "stand") {
      lStop(L.poll);
      if (L.k + 1 < Q.length) {
        L.k++;
        vraag();
      } else stand(true);
      return true;
    }
    if (L.fase === "vraag") {
      uitslag();
      return true;
    }
    if (L.fase === "uitslag") {
      const eind = L.k + 1 >= Q.length;
      L.fase = "wacht";
      (L.klaarU || Promise.resolve()).then(() => stand(eind));
      return true;
    }
    if (L.fase === "wacht") return true;
    return false;
  };
  L.stop = () => {
    if (L.stop3) L.stop3();
  };
  if (!Q.length) {
    vak.appendChild(h("div", "pan t34", "Nog geen vragen."));
    L.verder = () => false;
    return;
  }
  if (modus !== "quiz") laadThree();
  status({ fase: "lobby" });
  lobby();
  haalSp();
  L.poll = lPoll(haalSp, 1500);
}

/* codekraker: ieder speelt in eigen tempo, elk goed antwoord geeft een cijfer van de code */
function kraakStart(L) {
  const d = L.d,
    Q = (d.vragen || []).filter(geldig).slice(0, 8),
    v = d.id;
  const vak = L.st.querySelector(".lvak");
  const h1 = L.st.querySelector("h1");
  const namen = d.namen || "schuil";
  const vr = Q.map((q) => {
    if (q.soort === "getal")
      return { t: q.t, o: [], getal: getalVan(q.getal), marge: Math.abs(getalVan(q.marge)) || 0 };
    const op = filterOpties(q.o);
    return { t: q.t, o: op.map((x) => x.t), g: op.findIndex((x) => x.i === q.g) };
  });
  const code = vr.map(() => Math.floor(Math.random() * 10)).join("");
  L.fase = "lobby";
  LIVE.weg = new Set();
  const status = (x) =>
    lput("/status", Object.assign({ type: "kraak", vraag: v, namen, vragen: vr, code }, x));
  const spelers = () =>
    Object.entries(LIVE.spelers).filter(
      ([id, p]) => p && p.n && !LIVE.weg.has(id) && !VIES_NAAM.test(p.n),
    );
  let ant = [];
  const haal = () =>
    Promise.all([lget("/spelers"), lAnt(v)]).then(([s, a]) => {
      LIVE.spelers = s || {};
      ant = Object.values(a || {}).filter((x) => x.v === v);
      teken();
    });
  function voortgang() {
    const m = {};
    ant.forEach((x) => {
      const p = (m[x.id] = m[x.id] || { goed: new Set(), klaar: 0 });
      if (x.k != null) p.goed.add(x.k);
      if (x.klaar && !p.klaar) p.klaar = x.t || Date.now();
    });
    return spelers()
      .map(([id, p]) => ({
        id,
        n: p.n,
        k: p.k,
        g: (m[id] || { goed: new Set() }).goed.size,
        klaar: (m[id] || {}).klaar || 0,
      }))
      .sort((a, b) =>
        a.klaar && b.klaar ? a.klaar - b.klaar : b.klaar ? 1 : a.klaar ? -1 : b.g - a.g,
      );
  }
  function teken() {
    vak.innerHTML = "";
    if (L.fase === "lobby") {
      const w = h("div");
      w.style.cssText = "display:grid;grid-template-columns:560px 1fr;gap:28px;height:100%";
      const l = h("div");
      l.appendChild(codeBlok(false));
      if (namen === "zelf") l.appendChild(h("div", "t24", "Kies op je telefoon een naam."));
      const r = h("div", "pan");
      r.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start";
      const sp = spelers();
      r.appendChild(h("div", "kop", sp.length + " speler" + (sp.length === 1 ? "" : "s")));
      const br = h("div");
      br.style.cssText = "flex-basis:100%;height:0";
      r.appendChild(br);
      sp.forEach(([id, p]) => {
        const c = h("span", "", p.n);
        c.title = "Klik om deze naam weg te halen";
        c.style.cssText =
          "background:" +
          (p.k || "#16213a") +
          ";color:#fff;border-radius:30px;padding:6px 16px;font-size:24px;font-weight:700;cursor:pointer";
        c.onclick = (ev) => {
          ev.stopPropagation();
          LIVE.weg.add(id);
          lput("/spelers/" + id, null, "DELETE");
          teken();
        };
        r.appendChild(c);
      });
      w.appendChild(l);
      w.appendChild(r);
      vak.appendChild(w);
      return;
    }
    const rij = voortgang();
    const top = h("div");
    top.style.cssText = "display:flex;gap:12px;justify-content:center;margin-bottom:18px";
    const gekr = rij.filter((x) => x.klaar).length;
    vr.forEach((_, i) => {
      const c = h("div", "", L.fase === "einde" ? code[i] : "?");
      c.style.cssText =
        "width:70px;height:84px;border-radius:12px;background:var(--ink);color:#fff;font-size:52px;font-weight:700;display:flex;align-items:center;justify-content:center";
      top.appendChild(c);
    });
    vak.appendChild(top);
    const lijst = h("div");
    lijst.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px;overflow:hidden;max-height:330px";
    rij.forEach((r, i) => {
      const p = h("div", "pan");
      p.style.cssText = "display:flex;align-items:center;gap:12px;padding:10px 16px;font-size:22px";
      const nm = h("b", "", (r.klaar ? i + 1 + ". " : "") + r.n);
      nm.style.cssText = "flex:1;color:" + (r.k || "inherit");
      p.appendChild(nm);
      const dots = h("span");
      vr.forEach((_, j) => {
        const dt = h("i");
        dt.style.cssText =
          "display:inline-block;width:14px;height:14px;border-radius:50%;margin-left:4px;background:" +
          (j < r.g ? "#2b8a3e" : "var(--panel2)");
        dots.appendChild(dt);
      });
      p.appendChild(dots);
      if (r.klaar) p.appendChild(h("span", "", "🔓"));
      lijst.appendChild(p);
    });
    vak.appendChild(lijst);
    h1.textContent =
      L.fase === "einde" ? "De code was " + code : d.titel + " · " + gekr + " gekraakt";
  }
  L.verder = () => {
    if (L.fase === "lobby") {
      L.fase = "spel";
      status({ fase: "spel" });
      teken();
      return true;
    }
    if (L.fase === "spel") {
      L.fase = "einde";
      const rij = voortgang();
      const pm = {};
      rij.forEach((r, i) => (pm[r.id] = { r: i + 1, g: r.g, klaar: !!r.klaar }));
      status({ fase: "einde", punten: pm });
      teken();
      return true;
    }
    return false;
  };

  if (!vr.length) {
    vak.appendChild(h("div", "pan t34", "Nog geen vragen."));
    L.verder = () => false;
    return;
  }
  status({ fase: "lobby" });
  haal();
  L.poll = lPoll(haal, 1500);
}

/* 3D-eiland: opent het eiland-spel met jouw vragen */
function eilandStart(L) {
  const d = L.d,
    vak = L.st.querySelector(".lvak");
  const Q = (d.vragen || [])
    .filter((q) => geldig(q) && q.soort !== "getal")
    .map((q) => {
      const op = filterOpties(q.o).slice(0, 4);
      return {
        t: q.t,
        o: op.map((x) => x.t),
        g: Math.max(
          0,
          op.findIndex((x) => x.i === q.g),
        ),
        n: q.n || "",
      };
    });
  const b = h("div", "pan");
  b.style.cssText =
    "height:100%;display:flex;flex-direction:column;justify-content:center;gap:20px";
  b.appendChild(h("div", "t34", "Loop met je bol naar het goede antwoord."));
  vak.appendChild(b);
  let open = false;
  L.verder = () => {
    if (open || !Q.length) return false;
    open = true;
    const ov = h("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:96;background:#000";
    const f = h("iframe");
    f.src =
      "lessen/eiland.html#" +
      encodeURIComponent(JSON.stringify({ v: Q, t: +d.tijd || 20, titel: d.titel }));
    f.style.cssText = "width:100%;height:100%;border:0";
    const x = h("button", "", "Sluiten");
    x.style.cssText =
      "position:fixed;left:12px;top:12px;z-index:97;border:0;border-radius:8px;padding:8px 14px;background:rgba(0,0,0,.6);color:#fff;font:16px Calibri,Arial";
    x.onclick = (e) => {
      e.stopPropagation();
      ov.remove();
      L.ov = null;
    };
    ov.appendChild(f);
    ov.appendChild(x);
    document.body.appendChild(ov);
    L.ov = ov;
    setTimeout(() => f.focus(), 300);
    return true;
  };
  L.stop = () => {
    if (L.ov) L.ov.remove();
  };
}
