#!/usr/bin/env python3
"""Read-only: who opened Weltzcraft outreach preview sites (and talkshops.app) from Facebook in the last few days.

Prints times (Central), page paths, browser kind, network name and country per visit. Never prints visitor IPs
or emails (this repo's logs are public); visitors are labelled V1, V2, ... within one run.
"""
import json, os, re, socket, sys, urllib.request, datetime as dt
from collections import defaultdict

TOKEN = os.environ.get("CF_TOKEN", "")
DAYS = int(os.environ.get("DAYS", "10"))
CENTRAL = dt.timezone(dt.timedelta(hours=-6))

def cf(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)

def gql(q, v):
    return cf("https://api.cloudflare.com/client/v4/graphql", {"query": q, "variables": v})

def iso(t): return t.isoformat().replace("+00:00", "Z")

BASE = ["datetime", "clientIP", "userAgent", "clientRequestPath", "clientRequestHTTPMethodName", "edgeResponseStatus",
        "clientCountryName"]
EXTRA = ["clientRequestQuery", "clientRequestReferer", "clientRefererHost", "clientASNDescription", "clientAsn"]

def probe(zone):
    now = dt.datetime.now(dt.timezone.utc)
    ok = list(BASE)
    for f in EXTRA:
        q = "query($z:String!,$s:Time!,$e:Time!){viewer{zones(filter:{zoneTag:$z}){httpRequestsAdaptiveGroups(limit:1,filter:{datetime_geq:$s,datetime_lt:$e}){count dimensions{%s}}}}}" % f
        r = gql(q, {"z": zone, "s": iso(now - dt.timedelta(hours=1)), "e": iso(now)})
        if r.get("errors"): print(f"  (field {f} not available: {r['errors'][0].get('message','')[:80]})")
        else: ok.append(f)
    return ok

def fetch(zone, fields, cond, start, end):
    q = """query($z:String!,$s:Time!,$e:Time!){viewer{zones(filter:{zoneTag:$z}){
      httpRequestsAdaptiveGroups(limit:5000, orderBy:[datetime_ASC], filter:{datetime_geq:$s, datetime_lt:$e, %s}){
        count dimensions{ %s }}}}}""" % (cond, " ".join(fields))
    r = gql(q, {"z": zone, "s": iso(start), "e": iso(end)})
    if r.get("errors"): return None, r["errors"][0].get("message", "")[:160]
    return r["data"]["viewer"]["zones"][0]["httpRequestsAdaptiveGroups"], None

def cymru(ips):
    out = {}
    ips = sorted(set(ips))
    if not ips: return out
    try:
        s = socket.create_connection(("whois.cymru.com", 43), timeout=60)
        s.sendall(("begin\nverbose\n" + "\n".join(ips) + "\nend\n").encode())
        buf = b""
        while True:
            b = s.recv(65536)
            if not b: break
            buf += b
        s.close()
        for line in buf.decode(errors="replace").splitlines():
            p = [x.strip() for x in line.split("|")]
            if len(p) >= 7 and p[0].isdigit(): out[p[1]] = p[6][:45]
    except Exception as ex:
        print(f"network lookup failed: {ex}")
    return out

def kind(ua):
    u = ua.lower()
    if "facebookexternalhit" in u or "facebookcatalog" in u or "meta-externalagent" in u or "meta-externalfetcher" in u:
        return "FB-LINK-PREVIEW-BOT"
    if re.search(r"fban|fbav|fb_iab|fbios|messenger|instagram", u): return "FACEBOOK-APP-BROWSER"
    if re.search(r"bot|crawl|spider|curl|wget|python|go-http|headless|httpclient|node|axios|lighthouse|preview|scan", u) or not u:
        return "bot/script"
    return "browser"

