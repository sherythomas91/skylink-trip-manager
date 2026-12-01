# Manual test plan – Keycloak login flow

Prereqs: stack running (see README). Passwords are in your local `.env`.

| # | Steps | Expected |
|---|---|---|
| 1 | Open http://localhost:5173/passenger/trips while signed out | Login page; no nav or protected content |
| 2 | Click **Sign In** | Button shows "Redirecting…"; Keycloak page opens (URL has `code_challenge_method=S256`) |
| 3 | Sign in as `passenger1` | Returned to **My Trips** placeholder; header shows "Paula Passenger" + Passenger badge; nav: Dashboard, My Trips, Sign Out |
| 4 | Open Dashboard | Welcome, role, Upcoming trips placeholder; "Backend session check" shows `ROLE_PASSENGER` |
| 5 | Visit http://localhost:5173/ops | Access denied page |
| 6 | Reload the page | Stays signed in (silent SSO), no flash of login/protected content |
| 7 | **Sign Out** | Keycloak logout, back at login; visiting `/passenger` shows login again |
| 8 | Repeat 2–7 as `opsagent1` | Ops dashboard, nav: Operations Dashboard, Flight Operations; `/passenger` → Access denied; API shows `ROLE_OPS_AGENT` |
| 9 | Enter a wrong password | Error shown on Keycloak page; stays unauthenticated |
| 10 | Stop the backend, sign in | Dashboard loads; session-check card shows an error (not a crash) |
| 11 | Resize to 360px | No horizontal scroll; Menu button toggles navigation |
| 12 | Tab through the login page and shell | Every control reachable, visible focus ring, skip link works |
