# Code0 guide

Five tasks to do with the [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) on this project. This is a plan, not a record. Real results go in [CODE0_LOG.md](CODE0_LOG.md).

## Before you start

1. Clone the repository, open it in VS Code and get it running using the README.
2. Install Code0, sign in to a Frigga account and choose a chat provider.
3. Add this repository in Code0 with the **+** button. Add only this one.
4. Never paste your `.env` file, passwords or connection strings into a prompt.

For each task:

1. Paste the prompt exactly, and save the answer or a screenshot straight away.
2. Check every claim yourself before changing any code.
3. Run the verification steps.
4. Fill in the log while it's fresh, including anything Code0 got wrong.
5. Commit code changes separately, one commit per task.

Tasks 1, 2 and 5 are the best three if time is short. They cover understanding, security and debugging.

## Task 1: Trace how an incident is resolved

**Objective:** understand the most important request from the button to the database.

**Files:** `frontend/src/components/IncidentForms.jsx`, `frontend/src/api/client.js`, `backend/src/routes/incidentRoutes.js`, `backend/src/middleware/`, `backend/src/controllers/incidentController.js`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Trace what happens in this repository when an engineer submits the "Resolve incident" form. Go step by step from the React component to MongoDB and back. For each step give the file, the function, and what it checks. List every error status the request can return and the exact condition that causes it. Do not change any code.
```

**Verify:**
- Open each function it names. Does it exist, and does it do what Code0 says?
- Compare the order of the checks with `changeStatus` in `incidentService.js`.
- With the app running, cause two of the errors yourself and compare the status codes in the browser's Network tab.

## Task 2: Review login and permissions

**Objective:** find real weaknesses, and learn to separate them from false alarms.

**Files:** `backend/src/middleware/auth.js`, `backend/src/utils/authCookie.js`, `backend/src/middleware/rateLimit.js`, `backend/src/services/authService.js`, `backend/tests/auth.test.js`

**Prompt:**

```text
Review the authentication and authorization code in the backend as a security reviewer. For each concern give the file and line, a concrete way to exploit it, how serious it is, and whether an existing test already covers it. Separate real problems from optional improvements. Do not change any code.
```

**Verify:**
- For each concern, try the described attack with Postman or a small test.
- Check the README's "Known limitations", which already lists some.
- Mark each concern as real, already handled or wrong, and say how you know.

## Task 3: Find and write a missing test

**Objective:** add one useful backend test.

**Files:** `backend/tests/incidents.test.js`, `backend/tests/helpers.js`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Compare the business rules in backend/src/services/incidentService.js with backend/tests/incidents.test.js. List the behaviours that no test checks, most important first. In particular, is there a test for what the previous engineer can still do after an incident is reassigned? Then write one test for the most important gap, using the existing helpers and style.
```

**Verify:**
- Search the test file to confirm the case really is missing.
- Run `npm test` in `backend`. All tests should pass.
- Break the rule in `incidentService.js` on purpose. Your new test must fail. Undo the change and run the tests again.

## Task 4: Improve a React component

**Objective:** make error messages clearer for people who use screen readers.

**Files:** `frontend/src/context/ToastProvider.jsx`, `frontend/src/hooks/useAction.js`

**Prompt:**

```text
Review frontend/src/context/ToastProvider.jsx for accessibility. Success and error messages are currently announced to screen readers in the same way. Explain whether errors should be announced differently and why, then suggest the smallest change that does it without changing how the messages look.
```

**Verify:**
- Read the change and explain each line in your own words.
- Run `npm run lint` and `npm run build` in `frontend`.
- Cause one success and one error message. Both should look the same as before. Inspect the page to confirm the new attributes.

## Task 5: Debug a real bug

**Objective:** find the cause of a real defect, then fix it.

**The bug:** open `http://localhost:5173/incidents?page=99`. The page says that incidents were found, but also "No incidents here", and there is no button to get back. It was noticed while testing and left unfixed, so this is a real debugging task.

**Files:** `frontend/src/pages/IncidentsPage.jsx`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Bug: opening /incidents?page=99 when there is only one page shows "incidents found" and "No incidents here" together, with no way back to page 1. Find the root cause and name the lines responsible. Compare fixing it in the frontend with fixing it in the backend, then recommend the smaller, safer option. Explain first and wait before changing code.
```

**Verify:**
- Reproduce the bug before the fix and take a screenshot.
- After the fix, `?page=99` should show incidents or a clear way back.
- Check that normal paging, filters and "Clear filters" still work. You need more than 10 incidents to see the page buttons.
- Run the backend tests and the frontend lint and build.
