import { useState } from "react";
import { Download } from "lucide-react";
import { Title, useApp, Empty, fmt } from "./ui.tsx";
import { report, day, rangeStart, ranges, inScope } from "./model.ts";
import {
  sheets,
  writeAttendanceCsv,
  writeAttendanceWorkbook,
} from "./exports.ts";
export function Reports({ id }: { id?: string }) {
  const { data, go } = useApp(),
    s = data.settings;
  const [from, start] = useState(
      rangeStart(
        ranges.find(
          (v) => v === new URLSearchParams(location.search).get("range"),
        ) || "Last 30 days",
      ),
    ),
    [to, end] = useState(day()),
    [program, setProgram] = useState(""),
    [place, setPlace] = useState(""),
    [event, setEvent] = useState("");
  const result = report(data, inScope({ from, to, program, place, event }));
  const { measures, sessions, records } = result;
  measures[8].label = s.count;
  const selected = measures[Number(id)] || measures[0];
  const name = (key: string | null) =>
    data.people.find((p) => p.id === key)?.name || "Anonymous guest";
  const demo = s.fields
    .filter((f) => f.active && f.report)
    .map((f) => {
      const counts = new Map<string, number>();
      measures[0].rows.forEach((r) => {
        const v =
          data.people
            .find((p) => p.id === r.person)
            ?.answers[f.id]?.trim()
            .toLowerCase() || "Not provided";
        counts.set(v, (counts.get(v) || 0) + 1);
      });
      return { f, counts: [...counts] };
    });
  const unknown = sessions.filter(
    (m) => !records.some((r) => r.session === m.id),
  );
  async function exportData(format: "csv" | "xlsx") {
    const tables = sheets(
      result,
      s.name,
      data.demo,
      [
        from + " through " + to,
        program || "All programs",
        place || "All locations",
        data.events.find((e) => e.id === event)?.title || "All events",
      ],
      unknown.length,
      demo,
    );
    const blob =
      format === "csv"
        ? new Blob([writeAttendanceCsv(tables)], {
            type: "text/csv;charset=utf-8",
          })
        : await writeAttendanceWorkbook(tables);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "attendance-" + to + "." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <>
      <Title
        title="Reports"
        sub="Exports contain grouped totals. Review small groups before sharing."
      >
        <button
          disabled={!from || !to || from > to}
          onClick={() => exportData("csv")}
        >
          <Download />
          Export CSV
        </button>
        <button
          disabled={!from || !to || from > to}
          className="primary"
          onClick={() => exportData("xlsx")}
        >
          <Download />
          Excel
        </button>
      </Title>
      <div className="row wrap filters">
        <label>
          From
          <input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          Through
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => end(e.target.value)}
          />
        </label>
        <label>
          Program
          <select value={program} onChange={(e) => setProgram(e.target.value)}>
            <option value="">All programs</option>
            {[...new Set(data.events.map((e) => e.program))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Location
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            <option value="">All locations</option>
            {[...new Set(data.events.map((e) => e.location))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Event
          <select value={event} onChange={(e) => setEvent(e.target.value)}>
            <option value="">All events</option>
            {data.events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!!unknown.length && (
        <details>
          <summary>
            {unknown.length} sessions without records · attendance unknown
          </summary>
          {unknown.map((m) => (
            <p key={m.id}>
              {m.event.title} · {fmt(m.date)}
            </p>
          ))}
        </details>
      )}
      <div className="grid metrics">
        {measures.map((m, i) => (
          <button
            key={i}
            className={m === selected ? "active" : ""}
            onClick={() => go("/reports/" + i)}
          >
            {m.label}
            <strong>{records.length ? m.value : "—"}</strong>
          </button>
        ))}
      </div>
      {demo.map((d) => (
        <div className="panel" key={d.f.id}>
          <h3>{d.f.label}</h3>
          {d.counts.map(([v, n]) => (
            <p key={v}>
              {v} · {n} ({Math.round((n * 100) / measures[0].value)}%)
            </p>
          ))}
        </div>
      ))}
      <div className="panel list">
        <h2>{selected.label}</h2>
        <p>{selected.definition}</p>
        {selected.rows.map((r) => (
          <div className="line" key={r.id}>
            <div className="grow">
              {name(r.person)}
              <small>
                {r.meeting.event.title} · {fmt(r.meeting.date)}
              </small>
            </div>
            {r.late && "Late · "}
            {r.meeting.minutes} min · {r.count} {s.count}
          </div>
        ))}
        {!selected.rows.length && (
          <Empty>
            {records.length
              ? "No matching visits."
              : "No attendance recorded in this period."}
          </Empty>
        )}
      </div>
    </>
  );
}
