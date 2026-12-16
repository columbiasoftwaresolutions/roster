import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Users,
  CalendarDays,
  Clock3,
  Plus,
  ClipboardCheck,
  ArrowUpRight,
  Activity as Pulse,
} from "lucide-react";
import { day, shift, meetings, report, type Meeting } from "./model.ts";
import { Art, useApp, fmt, time, Empty } from "./ui.tsx";
import { EventForm } from "./Programs.tsx";

function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 520 170"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="346" cy="78" r="48" fill="#ffcb65" />
      <path
        fill="#fff"
        opacity=".85"
        d="M132 56q3-10 17-9 10-21 32 0 15-2 19 9zm255-18q3-9 12-8 9-20 25-2 17-4 23 10z"
      />
      <path
        d="M218 36q9-2 13 6 1-9 12-11M253 50q6-1 10 4 1-7 8-8M303 22q5 0 8 4 2-6 7-6"
        stroke="#234b40"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path fill="#add6ab" d="M30 170Q170 66 295 102T540 52V180Z" />
      <path fill="#75b793" d="M110 176Q385 142 540 60V180Z" />
      <path fill="#558f6e" d="M0 175Q135 80 370 172Z" />
      <g stroke="#234a3b" strokeWidth="2" strokeLinejoin="round">
        <path fill="#fff3ce" d="M282 135V94l38-26 39 26v42z" />
        <path fill="#f19169" d="M359 94h68v42h-68z" />
        <path fill="#c96745" d="M320 68h67l48 29h-75z" />
        <path fill="#fff6d9" d="M341 80V57h19v23z" />
        <path
          fill="#294f43"
          d="M271 98l49-36 47 36h-9l-38-27-40 27zM313 137v-23q9-13 17 0v23z"
        />
        <circle cx="321" cy="93" r="5" fill="#93cabb" />
        {[291, 341, 371, 392, 411].map((x) => (
          <rect key={x} x={x} y="108" width="9" height="13" fill="#95caba" />
        ))}
      </g>
      {[
        [215, 129, 1],
        [255, 141, 0.68],
        [461, 133, 1.32],
        [502, 132, 0.95],
        [134, 152, 0.64],
      ].map(([x, y, s]) => (
        <g
          key={x}
          transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
        >
          <path
            fill={x === 255 || x === 502 ? "#84ab4f" : "#23664f"}
            d="M-24-28Q-23-82 0-82t24 54Q23-9 0-9t-24-19"
          />
          <path
            d="M0 5v-61m0 34-12-15m12 5 12-16"
            stroke="#153e33"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path fill="#a2c857" d="M66 175Q327 93 530 146V180Z" />
      <path
        fill="#ffe6b5"
        d="M316 129q-79 6-64 20t-45 28h86q20-12-3-24t42-24Z"
      />
      <path
        fill="#22644b"
        d="M294 175Q411 130 526 123v54zM58 175q60-42 169 0z"
      />
      {[371, 414, 424, 464, 180, 196, 491, 500].map((x, i) => (
        <circle key={x} cx={x} cy={162 - (i % 3) * 5} r="2.7" fill="#ffe794" />
      ))}
    </svg>
  );
}
function Highlights() {
  const { data, go } = useApp(),
    today = day();
  const { measures, records } = report(
    data,
    (m) => m.date >= shift(today, -29) && m.date <= today,
  );
  return (
    <div className="stats">
      {measures.slice(0, 4).map((m, i) => {
        const Icon = [Users, ClipboardCheck, CalendarDays, Clock3][i];
        return (
          <button
            key={m.label}
            className="stat"
            onClick={() => go("/reports/" + i)}
          >
            <div className="row">
              <span className={"tile c" + i}>
                <Icon />
              </span>
              {m.label}
            </div>
            <strong>{records.length ? m.value : "—"}</strong>
            <span>Last 30 days</span>
          </button>
        );
      })}
    </div>
  );
}
export function Schedule({ items }: { items: Meeting[] }) {
  const { data, go } = useApp();
  return items.length ? (
    <>
      {items.map((m) => {
        const visits = data.visits.filter((v) => v.session === m.id),
          present = visits.filter((v) => v.status === "Present").length;
        const total = data.registrations.filter(
          (r) => r.event === m.event.id && r.status === "Confirmed",
        ).length;
        return (
          <button
            className="schedule line"
            key={m.id}
            onClick={() => go("/check-in/" + m.id)}
          >
            <Art event={m.event} />
            <div className="grow">
              <b>{m.event.title}</b>
              <small>
                <Clock3 />
                {time(m.time)} <span>·</span> {m.event.location}
              </small>
            </div>
            <span className="peopleCount">
              <Users />
              {visits.length ? present + " / " + total : total}
            </span>
            <span
              className={
                visits.length && visits.length >= total ? "pill" : "check"
              }
            >
              {visits.length && visits.length >= total
                ? "Completed"
                : "Check in"}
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
  return (
    <>
      <div className="hero">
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
              <button
                className="primary"
                onClick={() => modal(<EventForm start={date} />)}
              >
                <Plus />
                New event
              </button>
            ) : (
              <button className="primary" onClick={() => go("/check-in")}>
                Take attendance <ArrowRight />
              </button>
            )}
          </div>
        </div>
      </div>
      {!items.length && admin && (
        <div className="panel">
          <h2>Make this space yours</h2>
          <p>
            Choose a starting point, add your logo and publish your first event.
          </p>
          <button onClick={() => go("/customize")}>
            Set up workspace <ArrowRight />
          </button>
        </div>
      )}
      {admin && s.widgets.includes("Highlights") && <Highlights />}
      <div className="columns">
        <div className="stack">
          {s.widgets.includes("Schedule") && (
            <div className="panel list">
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
              <Schedule items={selected} />
              {!selected.length && next && (
                <button onClick={() => set(next.date)}>
                  Next session · {fmt(next.date)}
                </button>
              )}
            </div>
          )}
          {admin && s.widgets.includes("Recent activity") && (
            <div className="panel list">
              <h2>Recent activity</h2>
              {data.history.slice(0, 4).map((h) => (
                <div className="line" key={h.id}>
                  <Pulse />
                  <div className="grow">
                    {h.summary}
                    <small>
                      {h.actor} · {h.created.slice(0, 10)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          {s.widgets.includes("Calendar") && (
            <Calendar value={date} choose={set} />
          )}
          {pending.length > 0 && (
            <div className="panel list">
              <h3>Needs attention</h3>
              {[...new Set(pending.map((r) => r.event))].map((id) => (
                <button
                  key={id}
                  className="line"
                  onClick={() => go("/programs/" + id)}
                >
                  <span className="grow">
                    {data.events.find((e) => e.id === id)?.title}
                    <small>
                      {pending.filter((r) => r.event === id).length} signups to
                      review
                    </small>
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
