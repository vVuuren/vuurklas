/* Vuurklas denkspellen: samen puzzel, meningslijn en ordenen.
   Het bord en de schermen van de leerlingen hebben elk een eigen rol: leerlingen zien en doen iets
   op hun eigen scherm, het bord laat het geheel van de klas zien. Er gaan geen namen online. */
"use strict";

const DENK_SJ = {
  puzzel: {
    naam: "Samen puzzel",
    groep: "spel",
    vorm: "Klas samen",
    uit: "Iedereen krijgt op het eigen scherm een andere aanwijzing. Alleen samen los je het op",
    maak: () => ({
      type: "puzzel",
      fase: "Samen",
      titel: "Hoeveel kost de lening in totaal?",
      antwoord: "",
      aanwijzingen: ["", "", ""],
    }),
  },
  lijn: {
    naam: "Meningslijn",
    groep: "interactief",
    uit: "Iedereen zet op het eigen scherm een streepje op een lijn. Het bord laat zien hoe de klas verdeeld is",
    maak: () => ({
      type: "lijn",
      fase: "Samen",
      titel: "Lenen voor iets wat je nu wilt hebben is slim.",
      links: "Helemaal oneens",
      rechts: "Helemaal eens",
    }),
  },
  beste: {
    naam: "Beste uitleg",
    groep: "spel",
    vorm: "Klas kiest samen",
    uit: "Iedereen schrijft anoniem een korte uitleg, daarna kiest de klas op het eigen scherm de duidelijkste",
    maak: () => ({
      type: "beste",
      fase: "Samen",
      titel: "Leg in je eigen woorden uit: wat is rente?",
      tijd: 90,
    }),
  },
  orden: {
    naam: "Ordenen",
    groep: "interactief",
    uit: "Leerlingen zetten kaartjes op hun eigen scherm in de goede volgorde. Het bord toont wat de klas heeft",
    maak: () => ({
      type: "orden",
      fase: "Samen",
      titel: "Zet de stappen in de goede volgorde",
      items: ["", "", ""],
    }),
  },
};
Object.assign(LIVE_SJ, DENK_SJ);
LIVE_TYPES.push(...Object.keys(DENK_SJ));

const DENK = {};

