// Leerlingpagina (doe.html): code invoeren, live-vraag tonen en antwoord versturen. Praat met de server via lib/db.js.
const m = document.getElementById("m");
let code = (new URLSearchParams(location.search).get("c") || "").toUpperCase(),
  es = null,
  st = null;
const opslag = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
};
function invoer(fout) {
  m.innerHTML =
    '<h1>Typ de code van het bord</h1><input id="c" maxlength="4" autocomplete="off" value="' +
    code +
    '"><button class="go" id="g">Meedoen</button>' +
    (fout ? '<p class="t">' + fout + "</p>" : "") +
    '<div class="anon">Je doet anoniem mee. Je naam wordt nergens opgeslagen.</div>';
  const c = document.getElementById("c");
  c.focus();
  document.getElementById("g").onclick = () => {
    code = c.value.trim().toUpperCase();
    start();
  };
  c.onkeydown = (e) => {
    if (e.key === "Enter") document.getElementById("g").click();
  };
}
const zoek = (b) =>
  fetch(b + "/kamers/" + code + "/status.json")
    .then((r) => r.json())
    .catch(() => undefined);
function start() {
  if (!/^[A-Z]{4}$/.test(code)) return invoer(code ? "Een code heeft 4 letters." : "");
  /* eerst de gewone server, staat de kamer daar niet dan de noodserver */
  zoek(VKDB).then(async (s) => {
    if (!s && vkCF()) {
      const f = await zoek(VK_FB);
      if (f) {
        VKDB = VK_FB;
        s = f;
      }
    }
    if (s === undefined) return invoer("Geen verbinding. Probeer het opnieuw.");
    if (!s) return invoer("Deze code bestaat niet (meer). Kijk nog eens op het bord.");
    history.replaceState(null, "", "?c=" + code + vkB());
    luister();
  });
}
function luister() {
  if (es) es.stop();
  es = vkLuister("/kamers/" + code + "/status", (p, d) => {
    if (p === "/") {
      st = d;
      toon();
    } else
      fetch(VKDB + "/kamers/" + code + "/status.json")
        .then((r) => r.json())
        .then((s) => {
          st = s;
          toon();
        });
  });
}
function getalVan(s) {
  s = String(s == null ? "" : s).replace(/[^0-9,.\-]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return parseFloat(s);
}
const GETALVAK =
  '<input id="gv" inputmode="decimal" autocomplete="off" placeholder="Je antwoord" style="text-transform:none;letter-spacing:0"><button class="go" id="gok">Versturen</button><p class="t" id="gf"></p>';
function naamEerst() {
  if (st && st.namen === "zelf") {
    const p = qspeler();
    if (!p.zelf) {
      naamForm(p, toon);
      return true;
    }
  }
  return false;
}
function toon() {
  if (st && st.type === "eiland") return eiland();
  if (st && st.type === "quiz") return quiz();
  if (st && st.type === "kraak") return kraak();
  if (st && DENKDOE[st.type]) return DENKDOE[st.type]();
  if (naamEerst()) return;
  if (st && st.type === "open") return open_();
  if (!st || st.vraag == null) {
    m.innerHTML = '<h1>Je bent binnen.</h1><p class="big">Wacht tot de vraag op het bord komt.</p>';
    return;
  }
  const k = "vk-" + code + "-" + st.vraag;
  if (opslag.get(k)) {
    m.innerHTML =
      '<h1>Je antwoord is verstuurd.</h1><p class="big">Kijk naar het bord.</p><p class="t">Wacht op de volgende vraag.</p>';
    return;
  }
  if (st.type === "reflectie") return reflectie(k);
  m.innerHTML =
    '<p class="t">' +
    (st.label || "Vraag " + (st.vraag + 1)) +
    "</p><h1>" +
    st.tekst +
    "</h1>" +
    st.opties.map((o, i) => '<button data-i="' + i + '">' + o + "</button>").join("") +
    (st.eigen
      ? '<p class="t" style="margin-top:18px">Of typ je eigen antwoord:</p><textarea id="eig" maxlength="80" rows="2" style="width:100%;font:22px Calibri,Carlito,Arial,sans-serif;padding:10px 14px;border:3px solid var(--ink);border-radius:12px"></textarea><button class="go" id="eigst">Versturen</button>'
      : "") +
    "" +
    (st.namen === "zelf" ? "" : '<div class="anon">Anoniem: niemand ziet wat jij kiest.</div>') +
    "";
  const es_ = document.getElementById("eigst");
  if (es_)
    es_.onclick = () => {
      const t = document.getElementById("eig").value.trim();
      if (!t) return;
      m.querySelectorAll("button").forEach((x) => (x.disabled = true));
      fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
        method: "POST",
        body: JSON.stringify({ v: st.vraag, a: -1, t: t.slice(0, 80) }),
      })
        .then((r) => {
          if (!r.ok) throw 0;
          opslag.set(k, "1");
          toon();
        })
        .catch(() => {
          m.querySelectorAll("button").forEach((x) => (x.disabled = false));
          alert("Versturen lukte niet. Probeer opnieuw.");
        });
    };
  m.querySelectorAll("button[data-i]").forEach(
    (b) =>
      (b.onclick = () => {
        m.querySelectorAll("button").forEach((x) => (x.disabled = true));
        fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
          method: "POST",
          body: JSON.stringify(
            Object.assign(
              { v: st.vraag, a: +b.dataset.i },
              st.namen === "zelf" ? { n: qspeler().n } : {},
            ),
          ),
        })
          .then((r) => {
            if (!r.ok) throw 0;
            opslag.set(k, "1");
            toon();
          })
          .catch(() => {
            m.querySelectorAll("button").forEach((x) => (x.disabled = false));
            alert("Versturen lukte niet. Probeer opnieuw.");
          });
      }),
  );
}
function reflectie(k) {
  const keus = st.items.map(() => -1);
  m.innerHTML =
    "<h1>" +
    st.tekst +
    "</h1>" +
    st.items
      .map(
        (d, i) =>
          '<div class="item">' +
          (i + 1) +
          ". " +
          d +
          '</div><div class="keus">' +
          st.opties
            .map((o, j) => '<button data-i="' + i + '" data-j="' + j + '">' + o + "</button>")
            .join("") +
          "</div>",
      )
      .join("") +
    '<button class="go" id="stuur" disabled>Versturen</button><div class="anon">Anoniem: niemand ziet wat jij kiest.</div>';
  const stuur = document.getElementById("stuur");
  m.querySelectorAll(".keus button").forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.dataset.i;
        keus[i] = +b.dataset.j;
        b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("aan", x === b));
        stuur.disabled = keus.includes(-1);
      }),
  );
  stuur.onclick = () => {
    stuur.disabled = true;
    fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
      method: "POST",
      body: JSON.stringify(
        Object.assign(
          { v: typeof st.vraag === "string" ? st.vraag : "r", a: keus },
          st.namen === "zelf" ? { n: qspeler().n } : {},
        ),
      ),
    })
      .then((r) => {
        if (!r.ok) throw 0;
        opslag.set(k, "1");
        toon();
      })
      .catch(() => {
        stuur.disabled = false;
        alert("Versturen lukte niet. Probeer opnieuw.");
      });
  };
}

