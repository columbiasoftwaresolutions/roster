import { z } from "zod";
import {
  defaults,
  field,
  day,
  event,
  shift,
  id,
  label,
  person,
  settings,
  marks,
  states,
  type Data,
  type Settings,
  type Activity,
  type Person,
  type Waiver,
} from "../src/model.ts";

const uuid = () => crypto.randomUUID();
function normalize(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const signature = z.object({
  signer: label,
  version: z.number().int(),
  agree: z.literal(true),
});
const commands = z.discriminatedUnion("type", [
  z.object({ type: z.literal("settings"), settings, revision: z.number() }),
  z.object({ type: z.literal("undo"), revision: z.number() }),
  z.object({ type: z.literal("event"), event, id: id.optional() }),
  z.object({
    type: z.literal("visibility"),
    event: id,
    visibility: event.shape.visibility,
  }),
  z.object({
    type: z.literal("import"),
    people: z.array(person).min(1).max(2000),
    additions: z.array(field).max(40).optional(),
    revision: z.number().optional(),
  }),
  z.object({
    type: z.literal("identity"),
    profile: id,
    primary: id.nullable(),
  }),
  z.object({ type: z.literal("person"), person, id: id.optional() }),
  z.object({ type: z.literal("register"), event: id, person: id }),
  z.object({ type: z.literal("walkin"), event: id, person }),
  z.object({
    type: z.literal("signup"),
    event: id,
    person,
    request: z.uuid(),
    signature: signature.optional(),
  }),
  z.object({
    type: z.literal("decision"),
    registration: id,
    status: z.enum(states),
  }),
  z.object({
    type: z.literal("visit"),
    session: id,
    person: id.nullable(),
    request: z.uuid(),
    status: z.enum(marks).nullable(),
    late: z.boolean(),
    count: z.number().int().min(0).max(100000),
  }),
  z.object({
    type: z.literal("waiver"),
    id: id.optional(),
    title: label,
    body: z.string().trim().min(1).max(30000),
    material: z.boolean(),
  }),
  z.object({ type: z.literal("sign"), person: id, waiver: id, signature }),
  z.object({ type: z.literal("revoke"), person: id, waiver: id }),
]);
export type Command = z.infer<typeof commands>;
type Parameter = string | number | null;
export interface Database {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: Parameter[]): unknown[];
    get(...params: Parameter[]): unknown;
    run(...params: Parameter[]): { changes: number | bigint };
  };
}
export class Workspace<D extends Database = Database> {
  db: D;
  constructor(db: D) {
    this.db = db;
    this.db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,body TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,event TEXT REFERENCES events,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY,body TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS identities(profile TEXT PRIMARY KEY REFERENCES people,primaryId TEXT REFERENCES people);
 CREATE TABLE IF NOT EXISTS registrations(id TEXT PRIMARY KEY,event TEXT REFERENCES events,person TEXT REFERENCES people,status TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(event,person));
 CREATE TABLE IF NOT EXISTS visits(id TEXT PRIMARY KEY,session TEXT REFERENCES sessions,person TEXT REFERENCES people,status TEXT,late INTEGER CHECK(late=0 OR status='Present'),count INTEGER CHECK(count>=0),created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(session,person));
 CREATE TABLE IF NOT EXISTS waivers(id TEXT,title TEXT,body TEXT,version INTEGER,required INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(id,version));
 CREATE TABLE IF NOT EXISTS signatures(id TEXT PRIMARY KEY,person TEXT REFERENCES people,waiver TEXT,version INTEGER,signer TEXT,revoked INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(waiver,version) REFERENCES waivers(id,version));
 CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,actor TEXT,summary TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS logins(token TEXT PRIMARY KEY,user TEXT,expires INTEGER);
 `);
    for (const table of ["signatures", "waivers", "history", "config"])
      for (const op of ["UPDATE", "DELETE"])
        this.db.exec(
          `CREATE TRIGGER IF NOT EXISTS lock_${table}_${op} BEFORE ${op} ON ${table} BEGIN SELECT RAISE(ABORT,'Append only'); END`,
        );
  }
  all<T>(sql: string, ...params: (number | string)[]) {
    return this.db.prepare(sql).all(...params) as T[];
  }
  get config() {
    return this.all<{ id: number; body: string }>(
      "select * from config order by id desc limit 2",
    );
  }
  get settings(): Settings {
    return settings.parse(JSON.parse(this.config[0].body));
  }
  get waivers() {
    return this.all<Waiver>("select * from waivers order by rowid desc");
  }
  get events(): Activity[] {
    const sessions = this.all<{ id: string; event: string; body: string }>(
      "select * from sessions order by rowid",
    );
    return this.all<{ id: string; body: string }>(
      "select * from events order by rowid desc",
    ).map((e) => ({
      ...JSON.parse(e.body),
      id: e.id,
      sessions: sessions
        .filter((s) => s.event === e.id)
        .map((s) => ({ ...JSON.parse(s.body), id: s.id })),
    }));
  }
  remaining(e: Activity) {
    return (
      e.capacity -
      this.all<{ n: number }>(
        "select count(*) n from registrations where event=? and status='Confirmed'",
        e.id,
      )[0].n
    );
  }
  publicData(link?: string) {
    const events = this.events
      .filter(
        (e) =>
          e.visibility === "Public" ||
          (e.visibility === "Link only" && link === e.id),
      )
      .map((e) => ({ ...e, remaining: this.remaining(e) }));
    return {
      events,
      settings: {
        ...this.settings,
        fields: this.settings.fields
          .filter((f) => f.active && !f.internal)
          .map((f) => ({ ...f, report: false })),
      },
      waivers: this.waivers.filter(
        (w, i, a) =>
          events.some((e) => e.waiver === w.id) &&
          a.findIndex((x) => x.id === w.id) === i,
      ),
    };
  }
  staff(role: string, user: string, demo: boolean) {
    const admin = role === "Admin";
    const data: Data = {
      settings: admin ? this.settings : { ...this.settings, fields: [] },
      events: this.events,
      people: this.all<{
        id: string;
        body: string;
        created: string;
        primaryId?: string;
      }>(
        admin
          ? "select p.*,i.primaryId from people p left join identities i on i.profile=p.id order by p.rowid desc"
          : "select id,json_object('name',json_extract(body,'$.name')) body,created from people where id in (select person from registrations where status='Confirmed' union select person from visits)",
      ).map((p) => ({
        email: "",
        guardian: "",
        answers: {},
        ...JSON.parse(p.body),
        id: p.id,
        primaryId: p.primaryId || undefined,
        created: p.created,
      })),
      registrations: this.all(
        "select * from registrations " +
          (admin ? "" : "where status='Confirmed'") +
          " order by rowid desc",
      ),
      visits: this.all<Data["visits"][number]>(
        "select * from visits order by rowid desc",
      ).map((v) => ({ ...v, late: !!v.late })),
      waivers: admin
        ? this.waivers
        : this.all(
            "select id,version,required,title,'' body,created from waivers order by rowid desc",
          ),
      signatures: this.all(
        "select id,person,waiver,version," +
          (admin ? "signer" : "'' signer") +
          ",revoked,created from signatures order by rowid desc",
      ),
      history: admin
        ? this.all("select * from history order by id desc limit 100")
        : [],
      demo,
      role,
      user,
      canUndo: this.config.length > 1,
    };
    return { ...data, revision: this.config[0].id };
  }
  execute(input: unknown, role: string, actor: string) {
    const c = commands.parse(input);
    requireThat(
      role === "Admin" ||
        (role === "Facilitator" && c.type === "visit") ||
        (role === "Public" && c.type === "signup"),
      "Access denied",
    );
    const db = this.db;
    db.exec("BEGIN IMMEDIATE");
    try {
      const cfg = this.settings;
      const activity = (key: string) => {
        const e = this.events.find((e) => e.id === key);
        requireThat(e, "Event not found");
        return e;
      };
      const savePerson = (
        p: z.infer<typeof person>,
        existing?: string,
        signup = false,
      ) => {
        const key = existing || uuid();
        const original = existing
          ? this.all<{ body: string }>(
              "select body from people where id=?",
              existing,
            )[0]
          : null;
        requireThat(!existing || original, "Profile no longer exists");
        const answers: Record<string, string> = original
          ? JSON.parse(original.body).answers
          : {};
        for (const f of cfg.fields) {
          if (
            !f.active ||
            (signup && f.internal) ||
            (!signup && !Object.hasOwn(p.answers, f.id))
          )
            continue;
          const v = p.answers[f.id]?.trim() || "";
          if (signup && f.required) requireThat(v, "Complete " + f.label);
          if (v && f.type === "Choice")
            requireThat(
              f.options
                .split(",")
                .map((x) => x.trim())
                .includes(v),
              "Invalid choice",
            );
          if (v && f.type === "Yes or no")
            requireThat(["Yes", "No"].includes(v), "Select yes or no");
          if (v && f.type === "Number")
            requireThat(Number.isFinite(Number(v)), "Invalid number");
          if (v && f.type === "Date") z.iso.date().parse(v);
          if (v) answers[f.id] = v;
          else delete answers[f.id];
        }
        const body = JSON.stringify({ ...p, answers });
        if (existing)
          db.prepare("update people set body=? where id=?").run(body, key);
        else
          db.prepare("insert into people(id,body) values(?,?)").run(key, body);
        return key;
      };
      const register = (e: Activity, key: string, review = false) => {
        const status =
          e.access === "Application" || review
            ? "Pending"
            : e.access === "Drop-in" || this.remaining(e) > 0
              ? "Confirmed"
              : "Waitlisted";
        requireThat(status !== "Waitlisted" || cfg.waitlist, "No places left");
        db.prepare(
          "insert into registrations(id,event,person,status) values(?,?,?,?)",
        ).run(uuid(), e.id, key, status);
      };
      const sign = (
        key: string,
        waiver: string,
        s?: z.infer<typeof signature>,
      ) => {
        const w = this.waivers.find((w) => w.id === waiver);
        requireThat(
          w && s && w.version === s.version,
          "Review the latest consent and sign again.",
        );
        const profile: Person = JSON.parse(
          this.all<{ body: string }>(
            "SELECT body FROM people WHERE id=?",
            key,
          )[0].body,
        );
        requireThat(
          !profile.guardian ||
            normalize(profile.guardian) === normalize(s.signer),
          "The parent or guardian must sign using the name entered above.",
        );
        db.prepare(
          "insert into signatures(id,person,waiver,version,signer,revoked) values(?,?,?,?,?,0)",
        ).run(uuid(), key, w.id, w.version, s.signer);
      };
      let summary = "";
      if (
        "request" in c &&
        !db.prepare("insert or ignore into requests values(?)").run(c.request)
          .changes
      ) {
        db.exec("COMMIT");
        return;
      }
      switch (c.type) {
        case "settings":
        case "undo": {
          const [latest, prev] = this.config;
          requireThat(
            c.revision === latest.id,
            "Settings changed. Refresh before continuing.",
          );
          requireThat(c.type !== "undo" || prev, "Nothing to undo");
          const next: Settings =
            c.type === "undo" ? JSON.parse(prev.body) : c.settings;
          requireThat(
            new Set(next.fields.map((f) => f.id)).size === next.fields.length,
            "Duplicate fields",
          );
          for (const f of cfg.fields) {
            const n = next.fields.find((n) => n.id === f.id);
            if (!n && c.type === "undo")
              next.fields.push({ ...f, active: false });
            else
              requireThat(
                n && n.type === f.type,
                "Retire existing questions instead of deleting them.",
              );
          }
          db.prepare("insert into config(body) values(?)").run(
            JSON.stringify(next),
          );
          summary =
            c.type === "undo"
              ? "Restored previous settings"
              : "Updated workspace settings";
          break;
        }
        case "event": {
          const previous = c.id ? activity(c.id) : undefined;
          const key = c.id || uuid(),
            { sessions, ...e } = c.event;
          requireThat(
            !e.waiver || this.waivers.some((w) => w.id === e.waiver),
            "Unknown waiver",
          );
          if (previous) {
            requireThat(
              e.access === previous.access,
              "Duplicate the event to change entry type",
            );
            requireThat(
              sessions.length >= previous.sessions.length,
              "Existing sessions cannot be removed",
            );
            requireThat(
              e.capacity >= previous.capacity - this.remaining(previous),
              "Capacity is below confirmed attendance",
            );
            db.prepare("UPDATE events SET body=? WHERE id=?").run(
              JSON.stringify(e),
              key,
            );
          } else
            db.prepare("insert into events values(?,?)").run(
              key,
              JSON.stringify(e),
            );
          sessions.forEach((s, i) => {
            const old = previous?.sessions[i];
            if (!old)
              db.prepare("insert into sessions values(?,?,?)").run(
                uuid(),
                key,
                JSON.stringify(s),
              );
            else if (
              old.date !== s.date ||
              old.time !== s.time ||
              old.minutes !== s.minutes
            ) {
              requireThat(
                !db.prepare("SELECT 1 FROM visits WHERE session=?").get(old.id),
                "Dates with attendance are locked",
              );
              db.prepare("UPDATE sessions SET body=? WHERE id=?").run(
                JSON.stringify(s),
                old.id,
              );
            }
          });
          if (
            previous &&
            e.access === "Registration" &&
            e.capacity > previous.capacity
          ) {
            db.prepare(
              "UPDATE registrations SET status='Confirmed' WHERE id IN (SELECT id FROM registrations WHERE event=? AND status='Waitlisted' ORDER BY rowid LIMIT ?)",
            ).run(key, this.remaining({ ...previous, ...e }));
          }
          summary = (previous ? "Updated " : "Created ") + e.title;
          break;
        }
        case "visibility": {
          const { sessions, id, ...e } = activity(c.event);
          db.prepare("update events set body=? where id=?").run(
            JSON.stringify({ ...e, visibility: c.visibility }),
            id,
          );
          summary = e.title + " · " + c.visibility;
          break;
        }
        case "identity": {
          if (c.primary) {
            requireThat(
              c.profile !== c.primary &&
                !db
                  .prepare(
                    "SELECT 1 FROM identities WHERE profile=? OR primaryId=?",
                  )
                  .get(c.primary, c.profile),
              "Select a primary profile first",
            );
            const profiles = this.all<{ body: string }>(
              "SELECT body FROM people WHERE id IN (?,?)",
              c.profile,
              c.primary,
            ).map((x) => JSON.parse(x.body));
            requireThat(
              profiles.length === 2 &&
                profiles[0].email &&
                normalize(profiles[0].email) === normalize(profiles[1].email),
              "Profiles must share a contact email",
            );
            db.prepare("INSERT OR REPLACE INTO identities VALUES(?,?)").run(
              c.profile,
              c.primary,
            );
          } else
            db.prepare("DELETE FROM identities WHERE profile=?").run(c.profile);
          summary = c.primary
            ? "Linked profiles for reports"
            : "Separated profiles for reports";
          break;
        }
        case "person":
          savePerson(c.person, c.id);
          summary = c.id ? "Updated a profile" : "Added a profile";
          break;
        case "import":
          if (c.revision !== undefined)
            requireThat(
              c.revision === this.config[0].id,
              "Settings changed. Reload the import.",
            );
          if (c.additions?.length) {
            requireThat(c.revision !== undefined, "Missing settings revision");
            cfg.fields.push(
              ...c.additions.map((f) => ({
                ...f,
                internal: true,
                active: true,
                required: false,
                report: false,
              })),
            );
            requireThat(
              new Set(cfg.fields.map((f) => f.id)).size === cfg.fields.length,
              "Repeated field",
            );
            db.prepare("insert into config(body) values(?)").run(
              JSON.stringify(settings.parse(cfg)),
            );
          }
          for (const p of c.people) savePerson(p);
          summary = "Imported " + c.people.length + " profiles";
          break;
        case "walkin":
          register(activity(c.event), savePerson(c.person));
          summary = "Registered new person";
          break;
        case "register":
          register(activity(c.event), c.person);
          summary = "Added to " + activity(c.event).title;
          break;
        case "signup": {
          const e = activity(c.event);
          requireThat(
            ["Public", "Link only"].includes(e.visibility) &&
              e.access !== "Drop-in" &&
              e.sessions.some((s) => s.date >= day()) &&
              c.person.email,
            "Registration unavailable",
          );
          // Always collect a separate submission. A possible duplicate holds no
          // extra seat and cannot change an existing person's private data.
          requireThat(
            e.access === "Application" || cfg.waitlist || this.remaining(e) > 0,
            "No places left",
          );
          const possibleMatch = this.all<{ body: string }>(
            "SELECT p.body FROM people p JOIN registrations r ON r.person=p.id WHERE r.event=? AND r.status IN ('Confirmed','Pending','Waitlisted')",
            e.id,
          ).some((row) => {
            const prior: Person = JSON.parse(row.body);
            return (
              normalize(prior.name) === normalize(c.person.name) &&
              normalize(prior.email) === normalize(c.person.email)
            );
          });
          const key = savePerson(c.person, undefined, true);
          if (e.waiver) sign(key, e.waiver, c.signature);
          register(e, key, possibleMatch);
          summary =
            (possibleMatch ? "Possible duplicate · " : "New signup · ") +
            e.title;
          break;
        }
        case "decision": {
          const reg = this.all<Data["registrations"][number]>(
            "select * from registrations where id=?",
            c.registration,
          )[0];
          requireThat(reg, "Unknown registration");
          const e = activity(reg.event);
          if (
            c.status === "Confirmed" &&
            reg.status !== c.status &&
            e.access !== "Drop-in"
          )
            requireThat(this.remaining(e) > 0, "No places left");
          db.prepare("update registrations set status=? where id=?").run(
            c.status,
            c.registration,
          );
          summary = e.title + " · " + c.status;
          if (
            reg.status === "Confirmed" &&
            ["Withdrawn", "Declined"].includes(c.status) &&
            e.access === "Registration"
          ) {
            const changed = db
              .prepare(
                "UPDATE registrations SET status='Confirmed' WHERE id=(SELECT id FROM registrations WHERE event=? AND status='Waitlisted' ORDER BY rowid LIMIT 1)",
              )
              .run(e.id).changes;
            if (changed) summary += " · Next person confirmed from waitlist";
          }
          break;
        }
        case "visit": {
          requireThat(
            !c.late || c.status === "Present",
            "Only present guests can be late",
          );
          requireThat(
            c.person || (c.status === "Present" && cfg.kiosk),
            "Anonymous check-in unavailable",
          );
          if (c.person)
            requireThat(
              db
                .prepare(
                  "select 1 from registrations r join sessions s on s.event=r.event where r.person=? and s.id=? and r.status='Confirmed'",
                )
                .get(c.person, c.session),
              "Register this person first",
            );
          if (!c.status)
            db.prepare("delete from visits where session=? and person=?").run(
              c.session,
              c.person,
            );
          else
            db.prepare(
              "insert into visits(id,session,person,status,late,count) values(?,?,?,?,?,?) on conflict(session,person) do update set status=excluded.status,late=excluded.late,count=excluded.count",
            ).run(
              c.request,
              c.session,
              c.person,
              c.status,
              +c.late,
              c.status === "Present" ? c.count : 0,
            );
          summary = c.person ? "Updated attendance" : "Anonymous check-in";
          break;
        }
        case "waiver": {
          const w = this.waivers.find((w) => w.id === c.id),
            v = (w?.version || 0) + 1;
          db.prepare(
            "insert into waivers(id,title,body,version,required) values(?,?,?,?,?)",
          ).run(
            w?.id || uuid(),
            c.title,
            c.body,
            v,
            c.material || !w ? v : w.required,
          );
          summary = "Published " + c.title + " v" + v;
          break;
        }
        case "sign":
          sign(c.person, c.waiver, c.signature);
          summary = "Recorded consent";
          break;
        case "revoke": {
          const s = this.all<Data["signatures"][number]>(
            "select * from signatures where person=? and waiver=? order by rowid desc",
            c.person,
            c.waiver,
          )[0];
          requireThat(s && !s.revoked, "No active signature");
          db.prepare(
            "insert into signatures(id,person,waiver,version,signer,revoked) values(?,?,?,?,?,1)",
          ).run(uuid(), s.person, s.waiver, s.version, s.signer);
          summary = "Revoked consent";
          break;
        }
      }
      db.prepare("insert into history(actor,summary) values(?,?)").run(
        actor,
        summary,
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  initialize(demo: boolean, initial?: Settings) {
    if (this.config.length) return;
    this.db
      .prepare("insert into config(body) values(?)")
      .run(
        JSON.stringify(
          demo
            ? defaults
            : (initial ?? { ...defaults, name: "Your organization" }),
        ),
      );
    if (demo) seed(this);
  }
}
function seed(store: Workspace) {
  const run = (c: Command) => store.execute(c, "Admin", "Maya Chen");
  const names =
    "Alex Rivera|Sasha Hill|Aria Patel|Eli Brooks|Jordan Lee|Amira Santos|June Kim|Avery Stone|Leo Hayes|Olivia West|Mateo Shaw|Zoe Bennett|Kiran Shah|Imani Ross|Ivy Williams|Jamie Lopez|Lena Martin|Nina Taylor|Sam Bell|Noor Davis|Luca García|Riley Hall|Ana Chen|Cam Green|Remy White|Milo Park|Sky Murphy|Nico Perez|Amaya Scott|Emery Young|Hana Ito|Bea Wilson|Marcel Reed|Toni Cruz|Ruby Jones|Sami King|James Clark|Omar Ford|Mira Ray|Lily Adams|Jules Brown|Evan Smith|Kai Ali|Leah Diaz|Jin Wood|Max Allen|Alexis Moore|Sadie Ward".split(
      "|",
    );
  run({
    type: "import",
    people: names.map((name, i) => ({
      name,
      email: "neighbor" + i + "@example.org",
      guardian: "",
      answers: {},
    })),
  });
  run({
    type: "waiver",
    title: "Community participation",
    body: "I agree to follow the community center guidelines and treat other participants with respect. This fictional example is for practice only.",
    material: true,
  });
  const people = store.staff("Admin", "Maya Chen", true).people;
  const rows = [
    ["Morning Yoga", "Wellness", "Studio A", "09:00", "sport", 18],
    ["Community Garden", "Outdoors", "Rooftop Garden", "10:30", "garden", 14],
    ["Creative Arts Lab", "Youth Arts", "Art Room", "13:00", "art", 22],
    ["After-School Tutoring", "Education", "Library", "15:30", "reading", 16],
    ["Guitar Circle", "Music", "Studio B", "17:00", "music", 12],
    ["Community Kitchen", "Food access", "Main Hall", "12:00", "food", 30],
  ] as const;
  rows.forEach(([title, program, location, time, art, n], i) => {
    const dates = Array.from({ length: 14 }, (_, j) =>
      shift(day(), (j - 9) * ((i % 3) + 3) + (i === 5 ? 1 : 0)),
    );
    run({
      type: "event",
      event: {
        title,
        program,
        location,
        art,
        description:
          "Join our " +
          program.toLowerCase() +
          " team for a welcoming, hands-on session. No prior experience needed.",
        access: i === 5 ? "Drop-in" : i === 4 ? "Application" : "Registration",
        visibility: "Public",
        waiver: "",
        capacity: n + 6,
        sessions: dates.map((date) => ({
          date,
          time,
          minutes: i % 2 ? 90 : 60,
        })),
      },
    });
    const e = store.events[0];
    for (let j = 0; j < n; j++) {
      const key = people[(i * 8 + j) % people.length].id;
      const status = i === 4 && j > 9 ? "Pending" : "Confirmed";
      store.db
        .prepare(
          "insert into registrations(id,event,person,status) values(?,?,?,?)",
        )
        .run(uuid(), e.id, key, status);
      if (status === "Pending") continue;
      e.sessions.forEach((s, k) => {
        if (
          s.date > day() ||
          (s.date === day() && (i > 1 || (i === 1 && j >= 7)))
        )
          return;
        const present = (j + k + i) % 7 !== 0;
        store.db
          .prepare(
            "insert into visits(id,session,person,status,late,count) values(?,?,?,?,?,?)",
          )
          .run(
            uuid(),
            s.id,
            key,
            present ? "Present" : "Absent",
            +(present && j === 3),
            +(present && i === 5),
          );
      });
    }
  });
}
