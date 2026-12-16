"""Private daily email to the owner: playoff leagues (name, who started it, teams, members) and new accounts.

This repo's Actions logs are public, so this script NEVER prints a name, an email address or an id.
It prints one NEW_SIGNUPS_EMAIL_JSON line with counts only. The names go only into the email.
"""
import html
import json
import re
import os
import sys
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

TOKEN = os.environ["SUPABASE_ACCESS_TOKEN"]
PROJECT = os.environ["SUPABASE_PROJECT_ID"]
RESEND = os.environ["RESEND_API_KEY"]
TO = os.environ.get("REPORT_TO") or "sales@weltzcraft.com"
STAMP = datetime.now(ZoneInfo("America/Chicago")).strftime("%b %-d, %-I:%M %p")  # in the subject, so each email is its own thread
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
SEEN = """
with seen as (
  select s.user_id, coalesce(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at) as at,
    case when s.user_agent like '%PlayoffApp%' then 'Showdown app'
      when s.user_agent like '%JunkApp%' then 'Curbsy app'
      when s.user_agent like '%HoodGames%' then 'Weltzcraft Games app'
      when s.user_agent ilike '%stork%' or s.user_agent ilike '%backseat%' then 'Stork View app'
      when s.user_agent ilike '%totetrack%' then 'ToteTrack app'
      when s.user_agent ilike '%stride%' or s.user_agent ilike '%grocery%' then 'Shop Stride app'
      when s.user_agent like 'Mozilla%' and s.user_agent like '%Mobile%' and s.user_agent not like '%Safari/%' then 'Hood League app'
      when s.user_agent like 'Mozilla%' then 'website'
      else 'another app' end as app
  from auth.sessions s
)
"""
ACCOUNT_FIELDS = """
select coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), nullif(u.raw_user_meta_data->>'full_name', ''),
    nullif(u.raw_user_meta_data->>'name', ''),
    (select nullif(t->>'ownerName', '') from public.playoff_leagues l, jsonb_array_elements(coalesce(l.data->'teams', '[]'::jsonb)) t
      where t->>'ownerId' = u.id::text and position('@' in coalesce(t->>'ownerName', '')) = 0 limit 1),
    case when u.email is null then 'no name' else left(u.email, 2) || '***@' || split_part(u.email, '@', 2) end) as name,
  coalesce(u.raw_app_meta_data->>'provider', 'unknown') as sign_in,
  to_char(u.created_at at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM') as made,
  coalesce(to_char(u.last_sign_in_at at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM'), 'never') as last_in,
  coalesce(to_char(greatest(ls.at, u.last_sign_in_at) at time zone 'America/Chicago', 'Dy Mon DD, HH12:MI AM'), 'never') as last_used,
  coalesce((select string_agg(a.app || ' (' || to_char(a.at at time zone 'America/Chicago', 'Mon DD, HH12:MI AM') || ')', ', ' order by a.at desc)
    from (select app, max(at) as at from seen s where s.user_id = u.id group by app) a), '') as used_apps,
  (u.email_confirmed_at is not null or coalesce(u.raw_app_meta_data->>'provider', '') <> 'email') as confirmed,
  (select string_agg(data->>'name', ', ') from public.playoff_leagues l where u.id::text = any(l.members)) as leagues,
  exists(select 1 from public.junk_members m where m.user_id = u.id) as curbsy,
  exists(select 1 from public.stork_backups s where s.user_id = u.id) as stork,
  exists(select 1 from public.totetrack_totes t where t.user_id = u.id) as totetrack,
  exists(select 1 from public.lakebound_saves h where h.user_id = u.id) as hearthreach,
  (select count(*) from public.totetrack_totes t where t.user_id = u.id) as totes,
  (select to_char(max((to_jsonb(t)->>'created_at')::timestamptz) at time zone 'America/Chicago', 'Mon DD') from public.totetrack_totes t where t.user_id = u.id) as tote_last,
  (select count(*) from public.junk_items i where i.owner_id = u.id) as curbsy_items
"""
ACCOUNTS = SEEN + ACCOUNT_FIELDS + "from auth.users u left join lateral (select max(at) as at from seen s where s.user_id = u.id) ls on true where u.created_at > now() - interval '%d days' order by u.created_at desc limit 300" % DAYS
# Everyone, most recently used first.
EVERYONE = SEEN + ACCOUNT_FIELDS + "from auth.users u left join lateral (select max(at) as at from seen s where s.user_id = u.id) ls on true where coalesce(u.is_anonymous, false) = false order by greatest(ls.at, u.last_sign_in_at) desc nulls last limit 500"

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
    plural = lambda n, word: f"{n} {word}" + ("" if n == 1 else "s")
    out = []
    if a.get("leagues"):
        out.append("Playoff league: " + a["leagues"])
    if a.get("curbsy"):
        out.append("Curbsy" + (f" ({plural(a['curbsy_items'], 'item')} posted)" if a.get("curbsy_items") else ""))
    if a.get("stork"):
        out.append("Stork View")
    if a.get("totetrack"):
        out.append(f"ToteTrack ({plural(a.get('totes') or 0, 'tote')}" + (f", newest {a['tote_last']}" if a.get("tote_last") else "") + ")")
    if a.get("hearthreach"):
        out.append("Hearthreach (saved game)")
    return "; ".join(out) or "nothing yet"


