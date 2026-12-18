# Demo and interview notes

## 2–3 minute demo script
1. Open the app and sign in using the synthetic local demo account (20s).
2. Show the daily dashboard; add a reading and demonstrate duplicate validation (35s).
3. Edit it, then open the custom delete confirmation and cancel (25s).
4. Browse paginated history and show daily, month-to-date and previous-month reports (40s).
5. Show the trend chart and explain its daily averages (20s).
6. Show the README, database uniqueness constraint and test output (25s).

## Interview explanation
The React client calls an Express JSON API. PostgreSQL stores users, readings and sessions. Bcrypt hashes passwords; login rotates the session and an HTTP-only cookie identifies subsequent requests. Every query scopes data to the session user. A unique key plus a four-slot check prevents concurrent duplicates and caps daily entries. SQL calculates aggregates over inclusive calendar ranges. Input validation, origin checks, secure-cookie configuration, rate limiting and security headers provide layered protection. Tests cover API behavior against a dedicated PostgreSQL database, date boundaries and form interaction. This is a tracking tool, not medical advice.

## Submission email draft (not sent)
Subject: Kenpath Junior Full Stack Developer – Sweety assessment

Hello Kenpath team,

Please find my Sweety Blood Glucose Tracker assessment at https://github.com/Safacts/sweety-glucose-tracker. The README includes setup, architecture, API documentation and verification instructions. Screenshots are included in docs/screenshots/.

Thank you for reviewing my submission.

Regards,
Aadi

