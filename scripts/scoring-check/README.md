# Playoff scoring check against Sleeper

1. `node scripts/scoring-check/fetch.mjs` pulls Sleeper's 2025 stats (postseason weeks 1-4, regular weeks 1-18) into `scoring-data/`. This needs a network that can reach api.sleeper.com. The cloud sandbox can't, so earlier runs used a GitHub Actions job.
2. `cd scripts/scoring-check && node compare.mjs ../../scoring-data` rebuilds every player-game from raw stats with the app's rule table for std, half and PPR. It compares the result to Sleeper's points, lists which rule keys Sleeper sends, and checks random custom values through `scoreStats`.
3. `node league.mjs` (run with `data/` holding the post-*.json files) builds 60 random 15-team leagues on the real 2025 postseason. It checks stored points, team round totals, standings order and ties, and the stat-based challenge winners.

2026-12-09 run: 8,506 player-games. Every QB matched in every format. Defenses matched except one rule: Sleeper scores 14-20 points allowed as 0, so the app was changed to 0. Five other one-off Sleeper quirks remain (a blocked extra point, a fumble-return TD, and similar). League check: 32,400 player-rounds, 3,600 team-rounds and 300 challenge results, all matched.
