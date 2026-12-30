# Midnight Again

An online time-loop puzzle game at a fair that is stuck on its last twenty seconds. Live at weltzcraft.com/midnight.

- Each night lasts about 20 seconds, then starts over. What you did stays behind as an echo that plays along.
- Violet plates only work for somebody who isn't you. A stranger's echo (left on another night) or a friend in your room can hold them.
- No accounts, no chat, no typed names, nothing personal stored. Strangers never meet live.
- Anonymous play counts, only after a yes: `../burple/shared/count.js` (shared with the Burpaloo games).

`src/levels.js` maps of the eight rides · `src/sim.js` the rules (no graphics) · `src/ride.js`, `build.js`, `textures.js` the fair, all made in code · `src/people.js` the characters · `src/stage.js` camera, wet ground, glow · `src/net.js` strangers and rooms · `src/audio.js` music and sounds.

Server: `/api/midnight/*` in `weltzcraft-site/_worker.js`, table in `server/midnight.sql` (run by the site deploy). Rooms use Supabase Realtime.

- `npm test` proves every ride can be finished with the echoes it allows (`node tools/solve.mjs --write` also rewrites the Fairkeeper's echoes in `src/seeds.json`; do that after changing a map, and update `MA_RIDES` in the worker).
- `node tools/bot.cjs <url>` plays all eight rides in the real page. `node tools/duo.cjs <url> [local]` plays two friends in a room.
- `POSTGREST=/path/to/postgrest node tools/account.cjs [folder]` checks the optional Apple login, saved progress and friends (src/account.js, `midnightAccount` in the site worker) with a real database and a pretend Apple. The sign-in sheet itself is `ios-app/apple-login`.
- `node tools/listen.cjs <folder> [seconds]` records the music and every effect to files and measures how loud they are.
- `npm run build:site` puts the game in `weltzcraft-site/midnight`.

Motion clips: Quaternius Universal Animation Library 1 and 2 (CC0), cut down by `tools/person.mjs`.
