# HelloCodex

HelloCodex is a GitHub Pages repository containing independent static web projects. The repository root is a simple project portal, and each project lives in its own folder under `projects/`.

## Structure

```text
/
├── index.html
├── assets/
├── .github/workflows/
├── projects/
│   ├── soccer/
│   ├── college-statistics/
│   └── ski/
└── README.md
```

Each project keeps its own HTML, CSS, JavaScript, data, scripts and documentation so it can evolve independently. Project-specific GitHub Actions live in `.github/workflows/` because GitHub requires workflows at the repository level.

## Projects

### Soccer Dashboard

A lightweight European soccer dashboard with weekly ChatGPT-assisted and on-demand refreshes of verified results, standings, scorers and assists. Public sources may change; GitHub Actions validates the static snapshot without fetching data or requiring API keys.

Path: `/projects/soccer/`

### College Statistics

A university and major explorer using public U.S. Department of Education College Scorecard data.

The current site covers a 100-institution U.S. coverage set and bachelor's programs. Users can browse either by university or by major, then sort and filter by earnings, tuition, acceptance rate, state, and institution type. The site shows program-level 1-year and 4-year median earnings where available, plus university-level in-state tuition and acceptance rate.

The 100-school set is a practical inclusion set rather than an official or displayed ranking.

Path: `/projects/college-statistics/`

### Ski Dashboard

Five Pacific Northwest ski resorts with live five-day model forecasts from Open-Meteo, dated operating and snow reports, snowfall comparisons, webcam and official road-condition links. No API keys or backend required.

Path: `/projects/ski/`

## Adding a project

1. Create a folder under `projects/`.
2. Keep project-specific code, data and scripts inside that folder.
3. Add an `index.html` and a short `README.md`.
4. Add a project card to the root `index.html`.
5. Add a repository-level workflow only when scheduled automation is genuinely needed.

Prefer simple, self-contained static projects. Introduce shared infrastructure only when multiple projects genuinely need it.

## GitHub Pages

GitHub Pages serves the repository root as the site root:

- `/` → HelloCodex project portal
- `/projects/soccer/` → Soccer Dashboard
- `/projects/college-statistics/` → College Statistics
- `/projects/ski/` → Ski Dashboard

No continuously running backend server is required. GitHub Actions validates soccer snapshots and may update other static project data when appropriate.
