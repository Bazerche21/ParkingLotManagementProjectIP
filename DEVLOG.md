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

## 2026-12-09 — Login, session and errors

- `AuthService` (started yesterday evening): the signed-in user lives in one signal, with
  `isLoggedIn` and `role` derived from it, and in localStorage so a refresh keeps the
  session. An expired or malformed stored session counts as signed out. Rejected decoding
  the JWT in the browser, because the login response already has the role and expiry,
  and rejected a `BehaviorSubject`, because I chose signals for state.
- Login page: reactive form with required fields, labelled inputs and errors announced to
  screen readers. After 5 seconds without an answer it says the server is waking up
  (Render's free plan sleeps). Added a show/hide password button.
- After signing in, the page goes back to `returnUrl`, but only to paths inside the app:
  a link like `?returnUrl=//other-site.com` would otherwise send users to another site
  (open redirect). Added a test for it.
- `npm test` showed all tests passing, then "Some of your tests did a full page reload"
  and "Chrome crashed". It was the visible Chrome window that Karma opens in watch mode
  crashing, not my tests: `npm test -- --watch=false --browsers=ChromeHeadless` runs
  cleanly, so I use that now.
- Auth interceptor: adds `Authorization: Bearer <token>` to requests to our API only (never
  to other hosts, and not to the login request). A 401 signs out and goes to the login
  page with "session expired" and a return address; a 403 keeps the user signed in and
  shows "You don't have access" in a banner. A 401 from the login request itself is left
  to the login page, where it means a wrong password.
- The AI assistant couldn't run the Karma tests in its own environment, so I run them on
  my laptop before each commit.

## 2026-12-10 – 2026-12-13 — Guards, lot pages, check-in and check-out

- How I worked: Claude Code helped me plan the steps and wrote the code for them. I
  decided what to build and in which order (for example the show/hide password button and
  splitting the bigger steps into smaller parts), set up and fixed the hosting, created
  and cleaned up the data, and reviewed and tested each step before committing.
- Route guards: signed-out users go to the login page and back afterwards, the login
  page is only for signed-out users, and `roleGuard` keeps attendants out of manager
  pages. The menu shows only the links a role may use. The guards only hide and redirect
  in the browser; the real protection is the role check in the backend.
- Created the real lot through Swagger, but it ended up in the database three times
  (ids 1–3): each Execute click is a new POST, and the API neither rejects duplicate names
  nor can delete a lot. I removed ids 2 and 3 with SQL in Neon's editor (the capacities
  first, because they point to the lot). Lesson for the frontend: every form disables its
  button while a request is running.
- Lot list as the start page and a lot detail page with occupancy per vehicle type, each
  with loading, empty/not-found and error states.
- Live occupancy: the lot page asks for fresh numbers every 15 seconds and stops when the
  page is closed. Answers can arrive in a different order than the requests were sent, so
  an old answer could overwrite the numbers right after a check-in. Each request now gets
  a sequence number, and the page ignores answers older than the one it already shows
  (`LatestResponseGate`, with tests for exactly that case).
- Check-in form on the lot page: plate validation, the plate is tidied before sending
  ("sk 1234  ab" becomes "SK 1234 AB"), a full vehicle type is marked, and the numbers
  refresh straight after a check-in.
- Check-out needed the list of cars parked right now, but `GET /sessions` could not filter
  by status, so finished and parked sessions came back mixed over several pages. Added a
  `status` filter to the backend (same "only add given filters" rule as the Postgres fix)
  and tested it in Swagger after Render redeployed.
- "Parked now" list with a check-out button per car; after check-out it shows how long
  the car stayed and the fee. It cannot check out two cars at once, and a car someone else
  already checked out (409) is explained and the list reloads.
- To test before committing, I run the app locally against the hosted API with
  `npx ng serve --configuration production`.
