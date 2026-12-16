# Operating one Roster installation

## Ownership and readiness

Record the nonprofit's domain owner, host owner, primary operator, backup operator, update schedule and restore test date in the nonprofit's private records. Keep passwords in its password manager. The nonprofit must control the server, storage and backups. There is no hosted service in this repository.

This version is suited to a supervised trial with fictional data. It has two shared staff credentials. The administrator can see and export all records. A facilitator can see names on confirmed rosters across all events and record attendance, including anonymous visits. The role cannot see contact details, custom answers or signer names through the API. Activity history identifies the role. The counter is for staff and provides access back to the staff workspace.

Before real use, decide how to authenticate individual team members, restrict each person's access, verify guardians, handle erasure requests and retain signed records. Review wording and consent evidence with the organization. Staff can publish new versions, view the exact text and signer name, and append revocations. The system does not verify age, identity, legal authority or email ownership. Do not use it as the sole record for legal waivers. Avoid medical or other sensitive intake during a trial.

## Staging

Use a single host with Node 24.14+ and persistent local storage. Use the nonprofit's time zone for the process through `TZ`. Session days are calendar dates. The browser uses local time for Today. Database activity timestamps are UTC.

1. Install with `npm ci`, then run `npm run check`. Keep the lockfile with each release.
2. Set `ADMIN_PASSWORD` through the host's secret settings. Optionally set a distinct `FACILITATOR_PASSWORD`. Each must be at least 16 characters. Set `DATA_DIR` to a persistent directory accessible only to the process owner.
3. Start with `npm start`. Default binding is loopback on port 5173. Use `PORT` to change the port. Terminate HTTPS at a local reverse proxy, preserve the Host header and overwrite forwarded client addresses. Set `TRUST_LOCAL_PROXY=1` only when that proxy is the only path to the app. Apply additional abuse controls at the proxy. Use `LOCAL_HTTP=1` solely in isolated loopback tests without TLS.
4. Sign in with the admin credential. Choose Customize, publish your settings and test the public calendar on another device. The production database starts empty. Changing the password and restarting signs out all sessions. Sessions otherwise expire after 12 hours.
5. Keep one running instance. Each update needs a backup, a test restore, a reviewed change log and a fresh build. Check dashboard, signup, counter sync and exports after updating.

## Back up and restore

Keep snapshots outside the checkout and on encrypted storage. Test this with fictional records first. Run from the application directory with the same `DATA_DIR` used by the running app. Choose a new filename for each snapshot.

```sh
npm run backup -- /secure/roster-2026-12-16.sqlite
DATA_DIR=/secure/restore-test npm run restore -- /secure/roster-2026-12-16.sqlite
```

The backup uses a consistent SQLite snapshot, clears login sessions and checks database integrity and foreign keys. Restore refuses to overwrite a database or its journal. Start an isolated copy with the restored directory and a separate port. Compare a known event, signature and attendance total. For recovery, pause writes, keep the original directory intact, switch the service to the verified directory and restart. The Settings JSON export is for inspection. Restore uses the SQLite snapshot. Unsynced counter entries live only in that browser until sent.

## Scope and known gaps

- Registrations use immediate first-in waitlist promotion on withdrawal or capacity increase. Staff must contact people themselves. There are no timed offers, email reminders, self-service accounts or Google sign-in. A neutral public receipt avoids revealing another registration.
- Guardian details are per profile. There is no verified household portal, downloadable signed PDF or independent public waiver flow.
- The staff counter retains anonymous entries on the device, retries on reconnection and shows failed entries for review. Reopen the same counter to resume. Avoid multiple tabs on one device. Cold offline startup and unattended kiosk lockdown are outside this version.
- Import and export use files. No live Sheets sync, managed hosting, automatic cloud deployment or client-specific extension is included.
- Roles are broad. Audit history summarizes actions without per-field diffs. There is no automated retention policy or individual deletion workflow. Use only appropriate data and review these gaps before launch.
