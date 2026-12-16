import { EventForm } from "./Programs.tsx";
import { Snapshot, Landscape } from "./Home.tsx";
import { useState, useEffect } from "react";
import {
  Plus,
  Undo2,
  ExternalLink,
  Download,
  Check,
  ArrowUp,
  ArrowDown,
  Eye,
  X,
  CalendarDays,
  Clock3,
  Activity,
} from "lucide-react";
import QRCode from "qrcode";
import {
  publicPath,
  embedPath,
  nextSession,
  base,
  sitePath,
  fmt,
  time,
  useApp,
  Title,
  Logo,
  CopyButton,
  theme,
  Confirm,
  Fields,
  blank,
} from "./ui.tsx";
import {
  day,
  meetings,
  report,
  widgets,
  ranges,
  measuresList,
  type Settings,
} from "./model.ts";

const definitions = report(
  { events: [], people: [], visits: [] },
  () => true,
).measures.map((m) => m.definition);

export const recipes = {
  "Youth program": {
    metrics: [0, 1, 2, 3],
    person: "Student",
    people: "Students",
    session: "Class",
    household: true,
    waitlist: true,
    kiosk: false,
  },
  Classes: {
    metrics: [0, 6, 2, 3],
    person: "Learner",
    people: "Learners",
    session: "Lesson",
    household: false,
    waitlist: true,
    kiosk: false,
  },
  "Drop-in service": {
    metrics: [1, 4, 8, 2],
    person: "Guest",
    people: "Guests",
    session: "Visit",
    household: false,
    waitlist: false,
    kiosk: true,
  },
  "Volunteer visits": {
    metrics: [0, 6, 3, 2],
    person: "Volunteer",
    people: "Volunteers",
    session: "Shift",
    household: false,
    waitlist: true,
    kiosk: true,
  },
};
function DashboardPreview({ s }: { s: Settings }) {
  const { data } = useApp();
  const today = day();
  const schedule = meetings(data.events).filter((m) => m.date === today);
  const pending = data.registrations.filter(
    (r) => r.status === "Pending",
  ).length;
  return (
    <div className="boardPreview stack">
      <div
        className={
          s.experience === "Illustrated" ? "hero gardenHero" : "between"
        }
      >
        {s.experience === "Illustrated" && <Landscape />}
        <div>
          <h3>
            {fmt(today, { weekday: "short", month: "short", day: "numeric" })}
          </h3>
          <small>{schedule.length} scheduled today</small>
        </div>
      </div>
      {s.widgets.includes("Highlights") && <Snapshot settings={s} preview />}
      {pending > 0 && (
        <div className="panel between">
          <b>Needs attention</b>
          <sup>{pending}</sup>
        </div>
      )}
      {s.widgets.includes("Schedule") && (
        <div className="panel stack">
          <b className="row">
            <Clock3 />
            Today’s schedule
          </b>
          {schedule.length ? (
            schedule.slice(0, 2).map((m) => (
              <div className="between" key={m.id}>
                <span className="grow">{m.event.title}</span>
                <small>{time(m.time)}</small>
              </div>
            ))
          ) : (
            <small>No sessions scheduled for today.</small>
          )}
          {schedule.length > 2 && <small>+{schedule.length - 2} more</small>}
        </div>
      )}
      {s.widgets.includes("Calendar") && (
        <div className="panel between">
          <b className="row">
            <CalendarDays />
            Calendar
          </b>
          <small>{fmt(today, { month: "long", year: "numeric" })}</small>
        </div>
      )}
      {s.widgets.includes("Recent activity") && (
        <div className="panel stack">
          <b className="row">
            <Activity />
            Recent activity
          </b>
          <small>{data.history[0]?.summary || "No activity yet"}</small>
        </div>
      )}
      {!s.widgets.length && <p>All optional sections are hidden.</p>}
    </div>
  );
}

