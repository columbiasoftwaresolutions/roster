import { publicPath } from "./ui.tsx";
import { useState } from "react";
import { Plus, Copy, ArrowRight, CalendarDays, Trash2 } from "lucide-react";
import {
  day,
  shift,
  meetings,
  states,
  validSignature,
  type Activity,
  type Registration,
} from "./model.ts";
import {
  Art,
  Avatar,
  useApp,
  fmt,
  time,
  Empty,
  Title,
  CopyButton,
  nextSession,
  Fields,
  blank,
  type Profile,
} from "./ui.tsx";
import { Schedule } from "./Home.tsx";
export function EventForm({
  source,
  start = day(),
  editing = false,
}: {
  source?: Activity;
  start?: string;
  editing?: boolean;
}) {
  const { data, save, modal, go } = useApp();
  const [dates, set] = useState(
    source?.sessions.map((s) => ({ ...s, date: editing ? s.date : "" })) || [
      { date: start, time: "10:00", minutes: 60 },
    ],
  );
  const [access, change] = useState(source?.access || "Registration");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<
          string,
          string
        >;
        if (
          await save(
            {
              type: "event",
              id: editing ? source?.id : undefined,
              event: {
                title: v.title,
                program: v.program,
                location: v.location,
                art: v.art as Activity["art"],
                description: v.description,
                visibility: v.visibility as Activity["visibility"],
                access,
                capacity: Number(v.capacity || 100000),
                sessions: dates,
                waiver: v.waiver,
              },
            },
            editing ? "Changes saved" : "Event created",
          )
        ) {
          modal(null);
          if (
            v.visibility === "Public" &&
            dates.some((d) => d.date >= day()) &&
            !data.events.some(
              (e) => e.visibility === "Public" && nextSession(e),
            )
          )
            go("/share");
          else if (!editing) go("/programs");
        }
      }}
    >
      <h2>
        {editing ? "Edit event" : source ? "Duplicate event" : "New event"}
      </h2>
      <label>
        Event name
        <input
          name="title"
          placeholder="Community art class"
          defaultValue={source?.title}
          required
        />
      </label>
      <div className="pair">
        {(["program", "location"] as const).map((k) => (
          <label key={k}>
            {k === "program" ? "Program" : "Location"}
            <input required name={k} list={k} defaultValue={source?.[k]} />
            <datalist id={k}>
              {[...new Set(data.events.map((e) => e[k]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </datalist>
          </label>
        ))}
      </div>
      <label>
        Description
        <textarea name="description" defaultValue={source?.description} />
      </label>
      <div className="pair">
        <label>
          Artwork
          <select name="art" defaultValue={source?.art}>
            {["art", "garden", "reading", "music", "sport", "food"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Visibility
          <select
            name="visibility"
            defaultValue={
              editing ? source?.visibility : source ? "Draft" : "Public"
            }
          >
            {["Public", "Link only", "Private", "Draft"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="pair">
        <label>
          Entry
          <select
            disabled={editing}
            value={access}
            onChange={(e) => change(e.target.value as typeof access)}
          >
            <option>Registration</option>
            <option>Application</option>
            <option>Drop-in</option>
          </select>
        </label>
        {access !== "Drop-in" && (
          <label>
            Places
            <input
              name="capacity"
              type="number"
              min="1"
              defaultValue={source?.capacity || 20}
              required
            />
          </label>
        )}
      </div>
      <label>
        Required consent
        <select name="waiver" defaultValue={source?.waiver}>
          <option value="">None</option>
          {data.waivers
            .filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i)
            .map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
        </select>
      </label>
      <h3>{data.settings.session} dates</h3>
      {dates.map((s, i) => (
        <div className="row datesForm" key={i}>
          {(["date", "time", "minutes"] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                type={k === "minutes" ? "number" : k}
                min={k === "minutes" ? 1 : undefined}
                required
                disabled={
                  editing &&
                  data.visits.some((v) => v.session === source?.sessions[i]?.id)
                }
                value={s[k]}
                onChange={(e) => {
                  const value = e.target.value;
                  set(
                    dates.map((d, j) =>
                      j === i
                        ? { ...d, [k]: k === "minutes" ? Number(value) : value }
                        : d,
                    ),
                  );
                }}
              />
            </label>
          ))}
          {dates.length > 1 &&
            (!editing || i >= (source?.sessions.length || 0)) && (
              <button
                type="button"
                className="icon"
                aria-label="Remove date"
                onClick={() => set(dates.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </button>
            )}
        </div>
      ))}
      <div className="row wrap">
        <button
          type="button"
          onClick={() => {
            const last = dates.at(-1)!;
            set([...dates, { ...last, date: shift(last.date || day(), 7) }]);
          }}
        >
          <Plus />
          Add date
        </button>
        {source && !editing && dates[0].date && (
          <button
            type="button"
            onClick={() => {
              const delta = Math.round(
                (Date.parse(dates[0].date) -
                  Date.parse(source.sessions[0].date)) /
                  86400000,
              );
              set(
                source.sessions.map((s) => ({
                  ...s,
                  date: shift(s.date, delta),
                })),
              );
            }}
          >
            Shift all to match first date
          </button>
        )}
      </div>
      <button className="primary">
        {editing ? "Save event" : "Create event"}
      </button>
    </form>
  );
}
export function Programs({ id }: { id?: string }) {
  const { data, go, modal, save } = useApp(),
    s = data.settings;
  const [query, set] = useState("");
  const e = data.events.find((e) => e.id === id);
  const admin = data.role === "Admin";
  if (!e)
    return (
      <>
        <Title
          title={s.programs}
          sub="Manage events, schedules and registrations."
        >
          {admin && (
            <button className="primary" onClick={() => modal(<EventForm />)}>
              <Plus />
              New event
            </button>
          )}
        </Title>
        <input
          placeholder="Search events, programs or locations"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        <div className="grid">
          {data.events
            .filter((e) =>
              [e.title, e.location, e.program]
                .join(" ")
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((e) => (
              <button
                className="panel card"
                key={e.id}
                onClick={() => go("/programs/" + e.id)}
              >
                <div className="between">
                  <Art event={e} />
                  <span className="pill">{e.visibility}</span>
                </div>
                <h3>{e.title}</h3>
                <p>
                  {e.program} · {e.location}
                </p>
                <small>
                  <CalendarDays />
                  {nextSession(e)
                    ? fmt(nextSession(e)!.date)
                    : "No upcoming dates"}{" "}
                  · {e.sessions.length} dates
                </small>
              </button>
            ))}
        </div>
        {!data.events.length && (
          <Empty>Create your first event to start accepting signups.</Empty>
        )}
      </>
    );
  const registrations = data.registrations.filter((r) => r.event === id);
  const sessions = meetings([e]);
  return (
    <>
      <Title title={e.title} sub={e.program + " · " + e.location}>
        {admin && (
          <>
            <button onClick={() => modal(<EventForm source={e} editing />)}>
              Edit event
            </button>
            <button onClick={() => modal(<EventForm source={e} />)}>
              <Copy />
              Duplicate
            </button>
            <select
              aria-label="Visibility"
              value={e.visibility}
              onChange={(ev) =>
                save(
                  {
                    type: "visibility",
                    event: e.id,
                    visibility: ev.target.value as Activity["visibility"],
                  },
                  "Visibility updated",
                )
              }
            >
              {["Public", "Link only", "Private", "Draft"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            {["Link only", "Public"].includes(e.visibility) && (
              <CopyButton value={location.origin + publicPath + "/" + e.id} />
            )}
          </>
        )}
      </Title>
      <div className="panel list">
        <h2>Schedule</h2>
        {sessions.map((m) => (
          <button
            className="line"
            key={m.id}
            onClick={() => go("/check-in/" + m.id)}
          >
            <CalendarDays />
            <b className="grow">
              {fmt(m.date)} · {time(m.time)}
            </b>
            {m.minutes} min <ArrowRight />
          </button>
        ))}
      </div>
      <div className="panel list">
        <div className="between">
          <h2>Registrations</h2>
          {admin && (
            <button onClick={() => modal(<Add event={e} />)}>
              <Plus />
              Add person
            </button>
          )}
        </div>
        <p>
          {registrations.filter((r) => r.status === "Confirmed").length}{" "}
          confirmed {e.access !== "Drop-in" && "of " + e.capacity + " places"} ·{" "}
          {e.access}
        </p>
        {admin && registrations.some((r) => r.status === "Waitlisted") && (
          <p>
            Withdrawing or declining a confirmed registration automatically
            confirms the next person on a registration waitlist. Contact them
            directly.
          </p>
        )}
        {registrations
          .sort(
            (a, b) =>
              a.status.localeCompare(b.status) ||
              a.created.localeCompare(b.created),
          )
          .map((r) => (
            <div className="line" key={r.id}>
              <span className="grow">
                {data.people.find((p) => p.id === r.person)?.name}
                {admin && (
                  <small>
                    {data.people.find((p) => p.id === r.person)?.email}
                  </small>
                )}
              </span>
              {admin ? (
                <select
                  aria-label="Registration status"
                  value={r.status}
                  onChange={(ev) =>
                    save(
                      {
                        type: "decision",
                        registration: r.id,
                        status: ev.target.value as Registration["status"],
                      },
                      "Registration updated",
                    )
                  }
                >
                  {states.map((st) => (
                    <option key={st}>{st}</option>
                  ))}
                </select>
              ) : (
                r.status
              )}
            </div>
          ))}
      </div>
    </>
  );
}
function Add({ event }: { event: Activity }) {
  const { save, modal, data } = useApp();
  const [p, set] = useState(""),
    [profile, update] = useState<Profile>(blank);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          p
            ? await save(
                { type: "register", event: event.id, person: p },
                "Added to event",
              )
            : await save(
                { type: "walkin", event: event.id, person: profile },
                "Registration saved",
              )
        )
          modal(null);
      }}
    >
      <h2>Add to {event.title}</h2>
      <label>
        {data.settings.person}
        <select value={p} onChange={(e) => set(e.target.value)}>
          <option value="">Create new profile</option>
          {data.people
            .filter(
              (p) =>
                !data.registrations.some(
                  (r) => r.event === event.id && r.person === p.id,
                ),
            )
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.email}
              </option>
            ))}
        </select>
      </label>
      {!p && <Fields s={data.settings} p={profile} update={update} />}
      <button className="primary">Register</button>
    </form>
  );
}
export function CheckIn({ id }: { id?: string }) {
  const { data, save, modal, go } = useApp(),
    s = data.settings;
  const [date, choose] = useState(day()),
    [query, set] = useState("");
  const sessions = meetings(data.events),
    m = sessions.find((x) => x.id === id);
  if (!m)
    return (
      <>
        <Title title="Check-in">
          <input
            type="date"
            value={date}
            onChange={(e) => choose(e.target.value)}
          />
        </Title>
        <div className="panel list">
          <h2>{fmt(date)}</h2>
          <Schedule items={sessions.filter((m) => m.date === date)} />
        </div>
        <div className="panel list">
          <h2>Coming up</h2>
          {sessions
            .filter((m) => m.date > date)
            .slice(0, 10)
            .map((m) => (
              <button
                className="line"
                key={m.id}
                onClick={() => go("/check-in/" + m.id)}
              >
                <Art event={m.event} />
                <div className="grow">
                  {m.event.title}
                  <small>
                    {fmt(m.date)} · {time(m.time)}
                  </small>
                </div>
                <ArrowRight />
              </button>
            ))}
        </div>
      </>
    );
  const roster = data.people.filter((p) =>
    data.registrations.some(
      (r) =>
        r.event === m.event.id && r.status === "Confirmed" && r.person === p.id,
    ),
  );
  const visits = data.visits.filter((v) => v.session === id);
  return (
    <>
      <Title
        title={m.event.title}
        sub={fmt(m.date) + " · " + time(m.time) + " · " + m.event.location}
      >
        {s.kiosk && (
          <button onClick={() => go("/counter/" + m.id)}>Guest counter</button>
        )}
        {data.role === "Admin" && (
          <button
            className="primary"
            onClick={() => modal(<Add event={m.event} />)}
          >
            <Plus />
            Walk-in
          </button>
        )}
      </Title>
      <div className="panel list">
        <div className="between">
          <h2>{visits.filter((v) => v.status === "Present").length} present</h2>
          <span>{roster.length} registered</span>
        </div>
        <input
          placeholder="Find by name"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {roster
          .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
          .map((p) => {
            const v = visits.find((v) => v.person === p.id);
            const mark = (
              status: (typeof marks)[number] | null,
              late = false,
            ) =>
              save({
                type: "visit",
                request: crypto.randomUUID(),
                session: m.id,
                person: p.id,
                status,
                late,
                count: v?.count || 0,
              });
            const missing = !validSignature(data, p.id, m.event.waiver);
            return (
              <div key={p.id} className="line wrap">
                <Avatar name={p.name} />
                <div className="grow">
                  <b>{p.name}</b>
                  {missing && <small className="warning">Consent needed</small>}
                </div>
                <div className="row wrap">
                  {marks.map((st) => (
                    <button
                      key={st}
                      className={v?.status === st ? "primary" : ""}
                      aria-pressed={v?.status === st}
                      onClick={() => mark(v?.status === st ? null : st)}
                    >
                      {st}
                    </button>
                  ))}
                  {v?.status === "Present" && (
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={v.late}
                        onChange={() => mark("Present", !v.late)}
                      />
                      Late
                    </label>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </>
  );
}
const marks = ["Present", "Absent", "Excused"] as const;
