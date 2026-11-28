"""Prints recent TestFlight crash reports (with crash logs) for Stork View. Reads only."""
import json, os, time, urllib.request, urllib.error
import jwt
API = "https://api.appstoreconnect.apple.com"
def token():
    now = int(time.time())
    return jwt.encode({"iss": os.environ["ISS"], "iat": now, "exp": now + 900, "aud": "appstoreconnect-v1"},
                      os.environ["P8"], algorithm="ES256", headers={"kid": os.environ["KID"], "typ": "JWT"})
def get(path):
    req = urllib.request.Request(API + path, headers={"Authorization": "Bearer " + token()})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)
APP = "6823795258"
try:
    res = get(f"/v1/apps/{APP}/betaFeedbackCrashSubmissions?limit=5&sort=-createdDate")
except urllib.error.HTTPError as e:
    print("list failed", e.code, e.read()[:500]); raise SystemExit
for d in res["data"]:
    a = d["attributes"]
    print("=== crash", d["id"], a.get("createdDate"), a.get("deviceModel"), a.get("osVersion"), a.get("buildBundleId"), repr(a.get("comment")))
    try:
        log = get(f"/v1/betaFeedbackCrashSubmissions/{d['id']}/crashLog")
        text = log["data"]["attributes"].get("logText") or ""
        print(text[:12000])
    except urllib.error.HTTPError as e:
        print("crashLog failed", e.code, e.read()[:300])