def fam(ua):
    u = ua.lower()
    m = re.search(r"(fb_iab/[a-z0-9_]+|fban/[a-z0-9_]+|messengerforios|messengerlite|instagram)", u)
    os_ = "iPhone" if "iphone" in u else "iPad" if "ipad" in u else "Android" if "android" in u else \
          "Mac" if "macintosh" in u else "Windows" if "windows" in u else "Linux" if "linux" in u else "?"
    br = "Edge" if "edg/" in u else "Firefox" if "firefox" in u else "Chrome" if ("chrome" in u or "crios" in u) else \
         "Safari" if "safari" in u else "?"
    if "facebookexternalhit" in u: return "facebookexternalhit"
    return (m.group(1) + " " if m else "") + f"{br}/{os_}"

def main():
    slugs = {}
    try:
        for line in open("scripts/facebook-clicks-slugs.txt"):
            if "|" in line:
                s, n = line.strip().split("|", 1); slugs[s] = n
    except FileNotFoundError: pass
    now = dt.datetime.now(dt.timezone.utc)
    start0 = now - dt.timedelta(days=DAYS)
    for site in ["weltzcraft.com", "talkshops.app"]:
        z = cf(f"https://api.cloudflare.com/client/v4/zones?name={site}")
        zone = (z.get("result") or [{}])[0].get("id")
        if not zone: print(f"== {site}: token can't see zone"); continue
        print(f"\n================ {site} ================")
        fields = probe(zone)
        conds = {
            "preview pages": 'clientRequestPath_like:"/preview/%"',
            "claim calls": 'clientRequestPath_like:"/api/preview/%/claim"',
            "FB app UA FBAN": 'userAgent_like:"%FBAN%"',
            "FB app UA FBAV": 'userAgent_like:"%FBAV%"',
            "FB app UA FB_IAB": 'userAgent_like:"%FB_IAB%"',
            "Messenger UA": 'userAgent_like:"%essenger%"',
            "FB crawler": 'userAgent_like:"%facebookexternalhit%"',
            "meta agent": 'userAgent_like:"%meta-external%"',
        }
        if "clientRequestQuery" in fields: conds["fbclid"] = 'clientRequestQuery_like:"%fbclid%"'
        if "clientRequestReferer" in fields: conds["FB referer"] = 'clientRequestReferer_like:"%facebook.com%"'
        if "clientRequestReferer" in fields: conds["Messenger referer"] = 'clientRequestReferer_like:"%messenger.com%"'
        if site != "weltzcraft.com":
            conds.pop("preview pages"); conds.pop("claim calls")
        rows, seen_keys = [], set()
        earliest = None
        for name, c in conds.items():
            n = 0
            t = start0
            while t < now:
                e = min(t + dt.timedelta(days=1), now)
                got, err = fetch(zone, fields, c, t, e)
                if err:
                    if "time range" in err.lower() or "retention" in err.lower() or "cannot request" in err.lower():
                        pass
                    else:
                        print(f"  {name} {t:%m-%d}: {err}")
                else:
                    if got and (earliest is None or t < earliest): earliest = t
                    for g in got:
                        d = g["dimensions"]; k = json.dumps(d, sort_keys=True)
                        if k in seen_keys: continue
                        seen_keys.add(k); d["_n"] = g["count"]; rows.append(d); n += g["count"]
                t = e
            print(f"  {name}: {n} requests")
        print(f"  earliest day with data in window: {earliest}")
        nets = cymru([r["clientIP"] for r in rows])
        labels = {}
        rows.sort(key=lambda r: r["datetime"])
        by_visitor = defaultdict(list)
        for r in rows:
            ip = r["clientIP"]
            if ip not in labels: labels[ip] = f"V{len(labels)+1}"
            by_visitor[labels[ip]].append(r)
        print(f"\n  ---- every matching request (Central time) ----")
        for r in rows:
            t = dt.datetime.fromisoformat(r["datetime"].replace("Z", "+00:00")).astimezone(CENTRAL)
            path = r["clientRequestPath"]
            slug = path.split("/preview/")[-1].split("/")[0] if "/preview/" in path else ""
            q = r.get("clientRequestQuery", "") or ""
            ref = (r.get("clientRequestReferer") or r.get("clientRefererHost") or "")
            ref = re.sub(r"^https?://([^/?]+).*", r"\1", ref)
            print(f"  {t:%a %m-%d %I:%M %p} {labels[r['clientIP']]:>4} {kind(r['userAgent']):<20} {r['clientRequestHTTPMethodName']:<4} "
                  f"{r['edgeResponseStatus']} {path[:70]}{' [fbclid]' if 'fbclid' in q else ''}"
                  f"{' ['+slugs[slug]+']' if slug in slugs else ''} x{r['_n']} | {fam(r['userAgent'])} | "
                  f"{nets.get(r['clientIP'], r.get('clientASNDescription','?'))} | {r.get('clientCountryName','')}"
                  f"{' | ref '+ref if ref else ''}")
        print(f"\n  ---- per visitor summary ----")
        for v, rs in by_visitor.items():
            ks = sorted({kind(r["userAgent"]) for r in rs})
            pages = sorted({r["clientRequestPath"] for r in rs if r["clientRequestHTTPMethodName"] == "GET"})[:6]
            t0 = dt.datetime.fromisoformat(rs[0]["datetime"].replace("Z", "+00:00")).astimezone(CENTRAL)
            print(f"  {v}: first {t0:%a %m-%d %I:%M %p}, {sum(r['_n'] for r in rs)} req, kinds={ks}, "
                  f"net={nets.get(rs[0]['clientIP'],'?')}, {rs[0].get('clientCountryName','')}, ua={fam(rs[0]['userAgent'])}, pages={pages}")

