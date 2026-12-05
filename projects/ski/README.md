# Ski Dashboard

Five resorts in Washington and British Columbia. Static GitHub Pages, no paid services, keys, dependencies or scheduled Actions.

- Weather: fetched on page load or Refresh weather from Open-Meteo's free non-commercial forecast API. Five days including today, temperatures in °F, snowfall in inches, gusts in mph. Coordinates and elevations are approximate mountain forecast points, not official resort measurements. Missing values are shown as dashes.
- Operations: dated, manually/ChatGPT-verified snapshots in `data/resorts.json`. Update each resort's status, note, checked date (Pacific YYYY-MM-DD) and source after checking official reports. After the date passes, the badge switches to Check current status. No resort HTML scraping or inference from weather.
- Links: official home and mountain report, plus the source of each dated snapshot.
- Add a resort by adding an entry to the JSON array. Keep status, note and source honest; use Unknown when evidence is missing. 

Run locally with any static HTTP server from the repository root. No build step. Never treat forecasts as operational or road-safety guarantees.
