# Operating a Roster installation

## Ownership and readiness

Record the nonprofit's domain owner, host owner, primary operator, backup operator, update schedule and restore test date in the nonprofit's private records. Keep passwords in its password manager. The nonprofit must control the server, storage and backups. There is no hosted service in this repository.

This version is suited to a supervised trial with fictional data. Each self-service workspace has one administrator. That account controls all records and exports in its workspace. The owner email is a sign-in identifier with no verification or password recovery. Store it securely with the password. The dashboard address includes the workspace ID. Share the separate public URL shown under Share & embed. A public calendar and publicly listed events are visible without sign-in. The counter is for staff and provides access back to the workspace.

Each organization has its own SQLite file. The server operator controls every file and the account index. Do not offer this as a public hosted service without an operational security review, controls on account creation and storage quotas. Create separate installations when different organizations should control their own infrastructure.

Before real use, decide how to authenticate individual team members, restrict each person's access, verify guardians, handle erasure requests and retain signed records. Review wording and consent evidence with the organization. Staff can publish new versions, view the exact text and signer name, and append revocations. The system does not verify age, identity, legal authority or email ownership. Do not use it as the sole record for legal waivers. Avoid medical or other sensitive intake during a trial.

## Staging

Use a single host with Node 24.14+ and persistent local storage. Use the nonprofit's time zone for the process through `TZ`. Session days are calendar dates. The browser uses local time for Today. Database activity timestamps are UTC.

1. Install with `npm ci`, then run `npm run check`. Keep the lockfile with each release.
2. Set `DATA_DIR` to a persistent directory accessible only to the process owner. This directory contains `owners.sqlite` and the per-workspace databases. The site offers self-service registration by default. Restrict staging to invited testers at your proxy.
3. Start with `npm start`. Default binding is loopback on port 5173. Use `PORT` to change the port. Terminate HTTPS at a local reverse proxy, preserve the Host header and overwrite forwarded client addresses. Set `TRUST_LOCAL_PROXY=1` only when that proxy is the only path to the app. Apply additional abuse controls at the proxy. Use `LOCAL_HTTP=1` solely in isolated loopback tests without TLS.
4. Visit the root page, create the owner account, and test the public page in a separate browser. Choose a unique password of 12 or more characters. Sessions last 12 hours and are scoped to individual workspace API paths. Log out on shared devices. Accessing the demo will never log you in to a real workspace.
5. Keep one running instance. Each update needs a backup, a test restore, a reviewed change log and a fresh build. Check dashboard, signup, counter sync and exports after updating.

## Existing single-organization installs

Only existing installations that set `ADMIN_PASSWORD` enable the legacy password-only login at `/app`. These installations keep using `roster.sqlite` and their original public calendar at `/join`. The optional `FACILITATOR_PASSWORD` grants roster-name and attendance access there. Use distinct passwords of at least 16 characters. Restarting invalidates legacy staff sessions. These variables grant no access to self-service workspaces. There is no automatic data migration or transfer of ownership.

## Back up and restore

Keep snapshots outside the checkout and on encrypted storage. Use new directories with an existing parent. Run from the application directory with the same `DATA_DIR` as the running app. First test with fictional records.

```sh
npm run backup -- /secure/roster-2026-12-16
DATA_DIR=/secure/restore-test npm run restore -- /secure/roster-2026-12-16
```

A directory backup copies the owner index, then every referenced workspace and any legacy database. It excludes sessions, checks integrity and foreign keys and refuses to overwrite a destination. Each database has its own consistent snapshot. Pause writes and account creation during backup for a common cutoff. Store only successfully verified snapshots. A filename ending in `.sqlite` selects legacy single-file mode, which omits all self-service accounts.

Start an isolated copy with the restored directory and a separate port. Sign in with the original email and password and compare a known event, signature and attendance total. For recovery, pause writes, keep the original directory intact, switch to the verified directory and restart. The Settings JSON export is for inspection. Unsynced counter entries remain only in that browser until sent.

## Scope and known gaps

- Registrations use immediate first-in waitlist promotion on withdrawal or capacity increase. Staff must contact people themselves. There are no timed offers, email reminders, participant accounts or Google sign-in. A neutral public receipt avoids revealing another registration.
- Guardian details are per profile. There is no verified household portal, downloadable signed PDF or independent public waiver flow.
- The staff counter retains anonymous entries on the device, retries on reconnection and shows failed entries for review. Reopen the same counter to resume. Avoid multiple tabs on one device. Cold offline startup and unattended kiosk lockdown are outside this version.
- Import and export use files. No live Sheets sync, managed hosting, automatic cloud deployment or client-specific extension is included.
- Self-service organizations have no staff invitations or delegated roles yet. Audit history summarizes actions without per-field diffs. There is no automated retention policy or individual deletion workflow. Use only appropriate data and review these gaps before launch.
