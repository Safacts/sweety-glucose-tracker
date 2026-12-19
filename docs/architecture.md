# Architecture and decisions

## System

~~~mermaid
flowchart LR
  B[React browser UI] -->|same-origin JSON| E[Express API]
  E -->|parameterized SQL| P[(PostgreSQL)]
  E --> S[Session middleware]
  S --> P
  V[Vite] -. development proxy .-> E
  B --- Q[TanStack Query]
  B --- R[Recharts]
~~~

React renders the journal and forms; Vite serves and bundles the client. In a built installation Express serves the static bundle. TanStack Query caches and refreshes server state; Recharts renders charts. Express handles routing and middleware, Zod validates request data, bcrypt hashes passwords, and express-session with connect-pg-simple persists sessions in PostgreSQL.

## Registration and login

~~~mermaid
sequenceDiagram
  participant B as Browser
  participant E as Express
  participant P as PostgreSQL
  B->>E: Register or login JSON
  E->>E: Validate; hash or compare with bcrypt
  E->>P: Insert user or look up account
  E->>E: Regenerate session
  E->>P: Save session
  E-->>B: HTTP-only session cookie
~~~

The password hash is never returned. Session cookies are SameSite=Lax; secure cookies and an HTTPS origin are required for production mode. Logout destroys the session. The session, not a client-supplied user ID, determines ownership.

## Reading creation

~~~mermaid
sequenceDiagram
  participant B as Browser
  participant E as Express
  participant P as PostgreSQL
  B->>E: POST reading with session
  E->>E: Authorize and validate date, slot, integer
  E->>P: Parameterized INSERT with session user ID
  P->>P: Check constraints and unique key
  P-->>E: Reading or conflict
  E-->>B: Created reading or error
~~~

The frontend gives immediate feedback; the API independently validates inputs. PostgreSQL is required by the assessment and keeps durable data and sessions together. A foreign key ties readings to users. Four allowed slots plus a unique (user_id, reading_date, time_slot) key cap each day at four even under concurrent writes. Integer values are bounded to 40–600 mg/dL. A trigger rejects future calendar dates using the configured timezone.

## Reporting

~~~mermaid
sequenceDiagram
  participant B as Browser
  participant E as Express
  participant P as PostgreSQL
  B->>E: GET report type and selected date
  E->>E: Resolve inclusive calendar range
  E->>P: Aggregate for session user and range
  P-->>E: Min, max, mean, count
  E-->>B: Summary; daily readings or trend endpoint
~~~

Daily uses the selected date; month-to-date runs from the first through the selected date; monthly means the full previous calendar month. The summary mean is over individual readings, rounded to one decimal. Trend points are per-day means, not zero-filled; missing days appear as gaps. Empty periods have null statistics and count zero. History filters and pagination use the same user-scoped predicates for rows and total.

## Operations and boundaries

Versioned SQL migrations run transactionally with an advisory lock. The synthetic seed is idempotent and does not overwrite existing readings. The local demo seed is disabled in production unless explicitly enabled. Native and Docker PostgreSQL are separate instances; hybrid shares the Docker database. See the README for setup.

JSON-only writes, origin checks, a 16 KB body limit, security headers and authentication rate limiting add defense in depth. The rate limiter is process-local. This is not a clinical system; production healthcare use would require separate privacy, security and operational review.
