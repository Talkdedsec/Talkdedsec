import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = "v1";

const L = {
  en: {
    file: "README.md",
    other: ["README.tr.md", "Türkçe"],
    projects: "PROJECTS.md",
    nav: [
      ["Site", "https://talkdedsec.com/en/"],
      ["Projects", "PROJECTS.md"],
    ],
    ossFallback: "Nothing public yet. Repositories are opened one at a time.",
    index: "Full project index →",
    contact: [
      ["Contact", "https://talkdedsec.com/en/iletisim/"],
      ["Tools", "https://talkdedsec.com/en/araclar/"],
      ["Games", "https://talkdedsec.com/en/oyunlar/"],
      ["Articles", "https://talkdedsec.com/en/yazilar/"],
    ],
  },
  tr: {
    file: "README.tr.md",
    other: ["README.md", "English"],
    projects: "PROJECTS.tr.md",
    nav: [
      ["Site", "https://talkdedsec.com"],
      ["Projeler", "PROJECTS.tr.md"],
    ],
    ossFallback: "Henüz public depo yok. Depolar tek tek açılıyor.",
    index: "Tüm proje dizini →",
    contact: [
      ["İletişim", "https://talkdedsec.com/iletisim/"],
      ["Araçlar", "https://talkdedsec.com/araclar/"],
      ["Oyunlar", "https://talkdedsec.com/oyunlar/"],
      ["Yazılar", "https://talkdedsec.com/yazilar/"],
    ],
  },
};

const STACK = [
  ["TypeScript", "JavaScript", "Rust", "C#", "Go", "Python", "Lua", "PowerShell", "SQL"],
  ["Next.js", "React", "Node.js", "Tauri", "Prisma", "PostgreSQL", "Redis"],
  ["Linux", "nginx", "PM2", "systemd", "GitHub Actions", "Playwright", "Sentry"],
];

// The cards carry their text inside the SVG; alt repeats it for screen readers and search. Rules stay decorative.
const ALT = {
  hero: "Talkdedsec, independent software studio",
  "h-featured": "Featured",
  "h-oss": "Open source",
  "h-stack": "Stack",
};

function pic(name, width, href) {
  const img = `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${DIR}/${name}-dark.svg"><img width="${width}" src="assets/${DIR}/${name}-light.svg" alt="${ALT[name] ?? ""}"></picture>`;
  return href ? `<a href="${href}">${img}</a>` : img;
}

function build(lang) {
  const t = L[lang];
  const full = (n) => pic(n, "100%");

  return `${full("hero")}

<p align="center">
${t.nav.map(([n, h]) => `  <a href="${h}">${n}</a>`).join("\n  &nbsp;·&nbsp;\n")}
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="${t.other[0]}"><b>${t.other[1]}</b></a>
</p>

${full("h-featured")}

<!-- OSS:START -->
${t.ossFallback}
<!-- OSS:END -->

<p align="right"><a href="${t.projects}"><b>${t.index}</b></a></p>

${full("h-stack")}

<p align="center">
${STACK.map((row) => "  " + row.map((x) => `<code>${x}</code>`).join(" ")).join("<br>\n")}
</p>

${full("rule")}

<p align="center">
${t.contact.map(([n, h]) => `  <a href="${h}">${n}</a>`).join("\n  &nbsp;·&nbsp;\n")}
</p>

<p align="center">
  ${pic("foot", "170")}
</p>
`;
}

for (const lang of Object.keys(L)) writeFileSync(join(ROOT, L[lang].file), build(lang));
console.log("readmes built");
