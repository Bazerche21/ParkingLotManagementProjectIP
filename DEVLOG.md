# Development log

## 2026-12-01 — Starting the approved project

- Reviewed the professor's requested change: the browser-visible shared API key must be
  replaced with individual accounts and backend-enforced roles.
- Began the first backend step: JWT login, BCrypt password hashes, ATTENDANT and MANAGER
  roles, manager-only administration/report routes, and JSON authentication errors.
- Initial account passwords and the JWT signing key are supplied through environment
  variables rather than committed to the repository.
- Added PostgreSQL environment configuration, configurable CORS for the Angular origin,
  and authenticated parking-lot list/detail endpoints with per-vehicle capacities.
- Added the Render Docker deployment configuration and a public health-check endpoint.
- Backend authentication, role, lot, and CORS integration checks passed (13 tests);
  deployment health check passed in the local container (14 tests total).
- Added the Render deployment blueprint. A live deployment still requires connecting
  this repository and supplying the private Neon and account environment variables.
- Real parking-lot counts have not been collected yet; no synthetic counts are presented
  as observations.
- AI tool: GitHub Copilot (Copilot SDK in VS Code).
