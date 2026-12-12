# Load test 2026-12-12T17:42:53.937Z

Runners (network addresses): 8. Each test user waits 2-4 s between requests.

## Playoff league page (demo league, guest view)

| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |
|---|---|---|---|---|---|---|
| 16 | 4.8 | 236 | 1668 | 2569 | 0% | 200:121 |
| 40 | 12.4 | 188 | 471 | 626 | 0% | 200:310 |
| 80 | 24.7 | 169 | 565 | 926 | 0% | 200:618 |
| 160 | 48.8 | 149 | 355 | 478 | 0% | 200:1220 |
| 280 | 85.7 | 156 | 472 | 1145 | 0% | 200:2142 |
| 400 | 119.2 | 169 | 807 | 1244 | 0% | 200:2980 |

## Limit checks (live)

- weltzcraft.com checkout route, 15 calls in a few seconds (worker limit 10/min): 405:15
- weltzcraft.com API, 90 calls in a few seconds (Cloudflare rule 60 per 10 s): 200:90
- Shop Stride grocery-runner, 340 calls in under a minute (limit 300/min): 200:340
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