/* ---------- gedeelde hulpjes ---------- */
function denkInfo(d) {
  if (d.type === "puzzel")
    return (
      (d.aanwijzingen || []).filter((x) => x.trim()).length + " aanwijzingen, ieder een andere"
    );
  if (d.type === "beste")
    return (
      "Schrijven" + (+d.tijd ? " (" + d.tijd + " s)" : "") + ", dan stemmen op de duidelijkste"
    );
  if (d.type === "lijn") return (d.links || "") + "  ←  →  " + (d.rechts || "");
  return (d.items || []).filter((x) => x.trim()).length + " kaartjes om te ordenen";
}
function denkBord(L) {
  const vak = L.st.querySelector(".lvak");
  const w = h("div", "twee");
  w.style.height = "100%";
  const l = h("div");
  l.style.cssText = "display:flex;flex-direction:column;gap:20px";
  l.appendChild(codeBlok(true));
  const tel = h("div", "pan t34", "0 binnen");
  l.appendChild(tel);
  const r = h("div", "pan dk-hoofd");
  w.appendChild(l);
  w.appendChild(r);
  vak.appendChild(w);
  return { w, l, r, tel };
}
function denkVol(b) {
  /* na het starten krijgt het rechterdeel de hele breedte */
  b.l.remove();
  b.r.style.gridColumn = "1/-1";
}
function mmss(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function denkSleutels(o) {
  return Object.keys(o || {}).sort();
}

/* ---------- A. samen puzzel ---------- */
DENK.puzzel = function (L) {
  const d = L.d,
    v = d.id,
    aanw = (d.aanwijzingen || []).map((x) => x.trim()).filter(Boolean),
    hash = vkHash(vkNorm(d.antwoord)),
    t0 = Date.now();
  let opgelost = 0,
    klaar = false;
  const status = (extra) =>
    lput(
      "/status",
      Object.assign({ type: "puzzel", vraag: v, tekst: d.titel, aanw, hash, opgelost: 0 }, extra),
    );
  status();
  const b = denkBord(L);
  b.r.innerHTML = "";
  b.r.appendChild(h("div", "dk-tag", "Samen puzzel"));
  const tegels = h("div", "dk-tegels");
  const tg = aanw.map((x, i) => {
    const t = h("div", "dk-tegel");
    t.appendChild(h("div", "dk-tn", "" + (i + 1)));
    const tx = h("div", "dk-tt", "Aanwijzing " + (i + 1));
    t.appendChild(tx);
    const c = h("div", "dk-tc", "");
    t.appendChild(c);
    tegels.appendChild(t);
    return { t, tx, c };
  });
  b.r.appendChild(tegels);
  const voet = h("div", "dk-voet", "Iedereen heeft een andere aanwijzing. Praat met elkaar.");
  b.r.appendChild(voet);
  let joins = [],
    pogingen = 0;
  const haal = () =>
    Promise.all([lAnt(v + "j"), lAnt(v + "g")]).then(([j, g]) => {
      joins = denkSleutels(j).map((k) => j[k]);
      const gs = Object.values(g || {});
      pogingen = gs.length;
      const n = aanw.length || 1;
      b.tel.textContent = joins.length + " leerling" + (joins.length === 1 ? "" : "en") + " binnen";
      tg.forEach((x, i) => {
        const aantal = joins.filter((_, p) => p % n === i).length;
        x.c.textContent = aantal
          ? aantal + " leerling" + (aantal === 1 ? "" : "en")
          : "nog niemand";
        x.t.classList.toggle("aan", aantal > 0);
      });
      voet.textContent = pogingen
        ? pogingen + " poging" + (pogingen === 1 ? "" : "en") + " tot nu toe"
        : "Iedereen heeft een andere aanwijzing. Praat met elkaar.";
      if (!opgelost && gs.some((x) => x.h === hash)) {
        opgelost = Date.now() - t0;
        klaarMelding();
        status({ opgelost: 1 });
      }
    });
  const klok = h("div", "dk-klok", "0:00");
  b.r.appendChild(klok);
  const iv = setInterval(() => {
    if (!opgelost && !klaar) klok.textContent = mmss(Date.now() - t0);
  }, 1000);
  const oud = L.stop;
  L.stop = () => {
    clearInterval(iv);
    if (oud) oud();
  };
  const klaarMelding = () => {
    klok.textContent = mmss(opgelost);
    b.r.classList.add("dk-gelukt");
    voet.textContent =
      "Opgelost in " +
      mmss(opgelost) +
      " met " +
      pogingen +
      " poging" +
      (pogingen === 1 ? "" : "en");
    b.r.insertBefore(h("div", "dk-groot", "Opgelost!"), tegels);
  };
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap) return false;
    L.stap = 1;
    klaar = true;
    haal().then(() => {
      denkVol(b);
      tegels.innerHTML = "";
      tegels.classList.add("dk-open");
      aanw.forEach((x, i) => {
        const t = h("div", "dk-tegel aan");
        t.appendChild(h("div", "dk-tn", "" + (i + 1)));
        t.appendChild(h("div", "dk-tt", x));
        tegels.appendChild(t);
      });
      if (!opgelost) voet.textContent = "Het antwoord: " + d.antwoord;
      else voet.textContent += ". Het antwoord: " + d.antwoord;
      status({ opgelost: 1, toon: 1 });
    });
    return true;
  };
};

