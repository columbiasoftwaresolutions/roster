import test from "node:test";
import assert from "node:assert/strict";
import { Store, type Command } from "../server/store.ts";
import {
  day,
  defaults,
  report,
  validSignature,
  rangeStart,
} from "../src/model.ts";

const person = {
  name: "Test Student",
  guardian: "Example Parent",
  email: "test@example.org",
  answers: {},
};
const event = {
  title: "Drawing",
  location: "Park",
  program: "Art",
  art: "art",
  visibility: "Public",
  capacity: 10,
  access: "Registration",
  waiver: "",
  description: "",
  sessions: [
    { date: day(), time: "10:00", minutes: 90 },
    { date: day(), time: "12:00", minutes: 60 },
  ],
} as const;
function fixture() {
  const store = new Store(":memory:");
  store.initialize(false);
  const admin = (input: unknown) => store.execute(input, "Admin", "Test");
  const staff = () => store.staff("Admin", "Test", false);
  const signup = (input = {}) =>
    store.execute(
      {
        type: "signup",
        person,
        event: store.events[0].id,
        request: crypto.randomUUID(),
        ...input,
      },
      "Public",
      "Web",
    );
  return { store, admin, staff, signup };
}
test("capacity, FIFO waitlist, shared emails and repeated requests", () => {
  const { admin, staff, signup } = fixture();
  admin({ type: "event", event });
  for (let i = 0; i < 20; i++) {
    const request = crypto.randomUUID();
    signup({ request, person: { ...person, name: "Child " + i } });
    signup({ request });
  }
  const data = staff();
  assert.equal(data.people.length, 20);
  const confirmed = data.registrations.filter((r) => r.status === "Confirmed");
  assert.equal(confirmed.length, 10);
  const request = {
    type: "decision",
    status: "Confirmed",
    registration: data.registrations[0].id,
  };
  assert.throws(() => admin(request), /places/);
  admin({ ...request, registration: confirmed[0].id, status: "Withdrawn" });
  assert.throws(() => admin(request), /places/);
  assert.equal(
    staff().registrations.filter((r) => r.status === "Confirmed").length,
    10,
  );
});
test("applications hold no places until approved", () => {
  const { admin, staff, signup } = fixture();
  admin({
    type: "event",
    event: { ...event, access: "Application", capacity: 1 },
  });
  signup();
  signup();
  const [a, b] = staff().registrations;
  assert.equal(a.status, "Pending");
  admin({ type: "decision", registration: b.id, status: "Confirmed" });
  assert.throws(
    () => admin({ type: "decision", registration: a.id, status: "Confirmed" }),
    /places/,
  );
});
test("private events reject signup, link-only events require direct link, and staff fields stay private", () => {
  const { admin, signup, store } = fixture();
  admin({ type: "event", event });
  signup();
  const key = store.events[0].id;
  assert.equal(
    JSON.stringify(store.publicData()).includes(person.email),
    false,
  );
  const limited = store.staff("Facilitator", "F", false);
  assert.equal(limited.people[0].email, "");
  assert.throws(
    () => store.execute({ type: "person", person }, "Facilitator", "F"),
    /denied/,
  );
  for (const visibility of ["Link only", "Private", "Draft"]) {
    admin({ type: "visibility", event: key, visibility });
    assert.equal(store.publicData().events.length, 0);
    assert.equal(
      store.publicData(key).events.length,
      visibility === "Link only" ? 1 : 0,
    );
    if (visibility !== "Link only") assert.throws(() => signup());
  }
});
test("signatures are append only, minor changes carry forward, material changes invalidate", () => {
  const { store, staff, admin, signup } = fixture();
  const publish = (material: boolean, id?: string) =>
    admin({
      type: "waiver",
      title: "Participation",
      body: "Terms",
      material,
      id,
    });
  publish(true);
  const waiver = store.waivers[0].id;
  admin({ type: "event", event: { ...event, waiver } });
  assert.throws(() => signup());
  assert.equal(staff().people.length, 0);
  const signature = { version: 1, signer: "Example Parent", agree: true };
  signup({ signature });
  const person = staff().people[0].id;
  const valid = () => validSignature(staff(), person, waiver);
  publish(false, waiver);
  assert.ok(valid());
  publish(true, waiver);
  assert.ok(!valid());
  assert.throws(() => signup({ signature }));
  admin({
    type: "sign",
    person,
    waiver,
    signature: { ...signature, version: 3 },
  });
  assert.ok(valid());
  admin({ type: "revoke", person, waiver });
  assert.ok(!valid());
  assert.throws(() => store.db.exec("delete from signatures"), /Append only/);
});
test("report math includes anonymous visits, late is a subset, absences and withdrawals are distinct", () => {
  const { staff, signup, admin } = fixture();
  admin({ type: "event", event });
  signup();
  const data = staff(),
    person = data.people[0].id;
  const [a, b] = data.events[0].sessions;
  const mark: Command = {
    type: "visit",
    session: a.id,
    status: "Present",
    person,
    request: crypto.randomUUID(),
    late: true,
    count: 1,
  };
  admin(mark);
  admin(mark);
  admin({
    ...mark,
    request: crypto.randomUUID(),
    person: null,
    count: 3,
    late: false,
  });
  admin({
    ...mark,
    request: crypto.randomUUID(),
    session: b.id,
    late: false,
    status: "Absent",
  });
  const totals = () => report(staff(), () => true).measures.map((m) => m.value);
  assert.deepEqual(totals(), [1, 2, 1, 3, 1, 1, 0, 1, 4]);
  admin({ ...mark, request: crypto.randomUUID(), session: b.id, late: false });
  admin({
    type: "decision",
    status: "Withdrawn",
    registration: data.registrations[0].id,
  });
  assert.deepEqual(totals(), [1, 3, 2, 4, 1, 1, 1, 1, 5]);
});
test("settings use optimistic revisions and preserve answers on undo", () => {
  const { staff, admin, signup } = fixture();
  const settings = {
    ...defaults,
    metrics: [2, 6],
    range: "Last 7 days",
    fields: [
      {
        id: "zone",
        label: "Zone",
        type: "Text",
        options: "",
        required: true,
        active: true,
        report: true,
      },
    ],
  };
  admin({ type: "settings", settings, revision: 1 });
  assert.deepEqual(staff().settings.metrics, [2, 6]);
  assert.equal(rangeStart(staff().settings.range, "2026-01-02"), "2025-12-27");
  assert.throws(() => admin({ type: "settings", settings, revision: 1 }));
  admin({ type: "event", event });
  assert.throws(() => signup());
  signup({ person: { ...person, answers: { zone: "North" } } });
  admin({ type: "undo", revision: 2 });
  assert.equal(staff().settings.fields[0].active, false);
  assert.equal(staff().people[0].answers.zone, "North");
});

