// Adapted from the CSS attendance report exporter. Keep both formats
// on the same aggregate-only projection, separate from staff drill-downs.
import { csv } from "./csv.ts";
import { day, type report } from "./model.ts";
type Value = string | number;
export interface AggregateSheet {
  name: string;
  rows: Value[][];
}
type Rows = ReturnType<typeof report>["rows"];
export function totals(
  visits: {
    participantId: string | null;
    eventId: string;
    sessionId: string;
    late: boolean;
    durationMinutes: number | null;
  }[],
) {
  return {
    people: new Set(visits.map((v) => v.participantId).filter(Boolean)).size,
    visits: visits.length,
    lateVisits: visits.filter((visit) => visit.late).length,
    events: new Set(visits.map((v) => v.eventId)).size,
    sessions: new Set(visits.map((v) => v.sessionId)).size,
    contactHours:
      Math.round(
        visits.reduce(
          (sum, v) => sum + Math.max(0, v.durationMinutes ?? 0),
          0,
        ) / 6,
      ) / 10,
    missingDurationVisits: visits.filter((v) => v.durationMinutes === null)
      .length,
  };
}

function grouped(
  name: string,
  rows: Rows,
  key: (r: Rows[number]) => string,
  title?: (r: Rows[number]) => string,
): AggregateSheet {
  const groups = new Map<string, Rows>();
  for (const row of rows) {
    const k = key(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(row);
  }
  return {
    name,
    rows: [
      [
        "Group",
        "Unique attendees",
        "Total visits",
        "Late",
        "Events attended",
        "Sessions attended",
        "Contact hours",
        "Visits missing duration",
      ],
      ...[...groups]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([label, list]) => {
          const t = totals(
            list.map((r) => ({
              participantId: r.person,
              eventId: r.meeting.event.id,
              sessionId: r.session,
              late: r.late,
              durationMinutes: r.meeting.minutes,
            })),
          );
          return [
            title ? title(list[0]) : label,
            t.people,
            t.visits,
            t.lateVisits,
            t.events,
            t.sessions,
            t.contactHours,
            t.missingDurationVisits,
          ];
        }),
    ],
  };
}
export function sheets(
  result: ReturnType<typeof report>,
  organization: string,
  demo: boolean,
  scope: string[],
  unknown: number,
  groups: {
    f: { label: string; type: string; internal?: boolean };
    counts: [string, number][];
  }[],
): AggregateSheet[] {
  const { measures, rows, records } = result;
  const about: AggregateSheet = {
    name: "About this report",
    rows: [
      [organization, "Attendance"],
      ["Data", demo ? "Fictional demo data" : "Recorded attendance"],
      ["Generated", day()],
      ...scope.map((value) => ["Selection", value]),
      ["Sessions without records", unknown],
      ...measures.map((m) => [m.label, m.definition]),
    ],
  };
  if (!records.length) {
    about.rows.push(["Result", "No attendance recorded in this selection"]);
    return [about];
  }
  const output = [
    about,
    {
      name: "Summary",
      rows: [["Measure", "Value"], ...measures.map((m) => [m.label, m.value])],
    },
    grouped(
      "Events",
      rows,
      (r) => r.meeting.event.id,
      (r) => r.meeting.event.title + " · " + r.meeting.event.sessions[0].date,
    ),
    grouped("Programs", rows, (r) => r.meeting.event.program),
    grouped("Locations", rows, (r) => r.meeting.event.location),
    grouped("Monthly attendance", rows, (r) => r.meeting.date.slice(0, 7)),
  ];
  // Suppress the whole category so a small group cannot be derived by subtraction.
  const shareable = groups.filter(
    (d) =>
      !d.f.internal &&
      ["Choice", "Yes or no"].includes(d.f.type) &&
      d.counts.length &&
      d.counts.every(([, n]) => n >= 5),
  );
  if (shareable.length < groups.length)
    about.rows.push([
      "Privacy",
      "Some breakdowns were withheld because they contain private fields, unrestricted answers or groups below five.",
    ]);
  if (shareable.length)
    output.push({
      name: "Demographics",
      rows: [
        ["Category", "Group", "Unique attendees", "Share (%)"],
        ...shareable.flatMap((d) =>
          d.counts.map(([v, n]) => [
            d.f.label,
            v,
            n,
            Math.round((n * 1000) / measures[0].value) / 10,
          ]),
        ),
      ],
    });
  return output;
}
export function writeAttendanceCsv(sheets: AggregateSheet[]) {
  const rows = sheets.flatMap((sheet) =>
    sheet.rows.map((row) => [sheet.name, ...row]),
  );
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  return csv(
    rows.map((row) => [...row, ...Array(width - row.length).fill("")]),
  );
}
export async function writeAttendanceWorkbook(sheets: AggregateSheet[]) {
  const { default: writeExcelFile } =
    await import("write-excel-file/universal-single-thread");
  return writeExcelFile(
    sheets.map((sheet) => ({
      sheet: sheet.name,
      data: sheet.rows.map((row, index) =>
        row.map((value) => ({
          value,
          ...(index === 0 ? { fontWeight: "bold" as const } : {}),
        })),
      ),
      columns: sheet.rows[0].map((_, index) => ({
        width:
          sheet.name === "About this report"
            ? index === 0
              ? 22
              : 110
            : index === 0
              ? 46
              : 24,
      })),
      stickyRowsCount: 1,
    })),
  ).toBlob();
}