/* ---------- B. meningslijn ---------- */
DENK.lijn = function (L) {
  const d = L.d,
    v = d.id;
  const status = (ronde) =>
    lput("/status", {
      type: "lijn",
      vraag: v,
      tekst: d.titel,
      links: d.links || "",
      rechts: d.rechts || "",
      ronde,
    });
  status(1);
  const b = denkBord(L);
  const kop = h("div", "dk-tag", "Meningslijn");
  const spoor = h("div", "dk-spoor");
  b.r.appendChild(kop);
  b.r.appendChild(spoor);
  const voet = h("div", "dk-voet", "Kies op je eigen scherm hoe eens je het bent.");
  b.r.appendChild(voet);
  let r1 = [],
    r2 = [];
  const haal = () =>
    Promise.all([lAnt(v + "r1"), lAnt(v + "r2")]).then(([a, c]) => {
      const pak = (o) => {
        const m = {};
        Object.values(o || {}).forEach((x) => {
          if (typeof x.a === "number") m[x.id] = Math.max(0, Math.min(100, x.a));
        });
        return Object.values(m);
      };
      r1 = pak(a);
      r2 = pak(c);
      const n = L.stap >= 2 ? r2.length : r1.length;
      b.tel.textContent = n + " stem" + (n === 1 ? "" : "men") + " binnen";
    });
  const midden = (a) => {
    const s = a.slice().sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : 50;
  };
  const rij = (titel, data, kleur, hoog) => {
    const w = h("div", "dk-lijn");
    w.appendChild(h("div", "dk-lijnt", titel));
    const sp = h("div", "dk-baan");
    sp.style.height = (hoog || 190) + "px";
    const maxR = Math.floor(((hoog || 190) - 24) / 30);
    const rijen = [];
    data
      .slice()
      .sort((x, y) => x - y)
      .forEach((x, i) => {
        let r = 0;
        while (rijen[r] !== undefined && x - rijen[r] < 3.2 && r < maxR) r++;
        rijen[r] = x;
        const p = h("i", "dk-punt");
        p.style.cssText =
          "left:" +
          x +
          "%;bottom:" +
          (6 + r * 30) +
          "px;background:" +
          kleur +
          ";animation-delay:" +
          Math.min(i * 40, 1200) +
          "ms";
        sp.appendChild(p);
      });
    const m = h("div", "dk-mid");
    m.style.left = midden(data) + "%";
    if (data.length) sp.appendChild(m);
    const as = h("div", "dk-as");
    as.appendChild(h("span", "", d.links || ""));
    as.appendChild(h("span", "", d.rechts || ""));
    sp.appendChild(as);
    w.appendChild(sp);
    return w;
  };
  const toonR1 = () => {
    spoor.innerHTML = "";
    spoor.appendChild(rij("Wat de klas vindt", r1, "#1f5fbf"));
    voet.textContent =
      r1.length +
      " stemmen. De streep laat het midden zien. Praat met elkaar: waarom zet je het daar?";
  };
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap >= (d.opnieuw ? 3 : 1)) return false;
    L.stap++;
    haal().then(() => {
      if (L.stap === 1) {
        denkVol(b);
        toonR1();
      } else if (L.stap === 2) {
        status(2);
        spoor.innerHTML = "";
        spoor.appendChild(rij("Voor het gesprek", r1, "#9aa5b8"));
        voet.textContent = "Stem nu opnieuw op je eigen scherm. Veranderde je van mening?";
        b.tel.textContent = "0 stemmen binnen";
        b.l.parentNode || b.w.insertBefore(b.l, b.r);
        b.r.style.gridColumn = "";
      } else {
        denkVol(b);
        spoor.innerHTML = "";
        b.r.classList.add("dk-kompakt");
        spoor.appendChild(rij("Voor het gesprek", r1, "#9aa5b8", 90));
        spoor.appendChild(rij("Na het gesprek", r2, "#e8590c", 90));
        const dm = Math.round(midden(r2) - midden(r1));
        voet.textContent =
          Math.abs(dm) < 4
            ? "Het midden bleef bijna gelijk."
            : "Het midden schoof " +
              Math.abs(dm) +
              " punten naar " +
              (dm > 0 ? d.rechts || "rechts" : d.links || "links") +
              ".";
      }
    });
    return true;
  };
};

