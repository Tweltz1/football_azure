# Burple Run

An endless flying game for kids. Hold to burp paint and fly, let go to drop.

- `run/` is the whole game: `index.html` (rules, screens, sound), `art3d.js` (every model, built in code
  with Three.js), Three.js itself and the fonts. No build step: serve the folder and open it.
- `run/icon.html?icon` and `?splash` draw the app icon and launch screen kept in `ios-app/art/`.
- `ios-app/` is the Capacitor shell. `.github/workflows/burple-run-ios.yml` builds it.

It has no ads, tracking, accounts or network calls. Photos taken for "Photo snack" are read for one color on
the phone and dropped. Keep it that way: it is meant for Apple's Kids Category.

Three.js is MIT. Baloo 2 and Titan One are under the SIL Open Font License 1.1.
