# Story Point Calibration — Kanban Baseline Studio

A client-only, screen-share-friendly web app for recalibrating a team's relative sizing baseline as they transition to **Kanban**. Everything runs 100% locally in the browser—no backend, no database, and no corporate ticket data ever leaves your laptop.

## Quick Start (Docker Compose — Recommended)

Runs on any laptop with Docker installed (uses **Node 26** to build and Nginx to serve):

```bash
docker compose up --build
```

Then open **http://localhost:8080** in your browser.

- Custom port: `PORT=3000 docker compose up --build`
- Run in background: `docker compose up -d --build`
- Stop: `docker compose down`
- Hot-reload dev mode inside Docker: `docker compose --profile dev up --build` (opens on **http://localhost:5173**)

## Local Development (Without Docker)

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Key Features

- **Interactive Calibration Line:** Drag issue cards from the **Unplaced Deck** onto any exact spot along the continuous horizontal spectrum (*Simpler / Smaller* → *More Complex / Larger*). Cards stack vertically without overlapping and pin down to their exact drop coordinate.
- **Spotlight Mode:** Switch the bottom deck from **Strip** to **Spotlight** to focus the whole team on one ticket at a time with full description, skip controls, and direct drag-onto-line placement.
- **Customizable Scale Dividers & Kanban Split Zone:** Partition the spectrum into `1, 2, 3, 5, 8` + **"Too Big → Split"**, switch presets (**T-Shirt Sizes**, **Kanban Right-Sizing**), rename buckets inline, or dynamically **add/remove buckets** and toggle split zones.
- **Blind Mode → Reveal History (`B`) & Kanban SLE Insights:** Hide old points and cycle times while placing cards, then reveal history and open **Insights** to see 85th-percentile Kanban SLE cycle times, % of work needing splitting, and an Old Points vs. New Bucket scatter matrix.
- **Color-By, Dark Mode & Presentation Mode (`F`):** Color cards by **Issue Type**, **Primary Label**, or **Old Story Points**; switch between Light and Dark themes; and toggle fullscreen **Presentation Mode (`F`)** for reviews or screenshots.
- **Multi-Session Switcher & Smart CSV Import:** Keep multiple calibration boards saved locally in the browser, download a **Sample CSV Template**, drag-and-drop CSVs (including Jira CSV exports), or export to **Markdown**, **Recalibrated CSV**, **JSON**, or **Print / Save PDF**.

## Keyboard Shortcuts

- `B` — Toggle Blind Mode / Reveal History
- `D` — Toggle Scale Bucket Dividers
- `F` — Toggle Presentation Mode
- `Ctrl+Z` / `Cmd+Z` — Undo
- `Ctrl+Shift+Z` / `Cmd+Shift+Z` — Redo
- `Esc` — Close drawer/modal or exit Presentation Mode
