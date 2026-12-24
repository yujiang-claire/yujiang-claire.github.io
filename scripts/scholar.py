"""Read the all-time metrics on Yu Jiang's public Scholar profile.

Run python3 scripts/scholar.py --local to refresh the static preview.
"""

import json
import re
import sys
import subprocess
from pathlib import Path
from datetime import datetime, timezone
from html.parser import HTMLParser

PROFILE = "ZRJLj9sAAAAJ"


class ProfileParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.name = ""
        self.in_name = False
        self.in_table = False
        self.cell = None
        self.rows = []

    def handle_starttag(self, tag, attrs):
        element_id = dict(attrs).get("id")
        if tag == "div" and element_id == "gsc_prf_in":
            self.in_name = True
        if tag == "table" and element_id == "gsc_rsb_st":
            self.in_table = True
        if self.in_table:
            if tag == "tr":
                self.rows.append([])
            if tag in ("th", "td"):
                self.cell = ""

    def handle_data(self, data):
        if self.in_name:
            self.name += data
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if tag == "div":
            self.in_name = False
        if self.in_table and tag in ("th", "td") and self.cell is not None:
            self.rows[-1].append(self.cell.strip())
            self.cell = None
        if tag == "table":
            self.in_table = False


def parse(html):
    parser = ProfileParser()
    parser.feed(html)
    if parser.name.strip() != "Yu Jiang" or not parser.rows:
        raise ValueError("Missing or unexpected Scholar profile")
    header, *rows = parser.rows
    column = header.index("All")
    values = {row[0]: row[column] for row in rows if len(row) > column}

    def number(label):
        value = values[label]
        if not re.fullmatch(r"[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+", value):
            raise ValueError("Unexpected value for " + label)
        return int(value.replace(",", ""))

    citations, h, i10 = map(number, ("Citations", "h-index", "i10-index"))
    if citations == 0 or max(h * h, 10 * i10) > citations:
        raise ValueError("Inconsistent Scholar counts")
    return {"profile": PROFILE, "citations": citations, "hIndex": h, "i10Index": i10}


if __name__ == "__main__":
    url = f"https://scholar.google.com/citations?user={PROFILE}&hl=en"
    try:
        response = subprocess.check_output(
            ["curl", "-sSL", "--max-time", "30", "--write-out", "%{http_code}", url]
        )
        html, status = response[:-3], response[-3:].decode("ascii")
        if status in ("403", "429"):
            print(f"Scholar refused this request (HTTP {status}).", file=sys.stderr)
            sys.exit(75)
        if status != "200":
            raise ValueError(f"Scholar returned HTTP {status}")
        stats = parse(html.decode("utf-8", errors="replace"))
    except (ValueError, KeyError, subprocess.CalledProcessError) as error:
        sys.exit(f"Cannot refresh Scholar statistics: {error}")
    stats["asOf"] = datetime.now(timezone.utc).date().isoformat()
    result = json.dumps(stats, indent=2) + "\n"
    if sys.argv[1:] == ["--local"]:
        dest = Path(__file__).resolve().parents[1] / "assets" / "scholar.json"
        temp = dest.with_suffix(".tmp")
        temp.write_text(result)
        temp.replace(dest)
    else:
        sys.stdout.write(result)
