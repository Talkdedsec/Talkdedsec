import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { THEMES, card } from "../assets/cards.mjs";

const USER = process.env.PROFILE_USER || "Talkdedsec";
const TOKEN = process.env.GITHUB_TOKEN;
const START = "<!-- OSS:START -->";
const END = "<!-- OSS:END -->";

const OVERRIDES = (() => {
  try {
    return JSON.parse(readFileSync("assets/repos.json", "utf8"));
  } catch {
    return {};
  }
})();

const TEXT = {
  "README.md": {
    lang: "en",
    locale: "en-GB",
    downloads: "DOWNLOADS",
    empty: "Nothing public yet. Repositories are opened one at a time.",
    synced: (d) => `Synced ${d} · public repositories only`,
  },
  "README.tr.md": {
    lang: "tr",
    locale: "tr-TR",
    downloads: "İNDİRME",
    empty: "Henüz public depo yok. Depolar tek tek açılıyor.",
    synced: (d) => `${d} tarihinde eşitlendi · yalnızca açık depolar`,
  },
};

TEXT["PROJECTS.md"] = TEXT["README.md"];
TEXT["PROJECTS.tr.md"] = TEXT["README.tr.md"];

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "talkdedsec-profile",
      ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`${path} → ${res.status} ${await res.text()}`);
  return res.json();
}

const repos = (await api(`/users/${USER}/repos?per_page=100&sort=pushed`))
  .filter((r) => !r.private && !r.fork && !r.archived && r.name.toLowerCase() !== USER.toLowerCase() && !OVERRIDES[r.name]?.hidden)
  .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));

// Release asset downloads, summed over every published release.
for (const r of repos) {
  const rels = await api(`/repos/${USER}/${r.name}/releases?per_page=100`);
  r.downloads = rels.reduce((n, rel) => n + rel.assets.reduce((m, a) => m + a.download_count, 0), 0);
}

// Each repository is one SVG row in the cards' visual language; a markdown table cannot be styled.
const ROWS = "assets/v1/oss";
const SANS = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// At most `keep` lines of ~66 characters; the rest is cut with an ellipsis.
function wrap(s, max = 66, keep = 2) {
  const lines = [""];
  for (const w of String(s ?? "").replace(/\s+/g, " ").trim().split(" ")) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if (cur.length + 1 + w.length <= max) lines[lines.length - 1] = `${cur} ${w}`;
    else lines.push(w);
  }
  if (lines.length > keep) lines.splice(keep - 1, lines.length - keep + 1, `${lines[keep - 1].slice(0, max - 1).replace(/[\s,;:.]+$/, "")}…`);
  return lines.filter(Boolean);
}

function row(theme, r, about, dl, i) {
  const c = THEMES[theme];
  const lines = wrap(about);
  const y0 = lines.length > 1 ? 43 : 55;
  const delay = ((i % 6) * 0.5).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="96" viewBox="0 0 1280 96" role="img" aria-label="${esc(r.name)}">
<style>
  @keyframes pass { 0% { transform: translateX(0); opacity: 0 } 8% { opacity: 1 } 45%,100% { transform: translateX(1280px); opacity: 0 } }
  @keyframes tick { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(.45) } }
  @keyframes nudge { 0%,70%,100% { transform: none } 82% { transform: translate(3px,-3px) } }
  .pass { animation: pass 7s ${delay}s ease-in-out infinite }
  .tick { transform-box: fill-box; transform-origin: center; animation: tick 4s ${delay}s ease-in-out infinite }
  .nudge { animation: nudge 7s ${delay}s ease-in-out infinite }
