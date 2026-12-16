// Lesmaker (maker.html): dia's bewerken, opslaan (IndexedDB en .vuurklas-bestand), PowerPoint importeren, presenteren, exporteren als HTML.
"use strict";
/* ---------- hulpjes ---------- */
const $ = (s) => document.querySelector(s);
function h(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}
function meld(t) {
  const m = $("#melding");
  m.textContent = t;
  m.classList.add("aan");
  clearTimeout(meld.t);
  meld.t = setTimeout(() => m.classList.remove("aan"), 2600);
}
const uid = () => Math.random().toString(36).slice(2, 10);
const FASES = ["Start", "Uitleg", "Samen", "Zelf", "Afsluiten"];
const STIJLEN = {
  vuurklas: {
    naam: "Vuurklas (strak)",
    bg: "#ffffff",
    ink: "#16213a",
    grey: "#5f6676",
    panel: "#eef2f8",
    panel2: "#dfe6f1",
    acc: "#16213a",
    titel: "#16213a",
    font: 'Calibri,Carlito,"Segoe UI",Arial,sans-serif',
    tfont: 'Calibri,Carlito,"Segoe UI",Arial,sans-serif',
  },
  warm: {
    naam: "Warm (papier)",
    bg: "#fbf7f0",
    ink: "#2b2118",
    grey: "#6e6152",
    panel: "#f2eadc",
    panel2: "#e6dac5",
    acc: "#c2541b",
    titel: "#2b2118",
    font: "Calibri,Carlito,Arial,sans-serif",
    tfont: 'Georgia,"Times New Roman",serif',
  },
  natuur: {
    naam: "Natuur (groen)",
    bg: "#f4f7f2",
    ink: "#1d2b22",
    grey: "#5d6b61",
    panel: "#e3ece0",
    panel2: "#cfdcca",
    acc: "#2f7d4f",
    titel: "#1f5d3a",
    font: "Calibri,Carlito,Arial,sans-serif",
    tfont: "Georgia,serif",
  },
  zee: {
    naam: "Zee (blauw)",
    bg: "#f3f8fc",
    ink: "#0f2a43",
    grey: "#56677a",
    panel: "#e1eef8",
    panel2: "#c9deef",
    acc: "#1f6fb2",
    titel: "#1f6fb2",
    font: '"Segoe UI",Calibri,Carlito,Arial,sans-serif',
    tfont: '"Segoe UI",Calibri,Arial,sans-serif',
  },
  donker: {
    naam: "Donker (avond)",
    bg: "#16213a",
    ink: "#ffffff",
    grey: "#b4bed3",
    panel: "rgba(255,255,255,.09)",
    panel2: "rgba(255,255,255,.18)",
    acc: "#f08c4a",
    titel: "#ffffff",
    font: "Calibri,Carlito,Arial,sans-serif",
    tfont: "Calibri,Carlito,Arial,sans-serif",
    donker: 1,
  },
  krijt: {
    naam: "Krijtbord",
    bg: "#24332c",
    ink: "#f3f1e8",
    grey: "#c2c8bd",
    panel: "rgba(255,255,255,.07)",
    panel2: "rgba(255,255,255,.16)",
    acc: "#f2c94c",
    titel: "#f2c94c",
    font: "Calibri,Carlito,Arial,sans-serif",
    tfont: '"Comic Neue","Segoe Print",Calibri,sans-serif',
    donker: 1,
  },
};
function lumi(c) {
  if (/^#[0-9a-f]{6}$/i.test(c || ""))
    c = "rgb(" + [1, 3, 5].map((k) => parseInt(c.substr(k, 2), 16)) + ")";
  const m = (c || "").match(/[\d.]+/g);
  if (!m) return 255;
  if (m.length > 3 && +m[3] < 0.35) return null;
  return +m[0] * 0.3 + +m[1] * 0.59 + +m[2] * 0.11;
}
function zetStijl(st, s) {
  [
    ["--bg", s.bg],
    ["--ink", s.ink],
    ["--grey", s.grey],
    ["--panel", s.panel],
    ["--panel2", s.panel2],
    ["--ink-acc", s.acc],
    ["--acc-tekst", lumi(s.acc) > 150 ? "#1d1d1d" : "#fff"],
  ].forEach(([k, v]) => st.style.setProperty(k, v));
  st.style.background = s.bg;
  st.style.fontFamily = s.font;
  st.querySelectorAll("h1,.titelblok .groot").forEach((e) => {
    e.style.color = s.titel;
    e.style.fontFamily = s.tfont;
  });
  st.classList.toggle("donker", !!s.donker);
}

/* ---------- opslag (IndexedDB, alleen dit apparaat) ---------- */
const DB = {
  db: null,
  open() {
    return new Promise((ok, nee) => {
      const r = indexedDB.open("vuurklas-maker", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("lessen", { keyPath: "id" });
      r.onsuccess = () => {
        this.db = r.result;
        ok();
      };
      r.onerror = () => nee(r.error);
    });
  },
  st(m) {
    return this.db.transaction("lessen", m).objectStore("lessen");
  },
  alle() {
    return new Promise((ok) => {
      const r = this.st("readonly").getAll();
      r.onsuccess = () => ok(r.result);
    });
  },
  zet(l) {
    return new Promise((ok) => {
      const r = this.st("readwrite").put(l);
      r.onsuccess = ok;
    });
  },
  weg(id) {
    return new Promise((ok) => {
      const r = this.st("readwrite").delete(id);
      r.onsuccess = ok;
    });
  },
};

/* ---------- sjablonen ---------- */
const SJ = {
  titel: {
    naam: "Titel",
    uit: "Start van de les",
    maak: () => ({
      type: "titel",
      fase: "Start",
      titel: "Titel van de les",
      sub: "Klas · paragraaf",
    }),
  },
  doelen: {
    naam: "Leerdoelen",
    uit: "Wat kunnen leerlingen aan het eind",
    maak: () => ({
      type: "doelen",
      fase: "Start",
      titel: "Leerdoelen",
      items: ["Ik kan ...", "Ik kan ...", "Ik kan ..."],
    }),
  },
  terugblik: {
    naam: "Terugblik (ophalen)",
    uit: "Korte vragen over vorige les: kennis ophalen uit je geheugen",
    maak: () => ({
      type: "terugblik",
      fase: "Start",
      titel: "Wat weet je nog?",
      items: ["Vraag 1", "Vraag 2", "Vraag 3"],
      antwoorden: ["", "", ""],
      cue: true,
      minuten: 3,
    }),
  },
  uitleg: {
    naam: "Uitleg in stappen",
    uit: "Elke regel verschijnt pas na een klik (minder tegelijk in je hoofd)",
    maak: () => ({
      type: "uitleg",
      fase: "Uitleg",
      titel: "Uitleg",
      items: ["Stap 1", "Stap 2", "Stap 3"],
      rechts: "",
      perKlik: true,
    }),
  },
  idwdjd: {
    naam: "Ik doe, wij doen, jij doet",
    uit: "Voordoen, samen oefenen, dan zelf (uitgewerkt voorbeeld)",
    maak: () => ({
      type: "idwdjd",
      fase: "Uitleg",
      titel: "Zo pak je het aan",
      ik: "Voorbeeld dat ik voordoe",
      wij: "Som die we samen maken",
      jij: "Som die je zelf maakt",
    }),
  },
  vraag: {
    naam: "Klassikale vraag",
    uit: "Vraag, daarna antwoord na een klik. Met naamkiezer",
    maak: () => ({
      type: "vraag",
      fase: "Samen",
      titel: "Vraag aan de klas?",
      antwoord: "Antwoord",
      cue: true,
    }),
  },
  opdracht: {
    naam: "Opdracht met timer",
    uit: "Wat, hoe en tijd blijven in beeld",
    maak: () => ({
      type: "opdracht",
      fase: "Zelf",
      titel: "Aan de slag",
      wat: "Maak opdracht 1 t/m 5",
      hoe: "Alleen, in stilte",
      minuten: 10,
      schrijf: false,
    }),
  },
  geldbalk: {
    naam: "Geldbalk (briefjes worden een balk)",
    uit: "Losse briefjes schuiven bij een klik in één balk: geleend en extra. Zelfde geld, nu als beeld (concreet, dan model)",
    maak: () => ({
      type: "geldbalk",
      fase: "Uitleg",
      titel: "Wie geld leent, betaalt meer terug dan hij leent.",
      geleend: 1200,
      meer: 120,
      delen: 12,
      labG: "",
      labX: "",
      zin: "Dat extra bedrag heet *kredietkosten*.",
    }),
  },
  eigen: {
    naam: "Eigen dia (animatie, bv. van je AI)",
    uit: "Vrije inhoud in HTML en CSS. Handig voor een animatie die je eigen AI voor je maakt",
    maak: () => ({
      type: "eigen",
      fase: "Uitleg",
      titel: "Eigen dia",
      html: '<div class="blok" data-s="1">Verschijnt na een klik</div>\n<style>\n.blok{font-size:34px;padding:24px;background:var(--panel);border-radius:14px}\n</style>',
    }),
  },
  terug: {
    naam: "Terug naar de leerdoelen",
    uit: "Reflectie aan het eind, haalt je leerdoelen vanzelf op",
    maak: () => ({ type: "terug", fase: "Afsluiten", titel: "Terug naar de leerdoelen" }),
  },
};
Object.assign(SJ, LIVE_SJ);
function nieuweLes() {
  return {
    id: uid(),
    naam: "Nieuwe les",
    gewijzigd: Date.now(),
    dias: ["titel", "doelen", "uitleg", "opdracht", "terug"].map((t) =>
      Object.assign({ id: uid(), notities: "" }, SJ[t].maak()),
    ),
  };
}

/* ---------- toestand ---------- */
let les = null,
  sel = 0,
  alle = [];
const ON = { hist: [], vooruit: [], laatst: null, id: null };
function snap() {
  const nu = JSON.stringify(les.dias);
  if (ON.id !== les.id) {
    ON.id = les.id;
    ON.hist = [];
    ON.vooruit = [];
    ON.laatst = nu;
    return;
  }
  if (ON.laatst !== null && nu !== ON.laatst) {
    ON.hist.push(ON.laatst);
    if (ON.hist.length > 60) ON.hist.shift();
    ON.vooruit = [];
  }
  ON.laatst = nu;
}
function ongedaan(terug) {
  if (bewaarT) {
    clearTimeout(bewaarT);
    bewaarT = null;
    snap();
  }
  const van = terug ? ON.hist : ON.vooruit,
    naar = terug ? ON.vooruit : ON.hist;
  if (!van.length) {
    meld(terug ? "Niets meer om ongedaan te maken" : "Niets om opnieuw te doen");
    return;
  }
  naar.push(JSON.stringify(les.dias));
  les.dias = JSON.parse(van.pop());
  ON.laatst = JSON.stringify(les.dias);
  sel = Math.min(sel, les.dias.length - 1);
  alles();
  les.gewijzigd = Date.now();
  DB.zet(les);
}
let bewaardT;
async function bewaar() {
  bewaarT = null;
  snap();
  les.gewijzigd = Date.now();
  await DB.zet(les);
  vulLessen();
  const bw = document.getElementById("bewaard");
  if (bw) {
    bw.textContent = "\u2713 Bewaard";
    bw.classList.add("aan");
    clearTimeout(bewaardT);
    bewaardT = setTimeout(() => bw.classList.remove("aan"), 1800);
  }
}
let bewaarT;
function opslaanLater() {
  clearTimeout(bewaarT);
  bewaarT = setTimeout(bewaar, 400);
}

/* ---------- dia tekenen ---------- */
function routeVan(l) {
  const r = [];
  l.dias.forEach((d, i) => {
    const f = d.fase || "Uitleg";
    if (!r.length || r[r.length - 1].f !== f) r.push({ f, van: i });
  });
  return r;
}
function tekenRoute(st, i) {
  const r = routeVan(les),
    ro = h("div", "route");
  let nu = 0;
  r.forEach((s, k) => {
    if (s.van <= i) nu = k;
  });
  r.forEach((s, k) => {
    ro.appendChild(h("b", k < nu ? "af" : k === nu ? "nu" : ""));
  });
  st.appendChild(ro);
}
function regels(t) {
  return (t || "").split("\n");
}
function stap(e, on) {
  if (on) e.dataset.s = "1";
  return e;
}

function teken(d, i, modus) {
  /* modus: 'mini' | 'edit' | 'speel' */
  const st = h("div", "st");
  st.dataset.i = i;
  if (modus === "speel") st.classList.add("speel");
  if (d.type === "pptx") {
    tekenPptx(st, d);
  } else {
    if (d.titel && d.type !== "titel") {
      const t1 = vv(h("h1", "", d.titel), "titel");
      const n = zonderOpmaak(d.titel).length;
      if (n > 40) t1.style.fontSize = (n > 56 ? (n > 70 ? 28 : 34) : 40) + "px";
      st.appendChild(t1);
    }
    const vak = h("div", "vak");
    switch (d.type) {
      case "titel": {
        const b = h("div", "titelblok");
        b.appendChild(vv(h("div", "groot", d.titel), "titel"));
        b.appendChild(vv(h("div", "sub", d.sub || ""), "sub"));
        st.appendChild(b);
        break;
      }
      case "doelen": {
        const s = h("div", "stapel");
        (d.items || []).filter(Boolean).forEach((t, k) => {
          const p = stap(h("div", "pan"), d.perKlik);
          p.appendChild(h("div", "nr", k + 1));
          p.appendChild(vv(h("div", "t34", t), "items#" + k));
          s.appendChild(p);
        });
        vak.appendChild(s);
        break;
      }
      case "terug": {
        const dl = (les.dias.find((x) => x.type === "doelen") || { items: [] }).items.filter(
          Boolean,
        );
        const s = h("div", "stapel");
        dl.forEach((t, k) => {
          const p = h("div", "pan");
          p.appendChild(h("div", "nr", k + 1));
          p.appendChild(h("div", "t34", t));
          s.appendChild(p);
        });
        if (!dl.length)
          s.appendChild(
            h("div", "pan t24", "Voeg een dia Leerdoelen toe, dan komen ze hier vanzelf."),
          );
        vak.appendChild(s);
        const v = h("div", "voet");
        v.appendChild(h("span", "", "Kies voor jezelf: snap ik, bijna of nog niet?"));
        st.appendChild(v);
        break;
      }
      case "uitleg": {
        const heeftR = (d.rechts || "").trim();
        const w = h("div", heeftR ? "twee" : "");
        w.style.height = "100%";
        const s = h("div", "stapel");
        (d.items || []).filter(Boolean).forEach((t, k) => {
          const p = stap(h("div", "pan"), d.perKlik);
          p.appendChild(h("div", "nr", k + 1));
          p.appendChild(vv(h("div", "t34 wit", t), "items#" + k));
          s.appendChild(p);
        });
        w.appendChild(s);
        if (heeftR) {
          const r = stap(h("div", "pan t34 wit", ""), d.perKlik);
          r.appendChild(vv(h("div", "", d.rechts), "rechts"));
          r.firstChild.style.whiteSpace = "pre-line";
          r.style.display = "flex";
          r.style.alignItems = "center";
          w.appendChild(r);
        }
        vak.appendChild(w);
        break;
      }
      case "idwdjd": {
        const w = h("div", "drie");
        [
          ["Ik doe", d.ik],
          ["Wij doen", d.wij],
          ["Jij doet", d.jij],
        ].forEach(([k, t], n) => {
          const p = n ? stap(h("div", "pan"), true) : h("div", "pan");
          p.appendChild(h("div", "kop", k));
          p.appendChild(vv(h("div", "t34 wit", t || ""), ["ik", "wij", "jij"][n]));
          w.appendChild(p);
        });
        vak.appendChild(w);
        break;
      }
      case "vraag": {
        const p = vv(h("div", "pan t34 wit", d.antwoord || ""), "antwoord");
        p.dataset.s = "1";
        if (d.antwoord) vak.appendChild(p);
        if (d.cue || d.schrijf) {
          const v = h("div", "voet");
          if (d.schrijf) v.appendChild(h("span", "", "Schrijf op"));
          if (d.cue) {
            const s = h("span", "cue", "Ik wijs willekeurig iemand aan");
            s.dataset.kies = "1";
            v.appendChild(s);
          }
          st.appendChild(v);
        }
        break;
      }
      case "terugblik": {
        const s = h("div", "stapel");
        (d.items || []).filter(Boolean).forEach((t, k) => {
          const p = h("div", "pan");
          p.appendChild(h("div", "nr", k + 1));
          p.appendChild(vv(h("div", "t34 wit", t), "items#" + k));
          const a = (d.antwoorden || [])[k];
          if (a) {
            const an = vv(h("div", "t34", a), "antwoorden." + k);
            an.style.marginLeft = "auto";
            an.style.color = "var(--blue)";
            an.dataset.s = "1";
            p.appendChild(an);
          }
          s.appendChild(p);
        });
        vak.appendChild(s);
        if (d.cue) st.appendChild(cue("Ik wijs willekeurig iemand aan"));
        break;
      }
      case "geldbalk": {
        tekenGeldbalk(vak, d);
        vak.classList.add("pan");
        break;
      }
      case "eigen": {
        const e = h("div", "eigen");
        e.innerHTML = veiligHtml(d.html || "");
        vak.appendChild(e);
        break;
      }
      case "opdracht": {
        const w = h("div", "opd");
        [
          ["Wat", d.wat],
          ["Hoe", d.hoe],
        ].forEach(([k, t]) => {
          const p = h("div", "pan");
          p.appendChild(h("div", "kop", k));
          p.appendChild(vv(h("div", "t34 wit", t || ""), k.toLowerCase()));
          w.appendChild(p);
        });
        const tp = h("div", "pan tijd");
        tp.appendChild(h("div", "kop", "Tijd"));
        tp.appendChild(h("div", "getal", fmt((d.minuten || 0) * 60)));
        tp.appendChild(h("div", "t24", modus === "speel" ? "" : "min"));
        tp.dataset.timer = "1";
        w.appendChild(tp);
        vak.appendChild(w);
        if (d.schrijf) st.appendChild(cue("Schrijf op", true));
        break;
      }
    }
    if (vak.childNodes.length) st.appendChild(vak);
    if (LIVE_TYPES.includes(d.type)) tekenLiveVoorbeeld(st, d);
    opmaak(st);
  }
  (Array.isArray(d.extra) ? d.extra : []).forEach((b, k) => {
    const w = h("div", "vrijvak" + (b.kl ? " " + b.kl : ""));
    w.dataset.extra = k;
    Object.assign(w.style, {
      left: b.x + "px",
      top: b.y + "px",
      width: b.w + "px",
      height: b.h + "px",
      fontSize: (b.sz || 34) + "px",
    });
    if (b.img) {
      const im = h("img");
      im.src = b.img;
      im.alt = "";
      im.draggable = false;
      im.style.cssText =
        "width:100%;height:100%;object-fit:contain;pointer-events:none;display:block";
      w.appendChild(im);
      w.classList.add("beeld");
    } else if (b.icoon) {
      w.innerHTML = typeof icoonSvg === "function" ? icoonSvg(b.icoon) : "";
      w.classList.add("icoon", "beeld");
      if (b.kl)
        w.style.color =
          { ho: "var(--or)", hb: "var(--blue)", hgr: "#2e8540", hrd: "#c62828", hpa: "#7b3fb3" }[
            b.kl
          ] || "";
    } else {
      if (b.vet) w.style.fontWeight = "700";
      const t = h("div", "vtxt", b.t || "");
      t.dataset.extraT = k;
      w.appendChild(t);
      opmaak(w);
    }
    st.appendChild(w);
  });
  const S = STIJLEN[les.stijl];
  if (d.type !== "pptx") {
    if (S) zetStijl(st, S);
    else pasThemaToe(st, d);
  }
  if (d.type === "pptx") {
    if (!d.vrij) st.classList.add("pp");
    const m = (d.bgKleur || "").match(/\d+/g);
    if (m && +m[0] * 0.3 + +m[1] * 0.59 + +m[2] * 0.11 < 110) st.classList.add("donker");
    if (S && les.ookPptx) st.classList.toggle("donker", !!S.donker);
  }
  if (!(d.type === "pptx" && d.balk === false)) {
    tekenRoute(st, i);
    st.appendChild(h("div", "uurklok", klok()));
  }
  if (d.minuten > 0 && d.type !== "opdracht") {
    const c = h("div", "chip", fmt(d.minuten * 60));
    c.dataset.timer = "1";
    if (d.timer) zetChip(c, d.timer);
    st.appendChild(c);
  }
  if (modus === "edit") {
    bewerkbaar(st, d);
    sleepbaar(st, d);
  }
  return st;
}
/* *woord* = oranje, _woord_ = blauw (alleen in vuurklas-dia's) */
const KLEUREN = [
  ["oranje", "ho", "Oranje"],
  ["blauw", "hb", "Blauw"],
  ["groen", "hgr", "Groen"],
  ["rood", "hrd", "Rood"],
  ["paars", "hpa", "Paars"],
];
const KL_RE =
  /\*([^*\n]+)\*|(?:^|(?<=[\s(]))_([^_\n]+)_(?=$|[\s.,!?:;)])|\{(oranje|blauw|groen|rood|paars):([^}\n]+)\}/g;
function zonderOpmaak(t) {
  return (t || "").replace(KL_RE, (m, a, b, k, c) => (a != null ? a : b != null ? b : c));
}
function merk(kl, t) {
  return kl === "ho"
    ? "*" + t + "*"
    : kl === "hb"
      ? "_" + t + "_"
      : "{" + KLEUREN.find((x) => x[1] === kl)[0] + ":" + t + "}";
}
function opmaak(st) {
  const re = new RegExp(KL_RE.source, "g");
  const w = document.createTreeWalker(st, NodeFilter.SHOW_TEXT);
  const lijst = [];
  while (w.nextNode()) if (/[*_{]/.test(w.currentNode.nodeValue)) lijst.push(w.currentNode);
  lijst.forEach((n) => {
    const t = n.nodeValue;
    re.lastIndex = 0;
    if (!re.test(t)) return;
    re.lastIndex = 0;
    const f = document.createDocumentFragment();
    let a = 0,
      m;
    while ((m = re.exec(t))) {
      f.append(t.slice(a, m.index));
      const kl = m[1] != null ? "ho" : m[2] != null ? "hb" : KLEUREN.find((x) => x[0] === m[3])[1];
      f.append(h("span", kl, m[1] != null ? m[1] : m[2] != null ? m[2] : m[4]));
      a = re.lastIndex;
    }
    f.append(t.slice(a));
    n.replaceWith(f);
  });
}
/* knopjes: selecteer tekst in een veld, klik een kleur */
let PEN = "";
function kleurKnoppen() {
  const r = h("div", "kleurrij");
  r.appendChild(h("span", "", "Tekstkleur"));
  [...KLEUREN.map(([k, kl, n]) => [n, kl]), ["Geen kleur", ""]].forEach(([n, kl]) => {
    const b = h("button", "vakje " + (kl || "geen") + (PEN === kl && kl ? " aan" : ""));
    b.title = kl ? n : "Zwart (geen kleur)";
    b.setAttribute("aria-label", b.title);
    b.onmousedown = (e) => e.preventDefault();
    b.onclick = () => {
      const f = document.activeElement;
      if (f && f.isContentEditable && f.classList.contains("bew") && !getSelection().isCollapsed) {
        kleurSel(f, kl);
        return;
      }
      if (
        f &&
        /^(TEXTAREA|INPUT)$/.test(f.tagName) &&
        f.type !== "number" &&
        f.selectionStart !== f.selectionEnd
      ) {
        let a = f.selectionStart,
          z = f.selectionEnd,
          v = f.value;
        while (a < z && v[a] === " ") a++;
        while (z > a && v[z - 1] === " ") z--;
        if ("*_".includes(v[a - 1] || "#") && v[a - 1] === v[z]) {
          v = v.slice(0, a - 1) + v.slice(a, z) + v.slice(z + 1);
          a--;
          z--;
        } else {
          const pm = v.slice(0, a).match(/\{(oranje|blauw|groen|rood|paars):$/);
          if (pm && v[z] === "}") {
            v = v.slice(0, a - pm[0].length) + v.slice(a, z) + v.slice(z + 1);
            a -= pm[0].length;
            z -= pm[0].length;
          }
        }
        const mid = zonderOpmaak(v.slice(a, z)).replace(/[*_{}]/g, "");
        const mk = kl ? merk(kl, mid) : mid;
        f.value = v.slice(0, a) + mk + v.slice(z);
        const o = mk.indexOf(mid);
        f.setSelectionRange(a + o, a + o + mid.length);
        f.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      PEN = PEN === kl ? "" : kl;
      r.querySelectorAll(".vakje").forEach((x) =>
        x.classList.toggle("aan", !!PEN && x.classList.contains(PEN)),
      );
      if (f && f.classList && f.classList.contains("bew")) f.focus();
      meld(PEN ? "Wat je nu op de dia typt wordt " + n.toLowerCase() : "Typen in gewone kleur");
    };
    r.appendChild(b);
  });
  return r;
}
/* typen met de gekozen kleur (zoals in Word) */
function penTyp(e, el) {
  if (e.inputType !== "insertText" || !e.data) return;
  const D = e.data.replace(/ /g, "\u00a0");
  const s = getSelection();
  if (!s.rangeCount) return;
  let r = s.getRangeAt(0);
  const KS = KLEUREN.map((x) => "." + x[1]).join(","),
    bin0 = (
      r.startContainer.nodeType === 3 ? r.startContainer.parentElement : r.startContainer
    ).closest(KS),
    bin = bin0 && el.contains(bin0) ? bin0 : null;
  const huidig = bin ? KLEUREN.find((x) => bin.classList.contains(x[1]))[1] : "";
  if (!PEN && !bin) return;
  e.preventDefault();
  if (!r.collapsed) {
    r.deleteContents();
    r = s.getRangeAt(0);
  }
  const zet = (n, o) => {
    const q = document.createRange();
    q.setStart(n, o);
    q.collapse(true);
    s.removeAllRanges();
    s.addRange(q);
  };
  if (PEN && huidig === PEN && r.startContainer.nodeType === 3) {
    const t = r.startContainer,
      o = r.startOffset;
    t.insertData(o, D);
    zet(t, o + D.length);
    return;
  }
  if (bin) {
    r.setStartAfter(bin);
    r.collapse(true);
  }
  if (PEN) {
    const n = h("span", PEN, D);
    r.insertNode(n);
    zet(n.firstChild, D.length);
  } else {
    const n = document.createTextNode(D);
    r.insertNode(n);
    zet(n, D.length);
  }
}
function vv(e, v) {
  e.dataset.veld = v;
  return e;
}
function zetVeld(d, pad, val) {
  let m;
  if ((m = pad.match(/^(\w+)#(\d+)$/))) {
    const a = (d[m[1]] = d[m[1]] || []);
    let n = -1;
    for (let i = 0; i < a.length; i++) {
      if (a[i]) n++;
      if (n === +m[2]) {
        a[i] = val;
        return;
      }
    }
    a.push(val);
  } else if ((m = pad.match(/^(\w+)\.(\d+)$/))) {
    (d[m[1]] = d[m[1]] || [])[+m[2]] = val;
  } else d[pad] = val;
}
function leesVeld(el) {
  let t = "";
  const loop = (n) =>
    n.childNodes.forEach((c) => {
      if (c.nodeType === 3) t += c.nodeValue;
      else if (c.nodeName === "BR") t += "\n";
      else if (c.classList && KLEUREN.some((x) => c.classList.contains(x[1])))
        t += merk(KLEUREN.find((x) => c.classList.contains(x[1]))[1], c.textContent);
      else {
        if (c.nodeName === "DIV" && t && !t.endsWith("\n")) t += "\n";
        loop(c);
      }
    });
  loop(el);
  return t.replace(/ /g, " ").replace(/\n+$/, "");
}
function bewerkbaar(st, d) {
  const doelen = st.querySelectorAll(
    d.type === "pptx" ? "[data-pp],[data-extra-t]" : "[data-veld],[data-extra-t]",
  );
  doelen.forEach((el) => {
    el.contentEditable = "true";
    el.spellcheck = false;
    el.classList.add("bew");
    el._oud = d.type === "pptx" ? el.textContent : leesVeld(el);
    el.onkeydown = (e) => {
      if (e.key === "Escape") {
        el.blur();
      }
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !/^(rechts|items#|antwoorden)/.test(el.dataset.veld || "x") &&
        d.type !== "pptx" &&
        !el.dataset.extraT
      ) {
        e.preventDefault();
        el.blur();
      }
    };
    el.addEventListener("beforeinput", (e) => {
      if (PEN !== undefined) penTyp(e, el);
    });
    el.onpaste = (e) => {
      e.preventDefault();
      document.execCommand(
        "insertText",
        false,
        (e.clipboardData || window.clipboardData).getData("text/plain"),
      );
    };
    el.onblur = () => bewaarVeld(el, d);
  });
}
function bewaarVeld(el, d) {
  const oud = el._oud;
  if (el.dataset.extraT != null) {
    const nw = leesVeld(el);
    if (nw === oud) return;
    d.extra[+el.dataset.extraT].t = nw;
    el._oud = nw;
    tekenLijst();
    opslaanLater();
    return;
  }
  if (d.type === "pptx") {
    const nw = el.textContent;
    if (nw === oud) return;
    const [ei, pi] = el.dataset.pp.split(".").map(Number);
    const e = d.els[ei],
      pa = e.paras[pi];
    const r0 = Object.assign(
      {},
      pa.runs.find((r) => !r.br && r.t) || pa.runs[0] || { sz: pa.sz || 18 },
    );
    r0.t = nw;
    delete r0.br;
    pa.runs = [r0];
  } else {
    const nw = leesVeld(el);
    if (nw === oud) return;
    zetVeld(d, el.dataset.veld, nw);
  }
  el._oud = d.type === "pptx" ? el.textContent : leesVeld(el);
  tekenLijst();
  tekenPaneel();
  opslaanLater();
}
function ctxMenu(e) {
  const st = e.target.closest && e.target.closest("#voorbeeld .st");
  if (!st) return;
  const el = e.target.closest(".bew");
  e.preventDefault();
  sluitCtx();
  const d = les.dias[sel],
    m = h("div", "ctx");
  m.id = "ctx";
  const item = (t, f, kl) => {
    const b = h("button", kl || "", t);
    b.onmousedown = (x) => x.preventDefault();
    b.onclick = () => {
      f();
      sluitCtx();
    };
    m.appendChild(b);
  };
  const sc = st.getBoundingClientRect().width / 1280,
    px = (e.clientX - st.getBoundingClientRect().left) / sc,
    py = (e.clientY - st.getBoundingClientRect().top) / sc;
  const vak = e.target.closest(".vrijvak");
  item("Tekstvak hier toevoegen", () => {
    d.extra = d.extra || [];
    d.extra.push({
      x: Math.round(Math.min(px, 1280 - 400)),
      y: Math.round(Math.min(py, 720 - 80)),
      w: 400,
      h: 70,
      t: "Tekst",
      sz: 34,
    });
    verander();
    setTimeout(() => {
      const n = $('#voorbeeld [data-extra-t="' + (d.extra.length - 1) + '"]');
      if (n) {
        n.focus();
        document.execCommand("selectAll");
      }
    }, 50);
  });
  item("Afbeelding toevoegen…", () => kiesBeeld(px, py));
  item("Icoon toevoegen…", () => icoonKiezer(px, py));
  if (vak && vak.classList.contains("beeld")) {
    const k = +vak.dataset.extra,
      b = d.extra[k];
    m.appendChild(h("hr"));
    if (b.icoon) {
      KLEUREN.forEach(([kk, kl, n]) =>
        item(
          n,
          () => {
            b.kl = kl;
            verander();
          },
          "ck " + kl,
        ),
      );
      item("Zwart", () => {
        delete b.kl;
        verander();
      });
    }
    item(
      b.icoon ? "Icoon verwijderen" : "Afbeelding verwijderen",
      () => {
        d.extra.splice(k, 1);
        verander();
      },
      "c-rood",
    );
  } else if (vak) {
    const k = +vak.dataset.extra,
      b = d.extra[k];
    item("Tekst groter", () => {
      b.sz = Math.min(80, (b.sz || 34) + 4);
      verander();
    });
    item("Tekst kleiner", () => {
      b.sz = Math.max(16, (b.sz || 34) - 4);
      verander();
    });
    item(b.vet ? "Niet vet" : "Vet", () => {
      b.vet = !b.vet;
      verander();
    });
    item(
      "Tekstvak verwijderen",
      () => {
        d.extra.splice(k, 1);
        verander();
      },
      "c-rood",
    );
  }
  if (!el) {
    m.style.left = Math.min(e.clientX, innerWidth - 220) + "px";
    m.style.top = Math.min(e.clientY, innerHeight - 260) + "px";
    document.body.appendChild(m);
    return;
  }
  m.appendChild(h("hr"));
  if (d.type !== "pptx" || el.dataset.extraT != null) {
    KLEUREN.forEach(([k, kl, n]) => item(n, () => kleurSel(el, kl), "ck " + kl));
    item("Geen kleur", () => kleurSel(el, ""));
    m.appendChild(h("hr"));
  }
  item("Knippen", () => document.execCommand("cut"));
  item("Kopiëren", () => document.execCommand("copy"));
  item("Plakken", async () => {
    try {
      const t = await navigator.clipboard.readText();
      el.focus();
      document.execCommand("insertText", false, t);
    } catch (_) {
      meld("Plakken: gebruik Ctrl+V");
    }
  });
  item("Alles selecteren", () => {
    const r = document.createRange();
    r.selectNodeContents(el);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
  });
  m.style.left = Math.min(e.clientX, innerWidth - 200) + "px";
  m.style.top = Math.min(e.clientY, innerHeight - 260) + "px";
  document.body.appendChild(m);
}
function sluitCtx() {
  const m = $("#ctx");
  if (m) m.remove();
}
function kleurSel(el, kl) {
  const s = getSelection();
  if (!s.rangeCount || s.isCollapsed) {
    meld("Selecteer eerst een woord");
    return;
  }
  const r = s.getRangeAt(0);
  if (!el.contains(r.commonAncestorContainer)) return;
  const t = r.toString().replace(/[*_{}]/g, "");
  const buiten =
    r.commonAncestorContainer.parentElement &&
    r.commonAncestorContainer.parentElement.closest(KLEUREN.map((x) => "." + x[1]).join(","));
  if (buiten && buiten !== el && buiten.textContent === r.toString()) {
    r.selectNode(buiten);
  }
  r.deleteContents();
  const n = kl ? h("span", kl, t) : document.createTextNode(t);
  r.insertNode(n);
  el.normalize();
  s.removeAllRanges();
  [...el.querySelectorAll(KLEUREN.map((x) => "." + x[1]).join(","))].forEach((x) => {
    if (!x.textContent) x.remove();
  });
  el.blur();
}
document.addEventListener("contextmenu", ctxMenu);
document.addEventListener("mousedown", (e) => {
  if (!e.target.closest("#ctx")) sluitCtx();
});
/* tekstvakken (en PowerPoint-vlakken) slepen en groter/kleiner maken */
function zetChip(c, o) {
  Object.assign(c.style, {
    left: o.x + "px",
    top: o.y + "px",
    right: "auto",
    bottom: "auto",
    width: o.w + "px",
    height: o.h + "px",
    fontSize: Math.round(o.h * 0.55) + "px",
    padding: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  });
}
function sleepbaar(st, d) {
  const vakken = [...st.querySelectorAll(".vrijvak")].map((w) => ({
    w,
    o: d.extra[+w.dataset.extra],
  }));
  const chip = st.querySelector(".chip");
  if (chip) {
    vakken.push({ w: chip, o: d.timer || { x: 1080, y: 640, w: 176, h: 60 }, chip: 1 });
  }
  if (d.type === "pptx")
    st.querySelectorAll(".el").forEach((w, i) => {
      const o = (d.els || [])[i];
      if (o) vakken.push({ w, o });
    });
  vakken.forEach(({ w, o, chip }) => {
    w.classList.add("sleep");
    const g = h("div", "greep", "⠿");
    g.title = "Slepen";
    const r = h("div", "rand");
    r.title = "Groter of kleiner";
    w.appendChild(g);
    w.appendChild(r);
    const start = (ev, soort) => {
      ev.preventDefault();
      ev.stopPropagation();
      const sc = st.getBoundingClientRect().width / 1280,
        x0 = ev.clientX,
        y0 = ev.clientY,
        b = { x: o.x, y: o.y, w: o.w, h: o.h };
      const mv = (e) => {
        const dx = (e.clientX - x0) / sc,
          dy = (e.clientY - y0) / sc;
        if (soort === "m") {
          o.x = Math.round(b.x + dx);
          o.y = Math.round(b.y + dy);
        } else {
          o.w = Math.max(40, Math.round(b.w + dx));
          o.h = Math.max(30, Math.round(b.h + dy));
        }
        if (chip) {
          d.timer = o;
          zetChip(w, o);
        } else
          Object.assign(w.style, {
            left: o.x + "px",
            top: o.y + "px",
            width: o.w + "px",
            height: o.h + "px",
          });
      };
      const up = () => {
        removeEventListener("pointermove", mv);
        removeEventListener("pointerup", up);
        tekenLijst();
        opslaanLater();
      };
      addEventListener("pointermove", mv);
      addEventListener("pointerup", up);
    };
    g.onpointerdown = (e) => start(e, "m");
    r.onpointerdown = (e) => start(e, "r");
  });
}
/* geldbalk: losse briefjes (concreet) schuiven bij klik 1 in één balk (model) */
function euro(n) {
  return (
    "€" + (+n || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}
function tekenGeldbalk(vak, d) {
  const G = Math.max(0, +d.geleend || 0),
    X = Math.max(0, +d.meer || 0),
    n = Math.max(1, Math.min(24, Math.round(+d.delen || 12)));
  const w = h("div", "gbw");
  const trig = h("div", "gbtrig");
  trig.dataset.s = "1";
  w.appendChild(trig);
  const W = 1096,
    tot = G + X || 1,
    rows = Math.ceil(n / 6),
    bh = Math.min(86, Math.floor(300 / rows) - 14),
    xr = Math.ceil(n / 3),
    xh = Math.min(62, Math.floor(320 / xr) - 8);
  const zet = (e, a, b) => {
    ["l", "t", "w", "h"].forEach((k, i) => {
      e.style.setProperty("--" + k + "0", a[i] + "px");
      e.style.setProperty("--" + k + "1", b[i] + "px");
    });
  };
  for (let k = 0; k < n; k++) {
    const e = h("div", "bj g");
    e.innerHTML =
      "<b>€</b><span>" + (Math.round((G / n) * 100) / 100).toLocaleString("nl-NL") + "</span>";
    zet(
      e,
      [(k % 6) * 142, 40 + Math.floor(k / 6) * (bh + 14), 130, bh],
      [(k * W * G) / n / tot, 120, (W * G) / n / tot, 96],
    );
    w.appendChild(e);
  }
  if (X > 0)
    for (let k = 0; k < n; k++) {
      const e = h("div", "bj x");
      e.innerHTML =
        "<b>€</b><span>" + (Math.round((X / n) * 100) / 100).toLocaleString("nl-NL") + "</span>";
      zet(
        e,
        [880 + (k % 3) * 72, 20 + Math.floor(k / 3) * (xh + 8), 62, xh],
        [(W * G) / tot + (k * W * X) / n / tot, 120, (W * X) / n / tot, 96],
      );
      w.appendChild(e);
    }
  const lg = vv(h("div", "gblab b", d.labG || euro(G) + " geleend"), "labG");
  lg.dataset.s = "2";
  lg.dataset.g = "2";
  w.appendChild(lg);
  if (X > 0) {
    const lx = vv(h("div", "gblab o", d.labX || "+ " + euro(X)), "labX");
    lx.dataset.s = "2";
    lx.dataset.g = "2";
    w.appendChild(lx);
  }
  if (d.zin) {
    const z = vv(h("div", "gbzin t34", d.zin), "zin");
    z.dataset.s = "3";
    w.appendChild(z);
  }
  vak.appendChild(w);
}
/* ---------- afbeeldingen en iconen ---------- */
function voegBeeldToe(url, px, py) {
  const d = les.dias[sel];
  if (!d) return;
  const im = new Image();
  im.onload = async () => {
    const klein = await verklein(
      url,
      url.startsWith("data:image/png") ? "image/png" : "image/jpeg",
    );
    const r = im.width / im.height,
      w = Math.round(Math.min(520, r >= 1 ? 520 : 300 * r)),
      hh = Math.round(w / r);
    d.extra = Array.isArray(d.extra) ? d.extra : [];
    d.extra.push({
      img: klein,
      x: Math.round(px != null ? Math.min(px, 1280 - w) : (1280 - w) / 2),
      y: Math.round(py != null ? Math.min(py, 720 - hh) : Math.max(120, (720 - hh) / 2)),
      w,
      h: hh,
    });
    verander();
    meld("Afbeelding toegevoegd");
  };
  im.src = url;
}
function leesBestand(f, px, py) {
  if (!f || !/^image\//.test(f.type)) {
    meld("Dat is geen afbeelding");
    return;
  }
  const fr = new FileReader();
  fr.onload = () => voegBeeldToe(fr.result, px, py);
  fr.readAsDataURL(f);
}
function kiesBeeld(px, py) {
  const i = h("input");
  i.type = "file";
  i.accept = "image/*";
  i.onchange = () => leesBestand(i.files[0], px, py);
  i.click();
}
function icoonKiezer(px, py) {
  if (typeof ICONEN === "undefined") {
    meld("Iconen niet geladen");
    return;
  }
  const ov = h("div", "ikover");
  const box = h("div", "ikbox");
  box.appendChild(h("h2", "", "Icoon kiezen"));
  const g = h("div", "ikgrid");
  Object.keys(ICONEN).forEach((n) => {
    const b = h("button", "ik");
    b.title = n;
    b.innerHTML = icoonSvg(n);
    b.onclick = () => {
      const d = les.dias[sel];
      d.extra = Array.isArray(d.extra) ? d.extra : [];
      d.extra.push({
        icoon: n,
        x: Math.round(px != null ? Math.min(px, 1280 - 140) : 570),
        y: Math.round(py != null ? Math.min(py, 720 - 140) : 290),
        w: 140,
        h: 140,
      });
      ov.remove();
      verander();
    };
    g.appendChild(b);
  });
  box.appendChild(g);
  const sl = h("button", "iksluit", "Sluiten");
  sl.onclick = () => ov.remove();
  box.appendChild(sl);
  ov.appendChild(box);
  ov.onclick = (e) => {
    if (e.target === ov) ov.remove();
  };
  document.body.appendChild(ov);
}
document.addEventListener("paste", (e) => {
  if (spel.aan) return;
  const t = e.target;
  if (t && (/TEXTAREA|INPUT/.test(t.tagName) || t.isContentEditable)) return;
  const f = [...((e.clipboardData || {}).files || [])].find((x) => /^image\//.test(x.type));
  if (f) {
    e.preventDefault();
    leesBestand(f);
  }
});
function sleepDrop() {
  const v = $("#voorbeeld");
  if (!v) return;
  v.addEventListener("dragover", (e) => {
    if ([...e.dataTransfer.types].includes("Files")) e.preventDefault();
  });
  v.addEventListener("drop", (e) => {
    const f = [...e.dataTransfer.files].find((x) => /^image\//.test(x.type));
    if (!f) return;
    e.preventDefault();
    const st = v.querySelector(".st"),
      r = st.getBoundingClientRect(),
      sc = r.width / 1280;
    leesBestand(f, (e.clientX - r.left) / sc, (e.clientY - r.top) / sc);
  });
}

/* ---------- les exporteren als één los .html-bestand ---------- */
const AI_UITLEG =
  'INSTRUCTIE VOOR EEN AI DIE DIT BESTAND AANPAST\n- Verander ALLEEN de JSON in <script type="application/json" id="vuurklas-les"> hieronder. De rest is de app: niet aanraken.\n- Geef geldige JSON terug. Verhoog les.gewijzigd (tijd in ms), dan neemt de browser de nieuwe versie over.\n- Elke dia in les.dias heeft: id (uniek), type, fase (Start | Uitleg | Samen | Zelf | Afsluiten), notities (voor de docent), minuten (timer, 0 = geen).\n- Types en velden:\n  titel {titel, sub} | doelen {titel, items[], perKlik} | terugblik {titel, items[], antwoorden[], cue} | uitleg {titel, items[], rechts, perKlik}\n  idwdjd {titel, ik, wij, jij} | vraag {titel, antwoord, schrijf, cue} | opdracht {titel, wat, hoe, minuten, schrijf} | terug {titel}\n  peiling {titel, opties[], namen: anoniem|zelf} | woordwolk {titel, namen} | doelcheck {titel, namen}\n  lijn {titel, links, rechts}: stelling met schuif | orden {titel, items[] in goede volgorde} | beste {titel, tijd}: leerlingen schrijven een uitleg, de klas stemt\n    quiz | race | toren | kraak | eiland {titel, tijd, namen: schuil|zelf, vragen[]}; vraag = {t, o:[4 opties], g: index goed, n: uitleg, soort: abcd|jo|getal, getal, marge}\n  eigen {titel, html}: VRIJE DIA VOOR ANIMATIES. html = HTML + <style>. Vlak is 1152 x 440 px.\n    Klikstappen: zet data-s="1", data-s="2" ... op elementen; bij die klik krijgen ze class "v". Animeer met CSS, bijv.\n    .balk{width:0;transition:width 1s} .balk.v{width:600px}. Ook @keyframes mag. Scripts worden NIET uitgevoerd.\n    Kleuren: var(--ink) tekst, var(--blue), var(--or), var(--panel) vlak. Letters: 34px tekst, 24px klein.\n- Tekst: *woord* = oranje, _woord_ = blauw, {groen:woord}, {rood:woord}, {paars:woord}. Bedragen als \u20ac1.980,00.\n- Vrije tekstvakken/afbeeldingen per dia: extra[] met {x,y,w,h,t,sz} of {img (data-url)} of {icoon (lucide-naam), kl}.\n- Geen namen van leerlingen in een gedeeld bestand (AVG).';
async function exporteerHtml() {
  try {
    meld("Export wordt gemaakt…");
    const haal = (u) =>
      fetch(u, { cache: "no-store" }).then((r) => {
        if (!r.ok) throw 0;
        return r.text();
      });
    let src = await haal("maker.html");
    const [qr, lv, ic, db, css, mk, dn] = await Promise.all([
      haal("lib/qrcode.js"),
      haal("lib/live.js"),
      haal("lib/iconen.js"),
      haal("lib/db.js"),
      haal("css/maker.css"),
      haal("js/maker.js"),
      haal("lib/denkspellen.js"),
    ]);
    const inl = (t) => "<script>" + t.replace(/<\/script/gi, "<\\/script") + "</" + "script>";
    src = src
      .replace(/<script src="lib\/qrcode\.js[^"]*"><\/script>/, () => inl(qr))
      .replace(/<script src="lib\/live\.js[^"]*"><\/script>/, () => inl(lv))
      .replace(/<script src="lib\/denkspellen\.js[^"]*"><\/script>/, () => inl(dn))
      .replace(/<script src="lib\/iconen\.js[^"]*"><\/script>/, () => inl(ic))
      .replace(/<script src="lib\/db\.js[^"]*"><\/script>/, () => inl(db))
      .replace(
        /<link rel="stylesheet" href="css\/maker\.css[^"]*"\s*\/?>/,
        () => "<style>" + css + "</style>",
      )
      .replace(/<script src="js\/maker\.js[^"]*"><\/script>/, () => inl(mk));
    const uitleg =
      "\n<!--\n================ VUURKLAS-LES: " +
      (les.naam || "") +
      " ================\nOpenen: dubbelklik, kies Presenteren. Aanpassen: in dit bestand, of in de lesmaker (vuurklas.pages.dev/maker.html).\n\n" +
      AI_UITLEG.replace(/<\//g, "<\\/") +
      "\n-->\n";
    const json = JSON.stringify({ vuurklas: 1, les }, null, 1).replace(/<\//g, "<\\/");
    /* let op: de tekst in de les kan een $-teken bevatten, dus een functie als vervanger */
    const kop =
      '<meta charset="utf-8">' +
      uitleg +
      '<script type="application/json" id="vuurklas-les">\n' +
      json +
      "\n</" +
      'script>\n<base href="https://vuurklas.pages.dev/">';
    src = src.replace(/<meta charset="utf-8"\s*\/?>/i, () => kop);
    const b = new Blob([src], { type: "text/html" });
    const a = h("a");
    a.href = URL.createObjectURL(b);
    a.download = (les.naam || "les").replace(/[\\/:*?"<>|]/g, "") + ".html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    meld("Losse les gedownload");
  } catch (_) {
    meld("Exporteren lukt alleen vanaf de site (vuurklas.pages.dev)");
  }
}
/* eigen HTML-dia: scripts en event-attributen eruit, CSS blijft (animaties via .v) */
function veiligHtml(t) {
  const tpl = document.createElement("template");
  tpl.innerHTML = t;
  tpl.content
    .querySelectorAll("script,iframe,object,embed,link,meta,base,form")
    .forEach((x) => x.remove());
  tpl.content.querySelectorAll("*").forEach((x) =>
    [...x.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) x.removeAttribute(a.name);
    }),
  );
  tpl.content.querySelectorAll("style").forEach((st) => {
    st.textContent = st.textContent.replace(
      /(^|\})\s*([^{}@]+)\{/g,
      (m, b, sel) =>
        b +
        sel
          .split(",")
          .map((x) => (/^\s*(from|to|\d+%)\s*$/.test(x) ? x : ".st .eigen " + x.trim()))
          .join(",") +
        "{",
    );
  });
  const w = document.createElement("div");
  w.appendChild(tpl.content);
  return w.innerHTML;
}
function cue(t, geen) {
  const v = h("div", "voet");
  const s = h("span", geen ? "" : "cue", t);
  if (!geen) s.dataset.kies = "1";
  v.appendChild(s);
  return v;
}
function klok() {
  const n = new Date();
  return String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
}
function fmt(s) {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function tekenPptx(st, d) {
  const S = les.ookPptx && STIJLEN[les.stijl];
  st.style.background = S ? S.bg : d.bgKleur || "#fff";
  if (d.bgBeeld) {
    st.style.backgroundImage = "url(" + d.bgBeeld + ")";
    st.style.backgroundSize = "cover";
  }
  let stapNr = 0;
  const donkerRects = [];
  (d.els || []).forEach((e) => {
    const el = h("div", "el");
    Object.assign(el.style, {
      left: e.x + "px",
      top: e.y + "px",
      width: e.w + "px",
      height: e.h + "px",
    });
    if (e.rot) el.style.transform = "rotate(" + e.rot + "deg)";
    if (e.anim) {
      el.dataset.s = e.anim;
      el.dataset.g = e.anim;
    }
    const cx = e.x + e.w / 2,
      cy = e.y + e.h / 2;
    const donkerVlak =
      (e.fill && lumi(e.fill) !== null && lumi(e.fill) < 120) ||
      (!e.fill &&
        donkerRects.some((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h));
    if (e.fill && lumi(e.fill) !== null && lumi(e.fill) < 120) donkerRects.push(e);
    if (e.fill)
      el.style.background = S && lumi(e.fill) !== null ? (donkerVlak ? S.acc : S.panel) : e.fill;
    if (e.lijn) el.style.boxShadow = "inset 0 0 0 " + Math.max(1, e.lijnW || 1) + "px " + e.lijn;
    if (e.rond) el.style.borderRadius = e.rond;
    if (e.img) {
      const im = h("img");
      im.src = e.img;
      im.alt = "";
      if (e.passend) im.style.objectFit = "contain";
      el.appendChild(im);
    }
    if (e.tabel) {
      const t = h("table");
      e.tabel.forEach((r) => {
        const tr = h("tr");
        r.forEach((c) => {
          const td = h("td", "", c.t);
          if (c.fill) td.style.background = c.fill;
          td.style.fontSize = (c.sz || e.tsz || 18) + "px";
          if (c.b) td.style.fontWeight = "700";
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      el.appendChild(t);
    }
    if (e.paras) {
      Object.assign(el.style, {
        padding: (e.pad || [7, 10, 7, 10]).map((v) => v + "px").join(" "),
        justifyContent: e.anker === "ctr" ? "center" : e.anker === "b" ? "flex-end" : "flex-start",
      });
      e.paras.forEach((p, pi) => {
        const pe = h("p");
        pe.style.textAlign = p.algn || "left";
        if (p.lvl) pe.style.marginLeft = p.lvl * 28 + "px";
        if (p.ruimte) pe.style.marginTop = p.ruimte + "px";
        if (p.bullet) {
          const b = h("span", "", p.bullet + " ");
          b.style.fontSize = ((p.runs[0] || {}).sz || p.sz || 18) + "px";
          pe.appendChild(b);
        }
        if (!p.runs.length || p.runs.every((r) => !r.t)) {
          pe.style.fontSize = (p.sz || 18) + "px";
          pe.innerHTML = "&nbsp;";
        }
        p.runs.forEach((r) => {
          if (r.br) {
            pe.appendChild(h("br"));
            return;
          }
          const s = h("span", "", r.t);
          s.style.fontSize = (r.sz || 18) + "px";
          if (r.b) s.style.fontWeight = "700";
          if (r.i) s.style.fontStyle = "italic";
          if (r.u) s.style.textDecoration = "underline";
          if (S) {
            const l = lumi(r.c);
            s.style.color = donkerVlak
              ? lumi(S.acc) > 150
                ? "#1d1d1d"
                : "#fff"
              : e.titel || (r.sz || 0) >= 40
                ? S.titel
                : l !== null && l > 200 && !S.donker
                  ? S.ink
                  : (l !== null && l < 120) || !r.c
                    ? S.ink
                    : r.c;
            s.style.fontFamily = e.titel || (r.sz || 0) >= 40 ? S.tfont : S.font;
          } else {
            if (r.c) s.style.color = r.c;
            if (r.f) s.style.fontFamily = '"' + r.f + '",Calibri,Carlito,Arial,sans-serif';
          }
          pe.appendChild(s);
        });
        if (e.paraAnim && e.paraAnim[pi]) {
          pe.dataset.s = e.paraAnim[pi];
          pe.dataset.g = e.paraAnim[pi];
        } else if (d.perKlik && !e.titel && p.runs.some((r) => r.t && r.t.trim())) {
          pe.dataset.s = ++stapNr;
        }
        pe.dataset.pp = d.els.indexOf(e) + "." + pi;
        el.appendChild(pe);
      });
    }
    if (
      e.paras &&
      /willekeurig iemand/i.test(
        e.paras.map((p) => p.runs.map((r) => r.t || "").join("")).join(" "),
      )
    ) {
      el.dataset.kies = "1";
      el.style.cursor = "pointer";
    }
    st.appendChild(el);
  });
}

/* ---------- editor ---------- */
function schaal(box, st) {
  const r = box.getBoundingClientRect();
  st.style.transform = "scale(" + r.width / 1280 + ")";
}
function tekenLijst() {
  const L = $("#lijst");
  const hadFocus = document.activeElement && document.activeElement.classList.contains("mini");
  L.innerHTML = "";
  les.dias.forEach((d, i) => {
    const m = h("div", "mini" + (i === sel ? " sel" : ""));
    m.appendChild(h("span", "nr", i + 1));
    const hd = h("div", "hold");
    hd.appendChild(teken(d, i, "mini"));
    m.appendChild(hd);
    m.tabIndex = 0;
    m.setAttribute("role", "button");
    m.setAttribute("aria-label", "Dia " + (i + 1));
    if (i === sel) m.setAttribute("aria-current", "true");
    m.onclick = () => {
      sel = i;
      alles();
    };
    m.onkeydown = (e) => {
      if (e.target !== m) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        m.click();
      }
    };
    L.appendChild(m);
  });
  const n = h("button", "", "+ Dia toevoegen");
  n.id = "nieuw";
  n.onclick = (e) => toonMenu(e.target, les.dias.length);
  L.appendChild(n);
  const s = L.querySelector(".sel");
  if (s) s.scrollIntoView({ block: "nearest" });
  if (hadFocus && s) s.focus({ preventScroll: true });
}
function tekenVoorbeeld() {
  const v = $("#voorbeeld");
  v.innerHTML = "";
  const d = les.dias[sel];
  if (!d) return;
  const st = teken(d, sel, "edit");
  v.appendChild(st);
  schaal(v, st);
}
function verander() {
  tekenVoorbeeld();
  const m = $("#lijst").children[sel];
  if (m) {
    const hd = m.querySelector(".hold");
    hd.innerHTML = "";
    hd.appendChild(teken(les.dias[sel], sel, "mini"));
  }
  opslaanLater();
}
function alles() {
  if (ON.id !== les.id) {
    ON.id = les.id;
    ON.hist = [];
    ON.vooruit = [];
    ON.laatst = JSON.stringify(les.dias);
  }
  tekenLijst();
  tekenVoorbeeld();
  tekenPaneel();
}

function veld(p, lab, d, k, soort, uitleg) {
  p.appendChild(h("label", "", lab));
  let e;
  if (soort === "lang") {
    e = h("textarea");
    e.value = d[k] || "";
  } else if (soort === "getal") {
    e = h("input");
    e.type = "number";
    e.min = 0;
    e.max = 90;
    e.value = d[k] || 0;
  } else if (soort === "lijst") {
    e = h("textarea");
    e.value = (d[k] || []).join("\n");
    e.placeholder = "Eén per regel";
  } else {
    e = h("input");
    e.type = "text";
    e.value = d[k] || "";
  }
  e.oninput = () => {
    d[k] = soort === "getal" ? +e.value || 0 : soort === "lijst" ? e.value.split("\n") : e.value;
    if (k === "fase" || d.type === "doelen") {
      verander();
      tekenLijst();
    } else verander();
  };
  p.appendChild(e);
  if (uitleg) p.appendChild(h("div", "uitleg", uitleg));
  return e;
}
function vink(p, lab, d, k, stand) {
  const l = h("label", "vink");
  const c = h("input");
  c.type = "checkbox";
  c.checked = d[k] === undefined ? !!stand : !!d[k];
  c.onchange = () => {
    d[k] = c.checked;
    verander();
  };
  l.appendChild(c);
  l.appendChild(document.createTextNode(lab));
  p.appendChild(l);
}

function groep(titel, open) {
  const g = h("details", "groep");
  g.open = !!open;
  g.appendChild(h("summary", "", titel));
  return g;
}

function tekenPaneel() {
  const p = $("#paneel");
  p.innerHTML = "";
  const gD = groep("Meer voor deze dia: fase, timer, notities");
  const gL = groep("Hele les: naam en stijl");
  gL.appendChild(h("label", "", "Naam van de les"));
  const ln = h("input");
  ln.type = "text";
  ln.value = les.naam;
  ln.oninput = () => {
    les.naam = ln.value;
    opslaanLater();
  };
  gL.appendChild(ln);
  gL.appendChild(h("label", "", "Stijl van de hele les"));
  const ss = h("select");
  const o0 = h("option", "", "Eigen stijl per dia (uit PowerPoint)");
  o0.value = "";
  ss.appendChild(o0);
  Object.entries(STIJLEN).forEach(([k, s]) => {
    const o = h("option", "", s.naam);
    o.value = k;
    o.selected = les.stijl === k;
    ss.appendChild(o);
  });
  ss.onchange = () => {
    les.stijl = ss.value || null;
    alles();
    opslaanLater();
  };
  gL.appendChild(ss);
  if (les.dias.some((x) => x.type === "pptx") && les.stijl) {
    const l = h("label", "vink");
    const c = h("input");
    c.type = "checkbox";
    c.checked = !!les.ookPptx;
    c.onchange = () => {
      les.ookPptx = c.checked;
      alles();
      opslaanLater();
    };
    l.appendChild(c);
    l.appendChild(document.createTextNode("Ook PowerPoint-dia's in deze stijl"));
    gL.appendChild(l);
  }
  const r2 = h("div", "rij");
  const wl = h("button", "weg", "Hele les verwijderen");
  wl.onclick = async () => {
    if (!confirm('De hele les "' + les.naam + '" van dit apparaat verwijderen?')) return;
    await DB.weg(les.id);
    alle = await DB.alle();
    les = alle[0] || nieuweLes();
    sel = 0;
    await bewaar();
    alles();
  };
  r2.appendChild(wl);
  gL.appendChild(r2);
  const d = les.dias[sel];
  if (!d) {
    p.appendChild(h("p", "", "Nog geen dia."));
    gL.open = true;
    p.appendChild(gL);
    return;
  }
  p.appendChild(
    h(
      "h2",
      "",
      "Dia " + (sel + 1) + ": " + (d.type === "pptx" ? "uit PowerPoint" : SJ[d.type].naam),
    ),
  );
  if (d.type !== "pptx") p.appendChild(kleurKnoppen());
  // 1. Inhoud van de dia (altijd bovenaan, dit gebruik je het meest)
  switch (d.type) {
    case "titel":
      veld(p, "Titel", d, "titel");
      veld(p, "Onderregel", d, "sub");
      break;
    case "doelen":
      veld(p, "Titel", d, "titel");
      veld(
        p,
        "Leerdoelen (één per regel)",
        d,
        "items",
        "lijst",
        "Zet een taaldoel gewoon als laatste leerdoel.",
      );
      vink(p, "Leerdoelen één voor één tonen (per klik)", d, "perKlik", false);
      break;
    case "terug":
      veld(p, "Titel", d, "titel");
      p.appendChild(h("div", "uitleg", "De leerdoelen komen vanzelf van je dia Leerdoelen."));
      break;
    case "uitleg":
      veld(p, "Titel", d, "titel");
      veld(p, "Stappen (één per regel)", d, "items", "lijst");
      veld(p, "Rechterkant (voorbeeld, som of model, mag leeg)", d, "rechts", "lang");
      vink(p, "Elke stap pas na een klik tonen", d, "perKlik", true);
      break;
    case "idwdjd":
      veld(p, "Titel", d, "titel");
      veld(p, "Ik doe (voordoen)", d, "ik", "lang");
      veld(p, "Wij doen (samen)", d, "wij", "lang");
      veld(p, "Jij doet (zelf)", d, "jij", "lang");
      p.appendChild(h("div", "uitleg", "Wij doen en Jij doet verschijnen per klik."));
      break;
    case "vraag":
      veld(p, "Vraag", d, "titel", "lang");
      veld(p, "Antwoord (verschijnt na een klik)", d, "antwoord", "lang");
      vink(p, 'Toon "Schrijf op"', d, "schrijf", false);
      vink(p, 'Toon "Ik wijs willekeurig iemand aan"', d, "cue", true);
      break;
    case "terugblik":
      veld(p, "Titel", d, "titel");
      veld(p, "Vragen (één per regel)", d, "items", "lijst");
      veld(p, "Antwoorden (zelfde volgorde, verschijnen per klik)", d, "antwoorden", "lijst");
      vink(p, 'Toon "Ik wijs willekeurig iemand aan"', d, "cue", true);
      break;
    case "geldbalk":
      veld(p, "Titel", d, "titel", "lang");
      veld(p, "Geleend bedrag (€)", d, "geleend", "getal");
      veld(p, "Extra bedrag, bijv. kredietkosten (€)", d, "meer", "getal");
      veld(p, "Aantal briefjes (termijnen)", d, "delen", "getal");
      veld(p, 'Tekst bij blauw (leeg = "€ ... geleend")', d, "labG");
      veld(p, 'Tekst bij oranje (leeg = "+ € ...")', d, "labX");
      veld(p, "Zin onderaan (klik 3)", d, "zin", "lang");
      p.appendChild(
        h(
          "div",
          "uitleg",
          "Klik 1: briefjes schuiven in één balk. Klik 2: bedragen. Klik 3: de zin.",
        ),
      );
      break;
    case "eigen":
      eigenPaneel(p, d);
      break;
    case "opdracht":
      veld(p, "Titel", d, "titel");
      veld(p, "Wat", d, "wat", "lang");
      veld(p, "Hoe", d, "hoe", "lang");
      vink(p, 'Toon "Schrijf op"', d, "schrijf", false);
      break;
    case "pptx":
      pptxPaneel(p, d);
      break;
    default:
      if (LIVE_TYPES.includes(d.type)) livePaneel(p, d);
  }
  if (d.orig) {
    const tb = h("button", "", "Terug naar PowerPoint-versie");
    tb.style.cssText =
      "margin-top:14px;border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 10px";
    tb.onclick = () => {
      les.dias[sel] = d.orig;
      alles();
      opslaanLater();
    };
    p.appendChild(tb);
  }
  if (d.type === "opdracht") veld(p, "Minuten (timer)", d, "minuten", "getal");
  else if (!LIVE_TYPES.includes(d.type))
    veld(gD, "Timer in minuten (0 = geen timer)", d, "minuten", "getal");
  // 2. Acties op de dia
  const r = h("div", "rij");
  [
    ["Omhoog", () => schuif(-1)],
    ["Omlaag", () => schuif(1)],
    [
      "Dupliceren",
      () => {
        const c = JSON.parse(JSON.stringify(d));
        c.id = uid();
        les.dias.splice(sel + 1, 0, c);
        sel++;
        alles();
        opslaanLater();
      },
    ],
    ["Dia erna", (e) => toonMenu(e.target, sel + 1)],
    [
      "Verwijderen",
      () => {
        if (!confirm("Deze dia verwijderen?")) return;
        les.dias.splice(sel, 1);
        sel = Math.max(0, sel - 1);
        alles();
        opslaanLater();
      },
    ],
  ].forEach(([t, f], k) => {
    const b = h("button", k === 4 ? "weg" : "", t);
    b.onclick = f;
    r.appendChild(b);
  });
  p.appendChild(r);
  p.appendChild(r);
  // 3. Instellingen die je zelden aanraakt, ingeklapt
  gD.appendChild(h("label", "", "Lesfase (streepjes bovenaan)"));
  const fs = h("select");
  FASES.forEach((f) => {
    const o = h("option", "", f);
    o.selected = (d.fase || "Uitleg") === f;
    fs.appendChild(o);
  });
  fs.onchange = () => {
    d.fase = fs.value;
    verander();
    tekenLijst();
  };
  gD.appendChild(fs);
  veld(
    gD,
    "Notities voor jezelf (N tijdens presenteren)",
    d,
    "notities",
    "lang",
    "Alleen steekwoorden en antwoorden.",
  );
  p.appendChild(gD);
  // 4. Hele les
  p.appendChild(gL);
}
/* Eigen dia: twee routes. Met AI (opdracht kopiëren, antwoord plakken) of zonder AI (via PowerPoint). */
function eigenPaneel(p, d) {
  veld(p, "Titel (leeg = geen titel)", d, "titel");
  p.appendChild(h("h4", "", "Met een AI maken"));
  p.appendChild(
    h(
      "div",
      "uitleg",
      "Beschrijf wat de dia moet laten zien, kopieer de opdracht, plak hem in je eigen AI en plak het antwoord hieronder terug.",
    ),
  );
  const w = h("textarea");
  w.placeholder = "Bijvoorbeeld: drie balken die per klik groeien, 12, 24 en 36 maanden";
  w.value = d.wens || "";
  w.oninput = () => {
    d.wens = w.value;
    opslaanLater();
  };
  p.appendChild(w);
  const st = h("div", "uitleg");
  const r1 = h("div", "rij");
  r1.style.marginTop = "8px";
  const kb = h("button", "", "1. Kopieer opdracht voor je AI");
  kb.onclick = () => {
    const t =
      "WAT DE DIA MOET LATEN ZIEN:\n" +
      (w.value.trim() || "(typ hier wat de dia moet laten zien)") +
      "\n\n----- INSTRUCTIES VOOR DE AI (niet aanpassen) -----\n" +
      "Maak hiervoor een dia voor een lesmaker. Geef alleen HTML met een style-blok terug, zonder uitleg eromheen.\n" +
      "- Het vlak is 1152 x 440 px.\n" +
      '- Klikstappen: zet data-s="1", data-s="2" ... op elementen. Bij die klik krijgt het element de class v, dus animeer met CSS op .v (of met @keyframes).\n' +
      "- Scripts worden niet uitgevoerd.\n" +
      "- Kleuren: var(--ink) tekst, var(--blue), var(--or), var(--panel) vlak. Letters: 34px tekst, 24px klein.\n" +
      "- Voor leerlingen: weinig tekst, grote letters, per klik één ding erbij.\n" +
      "- Geen namen van leerlingen.";
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
      .then(() => (st.textContent = "Opdracht gekopieerd. Plak hem in je AI."))
      .catch(() => (st.textContent = "Kopiëren lukte niet. Je browser blokkeert het klembord."));
  };
  r1.appendChild(kb);
  p.appendChild(r1);
  p.appendChild(h("label", "", "2. Plak hier wat je AI teruggeeft"));
  const t2 = h("textarea");
  t2.placeholder = "Plak hier de code van je AI";
  p.appendChild(t2);
  const r2 = h("div", "rij");
  r2.style.marginTop = "8px";
  const tb = h("button", "", "3. Zet op de dia");
  tb.onclick = () => {
    const v = t2.value
      .replace(/^\s*```[a-z]*\s*/i, "")
      .replace(/```\s*$/, "")
      .trim();
    if (!v) {
      st.textContent = "Plak eerst de code van je AI in het vak hierboven.";
      return;
    }
    d.html = v;
    t2.value = "";
    st.textContent =
      "Staat op de dia. Klopt het niet? Vraag je AI om een aanpassing en plak opnieuw.";
    verander();
  };
  r2.appendChild(tb);
  p.appendChild(r2);
  p.appendChild(st);
  p.appendChild(h("h4", "", "Zonder AI"));
  p.appendChild(
    h(
      "div",
      "uitleg",
      "Bouw de animatie in PowerPoint en importeer het bestand (Bestand, PowerPoint importeren). Animaties worden klikstappen.",
    ),
  );
  const gc = groep("Code bekijken of aanpassen (voor wie het wil)");
  p.appendChild(gc);
  veld(
    gc,
    "HTML en CSS",
    d,
    "html",
    "lang",
    'Klikstappen: zet data-s="1", data-s="2" ... op een element. Bij die klik krijgt het de class v, dus animeer met CSS op .v. Scripts worden niet uitgevoerd. Vlak = 1152 x 440 px.',
  );
}
function pptxPaneel(p, d) {
  p.appendChild(h("label", "", "Omzetten naar vuurklas-dia"));
  const rr = h("div", "rij");
  rr.style.marginTop = "0";
  const sel2 = h("select");
  Object.entries(SJ).forEach(([k, s]) => {
    const o = h("option", "", s.naam);
    o.value = k;
    sel2.appendChild(o);
  });
  const gok = herken(d);
  if (gok) sel2.value = gok;
  sel2.style.flex = "1";
  const ob = h("button", "", "Omzetten");
  ob.onclick = () => {
    les.dias[sel] = omzetten(d, sel2.value);
    alles();
    opslaanLater();
    meld("Omgezet. Kijk of de tekst klopt.");
  };
  rr.appendChild(sel2);
  rr.appendChild(ob);
  p.appendChild(rr);
  p.appendChild(
    h(
      "div",
      "uitleg",
      "Dan krijg je de vuurklas-functies van dat soort dia (bijv. leerdoelen terug laten komen aan het eind, stappen per klik, timer-blok). Je kunt altijd terug naar de PowerPoint-versie.",
    ),
  );
  p.appendChild(h("hr"));
  vink(p, "Vuurklas-balk tonen (fase-streepjes en klok)", d, "balk", true);
  if (d.heeftAnim)
    p.appendChild(
      h("div", "uitleg", "Deze dia heeft animaties uit PowerPoint: die worden klikstappen."),
    );
  else vink(p, "Tekst per alinea na een klik tonen", d, "perKlik", false);
  const teksten = (d.els || []).filter((e) => e.paras);
  // Tekst bewerk je het makkelijkst direct op de dia; de lijst is er voor als dat niet lukt.
  let tg = p;
  if (teksten.length) {
    p.appendChild(
      h("div", "uitleg", "Tip: klik op de tekst op de dia om hem direct aan te passen."),
    );
    tg = groep("Alle teksten als lijst (" + teksten.length + ")", teksten.length <= 3);
    p.appendChild(tg);
  }
  teksten.forEach((e) => {
    const t = h("textarea");
    t.value = e.paras
      .map((pa) =>
        pa.runs
          .filter((r) => !r.br)
          .map((r) => r.t)
          .join(""),
      )
      .join("\n");
    t.oninput = () => {
      const lijnen = t.value.split("\n");
      const oud = e.paras;
      e.paras = lijnen.map((tx, k) => {
        const b = oud[Math.min(k, oud.length - 1)] || { runs: [] };
        const r0 = Object.assign({}, b.runs.find((r) => !r.br) || { sz: b.sz || 18 });
        r0.t = tx;
        delete r0.br;
        return Object.assign({}, b, { runs: [r0] });
      });
      verander();
    };
    tg.appendChild(t);
  });
}
function schuif(r) {
  const j = sel + r;
  if (j < 0 || j >= les.dias.length) return;
  const a = les.dias;
  [a[sel], a[j]] = [a[j], a[sel]];
  sel = j;
  alles();
  opslaanLater();
}
function toonMenu(knop, waar) {
  const oud = $("#menu");
  if (oud) oud.remove();
  const m = h("div");
  m.id = "menu";
  m.style.maxHeight = "80vh";
  m.style.overflow = "auto";
  let gr = null;
  const GN = { basis: "Dia's", interactief: "Interactief", spel: "Spellen" };
  Object.entries(SJ)
    .filter(([k]) => k !== "geldbalk" && k !== "kraak" && k !== "toren" && k !== "puzzel") // te specifiek: bestaande dia's blijven werken, maar staat niet meer in het menu
    .sort(
      (a, b) =>
        ["basis", "interactief", "spel"].indexOf(a[1].groep || "basis") -
        ["basis", "interactief", "spel"].indexOf(b[1].groep || "basis"),
    )
    .forEach(([k, s]) => {
      const g = s.groep || "basis";
      if (g !== gr) {
        gr = g;
        const kp = h("div", "", GN[g]);
        kp.style.cssText =
          "font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--grey);padding:10px 12px 4px";
        m.appendChild(kp);
      }
      const b = h("button", "", s.naam + (s.vorm ? " · " + s.vorm : ""));
      b.appendChild(h("small", "", s.uit));
      b.onclick = () => {
        les.dias.splice(waar, 0, Object.assign({ id: uid(), notities: "" }, s.maak()));
        sel = waar;
        m.remove();
        alles();
        opslaanLater();
      };
      m.appendChild(b);
    });
  document.body.appendChild(m);
  const r = knop.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - 300) + "px";
  m.style.top = Math.max(10, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 10)) + "px";
  setTimeout(
    () =>
      document.addEventListener("click", function z(e) {
        if (!m.contains(e.target)) {
          m.remove();
          document.removeEventListener("click", z);
        }
      }),
    0,
  );
}
function vulLessen() {
  alle.sort((a, b) => b.gewijzigd - a.gewijzigd);
  if (!alle.find((x) => x.id === les.id)) alle.unshift(les);
  $("#lessenKnop").textContent = "Mijn lessen (" + alle.length + ") ▾";
}
function datum(ms) {
  return new Date(ms).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });
}
$("#lessenKnop").onclick = (e) => {
  e.stopPropagation();
  const oud = $("#menu");
  if (oud) {
    oud.remove();
    return;
  }
  const m = h("div");
  m.id = "menu";
  m.style.width = "340px";
  alle.forEach((l) => {
    const rij = h("div", "lr" + (l.id === les.id ? " nu" : ""));
    const b = h("button", "", l.naam || "Zonder naam");
    b.appendChild(h("small", "", (l.dias || []).length + " dia's · " + datum(l.gewijzigd)));
    b.onclick = async () => {
      m.remove();
      if (l.id === les.id) return;
      await bewaar();
      les = l;
      sel = 0;
      alles();
    };
    const x = h("button", "x", "×");
    x.title = "Les verwijderen";
    x.onclick = (ev) => {
      ev.stopPropagation();
      const v = h("div", "vraag");
      v.appendChild(h("span", "", '"' + (l.naam || "Zonder naam") + '" verwijderen?'));
      const ja = h("button", "ja", "Verwijderen");
      const nee = h("button", "", "Nee");
      v.appendChild(ja);
      v.appendChild(nee);
      rij.replaceWith(v);
      nee.onclick = (e2) => {
        e2.stopPropagation();
        v.replaceWith(rij);
      };
      ja.onclick = async (e2) => {
        e2.stopPropagation();
        await DB.weg(l.id);
        alle = alle.filter((y) => y.id !== l.id);
        if (l.id === les.id) {
          les = alle[0] || nieuweLes();
          if (!alle.length) alle.push(les);
          sel = 0;
          await bewaar();
          alles();
        } else vulLessen();
        v.remove();
        meld("Les verwijderd");
        if (!m.querySelector(".lr")) m.remove();
      };
    };
    rij.appendChild(b);
    rij.appendChild(x);
    m.appendChild(rij);
  });
  document.body.appendChild(m);
  const r = e.currentTarget.getBoundingClientRect();
  m.style.left = r.left + "px";
  m.style.top = r.bottom + 6 + "px";
  m.style.maxHeight = "70vh";
  m.style.overflow = "auto";
  setTimeout(
    () =>
      document.addEventListener("click", function z(ev) {
        if (!m.contains(ev.target) && document.body.contains(ev.target)) {
          m.remove();
          document.removeEventListener("click", z);
        }
      }),
    0,
  );
};
$("#bNieuw").onclick = async () => {
  await bewaar();
  les = nieuweLes();
  alle.push(les);
  sel = 0;
  await bewaar();
  alles();
};
$("#bExport").onclick = exporteerHtml;
/* ---------- Bestand-menu ---------- */
$("#bBestand").onclick = (e) => {
  e.stopPropagation();
  $("#bestandMenu").hidden = !$("#bestandMenu").hidden;
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("#bestandMenu")) $("#bestandMenu").hidden = true;
  else if (e.target.closest("button")) $("#bestandMenu").hidden = true;
});
$("#fPptx").addEventListener("change", () => ($("#bestandMenu").hidden = true));
$("#fOpen").addEventListener("change", () => ($("#bestandMenu").hidden = true));
/* ---------- instellingen: noodknop live-server (alleen dit apparaat) ---------- */
function instToon() {
  const n = !vkCF();
  $("#iNood").checked = n;
  $("#bInst").classList.toggle("nood", n);
  $("#iStaat").textContent = n
    ? "Nu: reserveserver (Firebase). Zet uit zodra het weer werkt."
    : "Nu: gewone server (Cloudflare).";
}
$("#bInst").onclick = (e) => {
  e.stopPropagation();
  const p = $("#inst");
  p.hidden = !p.hidden;
  instToon();
};
$("#inst").onclick = (e) => e.stopPropagation();
document.addEventListener("click", () => {
  $("#inst").hidden = true;
});
$("#iNood").onchange = (e) => {
  if (!VK_CF_AAN) {
    e.target.checked = true;
    return meld("De gewone server staat nog niet online. Live gaat nu via de reserveserver.");
  }
  try {
    e.target.checked
      ? localStorage.setItem("vuurklas-reserve", "1")
      : localStorage.removeItem("vuurklas-reserve");
  } catch (x) {}
  VKDB = e.target.checked ? VK_FB : VK_CF;
  if (LIVE.code) liveQr();
  instToon();
  meld(
    e.target.checked
      ? "Noodknop aan: live gaat via de reserveserver."
      : "Noodknop uit: live gaat weer via de gewone server.",
  );
};
$("#iQr").checked = !vkZonderQr();
$("#iQr").onchange = (e) => {
  try {
    e.target.checked
      ? localStorage.removeItem("vuurklas-geenqr")
      : localStorage.setItem("vuurklas-geenqr", "1");
  } catch (x) {}
  meld(e.target.checked ? "QR-code staat aan." : "QR-code staat uit: alleen adres en code.");
};
instToon();
$("#bBewaar").onclick = () => {
  const b = new Blob(
    [
      JSON.stringify(
        {
          vuurklas: 1,
          voorAI: AI_UITLEG.replace(
            'Verander ALLEEN de JSON in <script type="application/json" id="vuurklas-les"> hieronder. De rest is de app: niet aanraken.',
            'Dit bestand is een les (JSON). Verander alleen "les". Daarna openen via Bestand openen in de lesmaker.',
          ).split("\n"),
          les,
        },
        null,
        1,
      ),
    ],
    { type: "application/json" },
  );
  const a = h("a");
  a.href = URL.createObjectURL(b);
  a.download = (les.naam || "les").replace(/[\\/:*?"<>|]/g, "") + ".vuurklas";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("#fOpen").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    const l = j.les || j;
    if (!l.dias) throw 0;
    l.id = uid();
    les = l;
    alle.push(les);
    sel = 0;
    await bewaar();
    alles();
    meld("Les geopend");
  } catch (_) {
    meld("Dit is geen vuurklas-bestand");
  }
};
$("#fPptx").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  meld("PowerPoint wordt ingelezen...");
  try {
    const l = await leesPptx(f);
    await bewaar();
    les = l;
    alle.push(les);
    sel = 0;
    await bewaar();
    alles();
    meld(
      l.dias.length +
        " dia's ingeladen" +
        (l.herkend ? ", " + l.herkend + " herkend als vuurklas-dia" : ""),
    );
    delete l.herkend;
  } catch (err) {
    console.error(err);
    meld("Inlezen lukte niet: " + (err.message || err));
  }
};
addEventListener("resize", () => {
  tekenVoorbeeld();
  if (spel.aan) spelSchaal();
});

/* ---------- PowerPoint inlezen ---------- */
async function leesPptx(file) {
  const zip = await JSZip.loadAsync(file);
  const P = new DOMParser();
  const xml = async (p) => {
    const f = zip.file(p);
    return f ? P.parseFromString(await f.async("text"), "application/xml") : null;
  };
  const kids = (e, n) => (e ? [...e.children].filter((c) => c.localName === n) : []);
  const kid = (e, n) => kids(e, n)[0] || null;
  const diep = (e, n) => (e ? e.getElementsByTagNameNS("*", n)[0] || null : null);
  const pad = (basis, rel) => {
    const d = basis.split("/");
    d.pop();
    rel.split("/").forEach((s) => {
      if (s === "..") d.pop();
      else if (s !== ".") d.push(s);
    });
    return d.join("/");
  };
  async function rels(p) {
    const d = p.split("/"),
      f = d.pop();
    const x = await xml(d.join("/") + "/_rels/" + f + ".rels");
    const r = {};
    if (x)
      [...x.getElementsByTagNameNS("*", "Relationship")].forEach((e) => {
        r[e.getAttribute("Id")] = {
          t: e.getAttribute("Target"),
          soort: e.getAttribute("Type"),
          ext: e.getAttribute("TargetMode") === "External",
        };
      });
    return r;
  }
  const pres = await xml("ppt/presentation.xml");
  if (!pres) throw new Error("geen geldige pptx");
  const sz = diep(pres, "sldSz");
  const CX = +sz.getAttribute("cx"),
    CY = +sz.getAttribute("cy");
  const S = 1280 / CX;
  const PT = 12700 * S;
  const prels = await rels("ppt/presentation.xml");
  // thema-kleuren
  const thema = {};
  const themaRel = Object.values(prels).find((r) => r.soort.endsWith("/theme"));
  if (themaRel) {
    const tx = await xml(pad("ppt/presentation.xml", themaRel.t));
    const cs = diep(tx, "clrScheme");
    if (cs)
      [...cs.children].forEach((c) => {
        const v = c.firstElementChild;
        if (v)
          thema[c.localName] =
            "#" +
            (v.getAttribute("val") && v.localName === "srgbClr"
              ? v.getAttribute("val")
              : v.getAttribute("lastClr") || "000000");
      });
  }
  const MAP = { tx1: "dk1", bg1: "lt1", tx2: "dk2", bg2: "lt2" };
  function kleur(e) {
    if (!e) return null;
    const c = [...e.children].find((x) => /^(srgbClr|schemeClr|sysClr|prstClr)$/.test(x.localName));
    if (!c) return null;
    let hex;
    if (c.localName === "srgbClr") hex = "#" + c.getAttribute("val");
    else if (c.localName === "sysClr") hex = "#" + (c.getAttribute("lastClr") || "000000");
    else if (c.localName === "prstClr")
      hex =
        { black: "#000000", white: "#ffffff", red: "#ff0000" }[c.getAttribute("val")] || "#000000";
    else {
      const v = c.getAttribute("val");
      hex = thema[MAP[v] || v] || "#000000";
    }
    let [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.substr(k, 2), 16));
    const m = kid(c, "lumMod"),
      o = kid(c, "lumOff"),
      sh = kid(c, "shade"),
      ti = kid(c, "tint"),
      al = kid(c, "alpha");
    if (m || o) {
      const mm = m ? +m.getAttribute("val") / 1e5 : 1,
        oo = o ? +o.getAttribute("val") / 1e5 : 0;
      [r, g, b] = [r, g, b].map((v) => Math.min(255, v * mm + 255 * oo));
    }
    if (sh) {
      const s = +sh.getAttribute("val") / 1e5;
      [r, g, b] = [r, g, b].map((v) => v * s);
    }
    if (ti) {
      const t = +ti.getAttribute("val") / 1e5;
      [r, g, b] = [r, g, b].map((v) => v * t + 255 * (1 - t));
    }
    const a = al ? +al.getAttribute("val") / 1e5 : 1;
    return "rgba(" + [r, g, b].map(Math.round).join(",") + "," + a + ")";
  }
  async function beeld(basis, rid, rs) {
    const r = rs[rid];
    if (!r || r.ext) return null;
    const p = pad(basis, r.t);
    const f = zip.file(p);
    if (!f) return null;
    const ext = p.split(".").pop().toLowerCase();
    if (!/^(png|jpe?g|gif|svg|webp|bmp)$/.test(ext)) return null;
    let b64 = await f.async("base64");
    const mime = ext === "svg" ? "image/svg+xml" : "image/" + (ext === "jpg" ? "jpeg" : ext);
    let url = "data:" + mime + ";base64," + b64;
    if (b64.length > 1.4e6 && ext !== "svg") url = await verklein(url, mime);
    return url;
  }
  // placeholders van layout en master
  async function phMap(p) {
    const x = await xml(p);
    const m = {};
    if (!x) return { m, x };
    kids(diep(x, "spTree"), "sp").forEach((sp) => {
      const ph = diep(sp, "ph");
      if (!ph) return;
      const info = { xfrm: diep(kid(sp, "spPr"), "xfrm"), body: kid(sp, "txBody"), sp };
      const t = ph.getAttribute("type") || "body",
        i = ph.getAttribute("idx");
      if (i != null) m["i" + i] = info;
      if (!m["t" + t]) m["t" + t] = info;
    });
    return { m, x };
  }
  const cache = {};
  async function lm(p) {
    if (!cache[p]) {
      const r = await rels(p);
      cache[p] = Object.assign(await phMap(p), { rels: r, pad: p });
    }
    return cache[p];
  }
  function zoekPh(ph, lagen) {
    const t = ph.getAttribute("type") || "body",
      i = ph.getAttribute("idx");
    const tt = t === "ctrTitle" ? "title" : t === "subTitle" ? "body" : t;
    for (const L of lagen) {
      const m = L.m;
      const v = (i != null && m["i" + i]) || m["t" + t] || m["t" + tt];
      if (v) return v;
    }
    return null;
  }
  function standaardSz(ph, master) {
    if (!master || !master.x) return 18;
    const ts = diep(master.x, "txStyles");
    const t = ph ? ph.getAttribute("type") || "body" : "other";
    const stijl = /title/i.test(t)
      ? "titleStyle"
      : t === "body" || t === "subTitle" || t === "obj"
        ? "bodyStyle"
        : "otherStyle";
    const st = diep(ts, stijl);
    const d = st && diep(st, "defRPr");
    return d && d.getAttribute("sz")
      ? +d.getAttribute("sz") / 100
      : stijl === "titleStyle"
        ? 44
        : 18;
  }
  function lvlSz(body) {
    const d = body && diep(kid(body, "lstStyle"), "defRPr");
    return d && d.getAttribute("sz") ? +d.getAttribute("sz") / 100 : null;
  }
  function xf(x, g) {
    if (!x) return null;
    const o = kid(x, "off"),
      e = kid(x, "ext");
    if (!o || !e) return null;
    let r = {
      x: +o.getAttribute("x"),
      y: +o.getAttribute("y"),
      w: +e.getAttribute("cx"),
      h: +e.getAttribute("cy"),
      rot: (+x.getAttribute("rot") || 0) / 6e4,
    };
    if (g) {
      r.x = g.ox + (r.x - g.cx) * g.sx;
      r.y = g.oy + (r.y - g.cy) * g.sy;
      r.w *= g.sx;
      r.h *= g.sy;
    }
    return r;
  }
  function tekst(body, basisSz, fallbackKleur) {
    if (!body) return null;
    const bp = kid(body, "bodyPr");
    const fs = diep(bp, "normAutofit");
    const sc = fs && fs.getAttribute("fontScale") ? +fs.getAttribute("fontScale") / 1e5 : 1;
    const paras = kids(body, "p").map((p) => {
      const pp = kid(p, "pPr");
      const pa = {
        algn:
          { ctr: "center", r: "right", just: "justify" }[pp && pp.getAttribute("algn")] || "left",
        lvl: pp ? +(pp.getAttribute("lvl") || 0) : 0,
        runs: [],
      };
      if (pp && (kid(pp, "buChar") || kid(pp, "buAutoNum")))
        pa.bullet = kid(pp, "buChar") ? kid(pp, "buChar").getAttribute("char") || "•" : "•";
      [...p.children].forEach((c) => {
        if (c.localName === "br") {
          pa.runs.push({ br: 1 });
          return;
        }
        if (c.localName !== "r" && c.localName !== "fld") return;
        const rp = kid(c, "rPr");
        const t = kid(c, "t");
        const sz = rp && rp.getAttribute("sz") ? +rp.getAttribute("sz") / 100 : basisSz;
        const lat = rp && kid(rp, "latin");
        pa.runs.push({
          t: t ? t.textContent : "",
          sz: +(sz * sc * PT).toFixed(1),
          b: rp && rp.getAttribute("b") === "1",
          i: rp && rp.getAttribute("i") === "1",
          u: rp && rp.getAttribute("u") && rp.getAttribute("u") !== "none",
          c: kleur(rp && kid(rp, "solidFill")) || fallbackKleur,
          f:
            lat && !/^\+/.test(lat.getAttribute("typeface") || "+")
              ? lat.getAttribute("typeface")
              : null,
        });
      });
      const ep = kid(p, "endParaRPr");
      pa.sz = +(
        (ep && ep.getAttribute("sz") ? +ep.getAttribute("sz") / 100 : basisSz) *
        sc *
        PT
      ).toFixed(1);
      return pa;
    });
    const ins = (k) => (bp && bp.getAttribute(k) != null ? +bp.getAttribute(k) * S : null);
    return {
      paras,
      anker: (bp && bp.getAttribute("anchor")) || null,
      pad: [
        ins("tIns") ?? 45720 * S,
        ins("rIns") ?? 91440 * S,
        ins("bIns") ?? 45720 * S,
        ins("lIns") ?? 91440 * S,
      ].map((v) => +v.toFixed(1)),
    };
  }
  async function vormen(tree, basis, rs, lagen, master, uit, g, grp) {
    for (const c of tree.children) {
      const n = c.localName;
      const cnv = diep(c.firstElementChild, "cNvPr");
      const spid = cnv && cnv.getAttribute("id");
      const vorig = uit.length;
      if (n === "grpSp") {
        const x = diep(kid(c, "grpSpPr"), "xfrm");
        let ng = g;
        if (x) {
          const o = kid(x, "off"),
            e = kid(x, "ext"),
            co = kid(x, "chOff"),
            ce = kid(x, "chExt");
          const b = xf(x, g);
          ng = {
            ox: b.x,
            oy: b.y,
            cx: +co.getAttribute("x"),
            cy: +co.getAttribute("y"),
            sx: b.w / (+ce.getAttribute("cx") || 1),
            sy: b.h / (+ce.getAttribute("cy") || 1),
          };
        }
        await vormen(c, basis, rs, lagen, master, uit, ng, (grp || []).concat(spid));
        continue;
      }
      if (n === "sp" || n === "cxnSp") {
        const sp = kid(c, "spPr");
        const ph = diep(kid(c, "nvSpPr") || kid(c, "nvCxnSpPr"), "ph");
        if (ph && !lagen) continue;
        let x = xf(diep(sp, "xfrm"), g);
        let erf = null;
        if (ph && lagen) {
          erf = zoekPh(ph, lagen);
          if (!x && erf) x = xf(erf.xfrm, g);
        }
        if (!x) continue;
        const e = { x: x.x * S, y: x.y * S, w: x.w * S, h: x.h * S, rot: x.rot || 0 };
        if (ph && /title/i.test(ph.getAttribute("type") || "")) e.titel = true;
        const sf = kid(sp, "solidFill");
        if (sf) e.fill = kleur(sf);
        else if (!kid(sp, "noFill")) {
          const st = kid(c, "style");
          const fr = st && kid(st, "fillRef");
          if (fr && +fr.getAttribute("idx") > 0 && n === "sp") e.fill = kleur(fr);
        }
        const ln = kid(sp, "ln");
        if (ln && !kid(ln, "noFill")) {
          const lc = kleur(kid(ln, "solidFill"));
          if (lc) {
            e.lijn = lc;
            e.lijnW = Math.max(1, (+ln.getAttribute("w") || 12700) * S);
          }
        } else if (!ln && n === "cxnSp") {
          const st = kid(c, "style");
          const lr = st && kid(st, "lnRef");
          if (lr) {
            e.lijn = kleur(lr);
            e.lijnW = 1.5;
          }
        }
        const geo = diep(sp, "prstGeom");
        const gv = geo && geo.getAttribute("prst");
        if (gv === "ellipse") e.rond = "50%";
        else if (gv === "roundRect") e.rond = Math.min(e.w, e.h) * 0.16 + "px";
        if (n === "cxnSp") {
          if (e.lijn) {
            if (e.h < 2) {
              e.h = e.lijnW;
              e.fill = e.lijn;
              delete e.lijn;
            } else if (e.w < 2) {
              e.w = e.lijnW;
              e.fill = e.lijn;
              delete e.lijn;
            }
          } else continue;
        }
        const body = kid(c, "txBody");
        let basisSz =
          lvlSz(body) ||
          (erf && lvlSz(erf.body)) ||
          (lagen && lagen[1] && ph && ((z) => z && lvlSz(z.body))(zoekPh(ph, [lagen[1]]))) ||
          standaardSz(ph, master);
        const fk = kleur(diep(kid(c, "style"), "fontRef"));
        const t = tekst(body, basisSz, fk);
        if (t && t.paras.some((p) => p.runs.some((r) => r.t && r.t.trim()))) {
          Object.assign(e, t);
          if (!t.anker && erf) {
            const eb = kid(erf.body, "bodyPr");
            if (eb && eb.getAttribute("anchor")) e.anker = eb.getAttribute("anchor");
          }
          if (!e.anker && e.titel) e.anker = "ctr";
        } else if (ph) continue;
        if (!e.fill && !e.lijn && !e.paras) continue;
        e.spid = spid;
        e.grp = grp;
        uit.push(e);
        continue;
      }
      if (n === "pic") {
        const nv = kid(c, "nvPicPr");
        const media = diep(nv, "videoFile") || diep(nv, "audioFile");
        const x = xf(diep(kid(c, "spPr"), "xfrm"), g);
        if (media) {
          const r =
            rs[
              media.getAttribute("r:link") ||
                media.getAttributeNS(
                  "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
                  "link",
                )
            ];
          const cn = kid(nv, "cNvPr");
          const naam =
            ((cn && cn.getAttribute("name")) || "") + " " + decodeURIComponent((r && r.t) || "");
          const mm = naam.match(/(\d+)\s*min/i);
          if (mm) uit.timer = +mm[1];
          continue;
        }
        if (!x) continue;
        const bl = diep(c, "blip");
        const rid =
          bl &&
          (bl.getAttribute("r:embed") ||
            bl.getAttributeNS(
              "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
              "embed",
            ));
        const src = rid && (await beeld(basis, rid, rs));
        if (src)
          uit.push({
            x: x.x * S,
            y: x.y * S,
            w: x.w * S,
            h: x.h * S,
            rot: x.rot,
            img: src,
            spid,
            grp,
          });
        continue;
      }
      if (n === "graphicFrame") {
        const tb = diep(c, "tbl");
        const x = xf(kid(c, "xfrm"), g);
        if (!tb || !x) continue;
        const rows = [...tb.getElementsByTagNameNS("*", "tr")].map((tr) =>
          kids(tr, "tc").map((tc) => {
            const ts = [...tc.getElementsByTagNameNS("*", "t")].map((t) => t.textContent).join(" ");
            const rp = diep(tc, "rPr");
            const tp = kid(tc, "tcPr");
            return {
              t: ts,
              sz:
                rp && rp.getAttribute("sz")
                  ? +((rp.getAttribute("sz") / 100) * PT).toFixed(1)
                  : +(18 * PT).toFixed(1),
              b: rp && rp.getAttribute("b") === "1",
              fill: tp && kleur(kid(tp, "solidFill")),
            };
          }),
        );
        uit.push({ x: x.x * S, y: x.y * S, w: x.w * S, h: x.h * S, tabel: rows, spid, grp });
        continue;
      }
    }
  }
  async function achtergrond(x, basis, rs) {
    const bg = diep(x, "bg");
    if (!bg) return null;
    const bp = kid(bg, "bgPr");
    if (bp) {
      const sf = kid(bp, "solidFill");
      if (sf) return { kleur: kleur(sf) };
      const bf = kid(bp, "blipFill");
      if (bf) {
        const bl = diep(bf, "blip");
        const rid =
          bl.getAttribute("r:embed") ||
          bl.getAttributeNS(
            "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
            "embed",
          );
        return { beeld: await beeld(basis, rid, rs) };
      }
      const gf = kid(bp, "gradFill");
      if (gf) {
        const g = diep(gf, "gs");
        return { kleur: kleur(g) };
      }
    }
    const br = kid(bg, "bgRef");
    if (br) return { kleur: kleur(br) };
    return null;
  }
  const ids = [...pres.getElementsByTagNameNS("*", "sldId")];
  const dias = [];
  let herkend = 0;
  for (const [k, si] of ids.entries()) {
    const rid =
      si.getAttribute("r:id") ||
      si.getAttributeNS(
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        "id",
      );
    const sp = pad("ppt/presentation.xml", prels[rid].t);
    const sx = await xml(sp);
    if (!sx) continue;
    if (sx.documentElement.getAttribute("show") === "0") continue;
    const srs = await rels(sp);
    const lr = Object.values(srs).find((r) => r.soort.endsWith("/slideLayout"));
    const L = lr ? await lm(pad(sp, lr.t)) : null;
    const mr = L && Object.values(L.rels).find((r) => r.soort.endsWith("/slideMaster"));
    const M = mr ? await lm(pad(L.pad, mr.t)) : null;
    const els = [];
    if (
      M &&
      M.x &&
      sx.documentElement.getAttribute("showMasterSp") !== "0" &&
      (!L || L.x.documentElement.getAttribute("showMasterSp") !== "0")
    )
      await vormen(diep(M.x, "spTree"), M.pad, M.rels, null, M, els);
    if (L && L.x && sx.documentElement.getAttribute("showMasterSp") !== "0")
      await vormen(diep(L.x, "spTree"), L.pad, L.rels, null, M, els);
    const eigen = [];
    await vormen(diep(sx, "spTree"), sp, srs, [L, M].filter(Boolean), M, eigen);
    let stap = 0,
      heeftAnim = false;
    [...sx.getElementsByTagNameNS("*", "cTn")].forEach((ct) => {
      const nt = ct.getAttribute("nodeType");
      if (!/^(clickEffect|withEffect|afterEffect)$/.test(nt || "")) return;
      if (nt === "clickEffect") stap++;
      if (ct.getAttribute("presetClass") !== "entr") return;
      const tg = diep(ct, "spTgt");
      if (!tg) return;
      const id = tg.getAttribute("spid"),
        pr = diep(tg, "pRg");
      const s = Math.max(stap, 0);
      if (!s) return;
      heeftAnim = true;
      eigen.forEach((e) => {
        if (e.spid === id || (e.grp || []).includes(id)) {
          if (pr && e.paras) {
            e.paraAnim = e.paraAnim || {};
            for (let k = +pr.getAttribute("st"); k <= +pr.getAttribute("end"); k++)
              if (e.paraAnim[k] == null) e.paraAnim[k] = s;
          } else if (e.anim == null) e.anim = s;
        }
      });
    });
    let bg =
      (await achtergrond(sx, sp, srs)) ||
      (L && (await achtergrond(L.x, L.pad, L.rels))) ||
      (M && (await achtergrond(M.x, M.pad, M.rels))) ||
      {};
    const d = {
      id: uid(),
      type: "pptx",
      els: els.concat(eigen),
      bgKleur: bg.kleur || "#fff",
      bgBeeld: bg.beeld || null,
      balk: true,
      perKlik: false,
      heeftAnim,
      notities: "",
      minuten: eigen.timer || 0,
    };
    const nr = Object.values(srs).find((r) => r.soort.endsWith("/notesSlide"));
    if (nr) {
      const nx = await xml(pad(sp, nr.t));
      if (nx) {
        const nb = kids(diep(nx, "spTree"), "sp").find((s) => {
          const ph = diep(s, "ph");
          return ph && ph.getAttribute("type") === "body";
        });
        if (nb)
          d.notities = kids(kid(nb, "txBody"), "p")
            .map((p) => [...p.getElementsByTagNameNS("*", "t")].map((t) => t.textContent).join(""))
            .join("\n")
            .trim();
      }
    }
    const tekstEls = d.els.filter((e) => e.paras),
      groot = (e) =>
        Math.max(
          0,
          ...e.paras.flatMap((p) => p.runs.map((r) => (r.t && r.t.trim() ? r.sz || 0 : 0))),
        );
    const titel = (
      eigen.find((e) => e.titel && e.paras) ||
      tekstEls.filter((e) => eigen.includes(e)).sort((a, b) => groot(b) - groot(a))[0] || {
        paras: [],
      }
    ).paras
      .map((p) => p.runs.map((r) => r.t || "").join(""))
      .join(" ")
      .toLowerCase();
    d.fase =
      k === 0
        ? "Start"
        : /terug naar|reflect|afsluit|exit/.test(titel)
          ? "Afsluiten"
          : /leerdoel|vorige les|terugblik/.test(titel)
            ? "Start"
            : d.minuten || /aan de slag|opdracht|zelf aan|werk/.test(titel)
              ? "Zelf"
              : /vraag|samen|bespreek/.test(titel)
                ? "Samen"
                : "Uitleg";
    dias.push(d);
  }
  if (!dias.length) throw new Error("geen dia's gevonden");
  dias.forEach((d, k) => {
    const g = herken(d);
    if (g) {
      dias[k] = omzetten(d, g);
      herkend++;
    }
  });
  return {
    id: uid(),
    naam: file.name.replace(/\.pptx$/i, ""),
    gewijzigd: Date.now(),
    dias,
    herkend,
  };
}
function verklein(url, mime) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const m = 1920 / Math.max(im.width, im.height);
      if (m >= 1) {
        ok(url);
        return;
      }
      const c = document.createElement("canvas");
      c.width = im.width * m;
      c.height = im.height * m;
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL(mime === "image/png" ? "image/png" : "image/jpeg", 0.85));
    };
    im.onerror = () => ok(url);
    im.src = url;
  });
}

/* ---------- PowerPoint-dia omzetten naar vuurklas-dia ---------- */
function elTekst(e) {
  return e.paras
    .map((p) => p.runs.map((r) => (r.br ? "\n" : r.t || "")).join(""))
    .join("\n")
    .trim();
}
function elGroot(e) {
  return Math.max(
    0,
    ...e.paras.flatMap((p) => p.runs.map((r) => (r.t && r.t.trim() ? r.sz || 0 : 0))),
  );
}
function leesDia(d) {
  /* titel + tekstblokken in leesvolgorde, zonder kop/voet en cues */
  const els = (d.els || []).filter((e) => e.paras && elTekst(e));
  const titelEl =
    els.find((e) => e.titel) ||
    els.filter((e) => e.y < 260).sort((a, b) => elGroot(b) - elGroot(a))[0];
  const rest = els
    .filter(
      (e) =>
        e !== titelEl &&
        e.y >= 70 &&
        e.y < 640 &&
        !/^(schrijf op|ik wijs willekeurig iemand aan)\.?$/i.test(elTekst(e)) &&
        !(elGroot(e) < 17 && e.y < titelEl?.y),
    )
    .sort((a, b) => (Math.abs(a.y - b.y) < 14 ? a.x - b.x : a.y - b.y));
  return {
    titel: titelEl ? elTekst(titelEl).replace(/\n/g, " ") : "",
    blokken: rest.map((e) => ({ t: elTekst(e), x: e.x, y: e.y, h: e.h })),
    cue: els.some((e) => /willekeurig iemand/i.test(elTekst(e))),
    schrijf: els.some((e) => /^schrijf op/i.test(elTekst(e))),
  };
}
function zoekLabel(b, woord) {
  const re = new RegExp("^" + woord + "\\s*[:?]?$", "i");
  const l = b.find((x) => re.test(x.t));
  if (l) {
    const v = b
      .filter((x) => x !== l && x.x > l.x && Math.abs(x.y + x.h / 2 - (l.y + l.h / 2)) < 30)
      .sort((a, c) => a.x - c.x)[0];
    return v ? v.t : "";
  }
  const inl = b.find((x) => new RegExp("^" + woord + "\\s*[:?]\\s*\\S", "i").test(x.t));
  return inl ? inl.t.replace(new RegExp("^" + woord + "\\s*[:?]\\s*", "i"), "") : null;
}
function regelsVan(b) {
  return b
    .filter((x) => !/^\d+\.?$/.test(x.t))
    .map((x) =>
      x.t
        .split("\n")
        .filter((r) => !/^(gelukt als|succescriterium)/i.test(r.trim()))
        .join(" ")
        .trim(),
    )
    .filter(Boolean);
}
function herken(d) {
  const L = leesDia(d),
    t = L.titel.toLowerCase();
  if (/terug naar (de )?leerdoel|reflectie op (de )?leerdoel/.test(t)) return "terug";
  if (/leerdoel/.test(t) && !/afsluit|reflect|terug|check/.test(t)) return "doelen";
  if (
    zoekLabel(L.blokken, "wat") != null &&
    (zoekLabel(L.blokken, "hoe") != null || zoekLabel(L.blokken, "tijd") != null)
  )
    return "opdracht";
  return null;
}
function omzetten(d, type) {
  const L = leesDia(d),
    b = L.blokken,
    n = Object.assign({ id: uid() }, SJ[type].maak());
  n.fase = d.fase || n.fase;
  if (d.heeftAnim && /doelen|uitleg/.test(type)) n.perKlik = true;
  n.notities = d.notities || "";
  n.minuten = d.minuten || 0;
  n.orig = d;
  n.thema = themaVan(d);
  const lijst = regelsVan(b);
  switch (type) {
    case "titel":
      n.titel = L.titel || lijst[0] || n.titel;
      n.sub = lijst.filter((x) => x !== n.titel).join(" · ");
      break;
    case "doelen":
      n.titel = L.titel || "Leerdoelen";
      n.items = lijst.length ? lijst : n.items;
      break;
    case "terug":
      n.titel = L.titel || n.titel;
      break;
    case "uitleg":
      n.titel = L.titel;
      n.items = lijst.length ? lijst : n.items;
      n.rechts = "";
      break;
    case "terugblik":
      n.titel = L.titel || n.titel;
      n.items = lijst.length ? lijst : n.items;
      n.antwoorden = n.items.map(() => "");
      n.cue = L.cue || n.cue;
      break;
    case "idwdjd":
      n.titel = L.titel;
      [n.ik, n.wij, n.jij] = [lijst[0] || "", lijst[1] || "", lijst[2] || ""];
      break;
    case "vraag":
      n.titel =
        lijst.length && /denk|vraag|check|samen/i.test(L.titel)
          ? lijst.join("\n")
          : L.titel || lijst.join("\n");
      n.antwoord = "";
      n.cue = true;
      break;
    case "opdracht": {
      n.titel = L.titel || n.titel;
      const w = zoekLabel(b, "wat"),
        ho = zoekLabel(b, "hoe"),
        ti = zoekLabel(b, "tijd"),
        hu = zoekLabel(b, "hulp"),
        kl = zoekLabel(b, "klaar");
      n.wat = w || lijst.join("\n");
      n.hoe = [ho, hu ? "Hulp: " + hu : "", kl ? "Klaar? " + kl : ""].filter(Boolean).join("\n");
      const m = (ti || "").match(/\d+/);
      n.minuten = d.minuten || (m ? +m[0] : 10);
      n.schrijf = L.schrijf;
      break;
    }
  }
  return n;
}
function themaVan(d) {
  const els = d.els || [];
  const tEl =
    els.find((e) => e.titel && e.paras) ||
    els.filter((e) => e.paras && e.y < 260).sort((a, b) => elGroot(b) - elGroot(a))[0];
  const r0 = (tEl && tEl.paras[0] && tEl.paras[0].runs.find((r) => r.t)) || {};
  const lum = (c) => {
    const m = (c || "").match(/\d+/g);
    return m ? +m[0] * 0.3 + +m[1] * 0.59 + +m[2] * 0.11 : 255;
  };
  const vlak = els.find(
    (e) => e.fill && e.w > 200 && e.h > 40 && !e.img && lum(e.fill) < 140 && lum(e.fill) > 20,
  );
  return {
    bg: d.bgKleur || "#fff",
    titelKleur: r0.c || null,
    titelFont: r0.f || null,
    accent: vlak ? vlak.fill : r0.c && lum(r0.c) < 140 ? r0.c : null,
  };
}
function pasThemaToe(st, d) {
  const t = d.thema;
  if (!t) return;
  st.style.background = t.bg;
  const h1 = st.querySelector("h1,.titelblok .groot");
  if (h1) {
    if (t.titelKleur) h1.style.color = t.titelKleur;
    if (t.titelFont) h1.style.fontFamily = '"' + t.titelFont + '",Georgia,serif';
  }
  if (t.accent) st.style.setProperty("--ink-acc", t.accent);
  const m = (t.bg || "").match(/\d+/g);
  if (m && +m[0] * 0.3 + +m[1] * 0.59 + +m[2] * 0.11 < 110) st.classList.add("donker");
}

/* ---------- presenteren ---------- */
const spel = { aan: false, i: 0, stap: 0, st: null, timer: null };
function spelStart() {
  spel.aan = true;
  spel.i = sel;
  spel.stap = 0;
  $("#speler").classList.add("aan");
  toonDia();
  const e = document.documentElement;
  if (e.requestFullscreen) e.requestFullscreen().catch(() => {});
}
function spelStop() {
  spel.aan = false;
  stopTimer();
  stopLive();
  liveOpruimen();
  $("#speler").classList.remove("aan");
  $("#notities").classList.remove("aan");
  if (document.fullscreenElement) document.exitFullscreen();
  sel = spel.i;
  alles();
}
function spelSchaal() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  spel.st.style.transform =
    "translate(" +
    (innerWidth - 1280 * s) / 2 +
    "px," +
    (innerHeight - 720 * s) / 2 +
    "px) scale(" +
    s +
    ")";
}
function stappen() {
  return spel.st
    ? [...spel.st.querySelectorAll("[data-s]")].sort(
        (a, b) => (+a.dataset.s || 0) - (+b.dataset.s || 0),
      )
    : [];
}
function toonDia(terug) {
  stopTimer();
  stopLive();
  const sp = $("#speler");
  sp.innerHTML = "";
  const d = les.dias[spel.i];
  spel.st = teken(d, spel.i, "speel");
  sp.appendChild(spel.st);
  spelSchaal();
  const s = stappen();
  spel.stap = terug ? s.length : 0;
  s.forEach((e, k) => e.classList.toggle("v", k < spel.stap));
  if (d.minuten > 0) timerKnoppen();
  spel.st.querySelectorAll("[data-timer]").forEach((t) =>
    t.addEventListener("click", (ev) => {
      ev.stopPropagation();
      wisselTimer();
    }),
  );
  spel.st.querySelectorAll("[data-kies]").forEach((t) =>
    t.addEventListener("click", (ev) => {
      ev.stopPropagation();
      kiezerOpen();
    }),
  );
  if (LIVE_TYPES.includes(d.type)) startLive(spel.st, d);
  spel.rest = (d.minuten || 0) * 60;
  $("#notities").textContent = d.notities || "(geen notities)";
}
function verder() {
  if (liveVerder()) return;
  const s = stappen();
  if (spel.stap < s.length) {
    const g = s[spel.stap].dataset.g;
    do {
      s[spel.stap++].classList.add("v");
    } while (g && spel.stap < s.length && s[spel.stap].dataset.g === g);
    return;
  }
  if (spel.i < les.dias.length - 1) {
    spel.i++;
    toonDia();
  }
}
function vorige() {
  const s = stappen();
  if (spel.stap > 0) {
    const g = s[spel.stap - 1].dataset.g;
    do {
      s[--spel.stap].classList.remove("v");
    } while (g && spel.stap > 0 && s[spel.stap - 1].dataset.g === g);
    return;
  }
  if (spel.i > 0) {
    spel.i--;
    toonDia(true);
  }
}
/* play/pauze-knop op elke timer tijdens het presenteren (klikken op de timer of de toets T werkt ook) */
const TK_ICOON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
  pauze:
    '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>',
  opnieuw:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/></svg>',
};
function timerKnoppen() {
  if (!spel.st) return;
  spel.st.querySelectorAll("[data-timer]").forEach((t) => {
    if (t.querySelector(".tknop")) return;
    if (!t.querySelector(".getal")) {
      const g = h("span", "getal", t.textContent);
      t.textContent = "";
      t.appendChild(g);
    }
    const k = h("span", "tknop");
    k.innerHTML = TK_ICOON.play;
    k.title = "Start of pauze (toets T)";
    t.appendChild(k);
  });
}
function zetTijd() {
  if (!spel.st) return;
  spel.st.querySelectorAll("[data-timer]").forEach((t) => {
    const g = t.querySelector(".getal") || t;
    const kn = t.querySelector(".tknop");
    if (kn)
      kn.innerHTML = spel.timer
        ? TK_ICOON.pauze
        : spel.rest <= 0
          ? TK_ICOON.opnieuw
          : TK_ICOON.play;
    g.textContent = spel.rest > 0 ? fmt(spel.rest) : "Tijd is om";
    t.classList.toggle("klaar", spel.rest <= 0);
    const o = t.querySelector(".t24");
    if (o) o.textContent = "";
  });
}
function wisselTimer() {
  if (!les.dias[spel.i].minuten) return;
  if (spel.timer) {
    stopTimer();
    zetTijd();
    return;
  }
  if (spel.rest <= 0) spel.rest = les.dias[spel.i].minuten * 60;
  const eind = Date.now() + spel.rest * 1000;
  spel.timer = setInterval(() => {
    spel.rest = (eind - Date.now()) / 1000;
    if (spel.rest <= 0) {
      spel.rest = 0;
      stopTimer();
    }
    zetTijd();
  }, 250);
  zetTijd();
}
function stopTimer() {
  clearInterval(spel.timer);
  spel.timer = null;
}
setInterval(() => {
  document.querySelectorAll(".uurklok").forEach((k) => (k.textContent = klok()));
}, 5000);
$("#speler").addEventListener("click", (e) => {
  if (e.clientX < innerWidth * 0.2) vorige();
  else verder();
});
$("#bSpeel").onclick = spelStart;
document.addEventListener("keydown", (e) => {
  if (
    e.key === "?" &&
    !/TEXTAREA|INPUT/.test(e.target.tagName) &&
    !e.target.isContentEditable &&
    !spel.aan
  ) {
    $("#inst").hidden = !$("#inst").hidden;
    instToon();
    return;
  }
  if ($("#kiezer").classList.contains("aan")) {
    if (e.key === "Escape") kiezerDicht();
    else if ((e.key === " " || e.key === "Enter") && !/TEXTAREA|INPUT/.test(e.target.tagName)) {
      e.preventDefault();
      kies();
    }
    return;
  }
  if (!spel.aan && (e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) {
    const t = e.target;
    if (/TEXTAREA|INPUT/.test(t.tagName) || t.isContentEditable) return;
    e.preventDefault();
    ongedaan(e.key.toLowerCase() === "z" && !e.shiftKey);
    return;
  }
  if (!spel.aan) return;
  const k = e.key.toLowerCase();
  if (["arrowright", " ", "pagedown", "enter"].includes(k)) {
    e.preventDefault();
    verder();
  } else if (["arrowleft", "pageup", "backspace"].includes(k)) {
    e.preventDefault();
    vorige();
  } else if (k === "escape") spelStop();
  else if (k === "n") $("#notities").classList.toggle("aan");
  else if (k === "k") kiezerOpen();
  else if (k === "t") wisselTimer();
  else if (k === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }
});
document.addEventListener("fullscreenchange", () => {
  if (spel.aan) setTimeout(spelSchaal, 50);
});

/* ---------- naamkiezer (namen alleen op dit apparaat) ---------- */
const kz = { gehad: {} };
function klassen() {
  try {
    return JSON.parse(localStorage.getItem("vuurklas-klassen")) || {};
  } catch (_) {
    return {};
  }
}
function kiezerOpen() {
  $("#kiezer").classList.add("aan");
  kz.laatst = "";
  kiezerScherm();
}
function kiezerDicht() {
  $("#kiezer").classList.remove("aan");
}
function huidig() {
  const k = klassen(),
    n = localStorage.getItem("vuurklas-klas") || "";
  if (k[n]) return { n, l: k[n] };
  const e = Object.keys(k)[0];
  return e
    ? { n: e, l: k[e] }
    : { n: "", l: Array.from({ length: 28 }, (_, i) => "Leerling " + (i + 1)) };
}
function kiezerScherm() {
  $("#kiezer").classList.add("groot");
  const b = $("#kdoos");
  b.innerHTML = "";
  const k = klassen(),
    c = huidig();
  b.appendChild(h("div", "naam", kz.laatst || ""));
  const r = h("div", "rij");
  const kb = h("button", "hoofd", "Opnieuw");
  kb.title = "Spatie";
  kb.onclick = kies;
  r.appendChild(kb);
  if (Object.keys(k).length > 1) {
    const s = h("select");
    Object.keys(k).forEach((n) => {
      const o = h("option", "", n);
      o.selected = n === c.n;
      s.appendChild(o);
    });
    s.onchange = () => {
      localStorage.setItem("vuurklas-klas", s.value);
      kz.laatst = "";
      kiezerScherm();
    };
    r.appendChild(s);
  }
  const ni = h("button", "", "Namen invullen");
  ni.onclick = () => namenScherm(c);
  r.appendChild(ni);
  const dk = h("button", "", "Sluiten");
  dk.title = "Esc";
  dk.onclick = kiezerDicht;
  r.appendChild(dk);
  b.appendChild(r);
  if (!kz.laatst) kies();
}
function kies() {
  const c = huidig();
  const g = (kz.gehad[c.n] = kz.gehad[c.n] || []);
  let over = c.l.filter((n) => !g.includes(n));
  if (!over.length) {
    g.length = 0;
    over = c.l.slice();
  }
  const doel = over[Math.floor(Math.random() * over.length)];
  g.push(doel);
  kz.laatst = doel;
  const el = $("#kdoos .naam");
  if (!el) return;
  clearInterval(kz.iv);
  el.classList.remove("klaar");
  let n = 0;
  kz.iv = setInterval(() => {
    if (++n > 14) {
      clearInterval(kz.iv);
      el.textContent = doel;
      el.classList.add("klaar");
    } else el.textContent = c.l[Math.floor(Math.random() * c.l.length)];
  }, 70);
}
function namenScherm(c) {
  clearInterval(kz.iv);
  $("#kiezer").classList.remove("groot");
  const b = $("#kdoos");
  b.innerHTML = "";
  b.appendChild(h("h2", "", "Namen invullen"));
  b.appendChild(h("div", "klein", "Alleen op dit apparaat, in deze browser. Gaat nooit online."));
  const n = h("input");
  n.placeholder = "Naam klas, bijv. 3B1";
  n.value = c.n;
  b.appendChild(n);
  const t = h("textarea");
  t.placeholder = "Eén naam per regel";
  t.value = c.n ? c.l.join("\n") : "";
  b.appendChild(t);
  const r = h("div", "rij");
  r.style.marginTop = "10px";
  const ok = h("button", "hoofd", "Bewaren");
  ok.onclick = () => {
    const naam = n.value.trim() || "Mijn klas",
      l = t.value
        .split(/[\n,;\t]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (!l.length) return;
    const k = klassen();
    if (c.n && c.n !== naam) delete k[c.n];
    k[naam] = l;
    localStorage.setItem("vuurklas-klassen", JSON.stringify(k));
    localStorage.setItem("vuurklas-klas", naam);
    kiezerScherm();
  };
  r.appendChild(ok);
  if (c.n) {
    const w = h("button", "", "Klas wissen");
    w.onclick = () => {
      const k = klassen();
      delete k[c.n];
      localStorage.setItem("vuurklas-klassen", JSON.stringify(k));
      localStorage.removeItem("vuurklas-klas");
      kiezerScherm();
    };
    r.appendChild(w);
  }
  const tr = h("button", "", "Terug");
  tr.onclick = kiezerScherm;
  r.appendChild(tr);
  b.appendChild(r);
}
$("#kiezer").addEventListener("click", (e) => {
  if (e.target.id === "kiezer") kiezerDicht();
});

/* ---------- start ---------- */
(async () => {
  try {
    await DB.open();
    alle = await DB.alle();
  } catch (_) {
    DB.zet = async () => {};
    DB.weg = async () => {};
    alle = [];
  }
  const ing = document.getElementById("vuurklas-les");
  if (ing) {
    try {
      const j = JSON.parse(ing.textContent);
      const l = j.les || j;
      const oud = alle.find((x) => x.id === l.id);
      if (!oud || (l.gewijzigd || 0) > (oud.gewijzigd || 0)) {
        alle = alle.filter((x) => x.id !== l.id);
        alle.push(l);
        await DB.zet(l);
      }
      alle.sort((a, b) => b.gewijzigd - a.gewijzigd);
      les = alle.find((x) => x.id === l.id);
      sleepDrop();
      vulLessen();
      alles();
      return;
    } catch (_) {}
  }
  alle.sort((a, b) => b.gewijzigd - a.gewijzigd);
  les = alle[0];
  sleepDrop();
  if (!les) {
    les = nieuweLes();
    alle.push(les);
    await bewaar();
  }
  vulLessen();
  alles();
})();
