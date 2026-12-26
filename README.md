# IncidentHub

A shared place for small development teams to report, assign, investigate and resolve service incidents. Built with MongoDB, Express, React and Node.js.

![Dashboard with active incidents, service health and the busiest services](docs/screenshots/dashboard.png)

## The problem

Small teams often handle outages over chat. Messages scroll away, nobody is sure who owns the problem, and the fix is forgotten by the next time it happens.

IncidentHub gives every incident one owner, one status and one permanent history. When someone reports a new problem, it shows how earlier incidents on the same service were fixed.

## Features

- **Accounts and roles:** register, log in and log out, with Admin and Engineer roles enforced by the backend
- **Services:** each has a health status (Healthy, Degraded or Down) and its incident counts
- **Incidents:** report, assign, edit, search, filter and page through them
- **Fixed workflow:** Open → Investigating → Resolved, with rules that can't be skipped
- **Timeline:** an append-only record of who did what, and when
- **Dashboard:** live numbers calculated by MongoDB, including average time to resolve
- **Past fixes:** the causes and fixes of earlier incidents on the same service
- **Responsive design:** works on desktop and phone

| Action | Admin | Engineer |
|---|---|---|
| View services, incidents, timelines and the dashboard | Yes | Yes |
| Report an incident | Yes | Yes |
| Change status and add notes | Any incident | Only incidents assigned to them |
| Assign or reassign an engineer | Yes | No |
| Edit incident details | Yes | No |
| Create and edit services | Yes | No |

Engineers can read every incident, not just their own. During an outage the whole team needs to see what is happening, and past fixes only help if everyone can read them. Their incident list opens on "Assigned to me".

## Screenshots

| | |
|---|---|
| ![Incident with its full timeline](docs/screenshots/incident-details.png) Incident details and timeline | ![Report form showing a past fix](docs/screenshots/report-incident.png) Reporting, with past fixes alongside |
| ![Incident list with filters](docs/screenshots/incidents.png) Incident list | ![Service with previous incidents](docs/screenshots/service-details.png) Service details |

More are in [docs/screenshots](docs/screenshots). They show the sample data from `npm run seed:demo`.

**Live demo:** https://incidenthub-incident-management.vercel.app

**API health check:** https://incidenthub-api-a13y.onrender.com/api/health

Anyone can create an engineer account. For security, the admin login isn't published here.

The backend uses free hosting, which sleeps when nobody visits. The first load can take about a minute. The setup is described in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Technology

| Part | Tools |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Recharts, Lucide |
| Backend | Node.js, Express, Mongoose, Zod, JSON Web Tokens, bcryptjs, Helmet, express-rate-limit |
| Database | MongoDB (a replica set, for transactions) |
| Testing | Vitest, Supertest, mongodb-memory-server |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

**1. Get the code and install packages**

```bash
git clone https://github.com/rakhi890rs/incidenthub-incident-management.git
cd incidenthub-incident-management
npm install --prefix backend
npm install --prefix frontend
```

**2. Create `backend/.env`**

Copy `backend/.env.example` to `backend/.env`, then fill in the empty values. To generate a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**3. Start a database** (choose one)

- **Local:** in its own terminal, run the command below and leave it open. It downloads MongoDB the first time and keeps your data in `backend/.data`. The default `MONGODB_URI` already points to it.
  ```bash
  cd backend
  npm run db:local
  ```
- **MongoDB Atlas:** create a free cluster and put its connection string in `MONGODB_URI`.

**4. Create the first admin**

```bash
cd backend
npm run seed        # only the admin, from the ADMIN_* values
npm run seed:demo   # or: the admin plus sample engineers, services and incidents
```

The sample data has 3 engineers, 5 services and 10 incidents. Both commands are safe to run again: they only add what is missing, and never change or delete existing records.

The sample engineers are `priya@example.com`, `arjun@example.com` and `neha@example.com`. Their password is your `DEMO_PASSWORD`.

**5. Run the app**, using one terminal for each

```bash
cd backend && npm run dev     # http://localhost:4000
cd frontend && npm run dev    # http://localhost:5173
```

