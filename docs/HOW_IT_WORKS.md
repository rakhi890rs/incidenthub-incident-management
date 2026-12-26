# How IncidentHub works

This follows real requests through the code, then explains the main decisions. Keep the files open while you read.

## 1. The three parts

| Part | Runs in | Job |
|---|---|---|
| React | The browser | Show pages, collect input |
| Express | Node.js on the server | Check permissions and rules |
| MongoDB | The database server | Store data |

React never talks to MongoDB. It asks Express, and Express decides. Anyone can change what runs in their own browser, so **hiding a button is convenience, and the backend check is security**.

## 2. How the frontend reaches the backend

In development, React runs on port 5173 and Express on 4000. The browser only calls `/api/...` on 5173, and Vite passes those requests on (see `proxy` in `vite.config.js`). To the browser it's all one site, so the login cookie simply works. In production, Vercel does the same job and passes them on to Render.

Every call lives in `frontend/src/api/client.js`. Pages use two hooks:

- `useFetch` loads data and tracks loading and errors.
- `useAction` runs a change, shows the result as a toast and disables the button meanwhile.

## 3. Logging in

1. `LoginPage` checks the form with Zod, then sends `POST /api/auth/login`.
2. The rate limiter in `app.js` checks that there haven't been too many failed attempts.
3. `validate` checks the body and keeps only the expected fields.
4. `authService.loginUser` finds the user and compares the password with the stored **hash**. A hash can't be turned back into the password, so a leaked database doesn't directly reveal passwords.
5. `setAuthCookie` creates a **JWT**: the user's id and an expiry time, signed with `JWT_SECRET`. Changing even one character breaks the signature.
6. The browser stores the cookie and sends it with every later request.

JavaScript can't read an `httpOnly` cookie, so after a refresh React asks `GET /auth/me` who is logged in. If nobody is, that returns 401. The 401 in the browser console on the login page is normal.

## 4. Resolving an incident

This is the most important flow. The assigned engineer fills in the form, which sends:

```http
PATCH /api/incidents/<id>/status
{ "status": "Resolved", "rootCause": "...", "resolutionDetails": "..." }
```

| Step | File | Question | If not |
|---|---|---|---|
| `authenticate` | `middleware/auth.js` | Who is this? | 401 |
| `validate` | `middleware/validate.js` | Is the input well formed? | 400 |
| `changeStatus` | `controllers/incidentController.js` | Passes the request to the service | |
| Load incident | `services/incidentService.js` | Does it exist? | 404 |
| `assertCanWorkOn` | same | Admin or assignee? | 403 |
| `NEXT_STATUS` | `config/constants.js` | Is this move allowed? | 409 |
| Final rule | `services/incidentService.js` | Root cause and resolution given? | 400 |

Then the incident and its timeline entries are saved, and React loads the page's data again.

Any `throw new AppError(409, '...')` along the way jumps straight to `errorHandler`, which sends the JSON reply. That's why controllers need no `try/catch`: Express 5 passes on errors from async functions by itself.

## 5. Transactions

Resolving writes to two collections. If the server crashed between them, the incident would be Resolved with no record of who did it.

A **transaction** makes it all or nothing. `changeIncident` wraps the load, the checks and both saves. If anything throws, MongoDB undoes everything. One test makes the timeline save fail and checks that the status didn't change.

It also handles two people clicking at once. MongoDB notices that both changed the same document and runs one of them again. The second time, the rules see the new status and reject it with 409. There's a test for this too.

Transactions need a **replica set**, which is MongoDB running in the mode that keeps a log of changes. Atlas always does. `npm run db:local` starts one on your computer. If the server isn't one, the backend refuses to start.

## 6. Storing and reading data

- **References:** an incident stores only the service's `_id`. `populate('service', 'name')` fetches the name when it's needed, so renaming a service updates it everywhere.
- **Indexes:** like the index of a book, they let MongoDB jump to matching records without reading them all. The ones in `Incident.js` match the filters the app uses. A *unique* index also blocks duplicates, even when two requests arrive together.
- **Aggregation:** a list of steps MongoDB runs on the data. For the average time to resolve: keep resolved incidents (`$match`), subtract `createdAt` from `resolvedAt`, then average (`$group` with `$avg`). The database returns one number instead of sending every incident to Node.

## 7. Decisions and trade-offs

| Decision | Why | What it costs |
|---|---|---|
| Timeline in its own collection | It keeps growing and is never edited | One extra query per page |
| JWT in a cookie, not localStorage | A malicious script can't read it | Needs protection from other sites, given by `SameSite=Lax` |
| Role read from the database each time | Role changes apply at once | One small query per request |
| Resolved is final | The history stays trustworthy | A returning problem needs a new incident |
| Validation on both sides | Fast feedback in the browser, safety on the server | Rules are written twice |
| No delete for services | Their incidents would point to nothing | Old services stay in the list |

## 8. Bugs found while testing in the browser

**The page crashed after login.** `useEffect(() => window.scrollTo(0, 0))` returned the result of `scrollTo`. In newer browsers that's a Promise, and React expects a cleanup function or nothing. Adding braces fixed it (`AppLayout.jsx`).

**"Clear filters" left the old text in the search box.** The box keeps its own copy of the text and didn't notice when the URL changed. It now follows outside changes (`SearchBox` in `IncidentsPage.jsx`).

## 9. Check your understanding

Try to answer these without looking:

1. What stops someone registering as an admin by adding `"role": "Admin"` to the request?
2. An engineer skips the website and calls the API directly with Postman. What stops them resolving someone else's incident?
3. What's the difference between 401, 403 and 409 here?
4. Why is the average time to resolve calculated in MongoDB and not in React?
5. What happens if the timeline entry fails to save?
6. Why isn't the JWT in localStorage?