test("a possible repeat signup cannot take a second place or change an existing profile", () => {
  const { staff, admin, signup } = fixture();
  admin({ type: "event", event });
  signup();
  signup({
    person: { ...person, name: " TEST   student ", guardian: "Another" },
  });
  const [repeat, original] = staff().registrations;
  assert.equal(repeat.status, "Pending");
  assert.equal(original.status, "Confirmed");
  assert.equal(staff().people[1].guardian, person.guardian);
});
test("staff can link and unlink repeat attendees without rewriting records", () => {
  const { staff, admin, signup } = fixture();
  for (let i = 0; i < 2; i++) {
    admin({ type: "event", event });
    signup();
    const data = staff();
    admin({
      type: "visit",
      request: crypto.randomUUID(),
      session: data.events[0].sessions[0].id,
      person: data.people[0].id,
      status: "Present",
      count: 0,
      late: false,
    });
  }
  const [profile, primary] = staff().people.map((p) => p.id);
  admin({ type: "identity", profile, primary });
  const totals = () => report(staff(), () => true).measures.map((m) => m.value);
  assert.deepEqual(totals().slice(0, 3), [1, 2, 2]);
  assert.throws(() =>
    admin({ type: "identity", profile: primary, primary: profile }),
  );
  admin({ type: "identity", profile, primary: null });
  assert.deepEqual(totals().slice(0, 3), [2, 2, 2]);
});
test("expired events and missing profiles fail, even through direct API requests", () => {
  const { admin, signup } = fixture();
  admin({
    type: "event",
    event: {
      ...event,
      sessions: [{ date: "2000-01-01", time: "09:00", minutes: 60 }],
    },
  });
  assert.throws(() => signup(), /unavailable/);
  assert.throws(
    () => admin({ type: "person", person, id: "missing" }),
    /no longer exists/,
  );
});

