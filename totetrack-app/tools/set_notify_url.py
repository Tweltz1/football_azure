"""Points ToteTrack's App Store Server Notifications (V2) at the Hood League API, so renewals, expiries and
refunds of ToteTrack Pro reach the server even when the subscriber doesn't open the app
(supabase/functions/_shared/totetrackPro.ts, POST totetrack/apple-notify). Household sharing depends on it.
Only sets the address when it is empty or already ours; never replaces someone else's. Never prints the key."""
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

import jwt

BUNDLE = "com.tweltz1.totetrack"
URL = f"https://{os.environ.get('SUPABASE_PROJECT_ID') or 'nkwedlskhnojseeroezm'}.supabase.co/functions/v1/api/totetrack/apple-notify"

now = int(time.time())
token = jwt.encode(
    {"iss": os.environ["APP_STORE_CONNECT_ISSUER_ID"], "iat": now, "exp": now + 600, "aud": "appstoreconnect-v1"},
    os.environ["APP_STORE_CONNECT_KEY"],
    algorithm="ES256",
    headers={"kid": os.environ["APP_STORE_CONNECT_KEY_ID"], "typ": "JWT"},
)


def request(url, payload=None, method=None):
    headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method or ("POST" if payload else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            body = res.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        try:
            details = "; ".join((e.get("code", "") + ": " + e.get("detail", ""))[:320] for e in json.loads(body).get("errors", [])[:3])
        except Exception:
            details = "Apple API rejected request"
        raise RuntimeError(f"Apple returned HTTP {error.code}: {details}") from None


FIELDS = "subscriptionStatusUrl,subscriptionStatusUrlVersion,subscriptionStatusUrlForSandbox,subscriptionStatusUrlVersionForSandbox"
apps = request("https://api.appstoreconnect.apple.com/v1/apps?" + urllib.parse.urlencode({"filter[bundleId]": BUNDLE, "fields[apps]": FIELDS})).get("data", [])
if not apps:
    print("ToteTrack app record not found; skipping")
    raise SystemExit(0)
app = apps[0]
attrs = app.get("attributes", {})
patch = {}
for url_key, ver_key in (("subscriptionStatusUrl", "subscriptionStatusUrlVersion"), ("subscriptionStatusUrlForSandbox", "subscriptionStatusUrlVersionForSandbox")):
    current = attrs.get(url_key) or ""
    if current == URL and attrs.get(ver_key) == "V2":
        print(f"{url_key}: already set")
    elif current and current != URL:
        print(f"::notice::{url_key} points somewhere else already; left as it is")
    else:
        patch[url_key] = URL
        patch[ver_key] = "V2"
if patch:
    request(f"https://api.appstoreconnect.apple.com/v1/apps/{app['id']}", {"data": {"type": "apps", "id": app["id"], "attributes": patch}}, method="PATCH")
    print("App Store notifications address set: " + ", ".join(sorted(k for k in patch if not k.startswith("subscriptionStatusUrlVersion"))))
