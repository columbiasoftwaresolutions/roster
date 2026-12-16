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
function brand(t, end = false) {
  let show = ease(t, 0.21, 0.95),
    vanish = end ? ease(t, 3.15, 3.9) : 0;
  let z = 1 + 0.027 * t;
  group(960, 540 - 41 * ease(t, 0.5, 1.25), z, 0, 1, () => {
    let x = -294 * show * (1 - ease(vanish, 0.28, 0.83));
    group(0, 0, 1, 0, 1 - ease(vanish, 0.51, 1), () =>
      mark(x, 0, 167, t, pine, vanish),
    );
    group(0, 0, 1, 0, show * (1 - ease(vanish, 0, 0.42)), () =>
      txt("Roster", 95, -9, 194, 600, ink, "center", -0.07),
    );
    let p = out(t, 0.65, 1.46) * (1 - vanish);
    group(0, 154 + 40 * (1 - p), 1, 0, p, () =>
      txt(
        end ? "Free and open source." : "For community programs.",
        0,
        0,
        48,
        400,
        dim,
        "center",
      ),
    );
  });
}
function opening(t) {
  let intro = out(t, 0, 0.74),
    expand = ease(t, 0.47, 1.54),
    sweep = ease(t, 2.47, 3.48);
  // Perspective ribbons scatter from one point, opening space for type.
  for (let j = 0; j < 6; j++)
    for (let i = -22; i <= 22; i++) {
      let u = i + 0.85 * t + j * 0.5,
        sign = j % 2 ? 1 : -1,
        layer = Math.floor(j / 2);
      let phase = 0.21 * u + layer * 0.63 + t * 1.3 + (j % 2) * 2;
      let p = expand * (1 - sweep);
      let x = 960 + u * (54 + layer * 20) * p,
        y =
          540 +
          sign * (245 + layer * 137 + Math.sin(phase) * (67 + layer * 24)) * p;
      let r = (17 + layer * 11) * (1 + 0.39 * Math.cos(phase)) * p;
      if (expand > 0)
        bead(x, y, r, [0, 1, 4, 0, 1, 0, 2, 4, 0][(i + 45 + j) % 9]);
    }
  let a = intro * (1 - ease(t, 0.5, 1.02));
  if (a > 0) {
    bead(960, 540, 107 * a);
    group(960, 540, a, 0, a, () => icon("Check", 0, 1, 99, white, 2.6));
  }
  for (const [i, s, x] of [
    [0, "Who", 391],
    [1, "showed", 750],
    [2, "up?", 1285],
  ]) {
    let p = out(t, 0.98 + i * 0.09, 1.59 + i * 0.09),
      v = ease(t, 2.52 + i * 0.06, 2.99 + i * 0.06);
    group(x, 528 + 92 * (1 - p) - 120 * v, 1, 0, p * (1 - v), () =>
      txt(
        s,
        0,
        0,
        151,
        i === 2 ? "serif" : 500,
        i === 2 ? pine : ink,
        "left",
        -0.063,
      ),
    );
  }
  if (t >= 3.12) brand(t - 3.12);
}
function title(t, first, second, side = false) {
  const x = side ? 1110 : 148;
  for (let i = 0; i < 2; i++) {
    let p = out(t, 0.06 + 0.14 * i, 0.78 + 0.14 * i);
    group(x, 462 + i * 118 + 65 * (1 - p), 1, 0, p, () =>
      txt(
        i ? second : first,
        0,
        0,
        107,
        i ? "serif" : 500,
        i ? pine : ink,
        "left",
        -0.058,
      ),
    );
  }
}
function setup(t) {
  title(t, "Make it", "yours.");
  let a = out(t, 0, 0.84),
    typed = "Juniper Arts".slice(0, Math.floor(clip((t - 0.45) / 1.07) * 12)),
    sel = t >= 2.26;
  group(
    1363 - (48 * t) / 4,
    550 + 140 * (1 - a),
    0.93 + 0.075 * a + 0.014 * t,
    0.03 * (1 - a),
    a,
    () => {
      panel(-398, -361, 796, 722);
      txt("Customize", -335, -277, 53, 600);
      field(-335, -182, 670, "Organization name", typed, t < 1.81);
      txt("Color palette", -335, -5, 26, 600);
      let colors = [
        "#415cb3",
        pine,
        "#984851",
        "#82368a",
        "#b95e33",
        "#23344c",
      ];
      colors.forEach((k, i) => {
        let x = -289 + i * 114;
        if (i === (sel ? 1 : 0)) {
          dot(x, 84, 46, k);
          dot(x, 84, 43, white);
        }
        dot(x, 84, 36, k);
        if (i === (sel ? 1 : 0)) icon("Check", x, 84, 35, white, 2.4);
      });
      box(-335, 174, 670, 2, 0, border);
      button(
        40,
        217,
        295,
        81,
        t >= 3.28 ? "Published" : "Publish changes",
        true,
        t >= 3.28 ? "Check" : null,
        Math.exp(-((t - 3.25) ** 2) / 0.008),
        sel ? pine : colors[0],
      );
      let p = ease(t, 1.3, 2.18),
        q = ease(t, 2.44, 3.17);
      cursor(
        427 - 598 * p + 345 * q,
        303 - 222 * p + 169 * q,
        t,
        t < 2.5 ? 2.26 : 3.25,
        ease(t, 1.31, 1.64) * (1 - ease(t, 3.35, 3.7)),
      );
    },
  );
}
function signup(t) {
  title(t, "Let people", "sign up.", true);
  let a = out(t, 0, 0.85);
  group(
    560 + (30 * t) / 4,
    537 + 104 * (1 - a),
    0.9 + 0.057 * a + 0.013 * t,
    -0.04 * (1 - a),
    a,
    () => {
      panel(-394, -432, 788, 864, 44);
      icon("Origami", -310, -358, 45);
      txt("Juniper Arts", -269, -358, 34, 600, pine);
      box(-394, -291, 788, 2, 0, border);
      txt("Clay Studio", -328, -209, 62, 600);
      icon("CalendarDays", -309, -129, 35, dim);
      txt("May 16   ·   4:00 PM   ·   90 min", -270, -129, 29, 500, dim);
      if (t < 3) {
        txt("Sign up", -328, -22, 40, 600);
        field(
          -328,
          56,
          656,
          "Full name",
          "Maya Chen".slice(0, Math.floor(9 * clip((t - 0.75) / 0.9))),
          t < 1.96,
        );
        button(
          -328,
          264,
          656,
          88,
          "Submit",
          true,
          null,
          Math.exp(-((t - 2.94) ** 2) / 0.008),
        );
        let p = ease(t, 1.62, 2.82);
        cursor(365 - 274 * p, 418 - 110 * p, t, 2.93, ease(t, 1.65, 2));
      } else {
        let p = out(t, 3, 3.5);
        group(0, 111 + 30 * (1 - p), p, 0, p, () => {
          dot(0, -25, 68, "#def6e9");
          icon("Check", 0, -25, 66);
          txt("Thank you, Maya!", 0, 108, 47, 600, pine, "center");
        });
      }
    },
  );
}
function attendance(t) {
  let p = out(t, 0, 0.73),
    pull = ease(t, 0.61, 1.88),
    exit = ease(t, 3.18, 4);
  let zoom = 0.88 + 0.13 * p + 0.135 * pull + exit * 2;
  group(
    960 - 12 * pull - 110 * exit,
    540 + 114 * (1 - p) - 23 * pull - 275 * exit,
    zoom,
    0,
    p * (1 - exit),
    () => {
      panel(-721, -410, 1442, 820);
      txt("Clay Studio", -648, -310, 64, 600);
      txt("May 16   ·   4:00 PM", -648, -232, 32, 500, dim);
      button(408, -339, 240, 77, "Walk-in", false, "Plus");
      box(-648, -164, 1296, 2, 0, border);
      txt((t >= 2.48 ? "2" : "1") + " present", -648, -99, 35, 600);
      txt("3 registered", 648, -99, 28, 500, dim, "right");
      ["Leo Park", "Maya Chen", "Imani Day"].forEach((name, i) => {
        let y = 20 + i * 137,
          active = !i || (i === 1 && t >= 2.48);
        box(-648, y - 67, 1296, 2, 0, border);
        dot(-603, y, 42, ["#ffefd9", "#dbf2e8", "#e9eafb"][i]);
        txt(["LP", "MC", "ID"][i], -603, y, 27, 600, ink, "center");
        txt(name, -531, y, 35, 600);
        let shift = active ? -118 * (i === 1 ? ease(t, 2.48, 2.8) : 1) : 0;
        button(
          90 + shift,
          y - 35,
          178,
          70,
          "Present",
          active,
          active && (i !== 1 || t > 2.7) ? "Check" : null,
          i === 1 ? Math.exp(-((t - 2.48) ** 2) / 0.008) : 0,
        );
        button(282 + shift, y - 35, 167, 70, "Absent", false);
        button(463 + shift, y - 35, 185, 70, "Excused", false);
        if (active) {
          box(557, y - 12, 24, 24, 5, white, dim);
          txt("Late", 592, y, 25);
        }
      });
      let q = ease(t, 1.28, 2.41);
      cursor(
        525 - 357 * q - 118 * ease(t, 2.48, 2.8),
        324 - 154 * q,
        t,
        2.48,
        ease(t, 1.28, 1.67) * (1 - ease(t, 2.57, 2.92)),
      );
    },
  );
  const a = ease(t, 3.15, 4);
  if (a) {
    dot(960, 540, 1120 * a, "#041c19");
    bead(960, 540, 105 * a);
    group(960, 540, a, 0, a, () => icon("Check", 0, 0, 99, white, 2.6));
  }
}
function tally(t) {
  bg("night");
  let up = ease(t, 0.12, 0.98),
    roll = ease(t, 1.36, 4.23),
    exit = ease(t, 5.46, 6);
  let count = 1 + Math.floor(247 * roll);
  group(
    960,
    540 - 154 * up + 55 * roll,
    1 - 0.17 * roll,
    0,
    (1 - exit) * ease(t, 0.41, 0.86),
    () => {
      const label = count + (count === 1 ? " visit" : " visits");
      txt(label, 0, 0, 188, 500, white, "center", -0.064);
    },
  );
  let dots = [];
  for (let i = 0; i < count; i++) {
    let col = i % 31,
      row = Math.floor(i / 31);
    let p = ease(t, 1.34 + (0.76 * i) / 247 + row * 0.09, 3.65 + row * 0.12);
    let spin = i * 2.4 + t * 1.52,
      depth = (Math.cos(spin) + 1) / 2;
    let x = mix(
      960 + Math.sin(spin) * (632 + 266 * depth),
      960 + (col - 15) * 48,
      p,
    );
    let y = mix(
      650 + Math.cos(spin * 3) * 132 + depth * 251,
      550 + row * 48,
      p,
    );
    let r = mix(12 + depth * 35, 17, p);
    let appear =
      i === 0 ? 1 : mix(out(247 * roll - i, 0, 9), 1, ease(t, 4.22, 4.48));
    let fly = ease(t, 1.23, 2.2);
    if (i === 0) {
      x = mix(960, x, fly);
      y = mix(540 + 121 * up, y, fly);
      r = mix(105, r, fly);
    }
    let k = i === 0 ? 0 : [1, 1, 1, 0, 0, 1, 4, 1, 2, 1, 1][i % 11];
    dots.push({ x, y: y - exit * (1200 + col * 10), r: r * appear, k });
  }
  dots.sort((a, b) => a.r - b.r).forEach((d) => bead(d.x, d.y, d.r, d.k));
  group(960, 540 + 121 * up, 1, 0, 1 - ease(t, 1.11, 1.4), () =>
    icon("Check", 0, 0, 99, white, 2.6),
  );
}
function reports(t) {
  let a = out(t, 0, 0.85),
    q = ease(t, 1.24, 2.59),
    dl = out(t, 2.85, 3.38);
  group(
    960 - 25 * q,
    540 + 164 * (1 - a) + 16 * q,
    0.87 + 0.13 * a + 0.115 * q,
    0,
    a,
    () => {
      panel(-811, -347, 1622, 694);
      txt("Reports", -741, -235, 66, 600);
      button(289, -279, 236, 82, "Export CSV", false, "Download");
      button(
        545,
        -279,
        195,
        82,
        "Excel",
        true,
        "Download",
        Math.exp(-((t - 2.8) ** 2) / 0.008),
      );
      icon("CalendarDays", -721, -113, 36);
      txt("May 1 – 31, 2026", -678, -113, 32);
      txt("All programs", -350, -113, 32);
      icon("ChevronDown", -140, -110, 27);
      txt("All locations", -64, -113, 32);
      icon("ChevronDown", 149, -110, 27);
      [
        "Unique attendees",
        "Total visits",
        "Sessions held",
        "Contact hours",
      ].forEach((label, i) => {
        let x = -741 + i * 375,
          p = out(t, 0.15 + i * 0.096, 0.92 + i * 0.096);
        group(x, -10 + 35 * (1 - p), 1, 0, p, () => {
          box(
            0,
            0,
            354,
            270,
            25,
            i === 1 ? pine : white,
            i === 1 ? null : border,
          );
          txt(label, 29, 57, 30, 500, i === 1 ? white : dim);
          txt(
            ["96", "248", "24", "372"][i],
            27,
            164,
            92,
            600,
            i === 1 ? white : ink,
          );
        });
      });
      cursor(
        298 + 352 * q,
        370 - 600 * q,
        t,
        2.8,
        ease(t, 1.25, 1.6) * (1 - ease(t, 2.89, 3.09)),
      );
      group(177, -141 - 35 * (1 - dl), 1, 0, dl, () => {
        panel(0, 0, 567, 104, 22);
        icon("FileSpreadsheet", 47, 52, 40);
        txt("attendance-2026-05-31.xlsx", 86, 51, 28, 500);
        icon("CircleCheck", 518, 52, 37);
      });
    },
  );
}
function closing(t) {
  // A rotating, breathing torus of visit markers frames the product lockup.
  let parts = [];
  for (let i = 0; i < 418; i++) {
    let a = (i / 418) * tau + 0.31 * t,
      b = (i / 418) * tau * 11 + 0.92 * t;
    let radius = 1 + 0.18 * Math.cos(b),
      z = 0.5 + 0.5 * Math.sin(b);
    let p = out(t, 0, 0.83),
      v = ease(t, 3.15, 4);
    let x = 960 + Math.cos(a) * 961 * radius * (1.53 - 0.53 * p) * (1 - v);
    let y = 540 + Math.sin(a) * 602 * radius * (1.53 - 0.53 * p) * (1 - v);
    parts.push([
      x,
      y,
      (7 + z * z * 32) * (1 - v),
      [1, 0, 4, 1, 1, 0, 1, 2, 4][i % 9],
    ]);
  }
  parts.sort((a, b) => a[2] - b[2]).forEach((a) => bead(...a));
  brand(t, true);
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
  function leave(p, draw) {
    const z = 1 - 0.135 * p;
    group(960 * (1 - z), 540 * (1 - z) - 220 * p, z, 0, 1 - p, draw);
  }
  bg("silk");
  if (t < 6) leave(ease(t, 5.53, 6), () => opening(t));
  if (t >= 5.78 && t < 10)
    leave(ease(t, 9.6, 10), () =>
      setup(t - 6 + 0.22 * (1 - ease(t, 5.78, 6.5))),
    );
  if (t >= 9.83 && t < 14)
    leave(ease(t, 13.62, 14), () =>
      signup(t - 10 + 0.17 * (1 - ease(t, 9.83, 10.7))),
    );
  if (t >= 13.82 && t < 18)
    attendance(t - 14 + 0.18 * (1 - ease(t, 13.82, 14.7)));
  if (t >= 18 && t < 24) tally(t - 18);
  if (t >= 23.63 && t < 28) {
    if (t < 24) group(0, 0, 1, 0, ease(t, 23.63, 24), () => bg("silk"));
    leave(ease(t, 27.62, 28), () =>
      reports(t - 24 + 0.27 * (1 - ease(t, 23.73, 24.8))),
    );
  }
  if (t >= 27.83 && t < 32) closing(t - 27.83 - 0.17 * ease(t, 27.83, 28.8));
  if (t >= 32) outro(t - 32);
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
    for (let i = 0; i < 2160; i++) {
      frame(i / 60);
      if (!process.stdout.write(canvas.data()))
        await new Promise((r) => process.stdout.once("drain", r));
      if (i % 180 === 0) console.error(i / 60);
    }
  }
}
main();