import type { Response } from "express";
import { Accounts } from "../server/accounts.ts";
import { snapshotSite } from "../server/backup.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
test("owner credentials survive backup without preserving active sessions", async () => {
  const d = mkdtempSync(tmpdir() + "/roster-backup-");
  try {
    const accounts = new Accounts(d);
    const password = crypto.randomUUID();
    const registration = {
      email: "staff@example.org",
      password,
      name: "Operator",
      workspace: defaults,
    };
    let status = 200,
      slug = "";
    const res = {
      status(value: number) {
        status = value;
        return this;
      },
      cookie() {},
      json(value: { slug?: string }) {
        if (value.slug) slug = value.slug;
      },
    } as unknown as Response;
    await accounts.authenticate(registration, true, res, false);
    assert.ok(slug);
    const account = accounts.db.prepare("select verifier from owners").get();
    assert.ok(account?.verifier instanceof Uint8Array);
    assert.equal(Buffer.from(account.verifier).includes(password), false);
    await accounts.authenticate(
      { ...registration, email: "STAFF@example.org" },
      true,
      res,
      false,
    );
    assert.equal(status, 409);
    await accounts.authenticate(
      { ...registration, password: crypto.randomUUID() },
      false,
      res,
      false,
    );
    assert.equal(status, 401);
    const store = new Store(accounts.file(slug));
    store.initialize(false);
    store.execute({ type: "person", person }, "Admin", "Test");
    assert.equal(store.all("SELECT * FROM logins").length, 1);
    snapshotSite(d, d + "/copy");
    store.db.close();
    accounts.db.close();
    snapshotSite(d + "/copy", d + "/restored");
    const restoredAccounts = new Accounts(d + "/restored");
    assert.equal(restoredAccounts.owner(slug)?.name, "Operator");
    const restored = new Store(restoredAccounts.file(slug));
    restoredAccounts.db.close();
    assert.equal(
      restored.staff("Admin", "Test", false).people[0].name,
      person.name,
    );
    assert.deepEqual(restored.all("SELECT * FROM logins"), []);
    restored.db.close();
    assert.throws(() => snapshotSite(d + "/copy", d), /fresh destination/);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
test("CSV additions are private and a bad row rolls the entire import back", () => {
  const { admin, staff, store } = fixture();
  const command = {
    type: "import",
    revision: 1,
    additions: [
      {
        id: "area",
        label: "District",
        type: "Choice",
        options: "East, West",
        active: true,
        report: true,
        required: true,
      },
    ],
    people: [{ ...person, answers: { area: "East" } }],
  };
  assert.throws(() =>
    admin({
      ...command,
      people: [...command.people, { ...person, answers: { area: "Other" } }],
    }),
  );
  assert.equal(staff().people.length, 0);
  assert.equal(staff().revision, 1);
  admin(command);
  assert.equal(staff().people[0].answers.area, "East");
  assert.equal(store.publicData().settings.fields.length, 0);
});
