import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  X,
  Check,
  Copy,
  Sun,
  Flower2,
  Sprout,
  Music,
  BookOpen,
  Apple,
  AlertTriangle,
} from "lucide-react";
import {
  day,
  type Settings,
  type Data,
  type Person,
  type Activity,
  type Waiver,
} from "./model.ts";
import type { Command } from "../server/store.ts";
export const Context = createContext<{
  data: Data;
  go: (path: string) => void;
  save: (c: Command, message?: string) => Promise<boolean>;
  modal: (content: React.ReactNode) => void;
  toast: (s: string) => void;
  refresh: () => Promise<void>;
}>(null!);
export const useApp = () => useContext(Context);
export const fmt = (
  date: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  },
) => new Date(date + "T12:00").toLocaleDateString("en-US", options);
export const time = (s: string) =>
  new Date("2020-01-01T" + s).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
// Static project pages have no server-side fallback for nested routes.
export const browserDemo = import.meta.env.MODE === "pages";
export function sitePath(path: string) {
  if (!browserDemo) return path;
  const root = import.meta.env.BASE_URL;
  return path === "/" ? root : root + "?page=" + path.replace("?", "&");
}
function pathname() {
  return browserDemo
    ? new URLSearchParams(location.search).get("page") || "/"
    : location.pathname;
}
export const base =
  pathname().match(/^\/(?:w\/[a-z0-9-]+|demo|app)(?=\/|$)/)?.[0] || "";
export const workspacePath = () => pathname().slice(base.length) || "/";
export const apiBase = "/api" + (base === "/app" ? "" : base);
const publicBase = base === "/app" ? "" : base;
export const publicPath = sitePath(publicBase + "/join");
export const embedPath = sitePath(publicBase + "/embed");
export async function api(path: string, body?: unknown, global = false) {
  if (import.meta.env.MODE === "pages") {
    const { localApi } = await import("./browserDemo.ts");
    return localApi(base, path, body);
  }
  const r = await fetch(
    (global ? "/api" : apiBase) + "/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Roster": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!r.ok)
    throw Object.assign(
      Error(
        (await r.json().catch(() => null))?.error || "Could not save changes",
      ),
      { status: r.status },
    );
  return r.json();
}
export function ink(bg: string) {
  const [r, g, b] = bg
    .slice(1)
    .match(/../g)!
    .map((s) => parseInt(s, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000" : "#fff";
}
export function theme(s: Settings) {
  return {
    "--brand": s.primary,
    "--wash": s.secondary,
    "--on": ink(s.primary),
    "--ink": ink(s.secondary),
    "--radius": { Soft: 16, Square: 4, Round: 25 }[s.style] + "px",
    fontFamily: s.font + ", sans-serif",
  } as React.CSSProperties;
}
export function Logo({ s }: { s: Settings }) {
  return (
    <div className="logo">
      {s.logo ? (
        <img src={s.logo} alt="" />
      ) : (
        <svg viewBox="0 0 40 40" width="35" height="35">
          {[0, 90, 180, 270].map((a) => (
            <path
              key={a}
              fill="var(--brand)"
              transform={"rotate(" + a + " 20 20)"}
              d="M19 19C7 19 1 13 2 2c11-1 17 5 17 17"
            />
          ))}
        </svg>
      )}
      <span>{s.name}</span>
    </div>
  );
}
const arts = {
  sport: Sun,
  art: Flower2,
  garden: Sprout,
  music: Music,
  reading: BookOpen,
  food: Apple,
};
export function Art({ event }: { event: Activity }) {
  const Icon = arts[event.art];
  return (
    <div className={"art " + event.art}>
      <Icon size={24} />
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className={"avatar " + Object.keys(arts)[name.charCodeAt(0) % 6]}>
      {name
        .split(" ")
        .map((x) => x[0])
        .slice(0, 2)}
    </span>
  );
}
export function Dialog({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <button
          type="button"
          aria-label="Close"
          className="close icon"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}
export function CopyButton({
  value,
  label = "Copy link",
}: {
  value: string;
  label?: string;
}) {
  const [copied, set] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set(true);
          setTimeout(() => set(false), 1800);
        } catch {
          prompt("Copy this text", value);
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : label}
    </button>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Title({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row wrap">{children}</div>
    </header>
  );
}
export function Confirm({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action: () => void;
}) {
  const { modal } = useApp();
  return (
    <>
      <h2>{title}</h2>
      <p>{detail}</p>
      <button
        className="primary"
        onClick={() => {
          modal(null);
          action();
        }}
      >
        Confirm
      </button>
    </>
  );
}
export const blank = { name: "", email: "", answers: {}, guardian: "" };
export type Profile = Omit<Person, "id" | "created">;
export function Fields({
  s,
  p,
  update,
  signup = false,
}: {
  s: Settings;
  p: Profile;
  update: (p: Profile) => void;
  signup?: boolean;
}) {
  return (
    <>
      <label>
        {s.person} name
        <input
          required
          maxLength={140}
          value={p.name}
          onChange={(e) => update({ ...p, name: e.target.value })}
        />
      </label>
      {s.household && (
        <label>
          Parent or guardian (for children, use the signer’s full name)
          <input
            value={p.guardian}
            onChange={(e) => update({ ...p, guardian: e.target.value })}
          />
        </label>
      )}
      <label>
        {p.guardian ? "Guardian email" : "Email"}
        {!signup && " (optional)"}
        <input
          type="email"
          required={signup}
          value={p.email}
          onChange={(e) => update({ ...p, email: e.target.value })}
        />
      </label>
      {s.fields
        .filter((f) => f.active && (!signup || !f.internal))
        .map((f) => {
          const props = {
            required: signup && f.required,
            value: p.answers[f.id] || "",
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
            ) =>
              update({
                ...p,
                answers: { ...p.answers, [f.id]: e.target.value },
              }),
          };
          return (
            <label key={f.id}>
              {f.label}
              {!f.required && " (optional)"}
              {["Choice", "Yes or no"].includes(f.type) ? (
                <select {...props}>
                  <option value="">Select…</option>
                  {(f.type === "Choice"
                    ? f.options.split(",")
                    : ["Yes", "No"]
                  ).map((o) => (
                    <option key={o}>{o.trim()}</option>
                  ))}
                </select>
              ) : (
                <input {...props} type={f.type.toLowerCase()} />
              )}
            </label>
          );
        })}
    </>
  );
}
export function ConsentFields({ w }: { w: Waiver }) {
  return (
    <fieldset>
      <legend>
        {w.title} · v{w.version}
      </legend>
      <p className="pre">{w.body}</p>
      <label className="row">
        <input required type="checkbox" />I have read and agree to the terms
        above.
      </label>
      <label>
        Full name of person signing
        <input name="signer" required maxLength={140} />
      </label>
    </fieldset>
  );
}
export function Failure({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="warning">
      <AlertTriangle />
      {error}
    </p>
  ) : null;
}
export function nextSession(e: Activity) {
  return [...e.sessions]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .find((s) => s.date >= day());
}
