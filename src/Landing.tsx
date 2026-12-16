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
  Globe2,
  Play,
} from "lucide-react";
import { api, Failure, Logo, theme } from "./ui.tsx";
import { defaults, measuresList, type Settings } from "./model.ts";
import { Landscape } from "./Home.tsx";
import { recipes } from "./Customize.tsx";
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
const steps = [
  {
    icon: Palette,
    title: "Make it yours",
    copy: "Choose your colors, add a logo and use the words your team already knows. Start with a spreadsheet or a blank workspace.",
  },
  {
    icon: Globe2,
    title: "Open registration",
    copy: "List events on your site or share a link. Collect signups and consent, review applications and manage a waitlist.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "Report with confidence",
    copy: "Take attendance on your phone. Open a total to see how it was counted, then export the results to Excel or CSV.",
  },
];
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
      <div className="marketingNav">
        <Wordmark />
        <div className={"navItems " + (menu ? "show" : "")}>
          {["Product", "How it works", "FAQ"].map((v, i) => (
            <a
              href={["#product", "#how", "#faq"][i]}
              key={v}
              onClick={() => toggle(false)}
            >
              {v}
            </a>
          ))}
          <button className="filmLink" onClick={watch}>
            <Play />
            Watch film
          </button>
        </div>
        <div className="row">
          <a href="/signin">Sign in</a>
          <a href="/start" className="primary">
            Get started <ArrowUpRight />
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
          <b>Roster in 36 seconds</b>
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
        <div className="eyebrow">
          <i /> Free and open source for nonprofits
        </div>
        <h1>
          Run your programs.
          <br />
          <em>Show your impact.</em>
        </h1>
        <p>
          Registration, attendance and reporting in one workspace that looks and
          feels like your nonprofit.
        </p>
        <div className="row">
          <a className="primary" href="/start">
            Get started free <ArrowRight />
          </a>
          <a className="button" href={demo}>
            <Play />
            Explore demo
          </a>
        </div>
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
      <section id="how" className="story">
        <h2>From first signup to funder report.</h2>
        <button className="filmLink" onClick={watch}>
          <Play />
          Watch the 36-second film
        </button>
        <div>
          {steps.map((step) => (
            <article key={step.title}>
              <step.icon />
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </article>
          ))}
        </div>
      </section>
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
    <div className="onboarding">
      <div className="signupCol">
        <div className="between">
          <Wordmark />
          {!signin && (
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
              <h1>Tell us about your organization</h1>
              <p>
                Choose a starting point, then set your brand and create an
                account. You can change your setup later.
              </p>
              <label>
                Organization name
                <input
                  autoFocus
                  required
                  value={s.name}
                  maxLength={80}
                  pattern={".*\\S.*"}
                  placeholder="e.g. Riverside Community Center"
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <b>What do you run?</b>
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
              <h1>Make it feel like yours</h1>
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
              <label>
                What do you call participants?
                <input
                  required
                  maxLength={60}
                  value={s.people}
                  onChange={(e) => change({ people: e.target.value })}
                />
              </label>
              <label>
                One participant
                <input
                  required
                  maxLength={60}
                  value={s.person}
                  onChange={(e) => change({ person: e.target.value })}
                />
              </label>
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
      <div id="sample" className="previewCol" style={theme(s)}>
        <div>
          <div className="previewHint">
            <Eye />
            {signin ? "Example workspace" : "Live preview · Sample data"}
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
    </div>
  );
}