who = lambda a: mask(a["name"]) if "***@" not in a["name"] else a["name"]
how = lambda a: a["sign_in"] + ("" if a["confirmed"] else " (email not confirmed)")
# Every ToteTrack tote saved to the cloud, with the person's name the same way as above. The row comes back whole
# (to_jsonb) so this keeps working whatever the app's columns are called.
TOTES = """
select coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), nullif(u.raw_user_meta_data->>'full_name', ''), nullif(u.raw_user_meta_data->>'name', ''),
    case when u.email is null then 'no name' else left(u.email, 2) || '***@' || split_part(u.email, '@', 2) end) as owner,
  to_jsonb(t) as tote
from public.totetrack_totes t join auth.users u on u.id = t.user_id limit 300
"""


# ToteTrack households (a Pro feature): who shares their totes, with whom, and who has an open invite code out.
NAME_OF = """coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), nullif(u.raw_user_meta_data->>'full_name', ''), nullif(u.raw_user_meta_data->>'name', ''),
    case when u.email is null then 'no name' else left(u.email, 2) || '***@' || split_part(u.email, '@', 2) end)"""
HOUSEHOLDS = f"""
select {NAME_OF} as owner,
  to_char(u.created_at at time zone 'America/Chicago', 'Mon DD') as joined,
  (select count(*) from public.totetrack_household h where h.owner_id = u.id) as members,
  coalesce((select string_agg({NAME_OF.replace('u.', 'm.')}, ', ') from public.totetrack_household h join auth.users m on m.id = h.member_id where h.owner_id = u.id), '') as member_names,
  exists(select 1 from public.totetrack_invites i where i.owner_id = u.id and i.expires_at > now()) as invite_open
from auth.users u
where exists(select 1 from public.totetrack_household h where h.owner_id = u.id) or exists(select 1 from public.totetrack_invites i where i.owner_id = u.id)
limit 200
"""


def households_block():
    rows = query(HOUSEHOLDS)
    if not isinstance(rows, list) or not rows:
        return "", {"households": 0}
    cells = [[mask(r.get("owner")), r.get("joined"), 1 + int(r.get("members") or 0), ", ".join(mask(n) for n in (r.get("member_names") or "").split(", ") if n) or "nobody yet",
              "yes" if r.get("invite_open") else "no"] for r in rows]
    block = f"<h3>ToteTrack households ({len(cells)})</h3><p>Sharing totes with family is a Pro feature, so the person who shares is a likely Pro subscriber.</p>" + table(["Shared by", "Joined", "People", "Sharing with", "Invite code out"], cells)
    return block, {"households": len(cells), "people_per_household": sorted(c[2] for c in cells), "open_invites": sum(1 for c in cells if c[4] == "yes")}


PHOTO_FILE = re.compile(r'[\w-]+\.(?:jpg|jpeg|png|heic)', re.I)


def find_items(node, depth=0):
    """The longest list of things inside a tote (its items), wherever the app keeps it."""
    best = []
    if depth > 4:
        return best
    if isinstance(node, str) and node[:1] in "[{":
        try:
            node = json.loads(node)
        except ValueError:
            return best
    if isinstance(node, list):
        files = all(isinstance(x, str) and x.lower().rsplit(".", 1)[-1] in ("jpg", "jpeg", "png", "heic") for x in node)
        if node and not files and all(isinstance(x, (dict, str)) for x in node):
            best = node
        for x in node:
            inner = find_items(x, depth + 1) if isinstance(x, (dict, list)) else []
            best = inner if len(inner) > len(best) else best
    elif isinstance(node, dict):
        for key, value in node.items():
            if key.lower() in ("photos", "photo", "images", "tags", "labels"):
                continue
            inner = find_items(value, depth + 1)
            best = inner if len(inner) > len(best) else best
    return best


