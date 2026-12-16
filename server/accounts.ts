import { DatabaseSync } from "node:sqlite";
import { existsSync, rmSync } from "node:fs";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { z } from "zod";
import { defaults, settings, label } from "../src/model.ts";
import { Store } from "./store.ts";
import type { Response } from "express";

const credential = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(12).max(256),
});
const signup = credential.extend({
  name: label,
  workspace: settings.pick({
    name: true,
    primary: true,
    secondary: true,
    person: true,
    people: true,
    session: true,
    kiosk: true,
    household: true,
    waitlist: true,
    font: true,
    style: true,
    experience: true,
    metrics: true,
    range: true,
    logo: true,
  }),
});
type Owner = {
  email: string;
  name: string;
  slug: string;
  salt: string;
  verifier: Buffer;
};
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (e, key) => (e ? reject(e) : resolve(key)),
    ),
  );
const random = () => randomBytes(32).toString("hex");
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const cookie = (secure: boolean) => ({
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  maxAge: 43200000,
  path: "/",
});
export function issue(
  store: Store,
  res: Response,
  user: string,
  secure: boolean,
  slug?: string,
) {
  store.db.prepare("DELETE FROM logins WHERE expires<=?").run(Date.now());
  const token = random();
  store.db
    .prepare("insert into logins values(?,?,?)")
    .run(digest(token), user, Date.now() + 43200000);
  res.cookie(slug ? "roster_workspace" : "roster", token, {
    ...cookie(secure),
    path: slug ? "/api/w/" + slug : "/",
  });
}
export class Accounts {
  directory: string;
  db: DatabaseSync;
  constructor(dir: string) {
    this.directory = dir;
    this.db = new DatabaseSync(dir + "/owners.sqlite");
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS owners(email TEXT PRIMARY KEY,name TEXT,slug TEXT UNIQUE,salt TEXT,verifier BLOB)",
    );
  }
  file(slug: string) {
    return this.directory + "/" + slug + ".sqlite";
  }
  owner(slug: string) {
    return this.db.prepare("select name from owners where slug=?").get(slug) as
      { name: string } | undefined;
  }
  async authenticate(
    body: unknown,
    create: boolean,
    res: Response,
    secure: boolean,
  ) {
    const onboarding = create ? signup.parse(body) : undefined;
    const input = onboarding ?? credential.parse(body);
    const current = this.db
      .prepare("select * from owners where email=?")
      .get(input.email) as Owner | undefined;
    const salt = current?.salt || random();
    const verifier = await derive(input.password, salt);
    let slug: string;
    if (onboarding) {
      // The KDF yields to other requests, so recheck inside this synchronous section.
      if (
        this.db.prepare("select 1 from owners where email=?").get(input.email)
      )
        return res.status(409).json({
          error: "An account already uses this email. Sign in instead.",
        });
      const prefix =
        onboarding.workspace.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 35)
          .replace(/^-|-$/g, "") || "community";
      slug = prefix + "-" + random().slice(0, 10);
      if (existsSync(this.file(slug))) throw Error("Workspace collision");
      const store = new Store(this.file(slug));
      let registered = false;
      try {
        store.initialize(false, {
          ...defaults,
          ...onboarding.workspace,
          welcome: "Join " + onboarding.workspace.name.slice(0, 130),
          description:
            "Explore our upcoming programs and register for an event.",
        });
        this.db
          .prepare("insert into owners values(?,?,?,?,?)")
          .run(input.email, onboarding.name, slug, salt, verifier);
        registered = true;
        issue(store, res, "Admin", secure, slug);
      } finally {
        store.db.close();
        if (!registered)
          for (const suffix of ["", "-shm", "-wal"])
            rmSync(this.file(slug) + suffix, { force: true });
      }
    } else {
      if (!current || !timingSafeEqual(verifier, current.verifier))
        return res
          .status(401)
          .json({ error: "Check your email and password." });
      slug = current.slug;
      if (!existsSync(this.file(slug))) throw Error("Workspace unavailable");
      const store = new Store(this.file(slug));
      try {
        issue(store, res, "Admin", secure, slug);
      } finally {
        store.db.close();
      }
    }
    return res.json({ slug });
  }
}
