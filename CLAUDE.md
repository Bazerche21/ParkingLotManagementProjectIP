# CLAUDE.md

Instructions for AI coding assistants working in this repository.

## Project

Parking Lot Management Dashboard: an Angular frontend for parking-lot operators, built on
my own Spring Boot REST API. Operators check vehicles in and out, watch live occupancy and
see when the lot gets full. **Only the frontend is graded**; the backend just has to work
and stay simple.

The data is modelled on a real parking lot: Parking Novo Lisice 1 (Aerodrom, Skopje), a free
residential lot, open 24/7, with 96 spaces (90 regular, 4 handicapped, 2 EV). Occupancy
is recorded by me in a counting sheet. Never invent occupancy counts or present generated
data as observations.

## Repository layout

- `backend/` — Spring Boot 3 API, Java 17, Maven (`backend\mvnw.cmd test`, `spring-boot:run`)
- `frontend/` — Angular 20 standalone app (`npm start`, `npm test`, `npm run build`)
- `render.yaml` — Render deployment of the API; database is Neon PostgreSQL
- `DEVLOG.md` — development log; `README.md` — setup and AI tools used

## Backend API (for reference)

Auth: `POST /auth/login` → JWT; send `Authorization: Bearer <token>`. Roles:
- **ATTENDANT**: `GET /lots`, `GET /lots/{id}`, `GET /lots/{id}/occupancy`,
  `POST /lots/{id}/check-in`, `GET /sessions` (filters + pagination), `GET /sessions/{id}`,
  `PATCH /sessions/{id}/check-out`, `GET /rates` (for the checkout fee preview)
- **MANAGER**: everything above, plus `POST /lots`, `PUT /lots/{id}`, `POST /rates`,
  `GET /reports/daily-revenue`, `GET /audit-logs`, `DELETE /sessions/{id}`

Vehicle types: `REGULAR`, `HANDICAPPED`, `EV`. Session status: `ACTIVE` / `CLOSED`.
Licence plates: Macedonian only (`SK 1234 AB`: 2 letters, 3–4 digits, 1–2 letters), checked
in the frontend and the backend and saved in that form.
`GET /health` is public. Free Render instances sleep, so the first request can take 30–60 s.

## Frontend architecture

- Standalone components, Angular Router, reactive forms, `HttpClient`.
- State: **signals in services** (e.g. `AuthService`, `OccupancyService`). Do not add NgRx.
- Session filters live in URL query parameters so views survive refresh and can be shared.
- `AuthService` holds the user and role; an interceptor attaches the JWT; route guards per
  role; menus show only what the role may use. 401 → log out and go to login ("session
  expired"); 403 → "you don't have access". The backend also enforces roles.
- API base URL comes from Angular environment files, never hard-coded.
- Charts: Chart.js via ng2-charts. The peak-hours heatmap is a custom CSS-grid component
  with accessible cell labels.
- Netlify hosting with SPA fallback (`/* /index.html 200`).
- Every data view has loading, empty and error states, including "waking up the server".

## Hard part: occupancy analytics

Write the analytics as **plain TypeScript functions outside components**, with unit tests:
- Heatmap (weekday × hour): a session counts in every hour it overlaps.
- Average stay per vehicle type.
- "Expected full at" estimate from typical arrivals/departures for the weekday and hour;
  "not expected to fill today" is a valid result.

Required test cases: sessions spanning midnight, open sessions (no check-out), sessions
shorter than an hour, grouping by **Europe/Skopje local time** (not UTC) including the
daylight-saving change, and the "won't fill" case.

Live occupancy: poll every 10–15 s, refresh immediately after a check-in/out, and never let
an older polling response overwrite newer data (sequence numbers or timestamps).

## Milestones

- **Dec 14 checkpoint (deployed):** login with roles, lot list and detail with live
  occupancy, check-in/check-out against the hosted API.
- **Dec 27 final:** sessions page, analytics, revenue reports, rate management, polish.

## How to work with me

- Work in **small steps**: one feature or fix per step, each ending in a working app.
- **Explain every change** in plain language: what, why, and alternatives you rejected. I
  must be able to explain all code at the defense.
- Propose a commit message per step: a short, plain title starting with a capital verb
  and no prefixes (e.g. `Add login page with reactive form validation`). No
  `Co-Authored-By` lines. Don't commit or push unless I ask.
- Don't add libraries or big refactors without asking first.
- Never commit secrets (`JWT_SECRET`, database URLs/passwords, account passwords); they
  belong in environment variables.
- When something goes wrong (including your own mistakes), point it out so I can record it
  in DEVLOG.md.