def pages():
    """Every HTML page view by a real-looking browser since SINCE_DAYS ago (Facebook or not)."""
    now = dt.datetime.now(dt.timezone.utc)
    start0 = now - dt.timedelta(days=float(os.environ.get("SINCE_DAYS", "3")))
    for site in ["talkshops.app", "weltzcraft.com"]:
        z = cf(f"https://api.cloudflare.com/client/v4/zones?name={site}")
        zone = (z.get("result") or [{}])[0].get("id")
        print(f"\n================ {site}: browser page views ================")
        rows, t = [], start0
        while t < now:
            e = min(t + dt.timedelta(hours=12), now)
            got, err = fetch(zone, BASE, 'edgeResponseContentTypeName:"html", clientRequestHTTPMethodName:"GET"', t, e)
            if err: print("  err", err)
            else:
                for g in got: g["dimensions"]["_n"] = g["count"]; rows.append(g["dimensions"])
            t = e
        rows = [r for r in rows if kind(r["userAgent"]) in ("browser", "FACEBOOK-APP-BROWSER")]
        nets = cymru([r["clientIP"] for r in rows])
        labels = {}
        rows.sort(key=lambda r: r["datetime"])
        for r in rows:
            net = nets.get(r["clientIP"], "?")
            if re.search(r"google|amazon|microsoft|tencent|alibaba|ovh|digitalocean|hetzner|linode|akamai-as|oracle|facebook|"
                         r"choopa|vultr|m247|leaseweb|datacamp|contabo|huawei|ucloud|scaleway|hostinger|zenlayer|chinanet|china", net, re.I):
                continue
            ip = r["clientIP"]
            if ip not in labels: labels[ip] = f"P{len(labels)+1}"
            tt = dt.datetime.fromisoformat(r["datetime"].replace("Z", "+00:00")).astimezone(CENTRAL)
            print(f"  {tt:%a %m-%d %I:%M %p} {labels[ip]:>4} {kind(r['userAgent']):<20} {r['edgeResponseStatus']} {r['clientRequestPath'][:70]} x{r['_n']} | "
                  f"{fam(r['userAgent'])} | {net} | {r.get('clientCountryName','')}")

if __name__ == "__main__":
    pages() if os.environ.get("MODE") == "pages" else main()
