import express from "express";
import { mkdirSync, existsSync } from "node:fs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ZodError } from "zod";
import { Accounts, issue, cookie, digest } from "./accounts.ts";
import { Store } from "./store.ts";

const prod = process.argv.includes("--production");
const env = process.env,
  port = Number(env.PORT || 5173);
const secure = prod && env.LOCAL_HTTP !== "1";
if (
  (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length < 16) ||
  (env.FACILITATOR_PASSWORD && env.FACILITATOR_PASSWORD.length < 16)
)
  throw Error("Use at least 16 characters for staff passwords");
const dir = env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const accounts = new Accounts(dir);
const legacy = env.ADMIN_PASSWORD
  ? new Store(dir + "/roster.sqlite")
  : undefined;
legacy?.initialize(false);
legacy?.db.exec("DELETE FROM logins");
const demos = new Map<string, { store: Store; last: number }>();
function demoStore(key: string) {
  const existing = demos.get(key);
  if (existing) {
    existing.last = Date.now();
    return existing.store;
  }
  if (demos.size >= 30) {
    const first = [...demos].sort((a, b) => a[1].last - b[1].last)[0];
    first[1].store.db.close();
    demos.delete(first[0]);
  }
  const store = new Store(":memory:");
  store.initialize(true);
  demos.set(key, { store, last: Date.now() });
  return store;
}
const app = express();
app.disable("x-powered-by");
if (env.TRUST_LOCAL_PROXY === "1") app.set("trust proxy", "loopback");
const hash = (s: string) => createHash("sha256").update(s).digest();
const attempts = new Map<string, number>();
setInterval(() => {
  attempts.clear();
  legacy?.db.prepare("delete from logins where expires<?").run(Date.now());
  for (const [key, item] of demos)
    if (Date.now() - item.last > 3600000) {
      item.store.db.close();
      demos.delete(key);
    }
}, 60000).unref();
app.use((req, res, next) => {
  res.set("Referrer-Policy", "no-referrer");
  res.set("X-Content-Type-Options", "nosniff");
  const embed =
    /^(?:\/w\/[a-z0-9-]{1,64}|\/demo)?\/embed(?:\/[a-zA-Z0-9_-]+)?$/.test(
      req.path,
    );
  // The practice calendar depends on a same-site demo cookie.
  const demo = embed && req.path.startsWith("/demo/");
  if (!embed || demo) res.set("X-Frame-Options", demo ? "SAMEORIGIN" : "DENY");
  if (prod)
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors " +
        (demo ? "'self'" : embed ? "*" : "'none'"),
    );
  next();
});
app.use("/api", express.json({ limit: "2mb" }), async (req, res) => {
  res.set("Cache-Control", "no-store");
  const path = req.path;
  const endpoint = path.split("/").at(-1);
  if (req.method !== "GET") {
    if (
      req.method !== "POST" ||
      req.get("X-Roster") !== "1" ||
      !req.is("application/json")
    )
      return res.sendStatus(403);
    if (["login", "signup", "create", "signin"].includes(endpoint || "")) {
      const key = String(endpoint) + req.ip;
      const n = (attempts.get(key) || 0) + 1;
      attempts.set(key, n);
      if (n > (endpoint === "signup" ? 60 : 10))
        return res
          .status(429)
          .json({ error: "Please wait a minute before trying again." });
    }
    if (path === "/create" || path === "/signin") {
      try {
        return await accounts.authenticate(
          req.body,
          path === "/create",
          res,
          secure,
        );
      } catch (error) {
        return res.status(error instanceof ZodError ? 400 : 500).json({
          error:
            error instanceof ZodError
              ? "Check the required fields and use a password of at least 12 characters."
              : "Account unavailable. Please try again.",
        });
      }
    }
  }
  const workspace = path.match(/^\/w\/([a-z0-9-]{1,64})\/(\w+)$/)?.[1];
  const demo = /^\/demo\/\w+$/.test(path);
  if (!workspace && !demo && !/^\/\w+$/.test(path)) return res.sendStatus(404);
  const owner = workspace ? accounts.owner(workspace) : undefined;
  let store: Store;
  if (workspace) {
    if (!owner || !existsSync(accounts.file(workspace)))
      return res.status(404).json({ error: "Workspace not found" });
    store = new Store(accounts.file(workspace));
    res.once("close", () => store.db.close());
  } else if (demo) {
    const prior = req.headers.cookie?.match(
      /(?:^|; )roster_demo=([a-f0-9]{64})/,
    )?.[1];
    const key = prior || randomBytes(32).toString("hex");
    if (!prior) res.cookie("roster_demo", key, cookie(secure));
    store = demoStore(key);
  } else {
    if (!legacy) return res.status(404).json({ error: "Workspace not found" });
    store = legacy;
  }
  const token = digest(
    req.headers.cookie?.match(
      workspace
        ? /(?:^|; )roster_workspace=([a-f0-9]+)/
        : /(?:^|; )roster=([a-f0-9]+)/,
    )?.[1] || "",
  );
  const role = demo
    ? "Admin"
    : store.all<{ user: string }>(
        "select user from logins where token=? and expires>?",
        token,
        Date.now(),
      )[0]?.user;
  const actor = demo ? "Maya Chen" : owner?.name || role;
  if (req.method === "GET") {
    if (endpoint === "public")
      return res.json(store.publicData(String(req.query.link || "")));
    if (!role) return res.status(401).json({ error: "Sign in" });
    if (endpoint === "staff") return res.json(store.staff(role, actor, demo));
    if (role === "Admin" && endpoint === "export")
      return res.attachment("roster.json").json({
        ...store.staff(role, actor, demo),
        history: store.all("select * from history"),
        config: store.all("select * from config"),
      });
    return res.sendStatus(404);
  }
  if (endpoint === "login" && store === legacy) {
    const password = hash(String(req.body?.password));
    const user =
      env.ADMIN_PASSWORD && timingSafeEqual(password, hash(env.ADMIN_PASSWORD))
        ? "Admin"
        : env.FACILITATOR_PASSWORD &&
            timingSafeEqual(password, hash(env.FACILITATOR_PASSWORD))
          ? "Facilitator"
          : null;
    if (!user) return res.status(401).json({ error: "Incorrect password" });
    issue(store, res, user, secure);
    return res.json({});
  }
  if (endpoint === "logout") {
    store.db.prepare("delete from logins where token=?").run(token);
    return res
      .clearCookie(workspace ? "roster_workspace" : "roster", {
        path: workspace ? "/api/w/" + workspace : "/",
      })
      .json({});
  }
  const signup = endpoint === "signup" && req.body?.type === "signup";
  if (!signup && !role) return res.status(401).json({ error: "Sign in" });
  if (!signup && endpoint !== "action") return res.sendStatus(403);
  try {
    store.execute(
      req.body,
      signup ? "Public" : role,
      signup ? "Public signup" : actor,
    );
    return res.json({});
  } catch (error) {
    const message =
      error instanceof ZodError
        ? "Please check the form fields."
        : error instanceof Error && !("code" in error)
          ? error.message
          : "Could not save. Check for duplicate entries.";
    return res.status(400).json({ error: message });
  }
});
if (prod) {
  app.use(express.static("dist", { index: false }));
  app.get("/{*path}", (_, res) => res.sendFile("index.html", { root: "dist" }));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: {
      middlewareMode: true,
      fs: {
        allow: [
          "src",
          "public",
          "node_modules",
          "index.html",
          "launch-film/Roster.mp4",
          "launch-film/Roster.jpg",
        ],
        deny: ["**/*.sqlite*", "**/.env*", "**/.git/**"],
      },
    },
  });
  app.use(vite.middlewares);
}
app.listen(port, prod ? env.HOST || "127.0.0.1" : "127.0.0.1", () =>
  console.log("Roster http://127.0.0.1:" + port),
);
