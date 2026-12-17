# Sweety — Blood Glucose Tracker

Sweety is a personal glucose journal built for the Kenpath Junior Full Stack Developer assessment. It supports four daily time slots, a private reading history, and reports for a selected day, month-to-date, and the previous calendar month. It is for tracking, not diagnosis or treatment. Use only synthetic data in public demonstrations.

## Technology

React + TypeScript + Vite, TanStack Query, Recharts, Express 5 + TypeScript, PostgreSQL 17, parameterized SQL (`pg`), bcrypt, PostgreSQL-backed HTTP-only sessions, Zod, Vitest, Supertest, React Testing Library, Docker Compose, GitHub Actions. The UI uses responsive CSS rather than adding a styling framework.

## Quick start (Docker)

Prerequisites: Git, Docker with Compose v2. From the repository root:

```sh
docker compose up --build -d
docker compose exec app npm run db:seed
```

Open `http://localhost:3000`. The database runs migrations at app startup. To stop: `docker compose down` (keeps data). To intentionally remove local demo data: `docker compose down -v`.

Demo account (synthetic readings): `demo@sweety.example` / `SweetyDemo123!`. The credentials are deliberately public for the local demo only. Do not reuse them for real accounts or public patient data.

## Local developer setup

Prerequisites: Node.js 24 LTS (22.12+ also supported by the intended stack), npm, PostgreSQL 17 or Docker.

```sh
npm ci
# Copy .env.example to .env and set a unique SESSION_SECRET.
docker compose up -d db
npm run db:migrate
npm run db:seed
npm run dev
```

Windows PowerShell: `Copy-Item .env.example .env`. macOS/Linux: `cp .env.example .env`. Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste into `.env`.

Open `http://localhost:5173`; Vite proxies `/api` to the Express server at port 3000. If running with a native PostgreSQL installation instead of Docker, create a PostgreSQL role and databases `sweety` and `sweety_test`, then update the two database URLs in `.env`.

To run a built frontend served by Express: `npm run build` followed by `npm start` (database and migration still required). Do not expose the local HTTP configuration directly to the internet. For HTTPS deployment, configure `NODE_ENV=production`, `COOKIE_SECURE=true`, a strong unique `SESSION_SECRET`, `APP_ORIGIN` matching the public origin, and `TRUST_PROXY=1` only if there is a trusted single reverse proxy. Use a secure database connection appropriate to your hosting environment.

## Tests

```sh
npm test
npm run build
```

The integration suite uses a dedicated `sweety_test` database and **truncates its data**. Never point `TEST_DATABASE_URL` at a real database. The Docker database creates the test database automatically on first initialization; if using an existing volume, run `docker compose exec db createdb -U sweety sweety_test` if it does not exist. Set `TEST_DATABASE_URL` before running tests; otherwise the test suite fails with an actionable error. The CI workflow provisions PostgreSQL and sets this variable.

Unit tests cover calendar boundaries, invalid values and bcrypt password-length limits. Integration tests cover authentication, database constraints, concurrent duplicate writes, cross-user isolation, CRUD, pagination and report calculations. UI tests cover reading-form input and error handling.

## API

All requests are same-origin JSON. Protected endpoints use the session cookie and derive ownership from the authenticated session. Reading body: `{"date":"2026-10-15","slot":"morning","value":110}`. IDs are strings (PostgreSQL bigint). The API returns error objects with an `error` message and, for validation failures, a `details` array.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create and sign into account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out (send `{}`) |
| GET | `/api/auth/me` | Session identity and current date |
| GET | `/api/readings?page=1&limit=20` | Paginated own readings |
| POST | `/api/readings` | Create a reading |
| GET | `/api/readings/:id` | Fetch owned reading |
| PATCH | `/api/readings/:id` | Update a reading (full editable payload) |
| DELETE | `/api/readings/:id` | Delete owned reading |
| GET | `/api/reports/daily?date=2026-10-15` | Day summary and slot readings |
| GET | `/api/reports/month-to-date?date=2026-10-15` | Oct 1–15 summary |
| GET | `/api/reports/monthly?date=2026-10-15` | Sep 1–30 summary |
| GET | `/api/reports/trends?date=2026-10-15` | Month-to-date daily averages |
| GET | `/api/health` | Database readiness check |

## Design and validation

The database has `users`, `glucose_readings` and `user_sessions`. A checked slot vocabulary and `UNIQUE(user_id, reading_date, time_slot)` enforce at most four readings per user per day, even under concurrent requests. The database also checks the integer glucose range. Zod validates the same rules in the API, including calendar dates and future dates. The browser provides readable feedback. Every reading and report query scopes by authenticated user ID and uses parameterized queries.

Passwords are hashed using bcrypt with cost 12, and the session is regenerated on login/registration. Session cookies are HTTP-only, SameSite=Lax, and Secure in production. Mutations require JSON for POST/PATCH and reject cross-site browser requests. Helmet, login rate limiting and explicit production configuration provide baseline protections. The public demo must not collect actual medical records.

Reports use the selected date, not the current date: daily is one day, month-to-date starts on day 1, and monthly means the full previous calendar month. PostgreSQL computes max, min, average rounded to one decimal, and count; missing data is represented by `null` statistics and zero count. The configured `APP_TIME_ZONE` defines today, defaulting to Asia/Kolkata. All reading dates are calendar dates, not timestamps.

## Notes and assumptions

- Registration signs the user in immediately; passwords are limited to 72 UTF-8 bytes because of bcrypt's input limit. Email is normalized to lowercase.
- Each reading stores a date and named slot, not a clock timestamp; PATCH accepts the complete editable reading rather than partial fields.
- The previous-month report is relative to the selected date. The chart shows daily averages for the month-to-date; it does not interpret glucose values medically.
- Pagination, charting, Docker and reading-form tests are included as bonus features. Redis, BullMQ and doctor access are intentionally deferred to keep the required scope focused.
- A future production version would add password recovery, stronger auditing/operational controls, per-user time zones, accessibility audits, and appropriate healthcare privacy/compliance review.
- A fresh install must generate and commit `package-lock.json`. Run the build, all tests and a browser smoke test before submitting. This initial implementation was authored without network access to npm or a running PostgreSQL/Docker environment; runtime behavior and dependency resolution are not yet verified.

## Submission evidence

See docs/architecture.md for decisions and docs/submission.md for the demo script, interview explanation and email draft. Suggested flow: register/login, add a valid reading, show duplicate and invalid-value rejection, edit/delete, demonstrate all three reports, show pagination and chart, then show the passing tests and README. Do not include real personal data. Add evidence links to this section after capture.


## Screenshots

Actual local application using synthetic demo data:

![Desktop dashboard](docs/screenshots/desktop-dashboard.png)

![Mobile dashboard](docs/screenshots/mobile-dashboard.png)
