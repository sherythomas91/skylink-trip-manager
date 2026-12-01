# SkyLink M1 – Authentication Architecture

## Components

| Component | Tech | Role |
|---|---|---|
| Keycloak (`skylink` realm) | Keycloak 26.4, docker compose | Identity provider; hosts the login UI, issues tokens |
| `skylink-web` client | public OIDC client | Auth Code flow + PKCE S256, no direct grants |
| Frontend | React 19, TS strict, Vite, Redux Toolkit, React Router, `keycloak-js` | UI, role-based navigation (UX only) |
| Backend | Spring Boot 3.5, Spring Security resource server | Validates JWTs, enforces roles (the actual security boundary) |

## Sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant W as React app (skylink-web)
    participant K as Keycloak (realm skylink)
    participant A as Spring Boot API

    U->>W: Open app / protected route
    W->>K: keycloak-js init (check-sso, silent iframe, PKCE)
    K-->>W: No session
    W-->>U: Login page (state UNAUTHENTICATED)
    U->>W: Click Sign In
    W->>K: Redirect /auth?response_type=code&code_challenge=…&S256
    U->>K: Username + password (Keycloak-hosted page)
    K-->>W: Redirect back with ?code
    W->>K: POST /token (code + code_verifier)
    K-->>W: access / refresh / ID tokens (held in memory only)
    W->>W: Extract realm_access.roles → role → dashboard (AUTHENTICATED)
    W->>A: GET /api/v1/auth/me  (Authorization: Bearer access token)
    A->>K: GET /certs (JWKS, cached)
    A->>A: Validate signature, iss, exp/nbf, aud
    A->>A: realm_access.roles → ROLE_PASSENGER / ROLE_OPS_AGENT
    A-->>W: 200 {subject, username, authorities}
    U->>W: Click Sign Out
    W->>W: Clear local auth state
    W->>K: Redirect to end_session (id_token_hint, post_logout_redirect_uri)
    K-->>W: Redirect to /login (Keycloak session ended)
```

## Token storage and refresh strategy

* **Storage:** access, refresh and ID tokens exist only in `keycloak-js` instance memory. They are never written to
  `localStorage`/`sessionStorage`/cookies and never placed in the Redux store (the store holds only the user model and
  status). A unit test asserts the store contains no token; an e2e test asserts no JWT is present in browser storage.
  *Justification:* persistent storage exposes bearer tokens to any XSS and offers no benefit here.
* **Page reload:** memory is lost, so `check-sso` in a hidden iframe restores the session from the Keycloak SSO cookie
  (no user interaction). `checkLoginIframe` is disabled (it needs third-party cookies and only detects remote logout);
  remote logout is instead noticed when refresh fails.
* **Refresh:** on demand, not on a timer. `getAccessToken()` calls `updateToken(30)`, which only contacts Keycloak when
  the token expires within 30 s, before each API call. `onTokenExpired` also refreshes proactively. If refresh fails
  (session ended or expired) the app dispatches `sessionLost`, clears state and returns to login with an explanation.
* Access token lifespan is 5 minutes; SSO session idle timeout 30 minutes (dev realm settings).

## Backend validation

`SecurityConfig` builds a `NimbusJwtDecoder` from Keycloak's JWK Set URI (keys cached by Nimbus; none hardcoded) with
validators from `JwtValidatorFactory`: `exp`/`nbf`, `iss` equals `KEYCLOAK_ISSUER_URI`, and `aud` contains
`KEYCLOAK_EXPECTED_AUDIENCE` when set. The realm's `skylink-web` client has an audience mapper adding `skylink-api` to
access tokens, so audience validation is **on by default**.

`KeycloakRealmRoleConverter` is the single place where `realm_access.roles` becomes authorities
(`passenger` → `ROLE_PASSENGER`, `ops-agent` → `ROLE_OPS_AGENT`). Other roles and malformed claims yield nothing.
Controllers use `@PreAuthorize` (`@EnableMethodSecurity`) and contain no mapping logic.

401/403 are returned by `RestSecurityErrorHandlers` as JSON `{timestamp,status,error,message,path}` with generic
messages (no token or validation detail). The API is stateless, so CSRF protection is disabled; CORS allows only
`CORS_ALLOWED_ORIGINS`.

## Frontend structure (deviations from the suggested layout)

* `app/router/AppRoutes.tsx` is separate from `BrowserRouter` (in `AppProviders`) so tests can use `MemoryRouter`.
* `features/auth/services/authService.ts` is the only module importing `keycloak-js`; tests mock it.
* `MyTripsPage` / `FlightOperationsPage` placeholders live in `pages/` alongside the other pages.
* `features/dashboard/` holds the shared dashboard layout and the backend session-check card.

## Decisions on ambiguous points

* **AC-03 "redirects to the login flow":** an unauthenticated user is redirected to the in-app `/login` page (per §5.3
  and §6.6), not straight to Keycloak. The requested path is remembered and used as the post-login redirect.
* **Role probes:** `GET /api/v1/passenger/access` and `/api/v1/ops/access` are logic-free endpoints that exist only so AC-08
  (backend 403) can be demonstrated and tested.
* **Backend session-check card** on both dashboards calls `/api/v1/auth/me`, demonstrating token propagation end to end.
* **Both roles on one user** is not expected in M1; the landing page/nav use `ops-agent` first, while route guards honour
  every held role.

## Limitations

* Dev Keycloak runs `start-dev` (H2, HTTP). Production needs HTTPS, an external DB and a real hostname; set
  `sslRequired`, redirect URIs/web origins and the `VITE_*`/`KEYCLOAK_*` variables per environment.
* The realm export lives in `keycloak/skylink-realm.json`; it is imported only on first start of a fresh Keycloak
  (`docker compose down -v` to re-import).
* Role-less user (AC-12) and expired/invalid tokens are covered by unit/integration tests with locally signed tokens, not
  against live Keycloak (no role-less user is provisioned).
* Redirect URIs use a `/*` wildcard for the local origin only.