/* ---------- C. ordenen ---------- */
DENK.orden = function (L) {
  const d = L.d,
    v = d.id,
    items = (d.items || []).map((x) => x.trim()).filter(Boolean);
  /* de kaartjes gaan door elkaar online; het bord weet de goede volgorde */
  let perm = items.map((_, i) => i);
  for (let k = 0; k < 20 && items.length > 1; k++) {
    perm.sort(() => Math.random() - 0.5);
    if (perm.some((x, i) => x !== i)) break;
  }
  lput("/status", {
    type: "orden",
    vraag: v,
    tekst: d.titel,
    items: perm.map((i) => items[i]),
  });
  const b = denkBord(L);
  b.r.appendChild(h("div", "dk-tag", "Ordenen"));
  const lijst = h("div", "dk-lijst");
  b.r.appendChild(lijst);
  const voet = h("div", "dk-voet", "Zet de kaartjes op je eigen scherm in de goede volgorde.");
  b.r.appendChild(voet);
  let ant = [];
  const haal = () =>
    lAnt(v).then((a) => {
      const m = {};
      Object.values(a || {}).forEach((x) => {
        if (Array.isArray(x.o) && x.o.length === items.length) m[x.id] = x.o;
      });
      ant = Object.values(m);
      b.tel.textContent = ant.length + " ingeleverd";
    });
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap) return false;
    L.stap = 1;
    haal().then(() => {
      denkVol(b);
      b.r.classList.add("dk-kompakt");
      const n = ant.length;
      const goed = (o, p) => perm[o[p]] === p;
      const perPlek = items.map((_, p) => ant.filter((o) => goed(o, p)).length);
      const helemaal = ant.filter((o) => items.every((_, p) => goed(o, p))).length;
      lijst.innerHTML = "";
      items.forEach((tx, p) => {
        const r = h("div", "dk-kaart");
        r.appendChild(h("div", "dk-kn", "" + (p + 1)));
        r.appendChild(h("div", "dk-kt", tx));
        const pr = n ? Math.round((100 * perPlek[p]) / n) : 0;
        const bar = h("div", "dk-kb");
        const vul = h("i");
        setTimeout(() => (vul.style.width = pr + "%"), 60);
        vul.style.background = pr >= 75 ? "#2b8a3e" : pr >= 40 ? "#e8590c" : "#c92a2a";
        bar.appendChild(vul);
        r.appendChild(bar);
        r.appendChild(h("div", "dk-kp", pr + "%"));
        lijst.appendChild(r);
      });
      voet.textContent = n
        ? helemaal +
          " van " +
          n +
          " leerlingen had alles goed. De balk laat zien hoeveel leerlingen dit kaartje op de goede plek zetten."
        : "Nog niemand heeft iets ingeleverd.";
    });
    return true;
  };
};

