# CareerPilot AI

**[Open the live demo](https://careerpilot-ai-lac-mu.vercel.app/)** · Explore the dashboard with sample data. Changes reset when you refresh the page.

CareerPilot helps students and early-career applicants track roles, compare a resume with job requirements and plan interview practice. One FastAPI service serves the React build and the private API on the same origin. PostgreSQL persists account data. The separate demo uses in-memory sample records and works without an API key.

## Start with Docker Compose

Use Docker Desktop or Docker Engine with Compose v2, plus Python 3 for the one-time configuration helper. Run commands from the extracted project root.

```sh
python scripts/init_env.py
docker compose up --build --wait
```

On Windows, `py scripts/init_env.py` also works. On macOS or Linux, use `python3` if needed. Open [CareerPilot](http://localhost:8000) and choose **Create account** to save your own work, or **Explore demo workspace** to use sample data. You can check [service health](http://localhost:8000/api/health) and the [API schema](http://localhost:8000/api/openapi.json).

The helper creates a private root `.env` with independent random secrets and refuses to overwrite an existing file. Alternatively, copy `.env.example` to `.env` and set two independently generated hex values for `POSTGRES_PASSWORD` and `JWT_SECRET`. Use at least 32 random bytes each. Compose builds the database URL from the password. The separate `DATABASE_URL` setting is for native development.

```sh
docker compose logs -f app
docker compose down
```

The named volume retains data across ordinary restarts. Keep the original database password. Editing the environment file alone does not change an existing PostgreSQL role. Do not delete the volume unless you intend to erase its data.

## Try the workflow

1. In **My resume**, upload a PDF with selectable text. Check the extracted text and detected skills. The server accepts up to 5 MiB, 12 pages and 80,000 extracted characters. Scans need OCR before upload.
2. In **Job analyzer**, enter a title and paste 30–12,000 characters of job requirements. The company is optional. You can analyze a job before uploading a resume, but scoring needs both inputs.
3. Review matched and missing terms. Choose **Add to applications** to copy the title, company and score into the tracker. Provide the application date, current stage and any notes.
4. In **Interview prep**, try each question aloud, then expand it for an answer guide. In **Learning roadmap**, mark completed weeks. Your latest analysis and its progress are saved together.
5. In **Applications**, open a role, change its status to Interview and provide a local date and time. Future interviews appear on the dashboard and under the bell. These are in-app reminders only.
6. Use **Ctrl K** or **Command K** to find a page, company or role. Use the theme button to switch appearances. **Settings** provides sign-out, demo reset and account deletion.

### Example to reproduce a score

Use a resume mentioning Python, SQL and Git. Try the job description below with the title Junior Backend Developer.

> Build and test backend services using Python, Django, SQL, Docker and Git.

The example covers three of five recognized skills for a **60%** match. Django and Docker are the gaps. The percentage rounds to the nearest whole number. Each distinct catalog skill contributes equally, including preferred skills. Repetitions count once. The score is omitted when no skills can be recognized or a resume is absent. The catalog in `backend/app/skills.json` is shared at build time. Rebuild the frontend after changing it.

This is a keyword comparison. It cannot infer proficiency, distinguish every negation, or predict hiring outcomes. Check the exact skills in the report. Add skills to your resume only when you can support them with evidence.

### Statistics

| Dashboard item | Calculation |
| --- | --- |
| Total applications | All tracked roles, including rejected applications |
| Interviews and offers | Roles currently at each stage |
| This week | Roles in that category applied to today or in the prior six local calendar days |
| Average match score | Rounded mean of non-empty scores, including manually entered values and zero |
| Activity chart | Applications by date applied, plus the subset now at Interview. Seven days uses daily buckets. Thirty and ninety days use ten equal buckets each. Hover or focus to inspect the date range |
| Interview schedule | Future appointments sorted by time. The dashboard lists the first three, and View all opens the full list |

### Demo data

The demo contains a fictional graduate profile, resume text, 48 example applications and date-relative appointments. All company-specific events and scores are illustrative. Demo changes disappear on refresh. The PDF reader in this mode uses PDF.js in the browser. No demo data is inserted into PostgreSQL. The standard production build starts with account access. A separate static demo build is available via `npm run build:demo`. Do not serve that build in place of the account-enabled production frontend.

## Optional Groq coaching

Get a key from the [Groq console](https://console.groq.com/keys). Set `GROQ_API_KEY` in the root `.env`, then recreate the app service with `docker compose up -d --force-recreate app` or restart the native API. The default model is `llama-3.3-70b-versatile`. Adjust `GROQ_MODEL` to a [supported model](https://console.groq.com/docs/models) with chat completions and JSON mode if needed.

When the key is present, the analyzer offers an unchecked opt-in for each job. Enabling it sends the job title, job description and lists of matched and missing skills to Groq. Remove private material from the job text. Resume text, the original file, notes and account fields are excluded. Model output must pass Pydantic validation. A timeout, invalid response or provider rejection returns a labeled local plan. With no key or no opt-in, local practice templates run immediately. The score always uses deterministic matching.

## Native development

Use Python 3.12, Node.js 24 with npm and PostgreSQL 17. Create a dedicated PostgreSQL role and database you control. For example, in an administrator's psql session, run the following commands and set the password at the prompt.

```sql
CREATE ROLE careerpilot LOGIN;
\password careerpilot
CREATE DATABASE careerpilot OWNER careerpilot;
```

Generate the root `.env` as above. Set `DATABASE_URL` to your connection string using the `postgresql+psycopg` driver and a URL-encoded password. The default form targets PostgreSQL on localhost port 5432. Compose keeps its database internal, so this native workflow assumes you have a separate PostgreSQL server.

**Backend terminal**

```sh
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
alembic upgrade head
python -m uvicorn app.main:app --reload --port 8000
```

For Windows PowerShell, replace the activation line with `.\.venv\Scripts\Activate.ps1`. Alternatively, use the virtual environment's Python executable directly.

**Frontend terminal**

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, normally [localhost on port 5173](http://localhost:5173). Vite proxies `/api` to port 8000. Use one browser origin consistently. The API deliberately has no permissive cross-origin policy.

**Single-origin production build without Docker**

Run `npm run build` in `frontend`, then run these commands in `backend` using the activated virtual environment.

```sh
alembic upgrade head
python -m uvicorn app.production:app --host 127.0.0.1 --port 8000
```

The build checks TypeScript before bundling and loads PDF.js only for a demo upload. The production entry point mounts the bundled UI after the API routes.

## Architecture

| Location | Responsibility |
| --- | --- |
| `frontend/src/main.tsx` | React shell, authentication, navigation, global search, session and theme |
| `frontend/src/Dashboard.tsx`, `Art.tsx` | Live statistics, SVG activity chart, interview schedule and original flight illustration |
| `frontend/src/Tracker.tsx`, `Coach.tsx` | Application forms, PDF review, job analysis, practice and progress |
| `frontend/src/model.ts`, `demo.ts` | Typed client, date calculations, browser-only sample data and local PDF processing |
| `backend/app/database.py`, `models.py` | Environment settings, SQLAlchemy sessions, accounts and job records |
| `backend/app/auth.py`, `main.py` | Password hashing, signed sessions, rate limits, request guards and validation errors |
| `backend/app/schemas.py`, `routes.py` | Pydantic contracts, owner-scoped queries and workspace operations |
| `backend/app/pdf_worker.py`, `analysis.py` | Resource-limited PDF extraction, keyword matching, local coaching and optional Groq client |
| `backend/migrations` | Versioned Alembic schema |
| `.github/workflows/checks.yml` | Frontend tests and build, backend checks on PostgreSQL and container startup check |

## API

The API prefix is `/api`. Send `X-CareerPilot: 1` on every modifying request and retain the session cookie. The web client does both automatically. Use JSON except for PDF uploads. Use standard content lengths. Chunked request bodies are rejected. See [interactive docs](http://localhost:8000/api/docs) for schemas. The docs UI does not inject the custom header automatically.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Register or sign in and receive an HttpOnly session cookie |
| POST | `/auth/logout` | Revoke all current sessions for the account |
| DELETE | `/auth/account` | Delete the account and its applications |
| GET | `/workspace` | Fetch the profile, current resume, latest report, application list and AI availability |
| POST | `/jobs` | Add an application |
| PUT, DELETE | `/jobs/{id}` | Replace or delete an owned application |
| POST, DELETE | `/resume` | Upload a PDF in multipart field `file` or erase its extracted data |
| POST, DELETE | `/analysis` | Generate or erase the latest report |
| PUT | `/analysis/progress` | Save completed zero-based week indices for a specific report ID |
| GET | `/health` | Check database connectivity |

Applications support Applied, Screening, Interview, Offer and Rejected. The API accepts offset-aware interview timestamps and returns UTC. Applications are stored independently of the latest analysis. Replacing or deleting a resume clears the report. Running a new analysis replaces the prior plan. Tracked scores remain intact.

## Verification

In the activated backend environment, run the following commands. Pytest defaults to an isolated temporary SQLite database and clears the provider key. To test on PostgreSQL, set `TEST_DATABASE_URL` to a dedicated, already migrated test database. Never point tests at production.

```sh
cd backend
ruff check .
python -m pytest -q
alembic check
```

For PostgreSQL in a POSIX shell with a dedicated test URL exported, run `DATABASE_URL="$TEST_DATABASE_URL" alembic upgrade head` before `python -m pytest -q`. In PowerShell set both environment variables to that test database. Tests wrap changes in transactions and cover validation, privacy, logout revocation, rate limiting, timestamps, persistence, PDF parsing, counting and Groq success, timeout and malformed responses. Provider tests use mocks and incur no API calls.

```sh
cd frontend
npm ci
npm test
npm run build
npm audit
```

The frontend suite checks calendar grouping, score arithmetic, updates to the interview list, matching aliases and roadmap generation.

## Deployment and privacy

- Set `COOKIE_SECURE=true` for HTTPS. Terminate TLS at a trusted reverse proxy, route the whole origin to the app, limit upload bodies to 6 MiB and pass client addresses only from trusted proxies. The local Compose port binds to loopback.
- The app hashes passwords with Argon2id and uses an eight-hour signed JWT in an HttpOnly, SameSite Strict cookie. It verifies the token and account version on each protected request. Store long, independent secrets in your deployment secret manager. Keep them out of the frontend and Git.
- Login and registration share a per-IP limit of 20 attempts per minute. PDF uploads and analyses have separate per-account limits of eight and ten per minute. These counters live in one process. Use a shared gateway limiter before scaling to multiple replicas.
- The PDF worker reads bytes from standard input with a timeout and Linux CPU and memory limits. The application retains extracted text, skills and file name. It does not archive the uploaded binary. Temporary upload buffers may use disk. Protect PostgreSQL, temporary storage and backups with appropriate encryption and access control.
- Plan backups, deletion retention, restore drills, monitoring and a privacy notice before onboarding real users. Do not log request bodies, database parameters or cookies. Run migrations once as a release job for multi-instance deployments.
- This release uses email and password registration without mailbox verification or password recovery. Add a verified email provider for those flows if required. The workspace returns all of one user's roles at once. Add pagination and server aggregates if usage grows beyond individual job searches.
