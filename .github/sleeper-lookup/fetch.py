# One-off read of a Sleeper league for Tyler's trade questions. Sleeper's read API is public.
# The output is encrypted before it is committed, because this repo is public.
import json, sys, urllib.request

B = "https://api.sleeper.app/v1"


def g(p):
    with urllib.request.urlopen(B + p, timeout=60) as r:
        return json.load(r)


out = {}
uid = g("/user/Tweltz")["user_id"]
out["me"] = uid
state = g("/state/nfl")
out["state"] = state
players = g("/players/nfl")


def pn(pid):
    p = players.get(pid) or {}
    name = p.get("full_name") or (p.get("first_name", "") + " " + p.get("last_name", "")).strip() or pid
    return {"id": pid, "n": name, "pos": p.get("position"), "team": p.get("team"), "age": p.get("age"),
            "inj": p.get("injury_status"), "yrs": p.get("years_exp")}


out["leagues"] = []
for season in ("2026", "2025"):
    for L in g(f"/user/{uid}/leagues/nfl/{season}") or []:
        out["leagues"].append({"season": season, "id": L["league_id"], "name": L["name"]})

out["dtf"] = []
for l in [x for x in out["leagues"] if "dtf" in x["name"].lower()]:
    lid = l["id"]
    L = g(f"/league/{lid}")
    users = {x["user_id"]: x for x in g(f"/league/{lid}/users")}
    d = {"league": {k: L.get(k) for k in ("league_id", "name", "season", "status", "total_rosters", "roster_positions",
                                          "scoring_settings", "settings", "previous_league_id", "metadata")},
         "teams": []}
    for r in g(f"/league/{lid}/rosters"):
        ow = users.get(r.get("owner_id"), {})
        d["teams"].append({"rid": r["roster_id"], "user": ow.get("display_name"),
                           "team": (ow.get("metadata") or {}).get("team_name"), "settings": r.get("settings"),
                           "starters": [pn(p) for p in (r.get("starters") or []) if p != "0"],
                           "players": [pn(p) for p in (r.get("players") or [])],
                           "taxi": r.get("taxi"), "reserve": r.get("reserve")})
    d["traded_picks"] = g(f"/league/{lid}/traded_picks")
    for k in ("winners_bracket", "drafts"):
        try:
            d[k] = g(f"/league/{lid}/{k}")
        except Exception as e:
            d[k] = str(e)
    d["matchups"] = {}
    for w in range(1, 19):
        try:
            d["matchups"][w] = [{"rid": m["roster_id"], "mid": m["matchup_id"], "pts": m["points"]}
                                for m in g(f"/league/{lid}/matchups/{w}")]
        except Exception:
            pass
    out["dtf"].append(d)

json.dump(out, open(sys.argv[1], "w"))
print("leagues:", len(out["leagues"]), "dtf:", len(out["dtf"]))
