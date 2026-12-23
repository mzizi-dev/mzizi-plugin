# AGENTS.md: mzizi-plugin

The public home of Mzizi's plugins for coding agents. It holds two plugins and the marketplace files that list them; it serves nothing and builds nothing.

- `plugins/mzizi`: the public plugin, for Claude Code and Codex.
- `plugins/mzizi-dev`: the dev workflow plugin, for Claude Code.
- `.claude-plugin/marketplace.json`: Claude Code's list. `.agents/plugins/marketplace.json`: Codex and ChatGPT's list.

## Rules

- **Never edit `plugins/*/skills/`, `plugins/mzizi/agents/` or `plugins/mzizi/commands/`.** They are a byte-for-byte copy of `@nyuchi/mzizi-skills` at the version in `skills.json`. CI fails on any difference. They are changed in the package.
- **Never type a list or a count of the skills.** `scripts/sync-skills.mjs` writes them, in the manifests, the marketplace and the plugin READMEs.
- **Write nothing here that another Mzizi repository decides**: a tool name, a size, a number of components. Point to the Mzizi MCP or a skill, which stay current.
- **`plugins/mzizi` runs nothing.** No script, no hook module, no `.mcp.json`, and no file other than text, PNG, JPEG, GIF, WebP or SVG. The Claude plugin directory reviews it on that basis. Anything that runs goes in `plugins/mzizi-dev`.
- **Never move or rename a plugin folder, a plugin's `name`, or the marketplace name `mzizi`.** Existing installs, the registry's marketplace and the plugin directory all refer to them.
- **Raise the version with every change to a plugin.** Installed copies update only when it moves. `plugins/mzizi` has two manifests, and their `name`, `version` and `description` match. Take the next minor; a major is the owner's decision.
- **Every plugin version has a `CHANGELOG.md` section** whose heading names it (`## mzizi 1.12.0, mzizi-dev 0.3.0 (2026-12-22)`). The release notes are that section.
- **A merge to `main` is the release.** Both marketplaces read `main`. `release.yml` then tags each new version `<plugin>--v<version>`.
- Mzizi, Bundu, Nyuchi and Mukoko take a capital in prose.
- Private repositories are named where a skill names them, never linked.

The checks are in [CONTRIBUTING.md](./CONTRIBUTING.md).
