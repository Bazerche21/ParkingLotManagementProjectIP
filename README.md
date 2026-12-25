# Parking Lot Management Dashboard

Parking Lot Management Dashboard is a web application for the people who run a parking
lot. It replaces paper logs and counting cars by hand. One screen shows how many spaces
are free right now, which vehicles are parked and for how long, how much the lot has
earned, and when it is likely to fill up.

The app is built for two kinds of users. **Attendants** work at the entrance. They check
vehicles in when they arrive and check them out when they leave, and they watch the live
occupancy of the lot, split into regular, handicapped and EV-charging spaces.
**Managers** can do everything an attendant can. They can also change the lot's name and
spaces, set the hourly rates, see the daily revenue and delete sessions entered by
mistake (the backend keeps an audit log of who did it). Each user sees only the parts of
the app their role allows.

Besides the live numbers, the dashboard shows patterns over time. A heatmap shows which
hours of the week are busiest. Another view shows how long different kinds of vehicles
usually stay. For today, the app estimates when the lot will be full, based on the usual
arrivals and departures for that weekday and hour. If it is not likely to fill up, it
says so. All times follow local time in North Macedonia (Europe/Skopje), including the
daylight-saving changes.

The app is built around a real parking lot: **Parking Novo Lisice 1** in Aerodrom, Skopje,
a residential lot where I park every day. It has 96 spaces (90 regular, 4 handicapped,
2 EV charging) and is open 24/7. The lot is free, so the hourly rates in the app are
example values. I counted the occupied spaces by hand 30 times (date, time, occupied
spaces per type). The analytics page shows those counts separately, as "What I counted at
the lot". They are counts, not check-ins and check-outs, so they are not turned into
sessions: the sessions come only from cars checked in and out in the app.

## Live links

- Frontend: https://parkinglotmanagementprojectip.netlify.app
- API: https://parking-lot-api-sjrh.onrender.com (documentation at `/swagger-ui.html`)

## Features

- **Sign-in with roles.** Attendant or manager; the menu and pages show only what the role
  may use. An expired session goes back to the login page, and a page without access says
  so. The backend checks the role again on every request.
- **Start page.** The lot with a map preview, check-ins today and the latest check-ins and
  check-outs.
- **Lot page.** Live occupancy per vehicle type, refreshed every 15 seconds and right after
  a check-in or check-out. An older answer never replaces a newer one. Check-in accepts
  only Macedonian plates (like SK 1234 AB, saved the same way however they are typed) and
  refuses a full vehicle type and a plate that is already parked. Check-out shows the fee
  first.
- **Lot map.** A full-page map of the lot's real layout. It shows how many spaces of each
  type are taken, not which ones, because the app does not record exact spaces.
- **Sessions.** Filter by lot, vehicle type, status, dates and plate, 20 per page. The
  filters are in the address, so a refresh or a shared link shows the same list. Each
  session has its own page with check-out and, for managers, delete.
- **Analytics.** Busiest hours (weekday × hour heatmap), average stay per vehicle type,
  "expected full at" for today, and my hand counts.
- **Rates** (managers). The hourly rate per vehicle type, with the fee rule explained
  (every started hour counts, at least one hour).
- **Revenue** (managers). The last 7, 30 or 90 days as a chart and a table, by Skopje day.
- **Edit the lot** (managers). Name and spaces per type; a type cannot go below the cars
  parked in it now.
- Every page has loading, empty and error states, including "waking up the server".
- **Keyboard and screen readers.** A skip link, a visible focus outline, labelled inputs
  and status messages. In the check-out and delete steps focus moves to the buttons that
  appear, and Escape closes the step.
- **Phones.** The menu wraps onto its own row, and the full-page map turns sideways.

## How it is built

The project has an **Angular 20** frontend, which is the focus of the project, and a
**Spring Boot** REST API behind it.

- **Frontend:** standalone components, Angular Router with route guards per role,
  reactive forms, `HttpClient` with an interceptor for the JWT, and state in signals inside
  services (no NgRx). The analytics are plain TypeScript functions with unit tests, outside
  the components. Charts use Chart.js through ng2-charts; the heatmap is a custom grid.
- **Backend:** stores lots, sessions and rates in a **PostgreSQL** database on Neon,
  handles sign-in with JWT tokens and checks each user's role on every request.
- **Hosting:** the frontend is on Netlify, the API on Render. The free Render plan puts the
  server to sleep when nobody uses it, so the first request can take 30–60 seconds.

## Running it

- **Backend:** needs Java 17. Set `JWT_SECRET` (at least 32 characters), `ATTENDANT_PASSWORD` and
  `MANAGER_PASSWORD` as environment variables, then run `backend\mvnw.cmd spring-boot:run`.
  Without `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` it uses an in-memory database. The
  API documentation is at `/swagger-ui.html`. Deployment to Render is described in
  [render.yaml](./render.yaml). Tests: `backend\mvnw.cmd test`.
- **Frontend:** in `frontend/`, run `npm install`, then one of:
  - `npm start`: uses the backend running on your own computer (`http://localhost:8080`),
    so start the backend first.
  - `npx ng serve --configuration production`: uses the hosted API on Render. Changes you
    make go to the real database.

  Then open http://localhost:4200. Tests: `npm test`. Production build: `npm run build`.

Never commit passwords or secrets; keep them in environment variables.

## Deployment

Netlify builds the frontend from `main`, with a fallback to `index.html` so that every
address of the app works after a refresh. Render builds the API from `main` with Docker.
The free Netlify plan counts every production deploy, so for part of December I turned
builds off and deployed in batches (see [DEVLOG.md](./DEVLOG.md)).

**The live site is one step behind the repo.** On December 25 only enough credits were left
for one more deploy, and a project that uses up its credits is paused until the next month.
To keep the site online, builds are off: the latest changes (the licence plate check in the
check-in form, and these notes) are in the repo but not deployed to Netlify. The backend on
Render is up to date, so the live API already accepts only Macedonian plates. Run the
frontend locally (see "Running it") to see the newest version.

## AI tools used

- **GitHub Copilot** helped with the backend at the start: authentication, roles, CORS
  and deployment.
- **Claude Code** has been used since December 3. It helped me plan the steps and wrote
  the code for them: the frontend, later backend changes (refusing a plate that is
  already parked, accepting only Macedonian plates, daily revenue by Skopje day, editing
  a lot) and reorganising the backend's commit history. I decided what to build and in
  which order, set up and fixed the hosting, made the counts at the lot, and reviewed and
  tested each step before committing. Its instructions are in [CLAUDE.md](./CLAUDE.md).

How each tool was used, including its mistakes, is recorded in [DEVLOG.md](./DEVLOG.md).
