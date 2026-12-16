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
import { api, sitePath, browserDemo, Failure, Logo, theme } from "./ui.tsx";
import { defaults, measuresList, type Settings } from "./model.ts";
import { Landscape } from "./Home.tsx";
import { recipes } from "./Customize.tsx";
import "@fontsource-variable/fraunces/full.css";
import "./landing.css";

function Wordmark() {
  return (
    <a href={sitePath("/")} className="wordmark">
      <img
        alt=""
        src={import.meta.env.BASE_URL + "mark.svg"}
        width={32}
        height={32}
      />
      Roster
    </a>
  );
}
const scenarios = [
  {
    name: "Eastside Garden",
    primary: "#11644f",
    secondary: "#e3f1ea",
    events: ["Growing herbs", "Seed exchange", "Composting basics"],
    type: "Classes",
  },
  {
    name: "Harbor Pantry",
    primary: "#3258a0",
    secondary: "#e4edff",
    events: ["Community Breakfast", "Produce Pickup", "Afternoon Pantry"],
    type: "Drop-in service",
  },
  {
    name: "North Park Friends",
    primary: "#794982",
    secondary: "#f1e7f4",
    events: ["Park Cleanup", "Garden Crew", "Trail Maintenance"],
    type: "Volunteer visits",
  },
] as const;
const palettes = [
  ...scenarios,
  { primary: "#9e4428", secondary: "#ffece1" },
  { primary: "#292d32", secondary: "#e8eaed" },
];
function Sample({
  s,
  index,
  extra = false,
}: {
  s: Settings;
  index: number;
  extra?: boolean;
}) {
  const events = scenarios[index]?.events ?? [
    "Youth photography",
    "After-school tutoring",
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
  const illustrated = s.experience === "Illustrated";
  function attendance(i: number) {
    if (scenarios[index]?.type === "Drop-in service")
      return i ? "Drop-in" : "16 visits";
    if (i) return [0, 24, 12][i] + " registered";
    if (index === 0) return (extra ? "4" : "3") + " / 4 present";
    return "16 / 18 present";
  }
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
        <div className={illustrated ? "hero gardenHero" : "between"}>
          {illustrated && <Landscape />}
          <strong>Saturday, June 6</strong>
          <span className="sampleBtn">
            <Plus />
            New event
          </span>
        </div>
        <div className={illustrated ? "miniTiles" : "snapshot"}>
          {!illustrated && (
            <div className="between">
              <b>Program snapshot</b>
              <small>{s.range}</small>
            </div>
          )}
          <div className="miniStats">
            {s.metrics.map((m) => (
              <div key={m}>
                <span>{m === 8 ? s.count : measuresList[m]}</span>
                <div className="between">
                  <b>{stats[m]}</b>
                  {!illustrated && (
                    <svg viewBox="0 0 82 30" aria-hidden="true">
                      {Array.from({ length: 14 }, (_, j) => {
                        const height = 6 + ((j * (m + 5) + j * j + 3 * m) % 24);
                        return (
                          <rect
                            key={j}
                            fill="var(--brand)"
                            opacity={j === 13 ? 1 : 0.5}
                            x={j * 6}
                            y={30 - height}
                            width="4"
                            height={height}
                            rx="1"
                          />
                        );
                      })}
                    </svg>
                  )}
                </div>
                {illustrated && <small>{s.range}</small>}
              </div>
            ))}
          </div>
        </div>
        <div className="miniSchedule">
          <b>Today’s schedule</b>
          {events.map((name, i) => (
            <div key={name} className="row">
              <span>{["10:00 AM", "12:30 PM", "2:00 PM"][i]}</span>
              <b className="grow">{name}</b>
              <small>{attendance(i)}</small>
              <em>
                {i ? (
                  "Check in"
                ) : (
                  <>
                    <Check />
                    Completed
                  </>
                )}
              </em>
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
    "Share a signup page or let visitors sign up directly on your site. Families can register and sign a waiver without making an account.",
  ],
  [
    "Check people in",
    "Tap a name as each neighbor arrives. Add walk-ins or use the guest counter, which also works offline.",
  ],
  [
    "Show what happened",
    "See who came back and how many hours they spent with you. Open any total to check the records behind it, then send the numbers to your funder.",
  ],
] as const;
function DayInGarden({
  extra,
  add,
}: {
  extra: boolean;
  add: (value: boolean) => void;
}) {
  const [stage, show] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  function advance(next: number) {
    show(next);
    requestAnimationFrame(() => {
      if (window.matchMedia("(max-width: 900px)").matches) {
        card.current?.scrollIntoView({ block: "nearest" });
      }
    });
  }
  const people = ["Jo Patel", "Nora Hamilton", "Eden Santos", "Lee Harper"];
  const present = extra ? 4 : 3;
  return (
    <section id="how" className="gardenStory">
      <div>
        <h2>A Saturday in the garden.</h2>
        <p>Follow Eastside Garden as it runs a free workshop for neighbors.</p>
        {story.map(([heading, body], i) => (
          <div key={heading} className="chapter">
            <button onClick={() => advance(i)} aria-expanded={stage === i}>
              <span>0{i + 1}</span>
              {heading}
              <ChevronDown />
            </button>
            {stage === i && <p>{body}</p>}
          </div>
        ))}
      </div>
      <div className="paperField" ref={card}>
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
              <button className="primary" onClick={() => advance(1)}>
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
              <button className="primary" onClick={() => advance(2)}>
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
              <a className="primary" href={sitePath("/demo/reports")}>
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
  const [extra, add] = useState(false);
  const [index, set] = useState(0),
    [menu, toggle] = useState(false);
  const example = scenarios[index];
  const demo = sitePath("/demo/");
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
    <div id="top" className="marketing">
      <div className="gardenCover">
        <img
          className="gardenScene"
          src={import.meta.env.BASE_URL + "garden.webp"}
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
            <a
              href={
                browserDemo
                  ? "https://github.com/columbiasoftwaresolutions/roster"
                  : "/signin"
              }
              className="primary"
            >
              {browserDemo ? "GitHub" : "Sign in"} <ArrowUpRight />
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
            <a className="primary" href={sitePath("/start")}>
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
      <DayInGarden extra={extra} add={add} />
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
        <Sample
          index={index}
          extra={extra}
          s={{ ...defaults, ...recipes[example.type], ...example }}
        />
        <div className="previewActions">
          <a
            href={sitePath(
              "/start?program=" + encodeURIComponent(example.type),
            )}
            className="primary"
          >
            Use this setup <ArrowRight />
          </a>
          <a href={demo} className="tryDemo">
            Explore the Common Ground demo <ArrowUpRight />
          </a>
        </div>
        <p className="pilotNote">
          Roster is in pilot. Please use fictional records. The demo resets
          after an hour of inactivity.
        </p>
      </div>
      <section id="faq" className="answers">
        <div>
          <h2>Common questions</h2>
          <p>
            Free to self-host under the MIT license. Bring your records in by
            CSV and download a copy whenever you need it.
          </p>
        </div>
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
              browserDemo
                ? "This demo stores its sample records in this browser. Other devices won’t see your changes. Use fictional details only. A self-hosted installation stores each workspace in a separate database on your server."
                : "The server running this site stores each workspace in a separate database. Its operator manages backups and server access. This is a pilot. Use fictional data until you’ve reviewed your privacy requirements.",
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
      <div className="gardenClose">
        <h2>What’s on your calendar?</h2>
        <a href={sitePath("/start")} className="primary">
          Create a workspace <ArrowRight />
        </a>
      </div>
      <footer>
        <Wordmark />
        <span>Built by Columbia Software Solutions</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
export function Start({ signin = false }: { signin?: boolean }) {
  const lastStep = browserDemo ? 2 : 3;
  const program = new URLSearchParams(location.search).get("program");
  const sample = scenarios.find((item) => item.type === program);
  const initial = sample?.type ?? "Youth program";
  const [step, move] = useState(signin ? 3 : 1),
    [s, set] = useState<Settings>({
      ...defaults,
      name: "",
      ...recipes[initial],
      primary: sample?.primary ?? defaults.primary,
      secondary: sample?.secondary ?? defaults.secondary,
    }),
    [kind, pick] = useState<string>(initial);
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
            if (step < lastStep) {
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
              location.assign(sitePath("/w/" + slug + "/"));
            } catch (err) {
              fail((err as Error).message);
              wait(false);
            }
          }}
        >
          {!signin && (
            <div className="stepHead">
              <span>
                Step {step} of {lastStep} ·{" "}
                {["Organization", "Branding", "Account"][step - 1]}
              </span>
              <div>
                {[1, 2, 3].slice(0, lastStep).map((i) => (
                  <i key={i} className={i <= step ? "done" : ""} />
                ))}
              </div>
            </div>
          )}
          {step === 1 ? (
            <>
              <h1>Who’s gathering?</h1>
              <p>
                {browserDemo
                  ? "Try a program in this browser with fictional details. No account needed."
                  : "Choose your program type, match your website and create an account. Then add your first event and connect signup to your site."}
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
              <p>
                Use your website’s logo and color on your dashboard and signup
                form.
              </p>
              <label>
                Logo (optional)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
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
                  : step === lastStep
                    ? browserDemo
                      ? "Create practice workspace"
                      : "Create workspace"
                    : "Continue"}
              <ArrowRight />
            </button>
          </div>
          {browserDemo ? (
            <p className="authFoot">
              Practice only · Saved in this browser for an hour after your last
              activity. Use fictional records.
            </p>
          ) : (
            <p className="authFoot">
              {signin ? "New to Roster? " : "Already have an account? "}
              <a href={signin ? "/start" : "/signin"}>
                {signin ? "Get started" : "Sign in"}
              </a>
            </p>
          )}
        </form>
      </div>
      {step !== 2 ? (
        <div className="gardenPoster" aria-hidden="true">
          <img src={import.meta.env.BASE_URL + "garden.webp"} alt="" />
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
