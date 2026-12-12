# Load test 2026-12-12T17:30:41.933Z

Runners (network addresses): 8. Each test user waits 2-4 s between requests.

## hood-league.com home page (static)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5.2 | 68 | 263 | 371 | 0% | 200:131 |
| 40 | 13 | 53 | 109 | 166 | 0% | 200:325 |
| 80 | 26 | 40 | 86 | 138 | 0% | 200:649 |
| 160 | 51.6 | 35 | 85 | 122 | 0% | 200:1289 |
| 280 | 89.8 | 34 | 75 | 130 | 0% | 200:2246 |
| 400 | 126.4 | 33 | 73 | 111 | 0% | 200:3159 |

## weltzcraft.com home page (worker)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5.3 | 65 | 169 | 246 | 0% | 200:132 |
| 40 | 13 | 53 | 103 | 154 | 0% | 200:326 |
| 80 | 25.9 | 44 | 82 | 110 | 0% | 200:648 |
| 160 | 51.2 | 41 | 80 | 117 | 0% | 200:1280 |
| 280 | 89.5 | 40 | 72 | 101 | 0% | 200:2237 |
| 400 | 126.2 | 39 | 65 | 94 | 0% | 200:3154 |

## Hobby API + database (health)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5 | 102 | 313 | 644 | 0% | 200:126 |
| 40 | 12.6 | 94 | 532 | 1464 | 0% | 200:316 |
| 80 | 25.4 | 87 | 276 | 651 | 0% | 200:636 |
| 160 | 50.5 | 86 | 243 | 862 | 0% | 200:1263 |
| 280 | 86.6 | 83 | 189 | 292 | 0% | 200:2166 |
| 400 | 124.1 | 81 | 168 | 284 | 0% | 200:3103 |

## Playoff league page (demo league, guest view)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5 | 144 | 389 | 834 | 0% | 200:126 |
| 40 | 12.7 | 135 | 302 | 373 | 0% | 200:317 |
| 80 | 24.1 | 148 | 1192 | 3344 | 0% | 200:602 |
| 160 | 40.1 | 172 | 4672 | 5180 | 0% | 200:1003 |
| 280 | 52 | 325 | 10442 | 11233 | 0% | 200:1300 |
| 400 | 22.1 | 14137 | 15001 | 15002 | 38.9% | 200:337 timeout:215 |

## Shop Stride community recipes (database read)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 3.9 | 105 | 2591 | 3206 | 0% | 200:98 |
| 40 | 12.7 | 66 | 402 | 632 | 0% | 200:318 |
| 80 | 25 | 56 | 99 | 153 | 0% | 200:625 |
| 160 | 51.2 | 53 | 91 | 143 | 0% | 200:1280 |
| 280 | 89 | 52 | 88 | 127 | 0% | 200:2226 |
| 400 | 127.8 | 52 | 87 | 122 | 0% | 200:3194 |

## talkshops.app page (talkshops.pages.dev)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5 | 45 | 117 | 333 | 0% | 200:126 |
| 40 | 13 | 28 | 65 | 87 | 0% | 200:326 |
| 80 | 26.3 | 28 | 59 | 87 | 0% | 200:657 |
| 160 | 51.3 | 27 | 47 | 80 | 0% | 200:1282 |
| 280 | 89.6 | 26 | 44 | 73 | 0% | 200:2240 |
| 400 | 127.6 | 26 | 37 | 62 | 0% | 200:3189 |

## Talk Shops API (health)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 5 | 56 | 315 | 680 | 0% | 200:125 |
| 40 | 13 | 51 | 332 | 1179 | 0% | 200:325 |
| 80 | 26 | 45 | 72 | 151 | 0% | 200:650 |
| 160 | 52 | 45 | 117 | 504 | 0% | 200:1301 |
| 280 | 89.2 | 43 | 67 | 149 | 0% | 200:2231 |
| 400 | 119 | 49 | 1618 | 4075 | 0% | 200:2976 |

## Limit checks (live)

- weltzcraft.com checkout route, 15 calls in a few seconds (limit 10/min): 405:15
- Shop Stride grocery-runner, 340 calls in under a minute (limit 300/min): 200:300 429:40
- Hobby API, 1300 calls in under a minute (flood limit 1200/min per address): 200:1300

## Database

Hobby project database size: 30 MB of 500 MB free
Biggest hobby tables:
  playoff_league_backups: 3608 kB
  totetrack_photos: 1592 kB
  grocery_partner_aisles: 1152 kB
  grocery_saved_recipes: 488 kB
  repair_jobs: 456 kB
  weltzcraft_live: 456 kB
  playoff_leagues: 392 kB
  weltzcraft_previews: 352 kB
Hobby connections now: 23, max 60
Talk Shops database size: 14 MB of 500 MB free
Auth limits (hobby): {"rate_limit_email_sent":20,"rate_limit_otp":20,"rate_limit_verify":30,"rate_limit_token_refresh":150,"rate_limit_anonymous_users":30,"captcha":false}
Auth limits (Talk Shops): {"rate_limit_email_sent":100,"rate_limit_otp":30,"rate_limit_verify":30,"rate_limit_token_refresh":150,"rate_limit_anonymous_users":30,"captcha":false}

