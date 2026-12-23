# Mzizi plugin

Mzizi for coding agents. Install it and Claude Code or Codex knows how to build with [Mzizi](https://mzizi.dev), the open design system, component registry and programming language of the Bundu Foundation: which component to use, what it looks like in Rust, Astro or React, and which sizes and colours keep a screen readable. It is free and needs no account.

## Install

**Claude Code**, in a session:

```text
/plugin marketplace add mzizi-dev/mzizi-plugin
/plugin install mzizi@mzizi
```

**Codex**, in a terminal:

```sh
codex plugin marketplace add mzizi-dev/mzizi-plugin
codex plugin add mzizi@mzizi
```

Already have Mzizi from `mzizi-dev/mzizi-registry`? You can leave it: that marketplace points here, so updates keep coming. To switch to this address, remove the old one first, because both are called `mzizi`: `/plugin marketplace remove mzizi` in Claude Code, or `codex plugin marketplace remove mzizi` in Codex. Then run the two install lines above.

## What you get

| Plugin                             | For                            | What is in it                                                                                                                                                        |
| ---------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`mzizi`](./plugins/mzizi)         | Anyone building with Mzizi     | The Mzizi skills, `/mzizi:component`, `/mzizi:scaffold`, the fundi agent and the [Mzizi MCP](https://docs.mzizi.dev/toolchain/mcp). It runs nothing on your machine. |
| [`mzizi-dev`](./plugins/mzizi-dev) | People working on Mzizi itself | The workflow skills with their shell scripts, and the house-rules hooks. Claude Code only.                                                                           |

They are two plugins so that the one most people want stays free of scripts.

## How it stays current

The skills, the two commands and the fundi agent are written in one place and published to npm as [`@nyuchi/mzizi-skills`](https://www.npmjs.com/package/@nyuchi/mzizi-skills). When a new version is published, [a workflow](./.github/workflows/follow-skills.yml) here copies it in, writes the lists of skills, raises both plugins' versions, adds the changelog entry and opens a pull request that merges once every check passes. Component data is not copied at all: the plugin asks the Mzizi MCP, which reads [the registry](https://github.com/mzizi-dev/mzizi-registry).

## Contributing

[CONTRIBUTING.md](./CONTRIBUTING.md) says where each part is edited. Report a security problem to <security@nyuchi.com>, not in an issue ([SECURITY.md](./SECURITY.md)).

Apache-2.0. Copyright 2026 Bundu Foundation.
