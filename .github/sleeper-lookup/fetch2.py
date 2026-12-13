# Weekly half-PPR points (weeks 1-13) and projections (weeks 14-17) for the players on the DTF rosters.
import json, sys, urllib.request

POS = "&".join(f"position[]={p}" for p in ("QB", "RB", "WR", "TE"))


def g(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (hood-league lookup)", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)


base = "https://api.sleeper.app/v1"
uid = g(f"{base}/user/Tweltz")["user_id"]
lid = next(l["league_id"] for l in g(f"{base}/user/{uid}/leagues/nfl/2026") if l["name"].lower() == "dtf")
ids = set()
for r in g(f"{base}/league/{lid}/rosters"):
    ids.update(r.get("players") or [])


def grab(kind, week):
    out = {}
    try:
        rows = g(f"https://api.sleeper.com/{kind}/nfl/2026/{week}?season_type=regular&{POS}") or []
    except Exception as e:
        print(kind, week, "failed", e)
        return {}
    for row in rows:
        pid = row.get("player_id")
        if pid in ids:
            s = row.get("stats") or {}
            out[pid] = [s.get("pts_half_ppr"), s.get("rec"), s.get("gp")]
    return out


res = {"stats": {}, "proj": {}}
for w in range(1, 14):
    res["stats"][w] = grab("stats", w)
for w in range(14, 18):
    res["proj"][w] = grab("projections", w)
json.dump(res, open(sys.argv[1], "w"))
print("ok", len(ids))
