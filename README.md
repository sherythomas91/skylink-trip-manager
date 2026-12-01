# SkyLink Trip Manager

Full-stack airline trip manager. **Milestone 1** delivers identity & access management (Keycloak, OIDC + PKCE),
a role-aware React application shell and a Spring Security resource-server backend.
No booking or flight-operations functionality exists yet (placeholders only).

| Dir | Contents |
|---|---|
| `frontend/` | React + TypeScript (strict) + Vite + Redux Toolkit + React Router, `keycloak-js` |
| `backend/` | Spring Boot 3.5 (Java 21 target), OAuth2 resource server |
| `keycloak/` | `skylink` realm import (clients, roles, test users) |
| `docs/` | [Architecture & sequence diagram](docs/architecture.md), [manual test plan](docs/manual-test-plan.md) |

## Prerequisites
Docker, JDK 21+ (tested on 25), Maven 3.9+, Node 20+ (tested on 24).

## Run locally

```bash
# 1. Configuration (git-ignored copies; dev-only throw-away passwords)
cp .env.example .env
cp frontend/.env.example frontend/.env.local

# 2. Keycloak on http://localhost:8180 (imports the skylink realm on first start)
docker compose up -d            # wait until `docker compose ps` shows healthy

# 3. Backend on http://localhost:8081
cd backend && mvn spring-boot:run

# 4. Frontend on http://localhost:5173  (new terminal)
cd frontend && npm install && npm run dev
```

Open http://localhost:5173 and sign in with a test user. Passwords are whatever you set in `.env`
(`.env.example` defaults: see `PASSENGER1_PASSWORD` / `OPSAGENT1_PASSWORD`).

| User | Role | Lands on |
|---|---|---|
| `passenger1` | `passenger` | `/passenger` |
| `opsagent1` | `ops-agent` | `/ops` |

Keycloak admin console: http://localhost:8180 (`KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD` from `.env`).
Reset Keycloak to the committed realm: `docker compose down -v && docker compose up -d`.

## Configuration

| Frontend (`frontend/.env.local`) | Backend (env vars; defaults target local Keycloak) |
|---|---|
| `VITE_KEYCLOAK_URL` | `KEYCLOAK_ISSUER_URI` |
| `VITE_KEYCLOAK_REALM` | `KEYCLOAK_JWK_SET_URI` |
| `VITE_KEYCLOAK_CLIENT_ID` | `KEYCLOAK_EXPECTED_AUDIENCE` (blank disables audience check) |
| `VITE_API_BASE_URL` | `CORS_ALLOWED_ORIGINS` |

No secrets are committed: the realm file contains `${PASSENGER1_PASSWORD}` style placeholders that Keycloak
substitutes from the environment at import time.

## Tests

```bash
cd backend  && mvn test              # 24 tests: role mapping, JWT validation, endpoint security
cd frontend && npm test              # 43 tests: roles, auth state, guards, navigation, logout
cd frontend && npm run typecheck && npm run build
cd frontend && npm run test:e2e      # 8 Playwright tests against REAL Keycloak + backend + Vite
```
The e2e suite needs steps 1–3 above running (it starts Vite itself if needed). It covers passenger and ops-agent
login, PKCE parameters, role-based routes, token propagation to the API, backend 401/403 with real tokens, logout,
no-token-in-storage and responsive layouts at 360/768/1366 px. See [manual test plan](docs/manual-test-plan.md)
for the click-through version.

## API (M1)

| Endpoint | Access |
|---|---|
| `GET /api/v1/auth/me` | any valid token → `{subject, username, authorities}` |
| `GET /api/v1/passenger/access` | `ROLE_PASSENGER` (authorization probe) |
| `GET /api/v1/ops/access` | `ROLE_OPS_AGENT` (authorization probe) |
| `GET /actuator/health` | public |

401 for missing/invalid/expired tokens, 403 for valid tokens lacking the role; JSON error bodies, no sensitive detail.

## Security notes
Tokens are held in memory only (never persistent storage or Redux); see [docs/architecture.md](docs/architecture.md)
for the token/refresh strategy, decisions, deviations and limitations. Frontend route guards are UX only; the backend
independently enforces every role.
