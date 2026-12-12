#!/usr/bin/env python3
"""Download a Google Fonts stylesheet and its font files so a site can serve them itself.

Why: loading fonts.googleapis.com sends every visitor's IP address to Google
(a German court fined a site for this in 2022). Serving the same files from our
own domain avoids that.

Usage:
  python3 scripts/self-host-fonts.py "<fonts.googleapis.com css2 url>" <out_dir> <url_prefix> <css_name>
Example:
  python3 scripts/self-host-fonts.py "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" \
      weltzcraft-site/fonts /fonts site.css

Only the latin and latin-ext subsets are kept (unicode-range lets the browser
fall back to a system font for anything else).
"""
import hashlib
import os
import re
import sys
import urllib.request

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
KEEP = {"latin", "latin-ext"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def main():
    css_url, out_dir, prefix, css_name = sys.argv[1:5]
    os.makedirs(out_dir, exist_ok=True)
    css = get(css_url).decode()
    blocks = re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S)
    out = []
    for subset, block in blocks:
        if subset not in KEEP:
            continue
        fam = re.search(r"font-family: '([^']+)'", block).group(1)
        src = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", block).group(1)
        h = hashlib.sha1(src.encode()).hexdigest()[:10]
        fname = f"{fam.lower().replace(' ', '-')}-{subset}-{h}.woff2"
        path = os.path.join(out_dir, fname)
        if not os.path.exists(path):
            with open(path, "wb") as f:
                f.write(get(src))
        out.append(f"/* {fam} {subset} */\n" + block.replace(src, f"{prefix}/{fname}"))
    with open(os.path.join(out_dir, css_name), "w") as f:
        f.write("/* Self-hosted copy of Google Fonts (made by scripts/self-host-fonts.py). */\n")
        f.write("\n".join(out) + "\n")
    print(f"{css_name}: {len(out)} faces")


if __name__ == "__main__":
    main()
