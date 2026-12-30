"""Build a small FPL code -> image IDs feed. No API keys or third-party packages."""

import csv
import gzip
import io
import json
import re
import shutil
import sys
import tempfile
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

CLASSIC = "https://fantasy.premierleague.com/api/bootstrap-static/"
DRAFT = "https://draft.premierleague.com/api/bootstrap-static"
ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams"
FPL_MAP = "https://raw.githubusercontent.com/ChrisMusson/FPL-ID-Map/main/Master.csv"
BRIDGES = "https://reep.football/downloads/csv/bridges"


def download(url, timeout=20):
    req = Request(url, headers={"User-Agent": "draftfantasy (public player IDs)"})
    return urlopen(req, timeout=timeout)


def read_json(url):
    with download(url) as response:
        return json.load(response)


def words(name):
    text = unicodedata.normalize("NFKD", name.casefold())
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.translate(str.maketrans({"ø": "o", "ł": "l", "đ": "dj", "'": "", "’": ""}))
    return re.findall(r"[a-z]+", text)


def espn_player(player, roster):
    """Match within one club. Never resolve ambiguity by who has a photo."""
    first, last = words(player["first_name"]), words(player["second_name"])
    birth = player.get("birth_date")
    exact, dated = set(), set()
    for athlete in roster:
        dob = (athlete.get("dateOfBirth") or "")[:10]
        if birth and dob and birth != dob:
            continue
        names = [words(athlete.get(key) or "") for key in ("displayName", "fullName")]
        if first and last and first + last in names:
            exact.add(athlete["id"])
        elif birth and dob == birth and any(
            first and first[0] in name and set(last).intersection(name) for name in names
        ):
            dated.add(athlete["id"])
    matches = exact or dated
    if len(matches) != 1:
        return None
    athlete_id = str(matches.pop())
    if not re.fullmatch(r"[1-9][0-9]{0,9}", athlete_id):
        return None
    expected = f"https://a.espncdn.com/i/headshots/soccer/players/full/{athlete_id}.png"
    if any(str(a["id"]) == athlete_id and (a.get("headshot") or {}).get("href") == expected for a in roster):
        return int(athlete_id)
    return None


def espn_photos(fpl):
    teams = read_json(ESPN + "?limit=50")["sports"][0]["leagues"][0]["teams"]
    clubs = {t["team"]["abbreviation"]: int(t["team"]["id"]) for t in teams}
    aliases = {"MCI": "MNC", "MUN": "MAN"}

    def by_club(team):
        short = team["short_name"]
        club = clubs.get(short) or clubs.get(aliases.get(short))
        if not club:
            print(f"No ESPN club for {short}")
            return {}
        try:
            roster = read_json(f"{ESPN}/{club}/roster")["athletes"]
        except (OSError, KeyError, ValueError) as exc:
            print(f"Keeping previous ESPN matches for {short}: {exc}")
            return {}
        return {
            p["code"]: photo for p in fpl["elements"]
            if p["team"] == team["id"] and p["status"] != "u" and p.get("code")
            and (photo := espn_player(p, roster))
        }

    with ThreadPoolExecutor(max_workers=4) as pool:
        return {code: photo for group in pool.map(by_club, fpl["teams"]) for code, photo in group.items()}


def fotmob_players(master, bridges, current):
    """Join FPL -> Transfermarkt -> Reep -> FotMob, rejecting conflicting IDs."""
    codes = defaultdict(set)
    for row in csv.DictReader(master):
        if row["code"] in current and row["transfermarkt"].isdigit():
            codes[row["transfermarkt"]].add(int(row["code"]))
    by_person, photos = defaultdict(set), {}
    for person, provider, namespace, external, kind in csv.reader(bridges):
        if kind != "player":
            continue
        if (provider, namespace) == ("transfermarkt", "spieler") and external in codes:
            by_person[person].update(codes[external])
        elif (provider, namespace) == ("fotmob", "person") and external.isdigit():
            photo = int(external)
            photos[person] = photo if photos.get(person, photo) == photo else None
    result = {}
    for person, players in by_person.items():
        if len(players) == 1 and (photo := photos.get(person)):
            code = next(iter(players))
            result[code] = photo if result.get(code, photo) == photo else None
    return {code: photo for code, photo in result.items() if photo}


def fotmob_photos(path, current):
    source = path
    if not path.exists():
        source = path.with_suffix(".tmp")
        with download(BRIDGES, timeout=120) as response, source.open("wb") as out:
            shutil.copyfileobj(response, out)
    with download(FPL_MAP) as response, gzip.open(source, "rt", encoding="utf-8-sig", newline="") as data:
        matches = fotmob_players(io.TextIOWrapper(response, encoding="utf-8-sig", newline=""), data, current)
    if matches and source != path:
        source.replace(path)
    return matches


def refresh(output, bridges):
    # Keep previous matches during an outage or when a player leaves a club.
    feed = json.loads(output.read_text(encoding="utf8")) if output.exists() else {}
    try:
        fpl = read_json(CLASSIC)
    except (OSError, ValueError):
        fpl = read_json(DRAFT)  # No DOB here, so only accept unique full names.
    current = {str(p["code"]) for p in fpl["elements"] if p.get("code")}
    failures = []
    for source, load in [("espn", lambda: espn_photos(fpl)), ("fotmob", lambda: fotmob_photos(bridges, current))]:
        try:
            matches = load()
            if not matches:
                raise ValueError("empty player list")
            owners = defaultdict(set)
            for code, photo in matches.items():
                owners[photo].add(code)
            for code, photo in matches.items():
                if len(owners[photo]) == 1 and 0 < photo < 10**10 and code > 0:
                    feed.setdefault(str(code), {})[source] = photo
            print(f"{source}: {len(matches)} matches")
        except (OSError, ValueError, KeyError, csv.Error, EOFError) as exc:
            failures.append(source)
            print(f"Keeping previous {source} data: {exc}", file=sys.stderr)
    if len(failures) == 2:
        raise RuntimeError("Neither source was available")
    output.write_text(json.dumps(feed, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf8")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        refresh(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(tmp) / "bridges.csv.gz")
