"""Private daily email to the owner: playoff leagues (name, who started it, teams, members) and new accounts.

This repo's Actions logs are public, so this script NEVER prints a name, an email address or an id.
It prints one NEW_SIGNUPS_EMAIL_JSON line with counts only. The names go only into the email.
"""
import html
import json
import os
import sys
import urllib.request

TOKEN = os.environ["SUPABASE_ACCESS_TOKEN"]
PROJECT = os.environ["SUPABASE_PROJECT_ID"]
RESEND = os.environ["RESEND_API_KEY"]
TO = os.environ.get("REPORT_TO") or "sales@weltzcraft.com"
DAYS = max(1, min(60, int(os.environ.get("DAYS") or "1")))


def post(url, key, body):
    # Named agent: both APIs sit behind Cloudflare, which can turn away urllib's default one.
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={
        "Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "weltzcraft-reports/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return json.loads(res.read().decode())
    except Exception as error:  # never echo a response body: it can hold names
        code = getattr(error, "code", "")
        print(f"request failed: {type(error).__name__} {code}")
        sys.exit(1)


def query(sql):
    return post(f"https://api.supabase.com/v1/projects/{PROJECT}/database/query", TOKEN, {"query": sql})


LEAGUES = """
select data->>'name' as name,
  coalesce(nullif(data->>'commissionerName', ''), 'no name') as starter,
  to_char(created_at at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM') as made,
  created_at > now() - interval '%d days' as is_new,
  jsonb_array_length(coalesce(data->'teams', '[]'::jsonb)) as teams,
  cardinality(members) as members,
  coalesce(data->'draft'->>'status', '') as draft,
  coalesce(data->>'featured', '') = 'true' as featured
from public.playoff_leagues order by created_at desc limit 200
""" % DAYS

# Name: what the person gave at sign-up, else their playoff team owner name, else a masked email.
ACCOUNT_FIELDS = """
select coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), nullif(u.raw_user_meta_data->>'full_name', ''),
    nullif(u.raw_user_meta_data->>'name', ''),
    (select nullif(t->>'ownerName', '') from public.playoff_leagues l, jsonb_array_elements(coalesce(l.data->'teams', '[]'::jsonb)) t
      where t->>'ownerId' = u.id::text and position('@' in coalesce(t->>'ownerName', '')) = 0 limit 1),
    case when u.email is null then 'no name' else left(u.email, 2) || '***@' || split_part(u.email, '@', 2) end) as name,
  coalesce(u.raw_app_meta_data->>'provider', 'unknown') as sign_in,
  to_char(u.created_at at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM') as made,
  coalesce(to_char(u.last_sign_in_at at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM'), 'never') as last_in,
  (u.email_confirmed_at is not null or coalesce(u.raw_app_meta_data->>'provider', '') <> 'email') as confirmed,
  (select string_agg(data->>'name', ', ') from public.playoff_leagues l where u.id::text = any(l.members)) as leagues,
  exists(select 1 from public.junk_members m where m.user_id = u.id) as curbsy,
  exists(select 1 from public.stork_backups s where s.user_id = u.id) as stork,
  exists(select 1 from public.totetrack_totes t where t.user_id = u.id) as totetrack
"""
ACCOUNTS = ACCOUNT_FIELDS + "from auth.users u where u.created_at > now() - interval '%d days' order by u.created_at desc limit 300" % DAYS
# Everyone, most recent sign-in first.
EVERYONE = ACCOUNT_FIELDS + "from auth.users u where coalesce(u.is_anonymous, false) = false order by u.last_sign_in_at desc nulls last limit 500"

leagues = query(LEAGUES)
accounts = query(ACCOUNTS)
everyone = query(EVERYONE)
if not isinstance(leagues, list) or not isinstance(accounts, list) or not isinstance(everyone, list):
    print("unexpected answer from the database")
    sys.exit(1)

def mask(v):
    # A starter or name saved as an email address shows shortened.
    v = str(v or "")
    return v[:2] + "***@" + v.split("@", 1)[1] if "@" in v else v


e = lambda v: html.escape(str(v if v is not None else ""))
td = 'style="padding:6px 10px;border-bottom:1px solid #e5e5e5;text-align:left;vertical-align:top"'


def table(heads, rows):
    if not rows:
        return "<p>None.</p>"
    head = "".join(f"<th {td}>{e(h)}</th>" for h in heads)
    body = "".join("<tr>" + "".join(f"<td {td}>{e(c)}</td>" for c in row) + "</tr>" for row in rows)
    return f'<table style="border-collapse:collapse;font-size:14px"><tr>{head}</tr>{body}</table>'


def apps(a):
    out = []
    if a.get("leagues"):
        out.append("Playoff league: " + a["leagues"])
    if a.get("curbsy"):
        out.append("Curbsy")
    if a.get("stork"):
        out.append("Stork View")
    if a.get("totetrack"):
        out.append("ToteTrack")
    return "; ".join(out) or "nothing yet"


who = lambda a: mask(a["name"]) if "***@" not in a["name"] else a["name"]
how = lambda a: a["sign_in"] + ("" if a["confirmed"] else " (email not confirmed)")
new_leagues = [l for l in leagues if l.get("is_new")]
league_rows = lambda ls: [[l["name"], mask(l["starter"]), l["made"], l["teams"], l["members"], l["draft"], "yes" if l["featured"] else ""] for l in ls]
heads = ["League", "Started by", "Created (Central)", "Teams", "Members", "Draft", "Featured"]
span = "24 hours" if DAYS == 1 else f"{DAYS} days"
page = f"""<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#111">
<h2>New leagues and accounts, last {span}</h2>
<h3>New playoff leagues ({len(new_leagues)})</h3>{table(heads, league_rows(new_leagues))}
<h3>New accounts ({len(accounts)})</h3>{table(["Name", "Signed in with", "Created (Central)", "Last signed in", "Using"], [[who(a), how(a), a["made"], a["last_in"], apps(a)] for a in accounts])}
<h3>Last signed in, everyone ({len(everyone)})</h3>{table(["Name", "Last signed in (Central)", "Signed in with", "Joined", "Using"], [[who(a), a["last_in"], how(a), a["made"], apps(a)] for a in everyone])}
<h3>All playoff leagues ({len(leagues)})</h3>{table(heads, league_rows(leagues))}
<p style="color:#666;font-size:12px">Private report for the owner. People without a name show a shortened email. "Last signed in" is the last time the person signed in or the app renewed their sign-in.</p></div>"""

sent = post("https://api.resend.com/emails", RESEND, {
    "from": "Weltzcraft Reports <reports@weltzcraft.com>", "to": [TO],
    "subject": f"New leagues and accounts: {len(new_leagues)} leagues, {len(accounts)} accounts (last {span})", "html": page})
print("NEW_SIGNUPS_EMAIL_JSON " + json.dumps({"sent": bool(sent.get("id")), "days": DAYS, "new_leagues": len(new_leagues),
                                              "leagues_total": len(leagues), "new_accounts": len(accounts), "accounts_listed": len(everyone)}))
