# Code0 guide

Five tasks to do with the [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) on this project. This is a plan, not a record. Real results go in [CODE0_LOG.md](CODE0_LOG.md).

## Before you start

1. Clone the repository, open it in VS Code and get it running using the README.
2. Install Code0, sign in to a Frigga account and choose a chat provider.
3. Add this repository in Code0 with the **+** button. Add only this one.
4. Never paste your `.env` file, passwords or connection strings into a prompt.

## For each task

1. Paste the prompt exactly, and save the evidence straight away.
2. Check every claim yourself before changing any code.
3. Fill in the log while it's fresh, including anything Code0 got wrong.
4. Commit code changes separately, one commit per task.

Save screenshots in `docs/screenshots/code0/`, named like `task-1-answer.png`. Check that no password, key or `.env` file is visible.

If time is short, do tasks 1, 2 and 5. They cover understanding, security and debugging.

## Task 1: Understand the architecture

**Objective:** trace one request from the button to the database, and be able to explain every step.

**Files:** `frontend/src/components/IncidentForms.jsx`, `frontend/src/api/client.js`, `backend/src/routes/incidentRoutes.js`, `backend/src/middleware/`, `backend/src/controllers/incidentController.js`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Explain the architecture of this repository by tracing one request: an engineer submits the "Resolve incident" form. Go step by step from the React component to MongoDB and back. For each step give the file, the function, and what it checks. List every error status the request can return and the exact condition that causes it. Do not change any code.
```

**Verify yourself:**
- Open every function it names. Does it exist, and does it do what Code0 says?
- Compare the order of the checks with `changeStatus` in `incidentService.js`.
- Cause two of the errors yourself, and compare the status codes in the browser's Network tab.

**Evidence to capture:**
- Code0's answer
- The Network tab showing one of the errors

## Task 2: Review authentication and authorization

**Objective:** find real weaknesses, and learn to separate them from false alarms.

**Files:** `backend/src/middleware/auth.js`, `backend/src/utils/authCookie.js`, `backend/src/middleware/rateLimit.js`, `backend/src/services/authService.js`, `backend/tests/auth.test.js`

**Prompt:**

```text
Review the authentication and authorization code in the backend as a security reviewer. For each concern give the file and line, a concrete way to exploit it, how serious it is, and whether an existing test already covers it. Separate real problems from optional improvements. Do not change any code.
```

**Verify yourself:**
- Try each attack it describes, on your local copy only, with Postman or a small test.
- Compare its list with the README's "Known limitations".
- Mark each concern as real, already handled or wrong, and say how you know.

**Evidence to capture:**
- Code0's list of concerns
- The response to one attack you tried

## Task 3: Review the incident workflow rules

**Objective:** check that no request can skip a rule.

**Files:** `backend/src/services/incidentService.js`, `backend/src/config/constants.js`, `backend/src/models/Incident.js`, `backend/src/validators/incidentValidators.js`

**Prompt:**

```text
Compare the incident workflow code with the seven rules under "Business rules" in README.md. For each rule, name the lines that enforce it and describe any request, or any two requests sent at the same time, that could break it. Say which rules are also protected by the database model. Do not change any code.
```

**Verify yourself:**
- Find the enforcing lines for each rule yourself.
- Send two requests it says should fail, such as Open straight to Resolved, and note the replies.
- If it claims two simultaneous requests can break a rule, compare that with the test "accepts only one of two identical moves".

**Evidence to capture:**
- Code0's rule-by-rule answer
- The replies to your two requests

## Task 4: Find and write a missing test

**Objective:** add one useful backend test that you understand completely.

**Files:** `backend/tests/incidents.test.js`, `backend/tests/workflow.test.js`, `backend/tests/helpers.js`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Compare the business rules in backend/src/services/incidentService.js with the files in backend/tests. List the behaviours that no test checks, most important first. In particular, is there a test for what the previous engineer can still do after an incident is reassigned? Then write one test for the most important gap, using the existing helpers and style.
```

**Verify yourself:**
- Search the test files to confirm the case really is missing.
- Run `npm test` in `backend`. Every test should pass.
- Break the rule in `incidentService.js` on purpose. Your new test must fail. Undo the change and run the tests again.

**Evidence to capture:**
- The new test passing
- The same test failing while the rule is broken
- The commit link

## Task 5: Review a React component and fix a bug

**Objective:** find the cause of a real bug, then fix it.

**The bug:** open `http://localhost:5173/incidents?page=99`. The page says that incidents were found, but also "No incidents here", with no way back. It was found during testing and left unfixed, so this is real debugging.

**Files:** `frontend/src/pages/IncidentsPage.jsx`, `backend/src/services/incidentService.js`

**Prompt:**

```text
Review frontend/src/pages/IncidentsPage.jsx. Known bug: opening /incidents?page=99 when there are fewer pages shows "incidents found" and "No incidents here" together, with no way back to page 1. Find the root cause and name the lines responsible. Compare fixing it in the frontend with fixing it in the backend, and recommend the smaller, safer option. Explain first and wait before changing code.
```

**Verify yourself:**
- Reproduce the bug before the fix.
- After the fix, `?page=99` should show incidents or a clear way back.
- Check that paging, filters and "Clear filters" still work. You need more than 10 incidents to see the page buttons.
- Run the backend tests, and the frontend lint and build.
- Remove this bug from the README's "Known limitations".

**Evidence to capture:**
- The page before and after the fix
- The commit link