/* ---------- D. beste uitleg ---------- */
DENK.beste = function (L) {
  const d = L.d,
    v = d.id,
    tijd = Math.max(0, +d.tijd || 0),
    max = 140;
  let t0 = 0;
  const status = (extra) =>
    lput(
      "/status",
      Object.assign({ type: "beste", vraag: v, tekst: d.titel, fase: "wacht", max }, extra),
    );
  status();
  const b = denkBord(L);
  b.r.appendChild(h("div", "dk-tag", "Beste uitleg"));
  const hint = h(
    "div",
    "dk-hint",
    "Schrijf op je eigen scherm in je eigen woorden. Het blijft anoniem.",
  );
  b.r.appendChild(hint);
  const raster = h("div", "dk-raster");
  b.r.appendChild(raster);
  const voet = h("div", "dk-voet", "");
  b.r.appendChild(voet);
  const klok = h("div", "dk-klok", tijd ? mmss(tijd * 1000) : "");
  b.r.appendChild(klok);
  b.tel.style.display = "none";
  let pauze = 0;
  const toonKlok = () => {
    if (L.stap === 1 && tijd && t0) {
      const rest = tijd * 1000 - ((pauze || Date.now()) - t0);
      klok.innerHTML =
        "<span>" +
        (rest > 0 ? mmss(rest) : "Tijd om!") +
        '</span><span class="tknop">' +
        (pauze ? TK_ICOON.play : TK_ICOON.pauze) +
        "</span>";
    } else klok.textContent = "";
  };
  klok.style.cursor = "pointer";
  klok.title = "Pauze of verder";
  klok.onclick = (e) => {
    e.stopPropagation();
    if (L.stap !== 1 || !t0) return;
    if (pauze) {
      t0 += Date.now() - pauze;
      pauze = 0;
    } else pauze = Date.now();
    toonKlok();
  };
  const iv = setInterval(toonKlok, 500);
  const oud = L.stop;
  L.stop = () => {
    clearInterval(iv);
    if (oud) oud();
  };
  let ingel = [],
    kaarten = [],
    stem = {};
  const laatste = (o) => {
    const m = {};
    denkSleutels(o).forEach((k) => (m[o[k].id] = o[k]));
    return Object.values(m);
  };
  const haal = () =>
    Promise.all([lAnt(v + "u"), lAnt(v + "s")]).then(([u, s]) => {
      ingel = laatste(u).filter(
        (x) =>
          typeof x.t === "string" && x.t.trim() && x.t.length <= max + 20 && !VIES_NAAM.test(x.t),
      );
      stem = {};
      laatste(s).forEach((x) => {
        stem[x.k] = (stem[x.k] || 0) + 1;
      });
      const nS = Object.values(stem).reduce((a, c) => a + c, 0);
      if (L.stap === 0)
        b.tel.textContent =
          ingel.length + " uitleg" + (ingel.length === 1 ? "" : "gen") + " binnen";
      if (L.stap === 1) {
        voet.textContent =
          nS +
          " stem" +
          (nS === 1 ? "" : "men") +
          " binnen. Klik een uitleg weg als die niet past.";
        if (L.klaar) L.klaar();
      }
    });
  const tekenKaarten = (uitslag) => {
    raster.innerHTML = "";
    const n = kaarten.length;
    raster.style.gridTemplateColumns = "repeat(" + (n <= 4 ? 2 : 4) + ", 1fr)";
    raster.classList.toggle("groot", n <= 2);
    raster.classList.toggle("uit", !!uitslag);
    b.r.classList.toggle("dk-kompakt", !!uitslag);
    const hoogste = uitslag
      ? Math.max(0, ...kaarten.filter((k) => !k.x).map((k) => stem[k.i] || 0))
      : 0;
    const totaal = Math.max(
      1,
      Object.values(stem).reduce((a, c) => a + c, 0),
    );
    kaarten.forEach((k, j) => {
      const c = h("div", "dk-uk");
      c.appendChild(h("b", "dk-ul", String.fromCharCode(65 + j)));
      const body = h("div", "dk-ubody");
      body.appendChild(h("div", "dk-ut", k.t));
      c.appendChild(body);
      if (k.x) c.classList.add("weg");
      if (uitslag && !k.x) {
        const aantal = stem[k.i] || 0;
        const bar = h("div", "dk-ub");
        const vul = h("i");
        setTimeout(() => (vul.style.width = Math.round((100 * aantal) / totaal) + "%"), 60);
        bar.appendChild(vul);
        body.appendChild(bar);
        body.appendChild(h("div", "dk-ua", aantal + " stem" + (aantal === 1 ? "" : "men")));
        if (aantal === hoogste && hoogste > 0) c.classList.add("winnaar");
      }
      if (!uitslag) {
        c.style.cursor = "pointer";
        c.onclick = () => {
          k.x = k.x ? 0 : 1;
          c.classList.toggle("weg", !!k.x);
          status({ fase: "stem", kaarten });
        };
      }
      raster.appendChild(c);
    });
  };
  haal();
  L.poll = lPoll(haal, 1500);
  L.verder = () => {
    if (L.stap >= 3) return false;
    if (L.stap === 0) {
      L.stap = 1;
      t0 = Date.now();
      b.tel.style.display = "";
      hint.textContent = "Schrijf op je eigen scherm in je eigen woorden. Het blijft anoniem.";
      status({ fase: "schrijf" });
      return true;
    }
    haal().then(() => {
      if (L.stap === 1) {
        if (ingel.length < 2) {
          L.stap = 3;
          hint.textContent = "Er zijn te weinig uitleggen om uit te kiezen (minimaal 2).";
          voet.textContent = "Klik nog een keer om door te gaan naar de volgende dia.";
          status({ fase: "uitslag", kaarten: [], uit: {} });
          return;
        }
        L.stap = 2;
        const keuze = ingel
          .slice()
          .sort(() => Math.random() - 0.5)
          .slice(0, 8);
        kaarten = keuze.map((x, i) => ({ i, t: x.t.trim().slice(0, max), a: x.id, x: 0 }));
        denkVol(b);
        hint.textContent = "Stem op je eigen scherm op de duidelijkste uitleg.";
        tekenKaarten(false);
        status({ fase: "stem", kaarten });
      } else {
        L.stap = 3;
        const uit = {};
        kaarten.forEach((k) => (uit[k.i] = k.x ? 0 : stem[k.i] || 0));
        hint.textContent = "De klas koos de duidelijkste uitleg.";
        tekenKaarten(true);
        voet.textContent = "";
        status({ fase: "uitslag", kaarten, uit });
      }
    });
    return true;
  };
};

