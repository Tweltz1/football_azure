/* The Talk Shops loading screen. window.tsLoader("Loading your shop…", true) returns its HTML; with cycle on,
   the line under the picture steps through what's happening while it waits. */
(function () {
  var steps = ["Opening the bay doors…", "Pulling up today's cars…", "Checking new messages…", "Almost ready…"], timer = 0;
  window.tsLoader = function (text, cycle) {
    var art = document.getElementById("tsLoaderArt").innerHTML;
    if (cycle && !timer) timer = setInterval(function () {
      var el = document.querySelector(".tl-text[data-cycle]");
      if (!el) { clearInterval(timer); timer = 0; return; }
      var n = (+el.dataset.cycle + 1) % steps.length; el.dataset.cycle = n;
      var next = el.cloneNode(false); next.textContent = steps[n]; el.replaceWith(next);
    }, 1700);
    return '<div class="loading ts-load" role="status" aria-live="polite">' + art + '<p class="tl-text"' + (cycle ? ' data-cycle="-1"' : '') + '>' + text + '</p><div class="tl-bar" aria-hidden="true"><i></i></div></div>';
  };
})();
document.getElementById("app").innerHTML = window.tsLoader("Loading Talk Shops…");
