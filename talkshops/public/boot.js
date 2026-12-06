// Runs first, in <head> (was inline; inline scripts are blocked by the page's Content-Security-Policy).
// Only the public home page may show up in search. Customer links (?c=), booking links (?book=), invites,
// sign-in and the app's own tabs stay out, the same as before.
(function(){
  var home = /^\/?$/.test(location.pathname) && !location.search;
  if (home) return;
  var m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m);
})();
document.documentElement.classList.add("ts-intro");setTimeout(function(){document.documentElement.classList.remove("ts-intro")},1600)
