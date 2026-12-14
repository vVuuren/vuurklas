// Leerlingpagina voor de denkspellen: samen puzzel, meningslijn en ordenen.
// Leerlingen zien en doen hier iets op hun eigen scherm. Het bord laat het geheel zien.
const DENKDOE = {};

function denkPost(v, body) {
  return fetch(VKDB + "/kamers/" + code + "/antwoorden.json", {
    method: "POST",
    body: JSON.stringify(Object.assign({ v, id: qspeler().id }, body)),
  }).then((r) => {
    if (!r.ok) throw 0;
    return r;
  });
}
function denkLijst(v) {
  const u =
    VKDB +
    "/kamers/" +
    code +
    "/antwoorden.json?orderBy=%22v%22&equalTo=" +
    encodeURIComponent(JSON.stringify(v));
  return fetch(u)
    .then((r) =>
      r.ok ? r.json() : fetch(VKDB + "/kamers/" + code + "/antwoorden.json").then((x) => x.json()),
    )
    .then((o) => o || {})
    .catch(() => ({}));
}
function denkKlaar(tekst, sub) {
  m.innerHTML =
    '<div class="gelukt"><h1>' +
    tekst +
    '</h1><p class="big">' +
    (sub || "Kijk naar het bord.") +
    "</p></div>";
}

/* ---------- samen puzzel ---------- */
DENKDOE.puzzel = function () {
  const k = "vk-" + code + "-" + st.vraag;
  if (st.opgelost) {
    denkKlaar("Opgelost!", "Jullie vonden het samen. Kijk naar het bord.");
    return;
  }
  if (document.getElementById("pa")) return;
  m.innerHTML =
    "<h1>" +
    st.tekst +
    '</h1><div class="aanw"><div class="aanw-k">Jouw aanwijzing</div><div class="aanw-t" id="at">Even wachten...</div></div>' +
    '<p class="t">Alleen jij ziet deze aanwijzing. Praat met de anderen en los het samen op.</p>' +
    '<input id="pa" autocomplete="off" placeholder="Jullie antwoord" style="text-transform:none;letter-spacing:0;font-size:28px"><button class="go" id="pok">Controleer</button><p class="melding" id="pf"></p>';
  const wie = qspeler().id;
  const vindIk = (n) =>
    denkLijst(st.vraag + "j").then((o) => {
      const sl = Object.keys(o).sort();
      const i = sl.findIndex((x) => o[x].id === wie);
      if (i >= 0) {
        const t = document.getElementById("at");
        if (t) t.textContent = st.aanw[i % st.aanw.length];
      } else if (n < 12) setTimeout(() => vindIk(n + 1), 1000);
    });
  (opslag.get(k + "-j-" + wie)
    ? Promise.resolve()
    : denkPost(st.vraag + "j", { j: 1 }).then(() => opslag.set(k + "-j-" + wie, "1"))
  )
    .then(() => vindIk(0))
    .catch(() => {
      document.getElementById("at").textContent = "Geen verbinding. Ververs de pagina.";
    });
  const pa = document.getElementById("pa");
  const ok = document.getElementById("pok");
  ok.onclick = () => {
    const t = pa.value.trim();
    if (!t) return;
    const h = vkHash(vkNorm(t));
    ok.disabled = true;
    denkPost(st.vraag + "g", { h })
      .then(() => {
        ok.disabled = false;
        if (h === st.hash) denkKlaar("Goed!", "Dat is het antwoord. Kijk naar het bord.");
        else {
          const f = document.getElementById("pf");
          f.textContent = "Nog niet. Praat met de anderen en probeer opnieuw.";
          pa.classList.remove("shake");
          void pa.offsetWidth;
          pa.classList.add("shake");
          pa.select();
        }
      })
      .catch(() => {
        ok.disabled = false;
        alert("Versturen lukte niet. Probeer opnieuw.");
      });
  };
  pa.onkeydown = (e) => {
    if (e.key === "Enter") ok.click();
  };
};