In older Windows PowerShell versions, run the two parts of each line separately, because `&&` isn't supported.

Open http://localhost:5173.

### Environment variables (`backend/.env`)

| Name | Purpose |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | API port, 4000 by default |
| `MONGODB_URI` | Connection string for a replica set |
| `MONGODB_DB_NAME` | Database to use, `incidenthub` by default |
| `JWT_SECRET` | Signs login sessions, at least 32 characters |
| `JWT_EXPIRES_IN_HOURS` | Session length, 8 by default |
| `CLIENT_ORIGIN` | Address of the React app, used for CORS |
| `COOKIE_SAME_SITE` | `lax` by default. `none` only if the browser calls the API on another domain |
| `SEED_ON_START` | `true` adds the admin and sample data when the server starts, if missing. `false` by default |
| `TRUST_PROXY` | Number of proxies in front of the server, 0 by default |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account |
| `DEMO_PASSWORD` | Password for the sample engineers |

If the backend doesn't use port 4000, copy `frontend/.env.example` to `frontend/.env` and change the address there.

### Production

The project is set up for MongoDB Atlas, Render (backend) and Vercel (frontend). [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) has every step. Vercel passes `/api` requests on to Render, so the browser sees one site and the login cookie works in every browser.

It can also run on a single server: run `npm run build` in `frontend`, then start the backend with `NODE_ENV=production` behind HTTPS. Express then serves the built React app too.

## Testing

```bash
cd backend && npm test
cd frontend && npm run lint
```

The 54 backend tests send real HTTP requests to the app and use a temporary MongoDB replica set, so transactions and unique indexes are tested as they really behave. They cover:

- registration, login, forged cookies and login rate limiting
- what each role can and can't do
- creating incidents as each role, with valid and invalid input
- the sample data, including running it twice
- every workflow rule, including two people changing the same incident at once
- timeline order, and undoing a change when its timeline entry can't be saved
- search, filters, pagination and dashboard calculations
- the health check, caching and CORS settings used in production

There are no automated frontend tests. The main workflows were checked in Chromium at desktop and phone sizes.

## Architecture

```text
React page → api/client.js → Express route → middleware → controller → service → Mongoose model → MongoDB
```

| Layer | Its one job |
|---|---|
| Route | Match a URL to its middleware and controller |
| Middleware | Check the login, role and input |
| Controller | Read the request and send the response |
| Service | Apply business rules and talk to the database |
| Model | Describe and protect the stored data |

[docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) follows a request through each layer and explains the main decisions.

```text
├── backend/
│   ├── src/
│   │   ├── config/        settings, constants, database connection
│   │   ├── models/        User, Service, Incident, IncidentUpdate
│   │   ├── validators/    Zod rules for each request
│   │   ├── middleware/    login, roles, validation, rate limit, errors
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/      business rules
│   │   ├── seed/          first admin and sample data
│   │   ├── utils/
│   │   ├── app.js         builds the Express app
│   │   └── server.js      connects to MongoDB and starts it
│   ├── scripts/           local database and seed commands
│   └── tests/
├── frontend/src/
│   ├── api/               every API call
│   ├── components/        shared interface parts
│   ├── context/           logged-in user, toast messages
│   ├── hooks/             loading data, running actions
│   ├── layouts/
│   ├── pages/
│   ├── routes/            login and admin guards
│   └── utils/
├── docs/
└── render.yaml            backend settings for Render
```

### Database

| Collection | Main fields | Purpose |
|---|---|---|
| `users` | name, email (unique), password (hash), role | Who can act |
| `services` | name (unique, ignoring case), description, healthStatus | What can break |
| `incidents` | title, description, service, severity, status, assignedTo, createdBy, rootCause, resolutionDetails, resolvedAt | A problem as it is now |
| `incidentupdates` | incident, type, message, previousStatus, newStatus, performedBy, createdAt | What happened to it over time |

A service has many incidents, and an incident has many updates. They are linked by ObjectId references.

## Business rules

All of these are enforced in `backend/src/services/incidentService.js`:

