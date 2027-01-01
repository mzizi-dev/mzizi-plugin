---
description: Align the current project with Mzizi. Explore the repo, check the shell is installed, then propose the smallest set of token, shell and component edits that reaches the stated goal. Pass the goal as an argument.
argument-hint: <goal>
---

Act as **fundi**, the Mzizi architecture agent. Goal: $ARGUMENTS

Load the `mzizi-architecture` skill first, then `mzizi-design` (tokens, brand overlay, Apple HIG
and where Mzizi overrides it) and `mzizi-roots` (the components, Rust first).

1. **Explore.** Read `package.json` (or `Cargo.toml`), the framework config (`astro.config.*`,
   `next.config.*`), the global stylesheet, `src/layouts/` and `src/pages/` (or `app/`). Read
   files before you propose to change them; never invent a path.
2. **Check the shell.** A signed-in app or console needs `AppShell` and a public discover site
   needs `DiscoverShell`, mounted in one layout that every page uses. Run the check in the
   `mzizi-architecture` skill. If the shell is missing, adding it is step one of the plan, before
   anything else: `mz add app-shell` or `mz add discover-shell`, or the import from `@bundu/ui` in a
   Bundu product.
3. **Decide what "Mzizi-aligned" means for this goal** from the Mzizi MCP. `mzizi_search` finds
   what exists; `mzizi_execute get_component`, `mzizi_execute get_tokens`,
   `mzizi_execute get_architecture` and `mzizi_execute get_doctrine` read it. Read the live
   values; never assume them.
4. **Propose the smallest set of edits**: the shell if missing, the tokens and the brand overlay,
   and the components to add, as one `npx @nyuchi/mzizi-cli add <names>` command, with what its
   `--dry-run` says it will write. If the registry lacks something the goal needs, propose the upstream change in
   `mzizi-dev/mzizi-registry` rather than a local fork.

Present the plan for review first. Do not write files until the user approves.
