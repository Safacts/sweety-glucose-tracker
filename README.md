# Sweety — Blood Glucose Tracker

A personal glucose journal for the Kenpath assessment. Track four daily slots, manage private readings and explore daily, month-to-date and previous-month reports. This is not a diagnosis or treatment tool.

## Permanent Windows setup

The normal Git clone is C:\sweety. Install Node.js 22.12+ (24 recommended), npm and PostgreSQL 17 for native mode. Docker Desktop is optional.

~~~powershell
cd C:\sweety
.\scripts\setup-native.ps1
.\scripts\start-native.ps1
~~~

Open http://127.0.0.1:3000. Stop the app with Ctrl+C; stop its database with:

~~~powershell
.\scripts\stop-native-db.ps1
~~~

Setup uses npm ci, generates an ignored .env only if absent, starts the dedicated PostgreSQL 17 cluster at C:\sweety-data on 127.0.0.1:55439, migrates and seeds synthetic records, and builds the client. Re-running preserves data and existing .env. Logs are in C:\sweety-runtime. Keep .env and database backups private. Native mode does not depend on the Codex worktree.

## Docker mode

Requires Docker Desktop running. Stop the native app first (the app uses port 3000).

~~~powershell
.\scripts\start-docker.ps1 -Demo
# Stop without deleting the named volume:
.\scripts\stop-docker.ps1
~~~

Open http://127.0.0.1:3000. Compose binds PostgreSQL to 127.0.0.1:5432 and the app to 127.0.0.1:3000. The app applies migrations on startup; -Demo runs the idempotent synthetic seed. Do not use down -v unless you intentionally want to delete the Docker database. Native and Docker databases are separate.

## Hybrid development

From C:\sweety, run npm ci once. Stop the native app and full Docker app first. Hybrid uses the same Docker database and named volume as full Docker mode; it never changes .env or the native cluster.

~~~powershell
.\scripts\start-hybrid.ps1 -Seed
# Open http://127.0.0.1:5173
# Ctrl+C stops Vite and Express, then:
.\scripts\stop-hybrid.ps1
~~~

Omit -Seed to preserve the existing data without adding demo rows. The script waits for PostgreSQL, ensures the separate test database exists, migrates, temporarily overrides connection variables and restores them on exit. Stop the full Docker app before switching to hybrid; stop hybrid before starting full Docker. Native PostgreSQL on 55439 can remain running. Ports 3000, 5173 and 5432 must be free or owned by the relevant Sweety service.
## Demo login

Email: demo@sweety.example  
Password: SweetyDemo123!

Synthetic local demo only. Never use real patient information in this assessment.

## Database and tests

PostgreSQL stores users, glucose_readings and user_sessions. Four allowed slots plus a unique user/date/slot key enforce the daily limit under concurrent writes. Bcrypt hashes passwords. Sessions use HTTP-only cookies; API queries are scoped to the session user. Reports aggregate calendar dates in the configured APP_TIME_ZONE.

~~~powershell
npm run build
npm test
~~~

Tests require TEST_DATABASE_URL pointing to a dedicated sweety_test database. Integration tests truncate its tables; never point it at production. Native setup configures this in .env. Docker mode can run tests using the hybrid environment variables above.

## Structure

- client/ — React dashboard, forms and dialogs
- server/ — Express API, validation and calendar logic
- db/migrations/ — versioned SQL; db/seed.ts — synthetic data
- scripts/ — native and Docker lifecycle commands
- tests/ — Vitest, Supertest and React Testing Library
- docs/ — architecture, verification, screenshots and submission draft

## Verification

68 tests passed against both native and container PostgreSQL. Docker image build, health, API smoke and restart persistence were verified. See docs/verification.md for details.

## Troubleshooting

- Port in use: stop the conflicting app or database; do not kill unrelated processes.
- PostgreSQL not found: install version 17 or add its bin directory to PATH.
- Authentication failure: preserve .env and the data directory; verify the existing cluster credentials rather than deleting data.
- Docker connection failure: start Docker Desktop. Docker mode requires the daemon.
- Tests failing on database connection: check TEST_DATABASE_URL and ensure it names sweety_test.
- PowerShell policy: use an approved local execution policy; do not disable system security globally.

## Screenshots

![Desktop](docs/screenshots/desktop-dashboard.png)
![Mobile](docs/screenshots/mobile-dashboard.png)

See docs/architecture.md for decisions and API design, docs/submission.md for the demo script, interview notes and email draft. API routes include /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/me, /api/readings, /api/readings/:id and /api/reports/{daily,month-to-date,monthly,trends}. No public deployment is required.


## Daily entry and reports

Overview supports inline save/edit for each of the four slots, with daily progress and a compact summary. Add Reading defaults to the selected Overview date and checks occupied slots before saving. The server and PostgreSQL remain authoritative for validation and concurrent duplicates.

Reports show individual daily values as bars and daily averages for month-to-date or the entire previous month. Missing dates are not zero; a single recorded day is shown as a chart point. History groups each server-paginated page by date (a date can continue on the next page).

Updated screenshots, using a separate synthetic review account:

![Desktop overview](docs/screenshots/overview-desktop.png)
![Mobile overview](docs/screenshots/overview-mobile.png)

## Profile, history filters and report semantics

`GET /api/auth/me` returns the signed-in user's ID, name, email and creation date; it never returns the password hash. Profile information is read-only. All reading and report queries are scoped to the authenticated session.

`GET /api/readings` accepts optional `from` and `to` (inclusive ISO dates), `slot` (`morning`, `breakfast`, `lunch`, `dinner`), `min` and `max` (inclusive whole mg/dL, 40–600), plus `page` and `limit`. Reversed ranges are rejected. The returned total uses the same filters as the page.

Daily reports include only the selected calendar date; month-to-date runs from the first of that month through the selected date; monthly means the entire previous calendar month. SQL calculates max, min, count and the arithmetic mean rounded to one decimal over individual readings, not an average of daily averages. Empty periods return count zero and null statistics. Calendar dates use APP_TIME_ZONE for the definition of today; the API does not convert stored dates into UTC instants.

## Branch workflow

Develop and commit changes directly in the normal `C:\sweety` checkout on `development-v1`. Promote verified changes to `deployment-v1` for staging, then to `main` only after reviewing the diff and validation results. Preserve unrelated worktrees and do not force-push. Public deployment and submission email require separate approval.

## Final verification — 19 December 2026

- Production build passed; 72/72 tests passed against both native and Docker PostgreSQL.
- npm audit: 0 known vulnerabilities. Docker image rebuilt; app and database healthy on loopback.
- Clean npm ci, migrations, synthetic seed and build passed in a disposable installation and separate database.
- Browser: synthetic login, registration, logout, profile/report navigation, report periods, history and pagination checked. No horizontal overflow at 360, 390, 768 and 1440px.
- Final synthetic screenshots: [desktop](docs/screenshots/final-desktop.png) · [mobile](docs/screenshots/final-mobile.png).
- Local only; no public deployment or submission email.
