import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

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
    empty: "Nothing public yet. Repositories are opened one at a time.",
    synced: (d) => `Synced ${d} · public repositories only`,
  },
  "README.tr.md": {
    lang: "tr",
    locale: "tr-TR",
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
// Colours mirror THEMES in assets/cards.mjs.
const ROWS = "assets/v1/oss";
const SANS = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const THEMES = {
  light: { bg: "#FFFFFF", line: "#E3E5E8", text: "#0B0C0E", muted: "#5E636A", faint: "#A2A7AE", accent: "#4F7A00" },
  dark: { bg: "#0D1117", line: "#252A32", text: "#F2F4F7", muted: "#9AA1AB", faint: "#5D646E", accent: "#B6FF00" },
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// At most two lines of ~88 characters; the rest is cut with an ellipsis.
function wrap(s, max = 88) {
  const lines = [""];
  for (const w of String(s ?? "").replace(/\s+/g, " ").trim().split(" ")) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if (cur.length + 1 + w.length <= max) lines[lines.length - 1] = `${cur} ${w}`;
    else lines.push(w);
  }
  if (lines.length > 2) lines.splice(1, lines.length - 1, `${lines[1].slice(0, max - 1).replace(/[\s,;:.]+$/, "")}…`);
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
<text x="30" y="${r.stargazers_count ? 48 : 56}" font-family="${SANS}" font-size="24" font-weight="700" letter-spacing="-.3" fill="${c.text}">${esc(r.name)}</text>
${r.stargazers_count ? `<text x="30" y="72" font-family="${MONO}" font-size="13" letter-spacing="1" fill="${c.faint}"><tspan fill="${c.accent}">★</tspan> ${r.stargazers_count}</text>` : ""}
${lines.map((l, n) => `<text x="340" y="${y0 + n * 25}" font-family="${SANS}" font-size="18" fill="${c.muted}">${esc(l)}</text>`).join("\n")}
${dl ? `<text x="1196" y="57" text-anchor="end" font-family="${SANS}" font-size="26" font-weight="300" letter-spacing="-.5" fill="${c.text}"><tspan font-family="${MONO}" font-size="15" fill="${c.accent}">↓ </tspan>${esc(dl)}</text>` : ""}
<text class="nudge" x="1244" y="56" font-family="${SANS}" font-size="17" fill="${c.faint}">↗</text>
</svg>`;
}

function block(file) {
  const t = TEXT[file];
  const date = new Date().toLocaleDateString(t.locale, { day: "2-digit", month: "short", year: "numeric" });
  if (!repos.length) return `${t.empty}\n\n<sub>${t.synced(date)}</sub>`;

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