/* ---------- meningslijn ---------- */
DENKDOE.lijn = function () {
  const ronde = st.ronde || 1;
  const k = "vk-" + code + "-" + st.vraag + "-r" + ronde;
  if (opslag.get(k)) {
    denkKlaar(
      "Verstuurd.",
      ronde === 2
        ? "Kijk naar het bord: is de klas opgeschoven?"
        : "Kijk naar het bord. Daarna praten jullie erover.",
    );
    return;
  }
  const bestaand = document.getElementById("sl");
  if (bestaand && bestaand.dataset.ronde === String(ronde)) return;
  const eerder = opslag.get("vk-" + code + "-" + st.vraag + "-r1w");
  const start = ronde === 2 && eerder != null ? +eerder : 50;
  m.innerHTML =
    (ronde === 2 ? '<p class="t">Na het gesprek: wat vind je nu?</p>' : "") +
    "<h1>" +
    st.tekst +
    '</h1><div class="lijn-uiteinden"><span>' +
    (st.links || "") +
    "</span><span>" +
    (st.rechts || "") +
    '</span></div><input type="range" id="sl" min="0" max="100" value="' +
    start +
    '" data-ronde="' +
    ronde +
    '"><button class="go" id="sok">Stuur mijn mening</button>';
  const sl = document.getElementById("sl");
  document.getElementById("sok").onclick = () => {
    const a = +sl.value;
    document.getElementById("sok").disabled = true;
    denkPost(st.vraag + "r" + ronde, { a })
      .then(() => {
        opslag.set(k, "1");
        if (ronde === 1) opslag.set("vk-" + code + "-" + st.vraag + "-r1w", String(a));
        toon();
      })
      .catch(() => {
        document.getElementById("sok").disabled = false;
        alert("Versturen lukte niet. Probeer opnieuw.");
      });
  };
};

/* ---------- ordenen ---------- */
let ordSt = null;
DENKDOE.orden = function () {
  const k = "vk-" + code + "-" + st.vraag + "-o";
  if (opslag.get(k)) {
    denkKlaar("Ingeleverd.", "Kijk naar het bord.");
    return;
  }
  if (!ordSt || ordSt.vraag !== st.vraag)
    ordSt = { vraag: st.vraag, order: st.items.map((_, i) => i) };
  else if (document.getElementById("ol")) return;
  const teken = () => {
    const ol = document.getElementById("ol");
    ol.innerHTML = "";
    ordSt.order.forEach((idx, pos) => {
      const r = document.createElement("div");
      r.className = "ord-kaart";
      r.innerHTML = '<div class="ord-n">' + (pos + 1) + '</div><div class="ord-t"></div>';
      r.querySelector(".ord-t").textContent = st.items[idx];
      [
        ["&uarr;", -1, "Omhoog"],
        ["&darr;", 1, "Omlaag"],
      ].forEach(([t, d, lab]) => {
        const b = document.createElement("button");
        b.className = "ord-b";
        b.innerHTML = t;
        b.setAttribute("aria-label", lab);
        b.disabled = pos + d < 0 || pos + d >= ordSt.order.length;
        b.onclick = () => {
          const o = ordSt.order;
          [o[pos], o[pos + d]] = [o[pos + d], o[pos]];
          teken();
        };
        r.appendChild(b);
      });
      ol.appendChild(r);
    });
  };
  m.innerHTML =
    "<h1>" +
    st.tekst +
    '</h1><div id="ol"></div><button class="go" id="ook">Klaar, inleveren</button>';
  teken();
  document.getElementById("ook").onclick = () => {
    document.getElementById("ook").disabled = true;
    denkPost(st.vraag, { o: ordSt.order })
      .then(() => {
        opslag.set(k, "1");
        toon();
      })
      .catch(() => {
        document.getElementById("ook").disabled = false;
        alert("Versturen lukte niet. Probeer opnieuw.");
      });
  };
};

