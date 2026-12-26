# Deployment

| Part | Host | Settings come from |
|---|---|---|
| Database | MongoDB Atlas | The Atlas website |
| Backend | Render | `render.yaml` |
| Frontend | Vercel | `frontend/vercel.json` |

## Current deployment

- **Site:** https://incidenthub-incident-management.vercel.app
- **API:** https://incidenthub-api-a13y.onrender.com/api/health

A push to `main` updates Vercel by itself. If Render doesn't pick it up, use **Manual Deploy → Deploy latest commit**. If `render.yaml` changed, use **Manual sync** on the Blueprint instead.

## Set it up from scratch

Do the steps in order, because each one needs an address from the step before. Button names on these sites change now and then, so look for the closest match.

## How login works across two hosts

The website and the API have different addresses. Browsers such as Safari block cookies from a second site, which would break login.

So the browser only ever talks to Vercel. Vercel passes `/api/...` on to Render, and the browser sees one site:

```text
Browser → https://<site>.vercel.app/api/... → https://<service>.onrender.com/api/...
```

The cookie stays `httpOnly`, `Secure` and `SameSite=Lax`. Local development works the same way, with Vite in place of Vercel.

## 1. MongoDB Atlas

1. Create an account at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a **free** cluster. Choose AWS and Singapore if it's offered, because the backend runs in Singapore.
2. Under **Database Access**, add a database user. Use a generated password with only letters and numbers, so it needs no special encoding in the address. Under **Specific Privileges**, choose `readWrite` on the database `incidenthub`, so this user can't reach other projects on the cluster.
3. Under **Network Access**, add `0.0.0.0/0`. This lets Render connect from any of its addresses, so the strong password is what protects the database. For tighter access later, use the addresses under **Connect → Outbound** on your Render service, plus your own.
4. On the cluster, choose **Connect → Drivers** and copy the connection string. Put in the password, and add `incidenthub` before the `?`:

```text
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/incidenthub?retryWrites=true&w=majority
```

Keep this string private. Atlas clusters are replica sets, so transactions work.

## 2. The first accounts

There is nothing to run. Render's free plan has no command line, so `render.yaml` sets `SEED_ON_START` to `true`. When the server starts, it adds the admin, sample engineers, services and incidents if they are missing. It never changes or deletes existing records.

Render makes up both passwords. After step 3, find them in Render under **Environment**:

| Account | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `ADMIN_PASSWORD` |
| Engineers | `priya@example.com`, `arjun@example.com`, `neha@example.com` | `DEMO_PASSWORD` |

Changing these settings later does not change the password of an account that already exists.

## 3. Render (backend)

1. Create an account at [render.com](https://render.com) and connect GitHub.
2. Choose **New → Blueprint** and select this repository. Render reads `render.yaml`.
3. Enter the Atlas string as `MONGODB_URI`.
4. Apply it and wait for the service to go live.
5. Copy its address, such as `https://<service>.onrender.com`, and open `/api/health` on it. You should see `"success":true`.

To set it up by hand instead, choose **New → Web Service** with these settings:

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Runtime | Node |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Plan | Free |

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `MONGODB_URI` | The Atlas string |
| `MONGODB_DB_NAME` | `incidenthub` |
| `JWT_SECRET` | A new random value, not your local one (the README shows how to make it) |
| `CLIENT_ORIGIN` | The Vercel address, once you have it |
| `COOKIE_SAME_SITE` | `lax` |
| `TRUST_PROXY` | `1` |

Don't set `PORT`, because Render provides it. To add the first accounts, also set `SEED_ON_START` to `true`, `ADMIN_NAME`, `ADMIN_EMAIL`, and strong values for `ADMIN_PASSWORD` and `DEMO_PASSWORD`.

## 4. Vercel (frontend)

`frontend/vercel.json` has two rules. The first sends `/api` requests to the backend. The second sends every other address to React, so refreshing an inner page works.

If your Render address is different from the one in that file, change it there and push before you continue.

1. Create an account at [vercel.com](https://vercel.com) and connect GitHub.
2. Choose **Add New → Project** and import this repository.
3. Use these settings:

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |

4. Deploy, then copy the main address, such as `https://<site>.vercel.app`.

No environment variables are needed. Vercel's preview deployments use the same live backend and database.

## 5. Connect the two

Set `CLIENT_ORIGIN` in `render.yaml` to the exact Vercel address and push. Then open the Blueprint in Render and choose **Manual sync** if it hasn't updated by itself. If you set the service up by hand, change it under **Environment** instead.

## 6. Check the live site

Use a private window:

- [ ] `https://<site>.vercel.app/api/health` shows `"success":true`
- [ ] Logging in as the admin works, and you stay logged in after a refresh
- [ ] Refreshing on an inner page such as `/incidents` works
- [ ] A new account becomes an Engineer and has no "Manage services" link
- [ ] An incident can go from reported to assigned, investigated and resolved
- [ ] The dashboard numbers change
- [ ] It works on a phone, including an iPhone if you can borrow one
- [ ] Logging out works

Then put the real address in the README and in `SUBMISSION_CHECKLIST.md`.

## Before you share it

- **The server sleeps.** Render's free plan stops it after 15 minutes without visitors, and waking takes about a minute. Open the site shortly before a reviewer does. The app explains the wait.
- **Keep passwords off GitHub.** Send reviewers a login privately. An engineer login is safer to share than the admin one.
- **Anyone can register** as an engineer and report incidents, so check the data now and then.

## Problems

| What you see | Likely cause |
|---|---|
| Render log: "Invalid environment settings" | The log names the variable to fix |
| Render log: "Could not connect to MongoDB" | Wrong password, or `0.0.0.0/0` is missing in Atlas |
| Render log: "does not support transactions" | `MONGODB_URI` isn't an Atlas cluster |
| Dashboard is empty, or there are no services to choose | Look for "Sample data" or "Seeding failed" in the Render log |
| Site opens, but says the server can't be reached | Check `/api/health` on Render first, then the address in `frontend/vercel.json` |
| Login works, but a refresh logs you out | Check that the address starts with `https` and `VITE_API_URL` isn't set |

## Alternative: call the backend directly

The browser can also call Render without going through Vercel. **This isn't recommended**, because Safari and some private windows block the login cookie.

- Vercel: set `VITE_API_URL` to the Render address
- Render: set `COOKIE_SAME_SITE` to `none`, and `CLIENT_ORIGIN` to the exact Vercel address

Then redeploy both.
