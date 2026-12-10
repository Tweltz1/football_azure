"""Post (or replace) the public developer reply to one App Store review. Run only after Tyler approves that reply.

Env: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (the .p8 text), REVIEW_ID (from APPSTORE_REVIEW_JSON), REPLY (the text).
Apple allows one reply per review; posting again replaces it. A reply shows publicly after Apple processes it.
"""
import json, os, sys, time, urllib.error, urllib.request

import jwt  # PyJWT with cryptography

API = "https://api.appstoreconnect.apple.com"
KEY_ID, ISSUER, P8 = os.environ["ASC_KEY_ID"], os.environ["ASC_ISSUER_ID"], os.environ["ASC_KEY_P8"]
REVIEW_ID, REPLY = os.environ["REVIEW_ID"].strip(), os.environ["REPLY"].strip()
if not REVIEW_ID or not REPLY:
    sys.exit("review_id and reply are both required")
if len(REPLY) > 5970:
    sys.exit("reply is too long (Apple's limit is 5,970 characters)")


def call(method, path, body=None):
    now = int(time.time())
    tok = jwt.encode({"iss": ISSUER, "iat": now, "exp": now + 600, "aud": "appstoreconnect-v1"}, P8,
                     algorithm="ES256", headers={"kid": KEY_ID, "typ": "JWT"})
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} {path} failed: {e.code} {e.read().decode()[:600]}")


review = call("GET", f"/v1/customerReviews/{REVIEW_ID}")["data"]["attributes"]
print(f"Review: {review.get('rating')} star(s), \"{review.get('title')}\" ({review.get('territory')})")
res = call("POST", "/v1/customerReviewResponses", {"data": {
    "type": "customerReviewResponses",
    "attributes": {"responseBody": REPLY},
    "relationships": {"review": {"data": {"type": "customerReviews", "id": REVIEW_ID}}}}})["data"]
print("APPSTORE_REPLY_JSON " + json.dumps({"review_id": REVIEW_ID, "response_id": res["id"],
                                             "state": res["attributes"].get("state"),
                                             "modified": res["attributes"].get("lastModifiedDate")}))
