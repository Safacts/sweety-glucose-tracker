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

Stop the native app and Docker app. Start only Docker PostgreSQL, then run Vite and Express with hot reload. Run native setup once to create .env, or create it from .env.example with a unique SESSION_SECRET. Override database URLs in the current shell:

~~~powershell
docker compose up -d db
$env:DATABASE_URL = 'postgresql://sweety:sweety_local@127.0.0.1:5432/sweety'
$env:TEST_DATABASE_URL = 'postgresql://sweety:sweety_local@127.0.0.1:5432/sweety_test'
npm run db:migrate
npm run db:seed
npm run dev
~~~

Open http://localhost:5173. Ctrl+C stops development servers; docker compose down stops the database without deleting its volume. Remove shell overrides with Remove-Item Env:DATABASE_URL, Env:TEST_DATABASE_URL before using native scripts in that shell.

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

The previous baseline passed 61 tests, including 26 PostgreSQL integration tests, and GitHub Actions build/test. See docs/verification.md for evidence and limitations. Local native verification is recorded there after setup.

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
