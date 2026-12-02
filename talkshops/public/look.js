// Visual "looks" for the shop app (look.css). ?look=floor | bright | classic picks one and remembers it
// on this device. This file only adds classes and a stage strip to what app.js / demo.html drew, so every
// button keeps its behavior. The pages re-draw often, so each pass is safe to repeat.
(function () {
  const LOOKS = ["classic", "floor", "bright"];
  const DEFAULT = "classic";
  let look = DEFAULT;
  try {
    const asked = new URLSearchParams(location.search).get("look");
    if (LOOKS.includes(asked)) localStorage.setItem("ts-look", asked);
    const saved = localStorage.getItem("ts-look");
    if (LOOKS.includes(saved)) look = saved;
  } catch (e) {}
  document.documentElement.dataset.look = look;
  if (look === "classic") return;

  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const words = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Name the parts of each Bay card so the look can lay them out as a row or a tile.
  function cards() {
    for (const card of qa(".board .card:not([data-look])")) {
      card.dataset.look = "1";
      const stage = words(card.closest(".col")?.querySelector(".col-h h3"));
      if (stage) card.insertAdjacentHTML("afterbegin", `<span class="look-stage">${esc(stage)}</span>`);
      let concernDone = false;
      for (const part of card.children) {
        if (part.classList.contains("urgency")) part.classList.add("c-urg");
        else if (part.classList.contains("veh")) part.classList.add("c-veh");
        else if (part.classList.contains("wd-bits")) part.classList.add("c-bits");
        else if (part.classList.contains("card-foot")) part.classList.add("c-foot");
        else if (part.classList.contains("row")) {
          if (!part.classList.contains("c-cust") && !card.querySelector(".c-cust")) part.classList.add("c-cust");
          else if (/\bin stage$/i.test(words(part))) part.classList.add("c-stagetime");
          else if (!concernDone) { part.classList.add("c-concern"); concernDone = true; }
          else part.classList.add("c-extra");
        }
      }
    }
  }

  // A strip of stages with counts above the Bay. Tapping one jumps to that stage.
  function pipeline() {
    const wrap = document.querySelector(".board-wrap");
    if (!wrap) return;
    const cols = qa(".board > .col");
    const stages = cols.map((c, i) => ({ i, name: words(c.querySelector(".col-h h3")), n: words(c.querySelector(".col-h .stage-heading span, .col-h > span")) || String(c.querySelectorAll(".card").length), cls: c.classList.contains("is-approval") ? "warn" : c.classList.contains("is-ready") ? "ok" : "" }));
    const sig = JSON.stringify(stages);
    // It sits above booking requests, right under the Bay's tools.
    const spot = document.getElementById("gr-bay") || wrap;
    let pipe = spot.parentElement.querySelector(":scope > .look-pipe");
    if (pipe && pipe.nextElementSibling !== spot) spot.before(pipe);
    if (pipe && pipe.dataset.sig === sig) return;
    if (!pipe) {
      pipe = document.createElement("nav");
      pipe.className = "look-pipe";
      pipe.setAttribute("aria-label", "Stages");
      spot.before(pipe);
      pipe.addEventListener("click", (e) => {
        const b = e.target.closest("[data-pipe]");
        if (!b) return;
        const col = qa(".board > .col")[+b.dataset.pipe];
        if (!col) return;
        // In the tile wall the stage box has no size of its own, so jump to its cars instead.
        const tiles = getComputedStyle(col).display === "contents" ? qa(".card", col) : [col];
        if (!tiles.length) return;
        tiles[0].scrollIntoView({ behavior: "smooth", block: "center" });
        for (const t of tiles) { t.classList.remove("look-flash"); void t.offsetWidth; t.classList.add("look-flash"); }
      });
    }
    pipe.dataset.sig = sig;
    pipe.innerHTML = stages.map((s, k) => `<button type="button" class="look-step ${s.cls} ${s.n === "0" ? "empty" : ""}" data-pipe="${s.i}">
      <span class="look-step-n">${esc(s.n)}</span><span class="look-step-l">${esc(s.name)}</span>${k < stages.length - 1 ? '<span class="look-step-arrow" aria-hidden="true"></span>' : ""}</button>`).join("");
  }

  // Car screen: keep the row of stages open, so you always see where the car is.
  function sheet() {
    for (const d of qa(".sheet details.stage-picker:not([data-look])")) { d.dataset.look = "1"; d.open = true; }
  }

  function run() { try { cards(); pipeline(); sheet(); } catch (e) { console.warn("look", e); } }
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; run(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", run);
  run();
})();
