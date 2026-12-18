# TravelMate frontend

Vite + React 19 + TypeScript single-page app for the TravelMate API.

## Run

1. Start the backend from the repository root in a first terminal:
   `dotnet run --project TravelMate.csproj` (listens on `https://localhost:7186`).
2. Install and start the frontend from the repository root:
   `npm --prefix frontend install`
   `npm --prefix frontend run dev`
3. Open http://localhost:5173.

The dev server (and `npm --prefix frontend run preview` on port 4173) proxies `/api` to
`https://localhost:7186` with certificate verification disabled, so the browser only talks to
the Vite origin. Trust the ASP.NET dev certificate (`dotnet dev-certs https --trust`) if the
backend itself refuses to start.

## Roles

Public registration always creates a **Traveler** account. The **Transport Operator** and
**Admin** roles are assigned server-side only: the demo operator is created with
`dotnet run --project TravelMate.csproj -- --SeedDemo=true` and the printed password, or by
seeding the database directly. Operator/Admin accounts unlock tour and transport management
in the UI; travelers can browse, book, and use companion matching.

## Optional demo data and browser QA

With the API and Vite dev server running and a fresh migrated database:

```powershell
npm --prefix frontend install --no-save playwright-core
$env:DEMO_PASSWORD = "<your local Demo:Password>"
node frontend/scripts/seed.mjs
node frontend/scripts/qa.mjs
```

`seed.mjs` creates sample tours, itineraries, transports, schedules, companion trips,
proposals, and bookings through the public API. `qa.mjs` drives headless Chrome/Edge through
the main user flows and writes screenshots to `frontend/screenshots/` (ignored by git).
Set `CHROME_PATH` if Chrome/Edge is not in a standard location. The seeded demo traveler is
`maya@example.test` with password `TravelMate!2026`.
