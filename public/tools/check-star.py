"""Search NASA planet hosts by constellation. Requires Python 3, Astropy and curl.

Example: python3 check-star.py Cancer --word Dimidium
Downloads public tables. Your search terms stay on your computer.
"""
import argparse
import csv
import io
import json
import subprocess
import unicodedata
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import quote

from astropy.coordinates import SkyCoord


WGSN = "https://exopla.net/"
QUERY = ("select hostname,pl_name,hd_name,hip_name,ra,dec,sy_vmag,disc_year "
         "from pscomppars order by hostname,pl_name")
NASA = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=" + quote(QUERY) + "&format=json"


def read(url):
    return subprocess.check_output([
        "curl", "-q", "-fsSL", "--proto", "=https", "--max-time", "45", url
    ]).decode("utf-8-sig")


class Catalog(HTMLParser):
    """Read the indexed rows of the WGSN table, skipping page headers and footers."""
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr" and "data-row-index" in dict(attrs):
            self.row = []
        if tag == "td" and self.row is not None:
            self.cell = []

    def handle_data(self, text):
        if self.cell is not None:
            self.cell.append(text)

    def handle_endtag(self, tag):
        if tag == "td" and self.cell is not None:
            self.row.append("".join(self.cell).strip())
            self.cell = None
        if tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None


def table(path, width, minimum):
    parser = Catalog()
    parser.feed(read(WGSN + path))
    parser.close()
    if len(parser.rows) < minimum or any(len(row) != width for row in parser.rows):
        raise SystemExit(f"Check the source table at {WGSN}{path}. Its format or size changed.")
    return parser.rows


def key(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text.casefold())
                   if not unicodedata.combining(c)).strip()


def identifiers(host, sky):
    refs = {host[field] for field in ("hostname", "hd_name", "hip_name") if host[field]}
    for row in sky:
        if row["HIP"] in refs or "HD " + row["HD"] in refs:
            refs.add("NEC " + row["NEC"])
            if row["HR"]:
                refs.add("HR " + row["HR"])
    return refs


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("constellation", help="Full constellation name, such as Cancer")
    args.add_argument("--limit", type=int, default=5, help="Number of hosts to display")
    args.add_argument("--word", help="Optional independent name search")
    options = args.parse_args()
    if options.limit < 1:
        args.error("--limit must be positive")
    stars = table("star-names/modern-iau-star-names/", 17, 693)
    planets = table("star-names/database/exoplanet-name-catalog/", 10, 164)
    sky = list(csv.DictReader(io.StringIO(read(WGSN + "wp-content/uploads/2025/05/NEC.csv"))))
    archive = json.loads(read(NASA))
    if (len(sky) < 9000 or not any(r[0] == "Helvetios" and r[3] == "113357" for r in stars)
            or not any(r[1] == "Dimidium" for r in planets) or len(archive) < 6000):
        raise SystemExit("Catalog checks failed. Inspect the source tables before using results.")

    print(datetime.now(timezone.utc).date(), "UTC")
    print(len(archive), "NASA planet rows,", len({p["hostname"] for p in archive}), "host labels")
    print(len(stars), "IAU star rows,", len(planets), "IAU planet rows")
    ids = {s[1] for s in stars if s[1]}
    print(sum(not r["Name"].strip() and r["NEC"] in ids for r in sky),
          "blank NEC names have an ID in the star name table.")
    if options.word:
        hits = [s[0] for s in stars if key(s[0]) == key(options.word)]
        hits += [p[1] for p in planets if key(p[1]) == key(options.word)]
        print("Word matches in these two IAU tables:", hits or "none")

    # Each archive row describes a planet. Group by the archive's host label.
    hosts = {}
    for row in archive:
        hosts.setdefault(row["hostname"], []).append(row)
    coords = SkyCoord([(rows[0]["ra"], rows[0]["dec"]) for rows in hosts.values()], unit="deg")
    region = [(rows, point) for rows, point, name in zip(hosts.values(), coords, coords.get_constellation())
              if key(name) == key(options.constellation)]
    if not region:
        raise SystemExit("No results. Check the full constellation name.")
    ranked = [(rows, point) for rows, point in region if rows[0]["sy_vmag"] is not None]
    ranked.sort(key=lambda item: item[0][0]["sy_vmag"])
    print(len(region), "host labels in", options.constellation, "-", len(ranked), "with V magnitude")

    located = [row for row in stars if row[13] and row[14]]
    positions = SkyCoord([(float(r[13]), float(r[14])) for r in located], unit="deg")
    for rows, point in ranked[:options.limit]:
        refs = identifiers(rows[0], sky)
        matches = [r[0] for r in stars if refs.intersection(
            {"NEC " + r[1], r[2], "HIP " + r[3], r[4]})]
        distances = point.separation(positions).deg
        nearest = distances.argmin()
        print(f"\n{rows[0]['hostname']}  V={rows[0]['sy_vmag']:.2f}")
        print("Planets:", ", ".join(p["pl_name"] for p in rows))
        print("Identifiers checked:", ", ".join(sorted(refs)))
        print("Star name matches by identifier:", ", ".join(matches) or "none")
        print(f"Closest of {len(located)} IAU positions: {located[nearest][0]}, {distances[nearest]:.5f} degrees")
    print("Check aliases, multiple stars and nearby matches manually. No result grants naming rights.")


if __name__ == "__main__":
    main()
