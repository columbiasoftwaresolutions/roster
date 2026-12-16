import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  ClipboardCheck,
  ChartNoAxesColumn,
  FileCheck2,
  Palette,
  Globe,
  Settings as Gear,
  Menu,
  Search,
  ArrowUpRight,
  LogOut,
  Check,
  Undo2,
  Plus,
  Minus,
  X,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "@fontsource/lora/400.css";
import "@fontsource/lora/700.css";
import "./style.css";
import {
  Context,
  base,
  workspacePath,
  apiBase,
  sitePath,
  browserDemo,
  publicPath,
  Dialog,
  useApp,
  Title,
  Avatar,
  Logo,
  theme,
  api,
  Failure,
} from "./ui.tsx";
import { Home } from "./Home.tsx";
import { People, Consent } from "./People.tsx";
import { Programs, CheckIn } from "./Programs.tsx";
import { Reports } from "./Reports.tsx";
import { Customize, Share } from "./Customize.tsx";
import { Public } from "./Public.tsx";
import { meetings, type Data } from "./model.ts";
import type { Command } from "../server/store.ts";

function Settings() {
  const { data } = useApp();
  return (
    <>
      <Title title="Settings" />
      <div className="panel stack">
        <h2>Data and access</h2>
        <p>
          {data.demo
            ? "This local demo uses fictional data and opens without a password. Do not enter real information."
            : base.startsWith("/w/")
              ? "Your account is the only administrator of this workspace. Keep your sign-in private. Only share your public page link with participants."
              : "Admins manage the workspace. Facilitators can record attendance and see roster names. Set staff passwords on the server."}
        </p>
        {browserDemo ? (
          <div className="row wrap">
            <button
              onClick={async () => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(await api("export"))], {
                    type: "application/json",
                  }),
                );
                a.download = "roster.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Download workspace data
            </button>
            <button
              onClick={async () => {
                if (confirm("Clear this practice workspace in this browser?")) {
                  await api("reset");
                  location.assign(sitePath("/"));
                }
              }}
            >
              Clear practice data
            </button>
          </div>
        ) : (
          <a className="button" href={apiBase + "/export"} download>
            Download workspace data
          </a>
        )}
        <small>
          Includes private answers and signature records. Store securely.
        </small>
      </div>
      <div className="panel list">
        <h2>Activity log</h2>
        {data.history.map((h) => (
          <div className="line" key={h.id}>
            <span className="grow">
              {h.summary}
              <small>{h.actor}</small>
            </span>
            <small>{h.created} UTC</small>
          </div>
        ))}
      </div>
    </>
  );
}
function Find() {
  const { data, go } = useApp(),
    [q, set] = useState("");
  return (
    <>
      <h2>Search workspace</h2>
      <input
        autoFocus
        placeholder="Search people or events"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {[
        ...data.events.map((e) => ({
          label: e.title,
          url: "/programs/" + e.id,
        })),
        ...(data.role === "Admin"
          ? data.people.map((p) => ({
              label: p.name,
              url: "/people?id=" + p.id,
            }))
          : []),
      ]
        .filter((x) => x.label.toLowerCase().includes(q.toLowerCase()))
        .slice(0, 12)
        .map((x) => (
          <button
            key={x.url + x.label}
            className="line"
            onClick={() => go(x.url)}
          >
            {x.label}
          </button>
        ))}
    </>
  );
}
type Entry = {
  request: string;
  session: string;
  count: number;
  at: number;
  failed?: string;
};
function Counter({ id }: { id: string }) {
  const { data, refresh, go } = useApp(),
    m = meetings(data.events).find((m) => m.id === id);
  const [count, set] = useState(0),
    [pending, update] = useState<Entry[]>([]),
    [offline, status] = useState(false);
  const key = "roster-queue-" + id,
    read = (): Entry[] => JSON.parse(localStorage.getItem(key) || "[]");
  function write(items: Entry[]) {
    localStorage.setItem(key, JSON.stringify(items));
    update(items);
  }
  useEffect(() => {
    let active = true,
      running = false,
      ticks = 0;
    async function sync() {
      if (!active || running) return;
      running = true;
      try {
        const items = read();
        update(items);
        const ready = items.filter(
          (x) => !x.failed && x.at + 5000 <= Date.now(),
        );
        for (const item of ready) {
          try {
            await api("action", {
              type: "visit",
              ...item,
              person: null,
              status: "Present",
              late: false,
            });
            write(read().filter((x) => x.request !== item.request));
          } catch (error) {
            const code = (error as { status?: number }).status;
            if (code === 401) {
              await refresh();
              return;
            }
            if (!code || code >= 500 || code === 429) throw error;
            write(
              read().map((x) =>
                x.request === item.request
                  ? { ...x, failed: (error as Error).message }
                  : x,
              ),
            );
          }
        }
        if (ready.length || ticks++ % 30 === 0) await refresh();
        status(false);
      } catch {
        status(true);
      } finally {
        running = false;
      }
    }
    sync();
    const interval = setInterval(sync, 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [id]);
  if (!m || (!data.settings.kiosk && !pending.length))
    return <p>Counter unavailable</p>;
  const visits = data.visits.filter(
    (v) => v.session === id && v.status === "Present",
  ).length;
  const last = pending.at(-1);
  return (
    <div className="panel counter stack">
      <h2>{m.event.title}</h2>
      <p>
        Staff guest counter · {visits} present · {pending.length} waiting to
        sync
      </p>
      {m.event.waiver && (
        <p className="warning">
          Anonymous visits cannot verify consent. Check the agreement
          separately.
        </p>
      )}
      <h3>{data.settings.count}</h3>
      <div className="row">
        <button
          aria-label="Decrease"
          onClick={() => set(Math.max(0, count - 1))}
        >
          <Minus />
        </button>
        <h1>{count}</h1>
        <button
          aria-label="Increase"
          onClick={() => set(Math.min(100000, count + 1))}
        >
          <Plus />
        </button>
      </div>
      <button
        className="primary"
        onClick={() => {
          try {
            write([
              ...read(),
              {
                session: id,
                request: crypto.randomUUID(),
                at: Date.now(),
                count,
              },
            ]);
            set(0);
          } catch {
            alert("Storage is full or unavailable. Guest was not recorded.");
          }
        }}
      >
        <Check />
        Check in guest
      </button>
      {last && Date.now() < last.at + 5000 && (
        <button
          onClick={() =>
            write(read().filter((x) => x.request !== last.request))
          }
        >
          <Undo2 />
          Undo last guest
        </button>
      )}
      {pending
        .filter((x) => x.failed)
        .map((x) => (
          <div key={x.request} className="stack">
            <p role="alert">
              Unsent guest · {x.count} {data.settings.count} · {x.failed}
            </p>
            <button
              onClick={() =>
                write(
                  read().map((y) =>
                    y.request === x.request ? { ...y, failed: undefined } : y,
                  ),
                )
              }
            >
              Retry
            </button>
            <button
              onClick={() => {
                if (confirm("Discard this unsent check-in?"))
                  write(read().filter((y) => y.request !== x.request));
              }}
            >
              Discard
            </button>
          </div>
        ))}
      {offline && (
        <p>Waiting to reconnect. This counter retries automatically.</p>
      )}
      <button onClick={() => go("/check-in/" + id)}>Back to roster</button>
    </div>
  );
}
function Workspace({ path }: { path: string }) {
  const { data, go, modal } = useApp(),
    s = data.settings;
  const [, page, id] = path.split("?")[0].split("/");
  const [open, show] = useState(false),
    admin = data.role === "Admin";
  const nav = [
    { label: "Overview", path: "", icon: LayoutDashboard, page: <Home /> },
    {
      label: s.programs,
      path: "programs",
      icon: CalendarDays,
      page: <Programs id={id} />,
    },
    {
      label: s.people,
      path: "people",
      icon: Users,
      page: <People key={path} />,
      admin: true,
    },
    {
      label: "Check-in",
      path: "check-in",
      icon: ClipboardCheck,
      page: <CheckIn key={id} id={id} />,
    },
    {
      label: "Reports",
      path: "reports",
      icon: ChartNoAxesColumn,
      page: <Reports id={id} />,
      admin: true,
    },
    {
      label: "Consent",
      path: "consent",
      icon: FileCheck2,
      page: <Consent />,
      admin: true,
    },
    {
      label: "Customize",
      path: "customize",
      icon: Palette,
      page: <Customize />,
      admin: true,
    },
    {
      label: "Share & embed",
      path: "share",
      icon: Globe,
      page: <Share />,
      admin: true,
    },
    {
      label: "Settings",
      path: "settings",
      icon: Gear,
      page: <Settings />,
      admin: true,
    },
  ].filter((n) => admin || !n.admin);
  const current = nav.find((n) => n.path === page) || nav[0];
  useEffect(() => {
    show(false);
    document.title = current.label + " · " + s.name;
  }, [path, s.name]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        modal(<Find />);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div className={"app " + (open ? "open" : "")}>
      {open && <div className="scrim" onClick={() => show(false)} />}
      <aside>
        <div className="between">
          <Logo s={s} />
          <button
            className="mobile icon"
            aria-label="Close menu"
            onClick={() => show(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {nav.map((n, i) => (
            <React.Fragment key={n.path}>
              {i === 0 && <h4>Workspace</h4>}
              {n.path === "customize" && <h4>Organization</h4>}
              <button
                className={current === n ? "active" : ""}
                aria-current={current === n ? "page" : undefined}
                onClick={() => go("/" + n.path)}
              >
                <n.icon />
                {n.label}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <div className="bottom">
          {data.demo && (
            <div className="demo">
              <i />
              {browserDemo ? (
                <a href={sitePath("/")}>Roster demo ↗</a>
              ) : (
                "Demo workspace"
              )}
              <small>Fictional data only</small>
              <a
                href={sitePath("/start")}
                className="button"
                style={{ marginTop: 10 }}
              >
                Create workspace <ArrowUpRight />
              </a>
            </div>
          )}
          <div className="row">
            <Avatar name={data.user} />
            <div className="grow">
              <b>{data.user}</b>
              <small>{data.role}</small>
            </div>
            {!data.demo && (
              <button
                className="icon"
                aria-label="Log out"
                onClick={async () => {
                  if (
                    Object.keys(localStorage).some(
                      (k) =>
                        k.startsWith("roster-queue-") &&
                        localStorage.getItem(k) !== "[]",
                    ) &&
                    !confirm(
                      "Unsent anonymous check-ins will stay on this device until this counter is reopened. Sign out?",
                    )
                  )
                    return;
                  await api("logout", {});
                  location.assign("/");
                }}
              >
                <LogOut />
              </button>
            )}
          </div>
        </div>
      </aside>
      <div className="body">
        <div className="top">
          <button
            className="icon mobile"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => show(true)}
          >
            <Menu />
          </button>
          <b className="grow">{current.label}</b>
          <button
            aria-label="Search"
            className="search"
            onClick={() => modal(<Find />)}
          >
            <Search />
            <span>Search</span>
            <kbd>⌘ K</kbd>
          </button>
          <span className="separator" />
          <a href={publicPath} target="_blank" className="publicLink">
            Public page <ArrowUpRight />
          </a>
        </div>
        <main>
          {page === "counter" ? <Counter key={id} id={id} /> : current.page}
        </main>
      </div>
    </div>
  );
}
function App() {
  const [data, set] = useState<Data>(),
    [error, fail] = useState(""),
    [path, route] = useState(workspacePath() + location.search),
    [content, modal] = useState<React.ReactNode>(null),
    [message, toast] = useState("");
  const latest = useRef(0);
  async function refresh() {
    const n = ++latest.current;
    try {
      const d = await api("staff");
      if (n === latest.current) {
        set(d);
        fail("");
      }
    } catch (err) {
      if ((err as Error).message === "Sign in") set(undefined);
      throw err;
    }
  }
  function go(path: string) {
    if (
      document.querySelector('form[data-unsaved="true"]') &&
      !path.startsWith("/customize") &&
      !confirm("Discard unpublished changes and leave Customize?")
    )
      return;
    history.pushState({}, "", sitePath(base + path));
    route(path);
    modal(null);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    refresh().catch((e) => fail(e.message));
    window.onpopstate = () => {
      route(workspacePath() + location.search);
      modal(null);
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => toast(""), 4200);
    return () => clearTimeout(timer);
  }, [message]);
  async function save(c: Command, ok?: string) {
    try {
      await api("action", c);
      await refresh();
      if (ok) toast(ok);
      return true;
    } catch (err) {
      toast((err as Error).message);
      return false;
    }
  }
  if (!data && browserDemo)
    return (
      <div className="panel login" role="status">
        {error || "Opening your practice workspace…"}
        <a href={sitePath("/")}>Return home</a>
      </div>
    );
  if (!data && error && base.startsWith("/w/"))
    return error === "Sign in" ? (
      <Start signin />
    ) : (
      <div className="panel login">
        <Failure error={error} />
        <a href="/">Return home</a>
      </div>
    );
  if (!data)
    return error ? (
      <form
        className="panel login"
        onSubmit={async (e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get("password");
          try {
            await api("login", { password });
            await refresh();
          } catch (err) {
            fail((err as Error).message);
          }
        }}
      >
        <h1>Staff sign in</h1>
        <label>
          Password
          <input required type="password" name="password" />
        </label>
        <Failure error={error === "Sign in" ? "" : error} />
        <button className="primary">Sign in</button>
        <a href={publicPath}>Public events →</a>
      </form>
    ) : null;
  const notice = message && (
    <div role="status" className="toast">
      {message}
      <button className="icon" onClick={() => toast("")}>
        <X />
      </button>
    </div>
  );
  return (
    <Context.Provider value={{ data, go, save, modal, toast, refresh }}>
      <div
        className={
          data.settings.experience === "Illustrated"
            ? "illustrated"
            : "professional"
        }
        style={theme(data.settings)}
      >
        <Workspace path={path} />
        {content ? (
          <Dialog close={() => modal(null)}>
            {content}
            {notice}
          </Dialog>
        ) : (
          notice
        )}
      </div>
    </Context.Provider>
  );
}
import { Landing, Start } from "./Landing.tsx";
const [, root, link] = workspacePath().split("/");
createRoot(document.getElementById("root")!).render(
  window.self !== window.top && root !== "embed" ? (
    <a target="_blank" rel="noopener" href={location.href}>
      Open Roster in a new tab
    </a>
  ) : !base && root === "" ? (
    <Landing />
  ) : !base && ["start", "signin"].includes(root) ? (
    <Start signin={!browserDemo && root === "signin"} />
  ) : root === "join" || root === "embed" ? (
    <Public link={link} embed={root === "embed"} />
  ) : (
    <App />
  ),
);