/* ---------- editor ---------- */
function denkPaneel(p, d) {
  if (d.type === "puzzel") {
    veld(p, "Wat moet de klas oplossen? (staat op het bord)", d, "titel", "lang");
    veld(p, "Het goede antwoord", d, "antwoord");
    veld(
      p,
      "Aanwijzingen (één per regel)",
      d,
      "aanwijzingen",
      "lijst",
      "Iedereen krijgt er één op het eigen scherm. Maak ze zo dat je alleen samen het antwoord vindt. Bij meer leerlingen dan aanwijzingen delen een paar leerlingen dezelfde.",
    );
  } else if (d.type === "beste") {
    veld(p, "Wat moeten leerlingen uitleggen? (staat op het bord)", d, "titel", "lang");
    veld(p, "Seconden om te schrijven (0 = geen klok)", d, "tijd", "getal");
    p.appendChild(
      h(
        "div",
        "uitleg",
        "Leerlingen schrijven maximaal 140 tekens, anoniem. Presenteren: klik = schrijven en klok starten, klik = stemmen (max 8 uitleggen, willekeurig gekozen), klik = uitslag. Scheldwoorden worden gefilterd en tijdens het stemmen kun je een uitleg wegklikken.",
      ),
    );
  } else if (d.type === "lijn") {
    veld(p, "Stelling", d, "titel", "lang");
    veld(p, "Links (oneens)", d, "links");
    veld(p, "Rechts (eens)", d, "rechts");
    vink(p, "Daarna opnieuw laten stemmen (voor en na vergelijken)", d, "opnieuw", false);
    p.appendChild(
      h(
        "div",
        "uitleg",
        "Presenteren: klik = punten tonen" +
          (d.opnieuw
            ? ", klik = opnieuw stemmen, klik = voor en na vergelijken."
            : ". Handig om een gesprek te starten of te zien hoe de klas verdeeld is."),
      ),
    );
  } else {
    veld(p, "Opdracht", d, "titel", "lang");
    veld(
      p,
      "Kaartjes in de GOEDE volgorde (één per regel, 3 tot 7)",
      d,
      "items",
      "lijst",
      "Leerlingen zien ze door elkaar en zetten ze zelf in volgorde. Presenteren: klik = uitslag tonen.",
    );
  }
}
