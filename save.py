#!/usr/bin/env python3
"""Check a list of expected starters and merge it into team-news.json.

    python3 save.py new.json

new.json holds {"gw": 20, "players": [{"id": 82, "name": "Kelleher", "club": "BRE", "starts": "yes",
"text": "<one Hebrew sentence>", "sources": [{"name": "Sports Mole", "url": "https://..."}]}]}.
The id can be left out when the name and the club lead to one player. Players already saved for the same
gameweek stay, and a row about one of them replaces the old one.

The site silently drops a row that breaks its rules (src/lib/market/team-news.ts on main) and ignores a file
about another gameweek, so here both are refused with a reason. When anything is wrong, nothing is written.
"""

import json
import re
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

FPL = "https://draft.premierleague.com/api/bootstrap-static"
TARGET = Path(__file__).with_name("team-news.json")
STARTS = ("yes", "doubt", "no")
LETTERS = str.maketrans({"ø": "o", "ł": "l", "ı": "i", "đ": "d", "ß": "ss", "æ": "ae"})


def words(*names):
    """The plain words of a name, so "Ruben Dias" and "Rúben dos Santos Gato Alves Dias" can meet."""
    text = unicodedata.normalize("NFKD", " ".join(names).casefold())
    return set(re.findall(r"[a-z]+", "".join(c for c in text if not unicodedata.combining(c)).translate(LETTERS)))


def read_fpl():
    with urlopen(Request(FPL, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as response:
        data = json.load(response)
    now = datetime.now(timezone.utc)
    later = [e for e in data["events"]["data"] if datetime.fromisoformat(e["deadline_time"]) > now]
    if not later:
        raise SystemExit("There is no gameweek left to save.")
    clubs = {t["id"]: t["short_name"] for t in data["teams"]}
    players = {
        p["id"]: {
            "name": p["web_name"],
            "club": clubs[p["team"]],
            "words": words(p["web_name"], p["first_name"], p["second_name"]),
        }
        for p in data["elements"]
    }
    return later[0], players


def find_player(row, players):
    """The id of the player this row is about. Without an id, the name and the club must lead to one player."""
    given, name, club = row.get("id"), str(row.get("name") or ""), row.get("club")
    clubs = sorted({p["club"] for p in players.values()})
    if club and club not in clubs:
        raise ValueError(f"club must be one of {', '.join(clubs)}")
    if given is not None and not isinstance(given, int):
        raise ValueError("id must be a number")

    called = {w for w in words(name) if len(w) > 2} or words(name)
    near = [i for i, p in players.items() if called & p["words"] and club in (None, "", p["club"])]
    if given in near:
        return given
    exact = [i for i in near if words(name) <= players[i]["words"]]
    if given is None and len(exact) == 1:
        return exact[0]

    label = lambda i: f"{i} = {players[i]['name']} ({players[i]['club']})"
    options = ", ".join(map(label, (exact or near)[:5])) or "nobody"
    wrong = "" if given is None else f"{label(given)}. " if given in players else f"there is no id {given}. "
    raise ValueError(f"{wrong}Called {name!r}{f' in {club}' if club else ''}: {options}")


def source_problem(source):
    name, url = (source.get("name"), source.get("url")) if isinstance(source, dict) else (None, None)
    if not isinstance(name, str) or not 0 < len(name.strip()) <= 60:
        return "a source needs a name of at most 60 characters"
    if not isinstance(url, str) or len(url) > 400 or re.search(r"\s", url) or urlsplit(url).scheme != "https" or "." not in urlsplit(url).netloc:
        return f"the link of {name} must be a full https address"
    return None


def check(row, players):
    """The row as the site reads it, or None and everything that is wrong with it."""
    if not isinstance(row, dict):
        return None, ["not a player row"]
    wrong, player = [], None
    try:
        player = find_player(row, players)
    except ValueError as error:
        wrong.append(str(error))

    text, sources = row.get("text"), row.get("sources")
    if row.get("starts") not in STARTS:
        wrong.append(f"starts must be one of {', '.join(STARTS)}")
    if not isinstance(text, str) or not 0 < len(text.strip()) <= 200 or not re.search("[א-ת]", text):
        wrong.append("text must be a Hebrew sentence of at most 200 characters")
    if not isinstance(sources, list) or not 1 <= len(sources) <= 4:
        wrong.append("1 to 4 sources are needed")
    else:
        wrong += filter(None, map(source_problem, sources))
    if wrong:
        return None, wrong
    return {
        "id": player,
        "name": players[player]["name"],
        "starts": row["starts"],
        "text": text.strip(),
        "sources": [{"name": s["name"].strip(), "url": s["url"]} for s in sources],
    }, []


def dump(gw, at, rows):
    lines = ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in rows)
    return f'{{\n  "gw": {gw},\n  "at": "{at}",\n  "players": [\n{lines}\n  ]\n}}\n'


def main(path):
    try:
        new = json.loads(Path(path).read_text("utf-8"))
        gw, given = new["gw"], new["players"]
    except (ValueError, KeyError, TypeError) as error:
        raise SystemExit(f'Not saved. {path} must be JSON with "gw" and "players": {error!r}')

    event, players = read_fpl()
    if gw != event["id"]:
        raise SystemExit(f"Not saved. The next gameweek is {event['id']} (deadline {event['deadline_time']}), and this list is about {gw}.")
    if not isinstance(given, list) or not given:
        raise SystemExit("Not saved. There are no players in the list.")

    checked = [(row, *check(row, players)) for row in given]
    wrong = [f"- {row.get('name') if isinstance(row, dict) else row}: {p}" for row, _, found in checked for p in found]
    rows = [row for _, row, _ in checked if row]
    ids = [row["id"] for row in rows]
    wrong += [f"- {players[i]['name']} ({i}) appears more than once" for i in sorted(set(ids)) if ids.count(i) > 1]
    if wrong:
        raise SystemExit("Not saved. Fix these, or leave the player out:\n" + "\n".join(wrong))

    old = json.loads(TARGET.read_text("utf-8"))
    before = {row["id"]: row for row in old["players"]} if old["gw"] == gw else {}
    after = before | {row["id"]: row for row in rows}
    TARGET.write_text(dump(gw, datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), after.values()), "utf-8")

    for row in rows:
        mark = "same" if before.get(row["id"]) == row else "changed" if row["id"] in before else "new"
        print(f"{row['id']:>4}  {row['name']} ({players[row['id']]['club']})  {row['starts']}  {mark}")
    print(f"Ready: gameweek {gw}, {len(after)} players. Commit team-news.json and push it to the branch team-news.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
