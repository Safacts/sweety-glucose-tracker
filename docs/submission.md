# Demonstration script

A natural 2–3 minute walkthrough using only synthetic demo data.

**0:00–0:20 — Purpose**
“Kenpath asked for a glucose tracker with authentication, daily readings and reports. Sweety is a personal journal backed by PostgreSQL, not a medical advice tool.”

**0:20–0:50 — Daily entry**
“Here are the four slots: fasting, after breakfast, lunch and dinner. I can select a date and enter a whole number. An occupied slot cannot be added again. I can edit an existing reading from its card.” Show an available slot, then an edit; avoid changing shared demo data unnecessarily.

**0:50–1:15 — History**
“History groups readings by date. I can filter by slot, date and range, see the matching count and page through results. Edit and delete are available; deletion asks for confirmation.”

**1:15–1:45 — Reports**
“Daily shows individual slots. Month-to-date runs from the first of the selected month through the selected date; previous month covers the full prior calendar month. The summary averages individual readings; the trend shows daily averages. Missing days are not zero.”

**1:45–2:10 — Account and integrity**
“The profile summarizes the current month and links to Reports. Sessions identify the account, and every reading query is scoped to it. A database unique key prevents duplicate slots even if requests arrive together.”

**2:10–2:30 — Verification**
“The build and automated tests run with PostgreSQL. The README gives Docker Compose and native setup options. Docker is optional; PostgreSQL is required.” Show the verification record and test command rather than claiming an unrun result.
