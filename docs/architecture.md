# Architecture and decisions

## Request flow
React/Vite -> same-origin Express JSON API -> PostgreSQL. TanStack Query manages server state; Recharts renders daily averages. In development Vite proxies API calls; in a built deployment Express serves the static bundle.

## Authentication
Passwords are hashed with bcrypt (cost 12). Registration and login regenerate the session ID. The cookie is HTTP-only, SameSite=Lax, and Secure when configured for HTTPS. Session records live in PostgreSQL. Queries obtain the user ID from the session, never from the request body. Logout destroys the server-side session.

## Data integrity
Users own readings through a foreign key. A checked four-value slot vocabulary and unique (user_id, reading_date, time_slot) key allow at most four readings per day without a race-prone count-then-insert. A database check bounds integer glucose values. A trigger rejects future dates in the configured application timezone. The API validates calendar dates and values before writing; database conflicts become readable errors.

## Reports
Dates are calendar dates, not timestamps. The application timezone determines today. Daily uses the selected date; month-to-date uses the first of that month through the selected date; monthly uses the entire previous calendar month. SQL computes min, max, count and rounded average with user-scoped parameters. Empty sets have null statistics and count zero.

## Trade-offs
A single PostgreSQL instance keeps sessions and data operationally simple. Same-origin JSON writes, origin checks, security headers and rate limiting reduce common web risks. The application is a journal, not a diagnostic or treatment system. Production healthcare use would require a separate privacy, compliance and operational review.

## Profile and history

The profile dialog uses the authenticated account details and month-to-date report; it does not expose session identifiers or password hashes. History filters are sent to the server with pagination. The page and total use identical predicates, so pagination reflects the filtered result set.
