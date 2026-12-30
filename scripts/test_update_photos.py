import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from update_photos import espn_player, fotmob_players, refresh


def athlete(player_id, dob="2005-09-06", photo=True):
    return {
        "fullName": "Rene O'Neil", "id": str(player_id), "dateOfBirth": dob + "T00:00Z",
        "headshot": {"href": f"https://a.espncdn.com/i/headshots/soccer/players/full/{player_id}.png"} if photo else None,
    }


class PhotoTests(unittest.TestCase):
    player = {"first_name": "René", "second_name": "O’Neil", "birth_date": "2005-09-06"}

    def test_espn_requires_identity_and_actual_headshot(self):
        wrong = athlete(15, "1995-09-06")
        self.assertEqual(espn_player(self.player, [wrong, athlete(17)]), 17)
        self.assertIsNone(espn_player(self.player, [wrong]))
        self.assertIsNone(espn_player(self.player, [athlete(17, photo=False)]))
        self.assertIsNone(espn_player(self.player, [athlete(17), athlete(18, photo=False)]))
        self.assertIsNone(espn_player({**self.player, "first_name": "Toby"}, [athlete(17)]))
        self.assertIsNone(espn_player({**self.player, "birth_date": None}, [athlete(17), wrong]))

    def test_fotmob_joins_unsorted_ids_and_rejects_ambiguity(self):
        master = io.StringIO("code,transfermarkt\n99,11\n98,22\n97,33\n96,11\n")
        bridges = io.StringIO(
            "a,fotmob,person,111,player\nb,fotmob,person,222,player\n"
            "b,fotmob,person,223,player\nc,fotmob,person,333,coach\n"
            "a,transfermarkt,spieler,11,player\nb,transfermarkt,spieler,22,player\n"
            "c,transfermarkt,spieler,33,player\n"
        )
        self.assertEqual(fotmob_players(master, bridges, {"99", "98", "97"}), {99: 111})

    @patch("update_photos.read_json", return_value={"elements": [{"code": 120}, {"code": 121}]})
    @patch("update_photos.espn_photos", side_effect=TimeoutError())
    @patch("update_photos.fotmob_photos", return_value={120: 82, 121: 91})
    def test_adds_new_player_while_preserving_previous_matches(self, *_):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "photos.json"
            file.write_text('{"120":{"espn":51}}', encoding="utf8")
            refresh(file, None)
            self.assertEqual(json.loads(file.read_text()), {"120": {"espn": 51, "fotmob": 82}, "121": {"fotmob": 91}})
