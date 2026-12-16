import { DatabaseSync } from "node:sqlite";
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// VACUUM INTO takes a consistent snapshot even while the app uses WAL.
// Always restore to a fresh directory so stale WAL files cannot be replayed.
export function snapshot(
  source: string,
  destination: string,
  directory = false,
) {
  if (!existsSync(source)) throw Error("Database not found");
  if (["", "-wal", "-shm"].some((s) => existsSync(destination + s)))
    throw Error("Choose a fresh destination");
  const src = new DatabaseSync(source, { readOnly: true });
  try {
    src
      .prepare(directory ? "SELECT 1 FROM owners" : "SELECT 1 FROM config")
      .get();
    src.prepare("VACUUM INTO ?").run(destination);
  } finally {
    src.close();
  }
  chmodSync(destination, 0o600);
  const check = new DatabaseSync(destination);
  try {
    if (!directory) check.exec("DELETE FROM logins");
    if (
      check.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok" ||
      check.prepare("PRAGMA foreign_key_check").get()
    )
      throw Error("Snapshot failed verification");
  } finally {
    check.close();
  }
}

// Copy the account index first so an account created during backup cannot point
// to a missing file. Files are consistent individually, not one global instant.
export function snapshotSite(source: string, destination: string) {
  if (existsSync(destination))
    throw Error("Choose a fresh destination directory");
  if (!existsSync(resolve(source, "owners.sqlite")))
    throw Error("Missing account directory");
  mkdirSync(destination, { mode: 0o700, recursive: true });
  const registry = resolve(destination, "owners.sqlite");
  snapshot(resolve(source, "owners.sqlite"), registry, true);
  const index = new DatabaseSync(registry, { readOnly: true });
  try {
    const slugs = index.prepare("SELECT slug FROM owners").all();
    for (const { slug } of slugs) {
      if (typeof slug !== "string" || !/^[a-z0-9-]+-[a-f0-9]{10}$/.test(slug))
        throw Error("Invalid workspace directory");
      snapshot(
        resolve(source, slug + ".sqlite"),
        resolve(destination, slug + ".sqlite"),
      );
    }
  } finally {
    index.close();
  }
  if (existsSync(resolve(source, "roster.sqlite")))
    snapshot(
      resolve(source, "roster.sqlite"),
      resolve(destination, "roster.sqlite"),
    );
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const [mode, file] = process.argv.slice(2);
  if (!file || !["backup", "restore"].includes(mode))
    throw Error("Use backup or restore followed by a snapshot path");
  const dir = process.env.DATA_DIR || "data";

  const db = resolve(dir, "roster.sqlite");
  process.umask(0o077);
  if (file.endsWith(".sqlite")) {
    // Retain compatibility with single-workspace snapshots.
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (mode === "backup") snapshot(db, file);
    else snapshot(file, db);
  } else if (mode === "backup") snapshotSite(dir, file);
  else snapshotSite(file, dir);
  console.log("Verified", mode, mode === "backup" ? file : dir);
}
