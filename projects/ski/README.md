# Ski Dashboard

Five resorts in Washington and British Columbia. Static GitHub Pages, no paid services, API keys, dependencies or scheduled GitHub Actions.

- Weather: Open-Meteo free non-commercial API, fetched on page load or Refresh weather. Five displayed days (eight fetched to cover the next full weekend); temperatures °F, snowfall inches, gusts mph. Forecast points are approximate on-mountain elevations, not resort measurements.
- Comparison: ranks model snowfall totals for today plus two/four following days, or the upcoming Saturday and Sunday. Missing days make the total unavailable; no ski quality or opening inference.
- Operations: dated verified snapshots in `data/resorts.json`. Status, note, checked date (Pacific YYYY-MM-DD), source. Old status badges expire after the checked day. Scheduled operations must be labeled planned.
- Measurements: `metrics` holds report date, source, location, lifts/trails actually open (number or null), baseIn/snow24In (inches or null). Never substitute scheduled lifts or modeled snowfall for observed values. Report dates are independent of status check dates. Missing values appear as dashes.
- Links: official resort, mountain report, webcams, road conditions (WSDOT or DriveBC). Mission Ridge webcam link is the official app page; road link covers WA passes rather than local access road.
- Add resorts as JSON entries; keep the same fields. To refresh operations, verify official sources first; use dated resort-supplied reports from reliable ski-condition aggregators when official pages lack numeric data. Preserve the actual report date and location; use optional `metrics.snowSource` for a different same-day snowfall source. Retain an older verified snapshot rather than guessing. Then and update only the JSON, leaving unknown values null. Never advance a measurement date without dated evidence.

Run locally via a static HTTP server. No build step. Confirm official road and resort conditions before travel.
