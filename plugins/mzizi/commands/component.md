---
description: Fetch a Mzizi component's full document from the registry, Rust first, with its contract and install commands. Pass the component name as an argument.
argument-hint: <component-name>
---

Use the **mzizi** MCP server (this plugin registers it at `https://mcp.mzizi.dev/mcp`) to fetch
the component named: $ARGUMENTS

1. Call the `mzizi_execute` tool with
   `{"operation": "get_component", "arguments": {"name": "$ARGUMENTS"}}`. Components are **Rust
   first** (Mzizi Roots): the answer's `lead` says which implementation to present first. If the
   name is not found, call `mzizi_search` with it and suggest the closest matches.
2. Open with the one command that adds it to a project of any kind,
   `npx @nyuchi/mzizi-cli add $ARGUMENTS`, and say that `--dry-run` shows the files first.
3. If `lead` is `"rust"`, present the Rust implementation first, from `rust`: the crate
   (`rust.crate.name`) and its `cargo add` line (`rust.install.cargo`), the component's
   `rust.contract` clauses when present, and the `.rs` source path from `rust.files`.
4. Then the other builds, each with the install line the answer gives: `astro.install` when
   `astro` is not null, then `react.install`. The React build is deprioritised (it keeps working;
   new work goes to Rust).
5. If the component has a contract in the registry's `contracts/` (every `@bundu/ui`
   component does), say so: the contract is the specification, and any change starts there.
6. Summarise: its description, its dependencies and any usage notes. Ask again with
   `"include": ["docs"]` in the arguments for use cases, variants and accessibility notes.

If the component is a shell (`app-shell`, `discover-shell`), remind the user it is mounted once
per app, in one layout every page uses (the `mzizi-architecture` skill).