def label(thing):
    if isinstance(thing, str):
        return thing
    for key in ("name", "title", "label", "text", "item"):
        if isinstance(thing.get(key), str) and thing[key].strip():
            return thing[key].strip()
    return "(no name)"


def totes_block():
    rows = query(TOTES)
    if not isinstance(rows, list) or not rows:
        return "", {"totes": 0}
    cells, shape = [], set()
    for r in rows:
        tote = r.get("tote") or {}
        if isinstance(tote, str):
            tote = json.loads(tote)
        shape.update(tote.keys())
        body = tote.get("data") if isinstance(tote.get("data"), (dict, str)) else tote
        if isinstance(body, str):
            try:
                body = json.loads(body)
            except ValueError:
                body = tote
        items = find_items(body)
        name = label(body) if isinstance(body, dict) else "(no name)"
        stamp = tote.get("updated_at")
        try:  # the app saves the time as seconds since 1970
            made = datetime.fromtimestamp(float(stamp), ZoneInfo("America/Chicago")).strftime("%b %-d, %-I:%M %p")
        except (TypeError, ValueError):
            made = str(stamp or "")[:10]
        photos = len(PHOTO_FILE.findall(json.dumps(body)))
        cells.append([mask(r.get("owner")), name, len(items), photos, ", ".join(label(i) for i in items[:15]) + (" ..." if len(items) > 15 else ""), made])
    cells.sort(key=lambda c: (c[0], c[1]))
    block = f"<h3>ToteTrack totes saved to the cloud ({len(cells)})</h3>{table(['Person', 'Tote', 'Items', 'Photos', 'What is in it', 'Last saved (Central)'], cells)}"
    # Column names only (no values) go to the log, to check the app's layout.
    return block, {"totes": len(cells), "with_items": sum(1 for c in cells if c[2]), "items": sum(c[2] for c in cells),
                   "items_photos_per_tote": sorted([c[2], c[3]] for c in cells), "columns": sorted(shape)}


def downloads_block():
    """App Store downloads per app (from app_store_downloads.py, same job). Empty when that step had nothing."""
    try:
        with open(os.environ.get("DOWNLOADS_FILE") or "", encoding="utf-8") as f:
            d = json.load(f)
    except (OSError, ValueError):
        return ""
    if not d.get("apps"):
        return ""
    rows = sorted(d["apps"].items(), key=lambda kv: (-kv[1]["week"]["downloads"], kv[0]))
    cells = [[name, a["latest"]["downloads"], a["week"]["downloads"], a["week"]["redownloads"], a["week"]["updates"], a["week"]["purchases"]] for name, a in rows]
    cells.append(["All apps"] + [sum(c[i] for c in cells) for i in range(1, 6)])
    heads = ["App", f"New downloads {d.get('latest_day', '')}", "New downloads, 7 days", "Re-downloads, 7 days", "Updates, 7 days", "In-app purchases, 7 days"]
    return f"<h3>App Store downloads</h3>{table(heads, cells)}"


FEEDBACK = """
select left(id::text, 8) as ref, to_char(created_at at time zone 'America/Chicago', 'Mon DD, HH12:MI AM') as made, kind, coalesce(name, '') as name,
  coalesce(league_name, '') as league, source || coalesce(' ' || app_version, '') as source, message, emailed_at is not null as emailed
from public.playoff_feedback where status = 'new' order by created_at desc limit 50
"""


# Hearthreach "Report player" taps (chat or behaviour). The game tells players we look at these, so they go in the owner email.
GAME_REPORTS = f"""
select to_char(r.created_at at time zone 'America/Chicago', 'Mon DD, HH12:MI AM') as made, r.created_at > now() - interval '1 day' as is_new,
  r.target_name, coalesce(r.said, '') as said, r.world, {NAME_OF} as reporter
from public.lakebound_reports r join auth.users u on u.id = r.reporter
where r.created_at > now() - interval '14 days' order by r.created_at desc limit 100
"""


def game_reports_block():
    rows = query(GAME_REPORTS)
    if not isinstance(rows, list):
        return "", {"error": "query"}
    counts = {"last_day": sum(1 for r in rows if r.get("is_new")), "last_14_days": len(rows)}
    if not rows:
        return "", counts
    cells = [[r["made"], r["target_name"], r["said"], r["world"], mask(r["reporter"])] for r in rows]
    return f"<h3>Hearthreach player reports, last 14 days ({len(cells)})</h3>" + table(["Sent (Central)", "Player reported", "What they said", "World", "Reported by"], cells), counts


