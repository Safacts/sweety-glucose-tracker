# Demo and interview notes

## 2–3 minute demonstration script

1. **0:00–0:20** — Open the local app and sign in with the synthetic demo account listed in the README. Explain that this is a personal journal, not a diagnostic tool.
2. **0:20–0:50** — Select a date on Overview. Show the four slots and daily progress; add or edit an available reading. Explain that duplicate slots are rejected by the database even if requests arrive together.
3. **0:50–1:15** — Open History, apply a date/slot/value filter and navigate pages. Open the custom delete confirmation, then cancel to preserve the demo data.
4. **1:15–1:45** — Switch between daily, month-to-date and previous-month reports. Point out the count, range and average; explain that the trend plots daily averages and missing dates are not zero readings.
5. **1:45–2:05** — Open the profile overview to show the signed-in account and month-to-date insights. Return to reports from the profile.
6. **2:05–2:30** — Show the migration's unique key, the API's session-scoped query and the test commands in the README. Use only actual test output if demonstrating a run.

## Interview explanation

React and Vite provide the interface; TanStack Query manages server state. Express validates JSON and uses parameterized PostgreSQL queries. Bcrypt hashes passwords; registration and login rotate the session ID. An HTTP-only, SameSite cookie identifies a PostgreSQL-backed session. Reading ownership comes from that session, not the request body. Logout destroys the server session.

A four-value slot check and unique (user_id, reading_date, time_slot) key enforce the daily limit under concurrent writes. Database checks bound integer values; the API validates dates and the database guards future dates. SQL computes min, max, count and the rounded arithmetic mean over readings in inclusive calendar ranges. The configured timezone defines today; previous-month calculations use calendar boundaries rather than subtracting 30 days.

Origin checks, secure-cookie configuration, rate limits and security headers add protection. Integration tests use a separate database; frontend tests cover form interactions. Production healthcare use would require a separate privacy and compliance review.

## Submission email draft (not sent)

Subject: Kenpath Junior Full Stack Developer – Sweety assessment

Hello Kenpath team,

Please find my Sweety Blood Glucose Tracker assessment at https://github.com/Safacts/sweety-glucose-tracker. The README includes setup and testing instructions, and the repository includes architecture notes and screenshots.

Thank you for reviewing my submission.

Regards,
Aadi
