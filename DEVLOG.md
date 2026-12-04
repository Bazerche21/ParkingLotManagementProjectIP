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
