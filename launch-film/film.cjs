const {
    createCanvas,
    GlobalFonts,
    loadImage,
    Path2D,
  } = require("@napi-rs/canvas"),
  icons = require("lucide"),
  fs = require("fs");
const canvas = createCanvas(1920, 1080),
  c = canvas.getContext("2d"),
  assets = {};
const ink = "#102d26",
  pine = "#11644f",
  dim = "#60726b",
  border = "#dfe7e2",
  white = "#ffffff",
  mint = "#c5f6d9",
  tau = 2 * Math.PI;
const clip = (x) => Math.min(1, Math.max(0, x)),
  mix = (a, b, p) => a + (b - a) * p;
function ease(t, a, b) {
  let p = clip((t - a) / (b - a));
  return p * p * p * (10 + p * (-15 + 6 * p));
}
function out(t, a, b) {
  return 1 - (1 - clip((t - a) / (b - a))) ** 4;
}
function group(x, y, z, angle, opacity, draw) {
  if (opacity <= 0 || z <= 0) return;
  c.save();
  c.globalAlpha *= clip(opacity);
  c.translate(x, y);
  c.rotate(angle);
  c.scale(z, z);
  draw();
  c.restore();
}
function box(x, y, w, h, r, color, edge, width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
function dot(x, y, r, col) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = col;
  c.fill();
}
function txt(
  s,
  x,
  y,
  size,
  weight = 500,
  col = ink,
  align = "left",
  track = -0.035,
) {
  c.font = size + "px D" + weight;
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillStyle = col;
  c.letterSpacing = size * track + "px";
  c.fillText(s, x, y);
  return c.measureText(s).width;
}
function icon(name, x, y, size, color = pine, stroke = 1.8) {
  group(x - size / 2, y - size / 2, size / 24, 0, 1, () => {
    c.lineJoin = c.lineCap = "round";
    c.lineWidth = stroke;
    c.strokeStyle = color;
    for (const [type, a] of icons[name]) {
      if (type === "path") c.stroke(new Path2D(a.d));
      else {
        c.beginPath();
        if (type === "circle") c.arc(+a.cx, +a.cy, +a.r, 0, tau);
        if (type === "rect")
          c.roundRect(+a.x, +a.y, +a.width, +a.height, +(a.rx || 0));
        if (type === "line") {
          c.moveTo(+a.x1, +a.y1);
          c.lineTo(+a.x2, +a.y2);
        }
        c.stroke();
      }
    }
  });
}
function panel(x, y, w, h, r = 36) {
  c.save();
  c.shadowColor = "#01352924";
  c.shadowBlur = 68;
  c.shadowOffsetY = 32;
  box(x, y, w, h, r, white);
  c.restore();
  box(x, y, w, h, r, white, "#12342613");
}
function bead(x, y, r, k = 0) {
  if (r < 0.5 || x + r < 0 || x - r > 1920 || y + r < 0 || y - r > 1080) return;
  c.drawImage(assets["b" + k], x - r, y - r, 2 * r, 2 * r);
}
function bg(key) {
  c.drawImage(assets[key], 0, 0);
}
function cursor(x, y, t, when, fade = 1) {
  let pulse =
    ease(t, when - 0.09, when + 0.02) - ease(t, when + 0.02, when + 0.21);
  group(x, y, 1 - 0.22 * pulse, -0.19, fade, () => {
    let p = new Path2D("M0 0 L9 56 L21 40 L32 65 L45 59 L33 35 L55 33 Z");
    c.shadowBlur = 9;
    c.shadowOffsetY = 3;
    c.shadowColor = "#00170f44";
    c.lineJoin = "round";
    c.lineWidth = 6;
    c.strokeStyle = white;
    c.stroke(p);
    c.fillStyle = ink;
    c.fill(p);
  });
}
function field(x, y, w, label, value, active = false) {
  txt(label, x, y, 26, 600);
  box(x, y + 32, w, 78, 16, white, active ? pine : border, active ? 3 : 2);
  const width = txt(value, x + 24, y + 70, 31, 500);
  if (active) box(x + 27 + width, y + 52, 2.5, 36, 1, pine);
}
function button(
  x,
  y,
  w,
  h,
  label,
  filled = true,
  ic = null,
  press = 0,
  color = pine,
) {
  group(x + w / 2, y + h / 2, 1 - 0.055 * press, 0, 1, () => {
    box(
      -w / 2,
      -h / 2,
      w,
      h,
      15,
      filled ? color : white,
      filled ? null : border,
    );
    if (ic) icon(ic, -w / 2 + 37, 0, 29, filled ? white : ink);
    txt(
      label,
      ic ? 19 : 0,
      -1,
      27,
      600,
      filled ? white : ink,
      "center",
      -0.022,
    );
  });
}
const petal = new Path2D("M-1 -1 C-13 -1 -19 -7 -18 -18 C-7 -19 -1 -13 -1 -1");
function mark(x, y, size, t, color = pine, split = 0) {
  group(
    x,
    y,
    size / 40,
    Math.PI * (1 - out(t, 0, 1.2)) + split * 1.57,
    1,
    () => {
      for (let i = 0; i < 4; i++) {
        let p = out(t, i * 0.068, i * 0.068 + 0.76);
        group(
          -14 * (1 - p) - split * 24,
          -14 * (1 - p) - split * 24,
          p,
          0,
          p,
          () => {
            c.fillStyle = color;
            c.fill(petal);
          },
        );
        c.rotate(Math.PI / 2);
      }
    },
  );
}
// One class, from setup to export. All coordinates within a page are local
// to the same 1020 x 880 workspace, including pointer destinations.
const starts = [2, 5.5, 9, 12.5, 16, 20.5, 25];
const chapters = [
  ["Set up your", "workspace.", "Sam runs classes at", "Juniper Arts."],
  ["Publish", "a class.", "Sam sets the date and", "opens registration."],
  [
    "Share the",
    "signup link.",
    "Sam copies the link into",
    "a message for learners.",
  ],
  ["Take", "signups.", "Maya signs up online.", "No account needed."],
  ["Check in", "learners.", "Sam marks each arrival", "on the class list."],
  [
    "Export data",
    "for a grant.",
    "3 learners × 90 minutes",
    "= 4.5 contact hours.",
  ],
];
const soft = "#e6f5ed",
  x0 = 790,
  y0 = 100,
  w = 1020,
  h = 880;
