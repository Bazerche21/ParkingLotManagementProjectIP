# Parking Lot Management Dashboard

Parking Lot Management Dashboard is a web application for the people who run a parking
lot. It replaces paper logs and counting cars by hand. One screen shows how many spaces
are free right now, which vehicles are parked and for how long, how much the lot has
earned, and when it is likely to fill up.

The app is built for two kinds of users. **Attendants** work at the entrance. They check
vehicles in when they arrive and check them out when they leave, and they watch the live
occupancy of each lot, split into regular, handicapped and EV-charging spaces.
**Managers** can do everything an attendant can. They can also create lots, set parking
rates, read daily revenue reports and the audit log, and delete sessions entered by
mistake. Each user sees only the parts of the app their role allows.

Besides the live numbers, the dashboard shows patterns over time. A heatmap shows which
hours of the week are busiest. Another view shows how long different kinds of vehicles
usually stay. For today, the app estimates when the lot will be full, based on the usual
arrivals and departures for that weekday and hour. If it is not likely to fill up, it
says so. All times follow local time in North Macedonia (Europe/Skopje), including the
daylight-saving changes.

The data is modelled on a real parking lot: **Parking Novo Lisice 1** in Aerodrom, Skopje, a
residential lot where I park every day. It has 96 spaces (90 regular, 4 handicapped,
2 EV charging) and is open 24/7. The lot is free, so the hourly rates in the app are
example values. Occupancy is recorded in a counting sheet (date, time, occupied spaces
per type), and the seed data is built from those recordings, not invented.

## Live links

- Frontend: https://parkinglotmanagementprojectip.netlify.app
- API: https://parking-lot-api-sjrh.onrender.com (documentation at `/swagger-ui.html`)

## How it is built

The project has an **Angular** frontend, which is the focus of the project, and a
**Spring Boot** REST API behind it. The API stores lots, sessions and rates in a
**PostgreSQL** database on Neon. It handles sign-in with JWT tokens and checks each
user's role on every request. The frontend is hosted on Netlify and the API on Render.
The free Render plan puts the server to sleep when nobody uses it, so the app shows a
"waking up the server" message while the first request is in progress.

## Status

The backend API is deployed on Render with a Neon database. The frontend app layout is
deployed on Netlify; every push to `main` redeploys both. The first milestone (December 14) adds login, the lot pages with live occupancy, and
check-in/check-out. The final version (December 27) adds the sessions page, analytics,
revenue reports and rate management.

## Running it

- **Backend:** needs Java 17. Set `JWT_SECRET` (at least 32 characters), `ATTENDANT_PASSWORD` and
  `MANAGER_PASSWORD` as environment variables, then run `backend\mvnw.cmd spring-boot:run`.
  Without `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` it uses an in-memory database. The
  API documentation is at `/swagger-ui.html`. Deployment to Render is described in
  [render.yaml](./render.yaml).
- **Frontend:** in `frontend/`, run `npm install`, then `npm start` and open
  http://localhost:4200.

Never commit passwords or secrets; keep them in environment variables.

## AI tools used

GitHub Copilot helped with the backend: authentication, roles, CORS and deployment.
Claude Code has been used since December 3 for planning, the frontend and reorganising
the backend's commit history. Its instructions are in [CLAUDE.md](./CLAUDE.md). How each
tool was used, including its mistakes, is recorded in [DEVLOG.md](./DEVLOG.md).
