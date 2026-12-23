// What both plugins say comes from the npm package @nyuchi/mzizi-skills, at the version and
// integrity hash that skills.json names:
//
//   plugins/mzizi/skills/      the public skills: Markdown, CSS, JSON and images only
//   plugins/mzizi/agents/      the fundi agent
//   plugins/mzizi/commands/    /mzizi:component and /mzizi:scaffold
//   plugins/mzizi-dev/skills/  the skills in the package's `dev` category, which ship shell
//                              scripts or act on our repositories
//
// The lists of skills in the manifests, the marketplace and the plugin READMEs are written
// from the package's index.json, so a skill added or renamed there needs no edit here.
//
// Plugins install from git, so all of this has to be files in this repository. It is never
// edited here: a change is made where the package is written, and arrives with its next
// release (.github/workflows/follow-skills.yml).
//
//   node scripts/sync-skills.mjs            write everything from the pinned package
//   node scripts/sync-skills.mjs --check    fail if anything differs from it (CI)
//   node scripts/sync-skills.mjs --update   move the pin to npm's latest, write everything,
//                                           raise both plugins' minor version and add the
//                                           changelog entry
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

// The Claude plugin directory cannot inspect an .ico. The PNG and SVG forms stay.
const NOT_PUBLIC = ["mukoko-design/favicon/favicon.ico"];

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

/** The package at `version`: its index, its skills/ and its plugin/, as Map(path, bytes). */
function fetchPackage(name, version, integrity) {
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
    const files = (folder) => {
      const src = join(tmp, "package", folder);
      return new Map(
        walk(src).map((p) => [relative(src, p).split(sep).join("/"), readFileSync(p)]),
      );
    };
    const { skills } = JSON.parse(readFileSync(join(tmp, "package", "index.json"), "utf8"));
    return {
      name,
      version,
      integrity: packed.integrity,
      public: skills.filter((s) => s.category !== "dev").map((s) => s.name),
      dev: skills.filter((s) => s.category === "dev").map((s) => s.name),
      skills: files("skills"),
      plugin: files("plugin"),
    };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Every folder copied whole, as { folder: Map(path, bytes) }. */
function folders(pkg) {
  const known = [...pkg.public, ...pkg.dev];
  const stray = [...pkg.skills.keys()].filter((p) => !known.includes(p.split("/")[0]));
  if (stray.length || !pkg.public.length || !pkg.dev.length)
    fail(`${pkg.name} ${pkg.version}: index.json and skills/ do not agree`);
  const skills = (names) =>
    new Map(
      [...pkg.skills].filter(([p]) => names.includes(p.split("/")[0]) && !NOT_PUBLIC.includes(p)),
    );
  const out = {
    "plugins/mzizi/skills": skills(pkg.public),
    "plugins/mzizi-dev/skills": skills(pkg.dev),
  };
  // Packages before 0.30.0 have no plugin/ folder. --update refuses a new one without it.
  if (pkg.plugin.size)
    for (const part of ["agents", "commands"])
      out[`plugins/mzizi/${part}`] = new Map(
        [...pkg.plugin]
          .filter(([p]) => p.startsWith(`${part}/`))
          .map(([p, bytes]) => [p.slice(part.length + 1), bytes]),
      );
  return out;
}

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Every file that lists the skills, with the list this package gives, as Map(file, text). */
function lists(pkg) {
  const out = new Map();
  // "seven Mzizi agent skills (@nyuchi/mzizi-skills 0.29.0: mzizi-language, …)"
  const named = (text, names) =>
    text
      .replace(/\w+(?= Mzizi agent skills \()/, COUNT[names.length] ?? String(names.length))
      .replace(
        /\(@nyuchi\/mzizi-skills [^)]*\)/,
        `(${pkg.name} ${pkg.version}: ${names.join(", ")})`,
      );
  const describe = (file, pick) => {
    let text = read(file);
    for (const [old, names] of pick(readJson(file)))
      text = text.replace(JSON.stringify(old), () => JSON.stringify(named(old, names)));
    out.set(file, text);
  };
  describe("plugins/mzizi/.claude-plugin/plugin.json", (m) => [[m.description, pkg.public]]);
  describe("plugins/mzizi/plugin.json", (m) => [
    [m.description, pkg.public],
    [m.extensions["com.openai"].interface.longDescription, pkg.public],
  ]);
  describe("plugins/mzizi-dev/.claude-plugin/plugin.json", (m) => [[m.description, pkg.dev]]);
  describe(".claude-plugin/marketplace.json", (m) =>
    m.plugins.map((p) => [p.description, p.name === "mzizi" ? pkg.public : pkg.dev]));
  for (const [file, names] of [
    ["plugins/mzizi/README.md", pkg.public],
    ["plugins/mzizi-dev/README.md", pkg.dev],
  ])
    out.set(
      file,
      read(file).replace(
        /(<!-- skills: [^\n]*-->\n)[\s\S]*?(\n<!-- \/skills -->)/,
        (_, start, end) =>
          `${start}\n${names.map((n) => `- [\`${n}\`](./skills/${n}/SKILL.md)`).join("\n")}\n${end}`,
      ),
    );
  return out;
}

function write(pkg) {
  for (const [dir, want] of Object.entries(folders(pkg))) {
    rmSync(join(ROOT, dir), { recursive: true, force: true });
    for (const [p, bytes] of want) {
      const to = join(ROOT, dir, p);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, bytes);
    }
    console.log(`✓ wrote ${dir} (${want.size} files)`);
  }
  for (const [file, text] of lists(pkg)) writeFileSync(join(ROOT, file), text);
}

function differences(pkg) {
  const out = [];
  for (const [dir, want] of Object.entries(folders(pkg))) {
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
  for (const [file, text] of lists(pkg))
    if (read(file) !== text) out.push(`differs ${file} (its list of skills)`);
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
  const bad = differences(fetchPackage(pin.package, pin.version, pin.integrity));
  if (bad.length)
    fail(
      `the plugins are not ${pin.package} ${pin.version}:\n  ${bad.join("\n  ")}\n  Run: node scripts/sync-skills.mjs`,
    );
  console.log(`✓ both plugins carry ${pin.package} ${pin.version}`);
} else if (mode === "--write") {
  write(fetchPackage(pin.package, pin.version, pin.integrity));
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

  const pkg = fetchPackage(pin.package, latest);
  if (!pkg.plugin.size) fail(`${pin.package} ${latest} has no plugin/ folder`);
  write(pkg);
  writeFileSync(
    PIN,
    `${JSON.stringify({ ...pin, version: latest, integrity: pkg.integrity }, null, 2)}\n`,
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
