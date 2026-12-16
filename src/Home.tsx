import { useState } from "react";
import {
  ArrowRight,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Users,
  CalendarDays,
  Clock3,
  Plus,
  ClipboardCheck,
  ArrowUpRight,
  Check,
} from "lucide-react";
import {
  day,
  shift,
  meetings,
  report,
  rangeStart,
  ranges,
  type Meeting,
  type Settings,
} from "./model.ts";
import { Art, useApp, fmt, time, Empty } from "./ui.tsx";
import { EventForm } from "./Programs.tsx";

export function Landscape() {
  return (
    <img
      className="landscape"
      src={import.meta.env.BASE_URL + "garden.webp"}
      alt=""
    />
  );
}
function Highlights({
  settings,
  preview = false,
}: {
  settings: Settings;
  preview?: boolean;
}) {
  const { data, go } = useApp(),
    today = day();
  const s = settings;
  const from = rangeStart(s.range, today);
  const { measures, records } = report(
    data,
    (m) => m.date >= from && m.date <= today,
  );
  const days = (Date.parse(today) - Date.parse(from)) / 86400000 + 1;
  const intervals = Math.min(days, 14);
  return (
    <div
      className="stats"
      style={{ "--n": s.metrics.length } as React.CSSProperties}
    >
      {s.metrics.map((i, slot) => {
        const metric = measures[i];
        const Icon = [
          Users,
          ClipboardCheck,
          CalendarDays,
          Clock3,
          Users,
          Clock3,
          Users,
          CalendarDays,
          Plus,
        ][i];
        const counts = Array<number>(intervals).fill(0);
        // Unique people can attend in more than one interval.
        const seen = new Set<string>();
        for (const r of i === 0 ? measures[1].rows : metric.rows) {
          const index = Math.floor(
            (intervals * (Date.parse(r.meeting.date) - Date.parse(from))) /
              (Date.parse(today) - Date.parse(from) + 86400000),
          );
          if (i === 0) {
            const key = index + ":" + r.person;
            if (!r.person || seen.has(key)) continue;
            seen.add(key);
          }
          counts[index] += i === 8 ? r.count : i === 3 ? r.meeting.minutes : 1;
        }
        const max = Math.max(1, ...counts);
        return (
          <button
            key={i}
            type="button"
            disabled={preview}
            className="stat"
            title={
              metric.definition +
              (i === 0 ? " Bars show unique people per interval." : "")
            }
            onClick={() =>
              go("/reports/" + i + "?range=" + encodeURIComponent(s.range))
            }
          >
            <div className="row">
              <span className={"tile c" + slot}>
                <Icon />
              </span>
              {i === 8 ? s.count : metric.label}
            </div>
            <strong>
              {records.length ? metric.value.toLocaleString("en-US") : "—"}
            </strong>
            {s.experience === "Illustrated" && <span>{s.range}</span>}
            {s.experience === "Professional" &&
              records.length > 0 &&
              s.range !== "Today" && (
                <svg
                  className="spark"
                  viewBox={`0 0 ${intervals * 6 - 2} 30`}
                  aria-hidden="true"
                >
                  {counts.map((v, j) => (
                    <rect
                      key={j}
                      x={j * 6}
                      y={28 - (26 * v) / max}
                      width="4"
                      rx="1"
                      height={2 + (26 * v) / max}
                      fill="currentColor"
                      opacity={v ? (j === intervals - 1 ? 1 : 0.55) : 0.14}
                    />
                  ))}
                </svg>
              )}
          </button>
        );
      })}
    </div>
  );
}
export function Snapshot({
  settings,
  preview = false,
}: {
  settings: Settings;
  preview?: boolean;
}) {
  const [range, setRange] = useState(settings.range);
  if (settings.experience === "Illustrated")
    return <Highlights settings={settings} preview={preview} />;
  return (
    <section className="snapshot">
      <div className="between">
        <h2>Program snapshot</h2>
        {preview ? (
          <small>{settings.range}</small>
        ) : (
          <select
            aria-label="Reporting period"
            value={range}
            onChange={(e) => setRange(e.target.value as Settings["range"])}
          >
            {ranges.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        )}
      </div>
      <Highlights
        settings={preview ? settings : { ...settings, range }}
        preview={preview}
      />
    </section>
  );
}
export function Schedule({
  items,
  agenda = false,
}: {
  items: Meeting[];
  agenda?: boolean;
}) {
  const { data, go } = useApp();
  return items.length ? (
    <>
      {items.map((m) => {
        const visits = data.visits.filter((v) => v.session === m.id),
          present = visits.filter((v) => v.status === "Present").length;
        const roster = data.registrations.filter(
          (r) => r.event === m.event.id && r.status === "Confirmed",
        );
        const marked = new Set(visits.map((v) => v.person));
        const completed =
          roster.length > 0 && roster.every((r) => marked.has(r.person));
        const registered = new Set(roster.map((r) => r.person));
        const guests = visits.some(
          (v) => !v.person || !registered.has(v.person),
        );
        const count = !visits.length
          ? roster.length
          : guests
            ? present
            : present + " / " + roster.length;
        const unit = visits.length ? "present" : "registered";
        return (
          <button
            className="schedule line"
            key={m.id}
            onClick={() => go("/check-in/" + m.id)}
          >
            {agenda ? (
              <time className="sessionTime" dateTime={m.time}>
                {time(m.time)}
              </time>
            ) : (
              <Art event={m.event} />
            )}
            <div className="grow">
              <b>{m.event.title}</b>
              <small>
                {!agenda && (
                  <>
                    <Clock3 />
                    {time(m.time)} <span>·</span>
                  </>
                )}{" "}
                {m.event.location}
                <span className="mobileAttendance">
                  · {count} {unit}
                </span>
              </small>
            </div>
            <span className="peopleCount">
              {!agenda && <Users />}
              {count}
              {agenda && <small>{unit}</small>}
            </span>
            <span className={completed ? "pill" : "check"}>
              {agenda && completed && <Check />}
              {completed ? "Completed" : "Check in"}
            </span>
          </button>
        );
      })}
    </>
  ) : (
    <Empty>No sessions scheduled for this date.</Empty>
  );
}
export function Calendar({
  value,
  choose,
}: {
  value: string;
  choose: (v: string) => void;
}) {
  const { data } = useApp();
  const month = value.slice(0, 7) + "-01";
  const start = shift(month, -new Date(month + "T12:00").getDay());
  const dates = new Set(meetings(data.events).map((m) => m.date));
  const prev = shift(month, -1).slice(0, 7) + "-01",
    next = shift(month, 32).slice(0, 7) + "-01";
  return (
    <div className="panel calendar">
      <div className="between">
        <h3>{fmt(value, { month: "long", year: "numeric" })}</h3>
        <div className="row">
          <button
            className="icon"
            aria-label="Previous month"
            onClick={() => choose(prev)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next month"
            onClick={() => choose(next)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="dates">
        {"SMTWTFS".split("").map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        {Array.from({ length: 42 }, (_, i) => shift(start, i))
          .filter((_, i) => i < 35 || shift(start, 35) < next)
          .map((d) => (
            <button
              aria-label={d}
              aria-pressed={d === value}
              key={d}
              className={
                (d === value ? "selected " : d === day() ? "today " : "") +
                (d.slice(0, 7) !== month.slice(0, 7) ? "muted " : "") +
                (dates.has(d) ? "dot" : "")
              }
              onClick={() => choose(d)}
            >
              {Number(d.slice(-2))}
            </button>
          ))}
      </div>
    </div>
  );
}
export function Home() {
  const { data, go, modal } = useApp(),
    s = data.settings;
  const [date, set] = useState(day());
  const items = meetings(data.events),
    pending = data.registrations.filter((r) => r.status === "Pending");
  const selected = items.filter((m) => m.date === date),
    next = items.find((m) => m.date > date);
  const admin = data.role === "Admin";
  const sessionsToday = items.filter((m) => m.date === day());
  const checkedIn = sessionsToday.reduce(
    (n, m) =>
      n +
      data.visits.filter((v) => v.session === m.id && v.status === "Present")
        .length,
    0,
  );
  const requests = new Map<string, number>();
  for (const r of pending)
    requests.set(r.event, (requests.get(r.event) ?? 0) + 1);
  const professional = s.experience === "Professional";
  return (
    <>
      {s.experience === "Professional" ? (
        <header className="overviewHeading">
          <div>
            <h1>
              {fmt(day(), { weekday: "long", month: "long", day: "numeric" })}
            </h1>
            <p>
              {items.length
                ? `${sessionsToday.length} ${sessionsToday.length === 1 ? "session" : "sessions"} scheduled · ${checkedIn} checked in today`
                : "Your workspace is ready"}
            </p>
          </div>
          {admin ? (
            <div className="row wrap">
              <button onClick={() => go("/customize?tab=Dashboard")}>
                <SlidersHorizontal />
                Edit dashboard
              </button>
              <button
                className="primary"
                onClick={() => modal(<EventForm start={date} />)}
              >
                <Plus />
                New event
              </button>
            </div>
          ) : (
            <button className="primary" onClick={() => go("/check-in")}>
              Take attendance
            </button>
          )}
        </header>
      ) : (
        <div className="hero gardenHero">
          <Landscape />
          <div>
            <div className="dateLabel">
              {fmt(day(), {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <h1>
              Good{" "}
              {new Date().getHours() < 12
                ? "morning"
                : new Date().getHours() < 18
                  ? "afternoon"
                  : "evening"}
              {data.demo ? ", Maya" : ""}!
            </h1>
            <div className="row">
              {admin ? (
                <>
                  <button onClick={() => go("/customize?tab=Dashboard")}>
                    <SlidersHorizontal />
                    Edit dashboard
                  </button>
                  <button
                    className="primary"
                    onClick={() => modal(<EventForm start={date} />)}
                  >
                    <Plus />
                    New event
                  </button>
                </>
              ) : (
                <button className="primary" onClick={() => go("/check-in")}>
                  Take attendance <ArrowRight />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {!items.length && admin && (
        <div className="panel">
          <h2>Set up your first program</h2>
          <p>
            Create a public event, then add signup to your website with a link
            or an embedded calendar.
          </p>
          <div className="row wrap" style={{ marginTop: 18 }}>
            <button onClick={() => modal(<EventForm />)}>
              Create an event <ArrowRight />
            </button>
            <button onClick={() => go("/people")}>Import people</button>
            <button onClick={() => go("/customize")}>
              Customize workspace
            </button>
          </div>
        </div>
      )}
      {admin && s.widgets.includes("Highlights") && <Snapshot settings={s} />}
      <div className="columns homeSections">
        <div className="stack">
          {s.widgets.includes("Schedule") && (
            <div className="panel list agenda">
              <div className="between">
                <h2>
                  {date === day() ? "Today’s schedule" : fmt(date)}{" "}
                  <sup>{selected.length}</sup>
                </h2>
                <button
                  className="link"
                  onClick={() =>
                    date === day() ? go("/check-in") : set(day())
                  }
                >
                  {date === day() ? "View all" : "Today"} <ArrowRight />
                </button>
              </div>
              <Schedule items={selected} agenda={professional} />
              {!selected.length && next && (
                <button onClick={() => set(next.date)}>
                  Next session · {fmt(next.date)}
                </button>
              )}
            </div>
          )}
          {admin && s.widgets.includes("Recent activity") && (
            <div className="panel list history">
              <h2>Recent activity</h2>
              {data.history.slice(0, 4).map((h) => (
                <div className="line" key={h.id}>
                  <div className="grow">
                    {h.summary}
                    <small>
                      {h.actor} ·{" "}
                      {fmt(h.created.slice(0, 10), {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          {pending.length > 0 && (
            <div className="panel list attention">
              <h3>
                Needs attention <sup>{pending.length}</sup>
              </h3>
              {[...requests].map(([id, count]) => (
                <button
                  key={id}
                  className="line"
                  onClick={() => go("/programs/" + id)}
                >
                  <span className="grow">
                    {data.events.find((e) => e.id === id)?.title}
                    <small>
                      {count} {count === 1 ? "signup" : "signups"} to review
                    </small>
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          )}
          {s.widgets.includes("Calendar") && (
            <Calendar value={date} choose={set} />
          )}
        </div>
      </div>
    </>
  );
}
