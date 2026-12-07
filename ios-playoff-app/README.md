# Fantasy Playoff Showdown iPhone app

The NFL playoff fantasy league as its own iPhone app (bundle `com.weltzcraft.playoffs`). Capacitor ships the
website build (`frontend/build`) and opens at `/playoffs`; the web view adds `PlayoffApp` to its user agent, so the
pages switch to the app's own screens (`frontend/src/playoffapp/`: welcome + Sign in with Apple, Leagues home,
Account with pick alerts and Delete account) and the league page gets an iPhone tab bar and back button.

Native code (`ios/App/App/PlayoffViewController.swift`): Apple's sign-in sheet and Google sign-in (AuthSession),
pick alerts (Push, server topic `com.weltzcraft.playoffs`, tokens saved with app = 'playoffs'), and haptics.
Money (buy-in, payouts, Venmo) never shows in the app; it stays on hood-league.com/playoffs.

Builds: `.github/workflows/ios-playoff-app.yml` (simulator build + screenshots on push to the live branch;
Run workflow with "Upload to TestFlight" to send a build). The App Store Connect app record has to be made once
on the website first (the API can't create apps); the workflow registers the App ID and its capabilities.
