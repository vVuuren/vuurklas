/* Vuurklas verbinding. Standaard Cloudflare (vuurklas-server), Firebase als noodknop.
   Noodknop: in de maker onder Instellingen (alleen dit apparaat). Het bord zet &b=f in de QR-link, dan volgen de telefoons vanzelf. */
const VK_CF =
  (() => {
    try {
      return localStorage.getItem("vuurklas-cfurl");
    } catch (e) {}
  })() || "https://vuurklas.vanvuurenrenzo.workers.dev"; /* cfurl: alleen om te testen */
/* adres van de site voor QR en tekst: volgt de site waar je op zit (reserve-adres github.io blijft zo werken) */
const VK_SITE =
  typeof location !== "undefined" && location.host === "vvuuren.github.io"
    ? "vvuuren.github.io/vuurklas"
    : "vuurklas.pages.dev";
const VK_FB = "https://vuurklas-b9b6c-default-rtdb.europe-west1.firebasedatabase.app";
const VK_CF_AAN = true; /* aan zodra de Cloudflare-server online staat */
function vkReserve() {
  if (!VK_CF_AAN) return true;
  try {
    return (
      new URLSearchParams(location.search).get("b") === "f" ||
      localStorage.getItem("vuurklas-reserve") === "1"
    );
  } catch (e) {
    return false;
  }
}
let VKDB = vkReserve() ? VK_FB : VK_CF;
function vkCF() {
  return VKDB === VK_CF;
}
function vkB() {
  return vkCF() ? "" : "&b=f";
}
/* Live meeluisteren op een pad, cb(path,data) zoals Firebase. Geeft {stop(), zend(path,data)} terug. */
function vkLuister(pad, cb) {
  if (!vkCF()) {
    const es = new EventSource(VKDB + pad + ".json");
    es.addEventListener("put", (e) => {
      const v = JSON.parse(e.data);
      cb(v.path, v.data);
    });
    es.addEventListener("patch", (e) => {
      const v = JSON.parse(e.data);
      for (const k in v.data) cb(v.path.replace(/\/$/, "") + "/" + k, v.data[k]);
    });
    es.onerror = () => {};
    return {
      stop() {
        es.close();
      },
      zend() {
        return false;
      },
    };
  }
  let ws = null,
    dood = false,
    wacht = 1000,
    ping = null;
  const open = () => {
    if (dood) return;
    try {
      ws = new WebSocket(VKDB.replace(/^http/, "ws") + pad + ".json");
    } catch (e) {
      return setTimeout(open, wacht);
    }
    ws.onopen = () => {
      wacht = 1000;
      clearInterval(ping);
      ping = setInterval(() => {
        try {
          ws.send("ping");
        } catch (e) {}
      }, 45000);
    };
    ws.onmessage = (e) => {
      if (e.data === "pong") return;
      let v;
      try {
        v = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      cb(v.path, v.data);
    };
    ws.onclose = () => {
      clearInterval(ping);
      if (!dood) setTimeout(open, (wacht = Math.min(wacht * 2, 15000)));
    };
  };
  open();
  return {
    stop() {
      dood = true;
      clearInterval(ping);
      try {
        ws.close();
      } catch (e) {}
    },
    zend(path, data) {
      if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ op: "put", path, data }));
        return true;
      }
      return false;
    },
  };
}

/* Antwoorden vergelijken zonder het goede antwoord online te zetten: alleen een korte code (hash) gaat mee. */
function vkNorm(s) {
  s = String(s == null ? "" : s)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
  if (/^[\d.,\-\s€]+$/.test(s) && /\d/.test(s)) {
    let g = s.replace(/[^0-9,.\-]/g, "");
    if (g.includes(",")) g = g.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(g)) g = g.replace(/\./g, "");
    const n = parseFloat(g);
    if (!isNaN(n)) return "#" + n;
  }
  return s;
}
function vkHash(s) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
