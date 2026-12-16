import { useRef, useState } from "react";
import film from "../launch-film/Roster.mp4";
import poster from "../launch-film/Roster.jpg";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChartNoAxesColumn,
  ClipboardCheck,
  Users,
  LayoutDashboard,
  Palette,
  GraduationCap,
  HandHeart,
  Sprout,
  BookOpen,
  ChevronDown,
  Eye,
  Plus,
  Menu,
  X,
  Play,
} from "lucide-react";
import { api, Failure, Logo, theme } from "./ui.tsx";
import { defaults, measuresList, type Settings } from "./model.ts";
import { Landscape } from "./Home.tsx";
import { recipes } from "./Customize.tsx";
import "@fontsource-variable/fraunces/full.css";
import "./landing.css";

function Wordmark() {
  return (
    <a href="/" className="wordmark">
      <img alt="" src="/mark.svg" width={32} height={32} />
      Roster
    </a>
  );
}
const scenarios = [
  {
    name: "Westside Arts",
    primary: "#11644f",
    secondary: "#e3f1ea",
    events: ["Studio Foundations", "Open Print Workshop", "Youth Photography"],
    type: "Youth program",
    metrics: [0, 1, 2, 3],
  },
  {
    name: "Harbor Pantry",
    primary: "#3258a0",
    secondary: "#e4edff",
    events: ["Community Breakfast", "Produce Pickup", "Afternoon Pantry"],
    type: "Drop-in service",
    metrics: [1, 4, 8, 6],
  },
  {
    name: "North Park Friends",
    primary: "#794982",
    secondary: "#f1e7f4",
    events: ["Park Cleanup", "Garden Crew", "Trail Maintenance"],
    type: "Volunteer visits",
    metrics: [0, 6, 3, 2],
  },
] as const;
const palettes = [
  ...scenarios,
  { primary: "#9e4428", secondary: "#ffece1" },
  { primary: "#292d32", secondary: "#e8eaed" },
];
function Sample({ s, index = 0 }: { s: Settings; index?: number }) {
  const events = scenarios[index]?.events ?? [
    "English conversation",
    "Computer skills",
    "Reading circle",
  ];
  const stats = [
    "284",
    "1,248",
    "64",
    "936",
    "326",
    "18",
    "172",
    "24",
    "1,580",
  ];
  return (
    <div className="productSample" style={theme(s)}>
      <div className="sampleRail">
        <Logo s={s} />
        <span className="samplePeople">{s.people}</span>
        <div className="selectedNav">
          <LayoutDashboard />
          Overview
        </div>
        <div>
          <CalendarDays />
          {s.programs}
        </div>
        <div>
          <Users />
          {s.people}
        </div>
        <div>
          <ClipboardCheck />
          Check-in
        </div>
        <div>
          <ChartNoAxesColumn />
          Reports
        </div>
        <div>
          <Palette />
          Customize
        </div>
      </div>
      <div className="sampleBody">
        <div className={s.experience === "Illustrated" ? "hero" : "between"}>
          {s.experience === "Illustrated" && <Landscape />}
          <strong>
            {s.experience === "Illustrated" ? "Welcome!" : "Overview"}
          </strong>
          <span className="sampleBtn">
            <Plus />
            New event
          </span>
        </div>
        <div
          className="miniStats"
          style={{ "--num": s.metrics.length } as React.CSSProperties}
        >
          {s.metrics.map((m, i) => (
            <div key={m}>
              <span>{m === 8 ? s.count : measuresList[m]}</span>
              <div className="between">
                <b>{stats[m]}</b>
                {s.experience === "Professional" && (
                  <svg viewBox="0 0 70 30" aria-hidden="true">
                    {[10, 18, 12, 16, 25, 15, 22, 28, 18, 21, 30, 25].map(
                      (v, j) => (
                        <rect
                          key={j}
                          fill="var(--brand)"
                          opacity={j === 11 ? 1 : 0.42}
                          x={j * 6}
                          y={30 - v + ((j + i * 2) % 5)}
                          width="4"
                          height={v}
                          rx="1"
                        />
                      ),
                    )}
                  </svg>
                )}
              </div>
              <small>{s.range}</small>
            </div>
          ))}
        </div>
        <div className="miniSchedule">
          <b>Today’s schedule</b>
          {events.map((name, i) => (
            <div key={name} className="row">
              <span>{["9:00 AM", "11:30 AM", "2:00 PM"][i]}</span>
              <b className="grow">{name}</b>
              <Users />
              {[16, 24, 12][i]}
              <em>{i ? "Check in" : "Completed"}</em>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
const story = [
  [
    "Open registration",
    "Share a signup page or embed your calendar on your site. Families can register and sign a waiver without making an account.",
  ],
  [
    "Check people in",
    "Tap a name as each neighbor arrives. Add walk-ins or count anonymous guests, even when the connection drops.",
  ],
  [
    "Show what happened",
    "See who came back and how many hours they spent with you. Open any total to check the records behind it, then send the numbers to your funder.",
  ],
] as const;
function DayInGarden() {
  const [stage, show] = useState(0);
  const [extra, add] = useState(false);
  const people = ["Jo Patel", "Nora Hamilton", "Eden Santos", "Lee Harper"];
  const present = extra ? 4 : 3;
  return (
    <section id="how" className="gardenStory">
      <div>
        <h2>A Saturday in the garden.</h2>
        <p>See how a neighborhood garden runs a free workshop with Roster.</p>
        {story.map(([heading, body], i) => (
          <div key={heading} className="chapter">
            <button onClick={() => show(i)} aria-expanded={stage === i}>
              <span>0{i + 1}</span>
              {heading}
              <ChevronDown />
            </button>
            {stage === i && <p>{body}</p>}
          </div>
        ))}
      </div>
      <div className="paperField">
        <div className="workshop" key={stage}>
          <div className="between">
            <b>
              <Sprout />
              Eastside Garden
            </b>
            <small>Example</small>
          </div>
          <h3>Growing herbs</h3>
          <small>Saturday, June 6 · 10 AM – noon</small>
          {stage === 0 ? (
            <>
              <div className="workshopPhoto" />
              <p>
                Plant a kitchen garden in a window box. We’ll bring the pots,
                herbs and soil.
              </p>
              <button className="primary" onClick={() => show(1)}>
                See the check-in list <ArrowRight />
              </button>
            </>
          ) : stage === 1 ? (
            <>
              <div className="miniRoster">
                {people.map((name, i) => (
                  <div key={name} className="between">
                    {name}
                    {i === 3 ? (
                      <button aria-pressed={extra} onClick={() => add(!extra)}>
                        {extra ? (
                          <>
                            <Check />
                            Present
                          </>
                        ) : (
                          "Check in"
                        )}
                      </button>
                    ) : (
                      <span>
                        <Check />
                        Present
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <button className="primary" onClick={() => show(2)}>
                View attendance report <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <div className="miniReport">
                <div>
                  <span>Registered</span>
                  <b>4</b>
                </div>
                <div>
                  <span>Attended</span>
                  <b>{present}</b>
                </div>
                <div>
                  <span>Contact hours</span>
                  <b>{present * 2}</b>
                </div>
              </div>
              <p>
                {present} attendees × 2 hours each.{" "}
                {extra
                  ? "Everyone made it."
                  : "The person who signed up but didn’t attend is excluded."}
              </p>
              <a className="primary" href="/demo/reports">
                Explore reports <ArrowUpRight />
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
export function Landing() {
  const [index, set] = useState(0),
    [menu, toggle] = useState(false);
  const example = scenarios[index];
  const demo = "/demo/";
  const player = useRef<HTMLDialogElement>(null);
  function watch() {
    toggle(false);
    player.current?.showModal();
    void player.current
      ?.querySelector("video")
      ?.play()
      .catch(() => {});
  }
  return (
    <div className="marketing">
      <div className="gardenCover">
        <img
          className="gardenScene"
          src="/garden.webp"
          alt=""
          fetchPriority="high"
        />
        <div className="marketingNav">
          <Wordmark />
          <div className={"navItems " + (menu ? "show" : "")}>
            {["How it works", "Live demo", "FAQ"].map((v, i) => (
              <a
                href={["#how", demo, "#faq"][i]}
                key={v}
                onClick={() => toggle(false)}
              >
                {v}
              </a>
            ))}
          </div>
          <div className="row">
            <a href="/signin" className="primary">
              Sign in <ArrowUpRight />
            </a>
            <button
              className="icon mobile"
              aria-label="Navigation"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <dialog
          className="filmPlayer"
          aria-label="Roster product film"
          ref={player}
          onClose={() => player.current?.querySelector("video")?.pause()}
          onClick={(e) => {
            if (e.target === e.currentTarget) player.current?.close();
          }}
        >
          <div className="between">
            <b>A day with Roster</b>
            <button
              className="icon"
              aria-label="Close video"
              onClick={() => player.current?.close()}
            >
              <X />
            </button>
          </div>
          <video
            controls
            playsInline
            preload="none"
            poster={poster}
            src={film}
            aria-label="A community arts program customizes its page, registers a participant, takes attendance and exports a report. Instrumental music only."
          />
        </dialog>
        <div className="intro">
          <h1>Count everyone in.</h1>
          <p>
            Free, open-source software for nonprofits to manage signups, take
            attendance and report on their programs.
          </p>
          <div className="row">
            <a className="primary" href="/start">
              Get started <ArrowRight />
            </a>
            <button className="watch" onClick={watch}>
              <Play />
              Watch film
            </button>
          </div>
        </div>
        <a className="scrollHint" href="#how" aria-label="How it works">
          <ChevronDown />
        </a>
      </div>
      <DayInGarden />
      <div className="exampleHeading">
        <h2>Make it your own.</h2>
        <p>Pick a program to see how the words, colors and numbers change.</p>
      </div>
      <div className="showcase" id="product">
        <div className="sampleTabs">
          {scenarios.map((item, i) => (
            <button
              key={item.name}
              aria-pressed={index === i}
              onClick={() => set(i)}
            >
              {item.type}
            </button>
          ))}
        </div>
        <a href={demo} aria-label="Explore the interactive demo">
          <Sample
            index={index}
            s={{
              ...defaults,
              ...recipes[example.type],
              ...example,
              metrics: [...example.metrics],
            }}
          />
        </a>
      </div>
      <a href="/demo/" className="tryDemo">
        Try Roster with sample data <ArrowUpRight />
      </a>
      <section id="faq" className="answers">
        <h2>Common questions</h2>
        <div>
          {[
            [
              "How much does Roster cost?",
              "The source code is free under the MIT license. There are no per-person software fees. An organization running its own installation covers its hosting and backups.",
            ],
            [
              "Can we keep our existing website?",
              "Yes. Paste the calendar embed into a custom HTML block, link to your signup page or print an event calendar QR code. Your visitors can register without creating an account.",
            ],
            [
              "Can we bring our current records?",
              "Upload a CSV from your spreadsheet. Preview each column before saving. You can also download your workspace data at any time.",
            ],
            [
              "Where is our data stored?",
              "The server running this site stores each workspace in a separate database. Its operator manages backups and server access. This is a pilot. Use fictional data until you’ve reviewed your privacy requirements.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <Wordmark />
        <span>Built by Columbia Software Solutions</span>
        <a href="/start">Create a workspace →</a>
      </footer>
    </div>
  );
}
export function Start({ signin = false }: { signin?: boolean }) {
  const [step, move] = useState(signin ? 3 : 1),
    [s, set] = useState<Settings>({
      ...defaults,
      name: "",
      ...recipes["Youth program"],
    }),
    [kind, pick] = useState("Youth program");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const change = (v: Partial<Settings>) => set({ ...s, ...v });
  const selected = scenarios.findIndex((x) => x.type === kind);
  const preset = Object.entries(recipes);
  return (
    <div className={"onboarding " + (step === 2 ? "brandingStep" : "")}>
      <div className="signupCol">
        <div className="between">
          <Wordmark />
          {step === 2 && (
            <button
              type="button"
              className="mobile"
              onClick={() =>
                document.getElementById("sample")?.scrollIntoView()
              }
            >
              <Eye />
              Preview
            </button>
          )}
        </div>
        <form
          key={step}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            fail("");
            if (step < 3) {
              window.scrollTo(0, 0);
              move(step + 1);
              return;
            }
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            wait(true);
            try {
              const { slug } = await api(
                signin ? "signin" : "create",
                signin ? fields : { ...fields, workspace: s },
                true,
              );
              location.assign("/w/" + slug + "/");
            } catch (err) {
              fail((err as Error).message);
              wait(false);
            }
          }}
        >
          {!signin && (
            <div className="stepHead">
              <span>
                Step {step} of 3 ·{" "}
                {["Organization", "Branding", "Account"][step - 1]}
              </span>
              <div>
                {[1, 2, 3].map((i) => (
                  <i key={i} className={i <= step ? "done" : ""} />
                ))}
              </div>
            </div>
          )}
          {step === 1 ? (
            <>
              <h1>Who’s gathering?</h1>
              <p>
                Start with the kind of program you run most often. You can
                change these settings anytime.
              </p>
              <label>
                Organization name
                <input
                  required
                  value={s.name}
                  maxLength={80}
                  pattern={".*\\S.*"}
                  placeholder="e.g. Riverside Community Center"
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <b>Program type</b>
              <div className="recipeGrid">
                {preset.map(([title, recipe], i) => {
                  const Icon = [GraduationCap, BookOpen, Sprout, HandHeart][i];
                  return (
                    <button
                      type="button"
                      key={title}
                      aria-pressed={title === kind}
                      onClick={() => {
                        pick(title);
                        change(recipe);
                      }}
                    >
                      <Icon />
                      <b>{title}</b>
                      <small>
                        {
                          [
                            "Guardian details and waitlists",
                            "Classes and repeat attendance",
                            "Anonymous visits and counts",
                            "Shifts and volunteer hours",
                          ][i]
                        }
                      </small>
                      {title === kind && <Check className="chosen" />}
                    </button>
                  );
                })}
              </div>
            </>
          ) : step === 2 ? (
            <>
              <h1>Make it yours.</h1>
              <p>These choices apply to your dashboard and public page.</p>
              <label>
                Logo (optional)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (
                      file.size > 400000 ||
                      !["image/png", "image/jpeg", "image/webp"].includes(
                        file.type,
                      )
                    )
                      return fail("Choose a PNG, JPEG or WebP under 400 KB.");
                    const reader = new FileReader();
                    reader.onload = () => {
                      change({ logo: String(reader.result) });
                      fail("");
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {s.logo && (
                <button type="button" onClick={() => change({ logo: "" })}>
                  Remove logo
                </button>
              )}
              <b>Brand color</b>
              <div className="row">
                {palettes.map((v) => (
                  <button
                    key={v.primary}
                    aria-label={"Choose " + v.primary}
                    aria-pressed={v.primary === s.primary}
                    type="button"
                    className="swatch"
                    style={{ background: v.primary }}
                    onClick={() =>
                      change({ primary: v.primary, secondary: v.secondary })
                    }
                  />
                ))}
                <input
                  aria-label="Custom brand color"
                  type="color"
                  value={s.primary}
                  onChange={(e) =>
                    change({
                      primary: e.target.value,
                      secondary:
                        e.target.value.slice(0, 1) +
                        [1, 3, 5]
                          .map((i) =>
                            Math.round(
                              229 +
                                parseInt(e.target.value.slice(i, i + 2), 16) *
                                  0.1,
                            ).toString(16),
                          )
                          .join(""),
                    })
                  }
                />
              </div>
              <div className="pair">
                <label>
                  Dashboard
                  <select
                    value={s.experience}
                    onChange={(e) =>
                      change({
                        experience: e.target.value as Settings["experience"],
                      })
                    }
                  >
                    <option>Professional</option>
                    <option>Illustrated</option>
                  </select>
                </label>
                <label>
                  Typeface
                  <select
                    value={s.font}
                    onChange={(e) =>
                      change({ font: e.target.value as Settings["font"] })
                    }
                  >
                    {[
                      "DM Sans Variable",
                      "Manrope Variable",
                      "Lora",
                      "Georgia",
                      "system-ui",
                    ].map((f) => (
                      <option key={f} value={f}>
                        {f.replace(" Variable", "")}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="pair">
                <label>
                  Group label
                  <input
                    required
                    maxLength={60}
                    value={s.people}
                    onChange={(e) => change({ people: e.target.value })}
                  />
                </label>
                <label>
                  Individual label
                  <input
                    required
                    maxLength={60}
                    value={s.person}
                    onChange={(e) => change({ person: e.target.value })}
                  />
                </label>
              </div>
            </>
          ) : (
            <>
              <h1>{signin ? "Welcome back" : "Create your account"}</h1>
              <p>
                {signin
                  ? "Sign in to manage your workspace."
                  : "You’ll be the administrator for " + s.name + "."}
              </p>
              {!signin && (
                <label>
                  Your name
                  <input
                    name="name"
                    autoComplete="name"
                    maxLength={140}
                    required
                  />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  name="email"
                  maxLength={254}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete={signin ? "current-password" : "new-password"}
                  name="password"
                  minLength={signin ? 1 : 12}
                  maxLength={256}
                  placeholder={signin ? "" : "At least 12 characters"}
                  required
                />
              </label>
              {!signin && (
                <small>
                  Pilot workspace · Use fictional participant details for now.
                </small>
              )}
            </>
          )}
          <Failure error={error} />
          <div className="row">
            {step > 1 && !signin && (
              <button
                disabled={busy}
                type="button"
                onClick={() => {
                  fail("");
                  window.scrollTo(0, 0);
                  move(step - 1);
                }}
              >
                <ArrowLeft />
                Back
              </button>
            )}
            <button className="primary grow" disabled={busy}>
              {busy
                ? "Please wait…"
                : signin
                  ? "Sign in"
                  : step === 3
                    ? "Create workspace"
                    : "Continue"}
              <ArrowRight />
            </button>
          </div>
          <p className="authFoot">
            {signin ? "New to Roster? " : "Already have an account? "}
            <a href={signin ? "/start" : "/signin"}>
              {signin ? "Get started" : "Sign in"}
            </a>
          </p>
        </form>
      </div>
      {step !== 2 ? (
        <div className="gardenPoster" aria-hidden="true">
          <img src="/garden.webp" alt="" />
        </div>
      ) : (
        <div id="sample" className="previewCol" style={theme(s)}>
          <div>
            <div className="previewHint">
              <Eye />
              Live preview · Sample data
              {!signin && (
                <button
                  type="button"
                  className="mobile link"
                  onClick={() => window.scrollTo(0, 0)}
                >
                  Back to setup
                </button>
              )}
            </div>
            <Sample
              s={{ ...s, name: s.name.trim() || "Your organization" }}
              index={selected}
            />
          </div>
        </div>
      )}
    </div>
  );
}