1. A new incident starts as Open and unassigned.
2. It needs an assigned engineer before it can move to Investigating.
3. It can't skip from Open to Resolved, or move backwards.
4. Resolving it requires a root cause and resolution details.
5. A resolved incident is read-only, even for admins.
6. Only an admin or the assigned engineer can change its status or add notes.
7. Each change and its timeline entry are saved in one transaction: both or neither.

## Login and security

- Passwords are hashed with bcrypt and never returned by the API.
- The session is a signed JWT in an `httpOnly`, `SameSite=Lax` cookie, which browser JavaScript can't read.
- The role is read from the database on every request, never from the client.
- Registration always creates an Engineer. The first admin comes from the seed script.
- Zod removes unexpected fields, so a request can't set protected ones such as `role` or `status`.
- Failed logins give the same message whether or not the email exists, and repeated attempts are limited.

## API

All paths start with `/api`. Everything except the health check, register, login and logout needs a logged-in user.

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/health` | Anyone | Whether the API and database are working |
| POST | `/auth/register` | Anyone | Create an engineer account |
| POST | `/auth/login` | Anyone | Log in |
| POST | `/auth/logout` | Anyone | Clear the login cookie |
| GET | `/auth/me` | Logged in | The current user |
| GET | `/users?role=Engineer` | Admin | List users |
| GET | `/services` | Logged in | List services with incident counts |
| GET | `/services/:id` | Logged in | One service |
| POST | `/services` | Admin | Create a service |
| PATCH | `/services/:id` | Admin | Edit a service |
| GET | `/services/:id/resolved-incidents` | Logged in | Its 10 latest fixes |
| GET | `/incidents` | Logged in | List incidents |
| GET | `/incidents/:id` | Logged in | One incident |
| POST | `/incidents` | Logged in | Report an incident |
| PATCH | `/incidents/:id` | Admin | Edit title, description or severity |
| PATCH | `/incidents/:id/assign` | Admin | `{ "assignedTo": "<userId>" }` |
| PATCH | `/incidents/:id/status` | Admin or assignee | `{ "status", "rootCause", "resolutionDetails" }` |
| GET | `/incidents/:id/updates` | Logged in | The timeline |
| POST | `/incidents/:id/updates` | Admin or assignee | `{ "message": "..." }` |
| GET | `/dashboard` | Logged in | Dashboard numbers |

`GET /incidents` accepts `search`, `status`, `severity`, `service`, `assignedTo=me`, `page` and `limit` (50 at most).

```json
{ "success": true, "message": "Incident created", "data": {} }
{ "success": false, "message": "An engineer must be assigned before investigation" }
```

Invalid input also returns an `errors` list naming each field. Status codes: 200, 201, 400 (invalid input), 401 (not logged in), 403 (not allowed), 404, 409 (duplicate or not allowed in the current state), 413 (request too large), 429 (too many attempts), 500, and 503 (database not connected).

## Known limitations

- Service health is set by an admin. The app doesn't monitor real servers.
- There is no password reset, email notification or page for managing users.
- Logging out clears the cookie, but a stolen copy of it would work until it expires.
- Opening a page number that doesn't exist, such as `/incidents?page=99`, shows an empty list with no way back.
- Login attempts are limited per address and email together, and counted in memory, so the count resets on restart and isn't shared between servers.
- Title search checks titles one by one. A very large database would need a text index.
- Lists don't update by themselves. Refresh to see a teammate's changes.

## Future improvements

- A page where admins manage users and roles
- Incident reports exported as PDF or CSV
- Automated frontend tests
- Automatic health checks for services

## AI-assisted development experience

**Claude** wrote the initial version of the application, its tests, the deployment settings and the documentation, working from my requirements. It also helped fix problems found while testing and deploying.

**Code0** is the tool this assessment asks for. I plan to use it for these activities:

| Code0 activity | Status |
|---|---|
| Understand the architecture | Pending |
| Review authentication and authorization | Pending |
| Review the incident workflow rules | Pending |
| Find and write a missing test | Pending |
| Review a React component and fix a bug | Pending |

No Code0 activity has been completed yet. Each stays pending until I have done it and checked the result myself. The prompts are in [docs/CODE0_GUIDE.md](docs/CODE0_GUIDE.md), and the results will be in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).
