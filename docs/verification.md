# Verification record

Baseline and permanent Windows clone: Node 24.17.0, PostgreSQL 17.5.

- From C:\sweety: npm ci, migration, synthetic seed and npm run build passed.
- npm test: 61/61 passed across 4 files, including 26 real PostgreSQL API tests.
- Native server on loopback: demo login, dashboard, chart and add reading verified in browser; mobile 390px layout and dialog inspected. CRUD and reports covered by integration tests.
- PostgreSQL data preserved from the previous stopped local cluster at C:\sweety-data, with separate sweety and sweety_test databases. Native authentication uses SCRAM.
- Docker CLI exists but Docker Desktop daemon was unavailable. Compose runtime not verified.
- Vite reports a large bundle warning. npm audit reported four advisories (one high production Zod advisory); review dependency upgrades before any public deployment.
- No public deployment or email sent.
