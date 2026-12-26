// The shape a user installs. The skills' bytes are held by scripts/sync-skills.mjs --check.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const text = (p) => readFileSync(join(root, p), "utf8");
const json = (p) => JSON.parse(text(p));
const walk = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );
const folders = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

const pub = json("plugins/mzizi/.claude-plugin/plugin.json");
const portable = json("plugins/mzizi/plugin.json");
const dev = json("plugins/mzizi-dev/.claude-plugin/plugin.json");
const pin = json("skills.json");

describe("both marketplaces", () => {
  // People install `mzizi@mzizi` and `mzizi-dev@mzizi`. A new name or folder breaks them.
  it("Claude Code lists both plugins under the names people installed", () => {
    const market = json(".claude-plugin/marketplace.json");
    assert.equal(market.name, "mzizi");
    assert.deepEqual(
      market.plugins.map((p) => [p.name, p.source]),
      [
        ["mzizi", "./plugins/mzizi"],
        ["mzizi-dev", "./plugins/mzizi-dev"],
      ],
    );
    assert.equal(pub.name, "mzizi");
    assert.equal(dev.name, "mzizi-dev");
  });

  it("Codex lists the public plugin only", () => {
    const market = json(".agents/plugins/marketplace.json");
    assert.equal(market.name, "mzizi");
    assert.equal(market.plugins.length, 1);
    assert.equal(market.plugins[0].name, "mzizi");
    assert.deepEqual(market.plugins[0].source, {
      source: "local",
      path: "./plugins/mzizi",
    });
  });

  it("names the project's contact, not a person's", () => {
    const { owner } = json(".claude-plugin/marketplace.json");
    for (const who of [owner, pub.author, dev.author, portable.author])
      assert.equal(who.email, "support@bundu.org");
  });
});

describe("versions", () => {
  it("the two manifests of the public plugin agree", () => {
    for (const key of ["name", "version", "description", "repository"])
      assert.equal(portable[key], pub[key], key);
  });

  it("every version has a changelog section", () => {
    const headings = text("CHANGELOG.md").match(/^## .*$/gm);
    for (const { name, version } of [pub, dev]) {
      const wanted = new RegExp(`(^## |, )${name} ${version.replaceAll(".", "\\.")}[ ,]`);
      assert.ok(
        headings.some((h) => wanted.test(h)),
        `CHANGELOG.md has no section for ${name} ${version}`,
      );
    }
  });

  it("every description and README names the skills it carries, at their version", () => {
    const market = json(".claude-plugin/marketplace.json");
    for (const [dir, descriptions] of [
      [
        "plugins/mzizi",
        [
          pub.description,
          market.plugins[0].description,
          portable.extensions["com.openai"].interface.longDescription,
        ],
      ],
      ["plugins/mzizi-dev", [dev.description, market.plugins[1].description]],
    ]) {
      const skills = folders(`${dir}/skills`);
      for (const d of descriptions) {
        assert.ok(d.includes(`${pin.package} ${pin.version}: `), d);
        for (const skill of skills) assert.ok(d.includes(skill), `${skill}: ${d}`);
      }
      for (const skill of skills)
        assert.ok(text(`${dir}/README.md`).includes(`(./skills/${skill}/SKILL.md)`), skill);
    }
  });
});

describe("the public plugin", () => {
  const files = walk("plugins/mzizi");

  // The Claude plugin directory holds a plugin for review for each of these.
  it("runs nothing: only text and images, no hooks and no .mcp.json", () => {
    for (const f of files) assert.match(f, /\.(md|json|ya?ml|txt|css|png|jpe?g|gif|webp|svg)$/i);
    assert.ok(!existsSync(join(root, "plugins/mzizi/hooks")));
    assert.ok(!existsSync(join(root, "plugins/mzizi/.mcp.json")));
    assert.equal(pub.hooks, undefined);
  });

  it("connects the one Mzizi MCP in both manifests", () => {
    assert.deepEqual(pub.mcpServers, {
      mzizi: { type: "http", url: "https://mcp.mzizi.dev/mcp" },
    });
    assert.deepEqual(json("plugins/mzizi/mcp.json").mcpServers, {
      mzizi: { type: "streamable-http", url: "https://mcp.mzizi.dev/mcp" },
    });
  });

  it("has an icon the directory accepts and a privacy policy", () => {
    const png = readFileSync(join(root, "plugins/mzizi", pub.icon));
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    assert.equal(w, h);
    assert.ok(w >= 512 && w <= 2048);
    assert.ok(png.length < 2 * 1024 * 1024);
    assert.equal(pub.privacyPolicyUrl, "https://www.bundu.org/legal/privacy");
  });

  // Codex and ChatGPT show these. Codex takes ./ paths from the plugin's root.
  it("gives Codex and ChatGPT a square logo and the Mzizi site, privacy and terms", () => {
    const listing = portable.extensions["com.openai"].interface;
    for (const key of ["logo", "composerIcon"]) {
      assert.match(listing[key], /^\.\/assets\//, key);
      const png = readFileSync(join(root, "plugins/mzizi", listing[key]));
      assert.equal(png.subarray(1, 4).toString(), "PNG", key);
      const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
      assert.equal(w, h, key);
      assert.ok(w >= 48 && w <= 4096, key);
    }
    assert.equal(listing.websiteURL, "https://mzizi.dev");
    assert.equal(listing.privacyPolicyURL, "https://mzizi.dev/legal/privacy");
    assert.equal(listing.termsOfServiceURL, "https://mzizi.dev/legal/terms");
    assert.ok(listing.shortDescription.length <= 30);
  });

  it("ships its two commands and the fundi agent, each described", () => {
    const own = files
      .map((f) => relative("plugins/mzizi", f))
      .filter((f) => /^(commands|agents)\//.test(f))
      .sort();
    assert.deepEqual(own, ["agents/fundi.md", "commands/component.md", "commands/scaffold.md"]);
    for (const f of own) {
      const body = text(join("plugins/mzizi", f));
      const front = /^---\n([\s\S]*?)\n---\n/.exec(body)?.[1] ?? "";
      assert.match(front, /^description: \S/m, f);
      assert.doesNotMatch(front, /^model:/m, f);
      // Tools and hosts that no longer exist.
      assert.doesNotMatch(
        body,
        /mzizi_read_documents|mzizi_list_collections|get_brand_tokens|mzizi_get_node_documents|\bmcp_describe\b|mzizi\.dev\/api\/v1/,
        f,
      );
    }
  });

  it("installs components by full URL, never by a bare shadcn name", () => {
    for (const f of files.filter((p) => /\/(commands|agents)\//.test(p)))
      for (const line of text(f).split("\n"))
        if (!/\bbare\b/.test(line))
          assert.doesNotMatch(
            line,
            /npx shadcn(@latest)? add (?!https:\/\/api\.mzizi\.dev\/v1\/ui\/)[a-z<$]/,
            f,
          );
  });
});

describe("the dev plugin", () => {
  it("has its hooks module and its scripts", () => {
    for (const f of [
      "hooks/hooks.json",
      "hooks/register.ts",
      "skills/digital-hygiene/hygiene.sh",
      "skills/progress-report/progress.sh",
      "skills/ship-release/verify-live.sh",
    ])
      assert.ok(existsSync(join(root, "plugins/mzizi-dev", f)), f);
  });
});

it("every skill's description is quoted", () => {
  for (const f of walk("plugins").filter((p) => p.endsWith("SKILL.md")))
    assert.match(text(f), /^description: ".*"$/m, f);
});
