// Google sends "Continue with Google" back here (see googleSignIn in app.js), so Google's account chooser says
// "to continue to talkshops.app" instead of the database's supabase.co address. Keep Google's answer for the
// page that started sign-in, which checks it and finishes signing in with Supabase.
(function () {
  var hash = window.location.hash.replace(/^#/, "");
  var back = "/";
  try {
    var pending = JSON.parse(window.sessionStorage.getItem("ts-google") || "null");
    if (pending && typeof pending.returnTo === "string" && pending.returnTo.charAt(0) === "/" && pending.returnTo.charAt(1) !== "/") back = pending.returnTo;
    window.sessionStorage.setItem("ts-google-back", hash);
  } catch (e) { /* storage off: the page just opens signed out */ }
  window.location.replace(back);
})();
