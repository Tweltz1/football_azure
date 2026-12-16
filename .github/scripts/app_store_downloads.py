"""App Store downloads per app, from Apple's daily Sales and Trends reports, for the 5 AM Central review.

Prints one line starting APPSTORE_DOWNLOADS_JSON: for each app, first-time downloads, re-downloads, updates and
in-app purchases for the newest day Apple has a report for, plus 7-day totals. Counts only. Reads only.
Env: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, ASC_VENDOR_NUMBER (App Store Connect > Payments and Financial Reports).
The API key needs the Admin, Finance or Sales role for these reports.
"""
import csv, gzip, io, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

import jwt  # PyJWT with cryptography

API = "https://api.appstoreconnect.apple.com"
KEY_ID, ISSUER, P8 = os.environ["ASC_KEY_ID"], os.environ["ASC_ISSUER_ID"], os.environ["ASC_KEY_P8"]
VENDOR = (os.environ.get("ASC_VENDOR_NUMBER") or "").strip()
DAYS = 7


def finish(out):
    print("APPSTORE_DOWNLOADS_JSON " + json.dumps(out))
    if os.environ.get("DOWNLOADS_OUT"):  # for the private email job
        with open(os.environ["DOWNLOADS_OUT"], "w") as f:
            json.dump(out, f)
    sys.exit(0)


if not VENDOR:
    finish({"error": "no vendor number", "fix": "add the GitHub secret APP_STORE_VENDOR_NUMBER"})


def token():
    now = int(time.time())
    return jwt.encode({"iss": ISSUER, "iat": now, "exp": now + 1100, "aud": "appstoreconnect-v1"}, P8,
                      algorithm="ES256", headers={"kid": KEY_ID, "typ": "JWT"})


def report(day):
    """Rows of the daily summary sales report for one day; None when Apple has no report for it (HTTP 404)."""
    for version in ("1_0", "1_1"):
        q = {"filter[frequency]": "DAILY", "filter[reportType]": "SALES", "filter[reportSubType]": "SUMMARY",
             "filter[vendorNumber]": VENDOR, "filter[reportDate]": day, "filter[version]": version}
        req = urllib.request.Request(API + "/v1/salesReports?" + urllib.parse.urlencode(q),
                                     headers={"Authorization": "Bearer " + token(), "Accept": "application/a-gzip"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                text = gzip.decompress(r.read()).decode("utf-8")
            return list(csv.DictReader(io.StringIO(text), delimiter="\t"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 400 and version == "1_0":
                continue  # Apple moved this report to a newer version
            raise
    return None


# Apple's product type codes: first-time downloads, re-downloads, updates, in-app purchases and subscriptions.
KIND = {"1": "downloads", "1F": "downloads", "1T": "downloads", "1E": "downloads", "1EP": "downloads", "1EU": "downloads", "F1": "downloads",
        "3": "redownloads", "3F": "redownloads", "3T": "redownloads", "F3": "redownloads",
        "7": "updates", "7F": "updates", "7T": "updates", "F7": "updates",
        "IA1": "purchases", "IA9": "purchases", "IAY": "purchases", "IAC": "purchases", "FI1": "purchases",
        "IA1-M": "purchases", "IA9-M": "purchases", "IAY-M": "purchases"}
blank = lambda: {"downloads": 0, "redownloads": 0, "updates": 0, "purchases": 0}

out = {"latest_day": None, "days_with_report": [], "apps": {}, "purchase_lines": [], "errors": []}
today = datetime.now(timezone.utc).date()
try:
    for back in range(1, DAYS + 3):
        day = (today - timedelta(days=back)).isoformat()
        rows = report(day)
        if rows is None:
            continue
        if len(out["days_with_report"]) >= DAYS:
            break
        out["days_with_report"].append(day)
        latest = out["latest_day"] is None
        if latest:
            out["latest_day"] = day
        for row in rows:
            kind = KIND.get((row.get("Product Type Identifier") or "").strip())
            if not kind:
                continue
            try:
                units = int(float(row.get("Units") or 0))
            except ValueError:
                continue
            # In-app purchases are listed under their own title; "Parent Identifier" is the app's SKU.
            name = (row.get("Title") or "").strip() if kind != "purchases" else "In-app: " + (row.get("Parent Identifier") or row.get("Title") or "").strip()
            if kind == "purchases":
                # One line per sale so a paid sale, a free or promo one and a refund (negative units) can be told apart. No buyer details exist in this report.
                g = lambda k: (row.get(k) or "").strip()
                out["purchase_lines"].append({"day": day, "app_sku": g("Parent Identifier"), "product": g("Title"), "sku": g("SKU"),
                                              "type": g("Product Type Identifier"), "units": units, "customer_price": g("Customer Price"),
                                              "currency": g("Customer Currency"), "proceeds_each": g("Developer Proceeds"),
                                              "proceeds_currency": g("Currency of Proceeds"), "country": g("Country Code"),
                                              "promo_code": bool(g("Promo Code")), "subscription": g("Subscription"), "period": g("Period")})
            app = out["apps"].setdefault(name, {"latest": blank(), "week": blank()})
            app["week"][kind] += units
            if latest:
                app["latest"][kind] += units
except urllib.error.HTTPError as e:
    # 403 = the API key's role can't read sales reports (needs Admin, Finance or Sales).
    out["errors"].append(f"sales report: HTTP {e.code}")
finish(out)
