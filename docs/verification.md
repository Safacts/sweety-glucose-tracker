# Verification record

Windows native: Node 24, PostgreSQL 17.5, C:\sweety-data on 127.0.0.1:55439. Native setup and build passed; 61/61 tests passed using sweety_test.

Docker Desktop Linux engine 29.10.2, Compose 5.8.1, WSL2 docker-desktop. Desktop initially had no connected daemon; starting Desktop restored it. No reset or unrelated volume removal was performed.

- Docker image built; app and PostgreSQL health checks passed. Ports bound to loopback.
- Synthetic login, CRUD, invalid and duplicate values, cross-user isolation and daily report passed through the container app.
- Restarted both Sweety containers; the saved reading persisted in named volume sweety_pgdata.
- 61/61 tests passed against container PostgreSQL in separate sweety_test.
- Hybrid startup, migrations, seed and Vite/Express startup verified against the shared Docker database.
- Native cluster and native .env were retained. No public deployment or email.

## Dependency audit

Before updates, npm audit reported four affected package entries: vitest (critical), transitive tinypool (critical), @vitest/mocker (moderate), and zod (high). Vitest/tinypool and mocker affect development/test tooling, particularly exposed test servers and untrusted mock inputs; do not expose them publicly. Zod is used in the runtime API; oversized constrained collections can cause resource exhaustion, though this API limits JSON to 16 KB and accepts scalar fields.

Updated to Vitest 4.1.12 and Zod 4.6.7, adjusting the Zod error API. These are major upgrades, checked with TypeScript, production build and all tests on both databases. npm audit now reports zero known advisories. No --force used. Review future audit results regularly.
