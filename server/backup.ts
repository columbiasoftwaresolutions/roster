import { DatabaseSync } from "node:sqlite";
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// VACUUM INTO takes a consistent snapshot even while the app uses WAL.
// Always restore to a fresh directory so stale WAL files cannot be replayed.
export function snapshot(source: string, destination: string) {
  if (!existsSync(source)) throw Error("Database not found");
  if (["", "-wal", "-shm"].some((s) => existsSync(destination + s)))
    throw Error("Choose a fresh destination");
  const src = new DatabaseSync(source, { readOnly: true });
  try {
    src.prepare("SELECT 1 FROM config").get();
    src.prepare("VACUUM INTO ?").run(destination);
  } finally {
    src.close();
  }
  chmodSync(destination, 0o600);
  const check = new DatabaseSync(destination);
  try {
    check.exec("DELETE FROM logins");
    if (
      check.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok" ||
      check.prepare("PRAGMA foreign_key_check").get()
    )
      throw Error("Snapshot failed verification");
  } finally {
    check.close();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const [mode, file] = process.argv.slice(2);
  if (!file || !["backup", "restore"].includes(mode))
    throw Error("Use backup or restore followed by a snapshot path");
  const dir = process.env.DATA_DIR || "data";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = resolve(dir, "roster.sqlite");
  process.umask(0o077);
  if (mode === "backup") snapshot(db, file);
  else snapshot(file, db);
  console.log("Verified", mode, mode === "backup" ? file : db);
}