/* ---------- 3D-eiland: telefoon als stuur ---------- */
const EZK = ["#1f5fbf", "#e8590c", "#2b8a3e", "#7048e8"],
  EZL = ["A", "B", "C", "D"],
  ER = 9.2;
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
  ],
  BN2 = [
    "Vos",
    "Uil",
    "Das",
    "Haas",
    "Otter",
    "Valk",
    "Lynx",
    "Panda",
    "Zebra",
    "Wolf",
    "Egel",
    "Beer",
    "Mus",
    "Walvis",
    "Raaf",
    "Mol",
  ];
const EKL = [
  "#1f5fbf",
  "#e8590c",
  "#2b8a3e",
  "#7048e8",
  "#c2255c",
  "#0c8599",
  "#f08c00",
  "#5c940d",
  "#862e9c",
  "#364fc7",
  "#d9480f",
  "#087f5b",
];
let ik = null,
  elus = null,
  doelX = 0,
  doelZ = 0,
  laatst = 0,
  hart = 0,
  vorigE = 0;
function mijZone() {
  return (ik.x < 0 ? 0 : 1) + (ik.z < 0 ? 0 : 2);
}
function stuur() {
  const b = { n: ik.n, k: ik.k, x: +ik.x.toFixed(2), z: +ik.z.toFixed(2) };
  laatst = performance.now();
  /* via de open verbinding is goedkoper dan een los verzoek */
  if (es && es.zend("/spelers/" + ik.id, b)) return;
  fetch(VKDB + "/kamers/" + code + "/spelers/" + ik.id + ".json", {
    method: "PUT",
    body: JSON.stringify(b),
  }).catch(() => {});
}
function eiland() {
  if (!ik) {
    const kk = "vk-ik-" + code;
    try {
      ik = JSON.parse(sessionStorage.getItem(kk));
    } catch (e) {}
    if (!ik) {
      const a = Math.random() * Math.PI * 2,
        r = Math.random() * 5;
      ik = {
        id: "s" + Math.random().toString(36).slice(2, 10),
        n:
          BN1[Math.floor(Math.random() * BN1.length)] +
          " " +
          BN2[Math.floor(Math.random() * BN2.length)],
        k: EKL[Math.floor(Math.random() * EKL.length)],
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
      };
    }
    try {
      sessionStorage.setItem(kk, JSON.stringify(ik));
    } catch (e) {}
    doelX = ik.x;
    doelZ = ik.z;
    stuur();
    addEventListener("pagehide", () => {
      try {
        fetch(VKDB + "/kamers/" + code + "/spelers/" + ik.id + ".json", {
          method: "DELETE",
          keepalive: true,
        });
      } catch (e) {}
    });
  }
  let tekst = "";
  if (st.fase === "lobby")
    tekst =
      '<p class="melding">Je staat op het eiland.</p><p class="t">Tik of sleep op het eiland om te lopen. Wacht op de eerste vraag.</p>';
  else if (st.fase === "vraag")
    tekst =
      '<p class="t">' +
      (st.label || "") +
      '</p><h1 style="font-size:24px;margin:0 0 6px">' +
      st.tekst +
      "</h1>" +
      st.opties
        .map(
          (o, k) =>
            '<div class="eo"><b style="background:' +
            EZK[k] +
            '">' +
            EZL[k] +
            "</b>" +
            o +
            "</div>",
        )
        .join("");
  else if (st.fase === "uitslag") {
    const goed = mijZone() === st.goed;
    tekst =
      '<p class="melding" style="color:' +
      (goed ? "#2b8a3e" : "#e8590c") +
      '">' +
      (goed ? "Goed!" : "Helaas.") +
      " Het juiste antwoord was " +
      EZL[st.goed] +
      ": " +
      st.opties[st.goed] +
      '</p><p class="t">Kijk naar het bord. Wacht op de volgende vraag.</p>';
  } else tekst = '<p class="melding">Klaar! Kijk naar het bord.</p>';
  m.innerHTML =
    '<div class="wie"><i style="background:' +
    ik.k +
    '"></i>Jij bent ' +
    ik.n +
    "</div>" +
    tekst +
    '<canvas id="kaart" width="600" height="600"></canvas><div class="anon">Anoniem: je schuilnaam is willekeurig. Niemand weet wie jij bent.</div>';
  const cv = document.getElementById("kaart");
  const zet = (e) => {
    const r = cv.getBoundingClientRect();
    let x = (((e.clientX - r.left) / r.width) * 2 - 1) * 10,
      z = (((e.clientY - r.top) / r.height) * 2 - 1) * 10;
    const d = Math.hypot(x, z);
    if (d > ER) {
      x *= ER / d;
      z *= ER / d;
    }
    doelX = x;
    doelZ = z;
  };
  let neer = false;
  cv.onpointerdown = (e) => {
    neer = true;
    cv.setPointerCapture(e.pointerId);
    zet(e);
  };
  cv.onpointermove = (e) => {
    if (neer) zet(e);
  };
  cv.onpointerup = cv.onpointercancel = () => {
    neer = false;
  };
  if (!elus) {
    vorigE = performance.now();
    elus = true;
    requestAnimationFrame(estap);
  }
}
function estap(nu) {
  const dt = Math.min(0.05, (nu - vorigE) / 1000);
  vorigE = nu;
  const dx = doelX - ik.x,
    dz = doelZ - ik.z,
    d = Math.hypot(dx, dz);
  let bewoog = false;
  if (d > 0.03) {
    const s = Math.min(d, 5 * dt);
    ik.x += (dx / d) * s;
    ik.z += (dz / d) * s;
    bewoog = true;
  }
  if ((bewoog && nu - laatst > (vkCF() ? 200 : 120)) || nu - laatst > 8000) {
    stuur();
    try {
      sessionStorage.setItem("vk-ik-" + code, JSON.stringify(ik));
    } catch (e) {}
  }
  const cv = document.getElementById("kaart");
  if (cv) {
    const g = cv.getContext("2d"),
      W = 600,
      c = 300,
      k = 300 / 10;
    g.clearRect(0, 0, W, W);
    const A = [
      [Math.PI, 1.5 * Math.PI],
      [1.5 * Math.PI, 2 * Math.PI],
      [0.5 * Math.PI, Math.PI],
      [0, 0.5 * Math.PI],
    ];
    const goed = st && st.fase === "uitslag" ? st.goed : -1;
    A.forEach(([a0, a1], z) => {
      g.beginPath();
      g.moveTo(c, c);
      g.arc(c, c, ER * k + 12, a0, a1);
      g.closePath();
      g.fillStyle = EZK[z];
      g.globalAlpha = goed < 0 ? 0.28 : z === goed ? 0.6 : 0.1;
      g.fill();
      g.globalAlpha = 1;
      const [mx, mz] = [(z % 2 ? 1 : -1) * 4.3, (z < 2 ? -1 : 1) * 4.3];
      g.fillStyle = EZK[z];
      g.font = "bold 80px Calibri,Arial";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.globalAlpha = 0.7;
      g.fillText(EZL[z], c + mx * k * 1.2, c + mz * k * 1.2);
      g.globalAlpha = 1;
    });
    g.strokeStyle = "#fff";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(c, c - ER * k - 12);
    g.lineTo(c, c + ER * k + 12);
    g.moveTo(c - ER * k - 12, c);
    g.lineTo(c + ER * k + 12, c);
    g.stroke();
    g.beginPath();
    g.arc(c + doelX * k, c + doelZ * k, 10, 0, 7);
    g.strokeStyle = ik.k;
    g.lineWidth = 3;
    g.stroke();
    g.beginPath();
    g.arc(c + ik.x * k, c + ik.z * k, 24, 0, 7);
    g.fillStyle = ik.k;
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = "#fff";
    g.stroke();
  }
  requestAnimationFrame(estap);
}
/* ---------- quiz (tegen elkaar) ---------- */
const VIES =
  /kanker|tering|tyfus|hoer|kut|lul|homo|mongool|debiel|flikker|neuk|fuck|bitch|kech|nigg|n[i1]k|sukkel|pik|piemel|tiet|sex|seks|hitler|nazi/i;
