import { z } from "zod";
export const label = z.string().trim().min(1).max(140);
export const id = z.string().regex(/^[a-z0-9-]{1,64}$/);
export const date = z.iso.date();
export const field = z.object({
  id,
  label,
  type: z.enum(["Text", "Number", "Date", "Choice", "Yes or no"]),
  options: z.string().max(600),
  required: z.boolean(),
  active: z.boolean(),
  internal: z.boolean().optional(),
  report: z.boolean(),
});
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const widgets = [
  "Highlights",
  "Schedule",
  "Calendar",
  "Recent activity",
] as const;
export const measuresList = [
  "Unique attendees",
  "Total visits",
  "Sessions held",
  "Contact hours",
  "Anonymous visits",
  "Late arrivals",
  "Repeat attendees",
  "Events attended",
  "Count",
] as const;
export const ranges = [
  "Today",
  "Last 7 days",
  "Last 30 days",
  "This month",
  "This year",
] as const;
export const settings = z.object({
  name: label,
  logo: z
    .string()
    .max(550000)
    .regex(/^(data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+)?$/),
  primary: color,
  secondary: color,
  font: z.enum([
    "DM Sans Variable",
    "Manrope Variable",
    "Lora",
    "Georgia",
    "system-ui",
  ]),
  style: z.enum(["Soft", "Square", "Round"]),
  layout: z.enum(["Cards", "List"]),
  welcome: label,
  description: z.string().max(600),
  person: label,
  people: label,
  programs: label,
  session: label,
  count: label,
  fields: z.array(field).max(40),
  experience: z.enum(["Professional", "Illustrated"]).default("Professional"),
  range: z.enum(ranges).default("Last 30 days"),
  metrics: z
    .array(z.number().int().min(0).max(8))
    .min(1)
    .max(4)
    .refine((values) => new Set(values).size === values.length)
    .default([0, 1, 2, 3]),
  widgets: z.array(z.enum(widgets)).max(4),
  kiosk: z.boolean(),
  household: z.boolean(),
  waitlist: z.boolean(),
});
export type Settings = z.infer<typeof settings>;
export const defaults: Settings = {
  name: "Common Ground",
  logo: "",
  primary: "#11644f",
  secondary: "#dff2e7",
  font: "DM Sans Variable",
  style: "Soft",
  layout: "Cards",
  welcome: "Find your next activity",
  description:
    "Join us for classes, workshops and neighborhood gatherings. All programs are free and open to our community.",
  person: "Participant",
  people: "People",
  programs: "Programs",
  session: "Session",
  count: "Meals",
  fields: [],
  widgets: [...widgets],
  experience: "Professional",
  range: "Last 30 days",
  metrics: [0, 1, 2, 3],
  kiosk: true,
  household: true,
  waitlist: true,
};
export const session = z.object({
  date,
  time: z.iso.time({ precision: -1 }),
  minutes: z.number().int().min(1).max(1440),
});
export const event = z.object({
  title: label,
  program: label,
  location: label,
  description: z.string().max(2000),
  art: z.enum(["art", "garden", "music", "reading", "food", "sport"]),
  capacity: z.number().int().min(1).max(100000),
  access: z.enum(["Registration", "Drop-in", "Application"]),
  visibility: z.enum(["Public", "Link only", "Private", "Draft"]),
  sessions: z.array(session).min(1).max(100),
  waiver: z.string().max(64),
});
export const person = z.object({
  name: label,
  email: z.union([z.email().max(254), z.literal("")]),
  guardian: z.string().trim().max(140),
  answers: z.record(id, z.string().max(500)),
});
export const states = [
  "Confirmed",
  "Pending",
  "Waitlisted",
  "Withdrawn",
  "Declined",
] as const;
export const marks = ["Present", "Absent", "Excused"] as const;
export type Person = z.infer<typeof person> & {
  primaryId?: string;
  id: string;
  created: string;
};
export type Activity = Omit<z.infer<typeof event>, "sessions"> & {
  id: string;
  sessions: (z.infer<typeof session> & { id: string })[];
};
export type Meeting = Activity["sessions"][number] & { event: Activity };
export type Registration = {
  id: string;
  event: string;
  person: string;
  status: (typeof states)[number];
  created: string;
};
export type Visit = {
  id: string;
  session: string;
  person: string | null;
  status: (typeof marks)[number];
  late: boolean;
  count: number;
  created: string;
};
export type Waiver = {
  id: string;
  title: string;
  body: string;
  version: number;
  required: number;
  created: string;
};
export type Signature = {
  id: string;
  person: string;
  waiver: string;
  version: number;
  signer: string;
  created: string;
  revoked: number;
};
export type Data = {
  revision?: number;
  settings: Settings;
  events: Activity[];
  people: Person[];
  registrations: Registration[];
  visits: Visit[];
  waivers: Waiver[];
  signatures: Signature[];
  history: { id: number; summary: string; created: string; actor: string }[];
  demo: boolean;
  role: string;
  user: string;
  canUndo: boolean;
};
export type PublicData = {
  settings: Settings;
  events: (Activity & { remaining: number })[];
  waivers: Waiver[];
};
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(s: string, n: number) {
  const d = new Date(s + "T12:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
export function meetings(events: Activity[]): Meeting[] {
  return events
    .flatMap((event) => event.sessions.map((s) => ({ ...s, event })))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
export function validSignature(
  data: Pick<Data, "waivers" | "signatures">,
  person: string,
  waiver: string,
) {
  if (!waiver) return true;
  const w = data.waivers.find((w) => w.id === waiver);
  const s = data.signatures.find(
    (s) => s.waiver === waiver && s.person === person,
  );
  return !!(w && s && !s.revoked && s.version >= w.required);
}
export function inScope(scope: {
  from: string;
  to: string;
  program?: string;
  place?: string;
  event?: string;
}) {
  return (m: Meeting) =>
    m.date >= scope.from &&
    m.date <= scope.to &&
    (!scope.program || scope.program === m.event.program) &&
    (!scope.place || scope.place === m.event.location) &&
    (!scope.event || scope.event === m.event.id);
}
export function report(
  data: Pick<Data, "events" | "visits" | "people">,
  filter: (m: Meeting) => boolean,
) {
  const sessions = meetings(data.events).filter(filter);
  const index = new Map(sessions.map((s) => [s.id, s]));
  const records = data.visits.filter((v) => index.has(v.session));
  // Linking affects aggregates only. Never rewrite original registrations or signatures.
  const identities = new Map(
    data.people.map((p) => [p.id, p.primaryId || p.id]),
  );
  const visited = new Set<string>();
  const rows = records
    .filter((r) => r.status === "Present")
    .map((v) => ({
      ...v,
      meeting: index.get(v.session)!,
      person: v.person ? identities.get(v.person) || v.person : null,
    }))
    .filter((r) => {
      if (!r.person) return true;
      const key = r.session + ":" + r.person;
      if (visited.has(key)) return false;
      visited.add(key);
      return true;
    });
  const counts = new Map<string, number>();
  for (const r of rows)
    if (r.person) counts.set(r.person, (counts.get(r.person) || 0) + 1);
  const distinct = (key: (r: (typeof rows)[number]) => string) => {
    const seen = new Set<string>();
    return rows.filter((r) => {
      const k = key(r);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const unique = distinct((r) => r.person || "").filter((r) => r.person);
  const repeat = unique.filter((u) => counts.get(u.person!)! > 1);
  return {
    rows,
    records,
    sessions,
    measures: [
      {
        label: "Unique attendees",
        definition:
          "Each identified person once, across all selected sessions.",
        rows: unique,
        value: unique.length,
      },
      {
        label: "Total visits",
        definition:
          "All present visits, including walk-ins and anonymous visits.",
        rows,
        value: rows.length,
      },
      {
        label: "Sessions held",
        definition: "Sessions with at least one present visit.",
        rows: distinct((r) => r.session),
        value: new Set(rows.map((r) => r.session)).size,
      },
      {
        label: "Contact hours",
        definition: "Session length multiplied by visits, in hours.",
        rows,
        value:
          Math.round(rows.reduce((n, r) => n + r.meeting.minutes, 0) / 6) / 10,
      },
      {
        label: "Anonymous visits",
        definition: "Visits with no person attached.",
        rows: rows.filter((r) => !r.person),
        value: rows.filter((r) => !r.person).length,
      },
      {
        label: "Late arrivals",
        definition: "Present visits marked late.",
        rows: rows.filter((r) => r.late),
        value: rows.filter((r) => r.late).length,
      },
      {
        label: "Repeat attendees",
        definition: "Known people present at two or more sessions.",
        rows: repeat,
        value: repeat.length,
      },
      {
        label: "Events attended",
        definition: "Distinct events with attendance.",
        rows: distinct((r) => r.meeting.event.id),
        value: new Set(rows.map((r) => r.meeting.event.id)).size,
      },
      {
        label: "Count",
        definition: "Additional units recorded at present visits.",
        rows: rows.filter((r) => r.count > 0),
        value: rows.reduce((n, r) => n + r.count, 0),
      },
    ],
  };
}

export function rangeStart(range: Settings["range"], today = day()) {
  switch (range) {
    case "Today":
      return today;
    case "Last 7 days":
      return shift(today, -6);
    case "This month":
      return today.slice(0, 7) + "-01";
    case "This year":
      return today.slice(0, 4) + "-01-01";
    default:
      return shift(today, -29);
  }
}