export function Customize() {
  const { data, save, toast, modal } = useApp();
  const [s, set] = useState(data.settings),
    [tab, select] = useState(
      new URLSearchParams(location.search).get("tab") === "Dashboard"
        ? "Dashboard"
        : "Brand",
    ),
    [rev, revision] = useState(data.revision!);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(data.settings);
  const dirty = JSON.stringify(s) !== JSON.stringify(published);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const change = (patch: Partial<Settings>) =>
    set((current) => ({ ...current, ...patch }));
  const metricName = (i: number) => (i === 8 ? s.count : measuresList[i]);
  const moveMetric = (i: number, j: number) => {
    const metrics = [...s.metrics];
    [metrics[i], metrics[j]] = [metrics[j], metrics[i]];
    change({ metrics });
  };
  const text = (
    key:
      | "name"
      | "welcome"
      | "description"
      | "person"
      | "people"
      | "programs"
      | "session"
      | "count",
    label: string,
  ) => (
    <label>
      {label}
      <input
        required
        maxLength={key === "description" ? 600 : 140}
        value={s[key]}
        onChange={(e) => change({ [key]: e.target.value })}
      />
    </label>
  );
  const pick = (
    key: "font" | "layout" | "style",
    label: string,
    options: string[],
  ) => (
    <label>
      {label}
      <select
        value={s[key]}
        onChange={(e) => change({ [key]: e.target.value })}
      >
        {options.map((v) => (
          <option key={v} value={v}>
            {v.replace(" Variable", "")}
          </option>
        ))}
      </select>
    </label>
  );
  const edit = (i: number, patch: Partial<Settings["fields"][number]>) =>
    change({
      fields: s.fields.map((f, j) => (i === j ? { ...f, ...patch } : f)),
    });
  const undo = async () => {
    if (await save({ type: "undo", revision: rev })) {
      location.reload();
    }
  };
  const preview = (
    <div className="preview stack" style={theme(s)}>
      <small>
        <Eye /> Live preview ·{" "}
        {tab === "Dashboard"
          ? "Admin overview · Compact"
          : tab === "Intake form"
            ? "Public signup"
            : "Public page"}
      </small>
      {tab === "Dashboard" ? (
        <DashboardPreview s={s} />
      ) : (
        <div className="panel stack">
          <Logo s={s} />
          {tab === "Intake form" ? (
            <fieldset disabled className="stack">
              <Fields s={s} p={blank} signup update={() => {}} />
            </fieldset>
          ) : (
            <>
              <div className="sample">
                <h2>{s.welcome}</h2>
                <p>{s.description}</p>
                <span className="primary">
                  Browse {s.programs.toLowerCase()}
                </span>
              </div>
              <div className="row wrap">
                <b>{s.programs}</b> · {s.people} · {s.session}
              </div>

              {tab === "Starting points" && (
                <p>
                  {s.person} · Guest counter {s.kiosk ? "on" : "off"} · Guardian{" "}
                  {s.household ? "on" : "off"} · Waitlist{" "}
                  {s.waitlist ? "on" : "off"}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
  return (
    <form
      className="editor"
      data-unsaved={dirty}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!dirty || publishing) return;
        setPublishing(true);
        if (
          await save(
            { type: "settings", settings: s, revision: rev },
            "Changes published",
          )
        ) {
          revision(rev + 1);
          setPublished(s);
        }
        setPublishing(false);
      }}
    >
      <header className="editorHeader">
        <div>
          <h1>Customize</h1>
          <p role="status">
            {publishing
              ? "Publishing changes…"
              : dirty
                ? "Unpublished changes · Publish to update all edited tabs."
                : "No pending changes. Edit a setting to preview it."}
          </p>
        </div>
        <div className="row editorActions">
          <button
            type="button"
            className="showPreview"
            onClick={() => modal(preview)}
          >
            <Eye />
            Preview
          </button>
          {dirty && (
            <button
              type="button"
              disabled={publishing}
              onClick={() =>
                modal(
                  <Confirm
                    title="Discard unpublished changes?"
                    detail="This resets every tab to the last published version."
                    action={() => set(published)}
                  />,
                )
              }
            >
              Discard
            </button>
          )}
          {data.canUndo && !dirty && (
            <button
              type="button"
              onClick={() =>
                modal(
                  <Confirm
                    title="Restore previous settings?"
                    detail="This also discards unsaved changes. Recorded answers stay intact."
                    action={undo}
                  />,
                )
              }
            >
              <Undo2 />
              Undo last save
            </button>
          )}
          <button className="primary" disabled={!dirty || publishing}>
            <Check />
            Publish changes
          </button>
        </div>
      </header>
      <div className="tabs">
        {["Brand", "Words", "Dashboard", "Intake form", "Starting points"].map(
          (t) => (
            <button
              type="button"
              key={t}
              aria-pressed={t === tab}
              className={t === tab ? "active" : ""}
              onClick={(e) => {
                select(t);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              {t}
            </button>
          ),
        )}
      </div>
      <div className="columns custom">
        <div className="panel stack">
          {tab === "Brand" && (
            <>
              {text("name", "Organization name")}
              <label>
                Logo · PNG, JPG or WebP up to 400 KB
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (
                      file.size > 400000 ||
                      !["image/png", "image/jpeg", "image/webp"].includes(
                        file.type,
                      )
                    )
                      return toast("Choose a PNG, JPEG or WebP under 400 KB.");
                    const r = new FileReader();
                    r.onload = () => change({ logo: String(r.result) });
                    r.readAsDataURL(file);
                  }}
                />
              </label>
              {s.logo && (
                <button type="button" onClick={() => change({ logo: "" })}>
                  Remove logo
                </button>
              )}
              <div className="pair">
                {(["primary", "secondary"] as const).map((k) => (
                  <label key={k}>
                    {k === "primary" ? "Primary color" : "Background tint"}
                    <input
                      type="color"
                      value={s[k]}
                      onChange={(e) => change({ [k]: e.target.value })}
                    />
                    {s[k]}
                  </label>
                ))}
              </div>
              <div className="row wrap">
                {[
                  ["#11644f", "#dff2e7"],
                  ["#3448a2", "#e2e9ff"],
                  ["#723c86", "#f4e4fc"],
                  ["#9b3928", "#ffe4d8"],
                  ["#242627", "#f4edcf"],
                ].map(([primary, secondary]) => (
                  <button
                    aria-pressed={
                      s.primary === primary && s.secondary === secondary
                    }
                    className="swatch"
                    type="button"
                    aria-label={"Use palette " + primary}
                    key={primary}
                    style={{
                      background:
                        "linear-gradient(135deg," +
                        primary +
                        " 50%," +
                        secondary +
                        " 50%)",
                    }}
                    onClick={() => change({ primary, secondary })}
                  />
                ))}
              </div>
              {pick("font", "Typeface", [
                "DM Sans Variable",
                "Manrope Variable",
                "Lora",
                "Georgia",
                "system-ui",
              ])}
              <div className="pair">
                {pick("style", "Corners", ["Soft", "Square", "Round"])}
                {pick("layout", "Public events", ["Cards", "List"])}
              </div>
              {text("welcome", "Public headline")}
              {text("description", "Introduction")}
            </>
          )}
          {tab === "Words" && (
            <>
              {text("person", "One participant")}
              {text("people", "People menu")}
              {text("programs", "Programs menu")}
              {text("session", "Session")}
              {text("count", "What to count at guest check-in")}
            </>
          )}
          {tab === "Dashboard" && (
            <>
              <h3>Dashboard style</h3>
              <div className="pair styles">
                {(["Professional", "Illustrated"] as const).map((v) => (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={s.experience === v}
                    className={s.experience === v ? "active" : ""}
                    onClick={() => change({ experience: v })}
                  >
                    {v === "Illustrated" ? (
                      <img
                        src={import.meta.env.BASE_URL + "garden.webp"}
                        alt=""
                      />
                    ) : (
                      <span aria-hidden="true" className="ledgerSample">
                        <i />
                        <i />
                        <i />
                      </span>
                    )}
                    <span className="row">
                      {v}
                      {s.experience === v && <Check />}
                    </span>
                  </button>
                ))}
              </div>
              <label>
                Reporting period
                <select
                  value={s.range}
                  onChange={(e) =>
                    change({ range: e.target.value as Settings["range"] })
                  }
                >
                  {ranges.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <div className="between">
                <h3>Highlight numbers</h3>
                <small>{s.metrics.length} of 4</small>
              </div>
              {!s.widgets.includes("Highlights") && (
                <p>Turn on Highlights under Sections to show these numbers.</p>
              )}
              {s.metrics.map((metric, i) => (
                <div className="metricChoice" key={i}>
                  <div className="row">
                    <select
                      className="grow"
                      aria-describedby={"metricHelp" + i}
                      aria-label={"Metric " + (i + 1)}
                      value={metric}
                      onChange={(e) => {
                        const next = [...s.metrics],
                          value = Number(e.target.value),
                          old = next.indexOf(value);
                        if (old >= 0) next[old] = metric;
                        next[i] = value;
                        change({ metrics: next });
                      }}
                    >
                      {measuresList.map((name, j) => (
                        <option key={j} value={j}>
                          {j === 8 ? s.count : name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={"Move " + metricName(metric) + " up"}
                      disabled={i === 0}
                      onClick={() => moveMetric(i, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      type="button"
                      aria-label={"Move " + metricName(metric) + " down"}
                      disabled={i === s.metrics.length - 1}
                      onClick={() => moveMetric(i, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      type="button"
                      aria-label={"Remove " + metricName(metric)}
                      disabled={s.metrics.length === 1}
                      onClick={() =>
                        change({
                          metrics: s.metrics.filter((m) => m !== metric),
                        })
                      }
                    >
                      <X />
                    </button>
                  </div>
                  <small id={"metricHelp" + i}>{definitions[metric]}</small>
                </div>
              ))}
              {s.metrics.length < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    change({
                      metrics: [
                        ...s.metrics,
                        measuresList.findIndex(
                          (_, i) => !s.metrics.includes(i),
                        ),
                      ],
                    })
                  }
                >
                  <Plus />
                  Add metric
                </button>
              )}
              <h3>Sections</h3>
              <p>
                Highlights and recent activity are for admins. Pending
                applications always stay visible.
              </p>
              <div className="options">
                {widgets.map((w) => (
                  <label key={w} className="row">
                    <input
                      type="checkbox"
                      checked={s.widgets.includes(w)}
                      onChange={(e) =>
                        change({
                          widgets: e.target.checked
                            ? [...s.widgets, w]
                            : s.widgets.filter((x) => x !== w),
                        })
                      }
                    />
                    {w}
                  </label>
                ))}
              </div>
              <h3>Program options</h3>
              <div className="options">
                {(["kiosk", "waitlist", "household"] as const).map((k, i) => (
                  <label key={k} className="row">
                    <input
                      type="checkbox"
                      checked={s[k]}
                      onChange={(e) => change({ [k]: e.target.checked })}
                    />
                    {
                      [
                        "Anonymous guest counter",
                        "Waitlists for full events",
                        "Parent or guardian details",
                      ][i]
                    }
                  </label>
                ))}
              </div>
            </>
          )}
          {tab === "Starting points" && (
            <>
              <h3>Choose a starting point</h3>
              <p>
                Sets participant labels, dashboard metrics and program options.
                Your brand, questions and existing records stay the same.
              </p>
              {Object.entries(recipes).map(([name, r]) => (
                <button
                  key={name}
                  type="button"
                  className="card"
                  aria-pressed={Object.entries(r).every(
                    ([k, v]) =>
                      JSON.stringify(s[k as keyof Settings]) ===
                      JSON.stringify(v),
                  )}
                  onClick={() => {
                    change(r);
                    toast("Previewing " + name);
                  }}
                >
                  <b>{name}</b>
                  <small>
                    {r.people} · {r.session} ·{" "}
                    {r.kiosk ? "Guest counter on" : "Guest counter off"} ·
                    Waitlist {r.waitlist ? "on" : "off"} · Guardian{" "}
                    {r.household ? "on" : "off"}
                  </small>
                  <small>{r.metrics.map(metricName).join(" · ")}</small>
                </button>
              ))}
            </>
          )}
          {tab === "Intake form" && (
            <>
              <p>
                Choose which questions appear on public signup forms. Only
                admins see answers. Retire a question to keep past answers.
              </p>
              {s.fields.map((f, i) => (
                <fieldset className="stack" key={f.id}>
                  <label>
                    Question
                    <input
                      required
                      value={f.label}
                      onChange={(e) => edit(i, { label: e.target.value })}
                    />
                  </label>
                  <label>
                    Answer type
                    <select
                      disabled={data.settings.fields.some((x) => x.id === f.id)}
                      value={f.type}
                      onChange={(e) =>
                        edit(i, { type: e.target.value as typeof f.type })
                      }
                    >
                      {["Text", "Choice", "Number", "Date", "Yes or no"].map(
                        (t) => (
                          <option key={t}>{t}</option>
                        ),
                      )}
                    </select>
                  </label>
                  {f.type === "Choice" && (
                    <label>
                      Choices, separated by commas
                      <input
                        required
                        value={f.options}
                        onChange={(e) => edit(i, { options: e.target.value })}
                      />
                    </label>
                  )}
                  {(["active", "internal", "required", "report"] as const).map(
                    (k, j) => (
                      <label key={k} className="row">
                        <input
                          type="checkbox"
                          checked={!!f[k]}
                          onChange={(e) => edit(i, { [k]: e.target.checked })}
                        />
                        {
                          [
                            "Active",
                            "Staff only · hide on public forms",
                            "Required at signup",
                            "Show answer breakdown in staff reports",
                          ][j]
                        }
                      </label>
                    ),
                  )}
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const fields = [...s.fields];
                        fields.splice(i, 1);
                        fields.splice(i - 1, 0, f);
                        change({ fields });
                      }}
                    >
                      <ArrowUp />
                      Move up
                    </button>
                  )}
                </fieldset>
              ))}
              <button
                type="button"
                onClick={() =>
                  change({
                    fields: [
                      ...s.fields,
                      {
                        id: crypto.randomUUID(),
                        label: "New question",
                        type: "Text",
                        options: "",
                        active: true,
                        required: false,
                        report: false,
                      },
                    ],
                  })
                }
              >
                <Plus />
                Add question
              </button>
            </>
          )}
        </div>
        <div className="desktopPreview">{preview}</div>
      </div>
    </form>
  );
}
export function Share() {
  const { data, modal } = useApp();
  const src = location.origin + embedPath;
  const upcoming = data.events.some(
    (e) => e.visibility === "Public" && nextSession(e),
  );
  return (
    <>
      <Title
        title="Share & embed"
        sub={
          data.demo
            ? "Practice only. Use fictional details in this browser. Sharing across devices needs a hosted workspace."
            : "Keep your website. Add a signup button or let visitors register right on the page."
        }
      />
      {!upcoming ? (
        <div className="panel stack">
          <h2>Your calendar is empty</h2>
          <p>
            Create an upcoming event with visibility set to Public so visitors
            can find it.
          </p>
          <button onClick={() => modal(<EventForm />)}>Create an event</button>
        </div>
      ) : (
        <details className="panel">
          <summary>
            <b>Preview on an example website</b>
          </summary>
          <div className="stack">
            <p>
              {data.demo
                ? "Try a signup here with fictional details."
                : "Explore the form here. Submissions are disabled in this preview."}
            </p>
            <div className="hero">
              <Landscape />
              <div>
                <b>Join us</b>
                <p>Upcoming events</p>
              </div>
            </div>
            <iframe
              title="Upcoming events"
              loading="lazy"
              src={data.demo ? src : src + "?preview"}
              width="100%"
              height="640"
              style={{ border: 0 }}
            />
            {data.demo && (
              <a className="button" href={sitePath(base + "/people")}>
                Check signups in People
              </a>
            )}
          </div>
        </details>
      )}
      {data.demo ? (
        <a className="button" href={publicPath} target="_blank" rel="noopener">
          View practice page <ExternalLink />
        </a>
      ) : (
        <ShareLinks src={src} />
      )}
    </>
  );
}
function ShareLinks({ src }: { src: string }) {
  const url = location.origin + publicPath,
    [qr, set] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 340 }).then(set);
  }, []);
  const embed = `<iframe title="Upcoming events" src="${src}" width="100%" height="640" style="border:0"></iframe>
<a href="${url}" target="_blank" rel="noopener">Open registration in a new tab</a>`;
  return (
    <>
      <div className="panel stack">
        <h2>Link a signup button</h2>
        <p>
          Copy this address into a “Sign up” button on your website. It opens
          your branded calendar of public events.
        </p>
        <input aria-label="Public signup link" readOnly value={url} />
        <div className="row wrap">
          <CopyButton value={url} />
          <a className="button" target="_blank" rel="noopener" href={url}>
            View page <ExternalLink />
          </a>
        </div>
      </div>
      <div className="panel stack">
        <h2>Embed the calendar</h2>
        <p>
          Paste the code in your page’s HTML. Keep the separate link for
          visitors whose browsers block the calendar.
        </p>
        <ul>
          <li>
            <b>Squarespace</b> · Use a Code block in HTML mode.
          </li>
          <li>
            <b>Wix</b> · Choose Add Elements → Embed Code → Embed HTML. Resize
            the box to show the link.
          </li>
          <li>
            <b>WordPress</b> · Use a Custom HTML block. If the calendar
            disappears after saving, use the signup button above.
          </li>
        </ul>
        <textarea aria-label="Website embed code" readOnly value={embed} />
        <CopyButton value={embed} label="Copy embed code" />
      </div>
      <div className="panel stack">
        <h2>QR code</h2>
        {qr && (
          <>
            <img alt="Scan to open public events" width="175" src={qr} />
            <a className="button" href={qr} download="events.png">
              <Download />
              Save QR code
            </a>
          </>
        )}
      </div>
    </>
  );
}
