# Soccer Dashboard

A lightweight GitHub Pages dashboard for recent results and league snapshots across the Premier League, La Liga, Serie A, Bundesliga and Ligue 1.

## What the site shows

- The 10 most recent completed results available for each league
- A top-five standings snapshot from verified sources
- Dated leading-scorer and assist snapshots
- Explicit messages when scorer or assist details are unavailable
- Scorer-list warnings when the listed goals do not account for the final score

The selected league is stored in the page URL, so refreshing or sharing the link preserves the selection.

## Structure

- `index.html` — page structure
- `css/styles.css` — responsive project styling
- `js/app.js` — data loading, validation, rendering and interactions
- `data/soccer.json` — soccer data used by the dashboard
- `scripts/update_soccer.py` — dependency-free snapshot validator
- `../../.github/workflows/validate-soccer.yml` — read-only validation on soccer data changes

The project remains self-contained and framework-free. GitHub Pages serves the dashboard, while ChatGPT-assisted refreshes update its static JSON; no continuously running backend or database is required.

## Refreshing data

A scheduled ChatGPT task refreshes the dashboard weekly on Tuesday morning (Pacific time). For an additional refresh, ask ChatGPT to refresh the HelloCodex Soccer Dashboard. The old Open Football daily importer is retired because its feed fell behind.

Use reliable, dated public sources with current-season coverage. For example, The Football Desk provides results and standings, while Forepitch and UniqueScores provide player leaders. These are examples, not permanent dependencies. Cross-check conflicting values and ensure each source is current.

1. Read the existing snapshot and retain its schema and league IDs.
2. Update up to 10 recent completed matches, top five standings, leading scorers and assists for each league.
3. Never guess missing data, regress verified dates, or mislabel prior snapshots. Leave unavailable sections empty or retain accurately dated prior values. Match scorers and kickoff times may be unavailable.
4. Record results/standings source and player-leader source separately; use `source`, `sourceUrl` and `leadersSourceUrl`. Keep the snapshot dates and overall update description accurate.
5. Validate before committing only verified changes to `main`. GitHub Pages publishes the static site. Report the commit and any stale or missing data.

The read-only GitHub Action validates changes to the soccer snapshot or validator. It does not fetch, modify or publish data itself. No paid API, key, backend or token is required.

Run the same validation locally:

```bash
python3 projects/soccer/scripts/update_soccer.py --validate-only
```

## Data shape

Each league uses this structure:

```json
{
  "updated": "Refresh time and coverage note",
  "leagues": [
    {
      "id": "premier-league",
      "name": "Premier League",
      "country": "England",
      "resultsUpdatedThrough": "2026-09-05",
      "completedMatchCount": 30,
      "leadersUpdatedThrough": "2026-09-05",
      "source": "Verified results provider",
      "sourceUrl": "https://example.com/results",
      "leadersSourceUrl": "https://example.com/player-stats",
      "results": [],
      "standings": [],
      "scorers": [],
      "assists": []
    }
  ]
}
```

A result contains `date`, `time`, `home`, `away`, `homeScore`, `awayScore` and a `scorers` array. Older manually verified results may omit `date` and `time`; the interface labels them accordingly. A standings entry contains `team`, `p`, `w`, `d`, `l`, `gd` and `pts`.