function typed(str, t, a, b) {
  return str.slice(0, Math.floor(str.length * clip((t - a) / (b - a))));
}
function press(t, a) {
  return Math.exp(-(((t - a) / 0.082) ** 2));
}
function clipRect(x, y, width, height, r, draw) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, width, height, r);
  c.clip();
  draw();
  c.restore();
}
function pointer(t, points) {
  let [first, x, y] = points[0],
    last = points.at(-1)[0],
    click = last;
  for (let i = 1; i < points.length; i++) {
    let [when, px, py] = points[i];
    let q = ease(t, points[i - 1][0] + (i === 1 ? 0 : 0.13), when - 0.06);
    x = mix(x, px, q);
    y = mix(y, py, q);
    if (t < when + 0.23) {
      click = when;
      break;
    }
  }
  cursor(
    x,
    y,
    t,
    click,
    ease(t, first, first + 0.16) * (1 - ease(t, last + 0.1, last + 0.31)),
  );
}
function wordmark(x, y, z) {
  group(x, y, z, 0, 1, () => {
    mark(35, 0, 72, 2);
    txt("Roster", 90, -4, 76, 600, ink, "left", -0.065);
  });
}
function intro(t) {
  for (let j = 0; j < 4; j++)
    for (let i = -20; i <= 20; i++) {
      let row = Math.floor(j / 2),
        phase = i * 0.25 + t * 1.83 + row * 1.7;
      let r = (row ? 31 : 16) * (1 + 0.42 * Math.cos(phase));
      bead(
        960 + i * 67 + 80 * t,
        540 + (j % 2 ? 1 : -1) * (379 + row * 128 + Math.sin(phase) * 67),
        r,
        [0, 1, 4, 0, 1, 2, 0, 1][(i + j + 24) % 8],
      );
    }
  group(960, 455, 1 + 0.028 * out(t, 0, 1.12), 0, 1, () => {
    mark(-285, 0, 157, 0.44 + t * 2);
    txt("Roster", 90, -10, 187, 600, ink, "center", -0.07);
  });
  let p = out(t, 0, 0.45);
  txt(
    "Nonprofit attendance, from signup to grant report.",
    960,
    638 + 29 * (1 - p),
    57,
    500,
    pine,
    "center",
    -0.042,
  );
}
function mast(label = "Juniper Arts", section = "") {
  icon("Origami", 81, 77, 48);
  txt(label, 123, 75, 38, 600);
  if (section) txt(section, 952, 76, 28, 500, dim, "right");
  box(0, 150, w, 2, 0, border);
}
function dateLine(y) {
  icon("CalendarDays", 83, y, 34, dim);
  txt("May 16   ·   4:00 PM   ·   90 min", 119, y, 32, 500, dim);
}
function swap(t, at, first, second) {
  let p = ease(t, at - 0.17, at + 0.17);
  if (p < 1)
    group(-w * p, 0, 1, 0, 1, () => {
      clipRect(0, 0, w, h, 0, first);
    });
  if (p > 0)
    group(w * (1 - p), 0, 1, 0, 1, () => {
      clipRect(0, 0, w, h, 0, second);
    });
}
function setup(t) {
  swap(
    t,
    1.96,
    () => {
      txt("Your organization", 65, 102, 58, 600);
      field(
        65,
        216,
        890,
        "Organization name",
        typed("Juniper Arts", t, 0.03, 0.76),
        t < 0.97,
      );
      txt("What do you run?", 65, 407, 34, 600);
      [
        "Youth program",
        "Classes",
        "Drop-in service",
        "Volunteer visits",
      ].forEach((s, i) => {
        const selected = t >= 1.28 && i === 1,
          x = 65 + (i % 2) * 454,
          y = 460 + Math.floor(i / 2) * 110;
        box(
          x,
          y,
          435,
          93,
          18,
          selected ? soft : white,
          selected ? pine : border,
          selected ? 3 : 2,
        );
        icon(
          ["GraduationCap", "BookOpen", "Sprout", "HandHeart"][i],
          x + 48,
          y + 47,
          37,
        );
        txt(s, x + 91, y + 45, 31, 600, selected ? pine : ink);
        if (selected) icon("Check", x + 389, y + 47, 32);
      });
      button(623, 738, 332, 84, "Continue", true, null, press(t, 1.73));
      pointer(t, [
        [0.72, 927, 347],
        [1.28, 799, 515],
        [1.73, 803, 787],
      ]);
    },
    () => {
      txt("Create your account", 65, 89, 54, 600);
      txt("Administrator for Juniper Arts", 65, 163, 33, 500, dim);
      field(65, 239, 890, "Your name", "Sam Lee");
      field(65, 398, 890, "Email", "sam@juniper.example");
      field(65, 557, 890, "Password", "••••••••••••");
      button(
        539,
        738,
        416,
        84,
        t >= 2.98 ? "Workspace created" : "Create workspace",
        true,
        t >= 2.98 ? "Check" : null,
        press(t, 2.98),
      );
      pointer(t, [
        [2.31, 924, 643],
        [2.98, 815, 788],
      ]);
    },
  );
}
function eventPage(t) {
  mast("Juniper Arts", "Events");
  txt("New event", 65, 233, 58, 600);
  field(
    65,
    324,
    890,
    "Event name",
    typed("Clay Studio", t, 0.06, 0.84),
    t < 0.97,
  );
  field(65, 482, 428, "Date", "May 16, 2026");
  field(527, 482, 428, "Time", "4:00 PM   ·   90 min");
  field(65, 639, 428, "Visibility", "Public");
  field(527, 639, 428, "Entry", "Registration");
  icon("ChevronDown", 451, 710, 30);
  icon("ChevronDown", 912, 710, 30);
  button(
    571,
    777,
    384,
    78,
    t >= 2.7 ? "Event created" : "Create event",
    true,
    t >= 2.7 ? "Check" : null,
    press(t, 2.7),
  );
  pointer(t, [
    [1.49, 344, 722],
    [2.7, 837, 825],
  ]);
}
function sharing(t) {
  mast("Juniper Arts", "Events");
  txt("Clay Studio", 65, 250, 59, 600);
  button(
    656,
    211,
    299,
    87,
    t >= 0.88 ? "Copied" : "Copy link",
    true,
    t >= 0.88 ? "Check" : "Copy",
    press(t, 0.88),
  );
  dateLine(343);
  box(66, 416, 888, 2, 0, border);
  const p = out(t, 1.05, 1.61);
  group(0, 60 * (1 - p), 1, 0, p, () => {
    panel(34, 430, 952, 420, 30);
    icon("MessageCircle", 85, 493, 39, "#2862a4");
    txt("Messages", 124, 491, 32, 600, "#2862a4");
    txt("To   ·   Class list", 915, 491, 30, 500, dim, "right");
    box(65, 555, 890, 238, 28, t >= 2.73 ? "#e7f2ff" : "#f6f8f7", border);
    txt("Join us for Clay Studio on May 16!", 100, 611, 35, 500);
    icon("Link", 119, 705, 36);
    const link = "juniper.example/w/arts/join/clay";
    txt(link, 156, 703, 34, 600, "#2862a4");
    if (t < 2.73) {
      dot(874, 704, 43, "#2862a4");
      icon("Send", 874, 705, 39, white);
    } else {
      icon("CheckCheck", 823, 705, 37);
      txt("Sent", 854, 704, 30, 600, pine);
    }
  });
  pointer(t, [
    [0.03, 561, 384],
    [0.88, 866, 262],
    [2.73, 882, 717],
  ]);
}
function signup(t) {
  mast("Juniper Arts", "Public signup");
  txt("Clay Studio", 65, 234, 57, 600);
  dateLine(318);
  if (t < 2.55) {
    txt("Sign up", 65, 420, 41, 600);
    field(
      65,
      502,
      890,
      "Learner name",
      typed("Maya Chen", t, 0.08, 0.76),
      t < 0.8,
    );
    field(
      65,
      649,
      890,
      "Email",
      typed("maya@example.org", t, 0.82, 1.63),
      t >= 0.8 && t < 1.86,
    );
    button(65, 782, 890, 74, "Submit", true, null, press(t, 2.54));
    pointer(t, [
      [1.6, 803, 642],
      [2.54, 598, 827],
    ]);
  } else {
    let p = out(t, 2.55, 2.89);
    group(510, 571 + 24 * (1 - p), 1, 0, 1, () => {
      dot(0, -34, 62, soft);
      icon("Check", 0, -34, 57 * p + 0.01);
      txt("Thank you, Maya Chen!", 0, 96, 46, 600, pine, "center");
      txt(
        "Your signup for Clay Studio was received.",
        0,
        166,
        33,
        500,
        dim,
        "center",
      );
    });
  }
}
function checkin(t) {
  mast("Juniper Arts", "Check-in");
  txt("Clay Studio", 65, 239, 58, 600);
  dateLine(323);
  let times = [1.07, 1.93, 2.79],
    n = times.filter((time) => time <= t).length;
  txt(n + " present", 65, 436, 37, 600, pine);
  txt("3 registered", 955, 435, 31, 500, dim, "right");
  ["Maya Chen", "Leo Park", "Imani Day"].forEach((name, i) => {
    const y = 551 + 123 * i,
      active = i < n;
    box(65, y - 61, 890, 2, 0, border);
    dot(107, y, 40, [soft, "#fff2d9", "#e6eafa"][i]);
    txt(["MC", "LP", "ID"][i], 107, y, 26, 600, ink, "center");
    txt(name, 170, y, 34, 600);
    button(
      414,
      y - 38,
      199,
      76,
      "Present",
      active,
      active ? "Check" : null,
      press(t, times[i]),
    );
    button(629, y - 38, 148, 76, "Absent", false);
    button(793, y - 38, 162, 76, "Excused", false);
  });
  pointer(t, [
    [0.13, 865, 415],
    ...times.map((at, i) => [at, 575, 561 + 123 * i]),
  ]);
}
function report(t) {
  mast("Juniper Arts", "Reports");
  txt("Reports", 65, 239, 56, 600);
  button(708, 201, 246, 83, "Excel", true, "Download", press(t, 3.03));
  field(65, 346, 417, "Through", "May 16, 2026");
  field(503, 346, 452, "Event", t < 1.37 ? "All events" : "Clay Studio");
  icon("ChevronDown", 909, 417, 32);
  [
    ["Unique attendees", "3"],
    ["Contact hours", "4.5"],
  ].forEach(([s, value], i) => {
    const x = 65 + 455 * i;
    box(x, 505, 435, 221, 24, i ? pine : white, i ? null : border);
    txt(s, x + 31, 558, 34, 500, i ? white : dim);
    let p = out(t, 1.37, 1.84);
    txt(
      value,
      x + 28,
      648,
      90 + 8 * Math.sin(p * Math.PI),
      600,
      i ? white : ink,
    );
  });
  if (t >= 0.69 && t < 1.37) {
    panel(503, 466, 452, 143, 17);
    txt("All events", 527, 503, 30);
    box(511, 534, 436, 66, 10, soft);
    txt("Clay Studio", 527, 566, 31, 600, pine);
  }
  let p = out(t, 3.05, 3.39);
  group(0, 25 * (1 - p), 1, 0, p, () => {
    box(65, 752, 890, 92, 17, soft);
    icon("FileSpreadsheet", 116, 798, 43);
    txt("attendance-2026-05-16.xlsx", 160, 796, 34, 600, pine);
    icon("CircleCheck", 900, 798, 41);
  });
  pointer(t, [
    [0.01, 692, 510],
    [0.69, 908, 421],
    [1.37, 758, 569],
    [3.03, 876, 252],
  ]);
}
const pages = [setup, eventPage, sharing, signup, checkin, report];
function sequence(t) {
  wordmark(107, 151, 0.86);
  for (let i = 0; i < 6; i++) {
    let x = 110 + i * 95,
      p = ease(t, starts[i] - 0.2, starts[i] + 0.16);
    box(x, 280, 82, 8, 4, "#c7d9d0");
    if (p > 0.1) box(x, 280, 82 * p, 8, 4, pine);
  }
  panel(x0, y0, w, h, 42);
  for (let i = 0; i < 6; i++) {
    let a = i === 0 ? 1 : ease(t, starts[i] - 0.19, starts[i] + 0.19);
    let b = i === 5 ? 0 : ease(t, starts[i + 1] - 0.19, starts[i + 1] + 0.19);
    if (a <= 0 || b >= 1) continue;
    let local = Math.max(0, t - starts[i]);
    clipRect(x0, y0, w, h, 42, () => {
      group(x0 + w * (1 - a - b), y0, 1, 0, 1, () =>
        clipRect(0, 0, w, h, 0, () => pages[i](local)),
      );
    });
    const [first, second, one, two] = chapters[i];
    let alpha = ease(a, 0.48, 1) * (1 - ease(b, 0, 0.52));
    group(108, 0 + 37 * (1 - a) - 37 * b, 1, 0, alpha, () => {
      txt(first, 0, 443, i === 5 ? 88 : 99, 500, ink, "left", -0.061);
      txt(second, 0, 554, i === 5 ? 85 : 99, "serif", pine, "left", -0.057);
      txt(one, 3, 715, 42, 400, ink);
      txt(two, 3, 774, 42, 400, ink);
    });
  }
}
let lion = [];
function prepareLogo() {
  const mini = createCanvas(82, 77),
    ctx = mini.getContext("2d");
  ctx.drawImage(assets.css, 252, 251, 405, 379, 0, 0, 82, 77);
  let pix = ctx.getImageData(0, 0, 82, 77).data;
  for (let y = 0; y < 77; y += 2)
    for (let x = 0; x < 82; x += 2) {
      let i = (y * 82 + x) * 4;
      if (pix[i + 3] > 100)
        lion.push([x - 41, y - 38.5, pix[i] > 132 ? "#e6e9ed" : "#0d608e"]);
    }
}
function outro(t) {
  bg("silk");
  group(0, 0, 1, 0, ease(t, 0, 0.84), () => bg("ice"));
  let p = ease(t, 0.17, 1.64),
    fade = ease(t, 1.44, 1.9),
    lock = ease(t, 1.8, 2.55);
  group(960, 540 - 73 * lock, 1 - 0.34 * lock, 0, 1, () => {
    group(0, 0, 1, 0, (1 - fade) * ease(t, 0, 0.18), () => {
      lion.forEach(([x, y, k], i) => {
        let theta = i * 2.4 + 2.78 * t,
          r =
            1100 *
            Math.sin(Math.PI * clip(t / 1.79)) *
            (0.3 + (0.7 * (i % 107)) / 107);
        let f = ease(t, 0.12 + (i % 17) * 0.012, 1.32 + (i % 17) * 0.022);
        let dx = mix(r * Math.cos(theta), x * 5.65, f),
          dy = mix(0.66 * r * Math.sin(theta), y * 5.65, f);
        dot(dx, dy, 3 + 2 * (1 - p) * (i % 4), k);
      });
    });
    c.globalAlpha *= fade;
    c.drawImage(assets.css, 252, 251, 405, 379, -232, -217, 464, 434);
  });
  group(960, 709 + 40 * (1 - lock), 1, 0, lock, () =>
    txt(
      "Columbia Software Solutions",
      0,
      0,
      61,
      600,
      "#0d3853",
      "center",
      -0.048,
    ),
  );
}
function frame(t) {
  c.resetTransform();
  c.globalAlpha = 1;
  bg("silk");
  const entered = ease(t, 1.75, 2.14),
    exit = ease(t, 24.58, 25.08);
  if (entered < 1)
    group(0, -1080 * entered, 1, 0, 1, () =>
      clipRect(0, 0, 1920, 1080, 0, () => intro(t)),
    );
  if (entered > 0 && exit < 1)
    group(0, 1080 * (1 - entered) - 1080 * exit, 1, 0, 1, () => sequence(t));
  if (exit > 0)
    group(0, 1080 * (1 - exit), 1, 0, 1, () => outro((t - 24.58) * 1.28));
}
async function main() {
  for (const w of [400, 500, 600, 700, "serif"])
    GlobalFonts.registerFromPath("work/" + w + ".ttf", "D" + w);
  for (const key of [
    "b0",
    "b1",
    "b2",
    "b3",
    "b4",
    "silk",
    "night",
    "ice",
    "css",
  ])
    assets[key] = await loadImage(
      (key === "css" ? "" : "work/") + key + ".png",
    );
  prepareLogo();
  if (process.argv[2] === "sample") {
    for (const time of process.argv.slice(3)) {
      frame(+time);
      fs.writeFileSync(
        "work/f" + time + ".jpg",
        canvas.toBuffer("image/jpeg", 92),
      );
    }
  } else {
    for (let i = 0; i < 1680; i++) {
      frame(i / 60);
      if (!process.stdout.write(canvas.data()))
        await new Promise((r) => process.stdout.once("drain", r));
      if (i % 180 === 0) console.error(i / 60);
    }
  }
}
main();
