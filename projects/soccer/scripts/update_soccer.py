#!/usr/bin/env python3
"""Validate the published soccer snapshot without network access."""

from __future__ import annotations

import json
import sys
from datetime import datetime
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parents[1] / "data" / "soccer.json"
STANDINGS_LIMIT = 5
LEAGUES = (
    {"id": "premier-league"},
    {"id": "la-liga"},
    {"id": "serie-a"},
    {"id": "bundesliga"},
    {"id": "ligue-1"},
)


class UpdateError(RuntimeError):
    pass


def validate_snapshot(payload: dict) -> None:
    leagues = payload.get("leagues")
    if not isinstance(leagues, list) or len(leagues) != len(LEAGUES):
        raise UpdateError("Snapshot must contain exactly five leagues")
    expected_ids = [league["id"] for league in LEAGUES]
    if [league.get("id") for league in leagues] != expected_ids:
        raise UpdateError("Snapshot league order or IDs are inconsistent")
    for league in leagues:
        league_id = league.get("id")
        for key in ("results", "standings", "scorers", "assists"):
            if not isinstance(league.get(key), list):
                raise UpdateError(f"{league_id}: {key} must be an array")
        if not league["results"] or not league["standings"]:
            raise UpdateError(f"{league_id}: results and standings cannot be empty")
        if len(league["standings"]) != STANDINGS_LIMIT:
            raise UpdateError(f"{league_id}: standings must contain exactly {STANDINGS_LIMIT} teams")
        for match in league["results"]:
            if not isinstance(match, dict):
                raise UpdateError(f"{league_id}: result must be an object")
            if not all(isinstance(match.get(key), str) and match[key].strip() for key in ("home", "away")):
                raise UpdateError(f"{league_id}: result has a missing team")
            for key in ("homeScore", "awayScore"):
                value = match.get(key)
                if isinstance(value, bool) or not isinstance(value, int) or value < 0:
                    raise UpdateError(f"{league_id}: result has a malformed score")
            if not isinstance(match.get("scorers"), list):
                raise UpdateError(f"{league_id}: result scorers must be an array")
            date = match.get("date")
            if date is not None:
                try:
                    datetime.strptime(date, "%Y-%m-%d")
                except (TypeError, ValueError) as error:
                    raise UpdateError(f"{league_id}: result has a malformed date") from error
        standing_teams = set()
        for row in league["standings"]:
            team = row.get("team")
            if not isinstance(team, str) or not team.strip() or team in standing_teams:
                raise UpdateError(f"{league_id}: standings teams must be present and unique")
            standing_teams.add(team)
            for key in ("p", "w", "d", "l", "gd", "pts"):
                if isinstance(row.get(key), bool) or not isinstance(row.get(key), int):
                    raise UpdateError(f"{league_id}: standings {key} must be an integer")
            if row["p"] != row["w"] + row["d"] + row["l"] or row["pts"] != row["w"] * 3 + row["d"]:
                raise UpdateError(f"{league_id}: inconsistent standings")
        for key, value_key in (("scorers", "goals"), ("assists", "assists")):
            for leader in league[key]:
                if not all(isinstance(leader.get(field), str) and leader[field].strip() for field in ("player", "team")):
                    raise UpdateError(f"{league_id}: malformed {key} entry")
                value = leader.get(value_key)
                if isinstance(value, bool) or not isinstance(value, int) or value < 0:
                    raise UpdateError(f"{league_id}: malformed {key} total")
        for key in ("resultsUpdatedThrough", "leadersUpdatedThrough"):
            value = league.get(key)
            try:
                datetime.strptime(value, "%Y-%m-%d")
            except (TypeError, ValueError) as error:
                raise UpdateError(f"{league_id}: {key} must be YYYY-MM-DD") from error
        count = league.get("completedMatchCount")
        if count is not None and (isinstance(count, bool) or not isinstance(count, int) or count < 0):
            raise UpdateError(f"{league_id}: completedMatchCount must be a non-negative integer")




def main() -> int:
    try:
        validate_snapshot(json.loads(DATA_FILE.read_text(encoding="utf-8")))
        print("Existing soccer data is valid.")
        return 0
    except (OSError, KeyError, TypeError, json.JSONDecodeError, UpdateError) as error:
        print(f"Soccer validation failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
