# Burple Run and Burple Splat

Two games for kids. In Burple Run you hold to burp paint and fly. In Burple Splat you mix colors and sling
them at sleepy critters.

- `run/index.html` and `splat/index.html` hold each game's rules, screens and sound. `art/` beside them has the
  app icon and launch screen.
- `shared/` is used by both: `art3d.js` (every model, built in code with Three.js), Three.js itself and the fonts.
  `icon.html` draws the art: `?icon` for Run, `?icon-splat` for Splat, `?splash` for the launch screen.
- No build step. To play one in a browser, copy `shared/` and the game's `index.html` into one folder and serve it.
- `ios-app/` is the Capacitor shell for both. `.github/workflows/burple-ios.yml` builds the iPhone apps.

They have no ads, tracking, accounts or network calls. Photos taken for "Photo snack" are read for one color on
the phone and dropped. Keep it that way: they are meant for Apple's Kids Category.

Three.js is MIT. Baloo 2 and Titan One are under the SIL Open Font License 1.1.