</style>
<rect width="1280" height="96" fill="${c.bg}"/>
<rect x="0" y="95" width="1280" height="1" fill="${c.line}"/>
<rect class="pass" x="-140" y="95" width="140" height="1" fill="${c.accent}" opacity="0"/>
<rect class="tick" x="4" y="30" width="3" height="36" rx="1.5" fill="${c.accent}"/>
<text x="30" y="${r.stargazers_count ? 48 : 56}" font-family="${SANS}" font-size="28" font-weight="700" letter-spacing="-.3" fill="${c.text}">${esc(r.name)}</text>
${r.stargazers_count ? `<text x="30" y="76" font-family="${MONO}" font-size="18" letter-spacing="1" fill="${c.faint}"><tspan fill="${c.accent}">★</tspan> ${r.stargazers_count}</text>` : ""}
${lines.map((l, n) => `<text x="360" y="${y0 + n * 29}" font-family="${SANS}" font-size="22" fill="${c.muted}">${esc(l)}</text>`).join("\n")}
${dl ? `<text x="1196" y="57" text-anchor="end" font-family="${SANS}" font-size="26" font-weight="300" letter-spacing="-.5" fill="${c.text}"><tspan font-family="${MONO}" font-size="15" fill="${c.accent}">↓ </tspan>${esc(dl)}</text>` : ""}
<text class="nudge" x="1244" y="56" font-family="${SANS}" font-size="17" fill="${c.faint}">↗</text>
</svg>`;
}

// Every public repository, most downloaded first: big cards, then two mid cards, then three columns with hairlines between them.
const GRID = { cols: 3, w: 427, h: 204, max: 34, lines: 3 };
const ranked = [...repos].sort((a, b) => b.downloads - a.downloads || b.stargazers_count - a.stargazers_count);
// A repository that passes this many downloads leaves the grid and gets a full-width card above it.
const BIG_FROM = 1000;
const stars = ranked.filter((r) => r.downloads >= BIG_FROM);
const rest = ranked.filter((r) => r.downloads < BIG_FROM);
const mid = rest.slice(0, 2);
const top = rest.slice(2);

// Narrows the measure a little when the last line would hold a single short word.
function wrapEven(s) {
  const base = wrap(s, GRID.max, GRID.lines);
  if (base.length < 2 || base.at(-1).length > 8) return base;
  for (let m = GRID.max - 1; m > GRID.max - 7; m--) {
    const l = wrap(s, m, GRID.lines);
    if (l.length === base.length && l.at(-1).length > 8 && !l.at(-1).endsWith("…")) return l;
  }
  return base;
}

function bigCard(theme, r, about, t, i) {
  const c = THEMES[theme];
  const w = 1280, h = 232;
  const size = Math.min(50, Math.floor((50 * 24) / r.name.length));
  const meta = [(r.language ?? "").toUpperCase(), r.stargazers_count ? `★ ${r.stargazers_count.toLocaleString(t.locale)}` : ""].filter(Boolean).join("   ·   ");
  const delay = (i * 0.45).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(r.name)}">
<defs>
  <linearGradient id="glow" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${c.accent}" stop-opacity="0"/><stop offset="1" stop-color="${c.accent}" stop-opacity=".13"/></linearGradient>
  <clipPath id="r"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8"/></clipPath>
</defs>
<style>
  @keyframes tick { 0%,100% { opacity: 1 } 50% { opacity: .55 } }
  .edge { animation: tick 4s ${delay}s ease-in-out infinite }
</style>
<rect width="${w}" height="${h}" fill="${c.bg}"/>
<g clip-path="url(#r)">
  <rect width="${w}" height="${h}" fill="${c.card}"/>
  <rect x="${w / 2}" width="${w / 2}" height="${h}" fill="url(#glow)"/>
  <rect class="edge" width="10" height="${h}" fill="${c.accent}"/>
</g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8" fill="none" stroke="${c.line}" stroke-width="1.5"/>
<text x="44" y="78" font-family="${SANS}" font-size="${size}" font-weight="700" letter-spacing="-1" fill="${c.text}">${esc(r.name)}</text>
${wrap(about, 62, 2).map((l, n) => `<text x="44" y="${120 + n * 32}" font-family="${SANS}" font-size="24" fill="${c.muted}">${esc(l)}</text>`).join("\n")}
<text x="44" y="${h - 28}" font-family="${MONO}" font-size="17" letter-spacing="1" fill="${c.muted}" xml:space="preserve">${esc(meta)}</text>
<text x="${w - 32}" y="42" text-anchor="end" font-family="${MONO}" font-size="24" fill="${c.muted}">↗</text>
<text x="${w - 40}" y="142" text-anchor="end" font-family="${SANS}" font-size="96" font-weight="700" letter-spacing="-3" fill="${c.accent}">${esc(r.downloads.toLocaleString(t.locale))}</text>
<text x="${w - 42}" y="182" text-anchor="end" font-family="${MONO}" font-size="19" letter-spacing="4" fill="${c.muted}">↓ ${t.downloads}</text>
</svg>`;
}

function bigCards(t) {
  if (!stars.length) return [];
  return ["<p>", ...stars.map((r, i) => {
    const long = OVERRIDES[r.name]?.[t.lang] ?? r.description ?? "";
    const about = wrap(long, 62, 2).at(-1)?.endsWith("…") ? (OVERRIDES[r.name]?.short?.[t.lang] ?? long) : long;
    const src = `${ROWS}/big-${r.name}-${t.lang}`;
    for (const theme of Object.keys(THEMES)) writeFileSync(`${src}-${theme}.svg`, bigCard(theme, r, about, t, i));
    return `<a href="${r.html_url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img width="100%" src="${src}-light.svg" alt="${esc(`${r.name}: ${about}`)}"></picture></a>`;
  }), "</p>", ""];
}

function midCards(t) {
  return ['<p align="center">', ...mid.map((r, i) => {
    const about = OVERRIDES[r.name]?.short?.[t.lang] ?? OVERRIDES[r.name]?.[t.lang] ?? r.description ?? "";
    const src = `${ROWS}/mid-${r.name}-${t.lang}`;
    const spec = { w: 628, h: 200, link: 1, title: r.name, lines: wrap(about, 54, 2), meta: (r.language ?? "").toUpperCase(), dl: r.downloads.toLocaleString(t.locale) };
    for (const theme of Object.keys(THEMES)) writeFileSync(`${src}-${theme}.svg`, card(theme, spec, i * 0.45));
    return `  <a href="${r.html_url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img width="49.3%" src="${src}-light.svg" alt="${esc(`${r.name}: ${about}`)}"></picture></a>`;
  }), "</p>", "", `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/v1/h-oss-dark.svg"><img width="100%" src="assets/v1/h-oss-light.svg" alt="Open source"></picture>`, ""];
}

