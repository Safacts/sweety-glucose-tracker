# Verification record

## Current documentation revision

The application code and dependencies remain at the behavior verified for 7823f30. The documentation refresh reran:

| Check | Result |
|---|---|
| npm run build | Passed; Vite reports a non-blocking large-chunk warning |
| npm test, native PostgreSQL | 72/72 passed |
| npm test, Docker PostgreSQL | 72/72 passed |
| npm audit | 0 known vulnerabilities |

Tests require a dedicated sweety_test database and truncate its tables. Never use application data for tests.

## Previously verified runtime checks

At 7823f30, a clean npm ci, migrations, synthetic seed and build passed in a separate installation/database. Docker Compose app and database health passed; restart persistence, login, CRUD, validation and isolation were verified. Native and hybrid modes were checked without resetting existing data. The browser was checked at 360, 390, 768 and 1440 pixels, with no horizontal overflow. Physical touch hardware was not tested.

The three [CI runs](https://github.com/Safacts/sweety-glucose-tracker/actions) for 7823f30 completed successfully: [development](https://github.com/Safacts/sweety-glucose-tracker/actions/runs/50455328379), [deployment](https://github.com/Safacts/sweety-glucose-tracker/actions/runs/50455332767), [main](https://github.com/Safacts/sweety-glucose-tracker/actions/runs/50455336793). Check the workflow page for the current revision.

## Limitations

The Vite bundle-size warning is non-blocking. The app is a personal assessment journal, not a clinical system. Production healthcare use requires separate security, privacy, retention and operational review. The rate limiter is process-local. Docker defaults are local demonstration settings, not production credentials.

## Historical milestones

Earlier revisions passed 61, then 67 and 68 tests on both PostgreSQL modes. These are historical counts, not the current suite size. No public deployment or submission email was performed.
