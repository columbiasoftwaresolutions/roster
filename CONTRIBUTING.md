# Contributing to Roster

Start with the nonprofit's task. Include a short example using fictional people and say how a volunteer or participant will notice the change. Keep setup possible without a cloud account. Look for a way to solve the problem through shared settings before introducing an organization-specific workflow.

## Local checks

- Use Node 24.14 or later and run `npm ci`.
- Run `npm run dev` and visit `/demo/` to use fictional data. Use a temporary `DATA_DIR` for disposable owner accounts.
- Use `npm run format` and `npm run check` before opening a pull request.
- Run `npm run test:browser` with Chrome installed. Alternatively install Playwright Chromium and set `CHROME_CHANNEL=chromium`. This starts a separate local process on port 15783, creates a temporary database and removes it after the test.

## Review guide

Follow the typed commands in `server/workspace.ts` for writes. Validate inputs and enforce permissions and capacity on the server. Each transaction must either complete with its audit entry or roll back. Add regression tests for report math, retries, visibility and changes to existing data. Keep staff drill-downs separate from public and aggregate projections.

Use native controls, accessible names, keyboard navigation, narrow layouts and readable colors. Test a long translated label and a blank workspace. Document operational changes, including any restore steps.

Keep real records, secrets, private repository links and production exports out of fixtures, screenshots, commit history and issues. Report privacy concerns privately to the repository maintainers. Do not include participant data in the report.

## Project map

- `src/model.ts` contains shared schemas and attendance calculations.
- `src/exports.ts` builds aggregate tables for Excel and CSV.
- `src/main.tsx` contains the application shell, staff session and counter. Other screens live alongside it.
- `server/workspace.ts` implements the commands shared between the Node SQLite store and the static demo in `src/browserDemo.ts`.
- `server/index.ts` handles HTTP boundaries, workspace routing and asset serving.
- `server/accounts.ts` creates owner accounts, verifies passwords and issues scoped sessions.
- `server/backup.ts` supports snapshot creation and recovery.
- `tests/` contains Node tests and the Playwright browser check.
