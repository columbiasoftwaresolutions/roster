// Runs against a throwaway production build, including real sign-in and HTTP boundaries.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = await mkdtemp(tmpdir() + "/roster-test-");
const port = "15783",
  base = "http://127.0.0.1:" + port,
  password = crypto.randomUUID();
const server = spawn(process.execPath, ["server/index.ts", "--production"], {
  env: {
    ...process.env,
    PORT: port,
    HOST: "127.0.0.1",
    DATA_DIR: dir,
    LOCAL_HTTP: "1",
    ADMIN_PASSWORD: password,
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
  await page.goto(base);
  await label("Password").fill(password);
  await button("Sign in").click();
  await button("Customize").click();
  await label("Organization name").fill("Fictional House");
  await button("Publish changes").click();
  await page.getByText("Changes published").waitFor();
  await button("Overview").click();
  await button("New event").click();
  await label("Event name").fill("Example workshop");
  await label("Program").fill("Arts");
  await label("Location").fill("Studio");
  await label("Places").fill("10");
  await button("Create event").click();
  await page.getByText("Example workshop", { exact: true }).first().waitFor();
  const publicData = await (await fetch(base + "/api/public")).json();
  assert.equal(publicData.settings.name, "Fictional House");
  const event = publicData.events[0];
  assert.equal((await fetch(base + "/api/staff")).status, 401);
  const guest = await browser.newPage({
    viewport: { width: 375, height: 800 },
  });
  guest.setDefaultTimeout(5000);
  await guest.goto(base + "/join/" + event.id);
  await guest.getByLabel("Participant name").fill("Demo Person");
  await guest.getByLabel("Email").fill("example@example.org");
  await guest.getByRole("button", { name: "Submit" }).click();
  await guest.getByText("Thank you, Demo Person!").waitFor();
  const results = await Promise.all(
    Array.from({ length: 19 }, (_, i) =>
      fetch(base + "/api/signup", {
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
  const staff = async () =>
    await (await page.request.get(base + "/api/staff")).json();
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
  await button("Check in guest").click();
  await page.waitForTimeout(6500);
  await page.getByText(/Waiting to reconnect/).waitFor();
  await page.context().setOffline(false);
  await page.getByText(/2 present/).waitFor();
  assert.equal((await staff()).visits.length, 2);
  // Three independent devices each lose connectivity halfway through service.
  const devices = await Promise.all(
    [34, 33, 33].map(async (n) => {
      const device = await browser.newPage({
        storageState: await page.context().storageState(),
      });
      await device.goto(base + "/counter/" + session);
      const tap = device.getByRole("button", {
        name: "Check in guest",
        exact: true,
      });
      await tap.waitFor();
      for (let i = 0; i < n; i++) {
        if (i === 17) await device.context().setOffline(true);
        await tap.click();
      }
      return device;
    }),
  );
  await Promise.all(
    devices.map((d) =>
      d.getByText(/Waiting to reconnect/).waitFor({ timeout: 15000 }),
    ),
  );
  await Promise.all(devices.map((d) => d.context().setOffline(false)));
  await Promise.all(
    devices.map((d) =>
      d.getByText(/· 0 waiting to sync/).waitFor({ timeout: 20000 }),
    ),
  );
  const final = await staff();
  assert.equal(final.visits.length, 102);
  assert.equal(new Set(final.visits.map((v) => v.id)).size, 102);
  console.log("PASS 100 offline guest arrivals on three devices");
  await page.goto(base + "/reports");
  const download = page.waitForEvent("download");
  await button("Excel").click();
  assert.match((await download).suggestedFilename(), /xlsx$/);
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
    (await (await fetch(base + "/api/public")).json()).settings.fields.length,
    0,
  );
  for (const route of [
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
    await page.goto(base + "/" + route);
    await page.locator("main").waitFor();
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
