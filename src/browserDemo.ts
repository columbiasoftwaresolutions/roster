// Only the GitHub Pages build imports this module. It never contacts a Roster API.
import initSqlJs, { type Database } from "sql.js";
import wasm from "sql.js/dist/sql-wasm-browser.wasm?url";
import { get, set, del } from "idb-keyval";
import { Workspace, type Database as Driver } from "../server/workspace.ts";
import { settings } from "./model.ts";

const engine = initSqlJs({ locateFile: () => wasm });
const lifetime = 60 * 60 * 1000;
type Snapshot = { bytes: Uint8Array; expires: number };

function driver(db: Database): Driver {
  return {
    exec(sql) {
      db.exec(sql);
    },
    prepare(sql) {
      const query: ReturnType<Driver["prepare"]>["all"] = (...params) => {
        const stmt = db.prepare(sql);
        try {
          stmt.bind(params);
          const rows = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          return rows;
        } finally {
          stmt.free();
        }
      };
      return {
        all: query,
        get: (...params) => query(...params)[0],
        run(...params) {
          db.run(sql, params);
          return { changes: db.getRowsModified() };
        },
      };
    },
  };
}

export async function localApi(base: string, path: string, body: unknown) {
  const create = path === "create";
  const custom = create || base === "/w/preview";
  const key = custom ? "roster:preview" : "roster:sample";
  const SQL = await engine;
  // A public signup in another tab must not overwrite a staff update.
  return navigator.locks.request(key, async () => {
    if (path === "reset") {
      await del(key);
      return {};
    }
    const saved = await get<Snapshot>(key);
    const current =
      saved && saved.expires > Date.now() ? saved.bytes : undefined;
    if (saved && !current) await del(key);
    if (
      create &&
      current &&
      !confirm("Replace your previous practice workspace in this browser?")
    )
      throw Error("Your previous workspace is unchanged.");
    if (custom && !create && !current)
      throw Error(
        "This preview has expired. Start a new workspace from the home page.",
      );
    const db = new SQL.Database(create ? undefined : current);
    try {
      db.exec("PRAGMA foreign_keys=ON");
      const store = new Workspace(driver(db));
      if (!current || create)
        store.initialize(
          !custom,
          create
            ? settings.parse((body as { workspace: unknown }).workspace)
            : undefined,
        );
      const staff = () => store.staff("Admin", "Maya Chen", true);
      function handle() {
        if (create) return { slug: "preview" };
        if (path === "staff") return staff();
        if (path === "export")
          return {
            ...staff(),
            history: store.all("select * from history"),
            config: store.all("select * from config"),
          };
        if (path.startsWith("public?"))
          return store.publicData(
            new URLSearchParams(path.slice(7)).get("link") || "",
          );
        if (path === "action" || path === "signup") {
          const signup = path === "signup";
          store.execute(
            body,
            signup ? "Public" : "Admin",
            signup ? "Public signup" : "Maya Chen",
          );
          return {};
        }
        throw Error("This action needs a self-hosted installation.");
      }
      const result = handle();
      await set(key, { bytes: db.export(), expires: Date.now() + lifetime });
      return result;
    } finally {
      db.close();
    }
  });
}
