# Development log

## 2026-12-01 — Starting the approved project

- Backend: my existing Spring Boot parking API (shared API key, in-memory H2), imported
  and extended. Only the frontend is graded and built step by step here.
- Professor's change: the browser-visible API key must be replaced with real accounts
  and roles checked on the backend.
- Added JWT login with BCrypt passwords, ATTENDANT and MANAGER roles, manager-only
  admin/report routes and JSON 401/403 errors. Secrets come from environment variables.
- Added Postgres config, CORS for the Angular origin, lot list/detail endpoints, a
  `/health` endpoint and Render Docker deployment. 14 backend tests pass.
- Not done yet: live deployment (Neon + Render) and real parking-lot counts; no invented
  counts are used.
- AI tool: GitHub Copilot.

## 2026-12-03 — Cleaner history and Angular project

- My first backend commit mixed the original API with all the new security work, so it
  was hard to see what I added. Before pushing, I split it into three commits; tests
  passed after each and the final code is unchanged.
- Created the Angular 20 project. `package-lock.json` was missing because packages
  weren't installed, so I ran `npm install` before the first commit.
- Added `CLAUDE.md` with rules for the AI assistant (small steps, explain every change,
  signals instead of NgRx, tested analytics functions, no secrets in git).
- AI tool: Claude Code from today on.
- Still open: choose the parking lot and start counts; deploy the API on Neon + Render.

## 2026-12-04 — Rates for attendants

- Found that attendants got 403 on `GET /rates`, but the planned checkout fee preview (an
  attendant feature) needs the rates. Allowed reading rates for both roles; changing rates
  stays manager-only. Updated the test that expected 403 and added one for the new rule.

## 2026-12-07 — Backend deployed (Neon + Render)

- Created a free Neon PostgreSQL database (Frankfurt, no expiry) and deployed the API on
  Render with `render.yaml` and Docker. API: https://parking-lot-api-sjrh.onrender.com
- First deploy failed: `URL must start with 'jdbc'`. I had pasted Neon's `postgresql://`
  string; Java needs `jdbc:postgresql://`, with user and password as separate variables.
- The PowerShell command for `JWT_SECRET` (suggested by AI, also in the README) failed on
  Windows PowerShell 5.1 because `RandomNumberGenerator.GetBytes(32)` only exists in newer
  .NET. Used `RandomNumberGenerator.Create().GetBytes($b)` instead.
- Login worked in Swagger, but `GET /sessions` returned 500 on Neon: "could not determine
  data type of parameter". The `(:param IS NULL OR ...)` query worked on H2, so the tests
  passed, but PostgreSQL can't type a null parameter. Replaced it with a JPA Specification
  that only adds the filters that were given, and added filter tests.

## 2026-12-08 — Java version

- Tests failed on my laptop with `release version 21 not supported`: the project used
  Java 21 but my machine has JDK 17. The code doesn't need Java 21 features, so I switched
  the project and Dockerfile to Java 17 instead of installing a second JDK. 19 tests pass.
- Replaced the Angular starter page with my own app layout (header, skip link, main
  area) and added environment files, so production builds call the Render API and
  `ng serve` calls `localhost:8080`.
- Answering "No" to Angular's analytics question changed `angular.json`; committed it so
  the prompt doesn't come back.
- Deployed the frontend on Netlify (base directory `frontend`, publish
  `frontend/dist/frontend/browser`). Netlify didn't detect the Angular app in the
  subfolder, so I configured it manually. The site was private by default; switched it to
  public. Checked that a deep link like `/lots/3` loads the app (SPA fallback via
  `_redirects`) and set `FRONTEND_ORIGIN` on Render for CORS.
- Chose the real parking lot: Parking Asnom 174 (Aerodrom), the residential lot where I
  park every day. 96 spaces, open 24/7, free. Started a counting sheet; occupancy for
  Nov 23 – Dec 7 is recorded from parking there daily. Typical pattern: weekdays it
  empties from 07:30–08:00 and is full by about 19:00; later on Friday and Saturday.
