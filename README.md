# Roster

Run a free community program, take attendance and explain the numbers to a funder. Each nonprofit gets a staff dashboard, a public calendar and a separate database on the server.

[Try Roster online](https://columbiasoftwaresolutions.github.io/roster/) · [Explore the sample dashboard](https://columbiasoftwaresolutions.github.io/roster/?page=/demo/)

The online demo runs entirely in your browser. Try the example data or choose **Get started** to practice with your own branding. Use fictional details only. No account or password is required. Open the public page in the same browser to try a signup. Other visitors have their own copies. After an hour of inactivity, the workspace expires. Use **Settings → Clear practice data** to remove it sooner.

![Roster landing page with an illustrated community garden](docs/landing.jpg)
[Watch the 28-second product film](launch-film/Roster.mp4)

![Fictional community center dashboard with attendance totals and a session calendar](docs/overview.png)

**Pilot software.** Try it with fictional records. See [handoff and limitations](HANDOFF.md) before collecting personal information.

## Try it locally

Install Node.js 24.14+ and npm. In the project folder run

```sh
npm ci
npm run dev
```

Open [Roster](http://127.0.0.1:5173). Choose one of two paths.

- [Explore a demo](http://127.0.0.1:5173/demo/) with a fictional community center. Changes stay in a temporary browser-specific workspace on the server. It resets after an hour of inactivity, on restart or when demo capacity is reached.
- [Create a workspace](http://127.0.0.1:5173/start). Pick a starting point, preview your brand, then create the owner account. Your organization starts empty. [Sign in again](http://127.0.0.1:5173/signin) with your email and password. The email is a login identifier. This version has no email verification or password recovery.

Never expose the development server to the internet. For staging, use the built server and persistent storage as described in [Handoff](HANDOFF.md).

## Run your first session

1. In **Customize**, pick a starting point for youth programs, classes, drop-in services or volunteer visits. Preview your logo, colors, type, terminology, public page and intake questions. Choose Professional or Illustrated, the dashboard sections, up to four metrics and their reporting period. Publish when ready. **Undo last save** restores the previous settings and preserves answers.
2. In **People**, import a CSV from your spreadsheet. Map a full name, match existing fields or create staff-only fields. Check the sample values before saving. You can also start with an empty list.
3. Use **Consent** to publish an agreement. A material revision requires everyone to sign again. For new events choose registration, staff-reviewed application or drop-in. Add weekly dates, a capacity and an optional agreement.
4. In **Share & embed**, copy the public address, QR code or calendar embed. Your first upcoming public event takes you here. Expand the example website to try registration inside the calendar. Submissions count toward capacity. Keep the separate link in the snippet for sites that block frames. Use the event screen for link-only addresses. Anyone with that address can use it. Private and draft events are staff-only.
5. Open a scheduled session. Mark attendance, add walk-ins or use **Guest counter** for anonymous arrivals. Keep the device in staff hands. Only the counter queues offline, and the page must already be open. Wait for zero pending visits before putting the device away.
6. Open **Reports**, select dates and click a number to see its source records. CSV and Excel include grouped figures, definitions and scope. Only public choice and yes/no fields can appear in demographic exports. If any answer group has fewer than five attendees, its entire breakdown stays private. Review event and location totals for small groups before sharing. The separate People CSV includes private details.

## Connecting a website

For a shared calendar, run the server behind HTTPS. A site administrator can point a subdomain such as `signup.example.org` to that installation and configure TLS and the reverse proxy separately. Copy the link and embed code from that address. Roster does not configure DNS or import a website’s branding. Use the logo upload and color picker. Only public embed pages allow framing. A proxy that adds a blanket frame ban will block them too. The frame fills the available width and scrolls within 640 pixels. Public signup uses the server directly without a staff session. The practice demos depend on browser storage or a demo cookie, so try those in the built-in preview.

## What counts

Each present person counts once per session. Late arrivals are a subset. A withdrawal leaves past attendance intact. Anonymous visits contribute to visits, counts and contact hours and never increase unique people. An unmarked roster leaves attendance unknown. Contact hours use scheduled minutes and round once at the end. Program and location filters use the current event details. Reportable answers use the current primary profile.

A public submission creates a separate profile to protect saved information. A possible repeat on the same event goes to review and holds no additional place. Verify identities before linking profiles in People. Linking affects reports, keeps signatures separate and can be reversed. Resolve conflicting attendance marks first.

## Development

The GitHub Pages build uses SQLite compiled to WebAssembly. Both builds run the same workspace commands. Run `npm run build:pages` to create the static demo in `dist-pages/` for the `/roster/` base path. GitHub Actions deploys that directory after checks pass on the upstream main branch. The demo keeps two separate SQLite snapshots in IndexedDB for the sample and custom workspaces. Expiration is checked on access. Use the server build for shared access across devices.

React and TypeScript run in the browser. Express serves the built app and a same-origin JSON API. A single Node process manages a directory of owners and one SQLite file per workspace on persistent disk. Demo data stays in memory. Fonts are bundled locally. No analytics or third-party account is required.

- [Operations, access, backup and recovery](HANDOFF.md)
- [Contribution guide](CONTRIBUTING.md)
- [MIT license](LICENSE)

This project adapts the CSV parser, aggregate attendance logic, workbook structure and fictional test cases developed by Columbia Software Solutions for The Animation Project. It includes no client database or client repository history.
