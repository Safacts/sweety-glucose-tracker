# Interview preparation

## Explain the system

The React interface calls the same-origin Express API. TanStack Query manages remote state and invalidates queries after changes. Vite handles development and builds the static client; Express serves that build. PostgreSQL stores accounts, readings and sessions.

## Follow a request

- **Sign in:** client/api.ts sends JSON to /api/auth/login. server/validation.ts validates it; server/app.ts looks up the user, compares the bcrypt hash, regenerates the session and saves a cookie. The session store is PostgreSQL.
- **Create a reading:** server/app.ts takes the owner from the session, validates date, slot and integer value, then runs a parameterized INSERT. db/migrations defines the foreign key, value and slot checks and unique user/date/slot key. A conflict becomes a readable 409.
- **Read history:** the API applies the same owner and filter predicates to the page and count. client/HistoryFilters.tsx and client/HistoryList.tsx drive the view.
- **Generate a report:** server/dates.ts resolves calendar ranges; SQL computes min, max, count and mean per user. The trends route groups by date. client/ReportChart.tsx shows missing days as gaps.

## Likely questions

**Why PostgreSQL?** It is the required database and supplies transactions, constraints and persistent sessions. Docker is optional; a native instance works too.

**Why both validation layers?** The UI gives immediate feedback, but clients can bypass it. The API validates independently and database constraints protect concurrent writes.

**Why four slots?** The assessment models fasting and after-meal readings. A slot check plus uniqueness makes the limit race-safe.

**How is access isolated?** Queries use the authenticated session's user ID, not an owner supplied in JSON. Password hashes never leave the server.

**How is the average calculated?** The summary averages individual readings, rounded to one decimal. A trend point averages one day's readings; averaging those points would not necessarily equal the overall average.

**What would you change for production?** Review privacy and retention, HTTPS and cookie configuration, operational monitoring, backups and shared rate limiting. This project is not a clinical decision system.

## Demonstrate verification

Run npm run build and npm test with a dedicated sweety_test database. Tests truncate that database's tables. See verification.md for actual results and CI links.
