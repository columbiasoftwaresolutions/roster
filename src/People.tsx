import { useState } from "react";
import { Plus, Upload, Download, ChevronRight } from "lucide-react";
import { parseCsv, csv } from "./csv.ts";
import {
  type Person,
  type Waiver,
  type Settings,
  validSignature,
} from "./model.ts";
import {
  useApp,
  Title,
  Avatar,
  Empty,
  Fields,
  blank,
  ConsentFields,
  Confirm,
  Failure,
  type Profile,
} from "./ui.tsx";

export function download(name: string, rows: unknown[][]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv(rows)], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
type Question = Settings["fields"][number];
function propose(rows: string[][], col: number): Question {
  const values = rows
    .slice(1)
    .map((r) => r[col]?.trim())
    .filter(Boolean);
  const unique = [...new Set(values)];
  const options = unique.join(", ");
  let type: Question["type"] = "Text";
  if (values.length) {
    if (unique.every((v) => ["Yes", "No"].includes(v))) type = "Yes or no";
    else if (unique.every((v) => /^\d{4}-\d{2}-\d{2}$/.test(v))) type = "Date";
    else if (
      unique.length <= 12 &&
      unique.length < values.length &&
      options.length <= 600 &&
      !unique.some((v) => v.includes(","))
    )
      type = "Choice";
  }
  return {
    id: crypto.randomUUID(),
    label: rows[0][col],
    type,
    options: type === "Choice" ? options : "",
    active: true,
    required: false,
    report: false,
    internal: true,
  };
}
function Import() {
  const { data, save, modal } = useApp();
  const [proposals, suggest] = useState<Question[]>([]);
  const [rows, set] = useState<string[][]>([]),
    [mapping, map] = useState<string[]>([]),
    [error, fail] = useState("");
  const targets = [
    ["", "Skip"],
    ["name", "Name"],
    ["email", "Email"],
    ["guardian", "Guardian"],
    ...data.settings.fields.filter((f) => f.active).map((f) => [f.id, f.label]),
  ];
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const people = rows.slice(1).map((row) => {
          const p: Profile = { ...blank, answers: {} };
          mapping.forEach((k, i) => {
            const v = row[i]?.trim() || "";
            if (k === "name" || k === "email" || k === "guardian") p[k] = v;
            else if (k) p.answers[k] = v;
          });
          return p;
        });
        if (
          await save(
            {
              type: "import",
              people,
              revision: data.revision,
              additions: proposals.filter((f) => mapping.includes(f.id)),
            },
            "Imported " + people.length + " profiles",
          )
        )
          modal(null);
      }}
    >
      <h2>Import people</h2>
      <p>
        Choose a CSV with a header row and up to 2,000 people. Preview the
        mapping before saving. Shared emails never merge profiles.
      </p>
      <input
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          set([]);
          fail("");
          if (file.size > 1500000) return fail("Choose a file under 1.5 MB.");
          let rows: string[][];
          try {
            rows = parseCsv(await file.text()).filter((row) =>
              row.some((v) => v.trim()),
            );
          } catch (err) {
            return fail((err as Error).message);
          }
          if (rows.length < 2 || rows.length > 2001 || rows[0].length > 80)
            return fail("Check your CSV headers, quotes and row count.");
          if (rows.some((row) => row.length !== rows[0].length))
            return fail("Each row must have the same number of columns.");
          suggest(rows[0].map((_, i) => propose(rows, i)));
          set(rows);
          map(
            rows[0].map(
              (k) =>
                targets.find(
                  (t) => t[1].toLowerCase() === k.trim().toLowerCase(),
                )?.[0] ||
                (/^(full name|participant name)$/i.test(k) ? "name" : ""),
            ),
          );
        }}
      />
      <Failure error={error} />
      {!!rows.length && (
        <>
          {rows[0].map((h, i) => (
            <div className="between" key={i}>
              <div>
                {h}
                <small>{rows[1][i]}</small>
              </div>
              <select
                aria-label={h}
                value={mapping[i]}
                onChange={(e) =>
                  map(mapping.map((v, j) => (i === j ? e.target.value : v)))
                }
              >
                {h.trim() && (
                  <option value={proposals[i].id}>
                    New staff field · {proposals[i].type}
                  </option>
                )}
                {targets.map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <p>
            Map each column once, including a name. New fields are visible only
            to staff unless you publish them in Customize.
          </p>
          <button
            className="primary"
            disabled={
              !mapping.includes("name") ||
              new Set(mapping.filter(Boolean)).size !==
                mapping.filter(Boolean).length
            }
          >
            Import {rows.length - 1} people
          </button>
        </>
      )}
    </form>
  );
}
function ProfileForm({ person }: { person?: Person }) {
  const { save, modal, data } = useApp(),
    [p, set] = useState<Profile>(person || blank);
  const others = data.people.filter(
    (x) =>
      x.id !== person?.id &&
      p.email &&
      p.email.toLowerCase() === x.email.toLowerCase(),
  );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save(
            { type: "person", id: person?.id, person: p },
            "Profile saved",
          )
        )
          modal(null);
      }}
    >
      <h2>
        {person ? "Edit profile" : "Add " + data.settings.person.toLowerCase()}
      </h2>
      <Fields s={data.settings} p={p} update={set} />
      {!!others.length && (
        <p className="warning">
          Also using this email · {others.map((x) => x.name).join(", ")}. Check
          for duplicates.
        </p>
      )}
      <button className="primary">Save profile</button>
      {person && (
        <>
          {(person.primaryId || others.length > 0) && (
            <fieldset>
              <legend>Identity in reports</legend>
              <p>
                Only link records you have verified belong to the same person.
                Reports count them once per session and use the primary
                profile’s answers. Signatures stay separate.
              </p>
              {person.primaryId ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      await save(
                        { type: "identity", profile: person.id, primary: null },
                        "Profiles separated",
                      )
                    )
                      modal(null);
                  }}
                >
                  Unlink from{" "}
                  {data.people.find((x) => x.id === person.primaryId)?.name}
                </button>
              ) : (
                others
                  .filter((x) => !x.primaryId)
                  .map((x) => (
                    <button
                      type="button"
                      key={x.id}
                      onClick={() =>
                        modal(
                          <Confirm
                            title="Count these as one person?"
                            detail={
                              x.name +
                              " will be the primary profile in reports. You can unlink later."
                            }
                            action={() =>
                              save(
                                {
                                  type: "identity",
                                  profile: person.id,
                                  primary: x.id,
                                },
                                "Profiles linked",
                              )
                            }
                          />,
                        )
                      }
                    >
                      Use {x.name} · {x.created} as primary
                    </button>
                  ))
              )}
            </fieldset>
          )}
          <h3>Consent</h3>
          {data.waivers
            .filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i)
            .map((w) => {
              const signed = validSignature(data, person.id, w.id);
              return (
                <div className="between" key={w.id}>
                  {w.title} · {signed ? "Signed" : "Not current"}
                  <button
                    type="button"
                    onClick={() =>
                      signed
                        ? modal(
                            <Confirm
                              title="Revoke consent?"
                              detail={person.name + " · " + w.title}
                              action={() =>
                                save(
                                  {
                                    type: "revoke",
                                    waiver: w.id,
                                    person: person.id,
                                  },
                                  "Revocation recorded",
                                )
                              }
                            />,
                          )
                        : modal(<Sign w={w} person={person} />)
                    }
                  >
                    {signed ? "Revoke" : "Sign"}
                  </button>
                </div>
              );
            })}
          <h3>Event history</h3>
          {data.registrations
            .filter((r) => r.person === person.id)
            .map((r) => (
              <div key={r.id}>
                {data.events.find((e) => e.id === r.event)?.title} · {r.status}
              </div>
            ))}
        </>
      )}
    </form>
  );
}
function Sign({ person, w }: { person: Person; w: Waiver }) {
  const { save, modal } = useApp();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save(
            {
              type: "sign",
              person: person.id,
              waiver: w.id,
              signature: {
                version: w.version,
                agree: true,
                signer: String(new FormData(e.currentTarget).get("signer")),
              },
            },
            "Signature recorded",
          )
        )
          modal(null);
      }}
    >
      <h2>Consent for {person.name}</h2>
      <ConsentFields w={w} />
      <button className="primary">Record signature</button>
    </form>
  );
}
export function People() {
  const { data, modal } = useApp(),
    [q, set] = useState(
      data.people.find(
        (p) => p.id === new URLSearchParams(location.search).get("id"),
      )?.name || "",
    ),
    s = data.settings;
  const people = data.people.filter((p) =>
    [p.name, p.guardian, p.email]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <>
      <Title title={s.people} sub={people.length + " profiles"}>
        <button onClick={() => modal(<Import />)}>
          <Upload />
          Import CSV
        </button>
        <button
          onClick={() =>
            download("people", [
              ["Name", "Email", "Guardian", ...s.fields.map((f) => f.label)],
              ...people.map((p) => [
                p.name,
                p.email,
                p.guardian,
                ...s.fields.map((f) => p.answers[f.id]),
              ]),
            ])
          }
        >
          <Download />
          Export
        </button>
        <button className="primary" onClick={() => modal(<ProfileForm />)}>
          <Plus />
          Add {s.person.toLowerCase()}
        </button>
      </Title>
      <input
        placeholder="Search by name, email or guardian"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="panel list">
        {people.map((p) => (
          <button
            className="line"
            key={p.id}
            onClick={() => modal(<ProfileForm person={p} />)}
          >
            <Avatar name={p.name} />
            <div className="grow">
              {p.name}
              <small>
                {p.email} {p.guardian && " · Guardian: " + p.guardian}
              </small>
            </div>
            {p.email &&
              data.people.some(
                (x) =>
                  x.id !== p.id &&
                  x.email.toLowerCase() === p.email.toLowerCase(),
              ) && <span className="pill">Shared email</span>}
            <ChevronRight />
          </button>
        ))}
        {!people.length && <Empty>No profiles found.</Empty>}
      </div>
    </>
  );
}
function WaiverForm({ w }: { w?: Waiver }) {
  const { modal, save } = useApp();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (
          await save(
            {
              type: "waiver",
              id: w?.id,
              title: String(f.get("title")),
              body: String(f.get("body")),
              material: f.has("material"),
            },
            "Published consent",
          )
        )
          modal(null);
      }}
    >
      <h2>{w ? "Publish new version" : "New consent"}</h2>
      <label>
        Title
        <input required name="title" defaultValue={w?.title} />
      </label>
      <label>
        Agreement
        <textarea required rows={9} name="body" defaultValue={w?.body} />
      </label>
      {w && (
        <label className="row">
          <input type="checkbox" name="material" defaultChecked />
          Require everyone to sign again
        </label>
      )}
      <p>Published versions and signatures stay in the record permanently.</p>
      <button className="primary">
        Publish version {(w?.version || 0) + 1}
      </button>
    </form>
  );
}
export function Consent() {
  const { data, modal } = useApp();
  return (
    <>
      <Title
        title="Consent"
        sub="Publish agreements, then attach them to events."
      >
        <button className="primary" onClick={() => modal(<WaiverForm />)}>
          <Plus />
          New consent
        </button>
      </Title>
      {data.waivers.map((w, i, a) => (
        <div className="panel stack" key={w.id + w.version}>
          <div className="between">
            <h3>
              {w.title} · v{w.version}
            </h3>
            {a.findIndex((x) => x.id === w.id) === i && (
              <button onClick={() => modal(<WaiverForm w={w} />)}>
                New version
              </button>
            )}
          </div>
          <p className="pre">{w.body}</p>
          <small>
            Published {w.created} UTC · Valid from v{w.required}
          </small>
          <details>
            <summary>Signature history</summary>
            {data.signatures
              .filter((s) => s.waiver === w.id && s.version === w.version)
              .map((sig) => (
                <div key={sig.id} className="line">
                  {data.people.find((p) => p.id === sig.person)?.name} ·{" "}
                  {sig.revoked ? "Revoked" : "Signed by " + sig.signer} ·{" "}
                  {sig.created} UTC
                </div>
              ))}
          </details>
        </div>
      ))}
    </>
  );
}
