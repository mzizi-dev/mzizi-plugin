// The skills in both plugins are a copy of the npm package @nyuchi/mzizi-skills, at the
// version and integrity hash that skills.json names:
//
//   plugins/mzizi/skills/      the public skills: Markdown, CSS, JSON and images only
//   plugins/mzizi-dev/skills/  the dev skills, which ship shell scripts or act on our repos
//
// Plugins install from git, so the skills have to be files in this repository. They are
// never edited here: a change is made where the package is written, and arrives with its
// next release (.github/workflows/follow-skills.yml).
//
//   node scripts/sync-skills.mjs            write both folders from the pinned package
//   node scripts/sync-skills.mjs --check    fail if either differs from it (CI)
//   node scripts/sync-skills.mjs --update   move the pin to npm's latest, write both
//                                           folders, raise both plugins' minor version
//                                           and add the changelog entry
//
// --update does nothing when the pin is already latest, and refuses a new major version:
// a person takes those. Node and npm only; nothing is installed.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PIN = join(ROOT, "skills.json");
const mode = process.argv[2] ?? "--write";

// Skills that ship a script, or that act on Mzizi's own repositories.
const DEV_SKILLS = [
  "digital-hygiene",
  "pr-gates",
  "progress-report",
  "registry-propagation",
  "ship-release",
];

// The Claude plugin directory cannot inspect an .ico. The PNG and SVG forms stay.
const NOT_PUBLIC = ["mukoko-design/favicon/favicon.ico"];

// Every file that states the skills version, as "@nyuchi/mzizi-skills 1.2.3".
const NAMES_VERSION = [
  ".claude-plugin/marketplace.json",
  "plugins/mzizi/.claude-plugin/plugin.json",
  "plugins/mzizi/plugin.json",
  "plugins/mzizi-dev/.claude-plugin/plugin.json",
];

const read = (p) => readFileSync(join(ROOT, p), "utf8");
const readJson = (p) => JSON.parse(read(p));
const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );
}

/** Files of the package's skills/ folder at `version`, as Map(path, bytes). */
function fetchSkills(name, version, integrity) {
  const tmp = mkdtempSync(join(tmpdir(), "mzizi-skills-"));
  try {
    const [packed] = JSON.parse(
      execFileSync("npm", ["pack", `${name}@${version}`, "--json", "--pack-destination", tmp], {
        cwd: tmp,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "inherit"],
      }),
    );
    if (integrity && packed.integrity !== integrity)
      fail(`${name}@${version} is not the package skills.json pins`);
    execFileSync("tar", ["-xzf", join(tmp, packed.filename), "-C", tmp]);
    const src = join(tmp, "package", "skills");
    const files = new Map(
      walk(src).map((p) => [relative(src, p).split(sep).join("/"), readFileSync(p)]),
    );
    if (!files.size) fail(`${name}@${version} has no skills/ folder`);
    return { files, integrity: packed.integrity };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function split(files) {
  const isDev = (p) => DEV_SKILLS.includes(p.split("/")[0]);
  const missing = DEV_SKILLS.filter((s) => ![...files.keys()].some((p) => p.split("/")[0] === s));
  if (missing.length) fail(`the package has no skill named ${missing.join(", ")}`);
  return {
    "plugins/mzizi/skills": new Map(
      [...files].filter(([p]) => !isDev(p) && !NOT_PUBLIC.includes(p)),
    ),
    "plugins/mzizi-dev/skills": new Map([...files].filter(([p]) => isDev(p))),
  };
}

function write(trees) {
  for (const [dir, want] of Object.entries(trees)) {
    rmSync(join(ROOT, dir), { recursive: true, force: true });
    for (const [p, bytes] of want) {
      const to = join(ROOT, dir, p);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, bytes);
    }
    console.log(`✓ wrote ${dir} (${want.size} files)`);
  }
}

function differences(trees) {
  const out = [];
  for (const [dir, want] of Object.entries(trees)) {
    const have = new Map(
      walk(join(ROOT, dir)).map((p) => [
        relative(join(ROOT, dir), p).split(sep).join("/"),
        readFileSync(p),
      ]),
    );
    for (const [p, bytes] of want) {
      if (!have.has(p)) out.push(`missing ${dir}/${p}`);
      else if (!have.get(p).equals(bytes)) out.push(`differs ${dir}/${p}`);
    }
    for (const p of have.keys()) if (!want.has(p)) out.push(`extra   ${dir}/${p}`);
  }
  return out;
}

const nextMinor = (v) => {
  const [major, minor] = v.split(".").map(Number);
  return `${major}.${minor + 1}.0`;
};

function newer(a, b) {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i !== -1 && x[i] > y[i];
}

const pin = readJson("skills.json");

if (mode === "--check") {
  const { files } = fetchSkills(pin.package, pin.version, pin.integrity);
  const bad = differences(split(files));
  if (bad.length)
    fail(
      `the skills are not ${pin.package} ${pin.version}:\n  ${bad.join("\n  ")}\n  Run: node scripts/sync-skills.mjs`,
    );
  console.log(`✓ both plugins carry ${pin.package} ${pin.version}`);
} else if (mode === "--write") {
  write(split(fetchSkills(pin.package, pin.version, pin.integrity).files));
} else if (mode === "--update") {
  const latest = execFileSync("npm", ["view", pin.package, "version"], {
    encoding: "utf8",
  }).trim();
  if (!/^\d+\.\d+\.\d+$/.test(latest)) fail(`npm answered "${latest}"`);
  if (!newer(latest, pin.version)) {
    console.log(`✓ ${pin.package} ${pin.version} is the latest`);
    process.exit(0);
  }
  if (latest.split(".")[0] !== pin.version.split(".")[0])
    fail(`${pin.package} ${latest} is a new major version; move it by hand`);

  const { files, integrity } = fetchSkills(pin.package, latest);
  write(split(files));
  writeFileSync(PIN, `${JSON.stringify({ ...pin, version: latest, integrity }, null, 2)}\n`);

  for (const file of NAMES_VERSION)
    writeFileSync(
      join(ROOT, file),
      read(file).replaceAll(`${pin.package} ${pin.version}`, `${pin.package} ${latest}`),
    );

  const raised = [];
  for (const [plugin, manifests] of [
    ["mzizi", [".claude-plugin/plugin.json", "plugin.json"]],
    ["mzizi-dev", [".claude-plugin/plugin.json"]],
  ]) {
    const from = readJson(`plugins/${plugin}/${manifests[0]}`).version;
    const to = nextMinor(from);
    for (const m of manifests) {
      const file = `plugins/${plugin}/${m}`;
      writeFileSync(
        join(ROOT, file),
        read(file).replace(`"version": "${from}"`, `"version": "${to}"`),
      );
    }
    raised.push(`${plugin} ${to}`);
  }

  const today = new Date().toISOString().slice(0, 10);
  const log = read("CHANGELOG.md");
  const at = log.search(/^## /m);
  writeFileSync(
    join(ROOT, "CHANGELOG.md"),
    `${log.slice(0, at)}## ${raised.join(", ")} (${today})\n\n` +
      `- **Changed:** both plugins carry \`${pin.package}\` ${latest} (was ${pin.version}).\n\n` +
      log.slice(at),
  );
  console.log(`✓ ${pin.package} ${pin.version} -> ${latest}: ${raised.join(", ")}`);
} else {
  fail(`unknown option ${mode}`);
}
