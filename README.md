# Sweety · Blood Glucose Tracker

[![Sweety CI](https://github.com/Safacts/sweety-glucose-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Safacts/sweety-glucose-tracker/actions/workflows/ci.yml)

A personal glucose journal for the Kenpath assessment: record four daily slots, manage private readings and explore calendar-based reports. This is not medical advice.

## Screenshots

Synthetic demo data only.

| Desktop | Mobile |
|---|---|
| ![Desktop overview](docs/screenshots/overview-desktop.png) | ![Mobile overview](docs/screenshots/overview-mobile.png) |

<details>
<summary>History, reports and profile</summary>

![History filters](docs/screenshots/history-filters.png)
![Daily report](docs/screenshots/report-daily.png)
![Month-to-date report](docs/screenshots/report-month-to-date.png)
![Previous-month report](docs/screenshots/report-previous-month.png)
![Profile dashboard](docs/screenshots/profile-dashboard.png)
</details>

[Browse the complete categorized screenshot gallery](docs/screenshots/README.md).

## Features and stack

Register and sign in; add, edit and delete readings; filter and paginate history; view daily, month-to-date and previous-month reports and profile insights.

React, TypeScript, Vite, TanStack Query and Recharts power the interface. Node.js and Express serve the API; Zod validates requests, bcrypt hashes passwords, and PostgreSQL stores users, readings and sessions.

## Quick start

### A. Docker Compose (recommended)

Install Docker with Compose, then:

~~~sh
git clone https://github.com/Safacts/sweety-glucose-tracker.git
cd sweety-glucose-tracker
docker compose up --build -d --wait
docker compose exec app npm run db:seed
~~~

Open http://127.0.0.1:3000. The last command optionally seeds synthetic data. Migrations run on app startup. Compose supplies local-only defaults and persists PostgreSQL in a named volume. Ports 3000 and 5432 must be free.

~~~sh
docker compose down
~~~

This retains the volume. Do not add -v if you want to keep data.

### B. Native PostgreSQL (no Docker)

Install Node.js 22.12+ (24 recommended), npm and PostgreSQL 17. Ensure PostgreSQL command-line tools are on PATH. Clone anywhere:

~~~sh
git clone https://github.com/Safacts/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm ci
~~~

Copy the template on macOS/Linux:

~~~sh
cp .env.example .env
~~~

Or in Windows PowerShell:

~~~powershell
Copy-Item .env.example .env
~~~

Create two databases using your PostgreSQL role (replace YOUR_POSTGRES_USER):

~~~sh
createdb -U YOUR_POSTGRES_USER sweety
createdb -U YOUR_POSTGRES_USER sweety_test
~~~

Edit .env: set DATABASE_URL to your app database connection and TEST_DATABASE_URL to the separate test database, for example postgresql://USER:PASSWORD@localhost:5432/sweety and the same URL ending in /sweety_test. URL-encode special characters in credentials. Generate a random SESSION_SECRET and paste it into .env:

~~~sh
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
~~~

~~~sh
npm run db:migrate
npm run db:seed
npm run build
npm start
~~~

Seeding is optional. Open http://127.0.0.1:3000. Stop with Ctrl+C; stop PostgreSQL using your installation's service manager if desired.

### Synthetic demo login

demo@sweety.example / SweetyDemo123! — for local demonstration only. Never use real patient information.

## Configuration and portability

PostgreSQL is required in every mode; Docker is optional. SQLite is intentionally unsupported because PostgreSQL is an assessment requirement. DATABASE_URL can target local, containerized or appropriately configured managed PostgreSQL. Create the database and grant the app role access before migration. Managed services may require TLS and provider-specific settings.

| Variable | Purpose |
|---|---|
| DATABASE_URL | Application PostgreSQL connection |
| TEST_DATABASE_URL | Dedicated sweety_test database; tests truncate its tables |
| SESSION_SECRET | Random signing secret, at least 32 characters |
| PORT / HOST | Listener; defaults to 3000 / 127.0.0.1 |
| APP_TIME_ZONE | Calendar timezone; default Asia/Kolkata |
| NODE_ENV / COOKIE_SECURE | Runtime mode and secure cookie setting |
| APP_ORIGIN / TRUST_PROXY | HTTPS origin and trusted proxy hops for production configuration |
| ALLOW_DEMO_SEED | Explicit production seed opt-in; leave false locally |

Keep .env private. Compose uses its own database URL; SESSION_SECRET and APP_TIME_ZONE can be set in .env. Migrations are tracked transactionally; seeding does not replace existing records.

## Architecture and schema

The browser calls a same-origin Express JSON API. PostgreSQL stores users, glucose_readings and user_sessions; schema_migrations tracks SQL migrations. A foreign key connects readings to users. A unique (user_id, reading_date, time_slot) key and four-slot check enforce the daily limit under concurrent writes. A trigger rejects future dates. See [architecture](docs/architecture.md) for flows and decisions.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Database health |
| POST | /api/auth/register, /api/auth/login, /api/auth/logout | Account and session lifecycle |
| GET | /api/auth/me | Current account |
| GET, POST | /api/readings | History or create |
| GET, PATCH, DELETE | /api/readings/:id | Read, update or delete an owned reading |
| GET | /api/reports/:type | daily, month-to-date or monthly; optional date |
| GET | /api/reports/trends | Daily averages; type=month-to-date or monthly and date |

History accepts inclusive from, to, min, max, slot, page and limit. Reading bodies contain date, slot and integer value (40–600 mg/dL).

## Validation, security and reporting

Zod validates inputs independently of the UI. Database checks enforce values, slots and uniqueness. Bcrypt hashes passwords; HTTP-only SameSite cookies identify server-side sessions. Parameterized SQL scopes data to the session user. Origin checks, JSON-only writes, request limits, rate limiting and security headers add protection.

Daily means the selected date. Month-to-date runs from the first of the selected month through that date; previous month means the full preceding calendar month. Min, max, count and the arithmetic mean (rounded to one decimal) use individual readings. Trend points are daily averages; missing dates are gaps, not zero. Empty periods have no glucose statistics.

## Testing

With a dedicated PostgreSQL test database configured:

~~~sh
npm test
npm run build
npm audit
~~~

**Last verified:** 72/72 tests passed against native and Docker PostgreSQL; build passed and npm audit found zero known vulnerabilities. Vite reports a non-blocking large-chunk warning. See [verification](docs/verification.md) and [CI](https://github.com/Safacts/sweety-glucose-tracker/actions).

## Project layout

~~~text
client/          React views, forms and charts
server/          Express routes, validation and calendar logic
db/migrations/   Versioned SQL
db/seed.ts       Synthetic demo data
tests/           API and frontend tests
scripts/         Local convenience scripts
docs/            Architecture, verification and presentation
~~~

## Trade-offs and limitations

This is not a clinical system. Production healthcare use requires separate privacy, security and compliance review. The in-memory rate limiter is intended for a single process. Recharts contributes to the bundle-size warning.

## Further reading

- [Architecture and request flows](docs/architecture.md)
- [Verification record](docs/verification.md)
- [Demonstration script](docs/submission.md)
- [Interview preparation](docs/interview.md)

### Windows and hybrid convenience

On Windows, scripts/setup-native.ps1 and scripts/start-native.ps1 automate local setup. scripts/start-hybrid.ps1 runs Vite and Express with Docker PostgreSQL; stop with Ctrl+C, then scripts/stop-hybrid.ps1. scripts/start-docker.ps1 -Demo and scripts/stop-docker.ps1 wrap Compose. The portable commands above do not require these scripts.