function cell(theme, r, about, dl, i) {
  const c = THEMES[theme];
  const { w, h, cols } = GRID;
  const col = i % cols;
  const x = col ? 26 : 8, right = col === cols - 1 ? w - 8 : w - 26;
  const last = Math.floor(i / cols) === Math.floor((top.length - 1) / cols);
  const delay = ((i % 6) * 0.5).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(r.name)}">
<style>
  @keyframes tick { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(.45) } }
  .tick { transform-box: fill-box; transform-origin: center; animation: tick 4s ${delay}s ease-in-out infinite }
</style>
<rect width="${w}" height="${h}" fill="${c.bg}"/>
${col < cols - 1 ? `<rect x="${w - 1.5}" y="0" width="1.5" height="${h}" fill="${c.line}"/>` : ""}
${last ? "" : `<rect x="0" y="${h - 1.5}" width="${w}" height="1.5" fill="${c.line}"/>`}
<rect class="tick" x="${x}" y="27" width="3.5" height="26" rx="1.7" fill="${c.accent}"/>
<text x="${x + 16}" y="49" font-family="${SANS}" font-size="${r.name.length > 21 ? Math.max(14, Math.floor((25 * 21) / r.name.length)) : 25}" font-weight="700" letter-spacing="-.3" fill="${c.text}">${esc(r.name)}</text>
${wrapEven(about).map((l, n) => `<text x="${x + 16}" y="${84 + n * 28}" font-family="${SANS}" font-size="21.5" fill="${c.muted}">${esc(l)}</text>`).join("\n")}
<text x="${x + 16}" y="${h - 22}" font-family="${MONO}" font-size="15.5" letter-spacing="1" fill="${c.muted}">${esc((r.language ?? "").toUpperCase())}</text>
${dl ? `<text x="${right}" y="${h - 21}" text-anchor="end" font-family="${SANS}" font-size="21" font-weight="500" fill="${c.text}"><tspan font-family="${MONO}" font-size="16" fill="${c.accent}">↓ </tspan>${esc(dl)}</text>` : ""}
</svg>`;
}

// No whitespace between the images: a gap would break the row and the hairlines.
function cards(t) {
  return [top.map((r, i) => {
    const about = OVERRIDES[r.name]?.short?.[t.lang] ?? OVERRIDES[r.name]?.[t.lang] ?? r.description ?? "";
    const src = `${ROWS}/cell-${r.name}-${t.lang}`;
    for (const theme of Object.keys(THEMES)) writeFileSync(`${src}-${theme}.svg`, cell(theme, r, about, r.downloads ? r.downloads.toLocaleString(t.locale) : "", i));
    return `<a href="${r.html_url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img align="top" width="33.33%" src="${src}-light.svg" alt="${esc(`${r.name}: ${about}`)}"></picture></a>`;
  }).join("")];
}

function block(file) {
  const t = TEXT[file];
  const date = new Date().toLocaleDateString(t.locale, { day: "2-digit", month: "short", year: "numeric" });
  if (!repos.length) return `${t.empty}\n\n<sub>${t.synced(date)}</sub>`;

  if (file.startsWith("README")) return [...bigCards(t), ...midCards(t), '<p>', ...cards(t), "</p>", "", `<sub>${t.synced(date)}</sub>`].join("\n");

  const rows = repos.map((r, i) => {
    const about = OVERRIDES[r.name]?.[t.lang] ?? r.description ?? "";
    const dl = r.downloads ? r.downloads.toLocaleString(t.locale) : "";
    for (const theme of Object.keys(THEMES)) writeFileSync(`${ROWS}/${r.name}-${t.lang}-${theme}.svg`, row(theme, r, about, dl, i));
    const src = `${ROWS}/${r.name}-${t.lang}`;
    return `  <a href="${r.html_url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img width="100%" src="${src}-light.svg" alt="${esc(`${r.name}: ${about}`)}"></picture></a>`;
  });

  return ["<p>", ...rows, "</p>", "", `<sub>${t.synced(date)}</sub>`].join("\n");
}

rmSync(ROWS, { recursive: true, force: true });
mkdirSync(ROWS, { recursive: true });

let changed = false;
for (const file of Object.keys(TEXT)) {
  if (!existsSync(file)) continue;
  const src = readFileSync(file, "utf8");
  const a = src.indexOf(START);
  const b = src.indexOf(END);
  if (a === -1 || b === -1) throw new Error(`markers missing in ${file}`);
  const next = `${src.slice(0, a + START.length)}\n${block(file)}\n${src.slice(b)}`;
  if (next !== src) {
    writeFileSync(file, next);
    changed = true;
  }
}

console.log(changed ? `updated (${repos.length} public repos)` : "no change");
