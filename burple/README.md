# Burple Run and Burple Splat

Two games for kids. In Burple Run you hold to burp paint and fly. In Burple Splat you mix colors and sling
them at sleepy critters.

- `run/index.html` and `splat/index.html` hold each game's rules, screens and sound. `art/` beside them has the
  app icon and launch screen.
- `shared/` is used by both: `art3d.js` (every model, built in code with Three.js), `count.js` (play counts), `packs.js` (the packs page and the
  question for a grown-up), Three.js itself and the fonts.
  `icon.html` draws the art: `?icon` for Run, `?icon-splat` for Splat, `?splash` for the launch screen.
- `name.json` holds the names. The games are written with the working name Burple, and `ios-app/name.js` swaps it
  when the app is built, so a new name only has to change there (plus the store listings, icon art and web pages).
- No build step. To play one in a browser, copy `shared/` and the game's `index.html` into one folder and serve it.
- `ios-app/` is the Capacitor shell for both. `.github/workflows/burple-ios.yml` builds the iPhone apps.

They have no ads, tracking or accounts. If a player says yes, `shared/count.js` adds to anonymous daily totals
(`server/plays.sql`); it never sends an ID, and Midnight Again uses the same file. Photos taken for "Photo snack" are read for one
color on the phone and dropped. The only other thing that reaches the network is Apple's own store, for packs: one-time
purchases listed in `store-listings/<bundle>/packs.json` and created by `.github/workflows/app-packs.yml`. Every
purchase and restore sits behind a question for a grown-up, and the losing screen never sells anything. If any of
this changes, update `weltzcraft-site/burplerun/` and `weltzcraft-site/burplesplat/` first.

Three.js is MIT. Baloo 2 and Titan One are under the SIL Open Font License 1.1.
