// Runs against a throwaway production build, including real sign-in and HTTP boundaries.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = await mkdtemp(tmpdir() + "/roster-test-");
const port = "15783",
  host = "http://127.0.0.1:" + port,
  password = crypto.randomUUID();
const server = spawn(process.execPath, ["server/index.ts", "--production"], {
  env: {
    ...process.env,
    PORT: port,
    HOST: "127.0.0.1",
    DATA_DIR: dir,
    LOCAL_HTTP: "1",
    ADMIN_PASSWORD: "",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const label = (name) => page.getByLabel(name, { exact: true }).first();
  await page.goto(host);
  await page.locator('a[href="/start"]:visible').first().click();
  await label("Organization name").fill("Fictional House");
  await page.getByRole("button", { name: /Volunteer visits/ }).click();
  await button("Continue").click();
  await button("Continue").click();
  const email = "one@example.org";
  await label("Your name").fill("Example Staff");
  await label("Email").fill(email);
  await label("Password").fill(password);
  await button("Create workspace").click();
  await page.waitForURL("**/w/*/");
  const path = new URL(page.url()).pathname.slice(0, -1);
  const base = host + path,
    api = host + "/api" + path;
  const staff = async () =>
    await (await page.request.get(api + "/staff")).json();
  const initial = await staff();
  assert.equal(initial.people.length, 0);
  assert.equal(initial.settings.person, "Volunteer");
  const post = (route, data) =>
    guest.request.post(host + "/api/" + route, {
      headers: { "X-Roster": "1" },
      data,
    });
  const guest = await browser.newPage({
    viewport: { width: 375, height: 800 },
  });
  guest.setDefaultTimeout(5500);
  const create = {
    name: "Second Admin",
    email,
    password,
    workspace: { ...initial.settings, name: "Second House" },
  };
  const other = await (
    await post("create", { ...create, email: "two@example.org" })
  ).json();
  assert.ok(other.slug);
  assert.equal((await guest.request.get(api + "/staff")).status(), 401);
  assert.equal(
    (await page.request.get(host + "/api/w/" + other.slug + "/staff")).status(),
    401,
  );
  assert.equal(
    (
      await post(path.slice(1) + "/action", { type: "undo", revision: 1 })
    ).status(),
    401,
  );
  const demo = await (await page.request.get(host + "/api/demo/staff")).json();
  assert.ok(demo.demo);
  await page.request.post(host + "/api/demo/action", {
    headers: { "X-Roster": "1" },
    data: {
      type: "settings",
      revision: demo.revision,
      settings: { ...demo.settings, name: "Demo change" },
    },
  });
  assert.equal((await staff()).settings.name, "Fictional House");
  await button("Log out").click();
  await page.waitForURL(host + "/");
  assert.equal((await page.request.get(api + "/staff")).status(), 401);
  await page.goto(host + "/signin");
  await label("Email").fill(email);
  await label("Password").fill(password);
  await button("Sign in").click();
  await page.waitForURL(base + "/");
  await button("New event").click();
  await label("Event name").fill("Example workshop");
  await label("Program").fill("Arts");
  await label("Location").fill("Studio");
  await label("Places").fill("10");
  await button("Create event").click();
  await page.waitForURL(base + "/share");
  await page.getByText("Preview on an example website").click();
  const preview = page.frameLocator("iframe");
  await preview.getByText("Example workshop").click();
  assert.ok(
    await preview.getByRole("button", { name: "Preview only" }).isDisabled(),
  );
  const snippet = await label("Website embed code").inputValue();
  assert.equal(
    (await fetch(base + "/settings/embed")).headers.get("x-frame-options"),
    "DENY",
  );
  const publicData = await (await fetch(api + "/public")).json();
  assert.equal(publicData.settings.name, "Fictional House");
  const event = publicData.events[0];
  assert.equal((await fetch(api + "/staff")).status, 401);
  const second = await (
    await fetch(host + "/api/w/" + other.slug + "/public")
  ).json();
  assert.equal(second.events.length, 0);
  assert.equal(second.settings.name, "Second House");
  await guest.goto(base + "/join/" + event.id);
  await guest.getByLabel("Volunteer name").fill("Demo Person");
  await guest.getByLabel("Email").fill("example@example.org");
  await guest.getByRole("button", { name: "Submit" }).click();
  await guest.getByText("Thank you, Demo Person!").waitFor();
  // Use the actual snippet on a different site with no Roster session.
  const site = createServer((_, res) => res.end(snippet)).listen(
    0,
    "127.0.0.1",
  );
  await once(site, "listening");
  try {
    await guest.goto("http://localhost:" + site.address().port);
  } finally {
    site.close();
  }
  assert.equal(await guest.locator("a").getAttribute("href"), base + "/join");
  const frame = guest.frameLocator("iframe");
  await frame.getByText("Example workshop").click();
  await frame.getByLabel("Volunteer name").fill("Garden Visitor");
  await frame.getByLabel("Email").fill("garden@example.org");
  await frame.getByRole("button", { name: "Submit" }).click();
  await frame.getByText("Thank you, Garden Visitor!").waitFor();
  const registered = await staff();
  assert.ok(registered.people.some((p) => p.name === "Garden Visitor"));
  const results = await Promise.all(
    Array.from({ length: 20 - registered.registrations.length }, (_, i) =>
      fetch(api + "/signup", {
        method: "POST",
        headers: { "content-type": "application/json", "X-Roster": "1" },
        body: JSON.stringify({
          type: "signup",
          event: event.id,
          person: {
            name: "Guest " + i,
            guardian: "",
            email: "shared@example.org",
            answers: {},
          },
          request: crypto.randomUUID(),
        }),
      }),
    ),
  );
  assert.ok(results.every((r) => r.ok));
  const data = await staff();
  assert.equal(
    data.registrations.filter((r) => r.status === "Confirmed").length,
    10,
  );
  assert.equal(
    data.registrations.filter((r) => r.status === "Waitlisted").length,
    10,
  );
  const session = event.sessions[0].id;
  await page.goto(base + "/check-in/" + session);
  await button("Present").click();
  await page.getByText("1 present", { exact: true }).waitFor();
  await button("Guest counter").click();
  await button("Check in guest").click();
  await button("Undo last guest").click();
  await page.context().setOffline(true);
  for (let i = 0; i < 5; i++) await button("Check in guest").click();
  await page.getByText(/Waiting to reconnect/).waitFor({ timeout: 12000 });
  await page.context().setOffline(false);
  await page.getByText(/6 present/).waitFor();
  assert.equal(new Set((await staff()).visits.map((v) => v.id)).size, 6);
  await page.goto(base + "/people");
  await button("Import CSV").click();
  await page.locator("input[type=file]").setInputFiles({
    name: "roster.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Name,Email,Neighborhood\nExample A,a@example.org,North\nExample B,b@example.org,South",
    ),
  });
  await page
    .getByLabel("Neighborhood")
    .selectOption({ label: "New staff field · Text" });
  await button("Import 2 people").click();
  await page.getByText("Example A", { exact: false }).first().waitFor();
  assert.equal((await staff()).people.length, 22);
  assert.equal(
    (await (await fetch(api + "/public")).json()).settings.fields.length,
    0,
  );
  for (const route of [
    "/",
    "/start",
    "/signin",
    "",
    "programs",
    "people",
    "reports",
    "customize",
    "consent",
    "share",
    "settings",
    "check-in/" + session,
    "join",
    "embed",
  ]) {
    await page.setViewportSize({ width: 375, height: 810 });
    const marketing = route.startsWith("/");
    await page.goto(marketing ? host + route : base + "/" + route);
    await page
      .locator(marketing ? "h1" : "main")
      .first()
      .waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      route + " overflows mobile viewport",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS staff setup, public mobile signup, concurrent capacity, check-in, offline retry, mobile layouts",
  );
} finally {
  await browser?.close();
  server.kill();
  await once(server, "exit");
  await rm(dir, { recursive: true, force: true });
}
