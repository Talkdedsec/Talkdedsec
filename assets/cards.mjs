import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const DIR = "v1";

const SANS = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Marka yeşili (#B6FF00) vurgu, grafit zemin. accent kenar çizgisinin üstü, accent2 altı.
const THEMES = {
  light: { bg: "#FFFFFF", card: "#FCFCFD", line: "#E3E5E8", text: "#0B0C0E", muted: "#5E636A", faint: "#A2A7AE", ghost: "#F0F1F3", accent: "#4F7A00", accent2: "#B6FF00", ring: "#4F7A00" },
  dark: { bg: "#0D1117", card: "#11151B", line: "#252A32", text: "#F2F4F7", muted: "#9AA1AB", faint: "#5D646E", ghost: "#171C24", accent: "#B6FF00", accent2: "#4F7A00", ring: "#B6FF00" },
};
const BRAND = "#B6FF00";
// Logonun 59x32 karakterlik dökümü; logo.png değişirse yeniden üretilmeli.
const ASTAR = ["", "", "", "                            :", "                           :+:", "                          :+++::", "                         :++++++:", "                        :++++++++:", "                      ::++++++++++:       ::        ::::", "                     :+++++++++++++: :                :+:", "                    :+++++++++++++++:                :+:", "                   :+:++++++::+++++++:              :+:", "         ::::::::::+: :++++:  :+++++++:::::::::::  :::", "     ::::++++++++++:   :++:    :+++++++++++++++++:::", "       :++++++++++:     ::     :++++++++++++++++::", "        ::++++++++:     ::     :++++++++++++++::", "          ::++++++:     ::     :++++++++++++::", "            :++++++:   :+:     :++++++++++::", "          :  ::++++:  :+++:  ::+++++++++::", "        :      :++++::+++++::++++++++++:", "      :       :+++++++++++++++++++++++++:", "    ::       :+++++++++++++++++++++++++++:", "   :+:       :+++++++++++++++++++++++++++:", "  :++:      :++++++++++++::::::+++++++++++:", "  ::++::::::++++++++++:::      :::++++++++:", "    :::::  :++++++::::            ::::+++++:", "           :+++:::                    :::+++:", "          :::::                          ::::", "          :                                 ::", "", "", ""];
const LOGO = "data:image/png;base64," + readFileSync(join(OUT, "logo.png")).toString("base64");

function card(theme, { w, h, kicker, title, lines, meta, big, link }, delay) {
  const c = THEMES[theme];
  const pad = 28;
  let g = `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="8" fill="${c.card}" stroke="${c.line}" stroke-width="1.5"/>`;
  g += `<path d="M9 1 H2.5 A1.5 1.5 0 0 0 1 2.5 V${h - 2.5} A1.5 1.5 0 0 0 2.5 ${h - 1} H9 Z" fill="url(#edge)"/>`;
  g += `<g clip-path="url(#bar)"><rect class="run" x="1" y="-70" width="8" height="70" fill="url(#glow)"/></g>`;

  if (big) {
    g += `<text x="${w - pad}" y="${h - 40}" text-anchor="end" font-family="${SANS}" font-size="${w > 500 ? 74 : 58}" font-weight="300" letter-spacing="-3" fill="${c.ghost}">${esc(big)}</text>`;
  }

  let y = pad + 13;
  if (kicker) {
    g += `<text x="${pad}" y="${y}" font-family="${MONO}" font-size="10.5" letter-spacing="2.6" fill="${c.accent}">${esc(kicker.toUpperCase())}</text>`;
    y += 33;
  }
  g += `<text x="${pad}" y="${y + 7}" font-family="${SANS}" font-size="22" font-weight="500" letter-spacing="-.35" fill="${c.text}">${esc(title)}</text>`;
  if (link) {
    g += `<text x="${w - pad}" y="${pad + 13}" text-anchor="end" font-family="${SANS}" font-size="15" fill="${c.faint}" class="nudge">↗</text>`;
  }
  y += 37;
  lines.forEach((ln) => {
    g += `<text x="${pad}" y="${y}" font-family="${SANS}" font-size="14.5" fill="${c.muted}">${esc(ln)}</text>`;
    y += 22;
  });
  if (meta) {
    g += `<text x="${pad}" y="${h - pad + 5}" font-family="${MONO}" font-size="10.5" letter-spacing="1.5" fill="${c.faint}">${esc(meta)}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<defs><linearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${c.accent}"/><stop offset="1" stop-color="${c.accent2}"/></linearGradient>
<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.text}" stop-opacity="0"/><stop offset=".5" stop-color="${c.text}" stop-opacity=".85"/><stop offset="1" stop-color="${c.text}" stop-opacity="0"/></linearGradient>
<clipPath id="bar"><path d="M9 1 H2.5 A1.5 1.5 0 0 0 1 2.5 V${h - 2.5} A1.5 1.5 0 0 0 2.5 ${h - 1} H9 Z"/></clipPath></defs>
<style>
  @keyframes run { 0% { transform: translateY(0) } 45%,100% { transform: translateY(${h + 70}px) } }
  @keyframes nudge { 0%,70%,100% { transform: none } 82% { transform: translate(3px,-3px) } }
  .run { animation: run 5.5s ${(delay || 0).toFixed(1)}s cubic-bezier(.4,0,.2,1) infinite }
  .nudge { animation: nudge 5.5s ${(delay || 0).toFixed(1)}s ease-in-out infinite }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
</style>
<rect width="${w}" height="${h}" fill="${c.bg}"/>
${g}
</svg>`;
}

// Yıldız ve arkasındaki ASCII hale: afişte ve sayfa sonunda aynı öğe kullanılır.
// Hale yıldızın 1.4 katıdır; satırları sırayla parlayıp sönerek aşağı doğru bir dalga yapar. Yıldız süzülür ve göz kırpar.
const MASCOT_CSS = `  @keyframes show { from { opacity: 0 } to { opacity: 1 } }
  @keyframes float { 0%,100% { transform: translateY(-6px) } 50% { transform: translateY(6px) } }
  @keyframes wink { 0%,91%,100% { transform: scaleY(0) } 94%,96% { transform: scaleY(1) } }
  @keyframes glow { 0%,100% { opacity: .22 } 50% { opacity: 1 } }
  .box { transform-box: fill-box }
  .row { opacity: .22; animation: glow 3.6s ease-in-out infinite }
  .aura { animation: show 1.6s 1s both }
  .float { animation: float 6s 1.5s ease-in-out infinite }
  .lid { transform-origin: center; transform: scaleY(0); animation: wink 5.2s 2.4s ease-in-out infinite }`;

function mascot(c, cx, cy) {
  const acw = 424 / 59, lh = 424 / 32, ax = cx - 212, ay = cy - 206;
  const aura = ASTAR.map((row, r) => {
    const runs = [...row.matchAll(/\S+/g)].map((m) => `<text x="${(ax + m.index * acw).toFixed(1)}" y="${(ay + (r + 0.8) * lh).toFixed(1)}" textLength="${(m[0].length * acw).toFixed(1)}" lengthAdjust="spacingAndGlyphs">${esc(m[0])}</text>`).join("");
    return runs && `<g class="row" style="animation-delay:${(r * 0.11 - 4).toFixed(2)}s">${runs}</g>`;
  }).join("");
  return `<g class="aura" font-family="${MONO}" font-size="12.5" font-weight="700" fill="${c.accent}">${aura}</g>
  <g class="box land">
    <image x="${cx - 150}" y="${cy - 150}" width="300" height="300" href="${LOGO}"/>
    <ellipse class="box lid" cx="${cx - 41.9}" cy="${cy - 3.5}" rx="13.5" ry="31.6" fill="${BRAND}"/>
    <ellipse class="box lid" cx="${cx - 5.6}" cy="${cy - 4.7}" rx="14.8" ry="32.8" fill="${BRAND}"/>
  </g>`;
}

function foot(theme) {
  const c = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="440" viewBox="0 0 440 440" role="img" aria-label="Talkdedsec">
<style>
${MASCOT_CSS}
  @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
</style>
<rect width="440" height="440" fill="${c.bg}"/>
<g class="float">
  ${mascot(c, 220, 216)}
</g>
</svg>`;
}

// Afiş: yazı blok silmeyle açılır, yıldız yerine oturur, hafifçe süzülür ve göz kırpar.
// GitHub görseli <img> ile gösterdiği için yalnız CSS ve SMIL animasyonu çalışır; betik yok.
function hero(theme, s) {
  const c = THEMES[theme];
  const h = 430, cx = 1025, cy = 215;
  const ease = "cubic-bezier(.16,1,.3,1)";
  const typed = s.foot.length, cw = 8.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="${h}" viewBox="0 0 1280 ${h}" role="img" aria-label="Talkdedsec">
<defs>
<radialGradient id="wash" cx="0" cy="0" r="1" gradientTransform="translate(300 205) scale(760 330)">
<stop offset="0" stop-color="${c.accent}" stop-opacity="${theme === "dark" ? ".07" : ".045"}"/>
<stop offset="1" stop-color="${c.accent}" stop-opacity="0"/></radialGradient>
</defs>
<style>
  @keyframes wipe { 0% { transform: translateX(0) scaleX(0) } 48%,52% { transform: translateX(0) scaleX(1) } 100% { transform: translateX(400px) scaleX(0) } }
  @keyframes track { from { opacity: 0; letter-spacing: 14px } to { opacity: 1; letter-spacing: 4.6px } }
  @keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }
  @keyframes rise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
  @keyframes land { from { opacity: 0; transform: scale(.45) rotate(-38deg) } to { opacity: 1; transform: none } }
  @keyframes blink { 0%,46% { opacity: 1 } 47%,100% { opacity: 0 } }
${MASCOT_CSS}
  .wipe { transform-origin: left; transform: scaleX(0); animation: wipe 1.1s .25s ${ease} both }
  .word { animation: show .01s .78s both }
  .eyebrow { animation: track 1.2s .1s ${ease} both }
  .rule { transform-origin: left; animation: grow 1.1s .7s ${ease} both }
  .r { animation: rise .9s ${ease} both }
  .land { transform-origin: center; animation: land 1.3s .2s cubic-bezier(.34,1.56,.64,1) both }
  @keyframes sweep { 0% { transform: translateX(-170px); opacity: 0 } 22% { opacity: .5 } 100% { transform: translateX(580px); opacity: 0 } }
  .sw { animation: sweep 3.8s 2.2s ease-in-out infinite }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
</style>
<rect width="1280" height="${h}" fill="${c.bg}"/>
<rect width="1280" height="${h}" fill="url(#wash)"/>
<g class="float">
  ${mascot(c, cx, cy)}
</g>
<rect x="0" y="0" width="1280" height="1" fill="${c.line}"/>
<rect x="0" y="${h - 1}" width="1280" height="1" fill="${c.line}"/>
<text class="eyebrow" x="96" y="126" font-family="${MONO}" font-size="12" letter-spacing="4.6" fill="${c.accent}">${esc(s.eyebrow)}</text>
<g class="word"><text x="93" y="228" font-family="${SANS}" font-size="94" font-weight="300" letter-spacing="-3.8" fill="${c.text}">Talkdedsec</text></g>
<rect class="box wipe" x="90" y="148" width="400" height="100" fill="${BRAND}"/>
<rect class="box rule" x="96" y="254" width="560" height="2" fill="${c.accent}"/>
<clipPath id="bc"><rect x="96" y="251" width="560" height="8"/></clipPath>
<g clip-path="url(#bc)"><rect class="sw" x="96" y="251" width="150" height="8" fill="${c.text}" opacity="0"/></g>
<g class="r" style="animation-delay:1.05s"><text x="96" y="308" font-family="${SANS}" font-size="21" fill="${c.muted}">${esc(s.sub1)}</text></g>
<text x="96" y="${h - 36}" font-family="${MONO}" font-size="12" letter-spacing="1.6" fill="${c.faint}">${esc(s.foot)}</text>
<rect x="${(96 + typed * cw).toFixed(1)}" y="${h - 46}" width="8" height="13" fill="${c.accent}" style="animation:blink 1.15s step-end infinite"/>
</svg>`;
}

function metrics(theme, items) {
  const c = THEMES[theme];
  const w = 1280, h = 172;
  const colW = w / items.length;
  let g = "";
  items.forEach((it, i) => {
    const x = colW * i + colW / 2;
    if (i > 0) g += `<rect x="${(colW * i).toFixed(1)}" y="40" width="1" height="92" fill="${c.line}"/>`;
    g += `<text x="${x.toFixed(1)}" y="96" text-anchor="middle" font-family="${SANS}" font-size="52" font-weight="300" letter-spacing="-2" fill="${c.text}" class="num" style="animation-delay:${(i * 0.18).toFixed(2)}s">${esc(it.v)}</text>`;
    g += `<text x="${x.toFixed(1)}" y="122" text-anchor="middle" font-family="${MONO}" font-size="11" letter-spacing="2.6" fill="${c.muted}">${esc(it.k.toUpperCase())}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(items.map((i) => `${i.v} ${i.k}`).join(", "))}">
<rect width="${w}" height="${h}" fill="${c.bg}"/>
<rect x="0" y="0" width="${w}" height="1" fill="${c.line}"/>
<rect x="0" y="${h - 1}" width="${w}" height="1" fill="${c.line}"/>
<style>
  @keyframes num { 0% { opacity: 0; transform: translateY(16px) } 9%,92% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(-10px) } }
  .num { animation: num 9s cubic-bezier(.16,1,.3,1) infinite both }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
</style>
${g}
</svg>`;
}

function heading(theme, text) {
  const c = THEMES[theme];
  const w = 1280, h = 56;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}">
<rect width="${w}" height="${h}" fill="${c.bg}"/>
<style>
  @keyframes dash { 0%,100% { transform: scaleX(1) } 50% { transform: scaleX(.45) } }
  @keyframes line { 0% { transform: translateX(0); opacity: 0 } 10% { opacity: 1 } 60%,100% { transform: translateX(${w}px); opacity: 0 } }
  .dash { transform-box: fill-box; transform-origin: left; animation: dash 4s ease-in-out infinite }
  .line { animation: line 7s ease-in-out infinite }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
</style>
<rect class="dash" x="0" y="34" width="18" height="2" fill="${c.accent}"/>
<text x="30" y="41" font-family="${MONO}" font-size="12.5" letter-spacing="3.4" fill="${c.text}">${esc(text.toUpperCase())}</text>
<rect x="${30 + text.length * 11.2}" y="35" width="${w - 30 - text.length * 11.2}" height="1" fill="${c.line}"/>
<rect class="line" x="${30 + text.length * 11.2}" y="35" width="90" height="1" fill="${c.accent}"/>
</svg>`;
}

function rule(theme) {
  const c = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1" viewBox="0 0 1280 1" role="presentation"><rect width="1280" height="1" fill="${c.line}"/></svg>`;
}

const HERO = {
  eyebrow: "INDEPENDENT SOFTWARE STUDIO",
  sub1: "Software for Windows and the web.",
  foot: "talkdedsec.com",
};

const METRICS = [
  { v: "274", k: "dev tools" },
  { v: "212", k: "games" },
];

const W2 = 636, W3 = 418;

const CARDS = {
  "site-main": { w: W3, h: 200, link: 1, kicker: "studio", title: "talkdedsec.com", lines: ["Tools, games, portfolio,", "notes and CTF writeups.", "Turkish and English."], meta: "NEXT.JS" },
  "site-projects": { w: W3, h: 200, link: 1, kicker: "portfolio", title: "projects.talkdedsec.com", lines: ["Portfolio in a desktop-OS", "interface: security tools,", "CLI and desktop apps."], meta: "TYPESCRIPT" },
  "site-ornek": { w: W3, h: 200, link: 1, kicker: "demos", title: "ornek.talkdedsec.com", lines: ["Live demos of the site", "templates on sale."], meta: "NEXT.JS" },

  "cat-tools": { w: W2, h: 200, link: 1, big: "274", kicker: "browser", title: "Developer tools", lines: ["Hashing, base64, JWT, regex, subnet maths, encoding,", "text processing and data formats.", "Runs entirely in the browser."], meta: "TALKDEDSEC.COM/TOOLS" },
  "cat-games": { w: W2, h: 200, link: 1, big: "212", kicker: "browser", title: "Games", lines: ["Puzzle, strategy, reflex, memory and word games,", "plus larger terminal and sandbox titles."], meta: "TALKDEDSEC.COM/GAMES" },

  "feat-sentinel": { w: W3, h: 224, link: 1, kicker: "security", title: "tlk-sentinel", lines: ["Reads your logs, spots the", "attack, bans the source and", "shows you what happened."], meta: "TYPESCRIPT · NODE · LINUX" },
  "feat-visual": { w: W3, h: 224, link: 1, kicker: "windows", title: "Talkdedsec Visual", lines: ["Whole-screen colour engine", "written to the display gamma", "ramp. Brightness, contrast,", "gamma and night vision."], meta: "RUST · SLINT · WIN32" },
  "feat-wymcmd": { w: W3, h: 224, link: 1, kicker: "forensics", title: "Why My CMD Opened", lines: ["A console flashed and", "vanished. This says what", "started it, hours later."], meta: "C# · .NET 10 · ETW" },

  "pil-desktop": { w: 300, h: 214, kicker: "01", title: "Desktop", lines: ["Windows apps and local", "utilities with installers", "and update channels."], meta: "RUST · C# · TAURI" },
  "pil-web": { w: 300, h: 214, kicker: "02", title: "Web", lines: ["Product sites and", "storefronts. Bilingual,", "server-rendered."], meta: "NEXT.JS · PRISMA" },
  "pil-systems": { w: 300, h: 214, kicker: "03", title: "Systems", lines: ["Licensing, releases and", "deploys, self-hosted", "on Linux."], meta: "NODE · LINUX · NGINX" },
  "pil-interactive": { w: 300, h: 214, kicker: "04", title: "Interactive", lines: ["Browser games, puzzles", "and sandbox titles that", "run in the browser."], meta: "TYPESCRIPT · CANVAS" },
};

const HEADINGS = { "h-featured": "Featured", "h-sites": "Sites", "h-catalogue": "Catalogue", "h-oss": "Open source", "h-stack": "Stack" };

const dir = join(OUT, DIR);
mkdirSync(dir, { recursive: true });
for (const theme of ["light", "dark"]) {
  writeFileSync(join(dir, `hero-${theme}.svg`), hero(theme, HERO));
  writeFileSync(join(dir, `foot-${theme}.svg`), foot(theme));
  writeFileSync(join(dir, `metrics-${theme}.svg`), metrics(theme, METRICS));
  writeFileSync(join(dir, `rule-${theme}.svg`), rule(theme));
  // Yan yana kartlarda ışık sırayla aksın diye her karta sırasına göre gecikme verilir.
  Object.entries(CARDS).forEach(([name, spec], i) => writeFileSync(join(dir, `${name}-${theme}.svg`), card(theme, spec, (i % 4) * 0.45)));
  for (const [name, text] of Object.entries(HEADINGS)) writeFileSync(join(dir, `${name}-${theme}.svg`), heading(theme, text));
}
console.log("cards built");
