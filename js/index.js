// Startpagina (index.html): inklapbare handleiding en de links voor feedback en steun.
/* handleiding inklapbaar: Presenteren en Een les maken staan open, de rest klap je uit */
(function () {
  const bl = [...document.querySelectorAll(".handleiding .blok")];
  bl.forEach((b) => {
    const h = b.firstElementChild;
    if (!h || h.tagName !== "H3") return;
    b.classList.add("klap");
    if (!["h-presenteren", "h-maken"].includes(b.id)) b.classList.add("dicht");
    h.addEventListener("click", () => b.classList.toggle("dicht"));
  });
  const open = () => {
    const t = document.getElementById(location.hash.slice(1));
    if (t && t.classList.contains("klap")) {
      t.classList.remove("dicht");
      setTimeout(() => t.scrollIntoView(), 30);
    }
  };
  addEventListener("hashchange", open);
  document.querySelectorAll(".toc a").forEach((a) =>
    a.addEventListener("click", () => {
      const t = document.querySelector(a.getAttribute("href"));
      if (t) t.classList.remove("dicht");
    }),
  );
  open();
})();

/* link van het Google Formulier; leeg = blokje verborgen */
const FEEDBACK_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSemDkAna3hjuS06XTowDXcSsTQ8q-0_MrtP8Rbrxcpua594_A/viewform";
if (FEEDBACK_URL) {
  document.getElementById("feedbackLink").href = FEEDBACK_URL;
  document.getElementById("feedback").hidden = false;
}

/* link van de donatiepagina; leeg = blokje verborgen */
const STEUN_URL = "https://ko-fi.com/vuurklas";
if (STEUN_URL) {
  document.getElementById("steunLink").href = STEUN_URL;
  document.getElementById("steun").hidden = false;
}
