# Submission checklist

Last checked on 26 December 2026.

## Completed and verified

**Code**
- [x] 54 of 54 backend tests pass from a fresh install
- [x] Frontend lint and production build pass
- [x] No known vulnerabilities reported by `npm audit`

**On a local copy, in a real browser**
- [x] Admin and engineer login, and logout
- [x] Both roles can create an incident
- [x] Assign → Investigate → Resolve, with a root cause and resolution required
- [x] Timeline, past fixes, search and filters
- [x] No sideways scrolling at phone width

**On the live site**
- [x] Site, health check and database connection
- [x] Dashboard, services and incidents come from MongoDB
- [x] An engineer can create an incident
- [x] An engineer can't create services, assign incidents, list users or change someone else's incident
- [x] The login cookie can't be read by JavaScript, and API replies aren't cached

**Repository**
- [x] Public, with no `.env` files, secrets, `node_modules` or temporary files in its history
- [x] README, API, architecture and deployment documents match the code

## Completed but not independently verified

- [ ] Admin login on the live site
- [ ] The full Admin-to-Engineer workflow on the live site
- [ ] Logged-in pages of the live site on a real phone
- [ ] Safari and Firefox

## Pending my personal action

- [ ] Complete at least three Code0 tasks from [CODE0_GUIDE.md](CODE0_GUIDE.md)
- [ ] Record them in [CODE0_LOG.md](CODE0_LOG.md), then delete unused activities and the comment
- [ ] Update the Code0 part of the README
- [ ] Test the live Admin-to-Engineer workflow
- [ ] Ask Frigga where to submit, and whether using Claude alongside Code0 is acceptable
- [ ] Be able to explain every part of the code
- [ ] Open the repository and the demo in a private window, then send both links
