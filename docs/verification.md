# Verification record

Historical verification notes below describe earlier revisions. Re-run the documented commands for the current revision; results can change after subsequent edits.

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

## Overview refinement verification

- Production build passed. Full suite: 67/67 on native PostgreSQL and 67/67 on Docker PostgreSQL.
- npm audit: zero known vulnerabilities.
- Docker image rebuilt; app and database healthy on loopback. Hybrid Vite/Express startup and database health passed.
- Browser: selected 18 December then Add Reading defaulted to 18 December; occupied slots disabled, fourth save updated progress and statistics, fifth save disabled. Previous-month report showed November only; month-to-date chart rendered December data.
- Checked 320, 375, 390, 768 and 1440 px: no document horizontal overflow after navigation sizing fix. Captured actual desktop/mobile screenshots with a separate synthetic account.
- Existing records were not deleted or overwritten. No public deployment or submission.

### Profile and history verification
- Build passed; 68/68 tests passed on both native and Docker PostgreSQL.
- Profile dialog opened in the local hybrid browser at 127.0.0.1:5173.
- History supports inclusive date, time-slot and glucose-range filters; API tests cover filtering and user isolation.
- Report summaries calculate min, max and arithmetic mean over the selected calendar period, scoped to the signed-in user.

### Profile dashboard and viewport fit
- Enlarged the profile dialog to use available screen width; compacted spacing and made chart height responsive.
- Browser screenshot at 1030×686 showed the entire profile, statistics and chart without scrolling. Very small screens retain overflow as an accessibility fallback.
- Profile omits account ID and provides month-to-date statistics, daily averages and View reports navigation.

### Final verification — 19 December 2026
- Build passed; 72/72 tests passed on native and Docker PostgreSQL; npm audit reported zero vulnerabilities.
- Clean installation, migrations, seed and build passed using a separate disposable database.
- Docker image rebuilt; application and PostgreSQL healthy. Hybrid startup and native PostgreSQL were verified.
- Browser checks at 360, 390, 768 and 1440px showed no horizontal overflow. Synthetic desktop/mobile screenshots are included.
- Profile uses a wider, viewport-fitting dashboard without a visible scrollbar; short screens retain scroll access.
