import test from "node:test";
import assert from "node:assert/strict";
import readExcel, { readSheet } from "read-excel-file/node";
import { parseCsv, csv } from "../src/csv.ts";
import {
  totals,
  sheets,
  writeAttendanceCsv,
  writeAttendanceWorkbook,
} from "../src/exports.ts";
import { Store } from "../server/store.ts";
import { report, inScope } from "../src/model.ts";

// Adapted from CSS's fictional attendance and CSV regression fixtures.
test("January and February visits count in the new year even when the event began in December", () => {
  const series = (month: string, offset: number) =>
    Array.from({ length: 6 }, (_, i) => ({
      participantId: "private-person-" + (i + offset),
      sessionId: month,
      eventId: offset ? "b" : "a",
      late: false,
      durationMinutes: offset ? (i === 0 ? null : 90) : 60,
    }));
  const visits = [
    ...series("2025-12", 0),
    ...series("2026-01", 0),
    ...series("2026-02", 3),
  ];
  assert.deepEqual(
    totals(visits.filter((v) => v.sessionId.startsWith("2026"))),
    {
      people: 9,
      visits: 12,
      lateVisits: 0,
      events: 2,
      sessions: 2,
      contactHours: 13.5,
      missingDurationVisits: 1,
    },
  );
});
test("CSV handles quoted cells, empty cells, mixed line endings and formula-like text", () => {
  assert.deepEqual(
    parseCsv('Name,Notes\n"Example, Alex","Line one\nline two ""quoted"""'),
    [
      ["Name", "Notes"],
      ["Example, Alex", 'Line one\nline two "quoted"'],
    ],
  );
  assert.deepEqual(parseCsv("\uFEFFEmail\r\nalex@example.test\r\n"), [
    ["Email"],
    ["alex@example.test"],
  ]);
  assert.deepEqual(parseCsv("a,,c,\n"), [["a", "", "c", ""]]);
  assert.deepEqual(parseCsv(""), []);
  assert.throws(() => parseCsv('Name\n"Alex'), /never closed/);
  assert.equal(parseCsv(csv([[" =1+1"]]))[0][0], "' =1+1");
});
test("CSV and Excel share aggregate totals and exclude private records", async () => {
  const store = new Store(":memory:");
  store.initialize(true);
  const data = store.staff("Admin", "Test", true);
  const r = report(data, () => true);
  const tables = sheets(r, "Test", true, ["All time"], 0, [
    {
      f: { label: "Region", type: "Choice" },
      counts: [
        ["Rare answer", 1],
        ["Other region", 47],
      ],
    },
    { f: { label: "Comment", type: "Text" }, counts: [["Private answer", 48]] },
    {
      f: { label: "Internal", type: "Choice", internal: true },
      counts: [["Staff answer", 48]],
    },
    {
      f: { label: "Experience", type: "Choice" },
      counts: [
        ["Beginner", 20],
        ["Advanced", 28],
      ],
    },
  ]);
  const text = writeAttendanceCsv(tables);
  for (const p of data.people)
    for (const v of [p.name, p.email, p.id]) assert.ok(!text.includes(v));
  const bytes = Buffer.from(
    await (await writeAttendanceWorkbook(tables)).arrayBuffer(),
  );
  const workbook = JSON.stringify(await readExcel(bytes));
  for (const output of [workbook, text]) {
    for (const value of [
      "Private answer",
      "Rare answer",
      "Other region",
      "Staff answer",
      ...data.people.flatMap((p) => [p.id, p.email, p.name]),
    ])
      assert.ok(!output.includes(value));
    assert.ok(output.includes("Beginner"));
  }
  const summary = await readSheet(bytes, "Summary");
  assert.deepEqual(summary, tables[1].rows);
  assert.ok(
    parseCsv(text).some(
      (row) => row[1] === "Unique attendees" && row[2] === "48",
    ),
  );
  store.db.close();
});

test("real report scope uses inclusive session dates across years and deduplicates repeated visits", () => {
  const store = new Store(":memory:");
  store.initialize(true);
  const d = store.staff("Admin", "Test", true);
  d.events = d.events.slice(0, 2);
  d.events.forEach((e, i) => {
    e.sessions = [
      { id: "prior" + i, date: "2025-12-31", minutes: 60, time: "09:00" },
      {
        id: "current" + i,
        date: i ? "2026-02-01" : "2026-01-01",
        minutes: 60,
        time: "09:00",
      },
    ];
  });
  d.visits = d.events.flatMap((e, i) =>
    e.sessions.flatMap((s) =>
      Array.from({ length: 6 }, (_, n) => ({
        ...d.visits[0],
        status: "Present" as const,
        session: s.id,
        id: s.id + n,
        person: d.people[n + 3 * i].id,
      })),
    ),
  );
  d.visits.push(d.visits.at(-1)!);
  const result = report(d, inScope({ from: "2026-01-01", to: "2026-02-01" }));
  assert.deepEqual(
    result.measures.slice(0, 4).map((m) => m.value),
    [9, 12, 2, 12],
  );
  store.db.close();
});
