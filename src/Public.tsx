import { publicPath, embedPath, browserDemo, sitePath, base } from "./ui.tsx";
import { useState, useEffect } from "react";
import { type PublicData, day } from "./model.ts";
import {
  api,
  fmt,
  time,
  Failure,
  theme,
  Logo,
  Art,
  nextSession,
  Fields,
  blank,
  type Profile,
  ConsentFields,
  Empty,
} from "./ui.tsx";
export function Public({ link, embed }: { link?: string; embed: boolean }) {
  const preview =
    embed && new URLSearchParams(window.location.search).has("preview");
  const suffix = preview ? "?preview" : "";
  const calendar = embed ? embedPath : publicPath;
  const [data, set] = useState<PublicData>(),
    [error, fail] = useState(""),
    [p, update] = useState<Profile>(blank),
    [busy, wait] = useState(false),
    [done, finish] = useState(false);
  const [request] = useState(() => crypto.randomUUID());
  const [program, filter] = useState(""),
    [place, location] = useState(""),
    [date, choose] = useState("");
  useEffect(() => {
    api("public?link=" + encodeURIComponent(embed ? "" : link || ""))
      .then((d) => {
        set(d);
        document.title = d.settings.name;
      })
      .catch((e) => fail(e.message));
  }, [link, embed]);
  if (!data) return <p>{error || "Loading…"}</p>;
  const s = data.settings,
    e = data.events.find((x) => x.id === link),
    w = data.waivers.find((w) => w.id === e?.waiver);
  const events = data.events
    .filter((e) => !!nextSession(e) && e.visibility === "Public")
    .sort((a, b) => nextSession(a)!.date.localeCompare(nextSession(b)!.date));
  const shown = events.filter(
    (e) =>
      (!program || program === e.program) &&
      (!place || place === e.location) &&
      (!date || e.sessions.some((t) => t.date === date)),
  );
  return (
    <main className="public" style={theme(s)}>
      {(browserDemo || base === "/demo") && (
        <div className="between">
          <small>Practice only · Use fictional details</small>
          {!embed && browserDemo && (
            <a className="button" href={sitePath(base + "/")}>
              Dashboard
            </a>
          )}
        </div>
      )}
      <a href={calendar + suffix}>
        {embed && link ? "← All events" : <Logo s={s} />}
      </a>
      {link ? (
        !e ? (
          <Empty>Event unavailable.</Empty>
        ) : done ? (
          <div className="sample">
            <h1>Thank you, {p.name}!</h1>
            <p>
              Your {e.access === "Application" ? "application" : "signup"} for{" "}
              {e.title} was received. Contact {s.name} to confirm your place.
            </p>
            <a className="button" href={calendar + suffix}>
              Browse more events
            </a>
          </div>
        ) : (
          <form
            className="panel signup"
            onSubmit={async (ev) => {
              ev.preventDefault();
              if (preview) return;
              wait(true);
              fail("");
              try {
                await api("signup", {
                  type: "signup",
                  event: e.id,
                  person: p,
                  request,
                  signature: w
                    ? {
                        version: w.version,
                        signer: new FormData(ev.currentTarget).get("signer"),
                        agree: true,
                      }
                    : undefined,
                });
                finish(true);
                window.scrollTo(0, 0);
              } catch (err) {
                fail((err as Error).message);
              } finally {
                wait(false);
              }
            }}
          >
            <Art event={e} />
            <h1>{e.title}</h1>
            <b>
              {e.program} · {e.location}
            </b>
            <p>{e.description}</p>
            {e.sessions
              .filter((t) => t.date >= day())
              .map((t) => (
                <span key={t.id}>
                  {fmt(t.date)} · {time(t.time)} · {t.minutes} min
                </span>
              ))}
            {!nextSession(e) ? (
              <p>Registration has ended.</p>
            ) : e.access === "Drop-in" ? (
              <p>
                No registration needed.{" "}
                {w && "Please sign " + w.title + " at the door."}
              </p>
            ) : e.access === "Registration" && !e.remaining && !s.waitlist ? (
              <p>This event is full.</p>
            ) : (
              <>
                <h2>
                  {e.access === "Application"
                    ? "Apply"
                    : e.remaining
                      ? "Sign up"
                      : "Join the waitlist"}
                </h2>
                <Fields s={s} p={p} update={update} signup />
                {w && <ConsentFields w={w} />}
                <Failure error={error} />
                <button disabled={busy || preview} className="primary">
                  {preview ? "Preview only" : "Submit"}
                </button>
              </>
            )}
          </form>
        )
      ) : (
        <>
          {!embed && (
            <div className="sample">
              <h1>{s.welcome}</h1>
              <p>{s.description}</p>
            </div>
          )}
          <div className="row wrap">
            <select
              aria-label="Program"
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All programs</option>
              {[...new Set(events.map((e) => e.program))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Location"
              onChange={(e) => location(e.target.value)}
            >
              <option value="">All locations</option>
              {[...new Set(events.map((e) => e.location))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <input
              type="date"
              aria-label="Date"
              value={date}
              onChange={(e) => choose(e.target.value)}
            />
          </div>
          <div className={s.layout === "Cards" ? "grid" : "stack"}>
            {shown.map((e) => (
              <a
                key={e.id}
                className="panel card"
                href={calendar + "/" + e.id + suffix}
              >
                <Art event={e} />
                <h3>{e.title}</h3>
                <p>
                  {e.location} · {fmt(nextSession(e)!.date)}
                </p>
                <b>
                  {e.access === "Registration" && !e.remaining
                    ? "Full"
                    : e.access}{" "}
                  →
                </b>
              </a>
            ))}
          </div>
          {!shown.length && <Empty>No upcoming events match.</Empty>}
        </>
      )}
    </main>
  );
}
