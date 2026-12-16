import express from "express";
import { mkdirSync } from "node:fs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ZodError } from "zod";
import { Store } from "./store.ts";

const prod = process.argv.includes("--production");
const env = process.env,
  port = Number(env.PORT || 5173);
const demo = !prod && !env.ADMIN_PASSWORD;
if (
  !demo &&
  (!env.ADMIN_PASSWORD ||
    env.ADMIN_PASSWORD.length < 16 ||
    (env.FACILITATOR_PASSWORD && env.FACILITATOR_PASSWORD.length < 16))
)
  throw Error("Set strong staff passwords of at least 16 characters");
const dir = env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const store = new Store(dir + (demo ? "/demo.sqlite" : "/roster.sqlite"));
store.initialize(demo);
// A single process owns each install. Credential rotation invalidates sessions.
store.db.exec("DELETE FROM logins");
const app = express();
app.disable("x-powered-by");
if (env.TRUST_LOCAL_PROXY === "1") app.set("trust proxy", "loopback");
const hash = (s: string) => createHash("sha256").update(s).digest();
const attempts = new Map<string, number>();
setInterval(() => {
  attempts.clear();
  store.db.prepare("delete from logins where expires<?").run(Date.now());
}, 60000).unref();
app.use((req, res, next) => {
  res.set("Referrer-Policy", "no-referrer");
  res.set("X-Content-Type-Options", "nosniff");
  if (req.path !== "/embed") res.set("X-Frame-Options", "DENY");
  if (prod)
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors " +
        (req.path === "/embed" ? "*" : "'none'"),
    );
  next();
});
app.use("/api", express.json({ limit: "2mb" }), (req, res) => {
  res.set("Cache-Control", "no-store");
  const token = hash(
    req.headers.cookie?.match(/(?:^|; )roster=([a-f0-9]+)/)?.[1] || "",
  ).toString("hex");
  const role = demo
    ? "Admin"
    : store.all<{ user: string }>(
        "select user from logins where token=? and expires>?",
        token,
        Date.now(),
      )[0]?.user;
  const actor = demo ? "Maya Chen" : role;
  if (req.method === "GET") {
    if (req.path === "/public")
      return res.json(store.publicData(String(req.query.link || "")));
    if (!role) return res.status(401).json({ error: "Sign in" });
    if (req.path === "/staff") return res.json(store.staff(role, actor, demo));
    if (role === "Admin" && req.path === "/export")
      return res.attachment("roster.json").json({
        ...store.staff(role, actor, demo),
        history: store.all("select * from history"),
        config: store.all("select * from config"),
      });
    return res.sendStatus(404);
  }
  if (
    req.method !== "POST" ||
    req.get("X-Roster") !== "1" ||
    !req.is("application/json")
  )
    return res.sendStatus(403);
  if (["/login", "/signup"].includes(req.path)) {
    const key = req.path + req.ip;
    const n = (attempts.get(key) || 0) + 1;
    attempts.set(key, n);
    if (n > (req.path === "/login" ? 10 : 60))
      return res
        .status(429)
        .json({ error: "Please wait a minute before trying again." });
  }
  if (req.path === "/login") {
    const password = hash(String(req.body?.password));
    const user =
      env.ADMIN_PASSWORD && timingSafeEqual(password, hash(env.ADMIN_PASSWORD))
        ? "Admin"
        : env.FACILITATOR_PASSWORD &&
            timingSafeEqual(password, hash(env.FACILITATOR_PASSWORD))
          ? "Facilitator"
          : null;
    if (!user) return res.status(401).json({ error: "Incorrect password" });
    const value = randomBytes(32).toString("hex");
    store.db
      .prepare("insert into logins values(?,?,?)")
      .run(hash(value).toString("hex"), user, Date.now() + 43200000);
    return res
      .cookie("roster", value, {
        httpOnly: true,
        sameSite: "strict",
        secure: prod && env.LOCAL_HTTP !== "1",
        maxAge: 43200000,
      })
      .json({});
  }
  if (req.path === "/logout") {
    store.db.prepare("delete from logins where token=?").run(token);
    return res.clearCookie("roster").json({});
  }
  const signup = req.path === "/signup" && req.body?.type === "signup";
  if (!signup && !role) return res.status(401).json({ error: "Sign in" });
  if (!signup && req.path !== "/action") return res.sendStatus(403);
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
        allow: ["src", "public", "node_modules", "index.html"],
        deny: ["**/*.sqlite*", "**/.env*", "**/.git/**"],
      },
    },
  });
  app.use(vite.middlewares);
}
app.listen(port, prod ? env.HOST || "127.0.0.1" : "127.0.0.1", () =>
  console.log("Roster http://127.0.0.1:" + port),
);
