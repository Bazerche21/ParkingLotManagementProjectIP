# Parking Lot Management

Angular frontend and Spring Boot API for a parking-lot operator dashboard.

## Backend (first implementation steps)

The API uses stateless JWT authentication. Passwords are stored as BCrypt hashes. Set
`JWT_SECRET` to a private value at least 32 characters long and set
`ATTENDANT_PASSWORD` and `MANAGER_PASSWORD` before starting the API. The initial accounts
are `attendant` (ATTENDANT) and `manager` (MANAGER); usernames can be changed with
`ATTENDANT_USERNAME` and `MANAGER_USERNAME`. Do not commit these values.

On PowerShell, create a development signing key and set account passwords in the current
terminal before running `backend\mvnw.cmd spring-boot:run`:

```powershell
$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:ATTENDANT_PASSWORD = Read-Host "Attendant password"
$env:MANAGER_PASSWORD = Read-Host "Manager password"
```

For Neon PostgreSQL, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in the environment.
Without them, the API uses an in-memory H2 database locally. Set `FRONTEND_ORIGIN` to
the deployed frontend's origin for CORS; `http://localhost:4200` is allowed by default.

For Render, connect the repository using [render.yaml](./render.yaml) and provide the
requested environment variables. Use Neon's JDBC connection URL for `DB_URL` (including
`sslmode=require`) and a unique, private `JWT_SECRET` of at least 32 characters. Render
builds the API using [backend/Dockerfile](./backend/Dockerfile) and checks `/health`.

Sign in with `POST /auth/login` and JSON containing `username` and `password`; send the
returned token on later requests as `Authorization: Bearer <token>`. Attendants can use
parking-lot, occupancy and session operations. Managers also have access to rates,
reports, audit logs, lot creation and session deletion. Swagger UI is available at
`/swagger-ui.html`.

## Development status

The backend API and Render deployment configuration are implemented. The live deployment
still requires a Neon database and Render environment variables. Frontend features and a
verified real-lot selection and occupancy counts remain subsequent steps. No observed
parking counts or seeded sample sessions are included until real observations are
available.

AI development tools used: GitHub Copilot (Copilot SDK in VS Code).