/* ---------- beste uitleg ---------- */
DENKDOE.beste = function () {
  const k = "vk-" + code + "-" + st.vraag;
  const wie = qspeler().id;
  if (st.fase === "wacht") {
    denkKlaar("Je bent binnen.", "Wacht tot het schrijven begint op het bord.");
    return;
  }
  if (st.fase === "schrijf") {
    if (opslag.get(k + "-u")) {
      denkKlaar("Verstuurd.", "Wacht tot de stemronde begint op het bord.");
      return;
    }
    if (document.getElementById("uu")) return;
    m.innerHTML =
      "<h1>" +
      st.tekst +
      '</h1><textarea id="uu" maxlength="' +
      (st.max || 140) +
      '" rows="4" placeholder="Schrijf hier je uitleg"></textarea><p class="t" id="ut"></p><button class="go" id="uok">Versturen</button><div class="anon">Anoniem: niemand ziet dat het van jou is.</div>';
    const uu = document.getElementById("uu");
    const ut = document.getElementById("ut");
    const tel = () => (ut.textContent = uu.value.length + " van " + (st.max || 140) + " tekens");
    tel();
    uu.oninput = tel;
    document.getElementById("uok").onclick = () => {
      const t = uu.value.replace(/\s+/g, " ").trim();
      if (t.length < 5) {
        ut.textContent = "Schrijf iets meer.";
        return;
      }
      if (VIES.test(t)) {
        ut.textContent = "Kies andere woorden.";
        return;
      }
      document.getElementById("uok").disabled = true;
      denkPost(st.vraag + "u", { t })
        .then(() => {
          opslag.set(k + "-u", "1");
          toon();
        })
        .catch(() => {
          document.getElementById("uok").disabled = false;
          alert("Versturen lukte niet. Probeer opnieuw.");
        });
    };
    return;
  }
  const kaarten = (st.kaarten || []).filter((c) => !c.x);
  if (st.fase === "uitslag") {
    const eigen = (st.kaarten || []).find((c) => c.a === wie);
    const n = eigen && st.uit ? st.uit[eigen.i] || 0 : null;
    denkKlaar(
      "Kijk naar het bord.",
      n == null
        ? "De klas koos de duidelijkste uitleg."
        : "Jouw uitleg kreeg " + n + " stem" + (n === 1 ? "" : "men") + ".",
    );
    return;
  }
  if (opslag.get(k + "-s")) {
    denkKlaar("Gestemd.", "Kijk naar het bord.");
    return;
  }
  if (document.getElementById("ukl")) return;
  m.innerHTML =
    '<h1>Welke uitleg is het duidelijkst?</h1><p class="t">' +
    st.tekst +
    '</p><div id="ukl"></div>';
  const ukl = document.getElementById("ukl");
  kaarten.forEach((c) => {
    const b = document.createElement("button");
    b.className = "uk";
    const l = document.createElement("b");
    l.textContent = String.fromCharCode(65 + (st.kaarten || []).indexOf(c));
    const t = document.createElement("span");
    t.textContent = c.a === wie ? "Jouw uitleg (hier stem je niet op): " + c.t : c.t;
    b.appendChild(l);
    b.appendChild(t);
    if (c.a === wie) b.disabled = true;
    b.onclick = () => {
      [...ukl.children].forEach((x) => (x.disabled = true));
      b.classList.add("aan");
      denkPost(st.vraag + "s", { k: c.i })
        .then(() => {
          opslag.set(k + "-s", "1");
          setTimeout(toon, 350);
        })
        .catch(() => {
          [...ukl.children].forEach((x) => (x.disabled = false));
          b.classList.remove("aan");
          alert("Stemmen lukte niet. Probeer opnieuw.");
        });
    };
    ukl.appendChild(b);
  });
};
