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

## 2026-12-15 — Lot map and a new start page

- I wanted a map of the lot like parking apps have. The backend only knows how many cars
  of each type are parked, not where, so the map shows the count, not real places, and
  says so under the map. I described my lot to the AI: straight spaces on both edges, two
  rows lying along the lanes in the middle, two handicapped spaces at each end of the top
  row (one pair at each entrance) and the two EV spaces together. 28 / 20 + 20 / 28 adds
  up to the real 96; the split per row is chosen to look right, I did not count each row.
  Taken spaces fill from both entrances inward, like people really park.
- The first "distance from the entrance" formula gave slightly different numbers at the
  two ends because of decimal rounding, so the order could flip. Changed the formula so
  both ends give exactly the same number.
- Tests for the full-page map failed: in Angular 20 `fakeAsync` runs leftover timers when
  a test ends, and `discardPeriodicTasks()` did not stop the RxJS polling timer, so the
  page polled again and the fake service had no answers left. Fixed by ending each test
  with `fixture.destroy()`, like the lot page tests already did.
- I also copied the test command with a dot at the end (`ChromeHeadless.`) and Karma said
  the browser "is not registered".
- Full-page map (`/lots/:id/map`) with bigger spaces; on a phone it turns sideways. Its
  polling is a copy of the lot page's; one shared `OccupancyService` would be cleaner.
- Renamed the lot to Parking Novo Lisice 1 (SQL `UPDATE` in Neon, plus README, CLAUDE.md
  and the code) and deleted two test lots with SQL. One name did not match exactly, so the
  first `DELETE` removed nothing; `LIKE 'Parking Aerodrom%'` worked.
- With only one lot the start page looked empty, so it became an overview: the lot with a
  map preview, check-ins today and the latest check-ins and check-outs. `LotCard` was
  replaced by `LotOverview`.

## 2026-12-16 — Netlify credits, plate search and the sessions page

- Netlify showed 75% of the free plan used. The free plan has 300 credits a month and
  every production deploy costs 15, so about 20 deploys; I had pushed about 15 times. I
  turned builds off and kept pushing to GitHub, to deploy in batches. The downside showed
  later: the live site fell behind the repo.
- Added a plate filter to `GET /sessions`: part of the plate, any capitals, and `%` and
  `_` are escaped so they are not wildcards.
- Sessions page: the URL is the only source of the filters, so a refresh or a shared link
  shows the same list. `switchMap` cancels an older search, typing waits 300 ms and
  replaces the history entry so Back does not go letter by letter.
- A date like 2026-02-30 passed my first check, because JavaScript quietly turns it into
  2 March. Made the check compare the date back.
- An apostrophe in a test name ("API's") ended the string and broke the test file. It
  happened again on Dec 20 ("lot's").

## 2026-12-17 – 2026-12-20 — Session details and analytics

- Session detail page: check-out from there, and delete for managers only, with a
  confirmation inside the page instead of `confirm()`. Delete only hides the session in the
  backend. Hiding the button from attendants is for clarity; the backend checks the role.
- Mistake: I called `inject()` inside a `computed`, which only works while the component
  is being created. Moved it to a field.
- Analytics, the hard part, as plain functions with tests:
  - Times in Europe/Skopje with the browser's `Intl`, no library.
  - Heatmap: a car counts in every hour it overlaps. Skopje is a whole number of hours
    from UTC, so walking UTC hours gives Skopje hours, daylight saving included.
  - Tests for stays over midnight, cars still parked, stays under an hour, Skopje instead
    of UTC, and both daylight-saving nights of 2026 (02:00 is skipped in March, and in
    October a car parked through the repeated 02:00 counts once).
  - Average stay only uses cars that have left.
  - Expected full: typical arrivals minus departures per weekday and hour, from finished
    days only, quiet days counted too, run forward from the cars parked now until
    midnight. "Not expected to fill today" is a normal answer.
- One analytics page test failed, but the test was wrong, not the code: the cars in its
  data never left, so a week later they were still counted.
- My counting sheet has counts, not check-ins and check-outs, so it cannot become sessions
  without inventing data. The app shows it separately as "What I counted at the lot":
  mornings about 51% full, evenings about 91%, nearly full in 4 of 13 evening counts. The
  counts were copied by a script that checked every row's total against the sheet.
- Commits made through the AI tool left git lock files twice, when it had not asked for
  permission to delete files first. They were removed and the repo was fine.

## 2026-12-21 — Change request

- The professor's change request: the live site is older than the repo, the same plate
  can be checked in twice, and the DEVLOG is not up to date.
- Double check-in: the backend now refuses a plate that is still parked, in any lot,
  compared the way the app writes plates, and saves the plate cleaned up. A 409 now has a
  code (`ALREADY_PARKED`, `LOT_FULL`) so the form can show the right message. Limit: two
  check-ins at the exact same moment could both pass; a unique index in the database
  would be the real guarantee.
- Revenue per day was grouped with `CAST(... AS date)` in SQL, which uses the database's
  time zone (UTC on Neon). A car leaving at 00:30 in Skopje counted for the day before.
  Now the days are Skopje days, worked out in Java, and days without revenue are listed.
- Duplicate lot names are refused, and managers can edit a lot (`PUT /lots/{id}`), but not
  below the cars parked now. There was no security rule for `PUT`, so attendants could have
  edited lots; added the rule and a test.
- Deploy: I turned builds back on, but I had already pushed, so Netlify built nothing.
  Turning builds on does not build old pushes. Lesson: turn them on first, then push.