let qik = null,
  qt0 = 0,
  qvraag = null;
function qspeler() {
  const kk = "vk-ik-" + code;
  if (!qik) {
    try {
      qik = JSON.parse(sessionStorage.getItem(kk));
    } catch (e) {}
  }
  if (!qik) {
    qik = {
      id: "s" + Math.random().toString(36).slice(2, 10),
      n:
        BN1[Math.floor(Math.random() * BN1.length)] +
        " " +
        BN2[Math.floor(Math.random() * BN2.length)],
      k: EKL[Math.floor(Math.random() * EKL.length)],
      x: 0,
      z: 0,
    };
  }
  try {
    sessionStorage.setItem(kk, JSON.stringify(qik));
  } catch (e) {}
  return qik;
}
function qmeld() {
  fetch(VKDB + "/kamers/" + code + "/spelers/" + qik.id + ".json", {
    method: "PUT",
    body: JSON.stringify({ n: qik.n, k: qik.k }),
  }).catch(() => {});
}
function naamForm(p, verder) {
  if (document.getElementById("nm")) return;
  m.innerHTML =
    '<h1>Typ je naam</h1><p class="t">Alleen je voornaam of een bijnaam. Geen achternaam.</p><input id="nm" maxlength="16" autocomplete="off" style="text-transform:none;letter-spacing:0;font-size:30px"><button class="go" id="ok">Verder</button><p class="t" id="f"></p>';
  const nm = document.getElementById("nm");
  nm.focus();
  document.getElementById("ok").onclick = () => {
    const n = nm.value.replace(/\s+/g, " ").trim();
    if (n.length < 2) {
      document.getElementById("f").textContent = "Typ minstens 2 letters.";
      return;
    }
    if (VIES.test(n)) {
      document.getElementById("f").textContent = "Kies een andere naam.";
      return;
    }
    p.n = n;
    p.zelf = 1;
    try {
      sessionStorage.setItem("vk-ik-" + code, JSON.stringify(p));
    } catch (e) {}
    qmeld();
    verder();
  };
  nm.onkeydown = (e) => {
    if (e.key === "Enter") document.getElementById("ok").click();
  };
}
function quiz() {
  const p = qspeler();
  if (st.namen === "zelf" && !p.zelf) {
    naamForm(p, quiz);
    return;
  }
  if (0) {
    m.innerHTML =
      '<h1>Kies een naam</h1><p class="t">Alleen je voornaam of een bijnaam. Geen achternaam.</p><input id="nm" maxlength="16" autocomplete="off" style="text-transform:none;letter-spacing:0;font-size:30px"><button class="go" id="ok">Meedoen</button><p class="t" id="f"></p>';
    const nm = document.getElementById("nm");
    nm.focus();
    document.getElementById("ok").onclick = () => {
      const n = nm.value.replace(/\s+/g, " ").trim();
      if (n.length < 2) {
        document.getElementById("f").textContent = "Typ minstens 2 letters.";
        return;
      }
      if (VIES.test(n)) {
        document.getElementById("f").textContent = "Kies een andere naam.";
        return;
      }
      p.n = n;
      p.zelf = 1;
      try {
        sessionStorage.setItem("vk-ik-" + code, JSON.stringify(p));
      } catch (e) {}
      qmeld();
      quiz();
    };
    nm.onkeydown = (e) => {
      if (e.key === "Enter") document.getElementById("ok").click();
    };
    return;
  }
  if (!p.gemeld || st.fase === "lobby") {
    p.gemeld = 1;
    qmeld();
  }
  const wie = '<div class="wie"><i style="background:' + p.k + '"></i>' + p.n + "</div>";
  const mijn = st.punten && st.punten[p.id];
  if (st.fase === "lobby") {
    m.innerHTML = wie + '<h1>Je doet mee!</h1><p class="big">Wacht tot de quiz begint.</p>';
    return;
  }
  if (st.fase === "vraag") {
    const k = "vk-" + code + "-" + st.vraag;
    if (qvraag !== st.vraag) {
      qvraag = st.vraag;
      qt0 = performance.now();
    }
    if (opslag.get(k) != null) {
      m.innerHTML = wie + '<h1>Antwoord verstuurd.</h1><p class="big">Kijk naar het bord.</p>';
      return;
    }
    if (st.soort === "getal") {
      m.innerHTML =
        wie +
        '<p class="t">Vraag ' +
        (st.nr + 1) +
        " van " +
        st.aantal +
        '</p><h1 style="font-size:26px">' +
        st.tekst +
        "</h1>" +
        GETALVAK;
      const gv = document.getElementById("gv");
      gv.focus();
      document.getElementById("gok").onclick = () => {
        const a = getalVan(gv.value);
        if (isNaN(a)) {
          document.getElementById("gf").textContent = "Typ een getal.";
          return;
        }
        const ms = Math.round(performance.now() - qt0);
        document.getElementById("gok").disabled = true;
        fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
          method: "POST",
          body: JSON.stringify({ v: st.vraag, a, id: p.id, ms }),
        })
          .then((r) => {
            if (!r.ok) throw 0;
            opslag.set(k, String(a));
            toon();
          })
          .catch(() => {
            document.getElementById("gok").disabled = false;
            alert("Versturen lukte niet. Probeer opnieuw.");
          });
      };
      gv.onkeydown = (e) => {
        if (e.key === "Enter") document.getElementById("gok").click();
      };
      return;
    }
    m.innerHTML =
      wie +
      '<p class="t">Vraag ' +
      (st.nr + 1) +
      " van " +
      st.aantal +
      '</p><h1 style="font-size:26px">' +
      st.tekst +
      "</h1>" +
      st.opties
        .map(
          (o, i) =>
            '<button data-i="' +
            i +
            '" style="background:' +
            EZK[i] +
            ';color:#fff"><b>' +
            EZL[i] +
            "</b>&nbsp; " +
            o +
            "</button>",
        )
        .join("");
    m.querySelectorAll("button[data-i]").forEach(
      (b) =>
        (b.onclick = () => {
          const ms = Math.round(performance.now() - qt0);
          m.querySelectorAll("button").forEach((x) => (x.disabled = true));
          const a = +b.dataset.i;
          fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
            method: "POST",
            body: JSON.stringify({ v: st.vraag, a: st.optI ? st.optI[a] : a, i: a, id: p.id, ms }),
          })
            .then((r) => {
              if (!r.ok) throw 0;
              opslag.set(k, String(a));
              toon();
            })
            .catch(() => {
              m.querySelectorAll("button").forEach((x) => (x.disabled = false));
              alert("Versturen lukte niet. Probeer opnieuw.");
            });
        }),
    );
    return;
  }
  if (st.fase === "uitslag") {
    const k = "vk-" + code + "-" + st.vraag,
      mijnA = opslag.get(k);
    const goed =
      mijnA != null &&
      (st.soort === "getal"
        ? Math.abs(+mijnA - st.antwoord) <= (st.marge || 0) + 1e-9
        : +mijnA === st.goed);
    m.innerHTML =
      wie +
      '<p class="melding" style="color:' +
      (goed ? "#2b8a3e" : "#e8590c") +
      '">' +
      (mijnA == null ? "Te laat!" : goed ? "Goed!" : "Helaas.") +
      '</p><p class="big">Goed antwoord: ' +
      (st.soort === "getal"
        ? String(st.antwoord).replace(".", ",")
        : EZL[st.goed] + ". " + st.opties[st.goed]) +
      "</p>" +
      (st.uitleg ? '<p class="t">' + st.uitleg + "</p>" : "") +
      (st.modus === "toren"
        ? (goed ? '<p class="big">Jij legde een blok op de toren!</p>' : "") +
          '<p class="t">Toren: ' +
          st.blokken +
          " van " +
          st.doel +
          " blokken</p>"
        : mijn
          ? '<p class="big">' + mijn.p + " punten · plek " + mijn.r + "</p>"
          : "");
    return;
  }
  if (st.modus === "toren") {
    m.innerHTML =
      wie +
      "<h1>" +
      (st.gehaald ? "Gehaald!" : "Bijna!") +
      '</h1><p class="big">De klas bouwde ' +
      st.blokken +
      " blokken.</p>";
    return;
  }
  m.innerHTML =
    wie +
    "<h1>Klaar!</h1>" +
    (mijn
      ? '<p class="big">Jij werd ' + mijn.r + "e met " + mijn.p + " punten.</p>"
      : '<p class="big">Kijk naar het bord.</p>');
}
/* ---------- codekraker (eigen tempo) ---------- */
function kraak() {
  const p = qspeler();
  if (st.namen === "zelf" && !p.zelf) {
    naamForm(p, kraak);
    return;
  }
  if (!p.gemeld || st.fase === "lobby") {
    p.gemeld = 1;
    qmeld();
  }
  const wie = '<div class="wie"><i style="background:' + p.k + '"></i>' + p.n + "</div>";
  const kk = "vk-kraak-" + code + "-" + st.vraag;
  let goed = [];
  try {
    goed = JSON.parse(opslag.get(kk)) || [];
  } catch (e) {}
  const vakjes = () =>
    '<div style="display:flex;gap:8px;margin:10px 0 18px">' +
    st.vragen
      .map(
        (q, i) =>
          '<b style="flex:1;height:58px;border-radius:10px;background:' +
          (goed.includes(i) ? "#2b8a3e" : "var(--ink)") +
          ';color:#fff;font-size:34px;display:flex;align-items:center;justify-content:center">' +
          (goed.includes(i) ? st.code[i] : "?") +
          "</b>",
      )
      .join("") +
    "</div>";
  if (st.fase === "lobby") {
    m.innerHTML = wie + '<h1>Je doet mee!</h1><p class="big">Wacht tot het spel begint.</p>';
    return;
  }
  if (st.fase === "einde") {
    const mijn = st.punten && st.punten[p.id];
    m.innerHTML =
      wie +
      vakjes() +
      "<h1>" +
      (mijn && mijn.klaar ? "Gekraakt! Je werd " + mijn.r + "e." : "Tijd is om.") +
      '</h1><p class="big">De code was ' +
      st.code +
      ".</p>";
    return;
  }
  const open = st.vragen.map((q, i) => i).filter((i) => !goed.includes(i));
  if (!open.length) {
    m.innerHTML =
      wie +
      vakjes() +
      '<h1>Gekraakt!</h1><p class="big">De code is ' +
      st.code +
      ". Kijk naar het bord.</p>";
    return;
  }
  const i = open[0],
    q = st.vragen[i];
  const raak = () => {
    goed.push(i);
    opslag.set(kk, JSON.stringify(goed));
    const klaar = goed.length === st.vragen.length;
    fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
      method: "POST",
      body: JSON.stringify(
        Object.assign({ v: st.vraag, id: p.id, k: i }, klaar ? { klaar: 1, t: Date.now() } : {}),
      ),
    }).catch(() => {});
    kraak();
  };
  if (q.getal != null) {
    m.innerHTML =
      wie +
      vakjes() +
      '<p class="t">Vraag ' +
      (i + 1) +
      " van " +
      st.vragen.length +
      '</p><h1 style="font-size:26px">' +
      q.t +
      "</h1>" +
      GETALVAK;
    const gv = document.getElementById("gv");
    gv.focus();
    document.getElementById("gok").onclick = () => {
      const a = getalVan(gv.value);
      if (isNaN(a)) {
        document.getElementById("gf").textContent = "Typ een getal.";
        return;
      }
      if (Math.abs(a - q.getal) <= (q.marge || 0) + 1e-9) raak();
      else {
        document.getElementById("gf").textContent = "Nog niet goed. Reken het nog eens na.";
        gv.select();
      }
    };
    gv.onkeydown = (e) => {
      if (e.key === "Enter") document.getElementById("gok").click();
    };
    return;
  }
  m.innerHTML =
    wie +
    vakjes() +
    '<p class="t">Vraag ' +
    (i + 1) +
    " van " +
    st.vragen.length +
    '</p><h1 style="font-size:26px">' +
    q.t +
    "</h1>" +
    q.o
      .map((o, j) => '<button data-j="' + j + '"><b>' + EZL[j] + "</b>&nbsp; " + o + "</button>")
      .join("") +
    '<p class="t" id="fb"></p>';
  m.querySelectorAll("button[data-j]").forEach(
    (b) =>
      (b.onclick = () => {
        const j = +b.dataset.j;
        if (j !== q.g) {
          b.disabled = true;
          b.style.background = "#fde2d6";
          document.getElementById("fb").textContent = "Nog niet goed. Probeer een ander antwoord.";
          return;
        }
        goed.push(i);
        opslag.set(kk, JSON.stringify(goed));
        const klaar = goed.length === st.vragen.length;
        fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
          method: "POST",
          body: JSON.stringify(
            Object.assign(
              { v: st.vraag, id: p.id, k: i },
              klaar ? { klaar: 1, t: Date.now() } : {},
            ),
          ),
        }).catch(() => {});
        kraak();
      }),
  );
}
/* ---------- open vraag (woordwolk) ---------- */
function open_() {
  const k = "vk-" + code + "-" + st.vraag;
  if (opslag.get(k)) {
    m.innerHTML = '<h1>Verstuurd.</h1><p class="big">Kijk naar het bord.</p>';
    return;
  }
  if (document.getElementById("ow")) return;
  m.innerHTML =
    "<h1>" +
    st.tekst +
    '</h1><input id="ow" maxlength="30" autocomplete="off" style="text-transform:none;letter-spacing:0;font-size:28px"><button class="go" id="ok">Versturen</button><p class="t" id="of"></p>' +
    (st.namen === "zelf" ? "" : '<div class="anon">Anoniem: niemand ziet wat jij typt.</div>');
  const ow = document.getElementById("ow");
  ow.focus();
  document.getElementById("ok").onclick = () => {
    const t = ow.value.replace(/\s+/g, " ").trim();
    if (!t) return;
    if (VIES.test(t)) {
      document.getElementById("of").textContent = "Kies andere woorden.";
      return;
    }
    document.getElementById("ok").disabled = true;
    fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
      method: "POST",
      body: JSON.stringify(
        Object.assign({ v: st.vraag, t }, st.namen === "zelf" ? { n: qspeler().n } : {}),
      ),
    })
      .then((r) => {
        if (!r.ok) throw 0;
        opslag.set(k, "1");
        toon();
      })
      .catch(() => {
        document.getElementById("ok").disabled = false;
        alert("Versturen lukte niet. Probeer opnieuw.");
      });
  };
  ow.onkeydown = (e) => {
    if (e.key === "Enter") document.getElementById("ok").click();
  };
}
start();