def feedback_block():
    """Showdown "Send feedback" messages not handled yet (status new). The daily review marks them done."""
    rows = query(FEEDBACK)
    if not isinstance(rows, list):
        return "", {"error": "query"}
    cells = [[r["ref"], r["made"], r["kind"].capitalize(), mask(r["name"]), r["league"], r["source"], r["message"], "yes" if r["emailed"] else "no"] for r in rows]
    block = f"<h3>Showdown feedback not handled yet ({len(cells)})</h3>" + table(["Ref", "Sent (Central)", "Kind", "From", "League", "From where", "Message", "Emailed"], cells)
    return block, {"open": len(cells), "problems": sum(1 for r in rows if r["kind"] == "problem")}


new_leagues = [l for l in leagues if l.get("is_new")]
league_rows = lambda ls: [[l["name"], mask(l["starter"]), l["made"], l["teams"], l["members"], l["draft"], "yes" if l["featured"] else ""] for l in ls]
heads = ["League", "Started by", "Created (Central)", "Teams", "Members", "Draft", "Featured"]
span = "24 hours" if DAYS == 1 else f"{DAYS} days"
try:
    TOTES_HTML, TOTES_COUNTS = totes_block()
except Exception as error:  # never lets the tote section stop the email; no values in the log
    TOTES_HTML, TOTES_COUNTS = "", {"error": type(error).__name__}
try:
    HOUSE_HTML, HOUSE_COUNTS = households_block()
except Exception as error:  # the email still goes out without this table
    HOUSE_HTML, HOUSE_COUNTS = "", {"error": type(error).__name__}
TOTES_HTML += HOUSE_HTML
try:
    GAME_HTML, GAME_COUNTS = game_reports_block()
except Exception as error:  # the email still goes out without this table
    GAME_HTML, GAME_COUNTS = "", {"error": type(error).__name__}
TOTES_HTML = GAME_HTML + TOTES_HTML
TOTES_COUNTS = dict(TOTES_COUNTS, **HOUSE_COUNTS)
try:
    FEEDBACK_HTML, FEEDBACK_COUNTS = feedback_block()
except Exception as error:  # same: the feedback section never stops the email
    FEEDBACK_HTML, FEEDBACK_COUNTS = "", {"error": type(error).__name__}
page = f"""<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#111">
<h2>New leagues and accounts, last {span}</h2>
{FEEDBACK_HTML}
<h3>New playoff leagues ({len(new_leagues)})</h3>{table(heads, league_rows(new_leagues))}
<h3>New accounts ({len(accounts)})</h3>{table(["Name", "Signed in with", "Created (Central)", "Last used", "Where", "Has data in"], [[who(a), how(a), a["made"], a["last_used"], a["used_apps"], apps(a)] for a in accounts])}
{TOTES_HTML}
{downloads_block()}
<h3>Last used, everyone ({len(everyone)})</h3>{table(["Name", "Last used (Central)", "Where, newest first", "Has data in", "Last sign-in", "Joined"], [[who(a), a["last_used"], a["used_apps"], apps(a), a["last_in"], a["made"]] for a in everyone])}
<h3>All playoff leagues ({len(leagues)})</h3>{table(heads, league_rows(leagues))}
<p style="color:#666;font-size:12px">Private report for the owner. People without a name show a shortened email. "Last used" is the last time an app or the website renewed that person's sign-in, which happens about once an hour while it is open, so it can be up to an hour behind. "Where" shows each app or website they used and when.</p></div>"""

sent = post("https://api.resend.com/emails", RESEND, {
    "from": "Weltzcraft Reports <reports@weltzcraft.com>", "to": [TO],
    "subject": f"New leagues and accounts, {STAMP}: {len(new_leagues)} leagues, {len(accounts)} accounts (last {span})", "html": page})
print("NEW_SIGNUPS_EMAIL_JSON " + json.dumps({"sent": bool(sent.get("id")), "days": DAYS, "new_leagues": len(new_leagues), "hearthreach_players": sum(1 for a in everyone if a.get("hearthreach")),
                                              "leagues_total": len(leagues), "new_accounts": len(accounts), "accounts_listed": len(everyone), "totetrack": TOTES_COUNTS, "showdown_feedback": FEEDBACK_COUNTS, "hearthreach_reports": GAME_COUNTS}))