## 2026-12-23 – 2026-12-24 — Rates, fee preview and revenue chart

- Rates page for managers, the first real use of `roleGuard`. The fee rule (every started
  hour, at least one) is a tested function that matches the backend.
- Bug found by the tests: `ngSubmit` only works on a form with a `FormGroup`; without it,
  Save would have reloaded the page.
- Check-out now shows the fee first ("2 h 15 min → 3 hours × 2.50 = 7.50"), then confirm.
- Revenue page with a chart (ng2-charts). The newest ng2-charts needs Angular 22, so I
  used version 9 for Angular 20; npm first picked the wrong `@angular/cdk`. Chart.js made
  the first download 657 kB, over the 500 kB budget, so the page loads only when a manager
  opens it: 470 kB for everyone else.
- `npm install` shows 20 vulnerabilities, mostly in dev tools. I did not run
  `npm audit fix --force` this close to the deadline, because it can upgrade major
  versions and break the build.
- Ran `npm install` in the project folder instead of `frontend` at first.
- Showing amounts in denars (MKD) and free parking for handicapped spaces are postponed.

## 2026-12-25 — Feedback, shared polling and editing the lot

- I thought I had pushed the revenue commit, but it was only on my laptop. VS Code showed
  "Commit" instead of "Sync Changes" because of a stray `package-lock.json` in the project
  folder, left from running `npm install` in the wrong folder. Deleted it and pushed with
  "Git: Push".
- The professor's next step for me was my own Dec 15 note: the map page's polling is a
  copy of the lot page's.
- Moved the polling into one `OccupancyService`: the numbers, "last updated", the 15 s
  timer and the `LatestResponseGate`. Each page lists it in its own `providers`, so it
  stops when the page closes. One service for the whole app (`providedIn: 'root'`) would
  keep polling after leaving the page, unless it counted the open pages. The page tests
  passed without changes, which showed nothing changed for the user.
- Manager form for lots: first I built adding and editing. Then I decided the app is about
  one real lot (the map and my counts only fit Novo Lisice 1), so I removed "Add lot" and
  kept "Edit lot". On Dec 15 I renamed the lot with SQL; now a manager can do it in the app.
- The form loads the cars parked now and does not let a type go below them. The backend
  checks again, because cars can arrive while the form is open. A duplicate name is shown
  under the name field.
- The AI first put the "Edit lot" link inside the `<h1>`, so a screen reader would read
  "Parking Novo Lisice 1 Edit lot". Moved it next to the heading.
- The form made the first download 483 kB (the budget is 500 kB), so it loads only when a
  manager opens it, like the revenue page. Back to 472 kB.
- Testing it, the login said "Cannot reach the server": `npm start` uses the backend on
  my laptop (`localhost:8080`), which was not running. `npx ng serve --configuration
  production` uses the hosted API.
- The README said the seed data was built from my counts. That was wrong: the counts are
  shown separately and never became sessions (see Dec 17–20). Fixed the README.

## 2026-12-25 (evening) — Polish and licence plates

- On a phone the menu ran off the right edge at "Revenue". The links now get their own
  row and wrap. I did not add a ☰ menu, which is more code (opening, closing, focus) for
  five links, or sideways scrolling, where nobody sees the hidden links.
- "Waking up the server" was only on the login and start pages. Opening `/sessions`
  directly after the server had slept showed "Loading…" for up to a minute with no
  explanation. Now one small `LoadingMessage` component shows the hint after 5 seconds on
  every page that loads data, and the start page lost its own timer. I did not copy the
  timer into each page, the same kind of copy as the polling.
- Keyboard check: I went through every page with Tab only. The order and the focus
  outline were fine, but it found two bugs the unit tests missed, because they click
  buttons directly:
  - "Skip to main content" (`href="#main"`) took me to the start page: the router read
    `#main` as an address. The link now moves focus to the page content itself.
  - After "Check out" or "Delete session" the button disappears, and focus fell back to
    the page. Now focus goes to "Confirm check-out" (which reads out the fee) or, for
    deleting, to "Cancel", the safe choice. Escape closes the step and goes back to the
    button.
- The three rate inputs were all labelled "New rate per hour"; for screen readers they
  now say which type ("for Regular").
- The AI wrote a test with the status `COMPLETED`; TypeScript caught it, because the real
  name is `CLOSED`.
- Licence plates: "00234" could be checked in. I decided to accept only Macedonian plates:
  2 letters, 3–4 digits and 1–2 letters, like SK 1234 AB. The backend has the same rule
  (400), so the API can't skip it. Plates are saved as "SK 1234 AB" however they are
  typed, so "SK1234AB" and "SK 1234 AB" are one car for the "already parked" check.
- Limits: foreign cars can't be checked in, and the city letters aren't checked against a
  list. A car parked before this with a plate typed without spaces isn't matched with the
  new spelling, so I check those out once.
- The AI couldn't run the backend tests (Maven can't be downloaded in its environment), so
  I ran them on my laptop; they pass.
- Netlify: the polish deploy left me with 15 credits, enough for exactly one more deploy.
  Netlify pauses every project of a team that uses up its monthly credits ("Site not
  available") until the next billing cycle, so a last deploy could take the site offline
  while it is graded. I turned builds off. Everything after "Keep keyboard focus in place
  in confirm steps and fix the skip link" (the plate check in the form and these notes) is
  in the repo but not on Netlify. The backend still updates on Render, so the live API
  already refuses plates like "00234".
- I also dropped the idea of a public "free spaces" page for visitors: it could only be
  shown locally, and the project is complete without it.
