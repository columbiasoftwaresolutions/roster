import { base, publicPath } from "./ui.tsx";
import { useState, useEffect } from "react";
import {
  Plus,
  Undo2,
  ExternalLink,
  Download,
  Check,
  ArrowUp,
} from "lucide-react";
import QRCode from "qrcode";
import {
  useApp,
  Title,
  Logo,
  CopyButton,
  theme,
  Confirm,
  Fields,
  blank,
} from "./ui.tsx";
import { widgets, ranges, measuresList, type Settings } from "./model.ts";

export const recipes = {
  "Youth program": {
    person: "Student",
    people: "Students",
    session: "Class",
    household: true,
    waitlist: true,
    kiosk: false,
  },
  Classes: {
    person: "Learner",
    people: "Learners",
    session: "Lesson",
    household: false,
    waitlist: true,
    kiosk: false,
  },
  "Drop-in service": {
    person: "Guest",
    people: "Guests",
    session: "Visit",
    household: false,
    waitlist: false,
    kiosk: true,
  },
  "Volunteer visits": {
    person: "Volunteer",
    people: "Volunteers",
    session: "Shift",
    household: false,
    waitlist: true,
    kiosk: true,
  },
};
export function Customize() {
  const { data, save, toast, modal } = useApp();
  const [s, set] = useState(data.settings),
    [tab, select] = useState(
      new URLSearchParams(location.search).get("tab") === "Dashboard"
        ? "Dashboard"
        : "Brand",
    ),
    [rev, revision] = useState(data.revision!);
  const change = (patch: Partial<Settings>) => set({ ...s, ...patch });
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
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save(
            { type: "settings", settings: s, revision: rev },
            "Changes published",
          )
        )
          revision(rev + 1);
      }}
    >
      <Title title="Customize" sub="Preview changes here before publishing.">
        {data.canUndo && (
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
        <button className="primary">
          <Check />
          Publish changes
        </button>
      </Title>
      <div className="tabs">
        {["Brand", "Words", "Dashboard", "Intake form", "Starting points"].map(
          (t) => (
            <button
              type="button"
              key={t}
              className={t === tab ? "active" : ""}
              onClick={() => select(t)}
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
                    if (!file) return;
                    if (file.size > 400000)
                      return toast("Choose a logo under 400 KB");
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
              <div className="pair">
                {(["Professional", "Illustrated"] as const).map((v) => (
                  <button
                    type="button"
                    key={v}
                    className={s.experience === v ? "active" : ""}
                    onClick={() => change({ experience: v })}
                  >
                    {v}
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
              <h3>Highlight numbers</h3>
              {s.metrics.map((metric, i) => (
                <div className="row" key={i}>
                  <select
                    className="grow"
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
                    disabled={s.metrics.length === 1}
                    onClick={() =>
                      change({ metrics: s.metrics.filter((m) => m !== metric) })
                    }
                  >
                    Remove
                  </button>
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
                Choose the sections your team sees. Pending applications stay
                visible.
              </p>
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
              <h3>Program options</h3>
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
            </>
          )}
          {tab === "Starting points" && (
            <>
              <h3>Choose a starting point</h3>
              <p>
                Applies the labels and options below. Your brand, questions and
                existing records stay the same.
              </p>
              {Object.entries(recipes).map(([name, r]) => (
                <button
                  key={name}
                  type="button"
                  className="card"
                  onClick={() => {
                    change(r);
                    toast("Previewing " + name);
                  }}
                >
                  <b>{name}</b>
                  <small>
                    {r.people} · {r.session} ·{" "}
                    {r.kiosk
                      ? "Guest counter on, waitlist off"
                      : "Waitlist on, guest counter off"}{" "}
                    · Guardian {r.household ? "on" : "off"}
                  </small>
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
        <div className="preview stack" style={theme(s)}>
          <small>Live preview</small>
          {tab === "Dashboard" && (
            <div className="panel stack">
              <b>
                {s.experience} · {s.range}
              </b>
              {s.widgets.includes("Highlights") &&
                s.metrics.map((i) => (
                  <div className="between" key={i}>
                    {i === 8 ? s.count : measuresList[i]}
                    <b>—</b>
                  </div>
                ))}
            </div>
          )}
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
                <small>{s.widgets.join(" · ")}</small>
                {tab === "Starting points" && (
                  <p>
                    {s.person} · Guest counter {s.kiosk ? "on" : "off"} ·
                    Guardian {s.household ? "on" : "off"} · Waitlist{" "}
                    {s.waitlist ? "on" : "off"}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
export function Share() {
  const url = location.origin + publicPath,
    [qr, set] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 340 }).then(set);
  }, []);
  const embed =
    '<iframe title="Upcoming events" src="' +
    location.origin +
    (base === "/app" ? "" : base) +
    '/embed" width="100%" height="640" style="border:0"></iframe>';
  return (
    <>
      <Title
        title="Share & embed"
        sub="Connect your website to your live public calendar."
      />
      <div className="panel stack">
        <h2>Public page</h2>
        <p>
          Only events marked Public appear here. For a link-only event, copy its
          link from the event screen.
        </p>
        <input readOnly value={url} />
        <div className="row wrap">
          <CopyButton value={url} />
          <a className="button" target="_blank" href={url}>
            View page <ExternalLink />
          </a>
        </div>
      </div>
      <div className="panel stack">
        <h2>Website embed</h2>
        <p>
          Paste this in a custom HTML block. Registration opens in a new tab.
        </p>
        <textarea readOnly value={embed} />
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
